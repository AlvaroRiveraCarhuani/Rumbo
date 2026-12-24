import type {
  CycleLog,
  CyclePlanState,
  DomainResult,
  FocusSession,
  Goal,
  GoalId,
  GoalPeriodActivity,
  GoalPlanConfig,
  GoalResource,
  PlanBlock,
  PlanBlockId,
  PlanSlotDay,
  PlanTemplateId,
  ProgressEntry,
  ResolvedPeriodPlan,
} from '../domain/entities.js';
import { getFocusGoals } from '../domain/graph-rules.js';
import {
  getIsoWeekPeriodForDate,
  normalizeActiveDays,
  normalizeGoalPlanConfig,
  normalizePlanBlocks,
  parseIsoWeekPeriod,
  resolveGoalPlanForPeriod,
} from '../domain/plan-rules.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

export interface UpdatePeriodPlanPatch {
  readonly templateIdOverride?: PlanTemplateId | null;
  readonly customActiveDays?: readonly PlanSlotDay[] | null;
  readonly customBlocks?: readonly PlanBlock[] | null;
  readonly resetToTemplate?: boolean;
}

export interface PeriodScheduleEntry {
  readonly goal: Goal;
  readonly plan: ResolvedPeriodPlan;
  readonly resources: readonly GoalResource[];
  readonly activity: GoalPeriodActivity;
}

export interface PeriodSchedule {
  readonly period: string;
  readonly entries: readonly PeriodScheduleEntry[];
}

function isCyclePlanStateEmpty(state: CyclePlanState): boolean {
  return (
    state.templateIdOverride === undefined &&
    state.customActiveDays === undefined &&
    state.customBlocks === undefined &&
    state.completedBlockIds.length === 0
  );
}

/**
 * Use case: saves or replaces a goal's rotating weekly plan configuration.
 */
export async function saveGoalPlan(
  repo: RumboRepository,
  goalId: GoalId,
  config: GoalPlanConfig,
): Promise<DomainResult<Goal>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const normalized = normalizeGoalPlanConfig(config);
  if (!normalized.ok) return normalized;

  const updated: Goal = {
    ...goal,
    plan: normalized.value,
  };
  await repo.saveGoal(updated);
  return { ok: true, value: updated };
}

/**
 * Use case: resolves the effective weekly plan for a goal in a specific ISO week (`YYYY-Www`).
 */
export async function getGoalPeriodPlan(
  repo: RumboRepository,
  goalId: GoalId,
  period: string,
): Promise<DomainResult<ResolvedPeriodPlan>> {
  if (parseIsoWeekPeriod(period) === undefined) {
    return { ok: false, error: `Invalid period "${period}". Expected YYYY-Www.` };
  }

  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const cycleState = await repo.findCyclePlanState(goalId, period);
  return {
    ok: true,
    value: resolveGoalPlanForPeriod(goal, period, cycleState),
  };
}

/**
 * Use case: applies tactical overrides for a single ISO week without mutating base templates or goal status.
 */
