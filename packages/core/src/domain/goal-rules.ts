import {
  CADENCE_PRESETS,
  GOAL_MODULES,
  type Cadence,
  type CadenceInput,
  type CadencePreset,
  type CadenceUnit,
  type DomainResult,
  type Goal,
  type GoalId,
  type GoalModuleId,
  type GoalStatus,
  type SubGoal,
  type SubGoalId,
  type TagId,
} from './entities.js';

const VALID_CADENCE_UNITS = new Set<CadenceUnit>(['days', 'weeks', 'months', 'years']);
const VALID_GOAL_MODULES = new Set<string>(GOAL_MODULES);

export function normalizeGoalModule(
  input: GoalModuleId | null | undefined,
): DomainResult<GoalModuleId | undefined> {
  if (input === undefined || input === null) return { ok: true, value: undefined };
  if (!VALID_GOAL_MODULES.has(input)) {
    return { ok: false, error: `Unsupported goal module "${String(input)}".` };
  }
  return { ok: true, value: input === 'generic' ? undefined : input };
}

export interface CreateSubGoalInput {
  readonly id: SubGoalId;
  readonly title: string;
  readonly done?: boolean;
  readonly parentIds?: readonly SubGoalId[];
}

export type CreateGoalInput =
  | {
      readonly id: GoalId;
      readonly kind: 'finite';
      readonly title: string;
      readonly module?: GoalModuleId;
      readonly status?: GoalStatus;
      readonly tagIds?: readonly TagId[];
      readonly subGoals?: readonly CreateSubGoalInput[];
      readonly clarity?: string;
      readonly commitmentWhy?: string;
      readonly ifThenPlan?: string;
      readonly notes?: string;
    }
  | {
      readonly id: GoalId;
      readonly kind: 'recurring';
      readonly title: string;
      readonly module?: GoalModuleId;
      readonly cadence: CadenceInput;
      readonly status?: Exclude<GoalStatus, 'completed'>;
      readonly targetCount?: number;
      readonly tagIds?: readonly TagId[];
      readonly subGoals?: readonly CreateSubGoalInput[];
      readonly clarity?: string;
      readonly commitmentWhy?: string;
      readonly ifThenPlan?: string;
      readonly notes?: string;
    };

/**
 * Normalizes a preset string or custom interval into a canonical Cadence.
 */
export function normalizeCadence(input: CadenceInput): DomainResult<Cadence> {
  if (typeof input === 'string') {
    const preset = CADENCE_PRESETS[input as CadencePreset];
    if (!preset) {
      return { ok: false, error: `Unknown cadence preset "${input}".` };
    }
    return { ok: true, value: { ...preset } };
  }

  if (!Number.isInteger(input.every) || input.every < 1) {
    return {
      ok: false,
      error: 'Cadence interval "every" must be a positive integer.',
    };
  }

  if (!VALID_CADENCE_UNITS.has(input.unit)) {
    return { ok: false, error: `Unsupported cadence unit "${String(input.unit)}".` };
  }

  return { ok: true, value: { every: input.every, unit: input.unit } };
}

function normalizeSubGoals(
  inputs: readonly CreateSubGoalInput[] | undefined,
): DomainResult<readonly SubGoal[]> {
  if (!inputs || inputs.length === 0) {
    return { ok: true, value: [] };
  }

  const seenIds = new Set<string>();
  const normalized: SubGoal[] = [];

  for (const item of inputs) {
    const title = item.title.trim();
    if (title.length === 0) {
      return { ok: false, error: 'Sub-goal title cannot be empty.' };
    }
    if (seenIds.has(item.id)) {
      return { ok: false, error: `Duplicate sub-goal id "${item.id}".` };
    }
    seenIds.add(item.id);
    normalized.push({
      id: item.id,
      title,
      done: Boolean(item.done),
      parentIds: item.parentIds ? [...new Set(item.parentIds)] : [],
    });
  }

  return { ok: true, value: normalized };
}

/**
 * Pure factory that enforces Goal invariants at creation time.
 */
