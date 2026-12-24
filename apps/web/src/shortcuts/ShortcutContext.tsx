import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  SCOPE_PRIORITY,
  SHORTCUT_COMMANDS,
  findConflicts,
  formatComboLabel,
  getCommandById,
  isEditableTarget,
  isMacPlatform,
  normalizeKeyboardEvent,
  resolveEffectiveBindings,
  type CommandId,
  type ShortcutCommand,
  type ShortcutScope,
} from './commands';

export interface ShortcutContextValue {
  readonly isMac: boolean;
  readonly overrides: Readonly<Record<string, string | null>>;
  readonly effectiveBindings: Readonly<Record<CommandId, string | null>>;
  readonly isRecording: boolean;
  readonly setRecording: (recording: boolean) => void;
  readonly setBinding: (commandId: CommandId, combo: string | null) => void;
  readonly resetBinding: (commandId: CommandId) => void;
  readonly resetAllBindings: () => void;
  readonly getConflicts: (commandId: CommandId, combo: string | null) => readonly ShortcutCommand[];
  readonly getLabel: (commandId: CommandId) => string | null;
  readonly registerHandler: (commandId: CommandId, handler: () => void) => () => void;
  readonly acquireScope: (scope: ShortcutScope) => () => void;
  readonly acquireModalBlock: () => () => void;
}

const ShortcutContext = createContext<ShortcutContextValue | null>(null);

interface ShortcutProviderProps {
  readonly overrides: Readonly<Record<string, string | null>>;
  readonly onSetBinding: (commandId: CommandId, combo: string | null) => void;
  readonly onResetBinding: (commandId: CommandId) => void;
  readonly onResetAllBindings: () => void;
  readonly children: ReactNode;
}

