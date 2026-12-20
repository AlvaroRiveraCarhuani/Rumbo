import type { Goal, Relation } from '@rumbo/core';

export interface GoalPosition {
  readonly x: number;
  readonly y: number;
  readonly tier: number;
  readonly branchIndex: number;
}

export interface TechTreeLayoutResult {
  readonly goalPositions: Map<string, GoalPosition>;
}

const TILE_WIDTH = 176;
const TILE_GAP_X = 64;
const BRANCH_GAP_X = 116;
const ROW_GAP_Y = 215;
const START_X = 80;
const START_Y = 96;

/**
 * Branch-isolated, barycenter-ordered top-down layout.
 *
 * 1. Computes dependency depth strictly from `requires` edges.
 * 2. Splits the graph into connected `requires` branches so unrelated trees
 *    never interleave or cross each other.
 * 3. Inside each branch, runs alternating top-down / bottom-up barycenter
 *    passes so children sit directly beneath their parents.
 * 4. Places standalone goals (no `requires` edges) in a clean side cluster
 *    grouped by primary tag instead of scattering them across branches.
 */
export function computeTopDownTechTreeLayout(
  goals: readonly Goal[],
  relations: readonly Relation[],
): TechTreeLayoutResult {
  const goalById = new Map(goals.map((g) => [g.id, g]));
  const requiresEdges = relations.filter(
    (r) => r.kind === 'requires' && goalById.has(r.fromId) && goalById.has(r.toId),
  );

  // 1. Compute depth (longest path in DAG)
  const depth = new Map<string, number>();
  for (const goal of goals) {
    depth.set(goal.id, 0);
  }
  for (let pass = 0; pass < goals.length; pass += 1) {
    let changed = false;
    for (const rel of requiresEdges) {
      const fromDepth = depth.get(rel.fromId) ?? 0;
      const toDepth = depth.get(rel.toId) ?? 0;
      if (toDepth < fromDepth + 1) {
        depth.set(rel.toId, fromDepth + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  // Build directed and undirected adjacency lists for `requires`
  const parentsOf = new Map<string, string[]>();
  const childrenOf = new Map<string, string[]>();
  const neighborsOf = new Map<string, string[]>();
  for (const goal of goals) {
    parentsOf.set(goal.id, []);
    childrenOf.set(goal.id, []);
    neighborsOf.set(goal.id, []);
  }
  for (const rel of requiresEdges) {
    parentsOf.get(rel.toId)?.push(rel.fromId);
    childrenOf.get(rel.fromId)?.push(rel.toId);
    neighborsOf.get(rel.fromId)?.push(rel.toId);
    neighborsOf.get(rel.toId)?.push(rel.fromId);
  }

  // 2. Partition into connected components (branches) + standalone goals
  const visited = new Set<string>();
  const branches: Goal[][] = [];
  const standalones: Goal[] = [];

  for (const goal of goals) {
    if (visited.has(goal.id)) continue;
    const queue = [goal.id];
    visited.add(goal.id);
    const component: Goal[] = [];

    while (queue.length > 0) {
      const currentId = queue.shift()!;
      const currentGoal = goalById.get(currentId);
      if (currentGoal) component.push(currentGoal);
      for (const nextId of neighborsOf.get(currentId) ?? []) {
        if (!visited.has(nextId)) {
          visited.add(nextId);
          queue.push(nextId);
        }
      }
    }

    if (component.length === 1) {
      standalones.push(component[0]!);
    } else {
      branches.push(component);
    }
  }

  // Sort larger branches first, then by primary tag for visual coherence
  branches.sort((a, b) => {
    if (b.length !== a.length) return b.length - a.length;
    const tagA = a[0]?.tagIds[0] ?? '';
    const tagB = b[0]?.tagIds[0] ?? '';
    return tagA.localeCompare(tagB);
  });

  const goalPositions = new Map<string, GoalPosition>();
  let cursorX = START_X;

  // 3. Layout each connected branch with barycenter crossing minimization
  branches.forEach((branchGoals, branchIndex) => {
    const rows = new Map<number, Goal[]>();
    for (const g of branchGoals) {
      const tier = depth.get(g.id) ?? 0;
      const list = rows.get(tier) ?? [];
      list.push(g);
      rows.set(tier, list);
    }

    const tierKeys = [...rows.keys()].sort((a, b) => a - b);

    // Initial order inside each row: group by primary tag
    for (const tier of tierKeys) {
      rows.get(tier)?.sort((a, b) => {
        const tagA = a.tagIds[0] ?? '';
        const tagB = b.tagIds[0] ?? '';
        return tagA.localeCompare(tagB);
      });
    }

    const orderIndex = new Map<string, number>();
    const syncOrderIndices = () => {
      for (const tier of tierKeys) {
        const row = rows.get(tier) ?? [];
        row.forEach((g, idx) => orderIndex.set(g.id, idx));
      }
    };
    syncOrderIndices();

    // 4 alternating barycenter passes (top-down + bottom-up)
    for (let iter = 0; iter < 4; iter += 1) {
      // Top-down: align children under average parent position
      for (let i = 1; i < tierKeys.length; i += 1) {
        const tier = tierKeys[i]!;
        const row = rows.get(tier) ?? [];
        row.sort((a, b) => {
          const avgA = averageIndex(parentsOf.get(a.id) ?? [], orderIndex);
          const avgB = averageIndex(parentsOf.get(b.id) ?? [], orderIndex);
          if (avgA !== avgB) return avgA - avgB;
          return (orderIndex.get(a.id) ?? 0) - (orderIndex.get(b.id) ?? 0);
        });
        syncOrderIndices();
      }

      // Bottom-up: align parents above average child position
      for (let i = tierKeys.length - 2; i >= 0; i -= 1) {
        const tier = tierKeys[i]!;
        const row = rows.get(tier) ?? [];
        row.sort((a, b) => {
          const avgA = averageIndex(childrenOf.get(a.id) ?? [], orderIndex);
          const avgB = averageIndex(childrenOf.get(b.id) ?? [], orderIndex);
          if (avgA !== avgB) return avgA - avgB;
          return (orderIndex.get(a.id) ?? 0) - (orderIndex.get(b.id) ?? 0);
        });
        syncOrderIndices();
      }
    }

    const maxCols = Math.max(1, ...tierKeys.map((t) => rows.get(t)?.length ?? 0));
    const branchWidth = maxCols * TILE_WIDTH + Math.max(0, maxCols - 1) * TILE_GAP_X;

    tierKeys.forEach((tier, visualRow) => {
      const row = rows.get(tier) ?? [];
      const rowWidth = row.length * TILE_WIDTH + Math.max(0, row.length - 1) * TILE_GAP_X;
      const rowStartX = cursorX + (branchWidth - rowWidth) / 2;
      const y = START_Y + visualRow * ROW_GAP_Y;

      row.forEach((g, colIdx) => {
        goalPositions.set(g.id, {
          x: rowStartX + colIdx * (TILE_WIDTH + TILE_GAP_X),
          y,
          tier,
          branchIndex,
        });
      });
    });

    cursorX += branchWidth + BRANCH_GAP_X;
  });

  // 4. Layout standalone goals in a clean side cluster grouped by primary tag
  if (standalones.length > 0) {
    standalones.sort((a, b) => {
      const tagA = a.tagIds[0] ?? '';
      const tagB = b.tagIds[0] ?? '';
      return tagA.localeCompare(tagB);
    });

    const cols = standalones.length <= 2 ? 1 : 2;
    const standaloneBranchIdx = branches.length;

    standalones.forEach((g, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      goalPositions.set(g.id, {
        x: cursorX + col * (TILE_WIDTH + TILE_GAP_X),
        y: START_Y + row * ROW_GAP_Y,
        tier: 0,
        branchIndex: standaloneBranchIdx,
      });
    });
  }

  return { goalPositions };
}

function averageIndex(ids: readonly string[], orderIndex: Map<string, number>): number {
  if (ids.length === 0) return Number.MAX_SAFE_INTEGER;
  let sum = 0;
  let count = 0;
  for (const id of ids) {
    const idx = orderIndex.get(id);
    if (idx !== undefined) {
      sum += idx;
      count += 1;
    }
  }
  return count > 0 ? sum / count : Number.MAX_SAFE_INTEGER;
}