export async function updateGoalPeriodPlan(
  repo: RumboRepository,
  goalId: GoalId,
  period: string,
  patch: UpdatePeriodPlanPatch,
): Promise<DomainResult<ResolvedPeriodPlan>> {
  if (parseIsoWeekPeriod(period) === undefined) {
    return { ok: false, error: `Invalid period "${period}". Expected YYYY-Www.` };
  }

  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const existing = await repo.findCyclePlanState(goalId, period);

  if (patch.resetToTemplate) {
    const baseResolved = resolveGoalPlanForPeriod(goal, period, undefined);
    const validIds = new Set(baseResolved.blocks.map((b) => b.id));
    const retainedCompleted = (existing?.completedBlockIds ?? []).filter((id) =>
      validIds.has(id),
    );

    if (retainedCompleted.length === 0) {
      await repo.deleteCyclePlanState(goalId, period);
      return { ok: true, value: baseResolved };
    }

    const resetState: CyclePlanState = {
      goalId,
      period,
      completedBlockIds: retainedCompleted,
    };
    await repo.saveCyclePlanState(resetState);
    return {
      ok: true,
      value: resolveGoalPlanForPeriod(goal, period, resetState),
    };
  }

  let nextTemplateIdOverride = existing?.templateIdOverride;
  if (patch.templateIdOverride === null) {
    nextTemplateIdOverride = undefined;
  } else if (patch.templateIdOverride !== undefined) {
    const exists = goal.plan?.templates.some(
      (t) => t.id === patch.templateIdOverride,
    );
    if (!exists) {
      return {
        ok: false,
        error: `Template "${patch.templateIdOverride}" not found in goal plan.`,
      };
    }
    nextTemplateIdOverride = patch.templateIdOverride;
  }

  let nextCustomBlocks = existing?.customBlocks;
  if (patch.customBlocks === null) {
    nextCustomBlocks = undefined;
  } else if (patch.customBlocks !== undefined) {
    const normalizedBlocks = normalizePlanBlocks(patch.customBlocks);
    if (!normalizedBlocks.ok) return normalizedBlocks;
    nextCustomBlocks = normalizedBlocks.value;
  }

  let nextCustomActiveDays = existing?.customActiveDays;
  if (patch.customActiveDays === null) {
    nextCustomActiveDays = undefined;
  } else if (patch.customActiveDays !== undefined) {
    const normalizedDays = normalizeActiveDays(
      patch.customActiveDays,
      nextCustomBlocks ?? [],
    );
    if (!normalizedDays.ok) return normalizedDays;
    nextCustomActiveDays = normalizedDays.value;
  } else if (nextCustomBlocks !== undefined && nextCustomActiveDays !== undefined) {
    const normalizedDays = normalizeActiveDays(
      nextCustomActiveDays,
      nextCustomBlocks,
    );
    if (!normalizedDays.ok) return normalizedDays;
    nextCustomActiveDays = normalizedDays.value;
  }

  const candidateState: CyclePlanState = {
    goalId,
    period,
    templateIdOverride: nextTemplateIdOverride,
    customActiveDays: nextCustomActiveDays,
    customBlocks: nextCustomBlocks,
    completedBlockIds: existing?.completedBlockIds ?? [],
  };

  const resolved = resolveGoalPlanForPeriod(goal, period, candidateState);
  const nextState: CyclePlanState = {
    ...candidateState,
    completedBlockIds: resolved.completedBlockIds,
  };

  if (isCyclePlanStateEmpty(nextState)) {
    await repo.deleteCyclePlanState(goalId, period);
  } else {
    await repo.saveCyclePlanState(nextState);
  }

  return { ok: true, value: resolved };
}

/**
 * Use case: toggles optional block completion for a given week.
 * Invariant: never modifies `goal.status`.
 */
export async function toggleGoalPeriodBlock(
  repo: RumboRepository,
  goalId: GoalId,
  period: string,
  blockId: PlanBlockId,
): Promise<DomainResult<ResolvedPeriodPlan>> {
  if (parseIsoWeekPeriod(period) === undefined) {
    return { ok: false, error: `Invalid period "${period}". Expected YYYY-Www.` };
  }

  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const existing = await repo.findCyclePlanState(goalId, period);
  const resolved = resolveGoalPlanForPeriod(goal, period, existing);

  if (!resolved.blocks.some((b) => b.id === blockId)) {
    return {
      ok: false,
      error: `Plan block "${blockId}" not found for period "${period}".`,
    };
  }

  const isDone = resolved.completedBlockIds.includes(blockId);
  const nextCompleted = isDone
    ? resolved.completedBlockIds.filter((id) => id !== blockId)
    : [...resolved.completedBlockIds, blockId];

  const nextState: CyclePlanState = {
    goalId,
    period,
    templateIdOverride: existing?.templateIdOverride,
    customActiveDays: existing?.customActiveDays,
    customBlocks: existing?.customBlocks,
    completedBlockIds: nextCompleted,
  };

  if (isCyclePlanStateEmpty(nextState)) {
    await repo.deleteCyclePlanState(goalId, period);
  } else {
    await repo.saveCyclePlanState(nextState);
  }

  return {
    ok: true,
    value: resolveGoalPlanForPeriod(goal, period, nextState),
  };
}