export function buildGoal(input: CreateGoalInput): DomainResult<Goal> {
  const title = input.title.trim();
  if (title.length === 0) {
    return { ok: false, error: 'Goal title cannot be empty.' };
  }

  const normalizedSubGoals = normalizeSubGoals(input.subGoals);
  if (!normalizedSubGoals.ok) return normalizedSubGoals;

  const normalizedModule = normalizeGoalModule(input.module);
  if (!normalizedModule.ok) return normalizedModule;

  const base = {
    id: input.id,
    title,
    module: normalizedModule.value,
    tagIds: input.tagIds ? [...new Set(input.tagIds)] : [],
    subGoals: normalizedSubGoals.value,
    clarity: input.clarity?.trim() || undefined,
    commitmentWhy: input.commitmentWhy?.trim() || undefined,
    ifThenPlan: input.ifThenPlan?.trim() || undefined,
    notes: input.notes?.trim() || undefined,
  };

  if (input.kind === 'finite') {
    return {
      ok: true,
      value: {
        ...base,
        kind: 'finite',
        status: input.status ?? 'active',
      },
    };
  }

  const normalizedCadence = normalizeCadence(input.cadence);
  if (!normalizedCadence.ok) return normalizedCadence;

  if (input.targetCount !== undefined && input.targetCount <= 0) {
    return { ok: false, error: 'Recurring goal targetCount must be greater than 0.' };
  }

  return {
    ok: true,
    value: {
      ...base,
      kind: 'recurring',
      cadence: normalizedCadence.value,
      targetCount: input.targetCount,
      status: input.status ?? 'active',
    },
  };
}

/**
 * Pure rule validating a status transition for a Goal.
 * Invariant: recurring goals can never transition to `completed`.
 */
export function transitionGoalStatus(
  goal: Goal,
  nextStatus: GoalStatus,
): DomainResult<Goal> {
  if (goal.kind === 'finite') {
    return { ok: true, value: { ...goal, status: nextStatus } };
  }

  if (nextStatus === 'completed') {
    return {
      ok: false,
      error: 'Recurring goals cannot be marked as completed; pause them instead.',
    };
  }

  return { ok: true, value: { ...goal, status: nextStatus } };
}

/**
 * Pure rule: appends an internal A -> B sub-goal to a Goal.
 */
export function addSubGoalToGoal(
  goal: Goal,
  input: CreateSubGoalInput,
): DomainResult<Goal> {
  const title = input.title.trim();
  if (title.length === 0) {
    return { ok: false, error: 'Sub-goal title cannot be empty.' };
  }
  if (goal.subGoals.some((sub) => sub.id === input.id)) {
    return { ok: false, error: `Sub-goal "${input.id}" already exists.` };
  }

  const existingIds = new Set(goal.subGoals.map((s) => s.id));
  const parentIds = input.parentIds
    ? [...new Set(input.parentIds)].filter((pid) => pid !== input.id)
    : [];
  for (const pid of parentIds) {
    if (!existingIds.has(pid)) {
      return { ok: false, error: `Parent sub-goal "${pid}" not found.` };
    }
  }

  const nextSubGoal: SubGoal = {
    id: input.id,
    title,
    done: Boolean(itemDone(input)),
    parentIds,
  };

  return {
    ok: true,
    value: {
      ...goal,
      subGoals: [...goal.subGoals, nextSubGoal],
    },
  };
}

function itemDone(input: CreateSubGoalInput): boolean {
  return Boolean(input.done);
}

/**
 * Pure rule: checks whether `targetId` is reachable from `startId` following
 * sub-goal parent -> child edges, used to keep the internal sub-graph a DAG.
 */
function canReachSubGoal(
  subGoals: readonly SubGoal[],
  startId: SubGoalId,
  targetId: SubGoalId,
): boolean {
  const childrenOf = new Map<SubGoalId, SubGoalId[]>();
  for (const sub of subGoals) {
    for (const pid of sub.parentIds) {
      const list = childrenOf.get(pid) ?? [];
      list.push(sub.id);
      childrenOf.set(pid, list);
    }
  }

  const visited = new Set<SubGoalId>();
  const stack: SubGoalId[] = [startId];
  while (stack.length > 0) {
    const current = stack.pop()!;
    if (current === targetId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const child of childrenOf.get(current) ?? []) {
      stack.push(child);
    }
  }
  return false;
}

