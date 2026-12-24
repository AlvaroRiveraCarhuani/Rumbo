import { useEffect, useRef, type RefObject } from 'react';

interface UseDismissOptions {
  /** Close with Escape. Default: true. */
  readonly escape?: boolean;
  /** Close on clicks outside the layer. Default: true. */
  readonly outside?: boolean;
}

/**
 * Closes a temporary UI layer (menu, popover, dropdown, side panel or modal)
 * when the user clicks outside it or presses Escape.
 *
 * Pass every element that belongs to the layer, including the trigger button,
 * so a click on the trigger only toggles the layer once.
 *
 * Example:
 *   useDismiss(open, () => setOpen(false), [wrapperRef]);
 */
export function useDismiss(
  active: boolean,
  onDismiss: () => void,
  refs: readonly RefObject<HTMLElement | null>[],
  options: UseDismissOptions = {},
): void {
  const onDismissRef = useRef(onDismiss);
  const refsRef = useRef(refs);
  const escape = options.escape ?? true;
  const outside = options.outside ?? true;

  useEffect(() => {
    onDismissRef.current = onDismiss;
    refsRef.current = refs;
  });

  useEffect(() => {
    if (!active) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      const inside = refsRef.current.some((ref) => ref.current?.contains(target));
      if (!inside) onDismissRef.current();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onDismissRef.current();
    };

    if (outside) document.addEventListener('pointerdown', handlePointerDown, true);
    if (escape) window.addEventListener('keydown', handleKeyDown);
    return () => {
      if (outside) document.removeEventListener('pointerdown', handlePointerDown, true);
      if (escape) window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, escape, outside]);
}
