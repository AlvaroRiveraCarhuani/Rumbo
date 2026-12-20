import type { CycleLog, DomainResult, Goal, GoalId, Relation } from '../domain/entities.js';
import { recordCycle, type RecordCycleInput } from '../domain/cycle-rules.js';
import { transitionGoalStatus } from '../domain/goal-rules.js';
import { addRelation } from '../domain/graph-rules.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

export interface RecordGoalCycleCommand extends RecordCycleInput {
  readonly goalId: GoalId;
  readonly blockerRelationId?: string;
}

export interface RecordGoalCycleOutput {
  readonly log: CycleLog;
  readonly updatedGoal: Goal;
  readonly linkedRelation?: Relation;
}

/**
 * Use case: records a recurring cycle outcome with blameless diagnosis.
 * Supports optional recalibration side-effects explicitly chosen by the user:
 * - `pause`: pauses the goal without guilt.
 * - `link_blocker`: connects the diagnosed blocking goal as a `requires` prerequisite.
 */
export async function recordGoalCycle(
  repo: RumboRepository,
  command: RecordGoalCycleCommand,
): Promise<DomainResult<RecordGoalCycleOutput>> {
  const goal = await repo.findGoalById(command.goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${command.goalId}" not found.` };
  }

  const logged = recordCycle(goal, command);
  if (!logged.ok) return logged;

  let updatedGoal: Goal = goal;
  let linkedRelation: Relation | undefined;

  const diag = logged.value.diagnosis;
  if (diag?.actionTaken === 'pause') {
    const paused = transitionGoalStatus(goal, 'paused');
    if (!paused.ok) return paused;
    updatedGoal = paused.value;
  }

  if (diag?.actionTaken === 'link_blocker' && diag.blockingGoalId) {
    const [goals, relations] = await Promise.all([
      repo.listGoals(),
      repo.listRelations(),
    ]);
    const candidate: Relation = {
      id: command.blockerRelationId ?? `rel-${diag.blockingGoalId}-${goal.id}`,
      fromId: diag.blockingGoalId,
      toId: goal.id,
      kind: 'requires',
      note: 'Linked from cycle diagnosis',
    };
    const validated = addRelation(goals, relations, candidate);
    if (!validated.ok) return validated;
    linkedRelation = candidate;
  }

  await repo.saveCycleLog(logged.value);
  if (updatedGoal !== goal) {
    await repo.saveGoal(updatedGoal);
  }
  if (linkedRelation) {
    await repo.saveRelation(linkedRelation);
  }

  return {
    ok: true,
    value: { log: logged.value, updatedGoal, linkedRelation },
  };
}
