import { and, eq } from 'drizzle-orm';
import {
  CADENCE_PRESETS,
  normalizeCadence,
  type Cadence,
  type CadenceInput,
  type CycleLog,
  type CyclePlanState,
  type Diagnosis,
  type FocusInterruption,
  type FocusModeId,
  type FocusSession,
  type FocusSessionId,
  type FocusSessionOutcome,
  type Goal,
  type GoalBenchmark,
  type GoalBenchmarkEntry,
  type GoalBenchmarkId,
  type GoalId,
  type GoalModuleId,
  type GoalPlanConfig,
  type GoalResource,
  type GoalResourceId,
  type PlanBlock,
  type PlanSlotDay,
  type ProgressEntry,
  type ProgressEntryId,
  type RecurringStatus,
  type Relation,
  type RelationId,
  type RumboRepository,
  type SubGoal,
  type Tag,
} from '@rumbo/core';
import type { RumboDatabase } from '../db/client.js';
import {
  cycleLogsTable,
  cyclePlanStatesTable,
  focusSessionsTable,
  goalBenchmarksTable,
  goalResourcesTable,
  goalsTable,
  progressEntriesTable,
  relationsTable,
  tagsTable,
} from '../db/schema.js';

type GoalRow = typeof goalsTable.$inferSelect;
type RelationRow = typeof relationsTable.$inferSelect;
type CycleLogRow = typeof cycleLogsTable.$inferSelect;
type CyclePlanStateRow = typeof cyclePlanStatesTable.$inferSelect;
type GoalResourceRow = typeof goalResourcesTable.$inferSelect;
type ProgressEntryRow = typeof progressEntriesTable.$inferSelect;
type GoalBenchmarkRow = typeof goalBenchmarksTable.$inferSelect;
type FocusSessionRow = typeof focusSessionsTable.$inferSelect;

function toDomainFocusSession(row: FocusSessionRow): FocusSession {
  let interruptions: FocusInterruption[] = [];
  try {
    interruptions = JSON.parse(row.interruptionsJson) as FocusInterruption[];
  } catch {
    interruptions = [];
  }
  return {
    id: row.id,
    goalId: row.goalId,
    subGoalId: row.subGoalId ?? undefined,
    taskTitle: row.taskTitle,
    mode: row.mode as FocusModeId,
    plannedDurationSec: row.plannedDurationSec,
    actualDurationSec: row.actualDurationSec,
    estimatedBlocks: row.estimatedBlocks ?? undefined,
    outcome: row.outcome as FocusSessionOutcome,
    annulReason: row.annulReason ?? undefined,
    interruptions,
    startedAt: row.startedAt,
    endedAt: row.endedAt,
  };
}

function parseStoredCadence(raw: string | null): Cadence {
  if (!raw) return { ...CADENCE_PRESETS.weekly };
  try {
    const parsed = JSON.parse(raw) as CadenceInput;
    const normalized = normalizeCadence(parsed);
    if (normalized.ok) return normalized.value;
  } catch {
    // Legacy rows stored bare strings like "weekly" or "monthly"
    const normalized = normalizeCadence(raw as CadenceInput);
    if (normalized.ok) return normalized.value;
  }
  return { ...CADENCE_PRESETS.weekly };
}

function toDomainGoal(row: GoalRow): Goal {
  const tagIds = JSON.parse(row.tagIdsJson) as string[];
  const rawSubGoals = row.subGoalsJson
    ? (JSON.parse(row.subGoalsJson) as Array<Partial<SubGoal> & { id: string; title: string }>)
    : [];
  const subGoals: SubGoal[] = rawSubGoals.map((sub) => ({
    id: sub.id,
    title: sub.title,
    done: Boolean(sub.done),
    parentIds: Array.isArray(sub.parentIds) ? sub.parentIds : [],
  }));
  const base = {
    id: row.id,
    title: row.title,
    module: (row.module as GoalModuleId | null) ?? undefined,
    tagIds,
    subGoals,
    plan: row.planJson
      ? (JSON.parse(row.planJson) as GoalPlanConfig)
      : undefined,
    clarity: row.clarity ?? undefined,
    commitmentWhy: row.commitmentWhy ?? undefined,
    ifThenPlan: row.ifThenPlan ?? undefined,
    notes: row.notes ?? undefined,
  };

  if (row.kind === 'finite') {
    return {
      ...base,
      kind: 'finite',
      status: row.status,
    };
  }

  return {
    ...base,
    kind: 'recurring',
    status: row.status as RecurringStatus,
    cadence: parseStoredCadence(row.cadence),
    targetCount: row.targetCount ?? undefined,
  };
}

