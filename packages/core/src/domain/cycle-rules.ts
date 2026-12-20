import type {
  CycleLog,
  CycleLogId,
  CycleOutcome,
  Diagnosis,
  DomainResult,
  Goal,
} from './entities.js';

export interface RecordCycleInput {
  readonly id: CycleLogId;
  readonly period: string;
  readonly outcome: CycleOutcome;
  readonly progressCount?: number;
  readonly diagnosis?: Diagnosis;
}

/**
 * Validates and creates a cycle log for a recurring goal.
 * Enforces human-in-the-loop diagnosis when a cycle is missed.
 */
export function recordCycle(
  goal: Goal,
  input: RecordCycleInput,
): DomainResult<CycleLog> {
  if (goal.kind !== 'recurring') {
    return {
      ok: false,
      error: 'Cycle logs apply only to recurring goals.',
    };
  }

  if (input.period.trim().length === 0) {
    return { ok: false, error: 'Period cannot be empty.' };
  }

  if (input.outcome === 'missed' && !input.diagnosis) {
    return {
      ok: false,
      error: 'A missed cycle requires a user-confirmed diagnosis.',
    };
  }

  if (input.diagnosis) {
    if (input.diagnosis.cause === 'blocked_by_goal') {
      if (!input.diagnosis.blockingGoalId) {
        return {
          ok: false,
          error: 'A blocked_by_goal diagnosis must reference a blockingGoalId.',
        };
      }
      if (input.diagnosis.blockingGoalId === goal.id) {
        return {
          ok: false,
          error: 'A goal cannot be diagnosed as blocked by itself.',
        };
      }
    }

    if (
      input.diagnosis.cause === 'resource_shortage' &&
      !input.diagnosis.missingResource
    ) {
      return {
        ok: false,
        error: 'A resource_shortage diagnosis must specify the missingResource.',
      };
    }
  }

  return {
    ok: true,
    value: {
      id: input.id,
      goalId: goal.id,
      period: input.period.trim(),
      outcome: input.outcome,
      progressCount: input.progressCount,
      diagnosis: input.diagnosis,
    },
  };
}
