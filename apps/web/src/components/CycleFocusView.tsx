import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  ExternalLink,
  FileText,
  Flame,
  Image as ImageIcon,
  Layers,
  Link2,
  Plus,
  ShieldAlert,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import type {
  CycleLog,
  DiagnosisCause,
  Goal,
  GoalResource,
  GoalStatus,
  PeriodSchedule,
  PlanBlock,
  PlanSlotDay,
  ResolvedPeriodPlan,
  UpdateGoalDetailsPatch,
  Weekday,
} from '@rumbo/core';
import {
  rumboApi,
  type CreateRelationPayload,
  type RecordCyclePayload,
  type SnapshotResponse,
} from '../api/rumbo-client';
import { getCurrentWeekPeriod, shiftIsoWeekPeriod } from '../hooks/use-rumbo-data';
import {
  formatGoalPeriodActivity,
  getGoalModuleDescriptor,
  resolveGoalModuleId,
} from '../modules/registry';
import type { ThemePack } from '../themes/types';
import { formatCadence, formatResource, SignalBadge, StatusBadge } from './GoalBadges';
import { QuickDiagnosisModal } from './QuickDiagnosisModal';

const JS_DAY_TO_WEEKDAY: readonly Weekday[] = [
  'sun',
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
];

const WEEKDAY_SLOTS: readonly {
  readonly id: Weekday;
  readonly chip: string;
  readonly label: string;
}[] = [
  { id: 'mon', chip: 'L', label: 'Lunes' },
  { id: 'tue', chip: 'M', label: 'Martes' },
  { id: 'wed', chip: 'X', label: 'Miércoles' },
  { id: 'thu', chip: 'J', label: 'Jueves' },
  { id: 'fri', chip: 'V', label: 'Viernes' },
  { id: 'sat', chip: 'S', label: 'Sábado' },
  { id: 'sun', chip: 'D', label: 'Domingo' },
];

const ALL_DAY_SLOTS: readonly {
  readonly id: PlanSlotDay;
  readonly label: string;
}[] = [
  ...WEEKDAY_SLOTS,
  { id: 'flexible', label: 'Flexibles de esta semana' },
];

const CAUSE_SHORT_LABEL: Readonly<Record<DiagnosisCause, string>> = {
  trigger_missed: 'disparador / pereza',
  resource_shortage: 'falta de recurso',
  blocked_by_goal: 'bloqueo por otra meta',
  miscalibrated: 'meta mal calibrada',
};

function getTodayWeekday(date = new Date()): Weekday {
  return JS_DAY_TO_WEEKDAY[date.getDay()] ?? 'mon';
}

interface ScheduleBlockItem {
  readonly goal: Goal;
  readonly plan: ResolvedPeriodPlan;
  readonly block: PlanBlock;
  readonly isDone: boolean;
  readonly attachedResources: readonly GoalResource[];
}

function sortScheduleBlocks(items: readonly ScheduleBlockItem[]): ScheduleBlockItem[] {
  return [...items].sort((a, b) => {
    if (a.block.time && b.block.time) return a.block.time.localeCompare(b.block.time);
    if (a.block.time && !b.block.time) return -1;
    if (!a.block.time && b.block.time) return 1;
    return a.goal.title.localeCompare(b.goal.title);
  });
}

function summarizeRecentDiagnosisPattern(
  goalCycles: readonly CycleLog[],
): string | null {
  const diagnosed = goalCycles.filter(
    (log) =>
      (log.outcome === 'missed' || log.outcome === 'partial') &&
      log.diagnosis !== undefined,
  );
  if (diagnosed.length === 0) return null;

  const recent = diagnosed.slice(-4);
  const counts = new Map<string, { label: string; count: number }>();

  for (const log of recent) {
    const diag = log.diagnosis!;
    const key =
      diag.cause === 'resource_shortage' && diag.missingResource
        ? `resource:${diag.missingResource}`
        : diag.cause;
    const label =
      diag.cause === 'resource_shortage' && diag.missingResource
        ? `falta de ${formatResource(diag.missingResource)}`
        : CAUSE_SHORT_LABEL[diag.cause];
    const current = counts.get(key);
    counts.set(key, { label, count: (current?.count ?? 0) + 1 });
  }

  let top: { label: string; count: number } | null = null;
  for (const item of counts.values()) {
    if (!top || item.count > top.count) top = item;
  }

  if (!top) return null;
  if (top.count >= 2) {
    return `${top.count} ciclos recientes con ${top.label}`;
  }
  return `Último diagnóstico: ${top.label}`;
}

