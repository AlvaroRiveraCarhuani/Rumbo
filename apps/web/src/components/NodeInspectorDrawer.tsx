import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Flame,
  GitBranchPlus,
  Link2,
  ListChecks,
  MoreHorizontal,
  Pause,
  Play,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CycleLog,
  DiagnosisCause,
  FocusSession,
  Goal,
  GoalModuleId,
  GoalStatus,
  Relation,
  UpdateGoalDetailsPatch,
} from '@rumbo/core';
import { rumboApi, type RecordCyclePayload, type SnapshotResponse } from '../api/rumbo-client';
import { useDismiss } from '../hooks/use-dismiss';
import { getCurrentWeekPeriod, shiftIsoWeekPeriod } from '../hooks/use-rumbo-data';
import { GOAL_MODULE_REGISTRY, resolveGoalModuleId } from '../modules/registry';
import type { ThemePack } from '../themes/types';
import { formatCadence, formatResource, SignalBadge, StatusBadge } from './GoalBadges';

interface NodeInspectorDrawerProps {
  readonly goal: Goal;
  readonly pack: ThemePack;
  readonly snapshot: SnapshotResponse;
  readonly cycles: readonly CycleLog[];
  readonly busy: boolean;
  readonly onClose: () => void;
  readonly onSelectGoal: (goalId: string) => void;
  readonly onOpenSubGoalGraph: (goalId: string) => void;
  readonly onCreateDependentGoal: (prerequisiteGoalId: string) => void;
  readonly onUpdateDetails: (goalId: string, patch: UpdateGoalDetailsPatch) => Promise<unknown>;
  readonly onUpdateStatus: (goalId: string, status: GoalStatus) => Promise<unknown>;
  readonly onAddSubGoal: (goalId: string, title: string) => Promise<unknown>;
  readonly onToggleSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRemoveSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRecordCycle: (payload: RecordCyclePayload) => Promise<unknown>;
  readonly onDeleteRelation: (relationId: string) => Promise<unknown>;
}

const DISMISSED_CHECKIN_KEY = 'rumbo:dismissed-checkin:v1';

function readDismissedCheckins(): Record<string, true> {
  try {
    const raw = window.localStorage.getItem(DISMISSED_CHECKIN_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, true>) : {};
  } catch {
    return {};
  }
}

