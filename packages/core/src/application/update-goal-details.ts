import type { DomainResult, Goal, GoalId, GoalModuleId } from '../domain/entities.js';
import { normalizeGoalModule } from '../domain/goal-rules.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

export interface UpdateGoalDetailsPatch {
  readonly title?: string;
  readonly module?: GoalModuleId | null;
  readonly tagIds?: readonly string[];
  readonly clarity?: string | null;
  readonly commitmentWhy?: string | null;
  readonly ifThenPlan?: string | null;
  readonly notes?: string | null;
}

function normalizeOptionalText(
  incoming: string | null | undefined,
  current: string | undefined,
): string | undefined {
  if (incoming === undefined) return current;
  if (incoming === null) return undefined;
  const trimmed = incoming.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Use case: updates editable human details of an existing goal (title, tags, motivation, backup plans, notes).
 */
export async function updateGoalDetails(
  repo: RumboRepository,
  goalId: GoalId,
  patch: UpdateGoalDetailsPatch,
): Promise<DomainResult<Goal>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }

  let nextTitle = goal.title;
  if (patch.title !== undefined) {
    const trimmed = patch.title.trim();
    if (!trimmed) {
      return { ok: false, error: 'Goal title cannot be empty.' };
    }
    nextTitle = trimmed;
  }

  let nextModule = goal.module;
  if (patch.module !== undefined) {
    const normalizedModule = normalizeGoalModule(patch.module);
    if (!normalizedModule.ok) return normalizedModule;
    nextModule = normalizedModule.value;
  }

  const nextTagIds =
    patch.tagIds !== undefined ? [...new Set(patch.tagIds)] : goal.tagIds;

  const updated: Goal = {
    ...goal,
    title: nextTitle,
    module: nextModule,
    tagIds: nextTagIds,
    clarity: normalizeOptionalText(patch.clarity, goal.clarity),
    commitmentWhy: normalizeOptionalText(patch.commitmentWhy, goal.commitmentWhy),
    ifThenPlan: normalizeOptionalText(patch.ifThenPlan, goal.ifThenPlan),
    notes: normalizeOptionalText(patch.notes, goal.notes),
  };

  await repo.saveGoal(updated);
  return { ok: true, value: updated };
}
