import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Ban,
  BarChart3,
  Bell,
  Check,
  CheckSquare,
  Flag,
  Link2,
  Music,
  Palette,
  PictureInPicture2,
  Play,
  Plus,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  FOCUS_MODE_IDS,
  FOCUS_MODE_PRESETS,
  calculateFlowtimeRestMinutes,
  resolveRestAfterFocusBlock,
  type FocusInterruptionKind,
  type FocusModeId,
  type FocusSession,
  type FocusStatsSummary,
  type Goal,
  type SubGoal,
} from '@rumbo/core';
import {
  rumboApi,
  type CreateGoalPayload,
  type CreateRelationPayload,
  type SnapshotResponse,
} from '../../api/rumbo-client';
import { SoundMixerPanel } from '../../audio/SoundMixerPanel';
import { primeAudio } from '../../audio/audioCore';
import { useMixer } from '../../audio/soundMixer';
import { ThemeBackdrop } from '../../components/ThemeBackdrop';
import { GlobalDependenciesBar } from '../../components/workspace/GlobalDependenciesBar';
import { ModuleToolRail, type ModuleRailGroup } from '../../components/ModuleToolRail';
import { useDismiss } from '../../hooks/use-dismiss';
import { useSteadyLoop } from '../../hooks/use-steady-loop';
import type {
  FocusClockStyle,
  UserPreferences,
} from '../../hooks/use-user-preferences';
import type { ThemePack } from '../../themes/types';
import { useShortcutCommand, useShortcutScope } from '../../shortcuts/ShortcutContext';
import {
  AmbientSoundController,
  focusMixer,
  playBrassBowl,
  playBraunAlarm,
  playFocusCompletionChime,
  type AmbientSoundId,
  type BraunDialEdition,
  type FlipClockEdition,
  type HourglassEdition,
} from './focusAudio';
import { BraunDialInstrument } from './instruments/BraunDialInstrument';
import { FlipClockInstrument } from './instruments/FlipClockInstrument';
import { HourglassInstrument } from './instruments/HourglassInstrument';
import './instruments/focus-instruments.css';

interface ParkedInterruption {
  readonly id: string;
  readonly kind: FocusInterruptionKind;
  readonly note: string;
  readonly atSec: number;
  readonly promoted?: boolean;
}

type FocusPhase = 'focus' | 'short-rest' | 'long-rest';
type ActiveDrawer = 'tasks' | 'stats' | 'appearance' | 'settings' | 'links' | null;
type ActivePopover = 'ambient' | 'interrupt' | 'annul' | 'mixer' | null;

export interface FocusModuleViewProps {
  readonly goal: Goal;
  readonly snapshot: SnapshotResponse;
  readonly pack: ThemePack;
  readonly animationsActive: boolean;
  readonly preferences: UserPreferences;
  readonly busy: boolean;
  readonly backLabel?: string;
  readonly onBack: () => void;
  readonly onNavigateGoal: (goalId: string) => void;
  readonly onCreateGoal: (payload: CreateGoalPayload) => Promise<{ readonly goal: Goal }>;
  readonly onCreateRelation: (payload: CreateRelationPayload) => Promise<unknown>;
  readonly onDeleteRelation: (relationId: string) => Promise<unknown>;
  readonly onAddSubGoal: (goalId: string, title: string) => Promise<unknown>;
  readonly onToggleSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onSetFocusClockStyle: (style: FocusClockStyle) => void;
  readonly onSetFocusMode: (mode: FocusModeId) => void;
  readonly onSetFocusZenAutoHide: (enabled: boolean) => void;
  readonly onSetFocusFlipEdition: (ed: FlipClockEdition) => void;
  readonly onSetFocusHourglassEdition: (ed: HourglassEdition) => void;
  readonly onSetFocusDialEdition: (ed: BraunDialEdition) => void;
}

