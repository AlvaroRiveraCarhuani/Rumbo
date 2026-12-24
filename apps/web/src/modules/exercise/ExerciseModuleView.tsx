import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CalendarDays,
  CalendarRange,
  Check,
  Clock,
  FileText,
  Image,
  Link2,
  MoreHorizontal,
  Plus,
  StickyNote,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  CycleLog,
  Goal,
  GoalBenchmark,
  GoalPlanConfig,
  GoalResource,
  PlanSlotDay,
  ProgressEntry,
  ResolvedPeriodPlan,
  UpdatePeriodPlanPatch,
  Weekday,
} from '@rumbo/core';
import {
  rumboApi,
  type CreateGoalPayload,
  type CreateRelationPayload,
  type RecordCyclePayload,
  type SnapshotResponse,
} from '../../api/rumbo-client';
import { BenchmarksSection } from '../../components/workspace/BenchmarksSection';
import { GlobalDependenciesBar } from '../../components/workspace/GlobalDependenciesBar';
import { ModuleToolRail } from '../../components/ModuleToolRail';
import { ProgressSection } from '../../components/workspace/ProgressSection';
import { WeeklyPlanSection } from '../../components/workspace/WeeklyPlanSection';
import { getCurrentWeekPeriod } from '../../hooks/use-rumbo-data';
import { useDismiss } from '../../hooks/use-dismiss';
import type { UserPreferences } from '../../hooks/use-user-preferences';
import type { SettingsTabId } from '../../components/SettingsModal';
import type { ThemePack } from '../../themes/types';
import {
  useShortcutCommand,
  useShortcutLabel,
  useShortcutModalBlocker,
  useShortcutScope,
  useShortcutTitle,
} from '../../shortcuts/ShortcutContext';
import { RoutineEditorialView } from './RoutineEditorialView';
import { RoutineImageViewer } from './RoutineImageViewer';
import { RoutineNoteView } from './RoutineNoteView';
import { StopwatchTakeover } from './stopwatches/StopwatchTakeover';

interface ExerciseModuleViewProps {
  readonly goal: Goal;
  readonly snapshot: SnapshotResponse;
  readonly cycles: readonly CycleLog[];
  readonly pack: ThemePack;
  readonly animationsActive: boolean;
  readonly preferences: UserPreferences;
  readonly busy: boolean;
  readonly backLabel?: string;
  readonly onBack: () => void;
  readonly onOpenSettings: (tab?: SettingsTabId) => void;
  readonly onNavigateGoal: (goalId: string) => void;
  readonly onCreateGoal: (payload: CreateGoalPayload) => Promise<{ readonly goal: Goal }>;
  readonly onCreateRelation: (payload: CreateRelationPayload) => Promise<unknown>;
  readonly onDeleteRelation: (relationId: string) => Promise<unknown>;
  readonly onRecordCycle: (payload: RecordCyclePayload) => Promise<unknown>;
  readonly onSaveGoalPlan: (goalId: string, config: GoalPlanConfig) => Promise<unknown>;
  readonly onSelectLastPreset: (seconds: number) => void;
  readonly onAddExercisePreset: (seconds: number) => void;
  readonly onReplaceExercisePreset: (oldSeconds: number, newSeconds: number) => void;
  readonly onRemoveExercisePreset: (seconds: number) => void;
  readonly onReorderExercisePreset: (fromIndex: number, toIndex: number) => void;
}

type RoutineFormat = 'image' | 'editorial' | 'note';
type SecondaryDrawer = 'plan' | 'progress' | 'links' | null;

const DAY_META: Readonly<Record<PlanSlotDay, { readonly short: string; readonly full: string }>> = {
  mon: { short: 'Lun', full: 'Lunes' },
  tue: { short: 'Mar', full: 'Martes' },
  wed: { short: 'Mié', full: 'Miércoles' },
  thu: { short: 'Jue', full: 'Jueves' },
  fri: { short: 'Vie', full: 'Viernes' },
  sat: { short: 'Sáb', full: 'Sábado' },
  sun: { short: 'Dom', full: 'Domingo' },
  flexible: { short: 'Flex', full: 'Flexible' },
};

