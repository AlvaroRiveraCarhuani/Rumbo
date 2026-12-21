import {
  DEFAULT_TAGS,
  type CycleLog,
  type CyclePlanState,
  type Goal,
  type GoalId,
  type GoalResource,
  type GoalResourceId,
  type Relation,
  type RelationId,
  type Tag,
} from '../domain/entities.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

/**
 * In-memory implementation of RumboRepository for fast unit tests and local demos.
 */
export class InMemoryRumboRepository implements RumboRepository {
  private readonly goals = new Map<GoalId, Goal>();
  private readonly relations = new Map<RelationId, Relation>();
  private readonly cycleLogs: CycleLog[] = [];
  private readonly tags = new Map<string, Tag>();
  private readonly cyclePlanStates = new Map<string, CyclePlanState>();
  private readonly goalResources = new Map<GoalResourceId, GoalResource>();

  constructor(initialTags: readonly Tag[] = DEFAULT_TAGS) {
    for (const tag of initialTags) {
      this.tags.set(tag.id, tag);
    }
  }

  private cyclePlanKey(goalId: GoalId, period: string): string {
    return `${goalId}::${period}`;
  }

  async listGoals(): Promise<readonly Goal[]> {
    return [...this.goals.values()];
  }

  async findGoalById(id: GoalId): Promise<Goal | undefined> {
    return this.goals.get(id);
  }

  async saveGoal(goal: Goal): Promise<void> {
    this.goals.set(goal.id, goal);
  }

  async listRelations(): Promise<readonly Relation[]> {
    return [...this.relations.values()];
  }

  async saveRelation(relation: Relation): Promise<void> {
    this.relations.set(relation.id, relation);
  }

  async deleteRelation(id: RelationId): Promise<void> {
    this.relations.delete(id);
  }

  async listCycleLogs(goalId?: GoalId): Promise<readonly CycleLog[]> {
    if (!goalId) return [...this.cycleLogs];
    return this.cycleLogs.filter((log) => log.goalId === goalId);
  }

  async saveCycleLog(log: CycleLog): Promise<void> {
    this.cycleLogs.push(log);
  }

  async listTags(): Promise<readonly Tag[]> {
    return [...this.tags.values()];
  }

  async saveTag(tag: Tag): Promise<void> {
    this.tags.set(tag.id, tag);
  }

  async findCyclePlanState(
    goalId: GoalId,
    period: string,
  ): Promise<CyclePlanState | undefined> {
    return this.cyclePlanStates.get(this.cyclePlanKey(goalId, period));
  }

  async listCyclePlanStates(period: string): Promise<readonly CyclePlanState[]> {
    return [...this.cyclePlanStates.values()].filter((s) => s.period === period);
  }

  async saveCyclePlanState(state: CyclePlanState): Promise<void> {
    this.cyclePlanStates.set(this.cyclePlanKey(state.goalId, state.period), state);
  }

  async deleteCyclePlanState(goalId: GoalId, period: string): Promise<void> {
    this.cyclePlanStates.delete(this.cyclePlanKey(goalId, period));
  }

  async listGoalResources(goalId?: GoalId): Promise<readonly GoalResource[]> {
    const all = [...this.goalResources.values()];
    if (!goalId) return all;
    return all.filter((r) => r.goalId === goalId);
  }

  async findGoalResourceById(
    id: GoalResourceId,
  ): Promise<GoalResource | undefined> {
    return this.goalResources.get(id);
  }

  async saveGoalResource(resource: GoalResource): Promise<void> {
    this.goalResources.set(resource.id, resource);
  }

  async deleteGoalResource(id: GoalResourceId): Promise<void> {
    this.goalResources.delete(id);
  }
}