function formatMMSS(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusModuleView({
  goal,
  snapshot,
  pack,
  animationsActive,
  preferences,
  busy,
  backLabel = 'Inicio',
  onBack,
  onNavigateGoal,
  onCreateGoal,
  onCreateRelation,
  onDeleteRelation,
  onAddSubGoal,
  onToggleSubGoal,
  onSetFocusClockStyle,
  onSetFocusMode,
  onSetFocusZenAutoHide,
  onSetFocusFlipEdition,
  onSetFocusHourglassEdition,
  onSetFocusDialEdition,
}: FocusModuleViewProps) {
  const modePreset = FOCUS_MODE_PRESETS[preferences.focusMode];
  const isFlowtime = modePreset.isFlowtime;
  const screenBackground = preferences.screenBackground.focus;
  const AmbientLayer =
    animationsActive && screenBackground.animations ? pack.animations.AmbientLayer : undefined;

  // Engine state
  const [phase, setPhase] = useState<FocusPhase>('focus');
  const [running, setRunning] = useState(false);
  const [customMinutes, setCustomMinutes] = useState<number | null>(null);
  const [targetSec, setTargetSec] = useState<number>(() =>
    isFlowtime ? 0 : modePreset.focusMinutes * 60,
  );
  const [elapsedSec, setElapsedSec] = useState(0);
  const elapsedRef = useRef(0);
  const updateElapsed = useCallback((value: number) => {
    elapsedRef.current = value;
    setElapsedSec(value);
  }, []);
  const mixerSnapshot = useMixer(focusMixer);
  const instrumentAudible = mixerSnapshot.channels.find((c) => c.id === 'instrument')?.audible ?? false;
  const ambientChannel = mixerSnapshot.channels.find((c) => c.id === 'ambient');
  const [cycleCount, setCycleCount] = useState(0);
  const [hourglassFlipping, setHourglassFlipping] = useState(false);
  const [flipMinutesOnly, setFlipMinutesOnly] = useState(false);

  // Task intent & estimations
  const [activeSubGoalId, setActiveSubGoalId] = useState<string | null>(null);
  const [customTaskTitle, setCustomTaskTitle] = useState<string>('');
  const [editingIntent, setEditingIntent] = useState(false);
  const [intentDraft, setIntentDraft] = useState('');
  const [taskEstimates, setTaskEstimates] = useState<Record<string, number>>({});
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskEst, setNewTaskEst] = useState(2);

  // Interruptions captured during current block (never stops clock!)
  const [currentInterruptions, setCurrentInterruptions] = useState<readonly ParkedInterruption[]>([]);
  const [captureKind, setCaptureKind] = useState<FocusInterruptionKind>('internal');
  const [captureNote, setCaptureNote] = useState('');

  // Persisted history & summary from SQLite API
  const [sessions, setSessions] = useState<readonly FocusSession[]>([]);
  const [summary, setSummary] = useState<FocusStatsSummary | null>(null);

  // Progressive disclosure drawers, popovers, Zen Idle, toast
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const [tasksTab, setTasksTab] = useState<'list' | 'parking'>('list');
  const [activePopover, setActivePopover] = useState<ActivePopover>(null);
  const [zenIdle, setZenIdle] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Ambient soundscape & PiP
  const ambientRef = useRef<AmbientSoundController | null>(null);
  const [activeAmbient, setActiveAmbient] = useState<AmbientSoundId | null>(null);
  const pipCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pipVideoRef = useRef<HTMLVideoElement | null>(null);
  const [pipActive, setPipActive] = useState(false);
  const [miniFloatOpen, setMiniFloatOpen] = useState(false);

  const startedAtRef = useRef<string | null>(null);
  const idleTimerRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);
  const completingRef = useRef(false);
  const dockRef = useRef<HTMLDivElement | null>(null);
  const railRef = useRef<HTMLElement | null>(null);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useDismiss(activePopover !== null, () => setActivePopover(null), [
    dockRef,
    railRef,
    popoverRef,
  ]);
  useDismiss(activeDrawer !== null, () => setActiveDrawer(null), [], {
    outside: false,
  });

  useShortcutScope('focus');

  useShortcutCommand('focus.toggleTimer', () => {
    if (!running) {
      handleStart();
    } else if (phase === 'focus' && isFlowtime) {
      void completeFocusBlock(elapsedSec);
    } else if (phase === 'focus') {
      setActivePopover('annul');
    } else {
      setRunning(false);
      updateElapsed(0);
      setPhase('focus');
    }
  });

  useShortcutCommand('focus.toggleSound', () => {
    focusMixer.toggleMaster();
  });

  useShortcutCommand(
    'focus.interruptInternal',
    () => {
      setCaptureKind('internal');
      setCaptureNote('');
      setActivePopover('interrupt');
    },
    running && phase === 'focus',
  );

  useShortcutCommand(
    'focus.interruptExternal',
    () => {
      setCaptureKind('external');
      setCaptureNote('');
      setActivePopover('interrupt');
    },
    running && phase === 'focus',
  );

  useShortcutCommand('focus.drawer.stats', () => {
    setActivePopover(null);
    setActiveDrawer((prev) => (prev === 'stats' ? null : 'stats'));
  });
  useShortcutCommand('focus.drawer.appearance', () => {
    setActivePopover(null);
    setActiveDrawer((prev) => (prev === 'appearance' ? null : 'appearance'));
  });
  useShortcutCommand('focus.drawer.settings', () => {
    setActivePopover(null);
    setActiveDrawer((prev) => (prev === 'settings' ? null : 'settings'));
  });
  useShortcutCommand('focus.drawer.links', () => {
    setActivePopover(null);
    setActiveDrawer((prev) => (prev === 'links' ? null : 'links'));
  });

  const activeSubGoal: SubGoal | undefined = useMemo(
    () => goal.subGoals.find((sg) => sg.id === activeSubGoalId),
    [activeSubGoalId, goal.subGoals],
  );

  const activeTaskTitle = useMemo(() => {
    if (activeSubGoal) return activeSubGoal.title;
    if (customTaskTitle.trim()) return customTaskTitle.trim();
    return goal.title;
  }, [activeSubGoal, customTaskTitle, goal.title]);

  const activeEstimate = useMemo(() => {
    const key = activeSubGoal?.id ?? '__custom__';
    return taskEstimates[key];
  }, [activeSubGoal?.id, taskEstimates]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // Load persisted focus sessions from API
  const loadSessions = useCallback(async () => {
    try {
      const res = await rumboApi.listGoalFocusSessions(goal.id);
      setSessions(res.sessions);
      setSummary(res.summary);
    } catch {
      // Keep graceful empty state if API temporarily unavailable
    }
  }, [goal.id]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  // Cleanup ambient sound & PiP on unmount
  useEffect(() => {
    ambientRef.current = new AmbientSoundController();
    return () => {
      ambientRef.current?.stop();
      if (document.pictureInPictureElement) {
        void document.exitPictureInPicture().catch(() => {});
      }
    };
  }, []);

  // Sync target duration when mode changes (only while stopped)
  useEffect(() => {
    if (running) return;
    setCustomMinutes(null);
    updateElapsed(0);
    if (phase === 'focus') {
      setTargetSec(modePreset.isFlowtime ? 0 : modePreset.focusMinutes * 60);
    } else if (phase === 'short-rest') {
      setTargetSec(modePreset.shortRestMinutes * 60);
    } else {
      setTargetSec(modePreset.longRestMinutes * 60);
    }
  }, [modePreset, phase, running, updateElapsed]);

  // Zen Idle auto-hide during active focus
  const wakeZen = useCallback(() => {
    setZenIdle(false);
    if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    if (
      running &&
      phase === 'focus' &&
      preferences.focusZenAutoHide &&
      !activeDrawer &&
      !activePopover &&
      !editingIntent
    ) {
      idleTimerRef.current = window.setTimeout(() => {
        setZenIdle(true);
      }, 3500);
    }
  }, [activeDrawer, activePopover, editingIntent, phase, preferences.focusZenAutoHide, running]);

  useEffect(() => {
    wakeZen();
    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'wheel',
      'scroll',
      'keydown',
      'touchstart',
    ];
    events.forEach((ev) => window.addEventListener(ev, wakeZen, { passive: true }));
    return () => {
      events.forEach((ev) => window.removeEventListener(ev, wakeZen));
      if (idleTimerRef.current !== null) window.clearTimeout(idleTimerRef.current);
    };
  }, [wakeZen]);

  // Complete a focus block (Pomodoro hits 00:00 OR Flowtime manually finished)
  const completeFocusBlock = useCallback(
    async (actualFocusedSeconds: number, allowSound = true) => {
      if (completingRef.current) return;
      completingRef.current = true;
      try {
        setRunning(false);
        setZenIdle(false);

        // Authentic per-instrument completion chime (channel levels live in focusMixer)
        if (allowSound) {
          if (preferences.focusClockStyle === 'hourglass') playBrassBowl();
          else if (preferences.focusClockStyle === 'dial') playBraunAlarm();
          else playFocusCompletionChime();
        }

        if (preferences.focusClockStyle === 'hourglass') {
          setHourglassFlipping(true);
          window.setTimeout(() => setHourglassFlipping(false), 920);
        }

        const nextCycle = cycleCount + 1;
        setCycleCount(nextCycle);

        const planned = isFlowtime ? actualFocusedSeconds : targetSec;
        try {
          await rumboApi.recordGoalFocusSession(goal.id, {
            subGoalId: activeSubGoal?.id,
            taskTitle: activeTaskTitle,
            mode: preferences.focusMode,
            plannedDurationSec: Math.round(planned),
            actualDurationSec: Math.max(1, Math.round(actualFocusedSeconds)),
            estimatedBlocks: activeEstimate,
            outcome: 'completed',
            interruptions: currentInterruptions.map((i) => ({
              id: i.id,
              kind: i.kind,
              note: i.note,
              atSec: i.atSec,
            })),
            startedAt: startedAtRef.current ?? undefined,
            endedAt: new Date().toISOString(),
          });
          await loadSessions();
        } catch {
          // Non-blocking: UI still transitions to rest cleanly
        }

        const rest = resolveRestAfterFocusBlock(
          preferences.focusMode,
          nextCycle,
          actualFocusedSeconds,
        );
        setPhase(rest.kind === 'long' ? 'long-rest' : 'short-rest');
        setTargetSec(rest.durationSec);
        updateElapsed(0);
        lastTickRef.current = Date.now();
        setRunning(true);
        showToast(
          rest.kind === 'proportional'
            ? `Flowtime registrado. Descanso proporcional: ${Math.round(rest.durationSec / 60)} min.`
            : rest.kind === 'long'
              ? `Ciclo de 4 completado. Tómate un descanso largo (${Math.round(rest.durationSec / 60)} min).`
              : `Bloque completado (X válida). Levántate y descansa ${Math.round(rest.durationSec / 60)} min.`,
        );
      } finally {
        completingRef.current = false;
      }
    },
    [
      activeEstimate,
      activeSubGoal?.id,
      activeTaskTitle,
      currentInterruptions,
      cycleCount,
      goal.id,
      isFlowtime,
      loadSessions,
      preferences.focusClockStyle,
      preferences.focusMode,
      showToast,
      targetSec,
      updateElapsed,
    ],
  );

  // Wall-clock timer loop shared with the stopwatch: keeps counting in hidden
  // tabs and avoids firing a late alarm after a long suspension.
  const step = useCallback(() => {
    if (!running) return;
    const now = Date.now();
    const gap = lastTickRef.current > 0 ? (now - lastTickRef.current) / 1000 : 0;
    lastTickRef.current = now;
    if (gap <= 0) return;
    const allowSound = gap < 3;
    const next = elapsedRef.current + gap;

    if (phase === 'focus' && !isFlowtime && next >= targetSec) {
      updateElapsed(targetSec);
      void completeFocusBlock(targetSec, allowSound);
      return;
    }
    if (phase !== 'focus' && next >= targetSec) {
      updateElapsed(0);
      setRunning(false);
      if (allowSound) playFocusCompletionChime();
      showToast('Descanso terminado. Listo para el siguiente bloque.');
      setPhase('focus');
      setTargetSec(isFlowtime ? 0 : (customMinutes ?? modePreset.focusMinutes) * 60);
      return;
    }
    updateElapsed(next);
  }, [
    completeFocusBlock,
    customMinutes,
    isFlowtime,
    modePreset.focusMinutes,
    phase,
    running,
    showToast,
    targetSec,
    updateElapsed,
  ]);

  useSteadyLoop(running, step, 500);

  // Display values
  const isRestPhase = phase !== 'focus';
  const displaySeconds =
    phase === 'focus' && isFlowtime ? elapsedSec : Math.max(0, targetSec - elapsedSec);
  const fractionRemaining =
    phase === 'focus' && isFlowtime
      ? Math.max(0, 1 - (elapsedSec % 3000) / 3000)
      : targetSec > 0
        ? Math.max(0, (targetSec - elapsedSec) / targetSec)
        : 1;
  const formattedTime = formatMMSS(
    phase === 'focus' && isFlowtime ? Math.floor(displaySeconds) : Math.ceil(displaySeconds),
  );

  // Draw the current timer frame on the off-screen PiP canvas
  const drawPipFrame = useCallback(() => {
    const canvas = pipCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#141518';
    ctx.fillRect(0, 0, 360, 200);
    ctx.fillStyle = isRestPhase ? '#2f9e85' : '#e56737';
    ctx.fillRect(0, 0, 360, 6);
    ctx.fillStyle = '#f3f1eb';
    ctx.font = '600 72px Inter, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(formattedTime, 180, 96);
    ctx.fillStyle = isRestPhase ? '#64ddd5' : '#e56737';
    ctx.font = '600 16px Inter, sans-serif';
    ctx.fillText(
      isRestPhase ? 'Descanso' : isFlowtime ? 'Flowtime · Foco' : 'Concentración',
      180,
      156,
    );
  }, [formattedTime, isFlowtime, isRestPhase]);

  // Keep the PiP canvas frame in sync while PiP is active
  useEffect(() => {
    if (!pipActive) return;
    drawPipFrame();
  }, [drawPipFrame, pipActive]);

  // Sync PiP state and release the captured stream when the PiP window closes
  useEffect(() => {
    const video = pipVideoRef.current;
    if (!video) return;
    const releaseStream = () => {
      const stream = video.srcObject;
      if (stream instanceof MediaStream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      video.srcObject = null;
    };
    const handleEnter = () => setPipActive(true);
    const handleLeave = () => {
      setPipActive(false);
      releaseStream();
    };
    video.addEventListener('enterpictureinpicture', handleEnter);
    video.addEventListener('leavepictureinpicture', handleLeave);
    return () => {
      video.removeEventListener('enterpictureinpicture', handleEnter);
      video.removeEventListener('leavepictureinpicture', handleLeave);
      releaseStream();
    };
  }, []);

  const togglePiP = async () => {
    if (miniFloatOpen) {
      setMiniFloatOpen(false);
      return;
    }
    if (document.pictureInPictureElement) {
      await document.exitPictureInPicture().catch(() => {});
      setPipActive(false);
      return;
    }
    const canvas = pipCanvasRef.current;
    const video = pipVideoRef.current;
    const canUsePiP =
      canvas !== null &&
      video !== null &&
      typeof canvas.captureStream === 'function' &&
      typeof video.requestPictureInPicture === 'function' &&
      Boolean(document.pictureInPictureEnabled);
    if (!canUsePiP) {
      setMiniFloatOpen(true);
      return;
    }

    const stopStream = () => {
      const stream = video.srcObject;
      if (stream instanceof MediaStream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      video.srcObject = null;
    };

    try {
      stopStream();
      drawPipFrame();
      setPipActive(true);
      const stream = canvas.captureStream(4);
      video.srcObject = stream;

      const playPromise = video.play();
      await Promise.race([
        playPromise,
        new Promise<never>((_, reject) => {
          window.setTimeout(() => reject(new Error('PiP play timeout')), 1500);
        }),
      ]);

      // Wait for the first frame metadata before requesting PiP
      const startedAt = performance.now();
      while (video.readyState < 2 || video.videoWidth === 0) {
        if (performance.now() - startedAt > 1500) {
          throw new Error('PiP frame timeout');
        }
        await new Promise<void>((resolve) => {
          window.setTimeout(resolve, 40);
        });
      }

      await video.requestPictureInPicture();
    } catch {
      stopStream();
      setPipActive(false);
      setMiniFloatOpen(true);
    }
  };

  // Actions
  const handleStart = () => {
    setActivePopover(null);
    setActiveDrawer(null);
    primeAudio();
    if (phase === 'focus') {
      startedAtRef.current = new Date().toISOString();
      setCurrentInterruptions([]);
    }
    lastTickRef.current = Date.now();
    setRunning(true);
  };

  const handleAnnulWithReason = async (reason: string) => {
    const actualSec = Math.round(elapsedSec);
    setRunning(false);
    setActivePopover(null);
    updateElapsed(0);
    try {
      await rumboApi.recordGoalFocusSession(goal.id, {
        subGoalId: activeSubGoal?.id,
        taskTitle: activeTaskTitle,
        mode: preferences.focusMode,
        plannedDurationSec: targetSec,
        actualDurationSec: actualSec,
        estimatedBlocks: activeEstimate,
        outcome: 'annulled',
        annulReason: reason,
        interruptions: currentInterruptions.map((i) => ({
          id: i.id,
          kind: i.kind,
          note: i.note,
          atSec: i.atSec,
        })),
        startedAt: startedAtRef.current ?? undefined,
        endedAt: new Date().toISOString(),
      });
      await loadSessions();
    } catch {
      // Ignore network hiccup
    }
    showToast('Bloque anulado y registrado como dato honesto.');
  };

  const handleParkInterruption = (e: React.FormEvent) => {
    e.preventDefault();
    const note =
      captureNote.trim() ||
      (captureKind === 'internal' ? 'Idea / pendiente propio' : 'Interrupción externa');
    setCurrentInterruptions((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: captureKind,
        note,
        atSec: Math.round(elapsedSec),
      },
    ]);
    setCaptureNote('');
    setActivePopover(null);
    showToast('Estacionado sin frenar el reloj. Vuelve a tu tarea.');
  };

  const handlePromoteParkedToSubGoal = async (item: ParkedInterruption) => {
    try {
      await onAddSubGoal(goal.id, item.note);
      setCurrentInterruptions((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, promoted: true } : i)),
      );
      showToast('Agregado como submeta de esta meta.');
    } catch {
      showToast('No se pudo crear la submeta.');
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTaskTitle.trim();
    if (!title) return;
    try {
      await onAddSubGoal(goal.id, title);
      setNewTaskTitle('');
      if (newTaskEst > 5) {
        showToast('Sugerencia: tareas de más de 5 bloques suelen rendir mejor si las divides.');
      }
    } catch {
      showToast('No se pudo crear la tarea.');
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    try {
      await rumboApi.deleteGoalFocusSession(goal.id, sessionId);
      await loadSessions();
    } catch {
      showToast('No se pudo eliminar la sesión.');
    }
  };

  const flipModeLabel = isRestPhase
    ? phase === 'long-rest'
      ? 'DESCANSO LARGO'
      : isFlowtime
        ? 'DESCANSO PROPORCIONAL'
        : 'DESCANSO CORTO'
    : isFlowtime
      ? 'FLOWTIME · LIBRE ↑'
      : `POMODORO · ${Math.round(targetSec / 60)}M`;

  const totalValidBlocks = summary?.totalValidBlocks ?? 0;
  const totalFocusMins = Math.round((summary?.totalFocusSeconds ?? 0) / 60);
  const intCount = summary?.internalInterruptions ?? 0;
  const extCount = summary?.externalInterruptions ?? 0;
  const totalInt = intCount + extCount;
  const ambientButtonLabel =
    activeAmbient === 'rain'
      ? 'Lluvia'
      : activeAmbient === 'brown'
        ? 'Marrón'
        : activeAmbient === 'wind'
          ? 'Bosque'
          : activeAmbient === 'fire'
            ? 'Chimenea'
            : 'Ambiente';

  return (
    <div
      className={`focus-sanctuary relative z-10 flex h-full w-full flex-col overflow-hidden${zenIdle ? ' is-zen-idle' : ''}`}
      style={{
        backgroundColor: screenBackground.enabled
          ? 'var(--bg-canvas)'
          : `color-mix(in srgb, var(--ui-backdrop) ${Math.max(72, preferences.focusBackdrop)}%, transparent)`,
      }}
    >
      {screenBackground.enabled && (
        <ThemeBackdrop
          pack={pack}
          opacity={screenBackground.opacity}
          brightness={screenBackground.brightness}
          blur={screenBackground.blur}
          ambientLayer={AmbientLayer}
          className="z-0"
        />
      )}
      {/* Subtle calming tint during rest */}
      {isRestPhase && (
        <div
          className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-700"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(34, 158, 133, 0.14), transparent 65%)',
          }}
        />
      )}

      {/* Top Left Back + Goal Title */}
      <div className="focus-zen-chrome hud-pill fixed top-2.5 left-4 z-20 flex items-center gap-1 p-1">
        <button
          type="button"
          onClick={onBack}
          className="ui-btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{backLabel}</span>
        </button>
        <div className="hidden h-4 w-px sm:block" style={{ backgroundColor: 'var(--ui-divider)' }} />
        <div
          className="hidden max-w-[min(42vw,300px)] truncate px-2.5 py-1 text-xs font-semibold sm:block"
          style={{ color: 'var(--text-primary)' }}
          title={goal.title}
        >
          {goal.title}
        </div>
      </div>

      {/* Left minimal icon rail (shared ModuleToolRail) */}
      <ModuleToolRail
        ref={railRef}
        ariaLabel="Herramientas de foco"
        className="focus-zen-chrome"
        groups={((): readonly ModuleRailGroup[] => {
          const primaryAction: ModuleRailGroup['items'][number] = !running
            ? {
                id: 'start',
                icon: Play,
                title: isRestPhase ? 'Iniciar descanso' : 'Empezar',
                tone: 'primary',
                fillIcon: true,
                onClick: handleStart,
              }
            : phase === 'focus' && isFlowtime
              ? {
                  id: 'finish-flow',
                  icon: Flag,
                  title: 'Terminar → Descanso',
                  ariaLabel: 'Terminar bloque y pasar a descanso',
                  tone: 'primary',
                  onClick: () => void completeFocusBlock(elapsedSec),
                }
              : phase === 'focus'
                ? {
                    id: 'annul',
                    icon: Ban,
                    title: 'Anular bloque',
                    tone: 'danger',
                    onClick: () => setActivePopover('annul'),
                  }
                : {
                    id: 'skip-rest',
                    icon: SkipForward,
                    title: 'Saltar descanso',
                    tone: 'primary',
                    onClick: () => {
                      setRunning(false);
                      updateElapsed(0);
                      setPhase('focus');
                    },
                  };

          return [
            {
              id: 'interrupts',
              items:
                running && phase === 'focus'
                  ? [
                      {
                        id: 'interrupt-internal',
                        icon: Zap,
                        title: 'Interna: estacionar sin frenar el reloj',
                        ariaLabel: 'Estacionar interrupción interna',
                        onClick: () => {
                          setCaptureKind('internal');
                          setCaptureNote('');
                          setActivePopover('interrupt');
                        },
                      },
                      {
                        id: 'interrupt-external',
                        icon: Bell,
                        title: 'Externa: registrar sin frenar el reloj',
                        ariaLabel: 'Registrar interrupción externa',
                        onClick: () => {
                          setCaptureKind('external');
                          setCaptureNote('');
                          setActivePopover('interrupt');
                        },
                      },
                    ]
                  : [],
            },
            {
              id: 'session-controls',
              items: [
                {
                  id: 'mixer',
                  icon: mixerSnapshot.masterEnabled ? Volume2 : VolumeX,
                  title: 'Mezclador de sonido',
                  active: activePopover === 'mixer',
                  muted: !mixerSnapshot.masterEnabled,
                  onClick: () => {
                    setActiveDrawer(null);
                    primeAudio();
                    setActivePopover(activePopover === 'mixer' ? null : 'mixer');
                  },
                },
                {
                  id: 'ambient',
                  icon: Music,
                  title: `Ambiente${activeAmbient ? `: ${ambientButtonLabel}` : ''}`,
                  ariaLabel: 'Sonido ambiente',
                  active: activePopover === 'ambient' || Boolean(activeAmbient),
                  dot: Boolean(activeAmbient),
                  onClick: () => {
                    setActiveDrawer(null);
                    setActivePopover(activePopover === 'ambient' ? null : 'ambient');
                  },
                },
                {
                  id: 'tasks',
                  icon: CheckSquare,
                  title: 'Tareas y estacionamiento',
                  active: activeDrawer === 'tasks',
                  onClick: () => {
                    setActivePopover(null);
                    setActiveDrawer(activeDrawer === 'tasks' ? null : 'tasks');
                  },
                },
                {
                  id: 'pip',
                  icon: PictureInPicture2,
                  title: 'Ventana flotante (Picture-in-Picture)',
                  ariaLabel: 'Ventana flotante',
                  active: pipActive || miniFloatOpen,
                  onClick: () => void togglePiP(),
                },
              ],
            },
            {
              id: 'drawers',
              items: [
                {
                  id: 'stats',
                  icon: BarChart3,
                  title: 'Diagnóstico de foco',
                  active: activeDrawer === 'stats',
                  badge: totalValidBlocks,
                  onClick: () => {
                    setActivePopover(null);
                    setActiveDrawer(activeDrawer === 'stats' ? null : 'stats');
                  },
                },
                {
                  id: 'appearance',
                  icon: Palette,
                  title: 'Instrumento y acabado',
                  active: activeDrawer === 'appearance',
                  onClick: () => {
                    setActivePopover(null);
                    setActiveDrawer(activeDrawer === 'appearance' ? null : 'appearance');
                  },
                },
                {
                  id: 'settings',
                  icon: SlidersHorizontal,
                  title: 'Ritmo (Pomodoro / Flowtime)',
                  active: activeDrawer === 'settings',
                  onClick: () => {
                    setActivePopover(null);
                    setActiveDrawer(activeDrawer === 'settings' ? null : 'settings');
                  },
                },
                {
                  id: 'links',
                  icon: Link2,
                  title: 'Conexiones de la meta',
                  active: activeDrawer === 'links',
                  onClick: () => {
                    setActivePopover(null);
                    setActiveDrawer(activeDrawer === 'links' ? null : 'links');
                  },
                },
              ],
            },
            {
              id: 'primary-cta',
              items: [primaryAction],
            },
          ];
        })()}
      />

      {/* Top-right compact sound + mobile rail fallback (aligned under Settings gear) */}
      <div className="focus-zen-chrome fixed top-14 right-4 z-20 flex items-center gap-1.5">
        <button
          type="button"
          title={mixerSnapshot.masterEnabled ? 'Silenciar todo el audio' : 'Activar audio'}
          onClick={() => focusMixer.toggleMaster()}
          className="hud-pill ui-btn-ghost grid h-9 w-9 place-items-center rounded-[6px]"
          style={{
            color: mixerSnapshot.masterEnabled ? 'var(--text-primary)' : 'var(--text-muted)',
          }}
        >
          {mixerSnapshot.masterEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>
        <button
          type="button"
          title="Instrumento y ritmo"
          onClick={() => setActiveDrawer(activeDrawer === 'settings' ? null : 'settings')}
          className="hud-pill ui-btn-ghost grid h-9 w-9 place-items-center rounded-[6px] sm:hidden"
        >
          <SlidersHorizontal className="h-4 w-4" />
        </button>
      </div>

      {/* CENTER HERO SANCTUARY */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center gap-5 px-4 pt-24 pb-28 text-center">
        {/* Phase Tabs: understated instrument-style labels */}
        <nav
          className="focus-zen-chrome flex items-center gap-5 border-b pb-1"
          style={{ borderColor: 'color-mix(in srgb, var(--text-primary) 16%, transparent)' }}
          aria-label="Fase"
        >
          {(
            [
              {
                id: 'focus',
                label: isFlowtime ? 'Foco libre' : 'Concentración',
                count: totalValidBlocks,
              },
              {
                id: 'short-rest',
                label: isFlowtime ? 'Descanso proporcional' : 'Descanso corto',
              },
              ...(!isFlowtime
                ? [{ id: 'long-rest' as const, label: 'Descanso largo' }]
                : []),
            ] as const
          ).map((tab) => {
            const active = phase === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  if (running && phase === 'focus' && !isFlowtime) {
                    showToast('Bloque indivisible: usa «Anular» si necesitas cortarlo.');
                    return;
                  }
                  setRunning(false);
                  updateElapsed(0);
                  setPhase(tab.id);
                }}
                className="relative -mb-[5px] inline-flex items-center gap-1.5 px-0.5 pb-2 font-mono text-[11px] font-bold uppercase tracking-[0.1em] transition-colors sm:text-xs"
                style={{
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                }}
              >
                <span className="whitespace-nowrap">{tab.label}</span>
                {'count' in tab && tab.count > 0 && (
                  <span className="font-mono text-[10px] font-bold opacity-65">{tab.count}</span>
                )}
                {active && (
                  <span
                    className="absolute right-0 bottom-0 left-0 h-[2px]"
                    style={{ backgroundColor: 'var(--primary)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* THE PHYSICAL INSTRUMENT */}
        <div className="flex flex-col items-center gap-3">
          {preferences.focusClockStyle === 'flip' && (
            <FlipClockInstrument
              displaySeconds={
                phase === 'focus' && isFlowtime
                  ? Math.floor(displaySeconds)
                  : Math.ceil(displaySeconds)
              }
              running={running}
              isRestPhase={isRestPhase}
              modeLabel={flipModeLabel}
              edition={preferences.focusFlipEdition}
              soundEnabled={instrumentAudible}
              minutesOnly={flipMinutesOnly}
            />
          )}

          {preferences.focusClockStyle === 'hourglass' && (
            <>
              <HourglassInstrument
                fractionRemaining={fractionRemaining}
                running={running}
                flipping={hourglassFlipping}
                edition={preferences.focusHourglassEdition}
                soundEnabled={instrumentAudible}
              />
              <div
                className="font-mono text-xl font-semibold tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                {formattedTime}
              </div>
            </>
          )}

          {preferences.focusClockStyle === 'dial' && (
            <>
              <BraunDialInstrument
                displaySeconds={displaySeconds}
                running={running}
                isRestPhase={isRestPhase}
                isFlowtime={isFlowtime}
                edition={preferences.focusDialEdition}
                soundEnabled={instrumentAudible}
                onSetCustomMinutes={(mins) => {
                  setCustomMinutes(mins);
                  setTargetSec(mins * 60);
                  updateElapsed(0);
                }}
              />
              <div
                className="font-mono text-xl font-semibold tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                {formattedTime}
              </div>
            </>
          )}
        </div>

        {/* Cycle Tally Dots (4 per long-rest cycle) */}
        {!isFlowtime && (
          <div className="flex items-center gap-2" title="Bloques completados en el ciclo actual">
            {[0, 1, 2, 3].map((idx) => {
              const filled =
                idx < cycleCount % 4 || (cycleCount > 0 && cycleCount % 4 === 0 && phase === 'long-rest');
              return (
                <span
                  key={idx}
                  className="h-2.5 w-2.5 rounded-full border transition-all"
                  style={{
                    borderColor: filled ? 'var(--primary)' : 'var(--border-strong)',
                    backgroundColor: filled ? 'var(--primary)' : 'transparent',
                  }}
                />
              );
            })}
          </div>
        )}

        {/* Flowtime live earned rest indicator */}
        {isFlowtime && phase === 'focus' && running && (
          <div
            className="rounded-full border px-3.5 py-1 text-xs font-medium"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-secondary)',
            }}
          >
            Descanso proporcional sugerido:{' '}
            <strong className="font-mono">{calculateFlowtimeRestMinutes(elapsedSec)} min</strong>
          </div>
        )}

        {/* Quiet Single-Line Task Intent (always visible even in Zen Idle) */}
        <div className="flex max-w-md flex-col items-center">
          {editingIntent ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setCustomTaskTitle(intentDraft.trim());
                setActiveSubGoalId(null);
                setEditingIntent(false);
              }}
            >
              <input
                autoFocus
                type="text"
                value={intentDraft}
                onChange={(e) => setIntentDraft(e.target.value)}
                onBlur={() => {
                  setCustomTaskTitle(intentDraft.trim());
                  setEditingIntent(false);
                }}
                placeholder="Escribe una sola tarea y pulsa Enter..."
                className="w-72 rounded-full border px-4 py-1.5 text-center text-sm outline-none sm:w-96"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--primary)',
                  color: 'var(--text-primary)',
                }}
              />
            </form>
          ) : (
            <button
              type="button"
              onClick={() => {
                setIntentDraft(activeSubGoal ? activeSubGoal.title : customTaskTitle);
                setEditingIntent(true);
              }}
              className="rounded-full px-4 py-1 text-sm transition-colors hover:opacity-100 sm:text-base"
              style={{
                color:
                  activeSubGoal || customTaskTitle
                    ? 'var(--text-primary)'
                    : 'var(--text-secondary)',
                fontStyle: activeSubGoal || customTaskTitle ? 'normal' : 'italic',
                fontWeight: activeSubGoal || customTaskTitle ? 600 : 400,
              }}
            >
              {activeSubGoal || customTaskTitle
                ? activeTaskTitle
                : '«¿En qué te vas a enfocar hoy?»'}
            </button>
          )}
        </div>

        {/* Quiet Toast */}
        {toast && (
          <div
            className="rounded-full border px-4 py-1.5 text-xs font-medium backdrop-blur-md"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            {toast}
          </div>
        )}
      </main>

      {/* Mobile-only bottom dock (desktop actions live in the left sidebar) */}
      <div
        ref={dockRef}
        className="focus-zen-chrome fixed bottom-6 left-1/2 z-25 flex max-w-[calc(100vw-24px)] -translate-x-1/2 items-center gap-1.5 rounded-full border p-1.5 backdrop-blur-md sm:hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-default)',
          boxShadow: 'var(--shadow-elevated)',
        }}
      >
        {/* Sound Mixer Trigger */}
        <button
          type="button"
          title="Mezclador de sonido"
          aria-label="Mezclador de sonido"
          onClick={() => {
            setActiveDrawer(null);
            primeAudio();
            setActivePopover(activePopover === 'mixer' ? null : 'mixer');
          }}
          className="grid h-8 w-8 place-items-center rounded-full transition-colors"
          style={{
            backgroundColor: activePopover === 'mixer' ? 'var(--primary-soft)' : 'transparent',
            color: activePopover === 'mixer' ? 'var(--primary)' : 'var(--text-secondary)',
          }}
        >
          {mixerSnapshot.masterEnabled ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
        </button>

        {/* Ambient Soundscape Trigger */}
        <button
          type="button"
          onClick={() => {
            setActiveDrawer(null);
            setActivePopover(activePopover === 'ambient' ? null : 'ambient');
          }}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors"
          style={{
            backgroundColor: activeAmbient ? 'var(--primary-soft)' : 'transparent',
            color: activeAmbient ? 'var(--primary)' : 'var(--text-secondary)',
          }}
        >
          <Music className="h-3.5 w-3.5" />
          <span>{ambientButtonLabel}</span>
        </button>

        {/* Active Focus Interruption Buttons (NEVER stop the clock!) */}
        {running && phase === 'focus' && (
          <>
            <button
              type="button"
              onClick={() => {
                setCaptureKind('internal');
                setCaptureNote('');
                setActivePopover('interrupt');
              }}
              className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold transition-colors"
              style={{ color: 'var(--text-primary)' }}
              title="Estacionar interrupción interna sin frenar el reloj"
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Interna</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setCaptureKind('external');
                setCaptureNote('');
                setActivePopover('interrupt');
              }}
              className="inline-flex items-center gap-1 rounded-full px-3 py-2 text-xs font-semibold transition-colors"
              style={{ color: 'var(--text-primary)' }}
              title="Registrar interrupción externa sin frenar el reloj"
            >
              <Bell className="h-3.5 w-3.5" />
              <span>Externa</span>
            </button>
          </>
        )}

        {/* Primary CTA (strict Pomodoro indivisibility: NO Pause button!) */}
        {!running ? (
          <button
            type="button"
            onClick={handleStart}
            className="rounded-full px-6 py-2.5 text-xs font-bold transition-transform active:scale-95 sm:text-sm"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--primary-fg)',
            }}
          >
            {isRestPhase ? 'Iniciar descanso' : 'Empezar'}
          </button>
        ) : phase === 'focus' && isFlowtime ? (
          <button
            type="button"
            onClick={() => void completeFocusBlock(elapsedSec)}
            className="rounded-full px-5 py-2.5 text-xs font-bold transition-transform active:scale-95"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--primary-fg)',
            }}
          >
            Terminar → Descanso
          </button>
        ) : phase === 'focus' ? (
          <button
            type="button"
            onClick={() => setActivePopover('annul')}
            className="rounded-full px-4 py-2 text-xs font-semibold transition-colors"
            style={{
              color: 'var(--danger, #c8332b)',
              backgroundColor: 'rgba(200, 51, 43, 0.1)',
            }}
          >
            Anular bloque
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              updateElapsed(0);
              setPhase('focus');
            }}
            className="rounded-full px-5 py-2.5 text-xs font-bold"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--primary-fg)',
            }}
          >
            Saltar descanso
          </button>
        )}

        {/* Picture-in-Picture Trigger */}
        <button
          type="button"
          title="Ventana flotante (Picture-in-Picture)"
          onClick={() => void togglePiP()}
          className="grid h-9 w-9 place-items-center rounded-full transition-colors"
          style={{
            backgroundColor: pipActive || miniFloatOpen ? 'var(--primary-soft)' : 'transparent',
            color: pipActive || miniFloatOpen ? 'var(--primary)' : 'var(--text-secondary)',
          }}
        >
          <PictureInPicture2 className="h-4 w-4" />
        </button>

        {/* Tasks & Parking Lot Drawer Trigger */}
        <button
          type="button"
          onClick={() => {
            setActivePopover(null);
            setActiveDrawer(activeDrawer === 'tasks' ? null : 'tasks');
          }}
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors"
          style={{
            backgroundColor: activeDrawer === 'tasks' ? 'var(--primary-soft)' : 'transparent',
            color: activeDrawer === 'tasks' ? 'var(--primary)' : 'var(--text-secondary)',
          }}
        >
          <CheckSquare className="h-3.5 w-3.5" />
          <span>Tareas</span>
        </button>
      </div>

      {/* ============================================================
          FLOATING POPOVERS (MIXER, AMBIENT SOUND, INTERRUPTION CAPTURE, ANNUL)
      ============================================================ */}
      {activePopover === 'mixer' && (
        <div
          ref={popoverRef}
          className="ui-shell fixed bottom-24 left-1/2 z-30 max-h-[calc(100dvh-120px)] w-[min(320px,calc(100vw-32px))] -translate-x-1/2 overflow-y-auto p-4 sm:bottom-auto sm:top-1/2 sm:left-[72px] sm:max-h-[calc(100dvh-32px)] sm:-translate-y-1/2 sm:translate-x-0"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="ui-overline">Mezclador de sonido</span>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              className="ui-btn-ghost grid h-6 w-6 place-items-center"
              aria-label="Cerrar mezclador"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <SoundMixerPanel mixer={focusMixer} />
        </div>
      )}
      {activePopover === 'ambient' && (
        <div
          ref={popoverRef}
          className="ui-shell fixed bottom-20 left-1/2 z-30 w-[min(380px,calc(100vw-32px))] -translate-x-1/2 p-4"
        >
          <div className="mb-3 flex items-center justify-between">
            <span className="ui-overline">Sonido ambiente</span>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              aria-label="Cerrar sonido ambiente"
              className="ui-btn-ghost grid h-6 w-6 place-items-center"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                { id: 'rain', label: 'Lluvia suave' },
                { id: 'brown', label: 'Ruido marrón' },
                { id: 'wind', label: 'Bosque / viento' },
                { id: 'fire', label: 'Chimenea' },
              ] as const
            ).map((s) => {
              const active = activeAmbient === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    const next = ambientRef.current?.toggle(s.id) ?? null;
                    setActiveAmbient(next);
                  }}
                  className="ui-row ui-row-interactive px-3 py-2.5 text-left text-xs font-semibold"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--ui-control)',
                          boxShadow: 'inset 2.5px 0 0 var(--primary)',
                          color: 'var(--text-primary)',
                        }
                      : { color: 'var(--text-secondary)' }
                  }
                >
                  {s.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center gap-3 text-xs" style={{ color: 'var(--text-muted)' }}>
            <span className="text-[11px] font-medium">Volumen</span>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={Math.round((ambientChannel?.volume ?? 0) * 100)}
              disabled={!ambientChannel?.enabled}
              onChange={(e) => focusMixer.setChannelVolume('ambient', Number(e.target.value) / 100)}
              aria-label="Volumen del sonido ambiente"
              className="ui-range flex-1 disabled:opacity-40"
            />
            {activeAmbient && (
              <button
                type="button"
                onClick={() => {
                  ambientRef.current?.stop();
                  setActiveAmbient(null);
                }}
                className="ui-btn-ghost px-2 py-1 text-[11px]"
              >
                Silenciar
              </button>
            )}
          </div>
        </div>
      )}

      {activePopover === 'interrupt' && (
        <div
          ref={popoverRef}
          className="ui-shell fixed bottom-20 left-1/2 z-30 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 p-4"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <span className="ui-overline" style={{ color: 'var(--primary)' }}>
              {captureKind === 'internal'
                ? 'Estacionar interrupción interna'
                : 'Registrar interrupción externa'}
            </span>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              aria-label="Cerrar"
              className="ui-btn-ghost grid h-6 w-6 place-items-center"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <form onSubmit={handleParkInterruption} className="flex gap-2">
            <input
              autoFocus
              type="text"
              value={captureNote}
              onChange={(e) => setCaptureNote(e.target.value)}
              placeholder="Anota en 3 palabras y vuelve al foco..."
              className="ui-input flex-1 px-3 py-2 text-xs"
            />
            <button type="submit" className="ui-btn-primary px-3.5 py-2 text-xs">
              Guardar
            </button>
          </form>
        </div>
      )}

      {activePopover === 'annul' && (
        <div
          ref={popoverRef}
          className="ui-shell fixed bottom-20 left-1/2 z-30 w-[min(400px,calc(100vw-32px))] -translate-x-1/2 p-4"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-[13px] font-semibold" style={{ color: 'var(--text-primary)' }}>
              Anular bloque
            </span>
            <button
              type="button"
              onClick={() => setActivePopover(null)}
              aria-label="Cerrar"
              className="ui-btn-ghost grid h-6 w-6 place-items-center"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <p className="mb-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
            No suma como bloque válido, pero registrar el motivo te muestra qué rompe tu atención.
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {(['Interrupción interna', 'Interrupción externa'] as const).map((reason) => (
              <button
                key={reason}
                type="button"
                onClick={() => void handleAnnulWithReason(reason)}
                className="ui-btn-secondary px-3 py-2 text-xs"
              >
                {reason}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ============================================================
          SLIDE-OVER DRAWERS (TASKS, STATS, APPEARANCE, SETTINGS, LINKS)
      ============================================================ */}
      {activeDrawer && (
        <>
          <div
            className="fixed inset-0 z-30 bg-black/45 backdrop-blur-[3px]"
            onClick={() => setActiveDrawer(null)}
          />
          <aside className="ui-shell fixed top-14 right-4 bottom-4 z-40 flex w-[min(390px,calc(100vw-32px))] flex-col overflow-hidden">
            <div
              className="flex items-center justify-between px-5 py-4"
              style={{ borderBottom: '1px solid var(--ui-divider)' }}
            >
              <h2
                className="text-[15px] font-semibold tracking-tight"
                style={{ fontFamily: 'var(--font-body)', color: 'var(--text-primary)' }}
              >
                {activeDrawer === 'tasks'
                  ? 'Tareas y estacionamiento'
                  : activeDrawer === 'stats'
                    ? 'Diagnóstico de foco'
                    : activeDrawer === 'appearance'
                      ? 'Instrumento y acabado'
                      : activeDrawer === 'settings'
                        ? 'Ritmo'
                        : 'Conexiones de la meta'}
              </h2>
              <button
                type="button"
                onClick={() => setActiveDrawer(null)}
                aria-label="Cerrar panel"
                className="ui-btn-ghost grid h-7 w-7 place-items-center"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-5">
              {/* DRAWER 1: TAREAS & PARKING LOT */}
              {activeDrawer === 'tasks' && (
                <>
                  <div className="ui-segmented grid w-full grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setTasksTab('list')}
                      className={`ui-segmented-btn py-1.5 ${tasksTab === 'list' ? 'is-active' : ''}`}
                    >
                      Submetas ({goal.subGoals.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setTasksTab('parking')}
                      className={`ui-segmented-btn py-1.5 ${tasksTab === 'parking' ? 'is-active' : ''}`}
                    >
                      Estacionamiento ({currentInterruptions.length})
                    </button>
                  </div>

                  {tasksTab === 'list' ? (
                    <>
                      <form onSubmit={handleAddTask} className="flex gap-1.5">
                        <input
                          type="text"
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                          placeholder="Nueva tarea o submeta..."
                          className="ui-input flex-1 px-3 py-2 text-xs"
                        />
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={newTaskEst}
                          onChange={(e) => setNewTaskEst(Math.max(1, Number(e.target.value) || 1))}
                          title="Estimación en bloques"
                          className="ui-input w-12 px-2 py-2 text-center font-mono text-xs tabular-nums"
                        />
                        <button
                          type="submit"
                          disabled={busy}
                          aria-label="Agregar tarea"
                          className="ui-btn-primary grid h-9 w-9 shrink-0 place-items-center"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </form>

                      <div className="flex flex-col gap-1.5">
                        {goal.subGoals.length === 0 ? (
                          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                            Agrega submetas aquí o haz clic directamente en la frase bajo el reloj.
                          </p>
                        ) : (
                          goal.subGoals.map((sg) => {
                            const selected = activeSubGoalId === sg.id;
                            const est = taskEstimates[sg.id] ?? 2;
                            return (
                              <div
                                key={sg.id}
                                className="ui-row flex items-center justify-between gap-2.5 px-3 py-2.5"
                                style={
                                  selected
                                    ? {
                                        backgroundColor: 'var(--ui-control)',
                                        boxShadow: 'inset 2.5px 0 0 var(--primary)',
                                      }
                                    : undefined
                                }
                              >
                                <button
                                  type="button"
                                  onClick={() => void onToggleSubGoal(goal.id, sg.id)}
                                  className="grid h-4 w-4 shrink-0 place-items-center rounded-[3px] transition-colors"
                                  style={{
                                    backgroundColor: sg.done ? 'var(--primary)' : 'var(--ui-recessed)',
                                    color: 'var(--primary-fg)',
                                  }}
                                >
                                  {sg.done && <Check className="h-3 w-3 stroke-[3]" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveSubGoalId(sg.id);
                                    setCustomTaskTitle('');
                                  }}
                                  className="flex-1 text-left"
                                >
                                  <div
                                    className="text-xs font-semibold"
                                    style={{
                                      color: sg.done ? 'var(--text-muted)' : 'var(--text-primary)',
                                      textDecoration: sg.done ? 'line-through' : 'none',
                                    }}
                                  >
                                    {sg.title}
                                  </div>
                                  <div className="font-mono text-[10.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                                    Est. {est} bloques
                                  </div>
                                </button>
                                <div className="flex items-center gap-0.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setTaskEstimates((prev) => ({
                                        ...prev,
                                        [sg.id]: Math.max(1, (prev[sg.id] ?? 2) - 1),
                                      }))
                                    }
                                    className="ui-btn-ghost grid h-6 w-6 place-items-center text-xs"
                                  >
                                    −
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setTaskEstimates((prev) => ({
                                        ...prev,
                                        [sg.id]: Math.min(12, (prev[sg.id] ?? 2) + 1),
                                      }))
                                    }
                                    className="ui-btn-ghost grid h-6 w-6 place-items-center text-xs"
                                  >
                                    +
                                  </button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      {currentInterruptions.length === 0 ? (
                        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                          Las ideas o interrupciones que estaciones durante un bloque aparecerán aquí.
                        </p>
                      ) : (
                        currentInterruptions.map((item) => (
                          <div
                            key={item.id}
                            className="ui-row flex items-center justify-between gap-2 px-3 py-2.5"
                          >
                            <div>
                              <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                                {item.note}
                              </div>
                              <div className="font-mono text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                                {item.kind === 'internal' ? 'Interna' : 'Externa'} · {formatMMSS(item.atSec)}
                              </div>
                            </div>
                            <button
                              type="button"
                              disabled={item.promoted}
                              onClick={() => void handlePromoteParkedToSubGoal(item)}
                              className="ui-btn-secondary px-2.5 py-1 text-[11px]"
                            >
                              {item.promoted ? '✓ Agregada' : '+ Submeta'}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  )}
                </>
              )}

              {/* DRAWER 2: DIAGNOSTICS / STATS (REAL SQLITE DATA) */}
              {activeDrawer === 'stats' && (
                <>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="ui-row p-3.5">
                      <div className="ui-overline">Bloques válidos</div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                        {totalValidBlocks}
                      </div>
                    </div>
                    <div className="ui-row p-3.5">
                      <div className="ui-overline">Foco íntegro</div>
                      <div className="mt-1 font-mono text-2xl font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                        {totalFocusMins} m
                      </div>
                    </div>
                  </div>

                  {/* Interruptions ratio */}
                  <div className="ui-row p-3.5">
                    <div className="ui-overline">Interrupciones</div>
                    <div className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {intCount} internas · {extCount} externas
                    </div>
                    <div
                      className="mt-2 flex h-1.5 overflow-hidden rounded-[2px]"
                      style={{ backgroundColor: 'var(--ui-recessed)' }}
                    >
                      <div
                        style={{
                          width: totalInt > 0 ? `${(intCount / totalInt) * 100}%` : '0%',
                          backgroundColor: '#d97706',
                        }}
                      />
                      <div
                        style={{
                          width: totalInt > 0 ? `${(extCount / totalInt) * 100}%` : '0%',
                          backgroundColor: 'var(--primary)',
                        }}
                      />
                    </div>
                  </div>

                  {/* Calibration by task */}
                  {summary && summary.byTask.length > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <div className="ui-overline px-0.5">Estimado vs. Real</div>
                      {summary.byTask.map((t) => (
                        <div key={t.taskTitle} className="ui-row px-3.5 py-2.5">
                          <div className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {t.taskTitle}
                          </div>
                          <div className="mt-1 flex items-center justify-between font-mono text-[11px] tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                            <span>
                              {t.estimatedBlocks ? `Est. ${t.estimatedBlocks} → ` : ''}
                              {t.completedBlocks} válidos
                              {t.annulledBlocks > 0 ? ` · ${t.annulledBlocks} anul.` : ''}
                            </span>
                            <span>{Math.round(t.totalSeconds / 60)} min</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Recent sessions */}
                  <div className="flex flex-col gap-1.5">
                    <div className="ui-overline px-0.5">Historial reciente</div>
                    {sessions.length === 0 ? (
                      <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                        Aún no registraste sesiones de foco en esta meta.
                      </p>
                    ) : (
                      sessions.slice(0, 12).map((s) => (
                        <div key={s.id} className="ui-row flex items-center justify-between gap-2 px-3.5 py-2.5">
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                              {s.outcome === 'completed' ? '✓' : '✕'} {s.taskTitle}
                            </div>
                            <div className="font-mono text-[10.5px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                              {s.mode} · {Math.round(s.actualDurationSec / 60)} min
                              {s.annulReason ? ` · ${s.annulReason}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => void handleDeleteSession(s.id)}
                            className="ui-btn-ghost p-1"
                            title="Eliminar registro"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}

              {/* DRAWER 3: APPEARANCE (3 PHYSICAL INSTRUMENTS + EDITIONS) */}
              {activeDrawer === 'appearance' && (
                <>
                  <div className="space-y-2">
                    <div className="ui-overline px-0.5">Instrumento físico</div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {(
                        [
                          { id: 'flip', name: 'Flip Clock SF-04', desc: 'Placas abatibles 3D con clac mecánico' },
                          { id: 'hourglass', name: 'Reloj de Arena HG-25', desc: 'Arena fina volumétrica y cuenco final' },
                          { id: 'dial', name: 'Dial Mecánico DN-60', desc: 'Estilo Braun táctil con trinquete' },
                        ] as const
                      ).map((inst) => {
                        const active = preferences.focusClockStyle === inst.id;
                        return (
                          <button
                            key={inst.id}
                            type="button"
                            onClick={() => onSetFocusClockStyle(inst.id)}
                            className="ui-row ui-row-interactive px-3.5 py-3 text-left"
                            style={
                              active
                                ? {
                                    backgroundColor: 'var(--ui-control)',
                                    boxShadow: 'inset 2.5px 0 0 var(--primary)',
                                  }
                                : undefined
                            }
                          >
                            <div className="text-[13px] font-semibold">{inst.name}</div>
                            <div className="mt-0.5 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                              {inst.desc}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Per-instrument Material Edition */}
                  {preferences.focusClockStyle === 'flip' && (
                    <>
                      <div className="space-y-2">
                        <div className="ui-overline px-0.5">Acabado del Flip Clock</div>
                        <div className="ui-segmented grid w-full grid-cols-3">
                          {(
                            [
                              { id: 'solari', label: 'Solari' },
                              { id: 'twemco', label: 'Twemco' },
                              { id: 'walnut', label: 'Nogal' },
                            ] as const
                          ).map((ed) => (
                            <button
                              key={ed.id}
                              type="button"
                              onClick={() => onSetFocusFlipEdition(ed.id)}
                              className={`ui-segmented-btn py-1.5 ${
                                preferences.focusFlipEdition === ed.id ? 'is-active' : ''
                              }`}
                            >
                              {ed.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div className="ui-row flex items-center justify-between px-3.5 py-3 text-xs">
                        <span style={{ color: 'var(--text-secondary)' }}>Mostrar solo minutos (MM)</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={flipMinutesOnly}
                          aria-label="Mostrar solo minutos"
                          onClick={() => setFlipMinutesOnly((v) => !v)}
                          className="ui-switch"
                        />
                      </div>
                    </>
                  )}

                  {preferences.focusClockStyle === 'hourglass' && (
                    <div className="space-y-2">
                      <div className="ui-overline px-0.5">Acabado del Reloj de Arena</div>
                      <div className="ui-segmented grid w-full grid-cols-3">
                        {(
                          [
                            { id: 'brass', label: 'Latón' },
                            { id: 'obsidian', label: 'Obsidiana' },
                            { id: 'silver', label: 'Cuarzo' },
                          ] as const
                        ).map((ed) => (
                          <button
                            key={ed.id}
                            type="button"
                            onClick={() => onSetFocusHourglassEdition(ed.id)}
                            className={`ui-segmented-btn py-1.5 ${
                              preferences.focusHourglassEdition === ed.id ? 'is-active' : ''
                            }`}
                          >
                            {ed.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {preferences.focusClockStyle === 'dial' && (
                    <div className="space-y-2">
                      <div className="ui-overline px-0.5">Acabado del Dial Braun</div>
                      <div className="ui-segmented grid w-full grid-cols-3">
                        {(
                          [
                            { id: 'braun-white', label: 'Blanco' },
                            { id: 'graphite', label: 'Grafito' },
                            { id: 'cartografia-ed', label: 'Arena' },
                          ] as const
                        ).map((ed) => (
                          <button
                            key={ed.id}
                            type="button"
                            onClick={() => onSetFocusDialEdition(ed.id)}
                            className={`ui-segmented-btn py-1.5 ${
                              preferences.focusDialEdition === ed.id ? 'is-active' : ''
                            }`}
                          >
                            {ed.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* DRAWER 4: RHYTHM & BEHAVIOR SETTINGS */}
              {activeDrawer === 'settings' && (
                <>
                  <div className="space-y-2">
                    <div className="ui-overline px-0.5">
                      Modo de trabajo {running ? '(bloqueado en marcha)' : ''}
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {FOCUS_MODE_IDS.map((modeId) => {
                        const preset = FOCUS_MODE_PRESETS[modeId];
                        const active = preferences.focusMode === modeId;
                        return (
                          <button
                            key={modeId}
                            type="button"
                            disabled={running}
                            onClick={() => onSetFocusMode(modeId)}
                            className="ui-row ui-row-interactive px-3.5 py-3 text-left disabled:opacity-45"
                            style={
                              active
                                ? {
                                    backgroundColor: 'var(--ui-control)',
                                    boxShadow: 'inset 2.5px 0 0 var(--primary)',
                                  }
                                : undefined
                            }
                          >
                            <div className="text-[13px] font-semibold">{preset.label}</div>
                            <div className="mt-0.5 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                              {preset.description}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="ui-overline px-0.5">Comportamiento</div>
                    <div className="ui-row flex items-center justify-between gap-3 px-3.5 py-3 text-xs">
                      <span style={{ color: 'var(--text-secondary)' }}>Ocultar botones al no mover el mouse</span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={preferences.focusZenAutoHide}
                        aria-label="Ocultar botones automáticamente"
                        onClick={() => onSetFocusZenAutoHide(!preferences.focusZenAutoHide)}
                        className="ui-switch"
                      />
                    </div>
                  </div>
                </>
              )}

              {/* DRAWER 5: GOAL CONNECTIONS */}
              {activeDrawer === 'links' && (
                <GlobalDependenciesBar
                  goal={goal}
                  goals={snapshot.goals}
                  relations={snapshot.relations}
                  busy={busy}
                  onNavigateGoal={(id) => {
                    setActiveDrawer(null);
                    onNavigateGoal(id);
                  }}
                  onCreateGoal={onCreateGoal}
                  onCreateRelation={onCreateRelation}
                  onDeleteRelation={onDeleteRelation}
                />
              )}
            </div>
          </aside>
        </>
      )}

      {/* Fallback Mini Floating Timer if browser blocks PiP */}
      {miniFloatOpen && (
        <div
          className="ui-shell fixed top-14 right-16 z-45 flex items-center gap-3 px-3.5 py-2"
          style={{ boxShadow: 'inset 2.5px 0 0 var(--primary)' }}
          role="status"
        >
          <span className="font-mono text-sm font-bold tabular-nums" style={{ color: 'var(--text-primary)' }}>
            {formattedTime}
          </span>
          <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {isRestPhase ? 'Descanso' : 'Foco'}
          </span>
          <button
            type="button"
            onClick={() => setMiniFloatOpen(false)}
            aria-label="Cerrar ventana flotante"
            className="ui-btn-ghost p-0.5"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Off-screen Canvas + Video for native Picture-in-Picture */}
      <canvas
        ref={pipCanvasRef}
        width={360}
        height={200}
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-[-9999px] h-[200px] w-[360px] opacity-0"
      />
      <video
        ref={pipVideoRef}
        muted
        playsInline
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-[-9999px] h-[200px] w-[360px] opacity-0"
      />
    </div>
  );
}
