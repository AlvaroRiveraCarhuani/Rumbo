import { useCallback, useEffect, useRef, useState } from 'react';
import { useSteadyLoop } from '../../../hooks/use-steady-loop';
import { stopwatchSound } from './soundEngine';

export type StopwatchMode = 'countdown' | 'stopwatch' | 'interval';
export type StopwatchStatus = 'idle' | 'running' | 'paused' | 'finished';

export const MIN_SECONDS = 5;
export const MAX_SECONDS = 99 * 60 + 59;

export interface LapRecord {
  readonly index: number;
  readonly totalMs: number;
  readonly deltaMs: number;
}

export interface StopwatchSnapshot {
  readonly mode: StopwatchMode;
  readonly status: StopwatchStatus;
  readonly displayMs: number;
  readonly totalTargetMs: number;
  readonly countdownDurationMs: number;
  readonly intervalWorkMs: number;
  readonly intervalRestMs: number;
  readonly intervalTotalSets: number;
  readonly intervalCurrentSet: number;
  readonly intervalPhase: 'work' | 'rest';
  readonly laps: readonly LapRecord[];
  /** Increments each time a countdown or interval routine finishes. */
  readonly finishAlertId: number;
}

interface UseStopwatchEngineOptions {
  readonly initialSeconds: number;
  readonly autoStart: boolean;
  readonly active: boolean;
}

export function formatStopwatchParts(ms: number): {
  readonly mm: string;
  readonly ss: string;
  readonly cs: string;
} {
  const safe = Math.max(0, ms);
  const totalCentis = Math.floor(safe / 10);
  const cs = totalCentis % 100;
  const totalSecs = Math.floor(totalCentis / 100);
  const ss = totalSecs % 60;
  const mm = Math.floor(totalSecs / 60);
  return {
    mm: String(mm).padStart(2, '0'),
    ss: String(ss).padStart(2, '0'),
    cs: String(cs).padStart(2, '0'),
  };
}

