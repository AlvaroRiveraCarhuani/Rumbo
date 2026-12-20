import type { DomainResult, Goal, GoalId, GoalStatus } from '../domain/entities.js';
import { transitionGoalStatus } from '../domain/goal-rules.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

/**
 * Use case: updates a goal's own status after validating domain transition rules.
 */
export async function updateGoalStatus(
  repo: RumboRepository,
  goalId: GoalId,
  nextStatus: GoalStatus,
): Promise<DomainResult<Goal>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const transitioned = transitionGoalStatus(goal, nextStatus);
  if (!transitioned.ok) return transitioned;

  await repo.saveGoal(transitioned.value);
  return transitioned;
}
