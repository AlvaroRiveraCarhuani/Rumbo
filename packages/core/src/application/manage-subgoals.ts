import type { DomainResult, Goal, GoalId, SubGoalId } from '../domain/entities.js';
import {
  addSubGoalToGoal,
  connectSubGoalsInGoal,
  disconnectSubGoalsInGoal,
  removeSubGoalFromGoal,
  renameSubGoalInGoal,
  toggleSubGoalInGoal,
  type CreateSubGoalInput,
} from '../domain/goal-rules.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

/**
 * Use case: adds an internal sub-goal (step from A to B) to an existing goal.
 */
export async function addGoalSubGoal(
  repo: RumboRepository,
  goalId: GoalId,
  input: CreateSubGoalInput,
): Promise<DomainResult<Goal>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const updated = addSubGoalToGoal(goal, input);
  if (!updated.ok) return updated;

  await repo.saveGoal(updated.value);
  return updated;
}

/**
 * Use case: connects two internal sub-goals (`fromId -> toId`) inside a goal.
 */
export async function connectGoalSubGoals(
  repo: RumboRepository,
  goalId: GoalId,
  fromId: SubGoalId,
  toId: SubGoalId,
): Promise<DomainResult<Goal>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const updated = connectSubGoalsInGoal(goal, fromId, toId);
  if (!updated.ok) return updated;

  await repo.saveGoal(updated.value);
  return updated;
}

/**
 * Use case: disconnects two internal sub-goals (`fromId -> toId`) inside a goal.
 */
export async function disconnectGoalSubGoals(
  repo: RumboRepository,
  goalId: GoalId,
  fromId: SubGoalId,
  toId: SubGoalId,
): Promise<DomainResult<Goal>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const updated = disconnectSubGoalsInGoal(goal, fromId, toId);
  if (!updated.ok) return updated;

  await repo.saveGoal(updated.value);
  return updated;
}

/**
 * Use case: toggles completion of an internal sub-goal on an existing goal.
 */
export async function toggleGoalSubGoal(
  repo: RumboRepository,
  goalId: GoalId,
  subGoalId: SubGoalId,
): Promise<DomainResult<Goal>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const updated = toggleSubGoalInGoal(goal, subGoalId);
  if (!updated.ok) return updated;

  await repo.saveGoal(updated.value);
  return updated;
}

/**
 * Use case: renames an internal sub-goal on an existing goal.
 */
export async function renameGoalSubGoal(
  repo: RumboRepository,
  goalId: GoalId,
  subGoalId: SubGoalId,
  title: string,
): Promise<DomainResult<Goal>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const updated = renameSubGoalInGoal(goal, subGoalId, title);
  if (!updated.ok) return updated;

  await repo.saveGoal(updated.value);
  return updated;
}

/**
 * Use case: removes an internal sub-goal from an existing goal.
 */
export async function removeGoalSubGoal(
  repo: RumboRepository,
  goalId: GoalId,
  subGoalId: SubGoalId,
): Promise<DomainResult<Goal>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  const updated = removeSubGoalFromGoal(goal, subGoalId);
  if (!updated.ok) return updated;

  await repo.saveGoal(updated.value);
  return updated;
}