interface CycleFocusViewProps {
  readonly snapshot: SnapshotResponse;
  readonly cycles: readonly CycleLog[];
  readonly pack: ThemePack;
  readonly showBlockCheckboxes: boolean;
  readonly busy: boolean;
  readonly onToggleCheckboxes: () => void;
  readonly onSelectGoal: (goalId: string) => void;
  readonly onOpenWorkspace: (goalId: string) => void;
  readonly onUpdateStatus: (goalId: string, status: GoalStatus) => Promise<unknown>;
  readonly onUpdateDetails: (
    goalId: string,
    patch: UpdateGoalDetailsPatch,
  ) => Promise<unknown>;
  readonly onToggleSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRecordCycle: (payload: RecordCyclePayload) => Promise<unknown>;
  readonly onCreateRelation: (payload: CreateRelationPayload) => Promise<unknown>;
  readonly onCreateGoal: () => void;
  readonly onSwitchToMap: () => void;
  readonly onSeedStarterGraph: () => Promise<unknown>;
}

export function CycleFocusView({
  snapshot,
  cycles,
  pack,
  showBlockCheckboxes,
  busy,
  onToggleCheckboxes,
  onSelectGoal,
  onOpenWorkspace,
  onUpdateStatus,
  onUpdateDetails,
  onToggleSubGoal,
  onRecordCycle,
  onCreateRelation,
  onCreateGoal,
  onSwitchToMap,
  onSeedStarterGraph,
}: CycleFocusViewProps) {
  const currentWeek = getCurrentWeekPeriod();
  const todayWeekday = getTodayWeekday();

  const [period, setPeriod] = useState<string>(currentWeek);
  const [rangeMode, setRangeMode] = useState<'day' | 'week'>('day');
  const [selectedDay, setSelectedDay] = useState<Weekday>(todayWeekday);
  const [schedule, setSchedule] = useState<PeriodSchedule | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [diagnosingGoalId, setDiagnosingGoalId] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    try {
      setScheduleError(null);
      const data = await rumboApi.getPeriodSchedule(period);
      setSchedule(data);
    } catch (err) {
      setScheduleError(
        err instanceof Error ? err.message : 'No se pudo cargar el pulso de la semana.',
      );
    }
  }, [period]);

  useEffect(() => {
    void loadSchedule();
  }, [loadSchedule, snapshot, cycles]);

  const goalById = useMemo(
    () => new Map(snapshot.goals.map((g) => [g.id, g])),
    [snapshot.goals],
  );
  const entryByGoalId = useMemo(
    () => new Map((schedule?.entries ?? []).map((entry) => [entry.goal.id, entry])),
    [schedule],
  );
  const cyclesByGoalId = useMemo(() => {
    const map = new Map<string, CycleLog[]>();
    for (const log of cycles) {
      const list = map.get(log.goalId) ?? [];
      list.push(log);
      map.set(log.goalId, list);
    }
    return map;
  }, [cycles]);

  const allItemsByDay = useMemo(() => {
    const map = new Map<PlanSlotDay, ScheduleBlockItem[]>();
    for (const entry of schedule?.entries ?? []) {
      const doneSet = new Set(entry.plan.completedBlockIds);
      const resByBlock = new Map<string, GoalResource[]>();
      for (const r of entry.resources) {
        if (!r.blockId) continue;
        const list = resByBlock.get(r.blockId) ?? [];
        list.push(r);
        resByBlock.set(r.blockId, list);
      }

      for (const block of entry.plan.blocks) {
        const list = map.get(block.day) ?? [];
        list.push({
          goal: entry.goal,
          plan: entry.plan,
          block,
          isDone: doneSet.has(block.id),
          attachedResources: resByBlock.get(block.id) ?? [],
        });
        map.set(block.day, list);
      }
    }

    for (const [day, list] of map.entries()) {
      map.set(day, sortScheduleBlocks(list));
    }
    return map;
  }, [schedule]);

  const totalWeeklyBlocks = useMemo(() => {
    let count = 0;
    for (const list of allItemsByDay.values()) {
      count += list.length;
    }
    return count;
  }, [allItemsByDay]);

  const handleToggleScheduleBlock = async (goalId: string, blockId: string) => {
    const key = `${goalId}:${blockId}`;
    setTogglingKey(key);
    try {
      setScheduleError(null);
      const res = await rumboApi.toggleGoalPeriodBlock(goalId, period, blockId);
      setSchedule((prev) =>
        prev
          ? {
              ...prev,
              entries: prev.entries.map((entry) =>
                entry.goal.id === goalId
                  ? {
                      ...entry,
                      plan: res.plan,
                      activity: {
                        ...entry.activity,
                        completedBlocksCount: res.plan.completedBlockIds.length,
                        totalBlocksCount: res.plan.blocks.length,
                      },
                    }
                  : entry,
              ),
            }
          : prev,
      );
    } catch (err) {
      setScheduleError(
        err instanceof Error ? err.message : 'No se pudo actualizar el bloque.',
      );
    } finally {
      setTogglingKey(null);
    }
  };

  const focusGoals: readonly Goal[] = snapshot.focusGoals;
  const hiddenCounts = useMemo(() => {
    let blocked = 0;
    let paused = 0;
    let completed = 0;
    for (const g of snapshot.goals) {
      if (g.status === 'blocked') blocked += 1;
      else if (g.status === 'paused') paused += 1;
      else if (g.status === 'completed') completed += 1;
    }
    return { blocked, paused, completed, total: blocked + paused + completed };
  }, [snapshot.goals]);

  const diagnosingGoal = useMemo(
    () => (diagnosingGoalId ? goalById.get(diagnosingGoalId) ?? null : null),
    [diagnosingGoalId, goalById],
  );

  const selectedDayItems = allItemsByDay.get(selectedDay) ?? [];
  const flexibleItems = allItemsByDay.get('flexible') ?? [];
  const selectedDayLabel =
    WEEKDAY_SLOTS.find((d) => d.id === selectedDay)?.label ?? 'Hoy';

  const renderBlockRow = (item: ScheduleBlockItem) => {
    const GoalIcon = pack.icons.resolveGoalIcon(item.goal);
    const isToggling = togglingKey === `${item.goal.id}:${item.block.id}`;

    return (
      <div
        key={`${item.goal.id}-${item.block.id}`}
        className="ui-row flex flex-col gap-2 p-3"
        style={{
          outline:
            showBlockCheckboxes && item.isDone
              ? '1px solid var(--status-done)'
              : '1px solid var(--ui-divider)',
        }}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            {showBlockCheckboxes && (
              <button
                type="button"
                disabled={busy || isToggling}
                onClick={() =>
                  void handleToggleScheduleBlock(item.goal.id, item.block.id)
                }
                aria-label={
                  item.isDone
                    ? `Desmarcar ${item.block.title}`
                    : `Marcar ${item.block.title}`
                }
                className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border-2 transition-colors"
                style={{
                  backgroundColor: item.isDone
                    ? 'var(--status-done)'
                    : 'transparent',
                  borderColor: item.isDone
                    ? 'var(--status-done)'
                    : 'var(--border-strong)',
                  color: '#fffaf0',
                }}
              >
                {item.isDone && <Check className="h-3 w-3 stroke-[3]" />}
              </button>
            )}

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-1.5">
                {item.block.time && (
                  <span
                    className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: 'var(--primary-soft)',
                      color: 'var(--primary)',
                    }}
                  >
                    <Clock className="h-2.5 w-2.5" />
                    {item.block.time}
                  </span>
                )}

                <span
                  className={`text-xs font-bold ${
                    showBlockCheckboxes && item.isDone
                      ? 'line-through opacity-60'
                      : ''
                  }`}
                >
                  {item.block.title}
                </span>

                <button
                  type="button"
                  onClick={() => onOpenWorkspace(item.goal.id)}
                  className="inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[10px] font-semibold transition-opacity hover:opacity-80"
                  style={{
                    backgroundColor: 'var(--ui-recessed)',
                    color: 'var(--text-secondary)',
                  }}
                  title={`Entrar a ${item.goal.title}`}
                >
                  <span style={{ color: 'var(--primary)' }}>
                    <GoalIcon className="h-2.5 w-2.5" />
                  </span>
                  <span className="max-w-[140px] truncate">{item.goal.title}</span>
                </button>
              </div>

              {item.block.items.length > 0 && (
                <p
                  className="text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {item.block.items.join(' · ')}
                </p>
              )}

              {item.attachedResources.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {item.attachedResources.map((res) =>
                    res.kind === 'link' && res.url ? (
                      <a
                        key={res.id}
                        href={res.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[10px] font-semibold underline"
                        style={{
                          backgroundColor: 'var(--ui-recessed)',
                          color: 'var(--primary)',
                        }}
                      >
                        <ExternalLink className="h-2.5 w-2.5" />
                        <span className="max-w-[140px] truncate">{res.title}</span>
                      </a>
                    ) : (
                      <button
                        key={res.id}
                        type="button"
                        onClick={() => onOpenWorkspace(item.goal.id)}
                        className="inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 text-[10px] font-semibold"
                        style={{
                          backgroundColor: 'var(--ui-recessed)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {res.kind === 'image' ? (
                          <ImageIcon className="h-2.5 w-2.5" />
                        ) : (
                          <FileText className="h-2.5 w-2.5" />
                        )}
                        <span className="max-w-[140px] truncate">{res.title}</span>
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenWorkspace(item.goal.id)}
            aria-label={`Entrar a ${item.goal.title}`}
            className="ui-btn-ghost shrink-0 p-1"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="relative z-10 h-full w-full overflow-y-auto px-4 pt-20 pb-20"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 68%, transparent)',
        backdropFilter: 'blur(3px)',
      }}
    >
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Compact Home Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-0.5">
          <div>
            <h1
              className="text-xl font-bold tracking-tight"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
            >
              Inicio
            </h1>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Entra directo a tus metas activas en 1 clic. El mapa queda para estrategia.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Compact week switcher */}
            <div className="hud-pill flex items-center gap-1 p-1">
              <button
                type="button"
                onClick={() => setPeriod((p) => shiftIsoWeekPeriod(p, -1))}
                aria-label="Semana anterior"
                className="ui-btn-ghost p-1"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="inline-flex items-center gap-1.5 px-2 text-xs font-semibold">
                <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                <span>{period}</span>
                {period === currentWeek && (
                  <span className="ui-badge-accent">Hoy</span>
                )}
              </span>
              <button
                type="button"
                onClick={() => setPeriod((p) => shiftIsoWeekPeriod(p, 1))}
                aria-label="Semana siguiente"
                className="ui-btn-ghost p-1"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              {period !== currentWeek && (
                <button
                  type="button"
                  onClick={() => {
                    setPeriod(currentWeek);
                    setSelectedDay(todayWeekday);
                  }}
                  className="ui-btn-ghost px-2 py-1 text-[11px]"
                  style={{ color: 'var(--primary)' }}
                >
                  Actual
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onCreateGoal}
              className="ui-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva meta
            </button>
          </div>
        </div>

        {scheduleError && (
          <div
            className="rumbo-panel px-4 py-2.5 text-xs font-semibold"
            style={{
              borderColor: 'var(--status-conflict)',
              color: 'var(--status-conflict)',
            }}
          >
            {scheduleError}
          </div>
        )}

        {/* Section 1 (Primary): Active Goals — 1-Click Direct Launchers */}
        <section className="space-y-3" aria-label="Metas activas">
          {focusGoals.length === 0 ? (
            <div className="rumbo-panel mx-auto max-w-md space-y-4 p-8 text-center">
              <div
                className="mx-auto grid h-11 w-11 place-items-center rounded-[8px]"
                style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
              >
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold">
                  {snapshot.goals.length === 0
                    ? 'Empieza con tus metas activas'
                    : 'No hay metas activas ahora mismo'}
                </h2>
                <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {snapshot.goals.length === 0
                    ? 'Crea tu primera meta (Ejercicio, Foco o Estándar) para entrar en 1 clic cada día.'
                    : 'Tus otras metas están pausadas, bloqueadas o completadas. Puedes reactivarlas desde el Mapa.'}
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={onCreateGoal}
                  className="ui-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Crear meta
                </button>
                {snapshot.goals.length === 0 ? (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onSeedStarterGraph()}
                    className="ui-btn-secondary px-4 py-2 text-xs"
                  >
                    {busy ? 'Cargando...' : 'Cargar red de ejemplo'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onSwitchToMap}
                    className="ui-btn-secondary inline-flex items-center gap-1.5 px-4 py-2 text-xs"
                  >
                    <Layers className="h-3.5 w-3.5" />
                    Abrir Mapa
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div
              className={`grid gap-3 ${
                focusGoals.length > 1 ? 'sm:grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {focusGoals.map((goal) => {
                const Icon = pack.icons.resolveGoalIcon(goal);
                const moduleMeta = getGoalModuleDescriptor(resolveGoalModuleId(goal));
                const signals = snapshot.derivedSignals[goal.id];
                const entry = entryByGoalId.get(goal.id);
                const activityText = formatGoalPeriodActivity(goal, entry?.activity);
                const goalCycles = cyclesByGoalId.get(goal.id) ?? [];
                const recentPattern = summarizeRecentDiagnosisPattern(goalCycles);
                const periodLogs = goalCycles.filter((log) => log.period === period);
                const latestPeriodLog = periodLogs[periodLogs.length - 1];
                const nextSubGoal = goal.subGoals.find((s) => !s.done);
                const hasRisk = (signals?.inheritedRiskFrom.length ?? 0) > 0;
                const hasConflict = (signals?.activeConflicts.length ?? 0) > 0;
                const showIfThenRescue =
                  Boolean(goal.ifThenPlan) &&
                  (goal.status === 'at_risk' ||
                    hasRisk ||
                    hasConflict ||
                    latestPeriodLog?.outcome === 'missed' ||
                    latestPeriodLog?.outcome === 'partial');

                return (
                  <div
                    key={goal.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onOpenWorkspace(goal.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenWorkspace(goal.id);
                      }
                    }}
                    className="rumbo-panel group flex cursor-pointer flex-col justify-between gap-3 p-4 text-left transition-all hover:-translate-y-0.5 focus-visible:outline-2"
                    style={{
                      outlineColor: 'var(--primary)',
                    }}
                  >
                    <div className="space-y-3">
                      {/* Card Top Row */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-start gap-3">
                          <div
                            className="grid h-10 w-10 shrink-0 place-items-center rounded-[7px]"
                            style={{
                              backgroundColor: 'var(--primary-soft)',
                              color: 'var(--primary)',
                            }}
                          >
                            <Icon className="h-5 w-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="truncate text-[15px] font-bold leading-tight">
                                {goal.title}
                              </h2>
                              {goal.status === 'at_risk' && (
                                <StatusBadge status={goal.status} />
                              )}
                            </div>
                            <div
                              className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] font-medium"
                              style={{ color: 'var(--text-muted)' }}
                            >
                              <span>{moduleMeta.shortLabel}</span>
                              <span>·</span>
                              <span>
                                {goal.kind === 'recurring'
                                  ? formatCadence(goal.cadence)
                                  : 'Meta única'}
                              </span>
                            </div>
                          </div>
                        </div>

                        <span
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-[6px] opacity-60 transition-all group-hover:opacity-100"
                          style={{
                            backgroundColor: 'var(--ui-row)',
                            color: 'var(--primary)',
                          }}
                          aria-hidden="true"
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                      </div>

                      {/* Automatic weekly activity from bespoke module */}
                      {activityText && (
                        <div
                          className="inline-flex items-center gap-1.5 rounded-[5px] px-2.5 py-1 text-xs font-semibold"
                          style={{
                            backgroundColor: 'var(--ui-row)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <Activity
                            className="h-3.5 w-3.5 shrink-0"
                            style={{ color: 'var(--primary)' }}
                          />
                          <span>{activityText}</span>
                        </div>
                      )}

                      {/* Next milestone preview for finite/stepped goals */}
                      {nextSubGoal && (
                        <div
                          onClick={(e) => e.stopPropagation()}
                          className="ui-row flex items-center justify-between gap-2 px-2.5 py-1.5 text-xs"
                        >
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onToggleSubGoal(goal.id, nextSubGoal.id)}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            <span
                              className="grid h-3.5 w-3.5 shrink-0 place-items-center rounded border"
                              style={{ borderColor: 'var(--primary)' }}
                            />
                            <span className="truncate font-medium">
                              Siguiente paso: {nextSubGoal.title}
                            </span>
                          </button>
                        </div>
                      )}

                      {/* Live graph signals + blameless recent diagnosis pattern */}
                      {(hasRisk || hasConflict || recentPattern) && (
                        <div className="flex flex-wrap gap-1.5">
                          {signals?.inheritedRiskFrom.map((srcId) => (
                            <SignalBadge key={srcId} tone="risk">
                              <AlertTriangle className="h-3 w-3" />
                              Base en riesgo: {goalById.get(srcId)?.title ?? srcId}
                            </SignalBadge>
                          ))}
                          {signals?.activeConflicts.map((c) => (
                            <SignalBadge
                              key={`${c.otherGoalId}-${c.sharedResource}`}
                              tone="conflict"
                            >
                              <Flame className="h-3 w-3" />
                              Compite ({formatResource(c.sharedResource)}) con{' '}
                              {goalById.get(c.otherGoalId)?.title ?? 'meta'}
                            </SignalBadge>
                          ))}
                          {recentPattern && (
                            <SignalBadge tone="accent">
                              <Stethoscope className="h-3 w-3" />
                              {recentPattern}
                            </SignalBadge>
                          )}
                        </div>
                      )}

                      {/* Actionable WOOP Plan B when friction is active */}
                      {showIfThenRescue && goal.ifThenPlan && (
                        <div
                          className="flex items-start gap-2 rounded-[5px] px-2.5 py-2 text-[11px] leading-relaxed"
                          style={{
                            backgroundColor: 'var(--accent-soft)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          <ShieldAlert
                            className="mt-0.5 h-3.5 w-3.5 shrink-0"
                            style={{ color: 'var(--accent)' }}
                          />
                          <span>
                            <strong>Plan B:</strong> {goal.ifThenPlan}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Discrete footer actions (stop propagation so card click stays 1-click launch) */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="flex flex-wrap items-center justify-between gap-2 border-t pt-2.5"
                      style={{ borderColor: 'var(--ui-divider)' }}
                    >
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setDiagnosingGoalId(goal.id)}
                          className="ui-btn-ghost inline-flex items-center gap-1.5 px-2 py-1 text-[11px]"
                        >
                          <Stethoscope className="h-3 w-3" />
                          Registrar / Me trabé
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectGoal(goal.id)}
                          className="ui-btn-ghost px-2 py-1 text-[11px]"
                        >
                          Detalle
                        </button>
                      </div>

                      {goal.kind === 'finite' && goal.status !== 'completed' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onUpdateStatus(goal.id, 'completed')}
                          className="inline-flex items-center gap-1 rounded-[5px] px-2 py-1 text-[11px] font-semibold disabled:opacity-50"
                          style={{
                            backgroundColor: 'var(--status-done)',
                            color: '#1b1404',
                          }}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Completar
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Subtle summary for hidden goals (blocked / paused / completed) */}
          {hiddenCounts.total > 0 && (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] px-3 py-2 text-xs"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-surface) 72%, transparent)',
                color: 'var(--text-secondary)',
              }}
            >
              <span>
                Fuera de Inicio:{' '}
                {[
                  hiddenCounts.blocked > 0 ? `${hiddenCounts.blocked} bloqueada(s)` : null,
                  hiddenCounts.paused > 0 ? `${hiddenCounts.paused} pausada(s)` : null,
                  hiddenCounts.completed > 0 ? `${hiddenCounts.completed} completada(s)` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
              <button
                type="button"
                onClick={onSwitchToMap}
                className="ui-btn-ghost inline-flex items-center gap-1 px-2 py-1 text-xs"
                style={{ color: 'var(--primary)' }}
              >
                <Layers className="h-3.5 w-3.5" />
                Ver en Mapa
              </button>
            </div>
          )}
        </section>

        {/* Section 2 (Progressive): Weekly Blocks Agenda — only shown when blocks exist */}
        {totalWeeklyBlocks > 0 && (
          <section className="rumbo-panel space-y-3 p-4" aria-label="Bloques programados">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="ui-overline">Bloques programados ({period})</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onToggleCheckboxes}
                  title="Alternar entre casillas opcionales y modo solo guía visual"
                  className="ui-btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px]"
                >
                  {showBlockCheckboxes ? (
                    <>
                      <Check className="h-3 w-3" style={{ color: 'var(--primary)' }} />
                      Casillas opcionales
                    </>
                  ) : (
                    <>
                      <Eye className="h-3 w-3" />
                      Solo guía
                    </>
                  )}
                </button>

                <div className="ui-segmented">
                  <button
                    type="button"
                    onClick={() => setRangeMode('day')}
                    className={`ui-segmented-btn inline-flex items-center gap-1 ${
                      rangeMode === 'day' ? 'is-active' : ''
                    }`}
                  >
                    <Calendar className="h-3 w-3" />
                    Día
                  </button>
                  <button
                    type="button"
                    onClick={() => setRangeMode('week')}
                    className={`ui-segmented-btn inline-flex items-center gap-1 ${
                      rangeMode === 'week' ? 'is-active' : ''
                    }`}
                  >
                    <CalendarDays className="h-3 w-3" />
                    Semana
                  </button>
                </div>
              </div>
            </div>

            {rangeMode === 'day' && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {WEEKDAY_SLOTS.map((slot) => {
                    const active = selectedDay === slot.id;
                    const hasBlocks = (allItemsByDay.get(slot.id)?.length ?? 0) > 0;
                    const isToday = slot.id === todayWeekday && period === currentWeek;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        title={slot.label}
                        onClick={() => setSelectedDay(slot.id)}
                        className="relative inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1 text-xs font-semibold transition-colors"
                        style={{
                          backgroundColor: active
                            ? 'var(--primary)'
                            : 'var(--ui-row)',
                          outline:
                            !active && isToday
                              ? '1px solid var(--accent)'
                              : 'none',
                          color: active
                            ? 'var(--primary-fg)'
                            : 'var(--text-primary)',
                        }}
                      >
                        <span>{slot.chip}</span>
                        {hasBlocks && (
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: active
                                ? 'var(--primary-fg)'
                                : 'var(--primary)',
                            }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <span
                  className="text-xs font-semibold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {selectedDayLabel}
                  {selectedDay === todayWeekday && period === currentWeek ? ' (Hoy)' : ''}
                </span>
              </div>
            )}

            {rangeMode === 'day' ? (
              <div className="space-y-3">
                {selectedDayItems.length === 0 ? (
                  <p
                    className="rounded-[6px] py-3 text-center text-xs"
                    style={{
                      backgroundColor: 'var(--ui-row)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    Sin bloques fijos para {selectedDayLabel.toLowerCase()}.
                  </p>
                ) : (
                  <div className="space-y-2">{selectedDayItems.map(renderBlockRow)}</div>
                )}

                {flexibleItems.length > 0 && (
                  <div
                    className="space-y-2 border-t pt-3"
                    style={{ borderColor: 'var(--ui-divider)' }}
                  >
                    <div className="ui-overline flex items-center gap-1.5">
                      <Link2 className="h-3 w-3" />
                      Flexibles de esta semana
                    </div>
                    <div className="space-y-2">{flexibleItems.map(renderBlockRow)}</div>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {ALL_DAY_SLOTS.map((slot) => {
                  const items = allItemsByDay.get(slot.id) ?? [];
                  if (items.length === 0) return null;
                  return (
                    <div key={slot.id} className="space-y-2">
                      <div
                        className="flex items-center justify-between border-b pb-1"
                        style={{ borderColor: 'var(--ui-divider)' }}
                      >
                        <span className="ui-overline">{slot.label}</span>
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {items.length}
                        </span>
                      </div>
                      <div className="space-y-2">{items.map(renderBlockRow)}</div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Quick 1-Tap Diagnosis & Plan B Modal */}
      <QuickDiagnosisModal
        goal={diagnosingGoal}
        period={period}
        snapshot={snapshot}
        busy={busy}
        onClose={() => setDiagnosingGoalId(null)}
        onRecordCycle={onRecordCycle}
        onUpdateDetails={onUpdateDetails}
        onCreateRelation={onCreateRelation}
      />
    </div>
  );
}