function toDomainRelation(row: RelationRow): Relation {
  if (row.kind === 'competes_with') {
    return {
      id: row.id,
      fromId: row.fromId,
      toId: row.toId,
      kind: 'competes_with',
      sharedResource: row.sharedResource ?? 'time',
      note: row.note ?? undefined,
    };
  }

  return {
    id: row.id,
    fromId: row.fromId,
    toId: row.toId,
    kind: row.kind,
    note: row.note ?? undefined,
  };
}

function toDomainCycleLog(row: CycleLogRow): CycleLog {
  return {
    id: row.id,
    goalId: row.goalId,
    period: row.period,
    outcome: row.outcome,
    progressCount: row.progressCount ?? undefined,
    diagnosis: row.diagnosisJson
      ? (JSON.parse(row.diagnosisJson) as Diagnosis)
      : undefined,
  };
}

function toDomainCyclePlanState(row: CyclePlanStateRow): CyclePlanState {
  return {
    goalId: row.goalId,
    period: row.period,
    templateIdOverride: row.templateIdOverride ?? undefined,
    customActiveDays: row.customActiveDaysJson
      ? (JSON.parse(row.customActiveDaysJson) as PlanSlotDay[])
      : undefined,
    customBlocks: row.customBlocksJson
      ? (JSON.parse(row.customBlocksJson) as PlanBlock[])
      : undefined,
    completedBlockIds: row.completedBlockIdsJson
      ? (JSON.parse(row.completedBlockIdsJson) as string[])
      : [],
  };
}

function toDomainGoalResource(row: GoalResourceRow): GoalResource {
  return {
    id: row.id,
    goalId: row.goalId,
    blockId: row.blockId ?? undefined,
    kind: row.kind,
    title: row.title,
    content: row.content ?? undefined,
    url: row.url ?? undefined,
    storagePath: row.storagePath ?? undefined,
    mimeType: row.mimeType ?? undefined,
    createdAt: row.createdAt,
  };
}

function toDomainProgressEntry(row: ProgressEntryRow): ProgressEntry {
  return {
    id: row.id,
    goalId: row.goalId,
    date: row.date,
    weightKg:
      row.weightKg !== null && row.weightKg !== undefined
        ? Number(row.weightKg)
        : undefined,
    note: row.note ?? undefined,
    photoUrl: row.photoUrl ?? undefined,
    photoStoragePath: row.photoStoragePath ?? undefined,
    createdAt: row.createdAt,
  };
}

function toDomainGoalBenchmark(row: GoalBenchmarkRow): GoalBenchmark {
  let entries: GoalBenchmarkEntry[] = [];
  if (row.entriesJson) {
    try {
      const parsed = JSON.parse(row.entriesJson) as GoalBenchmarkEntry[];
      if (Array.isArray(parsed)) entries = parsed;
    } catch {
      entries = [];
    }
  }
  return {
    id: row.id,
    goalId: row.goalId,
    name: row.name,
    unit: row.unit,
    entries,
    createdAt: row.createdAt,
  };
}

/**
 * SQLite + Drizzle adapter implementing the @rumbo/core RumboRepository port.
 */
export class DrizzleRumboRepository implements RumboRepository {
  constructor(private readonly db: RumboDatabase) {}

  async listGoals(): Promise<readonly Goal[]> {
    const rows = this.db.select().from(goalsTable).all();
    return rows.map(toDomainGoal);
  }

  async findGoalById(id: GoalId): Promise<Goal | undefined> {
    const row = this.db
      .select()
      .from(goalsTable)
      .where(eq(goalsTable.id, id))
      .get();
    return row ? toDomainGoal(row) : undefined;
  }

  async saveGoal(goal: Goal): Promise<void> {
    const values = {
      id: goal.id,
      kind: goal.kind,
      title: goal.title,
      module: goal.module ?? null,
      status: goal.status,
      cadence: goal.kind === 'recurring' ? JSON.stringify(goal.cadence) : null,
      targetCount:
        goal.kind === 'recurring' ? (goal.targetCount ?? null) : null,
      tagIdsJson: JSON.stringify(goal.tagIds),
      subGoalsJson: JSON.stringify(goal.subGoals),
      planJson: goal.plan ? JSON.stringify(goal.plan) : null,
      clarity: goal.clarity ?? null,
      commitmentWhy: goal.commitmentWhy ?? null,
      ifThenPlan: goal.ifThenPlan ?? null,
      notes: goal.notes ?? null,
    };

    this.db
      .insert(goalsTable)
      .values(values)
      .onConflictDoUpdate({
        target: goalsTable.id,
        set: values,
      })
      .run();
  }

  async listRelations(): Promise<readonly Relation[]> {
    const rows = this.db.select().from(relationsTable).all();
    return rows.map(toDomainRelation);
  }

