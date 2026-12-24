import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  FolderOpen,
  Image as ImageIcon,
  Layers,
  Link2,
  Pause,
  Pencil,
  Play,
  Plus,
  Repeat,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CycleLog,
  DiagnosisCause,
  FiniteResource,
  Goal,
  GoalPlanConfig,
  GoalResource,
  GoalStatus,
  PlanBlock,
  PlanSlotDay,
  PlanTemplate,
  RecalibrationAction,
  ResolvedPeriodPlan,
  SubGoal,
  UpdateGoalDetailsPatch,
  UpdateGoalResourcePatch,
  UpdatePeriodPlanPatch,
  Weekday,
} from '@rumbo/core';
import {
  resolveApiUrl,
  rumboApi,
  type CreateGoalPayload,
  type CreateRelationPayload,
  type RecordCyclePayload,
  type SnapshotResponse,
} from '../../api/rumbo-client';
import { getCurrentWeekPeriod } from '../../hooks/use-rumbo-data';
import { useDismiss } from '../../hooks/use-dismiss';
import { useShortcutCommand, useShortcutModalBlocker, useShortcutScope } from '../../shortcuts/ShortcutContext';
import type { ThemePack } from '../../themes/types';
import { formatCadence, StatusBadge } from '../GoalBadges';
import { GlobalDependenciesBar } from './GlobalDependenciesBar';
import { ResourcesSection } from './ResourcesSection';
import { WeeklyPlanSection } from './WeeklyPlanSection';
import { getYouTubeVideo } from './media-embed';

type DrawerTab =
  | 'contexto'
  | 'recursos'
  | 'rutina'
  | 'conexiones'
  | 'diagnostico';

const MAX_CANVAS_STEPS = 8;
const SLOT_ANGLES: readonly number[] = [140, 40, 270, 335, 205, 90, 180, 0];

const WEEKDAY_COLUMNS: readonly { readonly id: Weekday; readonly label: string }[] = [
  { id: 'mon', label: 'Lun' },
  { id: 'tue', label: 'Mar' },
  { id: 'wed', label: 'Mié' },
  { id: 'thu', label: 'Jue' },
  { id: 'fri', label: 'Vie' },
  { id: 'sat', label: 'Sáb' },
  { id: 'sun', label: 'Dom' },
];

const JS_DAY_TO_WEEKDAY: readonly Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

const SLOT_DAY_ORDER: readonly PlanSlotDay[] = [
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
  'flexible',
];

function sortSlotDays(days: readonly PlanSlotDay[]): PlanSlotDay[] {
  return [...new Set(days)].sort(
    (a, b) => SLOT_DAY_ORDER.indexOf(a) - SLOT_DAY_ORDER.indexOf(b),
  );
}

function getTodayWeekday(date = new Date()): Weekday {
  return JS_DAY_TO_WEEKDAY[date.getDay()] ?? 'mon';
}

const CAUSES: readonly {
  readonly id: DiagnosisCause;
  readonly label: string;
  readonly defaultAction: RecalibrationAction;
}[] = [
  { id: 'trigger_missed', label: 'Olvido / disparador', defaultAction: 'keep' },
  { id: 'blocked_by_goal', label: 'Bloqueado por otra meta', defaultAction: 'link_blocker' },
  { id: 'resource_shortage', label: 'Falta de tiempo, energía o dinero', defaultAction: 'pause' },
  { id: 'miscalibrated', label: 'Meta mal calibrada', defaultAction: 'recalibrate' },
];

interface Point {
  readonly x: number;
  readonly y: number;
}

interface StageGeometry {
  readonly cx: number;
  readonly cy: number;
  readonly points: Readonly<Record<string, Point>>;
  readonly ghostPoint: Point | null;
}

function slotPoint(index: number, cx: number, cy: number, rx: number, ry: number): Point {
  const deg = SLOT_ANGLES[index] ?? 270;
  const rad = (deg * Math.PI) / 180;
  return { x: cx + rx * Math.cos(rad), y: cy - ry * Math.sin(rad) };
}

