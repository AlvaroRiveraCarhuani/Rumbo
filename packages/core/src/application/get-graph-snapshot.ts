import type {
  DerivedGoalSignals,
  Goal,
  GoalId,
  Relation,
  Tag,
} from '../domain/entities.js';
import { computeDerivedSignals, getFocusGoals } from '../domain/graph-rules.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

export interface GraphSnapshot {
  readonly goals: readonly Goal[];
  readonly relations: readonly Relation[];
  readonly tags: readonly Tag[];
  readonly focusGoals: readonly Goal[];
  readonly derivedSignals: ReadonlyMap<GoalId, DerivedGoalSignals>;
}

/**
 * Use case: loads the full goal network and computes derived signals and weekly focus goals.
 */
export async function getGraphSnapshot(
  repo: RumboRepository,
): Promise<GraphSnapshot> {
  const [goals, relations, tags] = await Promise.all([
    repo.listGoals(),
    repo.listRelations(),
    repo.listTags(),
  ]);

  return {
    goals,
    relations,
    tags,
    focusGoals: getFocusGoals(goals),
    derivedSignals: computeDerivedSignals(goals, relations),
  };
}
