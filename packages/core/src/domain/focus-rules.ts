import type {
  FocusModeId,
  FocusSession,
  FocusStatsSummary,
  FocusTaskStats,
} from './entities.js';

export interface FocusModePreset {
  readonly id: FocusModeId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly focusMinutes: number;
  readonly shortRestMinutes: number;
  readonly longRestMinutes: number;
  readonly longRestEvery: number;
  readonly isFlowtime: boolean;
}

export const FOCUS_MODE_PRESETS: Readonly<Record<FocusModeId, FocusModePreset>> = {
  '25-5': {
    id: '25-5',
    label: 'Clásico (25 / 5)',
    shortLabel: '25 / 5',
    description: 'Ideal para arrancar y tareas acotadas · descanso largo 15 m c/4',
    focusMinutes: 25,
    shortRestMinutes: 5,
    longRestMinutes: 15,
    longRestEvery: 4,
    isFlowtime: false,
  },
  '50-10': {
    id: '50-10',
    label: 'Inmersión (50 / 10)',
    shortLabel: '50 / 10',
    description: 'Código o estudio denso · descanso largo 20 m c/4',
    focusMinutes: 50,
    shortRestMinutes: 10,
    longRestMinutes: 20,
    longRestEvery: 4,
    isFlowtime: false,
  },
  '90-20': {
    id: '90-20',
    label: 'Profundo (90 / 20)',
    shortLabel: '90 / 20',
    description: 'Ciclos ultradianos largos · descanso largo 30 m c/4',
    focusMinutes: 90,
    shortRestMinutes: 20,
    longRestMinutes: 30,
    longRestEvery: 4,
    isFlowtime: false,
  },
  flowtime: {
    id: 'flowtime',
    label: 'Flowtime (Libre)',
    shortLabel: 'Flowtime',
    description: 'Sin corte fijo · descanso proporcional (~1/5 del foco real)',
    focusMinutes: 0,
    shortRestMinutes: 5,
    longRestMinutes: 15,
    longRestEvery: 4,
    isFlowtime: true,
  },
};

export const FOCUS_MODE_IDS: readonly FocusModeId[] = [
  '25-5',
  '50-10',
  '90-20',
  'flowtime',
];

/**
 * Computes proportional Flowtime rest minutes (~1/5 of focus time, clamped to 3–30 min).
 */
export function calculateFlowtimeRestMinutes(focusSeconds: number): number {
  const safeSeconds = Math.max(0, focusSeconds);
  const mins = safeSeconds / 60;
  return Math.min(30, Math.max(3, Math.round(mins / 5)));
}

/**
 * Resolves the recommended rest duration in seconds and rest kind after completing a focus block.
 */
export function resolveRestAfterFocusBlock(
  mode: FocusModeId,
  completedBlocksInCycle: number,
  actualFocusSeconds: number,
): { readonly kind: 'short' | 'long' | 'proportional'; readonly durationSec: number } {
  const preset = FOCUS_MODE_PRESETS[mode];
  if (preset.isFlowtime) {
    return {
      kind: 'proportional',
      durationSec: calculateFlowtimeRestMinutes(actualFocusSeconds) * 60,
    };
  }
  const isLong =
    completedBlocksInCycle > 0 && completedBlocksInCycle % preset.longRestEvery === 0;
  return {
    kind: isLong ? 'long' : 'short',
    durationSec: (isLong ? preset.longRestMinutes : preset.shortRestMinutes) * 60,
  };
}

/**
 * Pure aggregation of focus sessions for honest diagnosis (estimated vs actual + interruptions).
 */
export function summarizeFocusSessions(
  sessions: readonly FocusSession[],
): FocusStatsSummary {
  let totalValidBlocks = 0;
  let totalFocusSeconds = 0;
  let totalAnnulledBlocks = 0;
  let internalInterruptions = 0;
  let externalInterruptions = 0;

  const taskMap = new Map<
    string,
    {
      taskTitle: string;
      estimatedBlocks?: number;
      completedBlocks: number;
      annulledBlocks: number;
      totalSeconds: number;
    }
  >();

  for (const session of sessions) {
    for (const intr of session.interruptions) {
      if (intr.kind === 'internal') internalInterruptions += 1;
      else externalInterruptions += 1;
    }

    const key = session.taskTitle.trim().toLowerCase();
    const existing = taskMap.get(key) ?? {
      taskTitle: session.taskTitle,
      estimatedBlocks: session.estimatedBlocks,
      completedBlocks: 0,
      annulledBlocks: 0,
      totalSeconds: 0,
    };
    if (session.estimatedBlocks !== undefined && existing.estimatedBlocks === undefined) {
      existing.estimatedBlocks = session.estimatedBlocks;
    }

    if (session.outcome === 'completed') {
      totalValidBlocks += 1;
      totalFocusSeconds += session.actualDurationSec;
      existing.completedBlocks += 1;
      existing.totalSeconds += session.actualDurationSec;
    } else {
      totalAnnulledBlocks += 1;
      existing.annulledBlocks += 1;
    }

    taskMap.set(key, existing);
  }

  const byTask: FocusTaskStats[] = [...taskMap.values()].sort(
    (a, b) => b.totalSeconds - a.totalSeconds || b.completedBlocks - a.completedBlocks,
  );

  return {
    totalValidBlocks,
    totalFocusSeconds,
    totalAnnulledBlocks,
    internalInterruptions,
    externalInterruptions,
    byTask,
  };
}
