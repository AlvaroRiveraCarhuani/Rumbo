import type {
  DomainResult,
  GoalId,
  ProgressEntry,
  ProgressEntryId,
} from '../domain/entities.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export interface AddProgressEntryInput {
  readonly id: ProgressEntryId;
  readonly goalId: GoalId;
  readonly date: string;
  readonly weightKg?: number;
  readonly note?: string;
  readonly photoUrl?: string;
  readonly photoStoragePath?: string;
  readonly createdAt?: string;
}

export interface UpdateProgressEntryInput {
  readonly entryId: ProgressEntryId;
  readonly goalId: GoalId;
  readonly date?: string;
  readonly weightKg?: number | null;
  readonly note?: string | null;
  readonly photoUrl?: string | null;
  readonly photoStoragePath?: string | null;
}

function validateDate(date: string): DomainResult<string> {
  const trimmed = date.trim();
  if (!DATE_RE.test(trimmed)) {
    return { ok: false, error: 'Progress date must use YYYY-MM-DD format.' };
  }
  const parsed = new Date(`${trimmed}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== trimmed) {
    return { ok: false, error: `Invalid progress date "${date}".` };
  }
  return { ok: true, value: trimmed };
}

function validateWeight(weightKg: number | undefined): DomainResult<number | undefined> {
  if (weightKg === undefined) return { ok: true, value: undefined };
  if (!Number.isFinite(weightKg) || weightKg <= 0 || weightKg >= 1000) {
    return { ok: false, error: 'Weight must be a number between 0 and 1000 kg.' };
  }
  return { ok: true, value: Math.round(weightKg * 100) / 100 };
}

/**
 * Use case: lists progress entries (weight, notes, photos) for a goal, newest first.
 */
export async function listGoalProgress(
  repo: RumboRepository,
  goalId: GoalId,
): Promise<DomainResult<readonly ProgressEntry[]>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }
  const entries = await repo.listProgressEntries(goalId);
  const sorted = [...entries].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt);
  });
  return { ok: true, value: sorted };
}

/**
 * Use case: records a progress entry for a goal.
 */
export async function addGoalProgressEntry(
  repo: RumboRepository,
  input: AddProgressEntryInput,
): Promise<DomainResult<ProgressEntry>> {
  const goal = await repo.findGoalById(input.goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${input.goalId}" not found.` };
  }

  const dateRes = validateDate(input.date);
  if (!dateRes.ok) return dateRes;

  const weightRes = validateWeight(input.weightKg);
  if (!weightRes.ok) return weightRes;

  const note = input.note?.trim() || undefined;
  const photoUrl = input.photoUrl?.trim() || undefined;
  const photoStoragePath = input.photoStoragePath?.trim() || undefined;
  if ((photoUrl && !photoStoragePath) || (!photoUrl && photoStoragePath)) {
    return {
      ok: false,
      error: 'Progress photos require both photoUrl and photoStoragePath.',
    };
  }
  if (!weightRes.value && !note && !photoUrl) {
    return {
      ok: false,
      error: 'Add at least a weight, a note, or a photo.',
    };
  }

  const entry: ProgressEntry = {
    id: input.id,
    goalId: input.goalId,
    date: dateRes.value,
    weightKg: weightRes.value,
    note,
    photoUrl,
    photoStoragePath,
    createdAt: input.createdAt ?? new Date().toISOString(),
  };

  await repo.saveProgressEntry(entry);
  return { ok: true, value: entry };
}

/**
 * Use case: updates an existing progress entry (date, weight, note, and/or photo).
 */
export async function updateGoalProgressEntry(
  repo: RumboRepository,
  input: UpdateProgressEntryInput,
): Promise<DomainResult<ProgressEntry>> {
  const existing = await repo.findProgressEntryById(input.entryId);
  if (!existing || existing.goalId !== input.goalId) {
    return {
      ok: false,
      error: `Progress entry "${input.entryId}" not found for goal "${input.goalId}".`,
    };
  }

  let date = existing.date;
  if (input.date !== undefined) {
    const dateRes = validateDate(input.date);
    if (!dateRes.ok) return dateRes;
    date = dateRes.value;
  }

  let weightKg = existing.weightKg;
  if (input.weightKg === null) {
    weightKg = undefined;
  } else if (input.weightKg !== undefined) {
    const weightRes = validateWeight(input.weightKg);
    if (!weightRes.ok) return weightRes;
    weightKg = weightRes.value;
  }

  let note = existing.note;
  if (input.note === null) {
    note = undefined;
  } else if (input.note !== undefined) {
    note = input.note.trim() || undefined;
  }

  let photoUrl = existing.photoUrl;
  let photoStoragePath = existing.photoStoragePath;
  if (input.photoUrl === null || input.photoStoragePath === null) {
    photoUrl = undefined;
    photoStoragePath = undefined;
  } else if (input.photoUrl !== undefined || input.photoStoragePath !== undefined) {
    const nextUrl = input.photoUrl?.trim() || undefined;
    const nextPath = input.photoStoragePath?.trim() || undefined;
    if ((nextUrl && !nextPath) || (!nextUrl && nextPath)) {
      return {
        ok: false,
        error: 'Progress photos require both photoUrl and photoStoragePath.',
      };
    }
    photoUrl = nextUrl;
    photoStoragePath = nextPath;
  }

  if (weightKg === undefined && !note && !photoUrl) {
    return {
      ok: false,
      error: 'Add at least a weight, a note, or a photo.',
    };
  }

  const updated: ProgressEntry = {
    ...existing,
    date,
    weightKg,
    note,
    photoUrl,
    photoStoragePath,
  };

  await repo.saveProgressEntry(updated);
  return { ok: true, value: updated };
}

/**
 * Use case: removes a progress entry and returns it so files can be cleaned up.
 */
export async function removeGoalProgressEntry(
  repo: RumboRepository,
  goalId: GoalId,
  entryId: ProgressEntryId,
): Promise<DomainResult<ProgressEntry>> {
  const existing = await repo.findProgressEntryById(entryId);
  if (!existing || existing.goalId !== goalId) {
    return {
      ok: false,
      error: `Progress entry "${entryId}" not found for goal "${goalId}".`,
    };
  }
  await repo.deleteProgressEntry(entryId);
  return { ok: true, value: existing };
}