function curvePath(p0: Point, p1: Point, bow: number, flipUp: boolean): string {
  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;
  const len = Math.sqrt(dx * dx + dy * dy) || 1;
  let nx = (-dy / len) * bow;
  let ny = (dx / len) * bow;
  if (flipUp && ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const c1x = p0.x + dx * 0.35 + nx;
  const c1y = p0.y + dy * 0.35 + ny;
  const c2x = p1.x - dx * 0.35 + nx;
  const c2y = p1.y - dy * 0.35 + ny;
  return `M ${p0.x} ${p0.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${p1.x} ${p1.y}`;
}

interface StepLink {
  readonly fromId: string;
  readonly toId: string;
}

interface MediaItem {
  readonly id: string;
  readonly title: string;
  readonly kind: 'image' | 'youtube';
  readonly imageUrl: string;
  readonly embedUrl?: string;
}

/** True when `targetId` is reachable as a child of `startId` (or equal). */
function canReachStep(subs: readonly SubGoal[], startId: string, targetId: string): boolean {
  const childrenOf = new Map<string, string[]>();
  for (const sub of subs) {
    for (const pid of sub.parentIds) {
      const list = childrenOf.get(pid) ?? [];
      list.push(sub.id);
      childrenOf.set(pid, list);
    }
  }
  const seen = new Set<string>();
  const stack: string[] = [startId];
  while (stack.length > 0) {
    const current = stack.pop() as string;
    if (current === targetId) return true;
    if (seen.has(current)) continue;
    seen.add(current);
    for (const child of childrenOf.get(current) ?? []) stack.push(child);
  }
  return false;
}

function sortDayBlocks(blocks: readonly PlanBlock[]): PlanBlock[] {
  return [...blocks].sort((a, b) => {
    if (a.time && b.time) return a.time.localeCompare(b.time);
    if (a.time) return -1;
    if (b.time) return 1;
    return a.title.localeCompare(b.title);
  });
}

interface GoalWorkspaceViewProps {
  readonly goal: Goal;
  readonly snapshot: SnapshotResponse;
  readonly cycles: readonly CycleLog[];
  readonly pack: ThemePack;
  readonly showBlockCheckboxes: boolean;
  readonly focusBackdrop: number;
  readonly busy: boolean;
  readonly backLabel?: string;
  readonly onBack: () => void;
  readonly onChangeFocusBackdrop: (value: number) => void;
  readonly onNavigateGoal: (goalId: string) => void;
  readonly onCreateGoal: (payload: CreateGoalPayload) => Promise<{ readonly goal: Goal }>;
  readonly onCreateRelation: (payload: CreateRelationPayload) => Promise<unknown>;
  readonly onDeleteRelation: (relationId: string) => Promise<unknown>;
  readonly onUpdateDetails: (goalId: string, patch: UpdateGoalDetailsPatch) => Promise<unknown>;
  readonly onUpdateStatus: (goalId: string, status: GoalStatus) => Promise<unknown>;
  readonly onAddSubGoal: (goalId: string, title: string) => Promise<unknown>;
  readonly onConnectSubGoals: (goalId: string, fromId: string, toId: string) => Promise<unknown>;
  readonly onDisconnectSubGoals: (goalId: string, fromId: string, toId: string) => Promise<unknown>;
  readonly onRenameSubGoal: (goalId: string, subGoalId: string, title: string) => Promise<unknown>;
  readonly onToggleSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRemoveSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRecordCycle: (payload: RecordCyclePayload) => Promise<unknown>;
  readonly onSaveGoalPlan: (goalId: string, config: GoalPlanConfig) => Promise<unknown>;
}

export function GoalWorkspaceView({
  goal,
  snapshot,
  cycles,
  pack,
  showBlockCheckboxes,
  focusBackdrop,
  busy,
  backLabel = 'Inicio',
  onBack,
  onChangeFocusBackdrop,
  onNavigateGoal,
  onCreateGoal,
  onCreateRelation,
  onDeleteRelation,
  onUpdateDetails,
  onUpdateStatus,
  onAddSubGoal,
  onConnectSubGoals,
  onDisconnectSubGoals,
  onRenameSubGoal,
  onToggleSubGoal,
  onRemoveSubGoal,
  onRecordCycle,
  onSaveGoalPlan,
}: GoalWorkspaceViewProps) {
  const [period, setPeriod] = useState<string>(() => getCurrentWeekPeriod());
  const [resolvedPlan, setResolvedPlan] = useState<ResolvedPeriodPlan | null>(null);
  const [resources, setResources] = useState<readonly GoalResource[]>([]);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  const [moreOpen, setMoreOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('contexto');
  const [pendingSection, setPendingSection] = useState<'why' | 'planb' | null>(null);

  const [addingStep, setAddingStep] = useState(false);
  const [newStepTitle, setNewStepTitle] = useState('');
  const [togglingBlockId, setTogglingBlockId] = useState<string | null>(null);
  const [stageSize, setStageSize] = useState({ width: 0, height: 0 });
  const [linkingFromId, setLinkingFromId] = useState<string | null>(null);
  const [selectedLink, setSelectedLink] = useState<StepLink | null>(null);
  const [mediaViewer, setMediaViewer] = useState<MediaItem | null>(null);
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [stepTitleDraft, setStepTitleDraft] = useState('');
  const [stripDetailDay, setStripDetailDay] = useState<Weekday | null>(null);
  const [daysEditing, setDaysEditing] = useState(false);

  // Context & Plan B drafts
  const [whyDraft, setWhyDraft] = useState(goal.commitmentWhy ?? '');
  const [notesDraft, setNotesDraft] = useState(goal.clarity ?? '');
  const [newPlanB, setNewPlanB] = useState('');

  // Diagnosis inline state
  const [cause, setCause] = useState<DiagnosisCause>('blocked_by_goal');
  const [blockingGoalId, setBlockingGoalId] = useState('');
  const [missingResource, setMissingResource] = useState<FiniteResource>('time');
  const [diagNote, setDiagNote] = useState('');
  const [diagSaved, setDiagSaved] = useState(false);

  const stageRef = useRef<HTMLElement | null>(null);
  const stepInputRef = useRef<HTMLInputElement | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);
  const skipRenameBlurRef = useRef(false);
  const skipStageClickRef = useRef(false);
  const moreWrapRef = useRef<HTMLDivElement | null>(null);
  const whySectionRef = useRef<HTMLElement | null>(null);
  const planBSectionRef = useRef<HTMLElement | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    try {
      setWorkspaceError(null);
      const [planRes, resList] = await Promise.all([
        rumboApi.getGoalPeriodPlan(goal.id, period),
        rumboApi.listGoalResources(goal.id),
      ]);
      setResolvedPlan(planRes.plan);
      setResources(resList.resources);
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'No se pudo cargar el espacio de la meta.',
      );
    }
  }, [goal.id, period]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Reset transient UI when switching goals (drawer can stay open on connections)
  useEffect(() => {
    setResolvedPlan(null);
    setResources([]);
    setAddingStep(false);
    setNewStepTitle('');
    setMoreOpen(false);
    setNewPlanB('');
    setDiagNote('');
    setDiagSaved(false);
    setCause('blocked_by_goal');
    setBlockingGoalId('');
    setMissingResource('time');
    setPendingSection(null);
    setLinkingFromId(null);
    setSelectedLink(null);
    setMediaViewer(null);
    setEditingStepId(null);
    setStepTitleDraft('');
    setStripDetailDay(null);
    setDaysEditing(false);
  }, [goal.id]);

  useEffect(() => {
    setWhyDraft(goal.commitmentWhy ?? '');
    setNotesDraft(goal.clarity ?? '');
  }, [goal.id, goal.commitmentWhy, goal.clarity]);

  // Measure the stage so cards sit around the center like the prototype
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      setStageSize((prev) =>
        prev.width === rect.width && prev.height === rect.height
          ? prev
          : { width: rect.width, height: rect.height },
      );
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener('resize', update);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    if (!addingStep) return;
    const frame = requestAnimationFrame(() => stepInputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [addingStep]);

  useEffect(() => {
    if (!editingStepId) return;
    const frame = requestAnimationFrame(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    });
    return () => cancelAnimationFrame(frame);
  }, [editingStepId]);

  // Close "Más" popover on outside click or Escape
  useDismiss(moreOpen, () => setMoreOpen(false), [moreWrapRef]);

  // Escape cancels link mode / closes the media viewer
  useShortcutScope('workspace', !mediaViewer);
  useShortcutModalBlocker(Boolean(mediaViewer));

  useShortcutCommand('workspace.tab.context', () => openDrawer('contexto'));
  useShortcutCommand('workspace.tab.resources', () => openDrawer('recursos'));
  useShortcutCommand('workspace.tab.routine', () => openDrawer('rutina'));
  useShortcutCommand('workspace.tab.links', () => openDrawer('conexiones'));
  useShortcutCommand('workspace.tab.diagnosis', () => openDrawer('diagnostico'));

  useEffect(() => {
    if (!linkingFromId && !selectedLink && !mediaViewer) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (mediaViewer) {
        setMediaViewer(null);
        return;
      }
      setLinkingFromId(null);
      setSelectedLink(null);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [linkingFromId, selectedLink, mediaViewer]);

  // Scroll to the requested block inside Contexto when opened from the menu
  useEffect(() => {
    if (!drawerOpen || drawerTab !== 'contexto' || !pendingSection) return;
    const target =
      pendingSection === 'why' ? whySectionRef.current : planBSectionRef.current;
    if (target) target.scrollIntoView({ block: 'start', behavior: 'smooth' });
    setPendingSection(null);
  }, [drawerOpen, drawerTab, pendingSection]);

  const Icon = pack.icons.resolveGoalIcon(goal);
  const totalSteps = goal.subGoals.length;
  const doneSteps = goal.subGoals.filter((s) => s.done).length;
  const visibleSteps = useMemo(
    () => goal.subGoals.slice(0, MAX_CANVAS_STEPS),
    [goal.subGoals],
  );
  const hiddenSteps = goal.subGoals.slice(MAX_CANVAS_STEPS);
  const linkingSource = linkingFromId
    ? visibleSteps.find((s) => s.id === linkingFromId) ?? null
    : null;
  const stepById = useMemo(
    () => new Map(goal.subGoals.map((s) => [s.id, s])),
    [goal.subGoals],
  );
  const stepLinks = useMemo<StepLink[]>(() => {
    const out: StepLink[] = [];
    for (const sub of goal.subGoals) {
      for (const pid of sub.parentIds) {
        if (stepById.has(pid)) out.push({ fromId: pid, toId: sub.id });
      }
    }
    return out;
  }, [goal.subGoals, stepById]);
  const mediaItems = useMemo<MediaItem[]>(() => {
    const out: MediaItem[] = [];
    for (const res of resources) {
      if (res.kind === 'image' && res.url) {
        out.push({
          id: res.id,
          title: res.title,
          kind: 'image',
          imageUrl: resolveApiUrl(res.url),
        });
      } else if (res.kind === 'link' && res.url) {
        const video = getYouTubeVideo(res.url);
        if (video) {
          out.push({
            id: res.id,
            title: res.title,
            kind: 'youtube',
            imageUrl: video.thumbnailUrl,
            embedUrl: video.embedUrl,
          });
        }
      }
    }
    return out;
  }, [resources]);
  const selectedLinkLabel = selectedLink
    ? {
        from: stepById.get(selectedLink.fromId)?.title ?? '',
        to: stepById.get(selectedLink.toId)?.title ?? '',
      }
    : null;

  const geometry = useMemo<StageGeometry | null>(() => {
    if (stageSize.width === 0 || stageSize.height === 0) return null;
    const cx = stageSize.width / 2;
    const cy = stageSize.height * 0.47;
    const rx = Math.min(stageSize.width * 0.36, 370);
    const ry = Math.min(stageSize.height * 0.31, 210);
    const points: Record<string, Point> = {};
    visibleSteps.forEach((sub, index) => {
      points[sub.id] = slotPoint(index, cx, cy, rx, ry);
    });

    let ghostPoint: Point | null = null;
    if (visibleSteps.length < MAX_CANVAS_STEPS) {
      const gi = visibleSteps.length;
      const gp = gi === 0 ? { x: cx, y: cy + ry } : slotPoint(gi, cx, cy, rx, ry);
      ghostPoint = {
        x: Math.min(Math.max(gp.x, 124), Math.max(124, stageSize.width - 124)),
        y: gp.y,
      };
    }

    return { cx, cy, points, ghostPoint };
  }, [stageSize, visibleSteps]);

  const links = useMemo(() => {
    if (!geometry) return [];
    const visibleById = new Map(visibleSteps.map((sub) => [sub.id, sub]));
    const result: {
      readonly key: string;
      readonly d: string;
      readonly kind: 'root' | 'child';
      readonly fromId?: string;
      readonly toId?: string;
    }[] = [];

    for (const sub of visibleSteps) {
      const to = geometry.points[sub.id];
      if (!to) continue;
      const parents = sub.parentIds
        .map((id) => visibleById.get(id))
        .filter((parent): parent is SubGoal => Boolean(parent));

      if (parents.length > 0) {
        for (const parent of parents) {
          const from = geometry.points[parent.id];
          if (!from) continue;
          result.push({
            key: `child-${parent.id}-${sub.id}`,
            d: curvePath(from, to, 28, true),
            kind: 'child',
            fromId: parent.id,
            toId: sub.id,
          });
        }
      } else {
        result.push({
          key: `root-${sub.id}`,
          d: curvePath({ x: geometry.cx, y: geometry.cy }, to, 10, false),
          kind: 'root',
        });
      }
    }
    return result;
  }, [geometry, visibleSteps]);

  const blocksByDay = useMemo(() => {
    const map = new Map<string, PlanBlock[]>();
    for (const block of resolvedPlan?.blocks ?? []) {
      const list = map.get(block.day) ?? [];
      list.push(block);
      map.set(block.day, list);
    }
    for (const [day, list] of map.entries()) {
      map.set(day, sortDayBlocks(list));
    }
    return map;
  }, [resolvedPlan]);

  const completedBlockIds = useMemo(
    () => new Set(resolvedPlan?.completedBlockIds ?? []),
    [resolvedPlan],
  );
  const flexibleBlocks = blocksByDay.get('flexible') ?? [];
  const totalBlocks = resolvedPlan?.blocks.length ?? 0;
  const activeDayIds = useMemo(
    () => new Set<PlanSlotDay>(resolvedPlan?.activeDays ?? []),
    [resolvedPlan],
  );
  const stripDays = useMemo(
    () => WEEKDAY_COLUMNS.filter((day) => activeDayIds.has(day.id)),
    [activeDayIds],
  );

  const backupPlans = (goal.ifThenPlan ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const goalCycles = cycles.filter((c) => c.goalId === goal.id).slice(-5).reverse();
  const candidateBlockers = snapshot.goals.filter((g) => g.id !== goal.id);
  const relatedCount = snapshot.relations.filter(
    (r) => r.fromId === goal.id || r.toId === goal.id,
  ).length;

  const todayWeekday = getTodayWeekday();
  const currentWeek = getCurrentWeekPeriod();
  const stripSubtitle = !resolvedPlan
    ? 'Cargando…'
    : `${period === currentWeek ? 'Cada semana' : `Semana ${period}`} · ${totalBlocks} ${
        totalBlocks === 1 ? 'bloque' : 'bloques'
      }`;
  const stripDetailBlocks = stripDetailDay ? (blocksByDay.get(stripDetailDay) ?? []) : [];
  const stripDetailBlock = stripDetailBlocks[0] ?? null;
  const stripDetailImage = stripDetailBlock
    ? (resources.find(
        (res) =>
          res.kind === 'image' && Boolean(res.url) && res.blockId === stripDetailBlock.id,
      ) ?? null)
    : null;

  const frameColor =
    goal.status === 'completed'
      ? 'var(--status-done)'
      : goal.status === 'at_risk'
        ? 'var(--status-risk)'
        : goal.status === 'blocked' || goal.status === 'paused'
          ? 'var(--border-strong)'
          : 'var(--primary)';

  const progressPct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;
  const stepLabel =
    totalSteps === 0
      ? 'Sin pasos aún'
      : `${doneSteps} de ${totalSteps} ${totalSteps === 1 ? 'paso' : 'pasos'}`;

  // ---------- Step handlers ----------
  const startAdding = () => {
    if (goal.subGoals.length >= MAX_CANVAS_STEPS || addingStep) return;
    setMoreOpen(false);
    setLinkingFromId(null);
    setSelectedLink(null);
    setEditingStepId(null);
    setStepTitleDraft('');
    setAddingStep(true);
  };

  const cancelAdding = () => {
    setAddingStep(false);
    setNewStepTitle('');
  };

  const handleAddStep = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newStepTitle.trim();
    if (!trimmed || busy) return;
    try {
      await onAddSubGoal(goal.id, trimmed);
      setNewStepTitle('');
      setAddingStep(false);
    } catch {
      // Error toast is surfaced by App
    }
  };

  const cancelLinkMode = () => {
    setLinkingFromId(null);
    setSelectedLink(null);
  };

  const handleStartLink = (subGoalId: string) => {
    if (busy) return;
    setAddingStep(false);
    setNewStepTitle('');
    setMoreOpen(false);
    setSelectedLink(null);
    setLinkingFromId((prev) => (prev === subGoalId ? null : subGoalId));
  };

  const handlePickLinkTarget = async (target: SubGoal) => {
    if (!linkingFromId || busy) return;
    if (target.id === linkingFromId) {
      setLinkingFromId(null);
      return;
    }
    if (target.parentIds.includes(linkingFromId)) {
      setLinkingFromId(null);
      return;
    }
    if (canReachStep(goal.subGoals, target.id, linkingFromId)) {
      setWorkspaceError('Ese enlace haría un ciclo entre pasos.');
      return;
    }
    try {
      setWorkspaceError(null);
      const sourceId = linkingFromId;
      await onConnectSubGoals(goal.id, sourceId, target.id);
      setLinkingFromId(null);
    } catch {
      // Error toast is surfaced by App
    }
  };

  const handleDisconnectLink = async (link: StepLink) => {
    if (busy) return;
    try {
      setWorkspaceError(null);
      await onDisconnectSubGoals(goal.id, link.fromId, link.toId);
      setSelectedLink(null);
      setLinkingFromId(null);
    } catch {
      // Error toast is surfaced by App
    }
  };

  const handleToggleStep = async (subGoalId: string) => {
    if (busy) return;
    setSelectedLink(null);
    try {
      await onToggleSubGoal(goal.id, subGoalId);
    } catch {
      // Error toast is surfaced by App
    }
  };

  const handleRemoveStep = async (sub: SubGoal) => {
    if (busy) return;
    if (!window.confirm(`¿Eliminar el paso «${sub.title}»?`)) return;
    try {
      await onRemoveSubGoal(goal.id, sub.id);
    } catch {
      // Error toast is surfaced by App
    }
  };

  const startRenamingStep = (sub: SubGoal) => {
    if (busy) return;
    setAddingStep(false);
    setNewStepTitle('');
    setLinkingFromId(null);
    setSelectedLink(null);
    setMoreOpen(false);
    skipRenameBlurRef.current = false;
    setStepTitleDraft(sub.title);
    setEditingStepId(sub.id);
  };

  const cancelRenamingStep = () => {
    skipRenameBlurRef.current = true;
    setEditingStepId(null);
    setStepTitleDraft('');
  };

  const commitRenamingStep = async (sub: SubGoal) => {
    if (editingStepId !== sub.id) return;
    skipStageClickRef.current = true;
    window.setTimeout(() => {
      skipStageClickRef.current = false;
    }, 300);
    if (skipRenameBlurRef.current) {
      skipRenameBlurRef.current = false;
      return;
    }
    const trimmed = stepTitleDraft.trim();
    if (!trimmed || trimmed === sub.title) {
      setEditingStepId(null);
      setStepTitleDraft('');
      return;
    }
    if (busy) return;
    try {
      await onRenameSubGoal(goal.id, sub.id, trimmed);
      setEditingStepId(null);
      setStepTitleDraft('');
    } catch {
      // Error toast is surfaced by App
    }
  };

  const handleStageClick = (event: React.MouseEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    if (linkingFromId || selectedLink) {
      cancelLinkMode();
      setMoreOpen(false);
      return;
    }
    if (moreOpen) {
      setMoreOpen(false);
      return;
    }
    if (drawerOpen) return;
    if (skipStageClickRef.current) {
      skipStageClickRef.current = false;
      return;
    }
    if (editingStepId) return;
    if (addingStep) {
      stepInputRef.current?.focus();
      return;
    }
    startAdding();
  };

  // ---------- Routine handlers ----------
  const handleSavePlan = async (config: GoalPlanConfig) => {
    await onSaveGoalPlan(goal.id, config);
    const refreshed = await rumboApi.getGoalPeriodPlan(goal.id, period);
    setResolvedPlan(refreshed.plan);
  };

  const handleUpdatePeriodPlan = async (patch: UpdatePeriodPlanPatch) => {
    try {
      setWorkspaceError(null);
      const res = await rumboApi.updateGoalPeriodPlan(goal.id, period, patch);
      setResolvedPlan(res.plan);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al actualizar semana.');
    }
  };

  const upsertPlanBlocks = async (
    nextDays: readonly PlanSlotDay[],
    nextBlocks: readonly PlanBlock[],
  ) => {
    if (!resolvedPlan) return;
    if (resolvedPlan.isCustomizedForPeriod || resolvedPlan.isTemplateOverridden) {
      await handleUpdatePeriodPlan({
        customActiveDays: sortSlotDays(nextDays),
        customBlocks: [...nextBlocks],
      });
      return;
    }
    const basePlan: GoalPlanConfig = goal.plan ?? {
      rotationMode: 'sequential',
      templates: [],
    };
    const targetId = resolvedPlan.resolvedTemplateId ?? basePlan.templates[0]?.id;
    const existing = basePlan.templates.find((t) => t.id === targetId);
    const target: PlanTemplate = existing ?? {
      id: `tpl-${crypto.randomUUID().slice(0, 8)}`,
      name: 'Plantilla 1',
      activeDays: [],
      blocks: [],
    };
    const updated: PlanTemplate = {
      ...target,
      activeDays: sortSlotDays(nextDays),
      blocks: [...nextBlocks],
    };
    const templates = existing
      ? basePlan.templates.map((t) => (t.id === updated.id ? updated : t))
      : [...basePlan.templates, updated];
    await handleSavePlan({ ...basePlan, templates });
  };

  const handleToggleStripDay = async (day: Weekday) => {
    if (!resolvedPlan || busy) return;
    const isActive = activeDayIds.has(day);
    const dayBlocks = resolvedPlan.blocks.filter((b) => b.day === day);
    if (isActive && dayBlocks.length > 0) {
      const label = WEEKDAY_COLUMNS.find((d) => d.id === day)?.label ?? day;
      const ok = window.confirm(
        `El día ${label} tiene ${dayBlocks.length} ${dayBlocks.length === 1 ? 'bloque' : 'bloques'}. ¿Quitarlo y borrar sus bloques?`,
      );
      if (!ok) return;
    }
    const nextDays = isActive
      ? resolvedPlan.activeDays.filter((d) => d !== day)
      : [...resolvedPlan.activeDays, day];
    const nextBlocks = isActive
      ? resolvedPlan.blocks.filter((b) => b.day !== day)
      : resolvedPlan.blocks;
    try {
      setWorkspaceError(null);
      await upsertPlanBlocks(nextDays, nextBlocks);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'No se pudo guardar los días.');
    }
  };

  const handleSetDayRoutineImage = async (day: PlanSlotDay, file: File) => {
    if (!resolvedPlan || busy) return;
    const dayLabel = WEEKDAY_COLUMNS.find((d) => d.id === day)?.label ?? day;
    try {
      setWorkspaceError(null);
      const dayBlocks = blocksByDay.get(day) ?? [];
      let blockId = dayBlocks[0]?.id;
      if (!blockId) {
        blockId = `blk-${crypto.randomUUID().slice(0, 8)}`;
        const nextDays = activeDayIds.has(day)
          ? resolvedPlan.activeDays
          : [...resolvedPlan.activeDays, day];
        const block: PlanBlock = { id: blockId, day, title: 'Rutina', items: [] };
        await upsertPlanBlocks(nextDays, [...resolvedPlan.blocks, block]);
      }
      const previous = resources.filter(
        (res) => res.blockId === blockId && res.kind === 'image',
      );
      for (const res of previous) {
        await rumboApi.removeGoalResource(goal.id, res.id);
        setResources((prev) => prev.filter((item) => item.id !== res.id));
      }
      await handleUploadImage(file, { title: `Rutina ${dayLabel}`, blockId });
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'No se pudo subir la imagen de la rutina.',
      );
    }
  };

  const handleToggleBlock = async (blockId: string) => {
    if (busy || togglingBlockId) return;
    setTogglingBlockId(blockId);
    try {
      setWorkspaceError(null);
      const res = await rumboApi.toggleGoalPeriodBlock(goal.id, period, blockId);
      setResolvedPlan(res.plan);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al marcar bloque.');
    } finally {
      setTogglingBlockId(null);
    }
  };

  // ---------- Resource handlers ----------
  const handleAddResource = async (body: {
    readonly kind: 'note' | 'link';
    readonly title: string;
    readonly content?: string;
    readonly url?: string;
    readonly blockId?: string;
  }) => {
    try {
      setWorkspaceError(null);
      const res = await rumboApi.addGoalResource(goal.id, body);
      setResources((prev) => [...prev, res.resource]);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al guardar recurso.');
    }
  };

  const handleUploadImage = async (
    file: File,
    options?: { readonly title?: string; readonly blockId?: string },
  ) => {
    try {
      setWorkspaceError(null);
      const res = await rumboApi.uploadGoalImage(goal.id, file, options);
      setResources((prev) => [...prev, res.resource]);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al subir imagen.');
    }
  };

  const handleUpdateResource = async (
    resourceId: string,
    patch: UpdateGoalResourcePatch,
  ) => {
    try {
      setWorkspaceError(null);
      const res = await rumboApi.updateGoalResource(goal.id, resourceId, patch);
      setResources((prev) =>
        prev.map((item) => (item.id === resourceId ? res.resource : item)),
      );
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al actualizar recurso.');
    }
  };

  const handleRemoveResource = async (resourceId: string) => {
    try {
      setWorkspaceError(null);
      await rumboApi.removeGoalResource(goal.id, resourceId);
      setResources((prev) => prev.filter((item) => item.id !== resourceId));
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al eliminar recurso.');
    }
  };

  // ---------- Context handlers ----------
  const handleToggleTag = async (tagId: string) => {
    const nextTags = goal.tagIds.includes(tagId)
      ? goal.tagIds.filter((id) => id !== tagId)
      : [...goal.tagIds, tagId];
    try {
      await onUpdateDetails(goal.id, { tagIds: nextTags });
    } catch {
      // Error toast is surfaced by App
    }
  };

  const handleAddPlanB = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = newPlanB.trim();
    if (!trimmed || busy) return;
    try {
      await onUpdateDetails(goal.id, {
        ifThenPlan: [...backupPlans, trimmed].join('\n'),
      });
      setNewPlanB('');
    } catch {
      // Error toast is surfaced by App
    }
  };

  const handleRemovePlanB = async (index: number) => {
    const next = backupPlans.filter((_, i) => i !== index);
    try {
      await onUpdateDetails(goal.id, {
        ifThenPlan: next.length > 0 ? next.join('\n') : null,
      });
    } catch {
      // Error toast is surfaced by App
    }
  };

  const changeGoalStatus = async (status: GoalStatus) => {
    try {
      await onUpdateStatus(goal.id, status);
    } catch {
      // Error toast is surfaced by App
    }
  };

  const handleReportStumble = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await onRecordCycle({
        goalId: goal.id,
        period,
        outcome: 'missed',
        diagnosis: {
          cause,
          blockingGoalId:
            cause === 'blocked_by_goal' && blockingGoalId ? blockingGoalId : undefined,
          missingResource: cause === 'resource_shortage' ? missingResource : undefined,
          actionTaken: CAUSES.find((c) => c.id === cause)?.defaultAction ?? 'keep',
          note: diagNote.trim() || undefined,
        },
      });
      setDiagNote('');
      setDiagSaved(true);
    } catch {
      // Error toast is surfaced by App
    }
  };

  // ---------- Drawer & menu ----------
  const openDrawer = (tab: DrawerTab, section?: 'why' | 'planb') => {
    setDrawerTab(tab);
    setDrawerOpen(true);
    setMoreOpen(false);
    setLinkingFromId(null);
    setSelectedLink(null);
    setPendingSection(section ?? null);
  };

  const moreItems: readonly {
    readonly id: string;
    readonly label: string;
    readonly value: string;
    readonly tab: DrawerTab;
    readonly section?: 'why' | 'planb';
  }[] = [
    {
      id: 'why',
      label: '¿Por qué?',
      value: goal.commitmentWhy?.trim() || 'Aún sin escribir',
      tab: 'contexto',
      section: 'why',
    },
    {
      id: 'planb',
      label: 'Plan B',
      value: backupPlans[0] ?? 'Aún sin Plan B',
      tab: 'contexto',
      section: 'planb',
    },
    {
      id: 'recursos',
      label: 'Recursos',
      value:
        resources.length > 0
          ? `${resources.length} ${resources.length === 1 ? 'recurso guardado' : 'recursos guardados'}`
          : 'Notas, enlaces e imágenes',
      tab: 'recursos',
    },
    {
      id: 'rutina',
      label: 'Rutina',
      value: 'Bloques y plantillas de la semana',
      tab: 'rutina',
    },
    {
      id: 'conexiones',
      label: 'Conexiones',
      value:
        relatedCount > 0
          ? `${relatedCount} ${relatedCount === 1 ? 'conexión' : 'conexiones'} en la red`
          : 'Enlazar con otras metas',
      tab: 'conexiones',
    },
    {
      id: 'diagnostico',
      label: 'Diagnóstico',
      value:
        goal.kind === 'recurring'
          ? 'Revisar qué frenó la semana'
          : 'Historial de la meta',
      tab: 'diagnostico',
    },
  ];

  const drawerTabs: readonly {
    readonly id: DrawerTab;
    readonly label: string;
    readonly icon: React.ReactNode;
  }[] = [
    { id: 'contexto', label: 'Contexto', icon: <Sparkles className="h-3.5 w-3.5" /> },
    {
      id: 'recursos',
      label: `Recursos (${resources.length})`,
      icon: <FolderOpen className="h-3.5 w-3.5" />,
    },
    { id: 'rutina', label: 'Rutina', icon: <CalendarDays className="h-3.5 w-3.5" /> },
    {
      id: 'conexiones',
      label: `Conexiones (${relatedCount})`,
      icon: <Link2 className="h-3.5 w-3.5" />,
    },
    {
      id: 'diagnostico',
      label: 'Diagnóstico',
      icon: <AlertTriangle className="h-3.5 w-3.5" />,
    },
  ];

  const renderBlockPill = (block: PlanBlock) => {
    const isDone = completedBlockIds.has(block.id);
    const tooltip = `${block.time ? `${block.time} · ` : ''}${block.title}${
      block.items.length > 0 ? ` — ${block.items.join(' · ')}` : ''
    }`;
    const pillClass = `focus-block-pill max-w-full overflow-hidden text-ellipsis whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] leading-tight font-bold transition-colors disabled:opacity-70 ${
      isDone ? 'is-done' : ''
    }`;
    const hasItems = block.items.length > 0;
    const isDetailOpen = false;
    const pillStyle: React.CSSProperties = {
      borderColor: isDetailOpen
        ? 'var(--primary)'
        : isDone
          ? 'var(--border-strong)'
          : 'color-mix(in srgb, var(--primary) 22%, transparent)',
      borderStyle: isDone ? 'dashed' : 'solid',
      backgroundColor: isDone ? 'transparent' : 'var(--primary-soft)',
      color: isDone ? 'var(--text-muted)' : 'var(--primary)',
      textDecoration: isDone ? 'line-through' : 'none',
      cursor: hasItems || showBlockCheckboxes ? 'pointer' : 'default',
    };

    if (hasItems) {
      return (
        <button
          key={block.id}
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            if (showBlockCheckboxes) void handleToggleBlock(block.id);
          }}
          className={`${pillClass} inline-flex items-center gap-1`}
          style={pillStyle}
          title={`${tooltip} — clic para ver los ejercicios`}
          aria-expanded={isDetailOpen}
          aria-label={`Ver ejercicios de ${block.title}`}
        >
          {block.title}
          <span
            className="rounded-full px-1 text-[9px] font-extrabold"
            style={{
              backgroundColor: isDetailOpen
                ? 'var(--primary)'
                : 'color-mix(in srgb, var(--primary) 14%, transparent)',
              color: isDetailOpen ? 'var(--primary-fg)' : 'var(--primary)',
            }}
          >
            {block.items.length}
          </span>
        </button>
      );
    }

    if (!showBlockCheckboxes) {
      return (
        <span key={block.id} className={pillClass} style={pillStyle} title={tooltip}>
          {block.title}
        </span>
      );
    }

    return (
      <button
        key={block.id}
        type="button"
        disabled={busy || togglingBlockId === block.id}
        onClick={() => void handleToggleBlock(block.id)}
        className={pillClass}
        style={pillStyle}
        title={isDone ? `Desmarcar: ${tooltip}` : `Marcar hecho: ${tooltip}`}
        aria-label={isDone ? `Desmarcar ${block.title}` : `Marcar ${block.title}`}
      >
        {block.title}
      </button>
    );
  };

  const backdrop = Math.min(100, Math.max(0, Math.round(focusBackdrop)));
  const backdropGradient = `radial-gradient(ellipse 84% 78% at 50% 46%, color-mix(in srgb, var(--bg-canvas) ${backdrop}%, transparent) 0%, color-mix(in srgb, var(--bg-canvas) ${Math.round(backdrop * 0.72)}%, transparent) 58%, color-mix(in srgb, var(--bg-canvas) ${Math.round(backdrop * 0.45)}%, transparent) 100%)`;

  return (
    <div className="relative z-10 h-full w-full overflow-hidden">
      {/* Legibility veil over the theme background; intensity set by the Fondo slider */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: backdropGradient }}
        aria-hidden="true"
      />

      {/* Top toolbar: back + Más (below the app HUD) */}
      <div className="pointer-events-none fixed inset-x-4 top-[76px] z-30 flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="hud-pill focus-back pointer-events-auto inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition-colors"
          style={{ color: 'var(--text-secondary)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {backLabel}
        </button>

        <label
          className="hud-pill pointer-events-auto absolute top-0 left-1/2 hidden -translate-x-1/2 items-center gap-2 rounded-full px-3 py-2 text-[11px] font-extrabold md:flex"
          style={{ color: 'var(--text-secondary)' }}
          title="Cuánto tapa el fondo la capa enfocada"
        >
          <Layers className="h-3 w-3" style={{ color: 'var(--primary)' }} />
          Fondo
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={backdrop}
            onChange={(event) => onChangeFocusBackdrop(Number(event.target.value))}
            aria-label="Opacidad del fondo"
            className="focus-range"
          />
        </label>

        <div className="pointer-events-auto flex items-center gap-2">
        <div className="relative" ref={moreWrapRef}>
          <button
            type="button"
            onClick={() => setMoreOpen((prev) => !prev)}
            aria-expanded={moreOpen}
            aria-controls="focus-more-menu"
            className="hud-pill focus-more-btn inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition-colors"
            style={{
              color: moreOpen ? 'var(--primary)' : 'var(--text-primary)',
              borderColor: moreOpen ? 'var(--primary)' : undefined,
            }}
          >
            Más
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${moreOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {moreOpen && (
            <div
              id="focus-more-menu"
              className="rumbo-panel absolute top-[calc(100%+8px)] right-0 z-40 w-[300px] max-w-[calc(100vw-32px)] p-2"
            >
              <div className="flex flex-col gap-0.5">
                {moreItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openDrawer(item.tab, item.section)}
                    className="focus-more-item flex w-full flex-col gap-0.5 rounded-xl px-3 py-2 text-left transition-colors"
                  >
                    <span className="text-xs font-bold" style={{ color: 'var(--text-primary)' }}>
                      {item.label}
                    </span>
                    <span
                      className="truncate text-[11px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {item.value}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        </div>
      </div>

      {/* Step-link helper bar: linking mode or selected dotted link */}
      {(linkingSource || selectedLinkLabel) && (
        <div
          className="hud-pill fixed top-[118px] left-1/2 z-30 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2 rounded-full px-3.5 py-1.5 text-[11px] font-bold"
          style={{ color: 'var(--text-secondary)' }}
          role="status"
          aria-live="polite"
        >
          {linkingSource ? (
            <>
              <Link2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
              <span className="truncate">
                Elige qué paso depende de «{linkingSource.title}»
              </span>
              <button
                type="button"
                onClick={cancelLinkMode}
                className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-extrabold"
                style={{ borderColor: 'var(--border-default)', color: 'var(--text-secondary)' }}
              >
                Cancelar
              </button>
            </>
          ) : selectedLink && selectedLinkLabel ? (
            <>
              <Link2 className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
              <span className="truncate">
                «{selectedLinkLabel.from}» → «{selectedLinkLabel.to}»
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDisconnectLink(selectedLink)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold disabled:opacity-60"
                style={{ borderColor: 'var(--status-conflict)', color: 'var(--status-conflict)' }}
              >
                <Trash2 className="h-3 w-3" />
                Quitar enlace
              </button>
              <button
                type="button"
                onClick={() => setSelectedLink(null)}
                aria-label="Cerrar enlace seleccionado"
                className="shrink-0 rounded-full p-0.5"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          ) : null}
        </div>
      )}

      {/* Focused stage: goal center, steps around, ghost to add */}
      <main
        ref={stageRef}
        onClick={handleStageClick}
        className="absolute inset-x-0 top-14 bottom-[150px] z-[2]"
        aria-label={`Capa enfocada de la meta ${goal.title}`}
      >
        {geometry && (
          <>
            <svg
              className="pointer-events-none absolute inset-0 z-[1] h-full w-full overflow-visible"
              aria-hidden="true"
            >
              {links.map((link) => {
                const isSelected =
                  link.kind === 'child' &&
                  selectedLink !== null &&
                  selectedLink.fromId === link.fromId &&
                  selectedLink.toId === link.toId;
                return (
                  <g key={link.key}>
                    <path
                      d={link.d}
                      className={`focus-link ${
                        link.kind === 'child' ? 'focus-link-child' : 'focus-link-root'
                      }${isSelected ? ' is-selected' : ''}`}
                    />
                    {link.kind === 'child' && link.fromId && link.toId ? (
                      <path
                        d={link.d}
                        className="focus-link-hit"
                        onClick={(event) => {
                          event.stopPropagation();
                          setLinkingFromId(null);
                          setSelectedLink({ fromId: link.fromId!, toId: link.toId! });
                        }}
                      />
                    ) : null}
                  </g>
                );
              })}
            </svg>

            {/* Goal card */}
            <article
              className={`${pack.tileClassName} absolute z-[3] flex flex-col items-center rounded-[22px] border-2 px-[18px] pt-[18px] pb-[15px] text-center select-none`}
              style={{
                left: geometry.cx,
                top: geometry.cy,
                transform: 'translate(-50%, -50%)',
                width: 'clamp(200px, 24vw, 300px)',
                borderColor: frameColor,
                backgroundColor: 'var(--bg-surface)',
                boxShadow: `0 0 0 4px color-mix(in srgb, ${frameColor} 18%, transparent), var(--shadow-hud)`,
              }}
            >
              <div
                className="mb-2 grid h-[42px] w-[42px] place-items-center rounded-[13px] border"
                style={{
                  backgroundColor: 'var(--primary-soft)',
                  borderColor: 'color-mix(in srgb, var(--primary) 18%, transparent)',
                  color: 'var(--primary)',
                }}
              >
                <Icon className="h-5 w-5" />
              </div>
              <h1
                className="font-bold"
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(21px, 2.4vw, 26px)',
                  fontWeight: 700,
                  lineHeight: 1.1,
                  color: 'var(--text-primary)',
                }}
              >
                {goal.title}
              </h1>
              {goal.commitmentWhy?.trim() && (
                <p
                  className="mt-1.5 max-w-[220px] text-[11.5px] leading-snug"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {goal.commitmentWhy}
                </p>
              )}
              <div className="mt-2.5 flex items-center gap-1.5">
                <StatusBadge status={goal.status} />
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {goal.kind === 'recurring' ? (
                    <Repeat className="h-3 w-3" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  {goal.kind === 'recurring' ? formatCadence(goal.cadence) : 'Meta única'}
                </span>
              </div>
              <div className="mt-3 flex w-full items-center gap-2">
                <div
                  className="h-[5px] flex-1 overflow-hidden rounded-full"
                  style={{ backgroundColor: 'color-mix(in srgb, var(--border-strong) 28%, transparent)' }}
                >
                  <i
                    className="block h-full rounded-full transition-[width] duration-200"
                    style={{
                      width: `${progressPct}%`,
                      background:
                        'linear-gradient(90deg, var(--primary), color-mix(in srgb, var(--primary) 55%, var(--accent)))',
                    }}
                  />
                </div>
                <span
                  className="text-[11px] font-semibold whitespace-nowrap"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {stepLabel}
                </span>
              </div>
            </article>

            {/* Step cards around the goal */}
            {visibleSteps.map((sub) => {
              const pos = geometry.points[sub.id];
              if (!pos) return null;
              return (
                <div
                  key={sub.id}
                  data-step-id={sub.id}
                  className={`focus-step-card ${pack.tileClassName} ${
                    sub.done ? 'is-done' : ''
                  } ${linkingFromId ? 'is-link-mode' : ''} ${
                    linkingFromId === sub.id ? 'is-link-source' : ''
                  } ${
                    selectedLink?.toId === sub.id ? 'is-link-target' : ''
                  } ${editingStepId === sub.id ? 'is-editing' : ''} absolute z-[2] flex items-center rounded-2xl border-[1.5px] px-[13px] py-[11px]`}
                  style={{
                    left: pos.x,
                    top: pos.y,
                    transform: 'translate(-50%, -50%)',
                    width: 'clamp(138px, 19vw, 204px)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  {editingStepId === sub.id ? (
                    <form
                      onSubmit={(event) => event.preventDefault()}
                      onClick={(event) => event.stopPropagation()}
                      className="flex min-w-0 flex-1 items-center gap-2"
                    >
                      <input
                        ref={renameInputRef}
                        type="text"
                        maxLength={80}
                        value={stepTitleDraft}
                        onChange={(event) => setStepTitleDraft(event.target.value)}
                        onBlur={() => void commitRenamingStep(sub)}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') {
                            event.preventDefault();
                            cancelRenamingStep();
                          } else if (event.key === 'Enter') {
                            event.preventDefault();
                            event.currentTarget.blur();
                          }
                        }}
                        aria-label={`Nuevo nombre para el paso ${sub.title}`}
                        autoComplete="off"
                        className="w-full min-w-0 border-none bg-transparent p-0 text-[13px] font-semibold outline-none"
                        style={{ color: 'var(--text-primary)', fontFamily: 'inherit' }}
                      />
                    </form>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (linkingFromId) {
                          void handlePickLinkTarget(sub);
                        } else {
                          void handleToggleStep(sub.id);
                        }
                      }}
                      aria-pressed={linkingFromId ? undefined : sub.done}
                      aria-label={
                        linkingFromId && linkingFromId !== sub.id
                          ? `Elegir «${sub.title}» como paso que depende de «${linkingSource?.title ?? ''}»`
                          : `${sub.title} (${sub.done ? 'hecho' : 'pendiente'})`
                      }
                      className={`flex min-w-0 flex-1 items-center gap-2.5 text-left disabled:opacity-70 ${
                        linkingFromId && linkingFromId !== sub.id ? 'cursor-crosshair' : ''
                      }`}
                    >
                      <span
                        className="grid h-5 w-5 shrink-0 place-items-center rounded-[7px] border-[1.8px] transition-colors"
                        style={{
                          backgroundColor: sub.done
                            ? 'var(--status-done)'
                            : 'color-mix(in srgb, var(--bg-surface) 60%, transparent)',
                          borderColor: sub.done ? 'var(--status-done)' : 'var(--border-strong)',
                          color: '#fffaf0',
                        }}
                      >
                        {sub.done && <Check className="h-3 w-3 stroke-[3.2]" />}
                      </span>
                      <span
                        className={`text-[13px] leading-tight font-semibold ${
                          sub.done ? 'line-through' : ''
                        }`}
                        style={{
                          color: sub.done ? 'var(--text-muted)' : 'var(--text-primary)',
                          overflowWrap: 'anywhere',
                        }}
                      >
                        {sub.title}
                      </span>
                    </button>
                  )}
                  <div className="focus-step-actions absolute -top-2 -right-2 flex items-center gap-1">
                    {totalSteps > 1 && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={(event) => {
                          event.stopPropagation();
                          handleStartLink(sub.id);
                        }}
                        aria-label={`Enlazar ${sub.title} con otro paso`}
                        aria-pressed={linkingFromId === sub.id}
                        title="Enlazar con otro paso"
                        className="focus-step-action grid h-6 w-6 place-items-center rounded-full border shadow-sm"
                        style={{
                          backgroundColor:
                            linkingFromId === sub.id ? 'var(--primary)' : 'var(--bg-surface)',
                          borderColor:
                            linkingFromId === sub.id ? 'var(--primary)' : 'var(--border-default)',
                          color:
                            linkingFromId === sub.id ? 'var(--primary-fg)' : 'var(--primary)',
                        }}
                      >
                        <Link2 className="h-3 w-3" />
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={busy}
                      onClick={(event) => {
                        event.stopPropagation();
                        startRenamingStep(sub);
                      }}
                      aria-label={`Renombrar paso ${sub.title}`}
                      title="Renombrar paso"
                      className="focus-step-action grid h-6 w-6 place-items-center rounded-full border shadow-sm"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-default)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRemoveStep(sub)}
                      aria-label={`Eliminar paso ${sub.title}`}
                      title="Eliminar paso"
                      className="focus-step-action grid h-6 w-6 place-items-center rounded-full border shadow-sm"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-default)',
                        color: 'var(--status-conflict)',
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* New step ghost / inline input */}
            {geometry.ghostPoint && (
              <div
                className="absolute z-[2]"
                style={{
                  left: geometry.ghostPoint.x,
                  top: geometry.ghostPoint.y,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {addingStep ? (
                  <form
                    onSubmit={(e) => void handleAddStep(e)}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-start gap-2.5 rounded-2xl border-[1.5px] px-3 py-2.5"
                    style={{
                      width: 'clamp(214px, 25vw, 246px)',
                      borderColor: 'var(--primary)',
                      backgroundColor: 'var(--bg-surface)',
                      boxShadow:
                        '0 0 0 3px color-mix(in srgb, var(--primary) 16%, transparent), var(--shadow-hud)',
                    }}
                  >
                    <span
                      className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-lg"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--primary) 12%, transparent)',
                        color: 'var(--primary)',
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <input
                        ref={stepInputRef}
                        type="text"
                        maxLength={80}
                        value={newStepTitle}
                        onChange={(e) => setNewStepTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            e.preventDefault();
                            cancelAdding();
                          }
                        }}
                        placeholder="Nuevo paso…"
                        aria-label="Título del nuevo paso"
                        autoComplete="off"
                        className="w-full border-none bg-transparent p-0 text-[13px] font-semibold outline-none"
                        style={{ color: 'var(--text-primary)', fontFamily: 'inherit' }}
                      />
                      <span
                        className="text-[10px] leading-tight"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Enter añade · Esc cierra
                      </span>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      startAdding();
                    }}
                    className="focus-ghost flex items-center gap-2 rounded-2xl border-[1.5px] border-dashed px-4 py-3 text-[12.5px] font-bold whitespace-nowrap"
                    style={{
                      opacity: linkingFromId ? 0.4 : 1,
                      pointerEvents: linkingFromId ? 'none' : 'auto',
                    }}
                  >
                    <span
                      className="grid h-[22px] w-[22px] place-items-center rounded-lg"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--primary) 12%, transparent)',
                        color: 'var(--primary)',
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </span>
                    Nuevo paso
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </main>

      {/* Media cards on the canvas: images and YouTube videos visible on the layer */}
      {mediaItems.length > 0 && (
        <aside
          className="absolute top-[124px] right-3 z-[4] hidden w-[132px] flex-col gap-2 min-[1180px]:flex"
          aria-label="Imágenes y videos de la meta"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <span
              className="inline-flex items-center gap-1.5 text-[10px] font-extrabold tracking-wider uppercase"
              style={{ color: 'var(--text-secondary)' }}
            >
              <ImageIcon className="h-3 w-3" style={{ color: 'var(--primary)' }} />
              Fotos y videos
            </span>
            <button
              type="button"
              onClick={() => openDrawer('recursos')}
              aria-label="Agregar imagen o video"
              title="Agregar imagen o video"
              className="focus-media-thumb grid h-5 w-5 place-items-center rounded-full border border-dashed"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-secondary)',
                backgroundColor: 'color-mix(in srgb, var(--bg-surface) 60%, transparent)',
              }}
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
          <div className="flex max-h-[48vh] flex-col gap-2.5 overflow-y-auto pr-0.5">
            {mediaItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setMediaViewer(item)}
                aria-label={`Ver ${item.kind === 'youtube' ? 'video' : 'imagen'}: ${item.title}`}
                title={item.title}
                className="focus-media-card group flex w-full flex-col overflow-hidden rounded-2xl border text-left"
                style={{
                  borderColor: 'var(--border-default)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <span className="relative block h-[92px] w-full overflow-hidden">
                  <img
                    src={item.imageUrl}
                    alt=""
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                  {item.kind === 'youtube' && (
                    <span className="absolute inset-0 grid place-items-center bg-black/35">
                      <span
                        className="grid h-8 w-8 place-items-center rounded-full"
                        style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                      >
                        <Play className="h-3.5 w-3.5" />
                      </span>
                    </span>
                  )}
                </span>
                <span
                  className="truncate px-2.5 py-1.5 text-[10px] font-bold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {item.title}
                </span>
              </button>
            ))}
          </div>
        </aside>
      )}

      {/* Routine as a light week strip */}
      <section
        className="absolute bottom-4 left-1/2 z-20 w-[min(880px,calc(100vw-28px))] -translate-x-1/2 rounded-[22px] border-[1.5px] px-4 pt-3 pb-3.5"
        style={{
          borderColor: 'var(--border-default)',
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 86%, transparent)',
          backdropFilter: 'blur(14px)',
          boxShadow: 'var(--shadow-hud)',
        }}
        aria-label="Rutina de la semana"
      >
        <div className="flex items-center justify-between gap-2.5 px-1 pb-2">
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-[0.09em] uppercase"
            style={{ color: 'var(--text-secondary)' }}
          >
            <Repeat className="h-3 w-3" style={{ color: 'var(--primary)' }} />
            Rutina
          </span>
          <div className="flex items-center gap-2">
            <span
              className="text-[11px] font-semibold whitespace-nowrap"
              style={{ color: 'var(--text-muted)' }}
            >
              {stripSubtitle}
            </span>
            <button
              type="button"
              onClick={() => setDaysEditing((prev) => !prev)}
              aria-expanded={daysEditing}
              title="Elegir los días de esta rutina"
              aria-label="Elegir los días de esta rutina"
              className="hud-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-extrabold transition-colors"
              style={{
                color: daysEditing ? 'var(--primary)' : 'var(--text-secondary)',
                borderColor: daysEditing ? 'var(--primary)' : undefined,
              }}
            >
              <CalendarDays className="h-3 w-3" />
              Días
            </button>
            <button
              type="button"
              onClick={() => openDrawer('rutina')}
              title="Abrir rutina completa"
              aria-label="Abrir rutina completa"
              className="grid h-6 w-6 place-items-center rounded-full border transition-colors"
              style={{
                borderColor: 'var(--border-default)',
                color: 'var(--text-secondary)',
                backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 60%, transparent)',
              }}
            >
              <Pencil className="h-3 w-3" />
            </button>
          </div>
        </div>

        {stripDetailDay && (
          <div
            className="mb-2 rounded-xl border px-3 py-2.5"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'color-mix(in srgb, var(--primary) 35%, var(--border-default))',
            }}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-extrabold">
                  {WEEKDAY_COLUMNS.find((day) => day.id === stripDetailDay)?.label ?? stripDetailDay}
                  {stripDetailBlock ? ` · ${stripDetailBlock.title}` : ' · Rutina'}
                </div>
                <div
                  className="mt-0.5 text-[10px] font-semibold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {stripDetailImage
                    ? 'Toca la imagen para verla completa'
                    : stripDetailBlock && stripDetailBlock.items.length > 0
                      ? `${stripDetailBlock.items.length} ${
                          stripDetailBlock.items.length === 1 ? 'ejercicio' : 'ejercicios'
                        }`
                      : 'Aún sin imagen'}
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {showBlockCheckboxes && stripDetailBlock && (
                  <button
                    type="button"
                    disabled={busy || togglingBlockId === stripDetailBlock.id}
                    onClick={() => void handleToggleBlock(stripDetailBlock.id)}
                    className="rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold disabled:opacity-60"
                    style={{
                      borderColor: completedBlockIds.has(stripDetailBlock.id)
                        ? 'var(--status-done)'
                        : 'var(--primary)',
                      color: completedBlockIds.has(stripDetailBlock.id)
                        ? 'var(--status-done)'
                        : 'var(--primary)',
                      backgroundColor: completedBlockIds.has(stripDetailBlock.id)
                        ? 'transparent'
                        : 'var(--primary-soft)',
                    }}
                  >
                    {completedBlockIds.has(stripDetailBlock.id) ? 'Hecho ✓' : 'Marcar hecho'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setStripDetailDay(null)}
                  aria-label="Cerrar detalle de la rutina"
                  className="grid h-6 w-6 place-items-center rounded-full border"
                  style={{
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            </div>

            {stripDetailImage ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setMediaViewer({
                      id: stripDetailImage.id,
                      title: stripDetailImage.title,
                      kind: 'image',
                      imageUrl: resolveApiUrl(stripDetailImage.url ?? ''),
                    })
                  }
                  className="mt-2 block w-full overflow-hidden rounded-xl border"
                  style={{ borderColor: 'var(--border-default)', cursor: 'zoom-in' }}
                  aria-label="Ver imagen completa de la rutina"
                >
                  <img
                    src={resolveApiUrl(stripDetailImage.url ?? '')}
                    alt={stripDetailImage.title}
                    className="h-[180px] w-full object-cover"
                    style={{ backgroundColor: 'var(--bg-surface)' }}
                  />
                </button>
                <label
                  className="mt-2 inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold"
                  style={{ borderColor: 'var(--border-default)', color: 'var(--text-secondary)' }}
                >
                  <ImageIcon className="h-3 w-3" />
                  Cambiar imagen
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) void handleSetDayRoutineImage(stripDetailDay, file);
                      event.target.value = '';
                    }}
                  />
                </label>
              </>
            ) : (
              <label
                className="mt-2 flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed px-3 py-4 text-[11px] font-extrabold"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--primary)' }}
              >
                <ImageIcon className="h-4 w-4" />
                Subir imagen de la rutina
                <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  PNG, JPG o WEBP
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void handleSetDayRoutineImage(stripDetailDay, file);
                    event.target.value = '';
                  }}
                />
              </label>
            )}

            {!stripDetailImage && stripDetailBlock && stripDetailBlock.items.length > 0 && (
              <ul className="mt-2 max-h-[24vh] space-y-1.5 overflow-y-auto pr-1">
                {stripDetailBlock.items.map((item, index) => {
                  const [head, ...rest] = item.split(' — ');
                  const tail = rest.join(' — ');
                  return (
                    <li
                      key={`${stripDetailBlock.id}-${index}`}
                      className="rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        borderColor: 'var(--border-default)',
                      }}
                    >
                      <span className="font-extrabold">{head}</span>
                      {tail && (
                        <span style={{ color: 'var(--text-secondary)' }}> — {tail}</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        )}

        {daysEditing && (
          <div
            className="mb-2 flex flex-wrap items-center gap-1.5 border-t px-1 pt-2"
            style={{ borderColor: 'color-mix(in srgb, var(--border-default) 60%, transparent)' }}
          >
            <span
              className="text-[10px] font-bold tracking-wider uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              Días de la rutina
            </span>
            {WEEKDAY_COLUMNS.map((day) => {
              const active = activeDayIds.has(day.id);
              return (
                <button
                  key={day.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void handleToggleStripDay(day.id)}
                  aria-pressed={active}
                  title={`${day.label}: ${active ? 'activo' : 'inactivo'}`}
                  className="rounded-lg border px-2 py-0.5 text-[11px] font-extrabold transition-colors disabled:opacity-60"
                  style={{
                    backgroundColor: active ? 'var(--primary)' : 'var(--bg-canvas)',
                    borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                    color: active ? 'var(--primary-fg)' : 'var(--text-secondary)',
                  }}
                >
                  {day.label}
                </button>
              );
            })}
            <span
              className="ml-auto text-[10px] font-semibold"
              style={{ color: 'var(--text-muted)' }}
            >
              Toca un día para activarlo o quitarlo
            </span>
          </div>
        )}

        {stripDays.length === 0 ? (
          <div
            className="flex items-center justify-center gap-2 rounded-xl border border-dashed px-3 py-2 text-[11px] font-semibold"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
          >
            Aún no hay días activos.
            <button
              type="button"
              onClick={() => setDaysEditing(true)}
              className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
              style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
            >
              Elegir días
            </button>
          </div>
        ) : (
          <div
            className="mx-auto grid gap-2"
            style={{
              gridTemplateColumns: `repeat(${stripDays.length}, minmax(0, 1fr))`,
              maxWidth: stripDays.length * 170,
            }}
          >
            {stripDays.map((day) => {
              const isToday = day.id === todayWeekday;
              const dayBlocks = blocksByDay.get(day.id) ?? [];
              const dayImage =
                resources.find(
                  (res) =>
                    res.kind === 'image' &&
                    Boolean(res.url) &&
                    Boolean(res.blockId) &&
                    dayBlocks.some((b) => b.id === res.blockId),
                ) ?? null;
              const dayDone =
                dayBlocks.length > 0 && dayBlocks.every((b) => completedBlockIds.has(b.id));
              const isOpen = stripDetailDay === day.id;
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setStripDetailDay(isOpen ? null : day.id)}
                  aria-expanded={isOpen}
                  aria-label={`Rutina del ${day.label}`}
                  className="focus-media-card group flex min-w-0 flex-col overflow-hidden rounded-2xl border text-left"
                  style={{
                    borderColor: isOpen
                      ? 'var(--primary)'
                      : dayDone
                        ? 'var(--status-done)'
                        : 'var(--border-default)',
                    backgroundColor: 'var(--bg-surface)',
                    boxShadow: isOpen
                      ? '0 0 0 3px color-mix(in srgb, var(--primary) 16%, transparent)'
                      : undefined,
                  }}
                >
                  <span
                    className="relative block h-[54px] w-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg-canvas)' }}
                  >
                    {dayImage ? (
                      <img
                        src={resolveApiUrl(dayImage.url ?? '')}
                        alt=""
                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                    ) : (
                      <span
                        className="grid h-full w-full place-items-center"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <ImageIcon className="h-4 w-4 opacity-50" />
                      </span>
                    )}
                    {dayDone && (
                      <span
                        className="absolute top-1 right-1 grid h-4 w-4 place-items-center rounded-full"
                        style={{ backgroundColor: 'var(--status-done)', color: '#fffaf0' }}
                      >
                        <Check className="h-2.5 w-2.5 stroke-[3.2]" />
                      </span>
                    )}
                  </span>
                  <span className="flex flex-col px-2 py-1.5">
                    <span
                      className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wide uppercase"
                      style={{ color: isToday ? 'var(--accent)' : 'var(--text-muted)' }}
                    >
                      {day.label}
                      {isToday && (
                        <span
                          className="inline-block h-[5px] w-[5px] rounded-full"
                          style={{ backgroundColor: 'var(--accent)' }}
                        />
                      )}
                    </span>
                    <span
                      className={`truncate text-[11px] font-bold ${dayDone ? 'line-through' : ''}`}
                      style={{ color: dayDone ? 'var(--text-muted)' : 'var(--text-primary)' }}
                    >
                      {dayBlocks[0]?.title ?? (dayImage ? 'Rutina' : 'Subir rutina')}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {flexibleBlocks.length > 0 && (
          <div
            className="mt-1.5 flex flex-wrap items-center gap-1.5 border-t px-1 pt-2"
            style={{ borderColor: 'color-mix(in srgb, var(--border-default) 60%, transparent)' }}
          >
            <span
              className="text-[10px] font-bold tracking-wider uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              Flexible
            </span>
            {flexibleBlocks.map((block) => renderBlockPill(block))}
          </div>
        )}
      </section>

      {/* Workspace error toast */}
      {workspaceError && (
        <div
          className="hud-pill fixed top-[164px] left-1/2 z-40 -translate-x-1/2 rounded-2xl px-4 py-2 text-xs font-bold"
          style={{ borderColor: 'var(--status-conflict)', color: 'var(--status-conflict)' }}
          role="alert"
        >
          {workspaceError}
        </div>
      )}

      {/* "Más" drawer (portal so it sits above the app HUD) */}
      {drawerOpen &&
        createPortal(
          <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="absolute inset-0"
            style={{ backgroundColor: 'rgba(10, 8, 5, 0.28)' }}
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
          <aside
            className="relative z-10 flex h-full w-[min(94vw,600px)] flex-col border-l shadow-2xl"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-default)',
            }}
            aria-label={`Más opciones de ${goal.title}`}
          >
            <header
              className="flex items-center justify-between gap-3 border-b px-4 py-3"
              style={{ borderColor: 'var(--border-default)' }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                  style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-extrabold">{goal.title}</div>
                  <div
                    className="text-[11px] font-semibold"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Más opciones
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar panel"
                className="grid h-8 w-8 place-items-center rounded-xl border transition-colors"
                style={{
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-secondary)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <X className="h-4 w-4" />
              </button>
            </header>

            <nav
              className="flex gap-1 overflow-x-auto border-b px-3 py-2"
              style={{ borderColor: 'var(--border-default)' }}
              aria-label="Secciones de la meta"
            >
              {drawerTabs.map((tab) => {
                const active = drawerTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => {
                      setDrawerTab(tab.id);
                      setPendingSection(null);
                    }}
                    className="focus-drawer-tab inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--primary)' : 'transparent',
                      color: active ? 'var(--primary-fg)' : 'var(--text-secondary)',
                    }}
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex-1 overflow-y-auto p-4">
              {drawerTab === 'contexto' && (
                <div className="space-y-4">
                  <section className="rumbo-panel space-y-2.5 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="text-xs font-extrabold tracking-wider uppercase"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Estado
                        </span>
                        <StatusBadge status={goal.status} />
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {goal.kind === 'finite' && goal.status !== 'completed' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void changeGoalStatus('completed')}
                            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-60"
                            style={{ backgroundColor: 'var(--status-done)', color: '#1b1404' }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Marcar lograda
                          </button>
                        )}
                        {goal.status === 'active' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void changeGoalStatus('paused')}
                            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold disabled:opacity-60"
                            style={{
                              borderColor: 'var(--border-default)',
                              color: 'var(--text-secondary)',
                            }}
                          >
                            <Pause className="h-3.5 w-3.5" />
                            Pausar
                          </button>
                        )}
                        {goal.status !== 'active' && goal.status !== 'completed' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void changeGoalStatus('active')}
                            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-60"
                            style={{
                              backgroundColor: 'var(--primary)',
                              color: 'var(--primary-fg)',
                            }}
                          >
                            <Play className="h-3.5 w-3.5" />
                            Reactivar
                          </button>
                        )}
                        {goal.kind === 'recurring' && (
                          <button
                            type="button"
                            onClick={() => setDrawerTab('diagnostico')}
                            className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold"
                            style={{
                              backgroundColor: 'var(--accent-soft)',
                              color: 'var(--accent)',
                            }}
                          >
                            <AlertTriangle className="h-3.5 w-3.5" />
                            Reportar bloqueo
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                      {goal.kind === 'recurring'
                        ? `Se repite · ${formatCadence(goal.cadence)}`
                        : 'Meta única'}
                    </p>
                  </section>

                  {snapshot.tags.length > 0 && (
                    <section className="rumbo-panel space-y-2 p-4">
                      <span
                        className="block text-xs font-extrabold tracking-wider uppercase"
                        style={{ color: 'var(--text-muted)' }}
                      >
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
                              className="rounded-full border px-3 py-1 text-xs font-bold transition-colors"
                              style={{
                                backgroundColor: active
                                  ? `color-mix(in srgb, ${tag.color} 16%, transparent)`
                                  : 'var(--bg-canvas)',
                                borderColor: active ? tag.color : 'var(--border-default)',
                                color: active ? tag.color : 'var(--text-secondary)',
                              }}
                            >
                              {tag.name}
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  <section ref={whySectionRef} className="rumbo-panel space-y-3 p-4">
                    <div className="space-y-1">
                      <label
                        htmlFor="focus-why"
                        className="block text-xs font-bold"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        ¿Para qué te importa?
                      </label>
                      <textarea
                        id="focus-why"
                        rows={3}
                        value={whyDraft}
                        onChange={(e) => setWhyDraft(e.target.value)}
                        onBlur={() => {
                          const trimmed = whyDraft.trim();
                          if (trimmed !== (goal.commitmentWhy ?? '')) {
                            void onUpdateDetails(goal.id, {
                              commitmentWhy: trimmed || null,
                            });
                          }
                        }}
                        placeholder="Ej. Tener más energía y cuidar la salud a largo plazo"
                        className="rumbo-input w-full resize-none py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label
                        htmlFor="focus-notes"
                        className="block text-xs font-bold"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        Notas generales (opcional)
                      </label>
                      <textarea
                        id="focus-notes"
                        rows={3}
                        value={notesDraft}
                        onChange={(e) => setNotesDraft(e.target.value)}
                        onBlur={() => {
                          const trimmed = notesDraft.trim();
                          if (trimmed !== (goal.clarity ?? '')) {
                            void onUpdateDetails(goal.id, { clarity: trimmed || null });
                          }
                        }}
                        placeholder="Criterios o recordatorios generales de esta meta"
                        className="rumbo-input w-full resize-none py-2 text-xs"
                      />
                    </div>
                  </section>

                  <section
                    ref={planBSectionRef}
                    className="rumbo-panel scroll-mt-4 space-y-2.5 p-4"
                  >
                    <span
                      className="block text-xs font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Planes B si se complica ({backupPlans.length})
                    </span>
                    {backupPlans.length > 0 && (
                      <div className="space-y-1.5">
                        {backupPlans.map((planText, idx) => (
                          <div
                            key={`${idx}-${planText}`}
                            className="flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                            style={{
                              backgroundColor: 'var(--bg-canvas)',
                              borderColor: 'var(--border-default)',
                            }}
                          >
                            <span className="flex-1 leading-snug">{planText}</span>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleRemovePlanB(idx)}
                              aria-label="Eliminar plan B"
                              className="rounded p-0.5 opacity-60 hover:opacity-100"
                              style={{ color: 'var(--status-conflict)' }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                    <form onSubmit={(e) => void handleAddPlanB(e)} className="flex gap-2">
                      <input
                        type="text"
                        value={newPlanB}
                        onChange={(e) => setNewPlanB(e.target.value)}
                        placeholder="Ej. Preparar comida rápida de 15 min..."
                        className="rumbo-input flex-1 py-2 text-xs"
                      />
                      <button
                        type="submit"
                        disabled={busy || !newPlanB.trim()}
                        aria-label="Agregar plan B"
                        className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--primary)',
                          color: 'var(--primary-fg)',
                        }}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </form>
                  </section>

                  {stepLinks.length > 0 && (
                    <section className="rumbo-panel space-y-2 p-4">
                      <span
                        className="block text-xs font-extrabold tracking-wider uppercase"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Enlaces entre pasos ({stepLinks.length})
                      </span>
                      <p
                        className="text-[11px] leading-snug"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        La línea punteada indica que un paso depende del otro.
                      </p>
                      <div className="space-y-1.5">
                        {stepLinks.map((link) => {
                          const from = stepById.get(link.fromId);
                          const to = stepById.get(link.toId);
                          if (!from || !to) return null;
                          return (
                            <div
                              key={`${link.fromId}-${link.toId}`}
                              className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                              style={{
                                backgroundColor: 'var(--bg-canvas)',
                                borderColor: 'var(--border-default)',
                              }}
                            >
                              <span className="flex min-w-0 flex-1 items-center gap-1.5">
                                <span className="truncate font-bold">{from.title}</span>
                                <span style={{ color: 'var(--text-muted)' }}>→</span>
                                <span className="truncate">{to.title}</span>
                              </span>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleDisconnectLink(link)}
                                aria-label={`Quitar enlace entre ${from.title} y ${to.title}`}
                                title="Quitar enlace"
                                className="rounded-lg p-1 opacity-70 hover:opacity-100"
                                style={{ color: 'var(--status-conflict)' }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {hiddenSteps.length > 0 && (
                    <section className="rumbo-panel space-y-2 p-4">
                      <span
                        className="block text-xs font-extrabold tracking-wider uppercase"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Más pasos ({hiddenSteps.length})
                      </span>
                      <div className="space-y-1.5">
                        {hiddenSteps.map((sub) => (
                          <div
                            key={sub.id}
                            className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                            style={{
                              backgroundColor: 'var(--bg-canvas)',
                              borderColor: 'var(--border-default)',
                            }}
                          >
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleToggleStep(sub.id)}
                              className="flex flex-1 items-center gap-2.5 text-left"
                            >
                              <span
                                className="grid h-4 w-4 shrink-0 place-items-center rounded border-2"
                                style={{
                                  backgroundColor: sub.done ? 'var(--primary)' : 'transparent',
                                  borderColor: sub.done
                                    ? 'var(--primary)'
                                    : 'var(--border-strong)',
                                  color: 'var(--primary-fg)',
                                }}
                              >
                                {sub.done && <Check className="h-3 w-3 stroke-[3]" />}
                              </span>
                              <span className={sub.done ? 'line-through opacity-60' : 'font-bold'}>
                                {sub.title}
                              </span>
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleRemoveStep(sub)}
                              aria-label={`Eliminar ${sub.title}`}
                              className="rounded-lg p-1 opacity-70 hover:opacity-100"
                              style={{ color: 'var(--status-conflict)' }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {drawerTab === 'recursos' && (
                <ResourcesSection
                  blocks={resolvedPlan?.blocks ?? []}
                  resources={resources}
                  busy={busy}
                  onAddResource={handleAddResource}
                  onUploadImage={handleUploadImage}
                  onUpdateResource={handleUpdateResource}
                  onRemoveResource={handleRemoveResource}
                />
              )}

              {drawerTab === 'rutina' && (
                <WeeklyPlanSection
                  goal={goal}
                  period={period}
                  resolvedPlan={resolvedPlan}
                  resources={resources}
                  showBlockCheckboxes={showBlockCheckboxes}
                  busy={busy}
                  onChangePeriod={setPeriod}
                  onSavePlan={handleSavePlan}
                  onUpdatePeriodPlan={handleUpdatePeriodPlan}
                  onToggleBlock={handleToggleBlock}
                  onOpenResourcesForBlock={() => setDrawerTab('recursos')}
                  onSetDayRoutineImage={handleSetDayRoutineImage}
                  onViewImage={(res) =>
                    setMediaViewer({
                      id: res.id,
                      title: res.title,
                      kind: 'image',
                      imageUrl: resolveApiUrl(res.url ?? ''),
                    })
                  }
                />
              )}

              {drawerTab === 'conexiones' && (
                <GlobalDependenciesBar
                  goal={goal}
                  goals={snapshot.goals}
                  relations={snapshot.relations}
                  busy={busy}
                  onNavigateGoal={onNavigateGoal}
                  onCreateGoal={onCreateGoal}
                  onCreateRelation={onCreateRelation}
                  onDeleteRelation={onDeleteRelation}
                />
              )}

              {drawerTab === 'diagnostico' && (
                <div className="space-y-4">
                  {goal.kind === 'recurring' ? (
                    <form
                      onSubmit={(e) => void handleReportStumble(e)}
                      className="rumbo-panel space-y-3 p-4"
                    >
                      <div>
                        <h2 className="text-sm font-extrabold">¿Qué frenó esta meta?</h2>
                        <p
                          className="mt-0.5 text-[11px] leading-snug"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          Sin culpa. Elige una causa real para ajustar el plan de la semana{' '}
                          {period}.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {CAUSES.map((item) => {
                          const active = cause === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                setCause(item.id);
                                setDiagSaved(false);
                              }}
                              className="rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors"
                              style={{
                                backgroundColor: active
                                  ? 'var(--accent-soft)'
                                  : 'var(--bg-canvas)',
                                borderColor: active ? 'var(--accent)' : 'var(--border-default)',
                                color: active ? 'var(--accent)' : 'var(--text-primary)',
                              }}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {cause === 'blocked_by_goal' && (
                          <select
                            value={blockingGoalId}
                            onChange={(e) => {
                              setBlockingGoalId(e.target.value);
                              setDiagSaved(false);
                            }}
                            aria-label="Meta bloqueadora"
                            className="rumbo-input py-2 text-xs"
                          >
                            <option value="">Enlazar meta bloqueadora (opcional)</option>
                            {candidateBlockers.map((g) => (
                              <option key={g.id} value={g.id}>
                                {g.title}
                              </option>
                            ))}
                          </select>
                        )}

                        {cause === 'resource_shortage' && (
                          <select
                            value={missingResource}
                            onChange={(e) => {
                              setMissingResource(e.target.value as FiniteResource);
                              setDiagSaved(false);
                            }}
                            aria-label="Recurso que faltó"
                            className="rumbo-input py-2 text-xs"
                          >
                            <option value="time">Faltó tiempo</option>
                            <option value="energy">Faltó energía</option>
                            <option value="money">Faltó dinero</option>
                          </select>
                        )}

                        <input
                          type="text"
                          value={diagNote}
                          onChange={(e) => {
                            setDiagNote(e.target.value);
                            setDiagSaved(false);
                          }}
                          placeholder="Nota breve (opcional)"
                          className="rumbo-input py-2 text-xs"
                        />
                      </div>

                      {diagSaved && (
                        <p
                          className="text-[11px] font-bold"
                          style={{ color: 'var(--status-active)' }}
                        >
                          Guardado. Ajustamos el plan, sin culpa.
                        </p>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={busy}
                          className="rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                          style={{
                            backgroundColor: 'var(--accent)',
                            color: 'var(--accent-fg)',
                          }}
                        >
                          {busy ? 'Guardando...' : 'Guardar y recalibrar'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div
                      className="rumbo-panel p-4 text-xs leading-relaxed"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Las metas únicas no usan diagnóstico de ciclo. Si algo te frena, revisa
                      tus conexiones o divide la meta en pasos.
                    </div>
                  )}

                  <section className="rumbo-panel space-y-1.5 p-4">
                    <span
                      className="block text-xs font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Historial reciente de ciclos
                    </span>
                    {goalCycles.length === 0 ? (
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Aún no hay ciclos registrados para esta meta.
                      </p>
                    ) : (
                      <div className="relative space-y-2 pl-1">
                        {goalCycles.map((log) => {
                          const tone =
                            log.outcome === 'completed'
                              ? 'var(--status-done)'
                              : log.outcome === 'partial'
                                ? 'var(--accent)'
                                : 'var(--status-risk)';
                          return (
                            <div
                              key={log.id}
                              className="relative flex items-center justify-between rounded-xl border py-1.5 pr-3 pl-6 text-xs"
                              style={{
                                backgroundColor: 'var(--bg-canvas)',
                                borderColor: 'var(--border-default)',
                              }}
                            >
                              <span
                                className="absolute left-2.5 h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: tone }}
                              />
                              <span style={{ color: 'var(--text-muted)' }}>{log.period}</span>
                              <span className="font-bold">
                                {log.outcome === 'missed'
                                  ? 'Bloqueo diagnosticado'
                                  : log.outcome === 'partial'
                                    ? 'Parcial'
                                    : 'Cumplido'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
              )}
            </div>
          </aside>
          </div>,
          document.body,
        )}

      {/* Media viewer: image or YouTube video on the layer */}
      {mediaViewer &&
        createPortal(
          <div
            className="fixed inset-0 z-[70] grid place-items-center bg-black/80 p-4"
            onClick={() => setMediaViewer(null)}
            role="dialog"
            aria-modal="true"
            aria-label={mediaViewer.title}
          >
            <div
              className="relative w-full max-w-[min(92vw,960px)] overflow-hidden rounded-2xl border shadow-2xl"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-3 px-4 py-2.5">
                <span className="truncate text-xs font-extrabold">{mediaViewer.title}</span>
                <button
                  type="button"
                  onClick={() => setMediaViewer(null)}
                  aria-label="Cerrar vista"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border"
                  style={{
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                    backgroundColor: 'var(--bg-canvas)',
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {mediaViewer.kind === 'youtube' && mediaViewer.embedUrl ? (
                <div className="aspect-video w-full bg-black">
                  <iframe
                    src={mediaViewer.embedUrl}
                    title={mediaViewer.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="h-full w-full"
                  />
                </div>
              ) : (
                <img
                  src={mediaViewer.imageUrl}
                  alt={mediaViewer.title}
                  className="max-h-[80vh] w-full object-contain"
                />
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
