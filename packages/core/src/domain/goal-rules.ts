import type {
  Cadence,
  DomainResult,
  Goal,
  GoalId,
  GoalStatus,
  TagId,
} from './entities.js';

export type CreateGoalInput =
  | {
      readonly id: GoalId;
      readonly kind: 'finite';
      readonly title: string;
      readonly status?: GoalStatus;
      readonly tagIds?: readonly TagId[];
      readonly clarity?: string;
      readonly commitmentWhy?: string;
      readonly ifThenPlan?: string;
      readonly notes?: string;
    }
  | {
      readonly id: GoalId;
      readonly kind: 'recurring';
      readonly title: string;
      readonly cadence: Cadence;
      readonly status?: Exclude<GoalStatus, 'completed'>;
      readonly targetCount?: number;
      readonly tagIds?: readonly TagId[];
      readonly clarity?: string;
      readonly commitmentWhy?: string;
      readonly ifThenPlan?: string;
      readonly notes?: string;
    };

/**
 * Pure factory that enforces Goal invariants at creation time.
 */
export function buildGoal(input: CreateGoalInput): DomainResult<Goal> {
  const title = input.title.trim();
  if (title.length === 0) {
    return { ok: false, error: 'Goal title cannot be empty.' };
  }

  const base = {
    id: input.id,
    title,
    tagIds: input.tagIds ? [...new Set(input.tagIds)] : [],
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

  if (input.targetCount !== undefined && input.targetCount <= 0) {
    return { ok: false, error: 'Recurring goal targetCount must be greater than 0.' };
  }

  return {
    ok: true,
    value: {
      ...base,
      kind: 'recurring',
      cadence: input.cadence,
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
