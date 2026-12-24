import { useEffect, useRef } from 'react';

/**
 * Steady clock loop for timers.
 * Runs the callback on every animation frame while the page is visible, on a
 * timer interval (so it keeps advancing in a hidden tab) and right when the
 * tab becomes visible again.
 */
export function useSteadyLoop(active: boolean, onTick: () => void, intervalMs = 500): void {
  const onTickRef = useRef(onTick);

  useEffect(() => {
    onTickRef.current = onTick;
  });

  useEffect(() => {
    if (!active) return;
    let rafId = 0;

    const run = () => onTickRef.current();

    const frame = () => {
      run();
      rafId = window.requestAnimationFrame(frame);
    };

    const handleVisibility = () => {
      if (!document.hidden) run();
    };

    rafId = window.requestAnimationFrame(frame);
    const intervalId = window.setInterval(run, intervalMs);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [active, intervalMs]);
}