export function useStopwatchEngine({
  initialSeconds,
  autoStart,
  active,
}: UseStopwatchEngineOptions) {
  const stateRef = useRef({
    mode: 'countdown' as StopwatchMode,
    status: 'idle' as StopwatchStatus,
    startedAt: 0,
    accumulatedMs: 0,
    countdownDurationMs: Math.max(MIN_SECONDS, initialSeconds) * 1000,
    intervalWorkMs: 45_000,
    intervalRestMs: 60_000,
    intervalTotalSets: 3,
    intervalCurrentSet: 1,
    intervalPhase: 'work' as 'work' | 'rest',
    laps: [] as LapRecord[],
    lastWholeSecond: -1,
    lastTickSecond: -1,
    lastFifthTick: -1,
    lastStepAt: 0,
    finishAlertId: 0,
  });

  const computeSnapshot = useCallback((now = Date.now()): StopwatchSnapshot => {
    const s = stateRef.current;
    const elapsed =
      s.status === 'running' ? s.accumulatedMs + (now - s.startedAt) : s.accumulatedMs;
    let totalTargetMs = s.countdownDurationMs;
    let displayMs = elapsed;
    if (s.mode === 'countdown') {
      totalTargetMs = s.countdownDurationMs;
      displayMs = Math.max(0, s.countdownDurationMs - elapsed);
    } else if (s.mode === 'interval') {
      totalTargetMs = s.intervalPhase === 'work' ? s.intervalWorkMs : s.intervalRestMs;
      displayMs = Math.max(0, totalTargetMs - elapsed);
    }
    return {
      mode: s.mode,
      status: s.status,
      displayMs,
      totalTargetMs,
      countdownDurationMs: s.countdownDurationMs,
      intervalWorkMs: s.intervalWorkMs,
      intervalRestMs: s.intervalRestMs,
      intervalTotalSets: s.intervalTotalSets,
      intervalCurrentSet: s.intervalCurrentSet,
      intervalPhase: s.intervalPhase,
      laps: s.laps,
      finishAlertId: s.finishAlertId,
    };
  }, []);

  const [snap, setSnap] = useState<StopwatchSnapshot>(() => computeSnapshot());

  const syncNow = useCallback(() => {
    setSnap(computeSnapshot());
  }, [computeSnapshot]);

  const start = useCallback(() => {
    const s = stateRef.current;
    if (s.status === 'finished') {
      s.accumulatedMs = 0;
      s.intervalCurrentSet = 1;
      s.intervalPhase = 'work';
      s.lastWholeSecond = -1;
    }
    stopwatchSound.stopAlarm();
    // Unlock audio inside the click/key press that starts the timer.
    stopwatchSound.prime();
    s.status = 'running';
    s.startedAt = Date.now();
    s.lastStepAt = s.startedAt;
    s.lastTickSecond = Math.floor(s.accumulatedMs / 1000);
    s.lastFifthTick = -1;
    syncNow();
  }, [syncNow]);

  const pause = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'running') return;
    s.accumulatedMs += Date.now() - s.startedAt;
    s.status = 'paused';
    syncNow();
  }, [syncNow]);

  const toggle = useCallback(() => {
    if (stateRef.current.status === 'running') {
      pause();
    } else {
      start();
    }
  }, [pause, start]);

  const reset = useCallback(
    (withSound = false) => {
      const s = stateRef.current;
      if (withSound) stopwatchSound.stopAlarm();
      s.status = 'idle';
      s.startedAt = 0;
      s.accumulatedMs = 0;
      s.laps = [];
      s.intervalCurrentSet = 1;
      s.intervalPhase = 'work';
      s.lastWholeSecond = -1;
      s.lastTickSecond = -1;
      s.lastFifthTick = -1;
      s.lastStepAt = 0;
      syncNow();
    },
    [syncNow],
  );

  const setMode = useCallback(
    (nextMode: StopwatchMode) => {
      if (stateRef.current.mode === nextMode) return;
      stateRef.current.mode = nextMode;
      reset(true);
    },
    [reset],
  );

  const setCountdownSeconds = useCallback(
    (seconds: number, shouldStart = false) => {
      const safe = Math.min(MAX_SECONDS, Math.max(MIN_SECONDS, Math.round(seconds)));
      stateRef.current.mode = 'countdown';
      stateRef.current.countdownDurationMs = safe * 1000;
      reset(true);
      if (shouldStart) start();
    },
    [reset, start],
  );

  const adjustCountdown = useCallback(
    (deltaSec: number) => {
      const s = stateRef.current;
      if (s.mode !== 'countdown') return;
      const now = Date.now();
      const currentElapsed =
        s.status === 'running' ? s.accumulatedMs + (now - s.startedAt) : s.accumulatedMs;
      const currentRemaining = Math.max(0, s.countdownDurationMs - currentElapsed);
      const nextRemaining = Math.min(
        MAX_SECONDS * 1000,
        Math.max(MIN_SECONDS * 1000, currentRemaining + deltaSec * 1000),
      );
      s.countdownDurationMs = Math.max(s.countdownDurationMs, nextRemaining);
      s.accumulatedMs = s.countdownDurationMs - nextRemaining;
      if (s.status === 'running') s.startedAt = now;
      if (s.status === 'finished') s.status = 'paused';
      syncNow();
    },
    [syncNow],
  );

  const recordLap = useCallback(() => {
    const s = stateRef.current;
    if (s.mode !== 'stopwatch' || s.status !== 'running') return;
    const totalMs = s.accumulatedMs + (Date.now() - s.startedAt);
    const prevTotal = s.laps.length > 0 ? s.laps[s.laps.length - 1]!.totalMs : 0;
    s.laps = [
      ...s.laps,
      { index: s.laps.length + 1, totalMs, deltaMs: totalMs - prevTotal },
    ];
    syncNow();
  }, [syncNow]);

  const updateInterval = useCallback(
    (patch: { workSec?: number; restSec?: number; sets?: number }) => {
      const s = stateRef.current;
      if (patch.workSec !== undefined) {
        s.intervalWorkMs = Math.min(600, Math.max(5, patch.workSec)) * 1000;
      }
      if (patch.restSec !== undefined) {
        s.intervalRestMs = Math.min(600, Math.max(5, patch.restSec)) * 1000;
      }
      if (patch.sets !== undefined) {
        s.intervalTotalSets = Math.min(20, Math.max(1, patch.sets));
      }
      reset(false);
    },
    [reset],
  );

  const clearFinishAlert = useCallback(() => {
    stopwatchSound.stopAlarm();
  }, []);

  // Reset when takeover opens with new initialSeconds
  useEffect(() => {
    if (!active) {
      reset(false);
      return;
    }
    stateRef.current.mode = 'countdown';
    stateRef.current.countdownDurationMs = Math.max(MIN_SECONDS, initialSeconds) * 1000;
    reset(false);
    if (autoStart) start();
  }, [active, initialSeconds, autoStart, reset, start]);

  // Shared steady loop (rAF + interval + visibility) so the timer keeps
  // running and the alarm rings on time even when the tab is hidden.
  const step = useCallback(() => {
    const s = stateRef.current;
    if (s.status !== 'running') return;

    const triggerFinish = (withSound: boolean) => {
      s.finishAlertId += 1;
      if (!withSound) return;
      stopwatchSound.playFinishAlarm();
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate([180, 90, 180]);
      }
    };
      const now = Date.now();
      const gap = s.lastStepAt > 0 ? now - s.lastStepAt : 0;
      s.lastStepAt = now;
      // If the machine slept or the tab was frozen for a long time, finish
      // silently instead of blasting the alarm when the user comes back.
      const allowSound = gap < 3000;
      const elapsed = s.accumulatedMs + (now - s.startedAt);

      // Tick sound for stopwatch and timers
      const tickSettings = stopwatchSound.getSnapshot();
      if (allowSound) {
        if (tickSettings.tickPreset === 'escapement') {
          const fifth = Math.floor(elapsed / 200);
          if (fifth !== s.lastFifthTick && fifth > 0) {
            s.lastFifthTick = fifth;
            stopwatchSound.playTick(fifth % 5 === 0);
          }
        } else if (tickSettings.tickPreset !== 'none') {
          const secIndex = Math.floor(elapsed / 1000);
          if (secIndex !== s.lastTickSecond && secIndex > 0) {
            s.lastTickSecond = secIndex;
            stopwatchSound.playTick(true);
          }
        }
      } else if (tickSettings.tickPreset === 'escapement') {
        s.lastFifthTick = Math.floor(elapsed / 200);
      } else {
        s.lastTickSecond = Math.floor(elapsed / 1000);
      }

      if (s.mode === 'countdown') {
        const remaining = s.countdownDurationMs - elapsed;
        const wholeSec = Math.ceil(remaining / 1000);
        if (wholeSec !== s.lastWholeSecond) {
          s.lastWholeSecond = wholeSec;
          if (allowSound && wholeSec > 0 && wholeSec <= 3) {
            stopwatchSound.playCountdownBeep();
          }
        }
        if (remaining <= 0) {
          s.status = 'finished';
          s.accumulatedMs = s.countdownDurationMs;
          triggerFinish(allowSound);
        }
      } else if (s.mode === 'interval') {
        const target = s.intervalPhase === 'work' ? s.intervalWorkMs : s.intervalRestMs;
        const remaining = target - elapsed;
        const wholeSec = Math.ceil(remaining / 1000);
        if (wholeSec !== s.lastWholeSecond) {
          s.lastWholeSecond = wholeSec;
          if (allowSound && wholeSec > 0 && wholeSec <= 3) {
            stopwatchSound.playCountdownBeep();
          }
        }
        if (remaining <= 0) {
          if (s.intervalPhase === 'work') {
            if (s.intervalCurrentSet >= s.intervalTotalSets) {
              s.status = 'finished';
              s.accumulatedMs = target;
              triggerFinish(allowSound);
            } else {
              s.intervalPhase = 'rest';
              s.accumulatedMs = 0;
              s.startedAt = now;
              s.lastWholeSecond = -1;
              s.lastTickSecond = 0;
              s.lastFifthTick = -1;
              if (allowSound) stopwatchSound.playPhaseSwitch('rest');
            }
          } else {
            s.intervalPhase = 'work';
            s.intervalCurrentSet += 1;
            s.accumulatedMs = 0;
            s.startedAt = now;
            s.lastWholeSecond = -1;
            s.lastTickSecond = 0;
            s.lastFifthTick = -1;
            if (allowSound) stopwatchSound.playPhaseSwitch('work');
          }
        }
      }

    setSnap(computeSnapshot(now));
  }, [computeSnapshot]);

  useSteadyLoop(active, step, 500);

  return {
    snap,
    start,
    pause,
    toggle,
    reset,
    setMode,
    setCountdownSeconds,
    adjustCountdown,
    recordLap,
    updateInterval,
    clearFinishAlert,
  };
}