function saveDismissedCheckin(key: string): void {
  try {
    const next = { ...readDismissedCheckins(), [key]: true as const };
    window.localStorage.setItem(DISMISSED_CHECKIN_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage failures
  }
}

function formatDurationMinutes(totalSec: number): string {
  const mins = Math.round(totalSec / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

export function NodeInspectorDrawer({
  goal,
  pack,
  snapshot,
  cycles,
  busy,
  onClose,
  onSelectGoal,
  onOpenSubGoalGraph,
  onCreateDependentGoal,
  onUpdateDetails,
  onUpdateStatus,
  onAddSubGoal,
  onToggleSubGoal,
  onRemoveSubGoal,
  onRecordCycle,
  onDeleteRelation,
}: NodeInspectorDrawerProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [editingConfig, setEditingConfig] = useState(false);
  const [addingStep, setAddingStep] = useState(false);
  const [pickingBlocker, setPickingBlocker] = useState(false);
  const [manualCheckinOpen, setManualCheckinOpen] = useState(false);
  const [checkinRecorded, setCheckinRecorded] = useState(false);
  const [dismissedMap, setDismissedMap] = useState<Record<string, true>>(() =>
    readDismissedCheckins(),
  );

  const [newSubGoalTitle, setNewSubGoalTitle] = useState('');
  const [whyDraft, setWhyDraft] = useState(goal.commitmentWhy ?? '');
  const [notesDraft, setNotesDraft] = useState(goal.clarity ?? '');
  const [newPlanB, setNewPlanB] = useState('');

  // Passive real-usage data for Focus module goals
  const [focusSessions, setFocusSessions] = useState<readonly FocusSession[]>([]);
  const [focusLoaded, setFocusLoaded] = useState(false);

  const menuRef = useRef<HTMLDivElement | null>(null);
  const stepInputRef = useRef<HTMLInputElement | null>(null);

  useDismiss(menuOpen, () => setMenuOpen(false), [menuRef]);
  useDismiss(!menuOpen, onClose, [], { outside: false });

  const moduleId = resolveGoalModuleId(goal);
  const currentWeek = getCurrentWeekPeriod();
  const prevWeek = shiftIsoWeekPeriod(currentWeek, -1);

  useEffect(() => {
    setWhyDraft(goal.commitmentWhy ?? '');
    setNotesDraft(goal.clarity ?? '');
    setNewPlanB('');
    setNewSubGoalTitle('');
    setMenuOpen(false);
    setEditingConfig(false);
    setAddingStep(false);
    setPickingBlocker(false);
    setManualCheckinOpen(false);
    setCheckinRecorded(false);
  }, [goal.id, goal.commitmentWhy, goal.clarity, goal.ifThenPlan]);

  useEffect(() => {
    if (!addingStep) return;
    const frame = requestAnimationFrame(() => stepInputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [addingStep]);

  useEffect(() => {
    if (moduleId !== 'focus') {
      setFocusSessions([]);
      setFocusLoaded(true);
      return;
    }
    let cancelled = false;
    setFocusLoaded(false);
    rumboApi
      .listGoalFocusSessions(goal.id)
      .then((res) => {
        if (!cancelled) {
          setFocusSessions(res.sessions);
          setFocusLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFocusSessions([]);
          setFocusLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [goal.id, moduleId]);

  const backupPlans = useMemo(
    () =>
      (goal.ifThenPlan ?? '')
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean),
    [goal.ifThenPlan],
  );

  // Passive weekly activity from real sessions (no manual checkboxes required)
  const targetCount = goal.kind === 'recurring' ? goal.targetCount : undefined;
  const weeklyActivity = useMemo(() => {
    const goalCycles = cycles.filter((c) => c.goalId === goal.id);
    const completedThisWeekCycles = goalCycles.filter(
      (c) => c.period === currentWeek && (c.outcome === 'completed' || c.outcome === 'partial'),
    );
    const prevWeekLogged = goalCycles.some((c) => c.period === prevWeek);
    const hasOlderCycleHistory = goalCycles.some((c) => c.period < prevWeek);

    if (moduleId === 'focus') {
      const completedFocus = focusSessions.filter((s) => s.outcome === 'completed');
      const thisWeekFocus = completedFocus.filter(
        (s) => getCurrentWeekPeriod(new Date(s.startedAt)) === currentWeek,
      );
      const prevWeekFocus = completedFocus.filter(
        (s) => getCurrentWeekPeriod(new Date(s.startedAt)) === prevWeek,
      );
      const hasOlderFocusHistory = completedFocus.some(
        (s) => getCurrentWeekPeriod(new Date(s.startedAt)) < prevWeek,
      );
      const totalSec = thisWeekFocus.reduce((acc, s) => acc + s.actualDurationSec, 0);
      return {
        sessionsThisWeek: thisWeekFocus.length,
        detail:
          thisWeekFocus.length > 0
            ? `${thisWeekFocus.length} ${thisWeekFocus.length === 1 ? 'sesión' : 'sesiones'} · ${formatDurationMinutes(totalSec)}`
            : 'Sin sesiones esta semana',
        hadPrevWeekActivity: prevWeekFocus.length > 0 || prevWeekLogged,
        hasPriorHistory: hasOlderFocusHistory || hasOlderCycleHistory,
      };
    }

    if (moduleId === 'exercise') {
      const count = completedThisWeekCycles.length;
      return {
        sessionsThisWeek: count,
        detail:
          count > 0
            ? targetCount
              ? `${count}/${targetCount} entrenamientos esta semana`
              : `${count} ${count === 1 ? 'entrenamiento' : 'entrenamientos'} esta semana`
            : 'Sin entrenamientos registrados esta semana',
        hadPrevWeekActivity: prevWeekLogged,
        hasPriorHistory: hasOlderCycleHistory,
      };
    }

    const count = completedThisWeekCycles.length;
    return {
      sessionsThisWeek: count,
      detail:
        count > 0
          ? `${count} ${count === 1 ? 'sesión' : 'sesiones'} esta semana`
          : goal.status === 'active'
            ? 'Encaminada'
            : null,
      hadPrevWeekActivity: prevWeekLogged,
      hasPriorHistory: hasOlderCycleHistory,
    };
  }, [cycles, focusSessions, goal.id, goal.status, targetCount, moduleId, currentWeek, prevWeek]);

  // Show one-tap check-in chip ONLY when previous week closed empty (for goals with prior history),
  // when goal is at_risk, or when manually opened from ⋯
  const checkinKey = `${goal.id}:${prevWeek}`;
  const autoShowCheckin =
    !checkinRecorded &&
    goal.kind === 'recurring' &&
    (goal.status === 'active' || goal.status === 'at_risk') &&
    (moduleId !== 'focus' || focusLoaded) &&
    !dismissedMap[checkinKey] &&
    (goal.status === 'at_risk' ||
      (weeklyActivity.hasPriorHistory && !weeklyActivity.hadPrevWeekActivity));

  const showOneTapCheckin = manualCheckinOpen || autoShowCheckin;

  const handleDismissCheckin = () => {
    setManualCheckinOpen(false);
    if (autoShowCheckin) {
      saveDismissedCheckin(checkinKey);
      setDismissedMap((prev) => ({ ...prev, [checkinKey]: true }));
    }
    setPickingBlocker(false);
  };

  const handleQuickCheckin = async (cause: DiagnosisCause, blockingGoalId?: string) => {
    const targetPeriod = manualCheckinOpen || goal.status === 'at_risk' ? currentWeek : prevWeek;
    await onRecordCycle({
      goalId: goal.id,
      period: targetPeriod,
      outcome: 'missed',
      diagnosis: {
        cause,
        blockingGoalId: cause === 'blocked_by_goal' ? blockingGoalId : undefined,
        missingResource: cause === 'resource_shortage' ? 'time' : undefined,
        actionTaken: cause === 'blocked_by_goal' && blockingGoalId ? 'link_blocker' : 'keep',
      },
    });
    setPickingBlocker(false);
    setManualCheckinOpen(false);
    setCheckinRecorded(true);
  };

  const handleChangeModule = async (nextModule: GoalModuleId) => {
    setMenuOpen(false);
    if (nextModule === moduleId) return;
    await onUpdateDetails(goal.id, { module: nextModule });
  };

  const handleToggleTag = async (tagId: string) => {
    const nextTags = goal.tagIds.includes(tagId)
      ? goal.tagIds.filter((id) => id !== tagId)
      : [...goal.tagIds, tagId];
    await onUpdateDetails(goal.id, { tagIds: nextTags });
  };

  const handleSaveWhy = async () => {
    const trimmed = whyDraft.trim();
    if (trimmed === (goal.commitmentWhy ?? '')) return;
    await onUpdateDetails(goal.id, { commitmentWhy: trimmed || null });
  };

  const handleSaveNotes = async () => {
    const trimmed = notesDraft.trim();
    if (trimmed === (goal.clarity ?? '')) return;
    await onUpdateDetails(goal.id, { clarity: trimmed || null });
  };

  const handleAddPlanB = async () => {
    const trimmed = newPlanB.trim();
    if (!trimmed) return;
    setNewPlanB('');
    const nextPlans = [...backupPlans, trimmed];
    await onUpdateDetails(goal.id, { ifThenPlan: nextPlans.join('\n') });
  };

  const handleRemovePlanB = async (indexToRemove: number) => {
    const nextPlans = backupPlans.filter((_, idx) => idx !== indexToRemove);
    await onUpdateDetails(goal.id, {
      ifThenPlan: nextPlans.length > 0 ? nextPlans.join('\n') : null,
    });
  };

  const Icon = pack.icons.resolveGoalIcon(goal);
  const signals = snapshot.derivedSignals[goal.id];
  const goalById = new Map(snapshot.goals.map((g) => [g.id, g]));
  const relatedEdges = snapshot.relations.filter(
    (r) => r.fromId === goal.id || r.toId === goal.id,
  );
  const candidateBlockers = snapshot.goals.filter((g) => g.id !== goal.id);

  const primaryCtaLabel =
    moduleId === 'exercise'
      ? 'Entrar a entrenar'
      : moduleId === 'focus'
        ? 'Entrar a foco'
        : 'Abrir espacio';

  const moduleBadgeLabel =
    moduleId === 'exercise' ? 'Ejercicio' : moduleId === 'focus' ? 'Foco' : null;

  const describeRelation = (rel: Relation) => {
    const isOut = rel.fromId === goal.id;
    const otherTitle = goalById.get(isOut ? rel.toId : rel.fromId)?.title ?? 'Meta';
    if (rel.kind === 'requires') {
      return isOut ? `Desbloquea → ${otherTitle}` : `Requiere ← ${otherTitle}`;
    }
    if (rel.kind === 'supports') {
      return isOut ? `Aporta a → ${otherTitle}` : `Impulsada por ← ${otherTitle}`;
    }
    return `Compite (${formatResource(rel.sharedResource)}) ↔ ${otherTitle}`;
  };

  return (
    <aside
      className="ui-shell fixed inset-x-3 bottom-3 z-40 flex max-h-[78vh] flex-col overflow-hidden md:inset-y-4 md:right-4 md:left-auto md:max-h-none md:w-[376px]"
      role="dialog"
      aria-label={`Detalle de ${goal.title}`}
    >
      {/* Header */}
      <div
        className="flex items-start justify-between gap-2 px-5 py-4"
        style={{ borderBottom: '1px solid var(--ui-divider)' }}
      >
        <div className="flex min-w-0 items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 place-items-center rounded-[6px]"
            style={{ backgroundColor: 'var(--ui-row)', color: 'var(--text-primary)' }}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2
              className="truncate text-[16px] font-semibold tracking-tight leading-tight"
              style={{ fontFamily: 'var(--font-body)' }}
            >
              {goal.title}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={goal.status} />
              <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                {goal.kind === 'recurring' ? formatCadence(goal.cadence) : 'Meta única'}
                {moduleBadgeLabel ? ` · ${moduleBadgeLabel}` : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Overflow menu (⋯) for rare configuration + Close */}
        <div className="flex shrink-0 items-center gap-0.5">
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Opciones de la meta"
              aria-expanded={menuOpen}
              className={`p-1.5 ${menuOpen ? 'ui-btn-secondary' : 'ui-btn-ghost'}`}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div
                className="ui-shell absolute top-[calc(100%+6px)] right-0 z-50 w-56 p-2"
                style={{ backgroundColor: 'var(--ui-sidebar)' }}
              >
                <p className="ui-overline px-2 pt-1 pb-1.5">Tipo de meta</p>
                <div className="ui-segmented mb-2 grid w-full grid-cols-3">
                  {GOAL_MODULE_REGISTRY.map((mod) => {
                    const active = moduleId === mod.id;
                    return (
                      <button
                        key={mod.id}
                        type="button"
                        disabled={busy}
                        onClick={() => void handleChangeModule(mod.id)}
                        className={`ui-segmented-btn px-1.5 py-1 text-[11px] disabled:opacity-50 ${
                          active ? 'is-active' : ''
                        }`}
                      >
                        {mod.id === 'generic' ? 'General' : mod.shortLabel}
                      </button>
                    );
                  })}
                </div>

                <div className="my-1.5 h-px" style={{ backgroundColor: 'var(--ui-divider)' }} />

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setEditingConfig((prev) => !prev);
                  }}
                  className="ui-nav-item flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs font-medium"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5 opacity-70" />
                  {editingConfig ? 'Cerrar Plan B y notas' : 'Plan B y notas'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setAddingStep(true);
                  }}
                  className="ui-nav-item flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs font-medium"
                >
                  <Plus className="h-3.5 w-3.5 opacity-70" />
                  Agregar paso
                </button>

                {goal.kind === 'recurring' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setCheckinRecorded(false);
                      setManualCheckinOpen(true);
                    }}
                    className="ui-nav-item flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs font-medium"
                  >
                    <AlertTriangle className="h-3.5 w-3.5 opacity-70" />
                    Marcar bloqueo rápido
                  </button>
                )}

                {goal.status === 'active' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setMenuOpen(false);
                      void onUpdateStatus(goal.id, 'paused');
                    }}
                    className="ui-nav-item flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs font-medium disabled:opacity-50"
                  >
                    <Pause className="h-3.5 w-3.5 opacity-70" />
                    Pausar meta
                  </button>
                )}

                {goal.status !== 'active' && goal.status !== 'completed' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      setMenuOpen(false);
                      void onUpdateStatus(goal.id, 'active');
                    }}
                    className="ui-nav-item flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs font-semibold disabled:opacity-50"
                    style={{ color: 'var(--primary)' }}
                  >
                    <Play className="h-3.5 w-3.5" />
                    Reactivar meta
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar inspector"
            className="ui-btn-ghost p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Body: Execution-first, flat tone-separated blocks */}
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        {/* Derived Signals (only when active) */}
        {((signals?.inheritedRiskFrom.length ?? 0) > 0 ||
          (signals?.activeConflicts.length ?? 0) > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {signals?.inheritedRiskFrom.map((srcId) => (
              <SignalBadge key={srcId} tone="risk">
                <AlertTriangle className="h-3 w-3" />
                Base en riesgo: {goalById.get(srcId)?.title ?? srcId}
              </SignalBadge>
            ))}
            {signals?.activeConflicts.map((c) => (
              <SignalBadge key={`${c.otherGoalId}-${c.sharedResource}`} tone="conflict">
                <Flame className="h-3 w-3" />
                Compite ({formatResource(c.sharedResource)}) con{' '}
                {goalById.get(c.otherGoalId)?.title ?? 'meta'}
              </SignalBadge>
            ))}
          </div>
        )}

        {/* Primary Execution CTA (the single 10% accent focal action) */}
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => onOpenSubGoalGraph(goal.id)}
            className="ui-btn-primary flex w-full items-center justify-between gap-2 px-4 py-2.5 text-[13.5px]"
          >
            <span>{primaryCtaLabel}</span>
            <ArrowUpRight className="h-4 w-4 shrink-0" />
          </button>

          {/* Passive real-usage pulse */}
          {goal.kind === 'recurring' && weeklyActivity.detail && (
            <div className="ui-row flex items-center justify-between px-3.5 py-2.5 text-xs">
              <span style={{ color: 'var(--text-muted)' }}>Esta semana</span>
              <span
                className="font-semibold"
                style={{
                  color:
                    weeklyActivity.sessionsThisWeek > 0
                      ? 'var(--text-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                {weeklyActivity.detail}
              </span>
            </div>
          )}

          {/* Finite goal completion action */}
          {goal.kind === 'finite' && goal.status !== 'completed' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onUpdateStatus(goal.id, 'completed')}
              className="ui-btn-secondary inline-flex w-full items-center justify-center gap-1.5 px-3 py-2 text-xs"
            >
              <CheckCircle2 className="h-4 w-4" />
              Marcar como lograda
            </button>
          )}
        </div>

        {/* Contextual One-Tap Check-in + Plan B */}
        {showOneTapCheckin && (
          <div
            className="space-y-2.5 rounded-[6px] p-3.5"
            style={{ backgroundColor: 'var(--accent-soft)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-xs font-semibold" style={{ color: 'var(--accent)' }}>
                {goal.status === 'at_risk'
                  ? '¿Qué frenó esta meta?'
                  : 'La semana pasada cerró sin sesiones'}
              </div>
              <button
                type="button"
                onClick={handleDismissCheckin}
                aria-label="Descartar aviso"
                className="ui-btn-ghost p-0.5"
                style={{ color: 'var(--accent)' }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {backupPlans.length > 0 && (
              <div className="ui-row px-3 py-2 text-xs">
                <div
                  className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: 'var(--primary)' }}
                >
                  <Sparkles className="h-3 w-3" />
                  Tu Plan B
                </div>
                <ul className="space-y-0.5 text-xs leading-snug">
                  {backupPlans.map((plan, idx) => (
                    <li key={`${idx}-${plan}`}>• {plan}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleQuickCheckin('resource_shortage')}
                className="ui-btn-secondary px-2.5 py-1.5 text-[11px]"
              >
                Faltó tiempo o energía
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  if (candidateBlockers.length > 0) {
                    setPickingBlocker((prev) => !prev);
                  } else {
                    void handleQuickCheckin('blocked_by_goal');
                  }
                }}
                className={`${pickingBlocker ? 'ui-btn-primary' : 'ui-btn-secondary'} px-2.5 py-1.5 text-[11px]`}
              >
                Me trabó otra meta
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleQuickCheckin('trigger_missed')}
                className="ui-btn-secondary px-2.5 py-1.5 text-[11px]"
              >
                Se me pasó
              </button>
            </div>

            {pickingBlocker && candidateBlockers.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {candidateBlockers.map((candidate) => (
                  <button
                    key={candidate.id}
                    type="button"
                    disabled={busy}
                    onClick={() => void handleQuickCheckin('blocked_by_goal', candidate.id)}
                    className="ui-btn-secondary px-2.5 py-1 text-[11px]"
                  >
                    {candidate.title}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {checkinRecorded && (
          <div className="ui-row px-3.5 py-2.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            Anotado. Sin culpa, a retomar esta semana.
          </div>
        )}

        {/* Hidden Config Editor (ONLY shown when opened explicitly from ⋯) */}
        {editingConfig && (
          <div className="ui-row space-y-3 p-3.5">
            <div className="flex items-center justify-between">
              <span className="ui-overline">Plan B y notas</span>
              <button
                type="button"
                onClick={() => setEditingConfig(false)}
                className="ui-btn-ghost px-2 py-0.5 text-[11px]"
              >
                Listo
              </button>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                Planes B si se complica
              </span>
              {backupPlans.length > 0 && (
                <div className="space-y-1">
                  {backupPlans.map((plan, idx) => (
                    <div
                      key={`${idx}-${plan}`}
                      className="flex items-start justify-between gap-2 rounded-[5px] px-2.5 py-1.5 text-xs"
                      style={{ backgroundColor: 'var(--ui-recessed)' }}
                    >
                      <span className="flex-1 leading-snug">{plan}</span>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleRemovePlanB(idx)}
                        aria-label="Eliminar plan B"
                        className="ui-btn-ghost p-0.5"
                        style={{ color: 'var(--status-conflict)' }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAddPlanB();
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={newPlanB}
                  onChange={(e) => setNewPlanB(e.target.value)}
                  placeholder="Ej. Hacer media rutina o pasarlo al otro día"
                  className="ui-input flex-1 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy || !newPlanB.trim()}
                  aria-label="Agregar plan B"
                  className="ui-btn-primary inline-flex items-center p-1.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="inspector-why"
                className="block text-[11px] font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                ¿Para qué te importa? (opcional)
              </label>
              <textarea
                id="inspector-why"
                rows={2}
                value={whyDraft}
                onChange={(e) => setWhyDraft(e.target.value)}
                onBlur={() => void handleSaveWhy()}
                placeholder="Motivo breve"
                className="ui-input w-full resize-none px-2.5 py-1.5 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="inspector-notes"
                className="block text-[11px] font-semibold"
                style={{ color: 'var(--text-secondary)' }}
              >
                Notas (opcional)
              </label>
              <textarea
                id="inspector-notes"
                rows={2}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                onBlur={() => void handleSaveNotes()}
                placeholder="Detalle útil para acordarte"
                className="ui-input w-full resize-none px-2.5 py-1.5 text-xs"
              />
            </div>

            {snapshot.tags.length > 0 && (
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Área
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {snapshot.tags.map((tag) => {
                    const active = goal.tagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        type="button"
                        disabled={busy}
                        onClick={() => void handleToggleTag(tag.id)}
                        className="rounded-[5px] px-2.5 py-1 text-[11px] font-semibold transition-colors"
                        style={{
                          backgroundColor: active ? `${tag.color}26` : 'var(--ui-recessed)',
                          color: active ? tag.color : 'var(--text-secondary)',
                        }}
                      >
                        {tag.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Steps: clean borderless tone rows */}
        {(goal.subGoals.length > 0 || addingStep) && (
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <div className="ui-overline flex items-center gap-1.5">
                <ListChecks className="h-3.5 w-3.5" />
                Pasos
                {goal.subGoals.length > 0 && (
                  <span className="font-mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                    ({goal.subGoals.filter((s) => s.done).length}/{goal.subGoals.length})
                  </span>
                )}
              </div>
              {!addingStep && (
                <button
                  type="button"
                  onClick={() => setAddingStep(true)}
                  className="ui-btn-ghost inline-flex items-center gap-1 px-2 py-1 text-[11px]"
                >
                  <Plus className="h-3 w-3" />
                  Paso
                </button>
              )}
            </div>

            {goal.subGoals.length > 0 && (
              <div className="space-y-1.5">
                {goal.subGoals.map((sub) => (
                  <div
                    key={sub.id}
                    className="ui-row ui-row-interactive group flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onToggleSubGoal(goal.id, sub.id)}
                      className="flex flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className="grid h-4 w-4 shrink-0 place-items-center rounded-[3px] transition-colors"
                        style={{
                          backgroundColor: sub.done ? 'var(--primary)' : 'var(--ui-recessed)',
                          color: 'var(--primary-fg)',
                        }}
                      >
                        {sub.done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span
                        className={sub.done ? 'line-through' : 'font-medium'}
                        style={{ color: sub.done ? 'var(--text-muted)' : 'var(--text-primary)' }}
                      >
                        {sub.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onRemoveSubGoal(goal.id, sub.id)}
                      aria-label="Eliminar paso"
                      className="ui-btn-ghost p-1 opacity-50 transition-opacity group-hover:opacity-100"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {addingStep && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const trimmed = newSubGoalTitle.trim();
                  if (!trimmed) return;
                  setNewSubGoalTitle('');
                  setAddingStep(false);
                  void onAddSubGoal(goal.id, trimmed);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  ref={stepInputRef}
                  type="text"
                  value={newSubGoalTitle}
                  onChange={(e) => setNewSubGoalTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.stopPropagation();
                      setAddingStep(false);
                    }
                  }}
                  placeholder="Nuevo paso..."
                  className="ui-input flex-1 px-2.5 py-1.5 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy || !newSubGoalTitle.trim()}
                  aria-label="Guardar paso"
                  className="ui-btn-primary inline-flex items-center p-1.5"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setAddingStep(false)}
                  aria-label="Cancelar"
                  className="ui-btn-ghost p-1.5"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            )}
          </div>
        )}

        {/* Connections */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="ui-overline flex items-center gap-1.5">
              <Link2 className="h-3.5 w-3.5" />
              Conexiones ({relatedEdges.length})
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onCreateDependentGoal(goal.id)}
              className="ui-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px]"
            >
              <GitBranchPlus className="h-3 w-3" />
              Crear dependiente
            </button>
          </div>
          {relatedEdges.length === 0 ? (
            <p className="px-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              Sin conexiones todavía. Arrastra entre fichas para conectarlas.
            </p>
          ) : (
            <div className="space-y-1.5">
              {relatedEdges.map((rel) => {
                const otherId = rel.fromId === goal.id ? rel.toId : rel.fromId;
                return (
                  <div
                    key={rel.id}
                    className="ui-row ui-row-interactive flex items-center justify-between gap-2 px-3 py-2 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectGoal(otherId)}
                      className="flex-1 text-left font-medium hover:underline"
                    >
                      {describeRelation(rel)}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onDeleteRelation(rel.id)}
                      aria-label="Eliminar conexión"
                      className="ui-btn-ghost p-1"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