  async saveRelation(relation: Relation): Promise<void> {
    const values = {
      id: relation.id,
      fromId: relation.fromId,
      toId: relation.toId,
      kind: relation.kind,
      sharedResource:
        relation.kind === 'competes_with' ? relation.sharedResource : null,
      note: relation.note ?? null,
    };

    this.db
      .insert(relationsTable)
      .values(values)
      .onConflictDoUpdate({
        target: relationsTable.id,
        set: values,
      })
      .run();
  }

  async deleteRelation(id: RelationId): Promise<void> {
    this.db.delete(relationsTable).where(eq(relationsTable.id, id)).run();
  }

  async listCycleLogs(goalId?: GoalId): Promise<readonly CycleLog[]> {
    const rows = goalId
      ? this.db
          .select()
          .from(cycleLogsTable)
          .where(eq(cycleLogsTable.goalId, goalId))
          .all()
      : this.db.select().from(cycleLogsTable).all();
    return rows.map(toDomainCycleLog);
  }

  async saveCycleLog(log: CycleLog): Promise<void> {
    const values = {
      id: log.id,
      goalId: log.goalId,
      period: log.period,
      outcome: log.outcome,
      progressCount: log.progressCount ?? null,
      diagnosisJson: log.diagnosis ? JSON.stringify(log.diagnosis) : null,
    };

    this.db
      .insert(cycleLogsTable)
      .values(values)
      .onConflictDoUpdate({
        target: cycleLogsTable.id,
        set: values,
      })
      .run();
  }

  async listTags(): Promise<readonly Tag[]> {
    return this.db.select().from(tagsTable).all();
  }

  async saveTag(tag: Tag): Promise<void> {
    this.db
      .insert(tagsTable)
      .values({ id: tag.id, name: tag.name, color: tag.color })
      .onConflictDoUpdate({
        target: tagsTable.id,
        set: { name: tag.name, color: tag.color },
      })
      .run();
  }

  async findCyclePlanState(
    goalId: GoalId,
    period: string,
  ): Promise<CyclePlanState | undefined> {
    const row = this.db
      .select()
      .from(cyclePlanStatesTable)
      .where(
        and(
          eq(cyclePlanStatesTable.goalId, goalId),
          eq(cyclePlanStatesTable.period, period),
        ),
      )
      .get();
    return row ? toDomainCyclePlanState(row) : undefined;
  }

  async listCyclePlanStates(period: string): Promise<readonly CyclePlanState[]> {
    const rows = this.db
      .select()
      .from(cyclePlanStatesTable)
      .where(eq(cyclePlanStatesTable.period, period))
      .all();
    return rows.map(toDomainCyclePlanState);
  }

  async saveCyclePlanState(state: CyclePlanState): Promise<void> {
    const values = {
      goalId: state.goalId,
      period: state.period,
      templateIdOverride: state.templateIdOverride ?? null,
      customActiveDaysJson:
        state.customActiveDays !== undefined
          ? JSON.stringify(state.customActiveDays)
          : null,
      customBlocksJson:
        state.customBlocks !== undefined
          ? JSON.stringify(state.customBlocks)
          : null,
      completedBlockIdsJson: JSON.stringify(state.completedBlockIds),
    };

    this.db
      .insert(cyclePlanStatesTable)
      .values(values)
      .onConflictDoUpdate({
        target: [cyclePlanStatesTable.goalId, cyclePlanStatesTable.period],
        set: values,
      })
      .run();
  }

  async deleteCyclePlanState(goalId: GoalId, period: string): Promise<void> {
    this.db
      .delete(cyclePlanStatesTable)
      .where(
        and(
          eq(cyclePlanStatesTable.goalId, goalId),
          eq(cyclePlanStatesTable.period, period),
        ),
      )
      .run();
  }

  async listGoalResources(goalId?: GoalId): Promise<readonly GoalResource[]> {
    const rows = goalId
      ? this.db
          .select()
          .from(goalResourcesTable)
          .where(eq(goalResourcesTable.goalId, goalId))
          .all()
      : this.db.select().from(goalResourcesTable).all();
    return rows.map(toDomainGoalResource);
  }

  async findGoalResourceById(
    id: GoalResourceId,
  ): Promise<GoalResource | undefined> {
    const row = this.db
      .select()
      .from(goalResourcesTable)
      .where(eq(goalResourcesTable.id, id))
      .get();
    return row ? toDomainGoalResource(row) : undefined;
  }

  async saveGoalResource(resource: GoalResource): Promise<void> {
    const values = {
      id: resource.id,
      goalId: resource.goalId,
      blockId: resource.blockId ?? null,
      kind: resource.kind,
      title: resource.title,
      content: resource.content ?? null,
      url: resource.url ?? null,
      storagePath: resource.storagePath ?? null,
      mimeType: resource.mimeType ?? null,
      createdAt: resource.createdAt,
    };

    this.db
      .insert(goalResourcesTable)
      .values(values)
      .onConflictDoUpdate({
        target: goalResourcesTable.id,
        set: values,
      })
      .run();
  }