/**
 * Pure rule: connects two internal sub-goals (`fromId -> toId`) enforcing DAG invariants.
 */
export function connectSubGoalsInGoal(
  goal: Goal,
  fromId: SubGoalId,
  toId: SubGoalId,
): DomainResult<Goal> {
  if (fromId === toId) {
    return { ok: false, error: 'A sub-goal cannot connect to itself.' };
  }
  const fromSub = goal.subGoals.find((s) => s.id === fromId);
  const toSub = goal.subGoals.find((s) => s.id === toId);
  if (!fromSub) {
    return { ok: false, error: `Sub-goal "${fromId}" not found.` };
  }
  if (!toSub) {
    return { ok: false, error: `Sub-goal "${toId}" not found.` };
  }
  if (toSub.parentIds.includes(fromId)) {
    return { ok: true, value: goal };
  }
  if (canReachSubGoal(goal.subGoals, toId, fromId)) {
    return { ok: false, error: 'Sub-goal connection would create a cycle.' };
  }

  return {
    ok: true,
    value: {
      ...goal,
      subGoals: goal.subGoals.map((sub) =>
        sub.id === toId
          ? { ...sub, parentIds: [...sub.parentIds, fromId] }
          : sub,
      ),
    },
  };
}

/**
 * Pure rule: removes an internal connection (`fromId -> toId`) between sub-goals.
 */
export function disconnectSubGoalsInGoal(
  goal: Goal,
  fromId: SubGoalId,
  toId: SubGoalId,
): DomainResult<Goal> {
  const toSub = goal.subGoals.find((s) => s.id === toId);
  if (!toSub) {
    return { ok: false, error: `Sub-goal "${toId}" not found.` };
  }

  return {
    ok: true,
    value: {
      ...goal,
      subGoals: goal.subGoals.map((sub) =>
        sub.id === toId
          ? { ...sub, parentIds: sub.parentIds.filter((pid) => pid !== fromId) }
          : sub,
      ),
    },
  };
}

/**
 * Pure rule: toggles completion of an internal sub-goal.
 */
export function toggleSubGoalInGoal(
  goal: Goal,
  subGoalId: SubGoalId,
): DomainResult<Goal> {
  const found = goal.subGoals.some((sub) => sub.id === subGoalId);
  if (!found) {
    return { ok: false, error: `Sub-goal "${subGoalId}" not found.` };
  }

  return {
    ok: true,
    value: {
      ...goal,
      subGoals: goal.subGoals.map((sub) =>
        sub.id === subGoalId ? { ...sub, done: !sub.done } : sub,
      ),
    },
  };
}

/**
 * Pure rule: renames an internal sub-goal of a goal.
 */
export function renameSubGoalInGoal(
  goal: Goal,
  subGoalId: SubGoalId,
  title: string,
): DomainResult<Goal> {
  const trimmed = title.trim();
  if (!trimmed) {
    return { ok: false, error: 'Sub-goal title cannot be empty.' };
  }
  const found = goal.subGoals.some((sub) => sub.id === subGoalId);
  if (!found) {
    return { ok: false, error: `Sub-goal "${subGoalId}" not found.` };
  }

  return {
    ok: true,
    value: {
      ...goal,
      subGoals: goal.subGoals.map((sub) =>
        sub.id === subGoalId ? { ...sub, title: trimmed } : sub,
      ),
    },
  };
}

/**
 * Pure rule: removes an internal sub-goal and cleans any incoming parent references.
 */
export function removeSubGoalFromGoal(
  goal: Goal,
  subGoalId: SubGoalId,
): DomainResult<Goal> {
  const found = goal.subGoals.some((sub) => sub.id === subGoalId);
  if (!found) {
    return { ok: false, error: `Sub-goal "${subGoalId}" not found.` };
  }

  return {
    ok: true,
    value: {
      ...goal,
      subGoals: goal.subGoals
        .filter((sub) => sub.id !== subGoalId)
        .map((sub) => ({
          ...sub,
          parentIds: sub.parentIds.filter((pid) => pid !== subGoalId),
        })),
    },
  };
}
