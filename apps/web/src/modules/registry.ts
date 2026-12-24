import type { Goal, GoalModuleId, GoalPeriodActivity } from '@rumbo/core';

export interface GoalModuleDescriptor {
  readonly id: GoalModuleId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
  readonly formatPeriodActivity: (
    goal: Goal,
    activity?: GoalPeriodActivity,
  ) => string | null;
}

function formatFocusMinutes(totalSeconds: number): string {
  const mins = Math.round(totalSeconds / 60);
  if (mins < 60) return `${mins} min`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem > 0 ? `${hours}h ${rem}m` : `${hours}h`;
}

export const GOAL_MODULE_REGISTRY: readonly GoalModuleDescriptor[] = [
  {
    id: 'generic',
    label: 'Estándar',
    shortLabel: 'Estándar',
    description: 'Workspace general con mapa de pasos, plan semanal, recursos y progreso.',
    formatPeriodActivity(goal, activity) {
      if (activity && activity.totalBlocksCount > 0) {
        return `${activity.completedBlocksCount}/${activity.totalBlocksCount} bloques esta semana`;
      }
      if (goal.subGoals.length > 0) {
        const done = goal.subGoals.filter((s) => s.done).length;
        return `${done}/${goal.subGoals.length} hitos`;
      }
      if (activity && activity.cycleCompletedCount > 0) {
        return `${activity.cycleCompletedCount} ${activity.cycleCompletedCount === 1 ? 'registro' : 'registros'} esta semana`;
      }
      return null;
    },
  },
  {
    id: 'exercise',
    label: 'Ejercicio',
    shortLabel: 'Ejercicio',
    description:
      'Entra directo a entrenar: visor de rutinas multi-foto, vista editorial y cronómetro en foco total.',
    formatPeriodActivity(goal, activity) {
      if (!activity) return null;
      const sessions = Math.max(
        activity.cycleCompletedCount,
        activity.completedBlocksCount,
      );
      if (sessions > 0) {
        const target =
          goal.kind === 'recurring' && goal.targetCount ? `/${goal.targetCount}` : '';
        return `${sessions}${target} ${sessions === 1 && !target ? 'sesión' : 'sesiones'} esta semana`;
      }
      if (activity.progressEntriesCount > 0) {
        return `${activity.progressEntriesCount} ${activity.progressEntriesCount === 1 ? 'registro físico' : 'registros físicos'} esta semana`;
      }
      return null;
    },
  },
  {
    id: 'focus',
    label: 'Foco',
    shortLabel: 'Foco',
    description:
      'Santuario Pomodoro y Flowtime con instrumentos físicos (Flip Clock, Reloj de Arena, Dial Braun), sonido ambiente y diagnóstico de interrupciones.',
    formatPeriodActivity(_goal, activity) {
      if (!activity) return null;
      if (activity.focusCompletedBlocks > 0) {
        const blocksLabel = `${activity.focusCompletedBlocks} ${activity.focusCompletedBlocks === 1 ? 'bloque' : 'bloques'}`;
        if (activity.focusTotalSeconds >= 60) {
          return `${blocksLabel} · ${formatFocusMinutes(activity.focusTotalSeconds)}`;
        }
        return blocksLabel;
      }
      if (activity.focusAnnulledBlocks > 0) {
        return `${activity.focusAnnulledBlocks} ${activity.focusAnnulledBlocks === 1 ? 'bloque anulado' : 'bloques anulados'}`;
      }
      if (activity.cycleCompletedCount > 0) {
        return `${activity.cycleCompletedCount} ${activity.cycleCompletedCount === 1 ? 'ciclo registrado' : 'ciclos registrados'}`;
      }
      return null;
    },
  },
];

export function resolveGoalModuleId(goal: Goal): GoalModuleId {
  return goal.module ?? 'generic';
}

export function getGoalModuleDescriptor(moduleId: GoalModuleId | undefined): GoalModuleDescriptor {
  const id = moduleId ?? 'generic';
  return (
    GOAL_MODULE_REGISTRY.find((entry) => entry.id === id) ?? GOAL_MODULE_REGISTRY[0]!
  );
}

export function formatGoalPeriodActivity(
  goal: Goal,
  activity?: GoalPeriodActivity,
): string | null {
  return getGoalModuleDescriptor(resolveGoalModuleId(goal)).formatPeriodActivity(
    goal,
    activity,
  );
}