  async deleteGoalResource(id: GoalResourceId): Promise<void> {
    this.db
      .delete(goalResourcesTable)
      .where(eq(goalResourcesTable.id, id))
      .run();
  }

  async listProgressEntries(
    goalId?: GoalId,
  ): Promise<readonly ProgressEntry[]> {
    const rows = goalId
      ? this.db
          .select()
          .from(progressEntriesTable)
          .where(eq(progressEntriesTable.goalId, goalId))
          .all()
      : this.db.select().from(progressEntriesTable).all();
    return rows.map(toDomainProgressEntry);
  }

  async findProgressEntryById(
    id: ProgressEntryId,
  ): Promise<ProgressEntry | undefined> {
    const row = this.db
      .select()
      .from(progressEntriesTable)
      .where(eq(progressEntriesTable.id, id))
      .get();
    return row ? toDomainProgressEntry(row) : undefined;
  }

  async saveProgressEntry(entry: ProgressEntry): Promise<void> {
    const values = {
      id: entry.id,
      goalId: entry.goalId,
      date: entry.date,
      weightKg: entry.weightKg ?? null,
      note: entry.note ?? null,
      photoUrl: entry.photoUrl ?? null,
      photoStoragePath: entry.photoStoragePath ?? null,
      createdAt: entry.createdAt,
    };
    this.db
      .insert(progressEntriesTable)
      .values(values)
      .onConflictDoUpdate({
        target: progressEntriesTable.id,
        set: values,
      })
      .run();
  }

  async deleteProgressEntry(id: ProgressEntryId): Promise<void> {
    this.db
      .delete(progressEntriesTable)
      .where(eq(progressEntriesTable.id, id))
      .run();
  }

  async listGoalBenchmarks(goalId?: GoalId): Promise<readonly GoalBenchmark[]> {
    const rows = goalId
      ? this.db
          .select()
          .from(goalBenchmarksTable)
          .where(eq(goalBenchmarksTable.goalId, goalId))
          .all()
      : this.db.select().from(goalBenchmarksTable).all();
    return rows.map(toDomainGoalBenchmark);
  }

  async findGoalBenchmarkById(
    id: GoalBenchmarkId,
  ): Promise<GoalBenchmark | undefined> {
    const row = this.db
      .select()
      .from(goalBenchmarksTable)
      .where(eq(goalBenchmarksTable.id, id))
      .get();
    return row ? toDomainGoalBenchmark(row) : undefined;
  }

  async saveGoalBenchmark(benchmark: GoalBenchmark): Promise<void> {
    const values = {
      id: benchmark.id,
      goalId: benchmark.goalId,
      name: benchmark.name,
      unit: benchmark.unit,
      entriesJson: JSON.stringify(benchmark.entries),
      createdAt: benchmark.createdAt,
    };
    this.db
      .insert(goalBenchmarksTable)
      .values(values)
      .onConflictDoUpdate({
        target: goalBenchmarksTable.id,
        set: values,
      })
      .run();
  }

  async deleteGoalBenchmark(id: GoalBenchmarkId): Promise<void> {
    this.db
      .delete(goalBenchmarksTable)
      .where(eq(goalBenchmarksTable.id, id))
      .run();
  }

  async listFocusSessions(goalId?: GoalId): Promise<readonly FocusSession[]> {
    const rows = goalId
      ? this.db
          .select()
          .from(focusSessionsTable)
          .where(eq(focusSessionsTable.goalId, goalId))
          .all()
      : this.db.select().from(focusSessionsTable).all();
    return rows.map(toDomainFocusSession);
  }

  async saveFocusSession(session: FocusSession): Promise<void> {
    const values = {
      id: session.id,
      goalId: session.goalId,
      subGoalId: session.subGoalId ?? null,
      taskTitle: session.taskTitle,
      mode: session.mode,
      plannedDurationSec: session.plannedDurationSec,
      actualDurationSec: session.actualDurationSec,
      estimatedBlocks: session.estimatedBlocks ?? null,
      outcome: session.outcome,
      annulReason: session.annulReason ?? null,
      interruptionsJson: JSON.stringify(session.interruptions),
      startedAt: session.startedAt,
      endedAt: session.endedAt,
    };
    this.db
      .insert(focusSessionsTable)
      .values(values)
      .onConflictDoUpdate({
        target: focusSessionsTable.id,
        set: values,
      })
      .run();
  }

  async deleteFocusSession(id: FocusSessionId): Promise<void> {
    this.db
      .delete(focusSessionsTable)
      .where(eq(focusSessionsTable.id, id))
      .run();
  }
}