const DAY_ORDER: readonly PlanSlotDay[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun', 'flexible'];

function sortSlotDays(days: readonly PlanSlotDay[]): readonly PlanSlotDay[] {
  return [...new Set(days)].sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b));
}

const JS_DAY_TO_WEEKDAY: readonly Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function getTodayWeekday(): Weekday {
  return JS_DAY_TO_WEEKDAY[new Date().getDay()] ?? 'mon';
}

export function ExerciseModuleView({
  goal,
  snapshot,
  cycles,
  pack,
  animationsActive,
  preferences,
  busy,
  backLabel = 'Inicio',
  onBack,
  onOpenSettings,
  onNavigateGoal,
  onCreateGoal,
  onCreateRelation,
  onDeleteRelation,
  onRecordCycle,
  onSaveGoalPlan,
  onSelectLastPreset,
  onAddExercisePreset,
  onReplaceExercisePreset,
  onRemoveExercisePreset,
  onReorderExercisePreset,
}: ExerciseModuleViewProps) {
  const [period, setPeriod] = useState<string>(() => getCurrentWeekPeriod());
  const [resolvedPlan, setResolvedPlan] = useState<ResolvedPeriodPlan | null>(null);
  const [resources, setResources] = useState<readonly GoalResource[]>([]);
  const [progressEntries, setProgressEntries] = useState<readonly ProgressEntry[]>([]);
  const [benchmarks, setBenchmarks] = useState<readonly GoalBenchmark[]>([]);
  const [progressTab, setProgressTab] = useState<'timeline' | 'benchmarks'>('timeline');
  const [localBusy, setLocalBusy] = useState(false);

  const [routineFormat, setRoutineFormat] = useState<RoutineFormat>('image');
  const [selectedDay, setSelectedDay] = useState<PlanSlotDay>(() => getTodayWeekday());
  const [secondaryDrawer, setSecondaryDrawer] = useState<SecondaryDrawer>(null);
  const [clockOpen, setClockOpen] = useState(false);
  const [clockSeconds, setClockSeconds] = useState(preferences.exerciseLastPresetSec);
  const [dayMenuOpen, setDayMenuOpen] = useState(false);
  const [formatMenuOpen, setFormatMenuOpen] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<{ url: string; title: string } | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const dayMenuRef = useRef<HTMLDivElement | null>(null);
  const formatMenuRef = useRef<HTMLDivElement | null>(null);

  useDismiss(dayMenuOpen, () => setDayMenuOpen(false), [dayMenuRef]);
  useDismiss(formatMenuOpen, () => setFormatMenuOpen(false), [formatMenuRef]);
  useDismiss(secondaryDrawer !== null, () => setSecondaryDrawer(null), [], { outside: false });

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const loadModuleData = useCallback(async () => {
    try {
      const [planRes, resourcesRes, progressRes, benchmarksRes] = await Promise.all([
        rumboApi.getGoalPeriodPlan(goal.id, period),
        rumboApi.listGoalResources(goal.id),
        rumboApi.listGoalProgress(goal.id),
        rumboApi.listGoalBenchmarks(goal.id),
      ]);
      setResolvedPlan(planRes.plan);
      setResources(resourcesRes.resources);
      setProgressEntries(progressRes.entries);
      setBenchmarks(benchmarksRes.benchmarks);
    } catch {
      // Keep current state on transient error
    }
  }, [goal.id, period]);

  useEffect(() => {
    void loadModuleData();
  }, [loadModuleData]);

  // Visible day pills: active days from plan, or default Mon/Wed/Fri + today
  const availableDays = useMemo<readonly PlanSlotDay[]>(() => {
    const planDays = resolvedPlan?.activeDays ?? [];
    if (planDays.length > 0) return sortSlotDays(planDays);
    const defaults: PlanSlotDay[] = ['mon', 'wed', 'fri'];
    const today = getTodayWeekday();
    if (!defaults.includes(today)) defaults.push(today);
    return defaults;
  }, [resolvedPlan]);

  useEffect(() => {
    if (!availableDays.includes(selectedDay) && availableDays.length > 0) {
      const today = getTodayWeekday();
      setSelectedDay(availableDays.includes(today) ? today : availableDays[0]!);
    }
  }, [availableDays, selectedDay]);

  const dayKey = `day:${selectedDay}`;
  const legacyDayKey = `day-routine:${selectedDay}`;

  const dayImages = useMemo(
    () =>
      resources.filter(
        (res) =>
          res.kind === 'image' &&
          (res.blockId === dayKey || res.blockId === legacyDayKey),
      ),
    [resources, dayKey, legacyDayKey],
  );

  const dayNote = useMemo(
    () => resources.find((res) => res.kind === 'note' && res.blockId === dayKey),
    [resources, dayKey],
  );

  const dayBlocks = useMemo(
    () => (resolvedPlan?.blocks ?? []).filter((b) => b.day === selectedDay),
    [resolvedPlan, selectedDay],
  );

  const dayLabel = DAY_META[selectedDay]?.full ?? 'Hoy';

  const openClockAt = useCallback(
    (seconds: number) => {
      setClockSeconds(seconds);
      onSelectLastPreset(seconds);
      setClockOpen(true);
    },
    [onSelectLastPreset],
  );

  useShortcutScope(
    'exercise',
    !clockOpen &&
      !dayMenuOpen &&
      !formatMenuOpen &&
      secondaryDrawer === null &&
      lightboxPhoto === null,
  );
  useShortcutModalBlocker(lightboxPhoto !== null);

  useShortcutCommand('exercise.openStopwatch', () => {
    openClockAt(preferences.exerciseLastPresetSec);
  });
  useShortcutCommand('exercise.markDone', () => {
    void handleMarkSessionDone();
  });
  useShortcutCommand('exercise.openPlan', () => {
    setSecondaryDrawer((prev) => (prev === 'plan' ? null : 'plan'));
  });
  useShortcutCommand('exercise.openProgress', () => {
    setSecondaryDrawer((prev) => (prev === 'progress' ? null : 'progress'));
  });
  useShortcutCommand('exercise.openLinks', () => {
    setSecondaryDrawer((prev) => (prev === 'links' ? null : 'links'));
  });

  const stopwatchShortcut = useShortcutLabel('exercise.openStopwatch');
  const stopwatchTitle = useShortcutTitle('Abrir cronómetro', 'exercise.openStopwatch');
  const doneShortcut = useShortcutLabel('exercise.markDone');
  const doneTitle = useShortcutTitle('Marcar sesión como hecha', 'exercise.markDone');

  const handleUploadRoutineImages = async (files: readonly File[]) => {
    setLocalBusy(true);
    try {
      for (const file of files) {
        const res = await rumboApi.uploadGoalImage(goal.id, file, {
          title: `Rutina ${dayLabel}`,
          blockId: dayKey,
        });
        setResources((prev) => [...prev, res.resource]);
      }
      showToast(files.length > 1 ? `${files.length} fotos agregadas` : 'Foto agregada');
    } finally {
      setLocalBusy(false);
    }
  };

  const handleRemoveRoutineImage = async (resourceId: string) => {
    setLocalBusy(true);
    try {
      await rumboApi.removeGoalResource(goal.id, resourceId);
      setResources((prev) => prev.filter((r) => r.id !== resourceId));
      showToast('Foto eliminada');
    } finally {
      setLocalBusy(false);
    }
  };

  const handleSaveDayNote = async (content: string) => {
    setLocalBusy(true);
    try {
      if (dayNote) {
        const res = await rumboApi.updateGoalResource(goal.id, dayNote.id, { content });
        setResources((prev) => prev.map((r) => (r.id === dayNote.id ? res.resource : r)));
      } else {
        const res = await rumboApi.addGoalResource(goal.id, {
          kind: 'note',
          title: `Nota ${dayLabel}`,
          content,
          blockId: dayKey,
        });
        setResources((prev) => [...prev, res.resource]);
      }
    } finally {
      setLocalBusy(false);
    }
  };

  const handleMarkSessionDone = async () => {
    if (goal.kind !== 'recurring') {
      showToast('Sesión registrada ✓');
      return;
    }
    setLocalBusy(true);
    try {
      await onRecordCycle({
        goalId: goal.id,
        period: getCurrentWeekPeriod(),
        outcome: 'completed',
      });
      showToast('Sesión registrada en tu ciclo semanal ✓');
    } finally {
      setLocalBusy(false);
    }
  };

  const handleToggleDay = async (day: PlanSlotDay) => {
    if (localBusy) return;
    const isActive = availableDays.includes(day);
    const currentBlocks = resolvedPlan?.blocks ?? [];
    const dayBlocks = currentBlocks.filter((b) => b.day === day);
    if (isActive && dayBlocks.length > 0) {
      const ok = window.confirm(
        `El día ${DAY_META[day]?.full ?? day} tiene ${dayBlocks.length} bloque(s). ¿Quitar el día y sus bloques?`,
      );
      if (!ok) return;
    }
    const nextDays = isActive
      ? availableDays.filter((d) => d !== day)
      : sortSlotDays([...availableDays, day]);
    if (nextDays.length === 0) {
      showToast('Dejá al menos un día');
      return;
    }
    const nextBlocks = isActive ? currentBlocks.filter((b) => b.day !== day) : currentBlocks;
    setLocalBusy(true);
    try {
      if (resolvedPlan?.isCustomizedForPeriod) {
        const res = await rumboApi.updateGoalPeriodPlan(goal.id, period, {
          customActiveDays: nextDays,
          customBlocks: nextBlocks,
        });
        setResolvedPlan(res.plan);
      } else {
        const existingPlan = goal.plan;
        const templates = existingPlan?.templates ?? [];
        const targetTpl =
          templates.find((t) => t.id === resolvedPlan?.resolvedTemplateId) ?? templates[0];
        const nextTemplates = targetTpl
          ? templates.map((t) =>
              t.id === targetTpl.id ? { ...t, activeDays: nextDays, blocks: nextBlocks } : t,
            )
          : [
              {
                id: `tpl-${crypto.randomUUID().slice(0, 8)}`,
                name: 'Plantilla 1',
                activeDays: nextDays,
                blocks: nextBlocks,
              },
            ];
        await onSaveGoalPlan(goal.id, {
          rotationMode: existingPlan?.rotationMode ?? 'sequential',
          rotationAnchorPeriod: existingPlan?.rotationAnchorPeriod,
          activeTemplateId: existingPlan?.activeTemplateId,
          templates: nextTemplates,
        });
        await loadModuleData();
      }
      const today = getTodayWeekday();
      setSelectedDay((prev) =>
        nextDays.includes(prev) ? prev : nextDays.includes(today) ? today : nextDays[0]!,
      );
      showToast(
        isActive
          ? `Día ${DAY_META[day]?.short ?? day} quitado`
          : `Día ${DAY_META[day]?.full ?? day} agregado`,
      );
    } finally {
      setLocalBusy(false);
    }
  };

  const handleUpdatePeriodPlan = async (patch: UpdatePeriodPlanPatch) => {
    setLocalBusy(true);
    try {
      const res = await rumboApi.updateGoalPeriodPlan(goal.id, period, patch);
      setResolvedPlan(res.plan);
    } finally {
      setLocalBusy(false);
    }
  };

  const handleTogglePeriodBlock = async (blockId: string) => {
    setLocalBusy(true);
    try {
      const res = await rumboApi.toggleGoalPeriodBlock(goal.id, period, blockId);
      setResolvedPlan(res.plan);
    } finally {
      setLocalBusy(false);
    }
  };

  const handleSavePlan = async (config: GoalPlanConfig) => {
    await onSaveGoalPlan(goal.id, config);
    await loadModuleData();
  };

  const weekStreak = useMemo(() => {
    return cycles.filter((c) => c.goalId === goal.id && c.outcome === 'completed').length;
  }, [cycles, goal.id]);

  return (
    <div
      className="relative z-20 flex h-full w-full flex-col overflow-hidden"
      style={{
        backgroundColor: clockOpen
          ? 'transparent'
          : `color-mix(in srgb, var(--ui-backdrop) ${Math.max(92, preferences.focusBackdrop)}%, transparent)`,
        color: 'var(--text-primary)',
      }}
    >
      {/* Clean Exercise Module Topbar (integrated top row, aligned with global Settings gear) */}
      <header
        className={`relative z-40 flex h-14 shrink-0 items-center justify-between gap-3 pl-4 pr-16 backdrop-blur-md sm:pl-5 ${
          clockOpen ? 'invisible pointer-events-none' : ''
        }`}
        style={{
          backgroundColor: 'color-mix(in srgb, var(--ui-sidebar) 94%, transparent)',
          borderBottom: '1px solid var(--ui-divider)',
        }}
      >
        {/* Left: Back + Goal Title + Segmented Day Rail */}
        <div className="flex min-w-0 items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="ui-btn-ghost inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {backLabel}
          </button>

          <div className="hidden h-4 w-px sm:block" style={{ backgroundColor: 'var(--ui-divider)' }} />

          <h1
            className="truncate text-[15px] font-semibold tracking-tight"
            style={{ fontFamily: 'var(--font-body)' }}
          >
            {goal.title}
          </h1>

          <div ref={dayMenuRef} className="relative hidden items-center gap-1.5 pl-1 md:flex">
            <div className="ui-segmented" role="tablist" aria-label="Días de la rutina">
              {availableDays.map((day) => {
                const active = day === selectedDay;
                return (
                  <button
                    key={day}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedDay(day)}
                    className={`ui-segmented-btn px-2.5 py-1 text-xs ${active ? 'is-active' : ''}`}
                  >
                    {DAY_META[day]?.short ?? day}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setDayMenuOpen((prev) => !prev)}
              aria-expanded={dayMenuOpen}
              aria-label="Agregar o quitar días"
              title="Agregar o quitar días"
              className={`relative z-50 inline-flex h-7 w-7 items-center justify-center ${
                dayMenuOpen ? 'ui-btn-secondary' : 'ui-btn-ghost'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
            </button>

            {dayMenuOpen && (
              <div
                className="ui-shell absolute top-[calc(100%+8px)] left-0 z-50 w-56 p-2"
                style={{ backgroundColor: 'var(--ui-shell)' }}
              >
                <p className="ui-overline px-2 pt-1 pb-1.5">Días de la rutina</p>
                <div className="space-y-0.5">
                  {DAY_ORDER.map((day) => {
                    const active = availableDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        disabled={localBusy}
                        onClick={() => void handleToggleDay(day)}
                        className={`ui-nav-item flex w-full items-center justify-between px-2.5 py-1.5 text-xs font-medium disabled:opacity-50 ${
                          active ? 'is-active font-semibold' : ''
                        }`}
                      >
                        {DAY_META[day]?.full ?? day}
                        {active ? (
                          <Check className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                        ) : (
                          <Plus className="h-3.5 w-3.5 opacity-60" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Mobile-only overflow menu (desktop uses the shared left ModuleToolRail) */}
          <div ref={formatMenuRef} className="relative sm:hidden">
            <button
              type="button"
              onClick={() => setFormatMenuOpen((prev) => !prev)}
              aria-expanded={formatMenuOpen}
              aria-label="Más opciones"
              title="Más opciones"
              className={`inline-flex h-7 w-7 items-center justify-center ${
                formatMenuOpen ? 'ui-btn-secondary' : 'ui-btn-ghost'
              }`}
            >
              <MoreHorizontal className="h-3.5 w-3.5" />
            </button>
            {formatMenuOpen && (
              <div
                className="ui-shell absolute top-[calc(100%+8px)] left-0 z-50 w-44 p-2"
                style={{ backgroundColor: 'var(--ui-shell)' }}
              >
                <p className="ui-overline px-2 pt-1 pb-1.5">Vista de la rutina</p>
                <div className="space-y-0.5">
                  {(
                    [
                      ['image', 'Imagen'],
                      ['editorial', 'Editorial'],
                      ['note', 'Nota libre'],
                    ] as const
                  ).map(([id, label]) => {
                    const active = routineFormat === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setRoutineFormat(id);
                          setFormatMenuOpen(false);
                        }}
                        className={`ui-nav-item flex w-full items-center justify-between px-2.5 py-1.5 text-xs font-medium ${
                          active ? 'is-active font-semibold' : ''
                        }`}
                      >
                        {label}
                        {active && <Check className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />}
                      </button>
                    );
                  })}
                </div>

                <div className="my-1.5 h-px" style={{ backgroundColor: 'var(--ui-divider)' }} />
                <p className="ui-overline px-2 pt-0.5 pb-1.5">Secciones</p>
                <div className="space-y-0.5">
                  {(
                    [
                      ['plan', 'Plan'],
                      ['progress', 'Progreso'],
                      ['links', 'Conexiones'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setSecondaryDrawer(id);
                        setFormatMenuOpen(false);
                      }}
                      className="ui-nav-item flex w-full items-center justify-between px-2.5 py-1.5 text-xs font-medium"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Single Primary CTA (Cronómetro) + Secondary Action (Hecho) */}
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            title={stopwatchTitle}
            onClick={() => openClockAt(preferences.exerciseLastPresetSec)}
            className="ui-btn-primary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs"
          >
            <Clock className="h-3.5 w-3.5" />
            Cronómetro
            {stopwatchShortcut && (
              <kbd className="hidden rounded-[3px] bg-black/15 px-1.5 py-0.5 font-mono text-[10px] leading-none sm:inline-block">
                {stopwatchShortcut}
              </kbd>
            )}
          </button>

          <button
            type="button"
            title={doneTitle}
            disabled={busy || localBusy}
            onClick={() => void handleMarkSessionDone()}
            className="ui-btn-secondary inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 text-xs"
          >
            <Check className="h-3.5 w-3.5" />
            Hecho
            {doneShortcut && (
              <kbd className="ui-kbd hidden text-[10px] sm:inline-flex">{doneShortcut}</kbd>
            )}
          </button>
        </div>
      </header>

      {/* Shared Left Icon Rail (Routine views + Sections) */}
      <ModuleToolRail
        ariaLabel="Herramientas de ejercicio"
        className={clockOpen ? 'invisible pointer-events-none' : undefined}
        groups={[
          {
            id: 'routine-view',
            items: [
              {
                id: 'view-image',
                icon: Image,
                title: 'Vista: Imagen',
                active: routineFormat === 'image',
                onClick: () => setRoutineFormat('image'),
              },
              {
                id: 'view-editorial',
                icon: FileText,
                title: 'Vista: Editorial',
                active: routineFormat === 'editorial',
                onClick: () => setRoutineFormat('editorial'),
              },
              {
                id: 'view-note',
                icon: StickyNote,
                title: 'Vista: Nota libre',
                active: routineFormat === 'note',
                onClick: () => setRoutineFormat('note'),
              },
            ],
          },
          {
            id: 'sections',
            items: [
              {
                id: 'plan',
                icon: CalendarRange,
                title: 'Plan semanal',
                active: secondaryDrawer === 'plan',
                onClick: () => setSecondaryDrawer((prev) => (prev === 'plan' ? null : 'plan')),
              },
              {
                id: 'progress',
                icon: TrendingUp,
                title: 'Progreso y marcas',
                active: secondaryDrawer === 'progress',
                onClick: () =>
                  setSecondaryDrawer((prev) => (prev === 'progress' ? null : 'progress')),
              },
              {
                id: 'links',
                icon: Link2,
                title: 'Conexiones en el mapa',
                active: secondaryDrawer === 'links',
                onClick: () => setSecondaryDrawer((prev) => (prev === 'links' ? null : 'links')),
              },
            ],
          },
        ]}
      />

      {/* Main Routine Stage (offset on sm+ to clear left ModuleToolRail) */}
      <main
        className={`relative z-0 min-h-0 flex-1 overflow-hidden px-4 pt-4 pb-4 sm:pr-6 sm:pl-[76px] ${
          clockOpen ? 'invisible pointer-events-none' : ''
        }`}
      >
        {routineFormat === 'image' && (
          <RoutineImageViewer
            dayLabel={dayLabel}
            images={dayImages}
            uploading={localBusy}
            onUploadFiles={handleUploadRoutineImages}
            onRemoveImage={handleRemoveRoutineImage}
          />
        )}

        {routineFormat === 'editorial' && (
          <RoutineEditorialView
            dayLabel={dayLabel}
            blocks={dayBlocks}
            defaultRestSec={preferences.exerciseLastPresetSec}
            onOpenClock={openClockAt}
            onOpenPlan={() => setSecondaryDrawer('plan')}
          />
        )}

        {routineFormat === 'note' && (
          <RoutineNoteView
            dayLabel={dayLabel}
            noteResource={dayNote}
            saving={localBusy}
            onSaveNote={handleSaveDayNote}
          />
        )}
      </main>

      {/* Full-Focus Stopwatch Takeover */}
      <StopwatchTakeover
        open={clockOpen}
        pack={pack}
        animationsActive={animationsActive}
        watchStyle={preferences.exerciseWatchStyle}
        initialSeconds={clockSeconds}
        autoStart={preferences.exerciseAutoStartClock}
        focusBackdrop={preferences.focusBackdrop}
        screenBackground={preferences.screenBackground.exercise}
        savedPresetsSec={preferences.exercisePresetsSec}
        onSelectPreset={onSelectLastPreset}
        onSaveCustomPreset={onAddExercisePreset}
        onReplacePreset={onReplaceExercisePreset}
        onRemovePreset={onRemoveExercisePreset}
        onReorderPresets={onReorderExercisePreset}
        onOpenSettings={() => onOpenSettings('exercise')}
        onClose={() => setClockOpen(false)}
      />

      {/* Secondary Views Drawer (Plan / Progreso / Conexiones) */}
      {secondaryDrawer && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          style={{ backgroundColor: 'rgba(8, 10, 15, 0.56)', backdropFilter: 'blur(4px)' }}
          onClick={() => setSecondaryDrawer(null)}
        >
          <div
            className="ui-shell flex h-full w-full max-w-[820px] flex-col rounded-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="ui-sidebar flex h-14 shrink-0 items-center justify-between px-5"
              style={{ borderBottom: '1px solid var(--ui-divider)' }}
            >
              <div className="flex items-center gap-3">
                <h2
                  className="text-[15px] font-semibold tracking-tight"
                  style={{ fontFamily: 'var(--font-body)' }}
                >
                  {secondaryDrawer === 'plan'
                    ? 'Plan semanal'
                    : secondaryDrawer === 'progress'
                      ? 'Progreso de Ejercicio'
                      : 'Conexiones en el Mapa'}
                </h2>
                {secondaryDrawer === 'progress' && (
                  <div className="ui-segmented" role="tablist" aria-label="Secciones de progreso">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={progressTab === 'timeline'}
                      onClick={() => setProgressTab('timeline')}
                      className={`ui-segmented-btn ${progressTab === 'timeline' ? 'is-active' : ''}`}
                    >
                      Peso y fotos
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={progressTab === 'benchmarks'}
                      onClick={() => setProgressTab('benchmarks')}
                      className={`ui-segmented-btn inline-flex items-center gap-1.5 ${
                        progressTab === 'benchmarks' ? 'is-active' : ''
                      }`}
                    >
                      Marcas
                      {benchmarks.length > 0 && (
                        <span className="ui-badge-accent">{benchmarks.length}</span>
                      )}
                    </button>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSecondaryDrawer(null)}
                aria-label="Cerrar panel"
                className="ui-btn-ghost p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5">
              {secondaryDrawer === 'plan' && (
                <WeeklyPlanSection
                  goal={goal}
                  period={period}
                  resolvedPlan={resolvedPlan}
                  resources={resources}
                  showBlockCheckboxes={preferences.showBlockCheckboxes}
                  busy={busy || localBusy}
                  onChangePeriod={setPeriod}
                  onSavePlan={handleSavePlan}
                  onUpdatePeriodPlan={handleUpdatePeriodPlan}
                  onToggleBlock={handleTogglePeriodBlock}
                  onSetDayRoutineImage={async (day, file) => {
                    const res = await rumboApi.uploadGoalImage(goal.id, file, {
                      title: `Rutina ${DAY_META[day]?.full ?? day}`,
                      blockId: `day:${day}`,
                    });
                    setResources((prev) => [...prev, res.resource]);
                  }}
                />
              )}

              {secondaryDrawer === 'progress' &&
                (progressTab === 'timeline' ? (
                  <ProgressSection
                    goalId={goal.id}
                    entries={progressEntries}
                    busy={busy || localBusy}
                    weekStreak={weekStreak}
                    onAdd={async (input) => {
                      const res = await rumboApi.addGoalProgress(goal.id, input);
                      setProgressEntries((prev) => [res.entry, ...prev]);
                    }}
                    onUpdate={async (entryId, input) => {
                      const res = await rumboApi.updateGoalProgress(goal.id, entryId, input);
                      setProgressEntries((prev) =>
                        prev.map((e) => (e.id === entryId ? res.entry : e)),
                      );
                    }}
                    onRemove={async (entryId) => {
                      await rumboApi.removeGoalProgress(goal.id, entryId);
                      setProgressEntries((prev) => prev.filter((e) => e.id !== entryId));
                    }}
                    onViewPhoto={(url, title) => setLightboxPhoto({ url, title })}
                  />
                ) : (
                  <BenchmarksSection
                    benchmarks={benchmarks}
                    busy={busy || localBusy}
                    onCreateBenchmark={async (input) => {
                      const res = await rumboApi.createGoalBenchmark(goal.id, input);
                      setBenchmarks((prev) => [...prev, res.benchmark]);
                      return res.benchmark;
                    }}
                    onAddEntry={async (benchmarkId, input) => {
                      const res = await rumboApi.addGoalBenchmarkEntry(goal.id, benchmarkId, input);
                      setBenchmarks((prev) =>
                        prev.map((item) => (item.id === benchmarkId ? res.benchmark : item)),
                      );
                    }}
                    onRemoveEntry={async (benchmarkId, entryId) => {
                      const res = await rumboApi.removeGoalBenchmarkEntry(
                        goal.id,
                        benchmarkId,
                        entryId,
                      );
                      setBenchmarks((prev) =>
                        prev.map((item) => (item.id === benchmarkId ? res.benchmark : item)),
                      );
                    }}
                    onDeleteBenchmark={async (benchmarkId) => {
                      await rumboApi.deleteGoalBenchmark(goal.id, benchmarkId);
                      setBenchmarks((prev) => prev.filter((item) => item.id !== benchmarkId));
                    }}
                  />
                ))}

              {secondaryDrawer === 'links' && (
                <GlobalDependenciesBar
                  goal={goal}
                  goals={snapshot.goals}
                  relations={snapshot.relations}
                  busy={busy || localBusy}
                  onNavigateGoal={(id) => {
                    setSecondaryDrawer(null);
                    onNavigateGoal(id);
                  }}
                  onCreateGoal={onCreateGoal}
                  onCreateRelation={onCreateRelation}
                  onDeleteRelation={onDeleteRelation}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* Simple Photo Lightbox for Progress Photos */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-6"
          style={{ backgroundColor: 'rgba(10, 10, 12, 0.85)' }}
          onClick={() => setLightboxPhoto(null)}
        >
          <img
            src={lightboxPhoto.url}
            alt={lightboxPhoto.title}
            className="max-h-[90vh] max-w-[92vw] rounded-2xl shadow-2xl"
          />
        </div>
      )}

      {/* Subtle Toast */}
      {toastMsg && (
        <div
          className="fixed top-16 left-1/2 z-50 -translate-x-1/2 rounded-full px-4 py-2 text-xs font-bold shadow-lg"
          style={{
            backgroundColor: 'var(--text-primary)',
            color: 'var(--bg-surface)',
          }}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