export function ShortcutProvider({
  overrides,
  onSetBinding,
  onResetBinding,
  onResetAllBindings,
  children,
}: ShortcutProviderProps) {
  const isMac = useMemo(() => isMacPlatform(), []);
  const effectiveBindings = useMemo(
    () => resolveEffectiveBindings(overrides),
    [overrides],
  );

  const [isRecording, setIsRecording] = useState(false);
  const recordingRef = useRef(false);
  const setRecording = useCallback((recording: boolean) => {
    recordingRef.current = recording;
    setIsRecording(recording);
  }, []);

  // Mutable registries keep the single window keydown listener stable across renders.
  const handlersRef = useRef<Map<CommandId, () => void>>(new Map());
  const scopeCountsRef = useRef<Map<ShortcutScope, number>>(new Map([['global', 1]]));
  const modalBlockCountRef = useRef(0);
  const bindingsRef = useRef(effectiveBindings);
  bindingsRef.current = effectiveBindings;

  const registerHandler = useCallback((commandId: CommandId, handler: () => void) => {
    const map = handlersRef.current;
    map.set(commandId, handler);
    return () => {
      if (map.get(commandId) === handler) {
        map.delete(commandId);
      }
    };
  }, []);

  const acquireScope = useCallback((scope: ShortcutScope) => {
    const counts = scopeCountsRef.current;
    counts.set(scope, (counts.get(scope) ?? 0) + 1);
    return () => {
      const next = (counts.get(scope) ?? 1) - 1;
      if (next <= 0 && scope !== 'global') {
        counts.delete(scope);
      } else {
        counts.set(scope, Math.max(scope === 'global' ? 1 : 0, next));
      }
    };
  }, []);

  const acquireModalBlock = useCallback(() => {
    modalBlockCountRef.current += 1;
    return () => {
      modalBlockCountRef.current = Math.max(0, modalBlockCountRef.current - 1);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (recordingRef.current) return;
      if (event.defaultPrevented) return;

      const combo = normalizeKeyboardEvent(event, isMac);
      if (!combo) return;

      const inInput = isEditableTarget(event.target);
      const modalBlocked = modalBlockCountRef.current > 0;
      const currentBindings = bindingsRef.current;

      for (const scope of SCOPE_PRIORITY) {
        const activeCount = scopeCountsRef.current.get(scope) ?? 0;
        if (activeCount <= 0) continue;

        for (const cmd of SHORTCUT_COMMANDS) {
          if (cmd.scope !== scope) continue;
          if (modalBlocked && !cmd.allowInModal) continue;
          if (inInput && !cmd.allowInInput) continue;
          if (currentBindings[cmd.id] !== combo) continue;

          const handler = handlersRef.current.get(cmd.id);
          if (!handler) continue;

          event.preventDefault();
          handler();
          return;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isMac]);

  const getConflicts = useCallback(
    (commandId: CommandId, combo: string | null) =>
      findConflicts(commandId, combo, effectiveBindings),
    [effectiveBindings],
  );

  const getLabel = useCallback(
    (commandId: CommandId) => formatComboLabel(effectiveBindings[commandId], isMac),
    [effectiveBindings, isMac],
  );

  const value = useMemo<ShortcutContextValue>(
    () => ({
      isMac,
      overrides,
      effectiveBindings,
      isRecording,
      setRecording,
      setBinding: onSetBinding,
      resetBinding: onResetBinding,
      resetAllBindings: onResetAllBindings,
      getConflicts,
      getLabel,
      registerHandler,
      acquireScope,
      acquireModalBlock,
    }),
    [
      isMac,
      overrides,
      effectiveBindings,
      isRecording,
      setRecording,
      onSetBinding,
      onResetBinding,
      onResetAllBindings,
      getConflicts,
      getLabel,
      registerHandler,
      acquireScope,
      acquireModalBlock,
    ],
  );

  return <ShortcutContext.Provider value={value}>{children}</ShortcutContext.Provider>;
}

export function useShortcutsContext(): ShortcutContextValue {
  const ctx = useContext(ShortcutContext);
  if (!ctx) {
    throw new Error('useShortcutsContext must be used within a ShortcutProvider');
  }
  return ctx;
}

/**
 * Registers the active handler for a command ID while mounted and `enabled`.
 * Uses a ref internally so callers can pass inline closures safely.
 */
export function useShortcutCommand(
  commandId: CommandId,
  handler: () => void,
  enabled = true,
): void {
  const { registerHandler } = useShortcutsContext();
  const handlerRef = useRef(handler);

  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    if (!enabled) return;
    return registerHandler(commandId, () => handlerRef.current());
  }, [commandId, enabled, registerHandler]);
}

/**
 * Marks a UI scope active in the shortcut priority stack while `active` is true.
 */
export function useShortcutScope(scope: ShortcutScope, active = true): void {
  const { acquireScope } = useShortcutsContext();

  useEffect(() => {
    if (!active) return;
    return acquireScope(scope);
  }, [scope, active, acquireScope]);
}

/**
 * Blocks underlying shortcuts (except commands marked `allowInModal`) while a
 * modal, gallery, or lightbox layer is open.
 */
export function useShortcutModalBlocker(active: boolean): void {
  const { acquireModalBlock } = useShortcutsContext();

  useEffect(() => {
    if (!active) return;
    return acquireModalBlock();
  }, [active, acquireModalBlock]);
}

/**
 * Returns the formatted shortcut label for a command (e.g. `Espacio` or `Ctrl + ,`),
 * or `null` if unassigned.
 */
export function useShortcutLabel(commandId: CommandId): string | null {
  const { getLabel } = useShortcutsContext();
  return getLabel(commandId);
}

/**
 * Formats a tooltip title with its live shortcut when assigned.
 */
export function useShortcutTitle(baseTitle: string, commandId: CommandId): string {
  const label = useShortcutLabel(commandId);
  const cmd = getCommandById(commandId);
  const fallbackTitle = baseTitle || cmd?.label || '';
  return label ? `${fallbackTitle} (${label})` : fallbackTitle;
}
