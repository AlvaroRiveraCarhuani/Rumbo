import { useCallback, useState } from 'react';
import type { FocusModeId } from '@rumbo/core';
import type {
  BraunDialEdition,
  FlipClockEdition,
  HourglassEdition,
} from '../modules/focus/focusAudio';
import { MAX_SAVED_TIMES } from '../modules/exercise/stopwatches/timeFormat';
import {
  getCommandById,
  sanitizeShortcutOverrides,
  type CommandId,
} from '../shortcuts/commands';

export type ExerciseWatchStyle = 'moderno' | 'clasico' | 'deportivo';
export type FocusClockStyle = 'flip' | 'hourglass' | 'dial';
export type ScreenBackgroundTarget = 'focus' | 'exercise';

export interface ScreenBackgroundPreferences {
  readonly enabled: boolean;
  /** Whether the themed ambient animations show on this screen. */
  readonly animations: boolean;
  /** How strongly the themed background shows (0–100). */
  readonly opacity: number;
  /** CSS brightness filter for the themed background (50–150 %). */
  readonly brightness: number;
  /** CSS blur filter for the themed background (0–20 px). */
  readonly blur: number;
}

export interface UserPreferences {
  readonly showBlockCheckboxes: boolean;
  /** How much the focused goal layer veils the theme background (0–100). */
  readonly focusBackdrop: number;
  /** Per-screen themed background for the Pomodoro and Stopwatch screens. */
  readonly screenBackground: Readonly<Record<ScreenBackgroundTarget, ScreenBackgroundPreferences>>;
  readonly exerciseWatchStyle: ExerciseWatchStyle;
  readonly exerciseAutoStartClock: boolean;
  readonly exercisePresetsSec: readonly number[];
  readonly exerciseLastPresetSec: number;
  readonly focusClockStyle: FocusClockStyle;
  readonly focusMode: FocusModeId;
  readonly focusZenAutoHide: boolean;
  readonly focusFlipEdition: FlipClockEdition;
  readonly focusHourglassEdition: HourglassEdition;
  readonly focusDialEdition: BraunDialEdition;
  readonly shortcutOverrides: Readonly<Record<string, string | null>>;
}

const STORAGE_KEY = 'rumbo:preferences:v1';
const DEFAULT_FOCUS_BACKDROP = 80;
const DEFAULT_EXERCISE_PRESETS: readonly number[] = [60, 90, 120];
const DEFAULT_SCREEN_BACKGROUND: ScreenBackgroundPreferences = {
  enabled: false,
  animations: true,
  opacity: 100,
  brightness: 100,
  blur: 0,
};

const DEFAULT_PREFERENCES: UserPreferences = {
  showBlockCheckboxes: true,
  focusBackdrop: DEFAULT_FOCUS_BACKDROP,
  screenBackground: {
    focus: DEFAULT_SCREEN_BACKGROUND,
    exercise: DEFAULT_SCREEN_BACKGROUND,
  },
  exerciseWatchStyle: 'moderno',
  exerciseAutoStartClock: false,
  exercisePresetsSec: DEFAULT_EXERCISE_PRESETS,
  exerciseLastPresetSec: 120,
  focusClockStyle: 'flip',
  focusMode: '25-5',
  focusZenAutoHide: true,
  focusFlipEdition: 'solari',
  focusHourglassEdition: 'brass',
  focusDialEdition: 'braun-white',
  shortcutOverrides: {},
};

