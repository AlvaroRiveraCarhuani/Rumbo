import type {
  DomainResult,
  GoalBenchmark,
  GoalBenchmarkEntry,
  GoalBenchmarkEntryId,
  GoalBenchmarkId,
  GoalId,
} from '../domain/entities.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface CreateGoalBenchmarkInput {
  readonly id: GoalBenchmarkId;
  readonly goalId: GoalId;
  readonly name: string;
  readonly unit?: string;
  readonly initialEntry?: {
    readonly id: GoalBenchmarkEntryId;
    readonly date: string;
    readonly value: number;
    readonly reps?: number;
    readonly note?: string;
    readonly createdAt?: string;
  };
  readonly createdAt?: string;
}

export interface AddGoalBenchmarkEntryInput {
  readonly id: GoalBenchmarkEntryId;
  readonly goalId: GoalId;
  readonly benchmarkId: GoalBenchmarkId;
  readonly date: string;
  readonly value: number;
  readonly reps?: number;
  readonly note?: string;
  readonly createdAt?: string;
}

function validateDate(date: string): DomainResult<string> {
  const trimmed = date.trim();
  if (!DATE_RE.test(trimmed)) {
    return { ok: false, error: 'Benchmark date must use YYYY-MM-DD format.' };
  }
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    return { ok: false, error: `Invalid benchmark date "${date}".` };
  }
  return { ok: true, value: trimmed };
}

function validateValue(value: number): DomainResult<number> {
  if (!Number.isFinite(value) || value <= 0 || value >= 100_000) {
    return { ok: false, error: 'Benchmark value must be a positive number.' };
  }
  return { ok: true, value: Math.round(value * 100) / 100 };
}

function validateReps(reps: number | undefined): DomainResult<number | undefined> {
  if (reps === undefined) return { ok: true, value: undefined };
  if (!Number.isInteger(reps) || reps <= 0 || reps > 10_000) {
    return { ok: false, error: 'Reps must be a positive whole number.' };
  }
  return { ok: true, value: reps };
}

function sortEntriesDesc(
  entries: readonly GoalBenchmarkEntry[],
): readonly GoalBenchmarkEntry[] {
  return [...entries].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt);
  });
}

function buildEntry(input: {
  readonly id: GoalBenchmarkEntryId;
  readonly date: string;
  readonly value: number;
  readonly reps?: number;
  readonly note?: string;
  readonly createdAt?: string;
}): DomainResult<GoalBenchmarkEntry> {
  const dateRes = validateDate(input.date);
  if (!dateRes.ok) return dateRes;

  const valueRes = validateValue(input.value);
  if (!valueRes.ok) return valueRes;

  const repsRes = validateReps(input.reps);
  if (!repsRes.ok) return repsRes;

  const note = input.note?.trim().slice(0, 240) || undefined;
  return {
    ok: true,
    value: {
      id: input.id,
      date: dateRes.value,
      value: valueRes.value,
      reps: repsRes.value,
      note,
      createdAt: input.createdAt ?? new Date().toISOString(),
    },
  };
}

/**
 * Use case: lists benchmarks (PRs / key marks) for a goal with entries newest first.
 */
export async function listGoalBenchmarks(
  repo: RumboRepository,
  goalId: GoalId,
): Promise<DomainResult<readonly GoalBenchmark[]>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }
  const benchmarks = await repo.listGoalBenchmarks(goalId);
  const normalized = [...benchmarks]
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .map((benchmark) => ({
      ...benchmark,
      entries: sortEntriesDesc(benchmark.entries),
    }));
  return { ok: true, value: normalized };
}

/**
 * Use case: creates a new key benchmark (e.g. Bench press, Squat) with an optional initial mark.
 */
export async function createGoalBenchmark(
  repo: RumboRepository,
  input: CreateGoalBenchmarkInput,
): Promise<DomainResult<GoalBenchmark>> {
  const goal = await repo.findGoalById(input.goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${input.goalId}" not found.` };
  }

  const name = input.name.trim();
  if (!name || name.length > 60) {
    return { ok: false, error: 'Benchmark name must be between 1 and 60 characters.' };
  }

  const unit = (input.unit?.trim() || 'kg').slice(0, 12);
  let entries: readonly GoalBenchmarkEntry[] = [];
  if (input.initialEntry) {
    const entryRes = buildEntry(input.initialEntry);
    if (!entryRes.ok) return entryRes;
    entries = [entryRes.value];
  }

  const benchmark: GoalBenchmark = {
    id: input.id,
    goalId: input.goalId,
    name,
    unit,
    entries,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };

  await repo.saveGoalBenchmark(benchmark);
  return { ok: true, value: benchmark };
}

/**
 * Use case: records a new mark entry under an existing benchmark.
 */
export async function addGoalBenchmarkEntry(
  repo: RumboRepository,
  input: AddGoalBenchmarkEntryInput,
): Promise<DomainResult<GoalBenchmark>> {
  const existing = await repo.findGoalBenchmarkById(input.benchmarkId);
  if (!existing || existing.goalId !== input.goalId) {
    return {
      ok: false,
      error: `Benchmark "${input.benchmarkId}" not found for goal "${input.goalId}".`,
    };
  }

  const entryRes = buildEntry(input);
  if (!entryRes.ok) return entryRes;

  const updated: GoalBenchmark = {
    ...existing,
    entries: sortEntriesDesc([entryRes.value, ...existing.entries]),
  };

  await repo.saveGoalBenchmark(updated);
  return { ok: true, value: updated };
}

/**
 * Use case: removes a single mark entry from a benchmark.
 */
export async function removeGoalBenchmarkEntry(
  repo: RumboRepository,
  goalId: GoalId,
  benchmarkId: GoalBenchmarkId,
  entryId: GoalBenchmarkEntryId,
): Promise<DomainResult<GoalBenchmark>> {
  const existing = await repo.findGoalBenchmarkById(benchmarkId);
  if (!existing || existing.goalId !== goalId) {
    return {
      ok: false,
      error: `Benchmark "${benchmarkId}" not found for goal "${goalId}".`,
    };
  }

  if (!existing.entries.some((entry) => entry.id === entryId)) {
    return {
      ok: false,
      error: `Benchmark entry "${entryId}" not found in benchmark "${benchmarkId}".`,
    };
  }

  const updated: GoalBenchmark = {
    ...existing,
    entries: existing.entries.filter((entry) => entry.id !== entryId),
  };

  await repo.saveGoalBenchmark(updated);
  return { ok: true, value: updated };
}

/**
 * Use case: deletes a benchmark and all its recorded marks.
 */
export async function deleteGoalBenchmark(
  repo: RumboRepository,
  goalId: GoalId,
  benchmarkId: GoalBenchmarkId,
): Promise<DomainResult<GoalBenchmark>> {
  const existing = await repo.findGoalBenchmarkById(benchmarkId);
  if (!existing || existing.goalId !== goalId) {
    return {
      ok: false,
      error: `Benchmark "${benchmarkId}" not found for goal "${goalId}".`,
    };
  }
  await repo.deleteGoalBenchmark(benchmarkId);
  return { ok: true, value: existing };
}
