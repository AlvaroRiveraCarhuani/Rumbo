import type {
  ActiveConflict,
  DerivedGoalSignals,
  DomainResult,
  Goal,
  GoalId,
  Relation,
} from './entities.js';

/**
 * Checks whether adding a `requires` edge (fromId -> toId) would introduce a cycle.
 * Because `requires` forms a DAG, a cycle exists iff `fromId` is already reachable from `toId`.
 */
export function wouldCreateRequiresCycle(
  relations: readonly Relation[],
  fromId: GoalId,
  toId: GoalId,
): boolean {
  if (fromId === toId) return true;

  const adjacency = new Map<GoalId, GoalId[]>();
  for (const rel of relations) {
    if (rel.kind !== 'requires') continue;
    const list = adjacency.get(rel.fromId) ?? [];
    list.push(rel.toId);
    adjacency.set(rel.fromId, list);
  }

  const visited = new Set<GoalId>();
  const stack: GoalId[] = [toId];

  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === fromId) return true;
    if (visited.has(current)) continue;
    visited.add(current);

    const neighbors = adjacency.get(current);
    if (neighbors) {
      for (const next of neighbors) {
        if (!visited.has(next)) {
          stack.push(next);
        }
      }
    }
  }

  return false;
}

/**
 * Validates and appends a relation to the graph, enforcing all domain invariants.
 */
export function addRelation(
  goals: readonly Goal[],
  relations: readonly Relation[],
  candidate: Relation,
): DomainResult<readonly Relation[]> {
  if (candidate.fromId === candidate.toId) {
    return { ok: false, error: 'A goal cannot connect to itself.' };
  }

  const goalIds = new Set(goals.map((g) => g.id));
  if (!goalIds.has(candidate.fromId) || !goalIds.has(candidate.toId)) {
    return { ok: false, error: 'Both origin and destination goals must exist.' };
  }

  const duplicate = relations.some(
    (r) =>
      r.kind === candidate.kind &&
      ((r.fromId === candidate.fromId && r.toId === candidate.toId) ||
        (candidate.kind === 'competes_with' &&
          r.fromId === candidate.toId &&
          r.toId === candidate.fromId)),
  );
  if (duplicate) {
    return { ok: false, error: 'An identical relation already exists.' };
  }

  if (
    candidate.kind === 'requires' &&
    wouldCreateRequiresCycle(relations, candidate.fromId, candidate.toId)
  ) {
    return {
      ok: false,
      error: 'Adding this prerequisite would create a cycle in the dependency graph.',
    };
  }

  return { ok: true, value: [...relations, candidate] };
}

/**
 * Computes derived graph signals for every goal without mutating any goal's own status.
 * - `inheritedRiskFrom`: upstream `requires` goals (direct or transitive) that are `at_risk` or `paused`.
 * - `unsatisfiedPrerequisites`: direct upstream `requires` goals not yet `completed` (finite) or `blocked`.
 * - `activeConflicts`: `competes_with` peers when both goals are currently `active`.
 */
export function computeDerivedSignals(
  goals: readonly Goal[],
  relations: readonly Relation[],
): ReadonlyMap<GoalId, DerivedGoalSignals> {
  const goalById = new Map<GoalId, Goal>(goals.map((g) => [g.id, g]));

  const directRequires = new Map<GoalId, GoalId[]>();
  const supportedByMap = new Map<GoalId, GoalId[]>();
  const supportsMap = new Map<GoalId, GoalId[]>();
  const conflictsMap = new Map<GoalId, ActiveConflict[]>();

  for (const rel of relations) {
    if (rel.kind === 'requires') {
      const list = directRequires.get(rel.toId) ?? [];
      list.push(rel.fromId);
      directRequires.set(rel.toId, list);
    } else if (rel.kind === 'supports') {
      const incoming = supportedByMap.get(rel.toId) ?? [];
      incoming.push(rel.fromId);
      supportedByMap.set(rel.toId, incoming);

      const outgoing = supportsMap.get(rel.fromId) ?? [];
      outgoing.push(rel.toId);
      supportsMap.set(rel.fromId, outgoing);
    } else if (rel.kind === 'competes_with') {
      const a = goalById.get(rel.fromId);
      const b = goalById.get(rel.toId);
      if (a?.status === 'active' && b?.status === 'active') {
        const listA = conflictsMap.get(a.id) ?? [];
        listA.push({ otherGoalId: b.id, sharedResource: rel.sharedResource });
        conflictsMap.set(a.id, listA);

        const listB = conflictsMap.get(b.id) ?? [];
        listB.push({ otherGoalId: a.id, sharedResource: rel.sharedResource });
        conflictsMap.set(b.id, listB);
      }
    }
  }

  const result = new Map<GoalId, DerivedGoalSignals>();

  for (const goal of goals) {
    const directPrereqs = directRequires.get(goal.id) ?? [];
    const unsatisfiedPrerequisites: GoalId[] = [];

    for (const prereqId of directPrereqs) {
      const prereq = goalById.get(prereqId);
      if (!prereq) continue;
      if (prereq.kind === 'finite' && prereq.status !== 'completed') {
        unsatisfiedPrerequisites.push(prereqId);
      } else if (prereq.kind === 'recurring' && prereq.status === 'blocked') {
        unsatisfiedPrerequisites.push(prereqId);
      }
    }

    const inheritedRiskSet = new Set<GoalId>();
    const visited = new Set<GoalId>();
    const stack = [...directPrereqs];

    while (stack.length > 0) {
      const ancestorId = stack.pop()!;
      if (visited.has(ancestorId)) continue;
      visited.add(ancestorId);

      const ancestor = goalById.get(ancestorId);
      if (ancestor && (ancestor.status === 'at_risk' || ancestor.status === 'paused')) {
        inheritedRiskSet.add(ancestorId);
      }

      const parents = directRequires.get(ancestorId);
      if (parents) {
        for (const p of parents) {
          if (!visited.has(p)) stack.push(p);
        }
      }
    }

    result.set(goal.id, {
      goalId: goal.id,
      inheritedRiskFrom: [...inheritedRiskSet],
      unsatisfiedPrerequisites,
      activeConflicts: conflictsMap.get(goal.id) ?? [],
      supportedBy: supportedByMap.get(goal.id) ?? [],
      supports: supportsMap.get(goal.id) ?? [],
    });
  }

  return result;
}

/**
 * Returns only goals eligible for the daily/weekly focus view.
 * Excludes blocked, paused, and completed goals.
 */
export function getFocusGoals(goals: readonly Goal[]): readonly Goal[] {
  return goals.filter((g) => g.status === 'active' || g.status === 'at_risk');
}