/**
 * Use case: aggregates active/at-risk goals with their resolved weekly plan and resources.
 * Excludes blocked, paused, and completed goals.
 */
export async function getPeriodSchedule(
  repo: RumboRepository,
  period: string,
): Promise<DomainResult<PeriodSchedule>> {
  if (parseIsoWeekPeriod(period) === undefined) {
    return { ok: false, error: `Invalid period "${period}". Expected YYYY-Www.` };
  }

  const [goals, periodStates, allResources, allFocusSessions, allProgress, allCycles] =
    await Promise.all([
      repo.listGoals(),
      repo.listCyclePlanStates(period),
      repo.listGoalResources(),
      repo.listFocusSessions(),
      repo.listProgressEntries(),
      repo.listCycleLogs(),
    ]);

  const stateByGoalId = new Map(periodStates.map((s) => [s.goalId, s]));
  const resourcesByGoalId = new Map<GoalId, GoalResource[]>();
  for (const res of allResources) {
    const list = resourcesByGoalId.get(res.goalId) ?? [];
    list.push(res);
    resourcesByGoalId.set(res.goalId, list);
  }

  const focusByGoalId = new Map<GoalId, FocusSession[]>();
  for (const session of allFocusSessions) {
    if (getIsoWeekPeriodForDate(session.endedAt) !== period) continue;
    const list = focusByGoalId.get(session.goalId) ?? [];
    list.push(session);
    focusByGoalId.set(session.goalId, list);
  }

  const progressByGoalId = new Map<GoalId, ProgressEntry[]>();
  for (const entry of allProgress) {
    if (getIsoWeekPeriodForDate(entry.date) !== period) continue;
    const list = progressByGoalId.get(entry.goalId) ?? [];
    list.push(entry);
    progressByGoalId.set(entry.goalId, list);
  }

  const cyclesByGoalId = new Map<GoalId, CycleLog[]>();
  for (const log of allCycles) {
    if (log.period !== period) continue;
    const list = cyclesByGoalId.get(log.goalId) ?? [];
    list.push(log);
    cyclesByGoalId.set(log.goalId, list);
  }

  const focusGoals = getFocusGoals(goals);
  const entries: PeriodScheduleEntry[] = focusGoals.map((goal) => {
    const plan = resolveGoalPlanForPeriod(goal, period, stateByGoalId.get(goal.id));
    const goalFocus = focusByGoalId.get(goal.id) ?? [];
    const goalProgress = progressByGoalId.get(goal.id) ?? [];
    const goalCycles = cyclesByGoalId.get(goal.id) ?? [];

    let focusCompletedBlocks = 0;
    let focusTotalSeconds = 0;
    let focusAnnulledBlocks = 0;
    for (const s of goalFocus) {
      if (s.outcome === 'completed') {
        focusCompletedBlocks += 1;
        focusTotalSeconds += s.actualDurationSec;
      } else {
        focusAnnulledBlocks += 1;
      }
    }

    let cycleCompletedCount = 0;
    let cyclePartialCount = 0;
    let cycleMissedCount = 0;
    for (const log of goalCycles) {
      if (log.outcome === 'completed') cycleCompletedCount += 1;
      else if (log.outcome === 'partial') cyclePartialCount += 1;
      else cycleMissedCount += 1;
    }

    return {
      goal,
      plan,
      resources: resourcesByGoalId.get(goal.id) ?? [],
      activity: {
        focusCompletedBlocks,
        focusTotalSeconds,
        focusAnnulledBlocks,
        progressEntriesCount: goalProgress.length,
        completedBlocksCount: plan.completedBlockIds.length,
        totalBlocksCount: plan.blocks.length,
        cycleCompletedCount,
        cyclePartialCount,
        cycleMissedCount,
      },
    };
  });

  return {
    ok: true,
    value: { period, entries },
  };
}
