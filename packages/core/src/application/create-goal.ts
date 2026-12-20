import type { DomainResult, Goal, GoalId, Relation } from '../domain/entities.js';
import { buildGoal, type CreateGoalInput } from '../domain/goal-rules.js';
import { addRelation } from '../domain/graph-rules.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

export type CreateGoalCommand = CreateGoalInput & {
  readonly prerequisiteGoalId?: GoalId;
  readonly prerequisiteRelationId?: string;
};

export interface CreateGoalOutput {
  readonly goal: Goal;
  readonly relation?: Relation;
}

/**
 * Use case: creates a new goal and optionally links an existing prerequisite.
 */
export async function createGoal(
  repo: RumboRepository,
  command: CreateGoalCommand,
): Promise<DomainResult<CreateGoalOutput>> {
  const existing = await repo.findGoalById(command.id);
  if (existing) {
    return { ok: false, error: `Goal "${command.id}" already exists.` };
  }

  const built = buildGoal(command);
  if (!built.ok) return built;

  let createdRelation: Relation | undefined;

  if (command.prerequisiteGoalId) {
    const goals = await repo.listGoals();
    const relations = await repo.listRelations();

    const candidateRelation: Relation = {
      id:
        command.prerequisiteRelationId ??
        `rel-${command.prerequisiteGoalId}-${built.value.id}`,
      fromId: command.prerequisiteGoalId,
      toId: built.value.id,
      kind: 'requires',
    };

    const validated = addRelation([...goals, built.value], relations, candidateRelation);
    if (!validated.ok) return validated;

    createdRelation = candidateRelation;
  }

  await repo.saveGoal(built.value);
  if (createdRelation) {
    await repo.saveRelation(createdRelation);
  }

  return { ok: true, value: { goal: built.value, relation: createdRelation } };
}
