import type {
  DomainResult,
  FocusInterruption,
  FocusInterruptionKind,
  FocusModeId,
  FocusSession,
  FocusSessionId,
  FocusSessionOutcome,
  FocusStatsSummary,
  GoalId,
  SubGoalId,
} from '../domain/entities.js';
import { FOCUS_MODE_IDS, summarizeFocusSessions } from '../domain/focus-rules.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

const VALID_MODES = new Set<string>(FOCUS_MODE_IDS);
const VALID_OUTCOMES = new Set<FocusSessionOutcome>(['completed', 'annulled']);
const VALID_INTR_KINDS = new Set<FocusInterruptionKind>(['internal', 'external']);

export interface RecordFocusInterruptionInput {
  readonly id: string;
  readonly kind: FocusInterruptionKind;
  readonly note: string;
  readonly atSec?: number;
  readonly promotedToSubGoalId?: SubGoalId;
}

export interface RecordGoalFocusSessionInput {
  readonly id: FocusSessionId;
  readonly goalId: GoalId;
  readonly subGoalId?: SubGoalId;
  readonly taskTitle: string;
  readonly mode: FocusModeId;
  readonly plannedDurationSec: number;
  readonly actualDurationSec: number;
  readonly estimatedBlocks?: number;
  readonly outcome: FocusSessionOutcome;
  readonly annulReason?: string;
  readonly interruptions?: readonly RecordFocusInterruptionInput[];
  readonly startedAt?: string;
  readonly endedAt?: string;
}

export interface GoalFocusSessionsResult {
  readonly sessions: readonly FocusSession[];
  readonly summary: FocusStatsSummary;
}

/**
 * Use case: lists recorded focus sessions for a goal (newest first) along with summary diagnostics.
 */
export async function listGoalFocusSessions(
  repo: RumboRepository,
  goalId: GoalId,
): Promise<DomainResult<GoalFocusSessionsResult>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }
  const sessions = await repo.listFocusSessions(goalId);
  const sorted = [...sessions].sort((a, b) => b.endedAt.localeCompare(a.endedAt));
  return {
    ok: true,
    value: {
      sessions: sorted,
      summary: summarizeFocusSessions(sorted),
    },
  };
}

/**
 * Use case: persists a completed or honestly annulled focus session for a goal.
 */
export async function recordGoalFocusSession(
  repo: RumboRepository,
  input: RecordGoalFocusSessionInput,
): Promise<DomainResult<FocusSession>> {
  const goal = await repo.findGoalById(input.goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${input.goalId}" not found.` };
  }

  const taskTitle = input.taskTitle.trim();
  if (!taskTitle || taskTitle.length > 140) {
    return { ok: false, error: 'Focus task title must be between 1 and 140 characters.' };
  }

  if (!VALID_MODES.has(input.mode)) {
    return { ok: false, error: `Unsupported focus mode "${input.mode}".` };
  }

  if (!VALID_OUTCOMES.has(input.outcome)) {
    return { ok: false, error: `Invalid focus session outcome "${input.outcome}".` };
  }

  if (!Number.isFinite(input.plannedDurationSec) || input.plannedDurationSec < 0 || input.plannedDurationSec > 86_400) {
    return { ok: false, error: 'Planned duration must be between 0 and 86400 seconds.' };
  }

  if (!Number.isFinite(input.actualDurationSec) || input.actualDurationSec < 0 || input.actualDurationSec > 86_400) {
    return { ok: false, error: 'Actual duration must be between 0 and 86400 seconds.' };
  }

  let estimatedBlocks: number | undefined;
  if (input.estimatedBlocks !== undefined) {
    if (!Number.isInteger(input.estimatedBlocks) || input.estimatedBlocks < 1 || input.estimatedBlocks > 24) {
      return { ok: false, error: 'Estimated blocks must be an integer between 1 and 24.' };
    }
    estimatedBlocks = input.estimatedBlocks;
  }

  const interruptions: FocusInterruption[] = [];
  for (const intr of input.interruptions ?? []) {
    if (!VALID_INTR_KINDS.has(intr.kind)) {
      return { ok: false, error: `Invalid interruption kind "${intr.kind}".` };
    }
    const note = intr.note.trim().slice(0, 200);
    interruptions.push({
      id: intr.id,
      kind: intr.kind,
      note: note || (intr.kind === 'internal' ? 'Interrupción interna' : 'Interrupción externa'),
      atSec: Math.max(0, Math.round(intr.atSec ?? 0)),
      promotedToSubGoalId: intr.promotedToSubGoalId,
    });
  }

  const nowIso = new Date().toISOString();
  const endedAt = input.endedAt ?? nowIso;
  const startedAt =
    input.startedAt ??
    new Date(new Date(endedAt).getTime() - Math.round(input.actualDurationSec) * 1000).toISOString();

  const session: FocusSession = {
    id: input.id,
    goalId: input.goalId,
    subGoalId: input.subGoalId,
    taskTitle,
    mode: input.mode,
    plannedDurationSec: Math.round(input.plannedDurationSec),
    actualDurationSec: Math.round(input.actualDurationSec),
    estimatedBlocks,
    outcome: input.outcome,
    annulReason:
      input.outcome === 'annulled'
        ? input.annulReason?.trim().slice(0, 120) || 'Interrupción'
        : undefined,
    interruptions,
    startedAt,
    endedAt,
  };

  await repo.saveFocusSession(session);
  return { ok: true, value: session };
}

/**
 * Use case: deletes a recorded focus session belonging to a goal.
 */
export async function deleteGoalFocusSession(
  repo: RumboRepository,
  goalId: GoalId,
  sessionId: FocusSessionId,
): Promise<DomainResult<{ readonly id: FocusSessionId }>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }
  const sessions = await repo.listFocusSessions(goalId);
  if (!sessions.some((s) => s.id === sessionId)) {
    return { ok: false, error: `Focus session "${sessionId}" not found.` };
  }
  await repo.deleteFocusSession(sessionId);
  return { ok: true, value: { id: sessionId } };
}
