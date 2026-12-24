import {
  DEFAULT_TAGS,
  type CycleLog,
  type CyclePlanState,
  type FocusSession,
  type FocusSessionId,
  type Goal,
  type GoalBenchmark,
  type GoalBenchmarkId,
  type GoalId,
  type GoalResource,
  type GoalResourceId,
  type ProgressEntry,
  type ProgressEntryId,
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
  private readonly progressEntries = new Map<ProgressEntryId, ProgressEntry>();
  private readonly goalBenchmarks = new Map<GoalBenchmarkId, GoalBenchmark>();
  private readonly focusSessions = new Map<FocusSessionId, FocusSession>();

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

  async listProgressEntries(goalId?: GoalId): Promise<readonly ProgressEntry[]> {
    const all = [...this.progressEntries.values()];
    if (!goalId) return all;
    return all.filter((entry) => entry.goalId === goalId);
  }

  async findProgressEntryById(
    id: ProgressEntryId,
  ): Promise<ProgressEntry | undefined> {
    return this.progressEntries.get(id);
  }

  async saveProgressEntry(entry: ProgressEntry): Promise<void> {
    this.progressEntries.set(entry.id, entry);
  }

  async deleteProgressEntry(id: ProgressEntryId): Promise<void> {
    this.progressEntries.delete(id);
  }

  async listGoalBenchmarks(goalId?: GoalId): Promise<readonly GoalBenchmark[]> {
    const all = [...this.goalBenchmarks.values()];
    if (!goalId) return all;
    return all.filter((benchmark) => benchmark.goalId === goalId);
  }

  async findGoalBenchmarkById(
    id: GoalBenchmarkId,
  ): Promise<GoalBenchmark | undefined> {
    return this.goalBenchmarks.get(id);
  }

  async saveGoalBenchmark(benchmark: GoalBenchmark): Promise<void> {
    this.goalBenchmarks.set(benchmark.id, benchmark);
  }

  async deleteGoalBenchmark(id: GoalBenchmarkId): Promise<void> {
    this.goalBenchmarks.delete(id);
  }

  async listFocusSessions(goalId?: GoalId): Promise<readonly FocusSession[]> {
    const all = [...this.focusSessions.values()];
    if (!goalId) return all;
    return all.filter((s) => s.goalId === goalId);
  }

  async saveFocusSession(session: FocusSession): Promise<void> {
    this.focusSessions.set(session.id, session);
  }

  async deleteFocusSession(id: FocusSessionId): Promise<void> {
    this.focusSessions.delete(id);
  }
}