function clampBackdrop(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return DEFAULT_FOCUS_BACKDROP;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function clampRange(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function parseScreenBackground(value: unknown): ScreenBackgroundPreferences {
  const source = (value && typeof value === 'object' ? value : {}) as Partial<ScreenBackgroundPreferences>;
  return {
    enabled:
      typeof source.enabled === 'boolean'
        ? source.enabled
        : DEFAULT_SCREEN_BACKGROUND.enabled,
    animations:
      typeof source.animations === 'boolean'
        ? source.animations
        : DEFAULT_SCREEN_BACKGROUND.animations,
    opacity: clampRange(source.opacity, 0, 100, DEFAULT_SCREEN_BACKGROUND.opacity),
    brightness: clampRange(source.brightness, 50, 150, DEFAULT_SCREEN_BACKGROUND.brightness),
    blur: clampRange(source.blur, 0, 20, DEFAULT_SCREEN_BACKGROUND.blur),
  };
}

function parseScreenBackgroundMap(
  value: unknown,
): Readonly<Record<ScreenBackgroundTarget, ScreenBackgroundPreferences>> {
  const source = (value && typeof value === 'object' ? value : {}) as Partial<
    Record<ScreenBackgroundTarget, unknown>
  >;
  return {
    focus: parseScreenBackground(source.focus),
    exercise: parseScreenBackground(source.exercise),
  };
}

function clampSeconds(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(99 * 60 + 59, Math.max(5, Math.round(value)));
}

function parseWatchStyle(value: unknown): ExerciseWatchStyle {
  if (value === 'moderno' || value === 'clasico' || value === 'deportivo') return value;
  return DEFAULT_PREFERENCES.exerciseWatchStyle;
}

function parsePresets(value: unknown): readonly number[] {
  if (!Array.isArray(value)) return DEFAULT_EXERCISE_PRESETS;
  // Keep the user's order: presets can be reordered by drag and drop.
  const cleaned: number[] = [];
  for (const item of value) {
    if (typeof item !== 'number' || !Number.isFinite(item)) continue;
    const seconds = clampSeconds(item, 120);
    if (!cleaned.includes(seconds)) cleaned.push(seconds);
  }
  if (cleaned.length === 0) return DEFAULT_EXERCISE_PRESETS;
  return cleaned.slice(0, MAX_SAVED_TIMES);
}

function readStoredPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      showBlockCheckboxes:
        typeof parsed.showBlockCheckboxes === 'boolean'
          ? parsed.showBlockCheckboxes
          : DEFAULT_PREFERENCES.showBlockCheckboxes,
      focusBackdrop: clampBackdrop(parsed.focusBackdrop),
      screenBackground: parseScreenBackgroundMap(parsed.screenBackground),
      exerciseWatchStyle: parseWatchStyle(parsed.exerciseWatchStyle),
      exerciseAutoStartClock:
        typeof parsed.exerciseAutoStartClock === 'boolean'
          ? parsed.exerciseAutoStartClock
          : DEFAULT_PREFERENCES.exerciseAutoStartClock,
      exercisePresetsSec: parsePresets(parsed.exercisePresetsSec),
      exerciseLastPresetSec: clampSeconds(
        parsed.exerciseLastPresetSec,
        DEFAULT_PREFERENCES.exerciseLastPresetSec,
      ),
      focusClockStyle:
        parsed.focusClockStyle === 'flip' ||
        parsed.focusClockStyle === 'hourglass' ||
        parsed.focusClockStyle === 'dial'
          ? parsed.focusClockStyle
          : DEFAULT_PREFERENCES.focusClockStyle,
      focusMode:
        parsed.focusMode === '25-5' ||
        parsed.focusMode === '50-10' ||
        parsed.focusMode === '90-20' ||
        parsed.focusMode === 'flowtime'
          ? parsed.focusMode
          : DEFAULT_PREFERENCES.focusMode,
      focusZenAutoHide:
        typeof parsed.focusZenAutoHide === 'boolean'
          ? parsed.focusZenAutoHide
          : DEFAULT_PREFERENCES.focusZenAutoHide,
      focusFlipEdition:
        parsed.focusFlipEdition === 'solari' ||
        parsed.focusFlipEdition === 'twemco' ||
        parsed.focusFlipEdition === 'walnut'
          ? parsed.focusFlipEdition
          : DEFAULT_PREFERENCES.focusFlipEdition,
      focusHourglassEdition:
        parsed.focusHourglassEdition === 'brass' ||
        parsed.focusHourglassEdition === 'obsidian' ||
        parsed.focusHourglassEdition === 'silver'
          ? parsed.focusHourglassEdition
          : DEFAULT_PREFERENCES.focusHourglassEdition,
      focusDialEdition:
        parsed.focusDialEdition === 'braun-white' ||
        parsed.focusDialEdition === 'graphite' ||
        parsed.focusDialEdition === 'cartografia-ed'
          ? parsed.focusDialEdition
          : DEFAULT_PREFERENCES.focusDialEdition,
      shortcutOverrides: sanitizeShortcutOverrides(parsed.shortcutOverrides),
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function useUserPreferences() {
  const [preferences, setPreferences] = useState<UserPreferences>(readStoredPreferences);

  const persist = useCallback((updater: (prev: UserPreferences) => UserPreferences) => {
    setPreferences((prev) => {
      const next = updater(prev);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota / private mode errors
      }
      return next;
    });
  }, []);

  const setShowBlockCheckboxes = useCallback(
    (value: boolean) => {
      persist((prev) => ({ ...prev, showBlockCheckboxes: value }));
    },
    [persist],
  );

  const toggleShowBlockCheckboxes = useCallback(() => {
    persist((prev) => ({
      ...prev,
      showBlockCheckboxes: !prev.showBlockCheckboxes,
    }));
  }, [persist]);

  const setFocusBackdrop = useCallback(
    (value: number) => {
      persist((prev) => ({ ...prev, focusBackdrop: clampBackdrop(value) }));
    },
    [persist],
  );

  const setScreenBackground = useCallback(
    (target: ScreenBackgroundTarget, patch: Partial<ScreenBackgroundPreferences>) => {
      persist((prev) => ({
        ...prev,
        screenBackground: {
          ...prev.screenBackground,
          [target]: parseScreenBackground({ ...prev.screenBackground[target], ...patch }),
        },
      }));
    },
    [persist],
  );

  const setExerciseWatchStyle = useCallback(
    (style: ExerciseWatchStyle) => {
      persist((prev) => ({ ...prev, exerciseWatchStyle: style }));
    },
    [persist],
  );

  const setExerciseAutoStartClock = useCallback(
    (value: boolean) => {
      persist((prev) => ({ ...prev, exerciseAutoStartClock: value }));
    },
    [persist],
  );

  const setExerciseLastPresetSec = useCallback(
    (seconds: number) => {
      persist((prev) => ({
        ...prev,
        exerciseLastPresetSec: clampSeconds(seconds, prev.exerciseLastPresetSec),
      }));
    },
    [persist],
  );

  const addExercisePreset = useCallback(
    (seconds: number) => {
      const safe = clampSeconds(seconds, 120);
      persist((prev) => {
        if (prev.exercisePresetsSec.includes(safe)) {
          return { ...prev, exerciseLastPresetSec: safe };
        }
        if (prev.exercisePresetsSec.length >= MAX_SAVED_TIMES) return prev;
        return {
          ...prev,
          exercisePresetsSec: [...prev.exercisePresetsSec, safe],
          exerciseLastPresetSec: safe,
        };
      });
    },
    [persist],
  );

  const replaceExercisePreset = useCallback(
    (oldSeconds: number, newSeconds: number) => {
      const safe = clampSeconds(newSeconds, 120);
      persist((prev) => {
        const presets = prev.exercisePresetsSec;
        const oldIndex = presets.indexOf(oldSeconds);
        const safeIndex = presets.indexOf(safe);
        if (oldIndex < 0) {
          if (safeIndex >= 0) return { ...prev, exerciseLastPresetSec: safe };
          if (presets.length >= MAX_SAVED_TIMES) return prev;
          return {
            ...prev,
            exercisePresetsSec: [...presets, safe],
            exerciseLastPresetSec: safe,
          };
        }
        if (oldSeconds === safe) return prev;
        // Replace in place, keeping the position and avoiding duplicates.
        const nextPresets = presets.filter((s) => s !== oldSeconds && s !== safe);
        let insertAt = oldIndex;
        if (safeIndex >= 0 && safeIndex < oldIndex) insertAt -= 1;
        insertAt = Math.max(0, Math.min(insertAt, nextPresets.length));
        nextPresets.splice(insertAt, 0, safe);
        return {
          ...prev,
          exercisePresetsSec: nextPresets,
          exerciseLastPresetSec:
            prev.exerciseLastPresetSec === oldSeconds ? safe : prev.exerciseLastPresetSec,
        };
      });
    },
    [persist],
  );

  const reorderExercisePreset = useCallback(
    (fromIndex: number, toIndex: number) => {
      persist((prev) => {
        const presets = [...prev.exercisePresetsSec];
        if (
          fromIndex < 0 ||
          toIndex < 0 ||
          fromIndex >= presets.length ||
          toIndex >= presets.length ||
          fromIndex === toIndex
        ) {
          return prev;
        }
        const [moved] = presets.splice(fromIndex, 1);
        if (moved === undefined) return prev;
        presets.splice(toIndex, 0, moved);
        return { ...prev, exercisePresetsSec: presets };
      });
    },
    [persist],
  );

  const removeExercisePreset = useCallback(
    (seconds: number) => {
      persist((prev) => {
        if (prev.exercisePresetsSec.length <= 1) return prev;
        const nextPresets = prev.exercisePresetsSec.filter((s) => s !== seconds);
        if (nextPresets.length === 0) return prev;
        return {
          ...prev,
          exercisePresetsSec: nextPresets,
          exerciseLastPresetSec:
            prev.exerciseLastPresetSec === seconds ? nextPresets[0]! : prev.exerciseLastPresetSec,
        };
      });
    },
    [persist],
  );

  const setFocusClockStyle = useCallback(
    (style: FocusClockStyle) => {
      persist((prev) => ({ ...prev, focusClockStyle: style }));
    },
    [persist],
  );

  const setFocusMode = useCallback(
    (mode: FocusModeId) => {
      persist((prev) => ({ ...prev, focusMode: mode }));
    },
    [persist],
  );

  const setFocusZenAutoHide = useCallback(
    (enabled: boolean) => {
      persist((prev) => ({ ...prev, focusZenAutoHide: enabled }));
    },
    [persist],
  );

  const setFocusFlipEdition = useCallback(
    (edition: FlipClockEdition) => {
      persist((prev) => ({ ...prev, focusFlipEdition: edition }));
    },
    [persist],
  );

  const setFocusHourglassEdition = useCallback(
    (edition: HourglassEdition) => {
      persist((prev) => ({ ...prev, focusHourglassEdition: edition }));
    },
    [persist],
  );

  const setFocusDialEdition = useCallback(
    (edition: BraunDialEdition) => {
      persist((prev) => ({ ...prev, focusDialEdition: edition }));
    },
    [persist],
  );

  const setShortcutBinding = useCallback(
    (commandId: CommandId, combo: string | null) => {
      const def = getCommandById(commandId)?.defaultCombo ?? null;
      persist((prev) => {
        const nextOverrides = { ...prev.shortcutOverrides };
        if (combo === def) {
          delete nextOverrides[commandId];
        } else {
          nextOverrides[commandId] = combo;
        }
        return { ...prev, shortcutOverrides: nextOverrides };
      });
    },
    [persist],
  );

  const resetShortcutBinding = useCallback(
    (commandId: CommandId) => {
      persist((prev) => {
        if (!Object.prototype.hasOwnProperty.call(prev.shortcutOverrides, commandId)) {
          return prev;
        }
        const nextOverrides = { ...prev.shortcutOverrides };
        delete nextOverrides[commandId];
        return { ...prev, shortcutOverrides: nextOverrides };
      });
    },
    [persist],
  );

  const resetAllShortcuts = useCallback(() => {
    persist((prev) => ({ ...prev, shortcutOverrides: {} }));
  }, [persist]);

  return {
    preferences,
    setShowBlockCheckboxes,
    toggleShowBlockCheckboxes,
    setFocusBackdrop,
    setScreenBackground,
    setExerciseWatchStyle,
    setExerciseAutoStartClock,
    setExerciseLastPresetSec,
    addExercisePreset,
    replaceExercisePreset,
    reorderExercisePreset,
    removeExercisePreset,
    setFocusClockStyle,
    setFocusMode,
    setFocusZenAutoHide,
    setFocusFlipEdition,
    setFocusHourglassEdition,
    setFocusDialEdition,
    setShortcutBinding,
    resetShortcutBinding,
    resetAllShortcuts,
  };
}
