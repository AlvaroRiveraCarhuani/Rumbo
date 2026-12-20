import type {
  CycleLog,
  Goal,
  GoalId,
  Relation,
  RelationId,
  Tag,
} from '../domain/entities.js';

/**
 * Persistence port for Rumbo.
 * Infrastructure adapters (SQLite/Drizzle, in-memory, etc.) implement this contract.
 */
export interface RumboRepository {
  listGoals(): Promise<readonly Goal[]>;
  findGoalById(id: GoalId): Promise<Goal | undefined>;
  saveGoal(goal: Goal): Promise<void>;

  listRelations(): Promise<readonly Relation[]>;
  saveRelation(relation: Relation): Promise<void>;
  deleteRelation(id: RelationId): Promise<void>;

  listCycleLogs(goalId?: GoalId): Promise<readonly CycleLog[]>;
  saveCycleLog(log: CycleLog): Promise<void>;

  listTags(): Promise<readonly Tag[]>;
  saveTag(tag: Tag): Promise<void>;
}
