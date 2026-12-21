import { useCallback, useEffect, useMemo, useState } from 'react';
import {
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
  Link2,
  ListChecks,
  Plus,
} from 'lucide-react';
import type {
  Goal,
  GoalResource,
  GoalStatus,
  PeriodSchedule,
  PlanBlock,
  PlanSlotDay,
  ResolvedPeriodPlan,
  Weekday,
} from '@rumbo/core';
import { rumboApi, type SnapshotResponse } from '../api/rumbo-client';
import { getCurrentWeekPeriod, shiftIsoWeekPeriod } from '../hooks/use-rumbo-data';
import type { ThemePack } from '../themes/types';
import { formatCadence, formatResource, SignalBadge, StatusBadge } from './GoalBadges';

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

interface CycleFocusViewProps {
  readonly snapshot: SnapshotResponse;
  readonly pack: ThemePack;
  readonly showBlockCheckboxes: boolean;
  readonly busy: boolean;
  readonly onToggleCheckboxes: () => void;
  readonly onSelectGoal: (goalId: string) => void;
  readonly onOpenWorkspace: (goalId: string) => void;
  readonly onUpdateStatus: (goalId: string, status: GoalStatus) => Promise<unknown>;
  readonly onToggleSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onCreateGoal: () => void;
}

export function CycleFocusView({
  snapshot,
  pack,
  showBlockCheckboxes,
  busy,
  onToggleCheckboxes,
  onSelectGoal,
  onOpenWorkspace,
  onUpdateStatus,
  onToggleSubGoal,
  onCreateGoal,
}: CycleFocusViewProps) {
  const currentWeek = getCurrentWeekPeriod();
  const todayWeekday = getTodayWeekday();

  const [period, setPeriod] = useState<string>(currentWeek);
  const [rangeMode, setRangeMode] = useState<'day' | 'week'>('day');
  const [selectedDay, setSelectedDay] = useState<Weekday>(todayWeekday);
  const [schedule, setSchedule] = useState<PeriodSchedule | null>(null);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const loadSchedule = useCallback(async () => {
    try {
      setScheduleError(null);
      const data = await rumboApi.getPeriodSchedule(period);
      setSchedule(data);
    } catch (err) {
      setScheduleError(
        err instanceof Error ? err.message : 'No se pudo cargar la agenda de la semana.',
      );
    } finally {
      setScheduleLoading(false);
    }
  }, [period]);

  useEffect(() => {
    setScheduleLoading(true);
    void loadSchedule();
  }, [loadSchedule, snapshot]);

  const goalById = useMemo(
    () => new Map(snapshot.goals.map((g) => [g.id, g])),
    [snapshot.goals],
  );
  const entryByGoalId = useMemo(
    () => new Map((schedule?.entries ?? []).map((entry) => [entry.goal.id, entry])),
    [schedule],
  );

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
                entry.goal.id === goalId ? { ...entry, plan: res.plan } : entry,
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
        className="flex flex-col gap-2 rounded-2xl border p-3 transition-colors"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor:
            showBlockCheckboxes && item.isDone
              ? 'var(--status-done)'
              : 'var(--border-default)',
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
                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold"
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
                  className={`text-xs font-extrabold ${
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
                  className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold transition-opacity hover:opacity-80"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                  }}
                  title={`Abrir espacio de ${item.goal.title}`}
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
                        className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold underline"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-default)',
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
                        className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-default)',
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
            aria-label={`Abrir espacio de ${item.goal.title}`}
            className="shrink-0 rounded-lg p-1 opacity-60 hover:opacity-100"
            style={{ color: 'var(--text-secondary)' }}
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
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 62%, transparent)',
        backdropFilter: 'blur(3px)',
      }}
    >
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Top Heading + Week & Mode Controls */}
        <div className="rumbo-panel space-y-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1
                className="text-xl font-extrabold tracking-tight"
                style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
              >
                Hoy / Esta semana
              </h1>
              <p className="mt-0.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                Bloques activos y metas en curso. Sin bloqueadas, pausadas ni castigos por no tildar.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onToggleCheckboxes}
                title="Alternar entre casillas opcionales y modo solo guía visual"
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: showBlockCheckboxes
                    ? 'var(--primary-soft)'
                    : 'var(--bg-canvas)',
                  borderColor: showBlockCheckboxes
                    ? 'var(--primary)'
                    : 'var(--border-default)',
                  color: showBlockCheckboxes
                    ? 'var(--primary)'
                    : 'var(--text-secondary)',
                }}
              >
                {showBlockCheckboxes ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Casillas opcionales
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    Modo solo guía
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onCreateGoal}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                <Plus className="h-3.5 w-3.5" />
                Nueva meta
              </button>
            </div>
          </div>

          <div
            className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
            style={{ borderColor: 'var(--border-default)' }}
          >
            {/* Week switcher */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPeriod((p) => shiftIsoWeekPeriod(p, -1))}
                aria-label="Semana anterior"
                className="rounded-xl border p-1.5 transition-colors hover:opacity-80"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-default)',
                }}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <div
                className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-extrabold"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-default)',
                }}
              >
                <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                <span>{period}</span>
                {period === currentWeek && (
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                    style={{
                      backgroundColor: 'var(--primary-soft)',
                      color: 'var(--primary)',
                    }}
                  >
                    Esta semana
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setPeriod((p) => shiftIsoWeekPeriod(p, 1))}
                aria-label="Semana siguiente"
                className="rounded-xl border p-1.5 transition-colors hover:opacity-80"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-default)',
                }}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              {period !== currentWeek && (
                <button
                  type="button"
                  onClick={() => {
                    setPeriod(currentWeek);
                    setSelectedDay(todayWeekday);
                  }}
                  className="rounded-xl px-2.5 py-1.5 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--primary-soft)',
                    color: 'var(--primary)',
                  }}
                >
                  Ir a hoy
                </button>
              )}
            </div>

            {/* Day vs Whole Week toggle */}
            <div
              className="inline-flex rounded-xl border p-0.5 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
              }}
            >
              <button
                type="button"
                onClick={() => setRangeMode('day')}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 transition-colors"
                style={{
                  backgroundColor:
                    rangeMode === 'day' ? 'var(--primary)' : 'transparent',
                  color:
                    rangeMode === 'day'
                      ? 'var(--primary-fg)'
                      : 'var(--text-secondary)',
                }}
              >
                <Calendar className="h-3.5 w-3.5" />
                Día
              </button>
              <button
                type="button"
                onClick={() => setRangeMode('week')}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1 transition-colors"
                style={{
                  backgroundColor:
                    rangeMode === 'week' ? 'var(--primary)' : 'transparent',
                  color:
                    rangeMode === 'week'
                      ? 'var(--primary-fg)'
                      : 'var(--text-secondary)',
                }}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Toda la semana
              </button>
            </div>
          </div>
        </div>

        {scheduleError && (
          <div
            className="rumbo-panel px-4 py-2.5 text-xs font-bold"
            style={{
              borderColor: 'var(--status-conflict)',
              color: 'var(--status-conflict)',
            }}
          >
            {scheduleError}
          </div>
        )}

        {/* Section 1: Unified Agenda of Blocks */}
        <section className="rumbo-panel space-y-3 p-4" aria-label="Agenda del ciclo">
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
                      className="relative inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-colors"
                      style={{
                        backgroundColor: active
                          ? 'var(--primary)'
                          : 'var(--bg-canvas)',
                        borderColor: active
                          ? 'var(--primary)'
                          : isToday
                            ? 'var(--accent)'
                            : 'var(--border-default)',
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
                className="text-xs font-bold"
                style={{ color: 'var(--text-secondary)' }}
              >
                {selectedDayLabel}
                {selectedDay === todayWeekday && period === currentWeek ? ' (Hoy)' : ''}
              </span>
            </div>
          )}

          {scheduleLoading && !schedule ? (
            <p className="py-4 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Cargando bloques de la semana...
            </p>
          ) : totalWeeklyBlocks === 0 ? (
            <div className="py-4 text-center">
              <p className="text-sm font-bold">
                Todavía no hay bloques programados para {period}
              </p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Entra al espacio de cualquiera de tus metas activas abajo para activar días y armar bloques.
              </p>
            </div>
          ) : rangeMode === 'day' ? (
            <div className="space-y-4">
              {selectedDayItems.length === 0 ? (
                <p
                  className="rounded-2xl border border-dashed px-4 py-4 text-center text-xs"
                  style={{
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  No hay bloques fijos para {selectedDayLabel.toLowerCase()}.
                </p>
              ) : (
                <div className="space-y-2">{selectedDayItems.map(renderBlockRow)}</div>
              )}

              {flexibleItems.length > 0 && (
                <div
                  className="space-y-2 border-t pt-3"
                  style={{ borderColor: 'var(--border-default)' }}
                >
                  <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                    <Link2 className="h-3.5 w-3.5" />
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
                      className="flex items-center justify-between border-b pb-1.5"
                      style={{ borderColor: 'var(--border-default)' }}
                    >
                      <span className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                        {slot.label}
                      </span>
                      <span className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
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

        {/* Section 2: Active Goals Summary */}
        <section className="space-y-3" aria-label="Metas activas del ciclo">
          <h2
            className="px-1 text-xs font-extrabold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Metas activas en este ciclo ({focusGoals.length})
          </h2>

          {focusGoals.length === 0 ? (
            <div className="rumbo-panel p-8 text-center">
              <p className="text-sm font-bold">No hay metas activas en este ciclo</p>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Crea una meta nueva o reactiva alguna desde la Red Global.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {focusGoals.map((goal) => {
                const Icon = pack.icons.resolveGoalIcon(goal);
                const signals = snapshot.derivedSignals[goal.id];
                const entry = entryByGoalId.get(goal.id);
                const planBlocks = entry?.plan.blocks ?? [];
                const completedBlocksCount = entry?.plan.completedBlockIds.length ?? 0;
                const doneSubGoals = goal.subGoals.filter((s) => s.done).length;
                const nextSubGoal = goal.subGoals.find((s) => !s.done);

                return (
                  <div
                    key={goal.id}
                    className="rumbo-panel flex flex-col gap-3 p-4 transition-shadow hover:shadow-md"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenWorkspace(goal.id)}
                        className="flex min-w-[200px] flex-1 items-start gap-3 text-left"
                      >
                        <div
                          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                          style={{
                            backgroundColor: 'var(--primary-soft)',
                            color: 'var(--primary)',
                          }}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-extrabold leading-tight">
                              {goal.title}
                            </span>
                            <StatusBadge status={goal.status} />
                          </div>
                          <div
                            className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            <span>
                              {goal.kind === 'recurring'
                                ? formatCadence(goal.cadence)
                                : 'Meta única'}
                            </span>
                            {planBlocks.length > 0 && (
                              <span style={{ color: 'var(--primary)' }}>
                                ·{' '}
                                {showBlockCheckboxes
                                  ? `${completedBlocksCount}/${planBlocks.length} bloques esta semana`
                                  : `${planBlocks.length} bloques esta semana`}
                              </span>
                            )}
                            {goal.subGoals.length > 0 && (
                              <span
                                className="inline-flex items-center gap-1"
                                style={{ color: 'var(--primary)' }}
                              >
                                <ListChecks className="h-3 w-3" />
                                {doneSubGoals}/{goal.subGoals.length} hitos
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {goal.kind === 'finite' && goal.status !== 'completed' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onUpdateStatus(goal.id, 'completed')}
                            className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold disabled:opacity-60"
                            style={{
                              backgroundColor: 'var(--status-done)',
                              color: '#1b1404',
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Completar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onOpenWorkspace(goal.id)}
                          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold"
                          style={{
                            backgroundColor: 'var(--primary-soft)',
                            color: 'var(--primary)',
                          }}
                        >
                          {goal.kind === 'recurring' && planBlocks.length === 0
                            ? 'Armar plan'
                            : 'Abrir espacio'}
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectGoal(goal.id)}
                          className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold"
                          style={{
                            borderColor: 'var(--border-default)',
                            color: 'var(--text-secondary)',
                          }}
                        >
                          Detalle
                        </button>
                      </div>
                    </div>

                    {nextSubGoal && (
                      <div
                        className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-default)',
                        }}
                      >
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void onToggleSubGoal(goal.id, nextSubGoal.id)
                          }
                          className="flex flex-1 items-center gap-2 text-left"
                        >
                          <span
                            className="grid h-4 w-4 shrink-0 place-items-center rounded border"
                            style={{ borderColor: 'var(--primary)' }}
                          >
                            <Check className="h-3 w-3 opacity-0" />
                          </span>
                          <span className="font-semibold">
                            Siguiente hito: {nextSubGoal.title}
                          </span>
                        </button>
                      </div>
                    )}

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
                          <SignalBadge
                            key={`${c.otherGoalId}-${c.sharedResource}`}
                            tone="conflict"
                          >
                            <Flame className="h-3 w-3" />
                            Compite ({formatResource(c.sharedResource)}) con{' '}
                            {goalById.get(c.otherGoalId)?.title ?? 'meta'}
                          </SignalBadge>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
