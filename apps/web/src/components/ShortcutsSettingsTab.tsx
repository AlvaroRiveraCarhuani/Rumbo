import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, RotateCcw, Search, X } from 'lucide-react';
import {
  SCOPE_META,
  SHORTCUT_COMMANDS,
  formatComboLabel,
  formatComboParts,
  isReservedBrowserCombo,
  normalizeKeyboardEvent,
  type CommandId,
  type ShortcutCommand,
  type ShortcutScope,
} from '../shortcuts/commands';
import { useShortcutsContext } from '../shortcuts/ShortcutContext';

const UI_SCOPE_ORDER: readonly ShortcutScope[] = [
  'global',
  'graph',
  'workspace',
  'exercise',
  'stopwatch',
  'focus',
];

interface PendingConflict {
  readonly commandId: CommandId;
  readonly combo: string;
  readonly conflicts: readonly ShortcutCommand[];
}

export function ShortcutsSettingsTab() {
  const {
    isMac,
    overrides,
    effectiveBindings,
    setRecording,
    setBinding,
    resetBinding,
    resetAllBindings,
    getConflicts,
  } = useShortcutsContext();

  const [query, setQuery] = useState('');
  const [recordingId, setRecordingId] = useState<CommandId | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingConflict, setPendingConflict] = useState<PendingConflict | null>(null);

  const stopRecording = useCallback(() => {
    setRecordingId(null);
    setRecording(false);
  }, [setRecording]);

  const startRecording = useCallback(
    (commandId: CommandId) => {
      setErrorMsg(null);
      setPendingConflict(null);
      setRecordingId(commandId);
      setRecording(true);
    },
    [setRecording],
  );

  // Ensure global dispatcher never stays paused if the tab unmounts mid-recording.
  useEffect(() => {
    return () => {
      setRecording(false);
    };
  }, [setRecording]);

  useEffect(() => {
    if (!recordingId) return;

    const handleCapture = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();

      if (event.key === 'Escape') {
        setErrorMsg(null);
        stopRecording();
        return;
      }

      const combo = normalizeKeyboardEvent(event, isMac);
      if (!combo) return;

      if (isReservedBrowserCombo(combo)) {
        const label = formatComboLabel(combo, isMac) ?? combo;
        setErrorMsg(`«${label}» está reservado por el navegador. Probá otra combinación.`);
        return;
      }

      const conflicts = getConflicts(recordingId, combo);
      if (conflicts.length > 0) {
        setErrorMsg(null);
        setPendingConflict({ commandId: recordingId, combo, conflicts });
        stopRecording();
        return;
      }

      setErrorMsg(null);
      setPendingConflict(null);
      setBinding(recordingId, combo);
      stopRecording();
    };

    window.addEventListener('keydown', handleCapture, true);
    return () => window.removeEventListener('keydown', handleCapture, true);
  }, [recordingId, isMac, getConflicts, setBinding, stopRecording]);

  const hasOverrides = Object.keys(overrides).length > 0;
  const normalizedQuery = query.trim().toLowerCase();

  const groupedCommands = useMemo(() => {
    return UI_SCOPE_ORDER.map((scope) => {
      const items = SHORTCUT_COMMANDS.filter((cmd) => {
        if (cmd.scope !== scope) return false;
        if (!normalizedQuery) return true;
        const bindingLabel = formatComboLabel(effectiveBindings[cmd.id], isMac) ?? '';
        return (
          cmd.label.toLowerCase().includes(normalizedQuery) ||
          cmd.description.toLowerCase().includes(normalizedQuery) ||
          bindingLabel.toLowerCase().includes(normalizedQuery)
        );
      });
      return { scope, items };
    }).filter((group) => group.items.length > 0);
  }, [effectiveBindings, isMac, normalizedQuery]);

  const handleResolveConflictByReplacing = () => {
    if (!pendingConflict) return;
    for (const conflict of pendingConflict.conflicts) {
      setBinding(conflict.id, null);
    }
    setBinding(pendingConflict.commandId, pendingConflict.combo);
    setPendingConflict(null);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar: recessed tone search + secondary reset */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar acción o tecla..."
            className="ui-input w-full py-2 pr-7 pl-8 text-xs"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
              className="ui-btn-ghost absolute top-1/2 right-1.5 -translate-y-1/2 p-1"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={!hasOverrides}
          onClick={() => {
            stopRecording();
            setErrorMsg(null);
            setPendingConflict(null);
            resetAllBindings();
          }}
          className="ui-btn-secondary inline-flex items-center gap-1.5 px-3 py-2 text-xs"
        >
          <RotateCcw className="h-3 w-3" />
          Restaurar todo
        </button>
      </div>

      <p className="text-[11.5px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
        Hacé clic en una tecla para cambiarla. Podés reutilizar la misma tecla en pantallas distintas (por ejemplo,{' '}
        <span className="font-semibold" style={{ color: 'var(--text-secondary)' }}>
          Espacio
        </span>{' '}
        en Ejercicio y en Foco).
      </p>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-[6px] px-3.5 py-2.5 text-xs font-medium"
          style={{
            backgroundColor: 'var(--status-conflict-bg, rgba(220,38,38,0.12))',
            color: 'var(--status-conflict, #dc2626)',
          }}
        >
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            {errorMsg}
          </span>
          <button
            type="button"
            onClick={() => setErrorMsg(null)}
            aria-label="Cerrar aviso"
            className="ui-btn-ghost p-1"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {pendingConflict && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-[6px] px-3.5 py-3 text-xs"
          style={{
            backgroundColor: 'var(--status-risk-bg, rgba(217,119,6,0.14))',
            color: 'var(--text-primary)',
          }}
        >
          <div className="min-w-0 flex-1">
            <span className="font-semibold">Conflicto de atajo: </span>
            <span style={{ color: 'var(--text-secondary)' }}>
              «{formatComboLabel(pendingConflict.combo, isMac)}» ya está asignado a{' '}
              <strong style={{ color: 'var(--text-primary)' }}>
                {pendingConflict.conflicts.map((c) => c.label).join(', ')}
              </strong>
              .
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPendingConflict(null)}
              className="ui-btn-ghost px-2.5 py-1 text-[11.5px]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleResolveConflictByReplacing}
              className="ui-btn-primary px-3 py-1 text-[11.5px]"
            >
              Reemplazar
            </button>
          </div>
        </div>
      )}

      {/* Scoped command groups */}
      {groupedCommands.length === 0 ? (
        <div
          className="ui-row p-6 text-center text-xs"
          style={{ color: 'var(--text-muted)' }}
        >
          No hay comandos que coincidan con «{query}».
        </div>
      ) : (
        <div className="space-y-5">
          {groupedCommands.map(({ scope, items }) => (
            <div key={scope} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2 px-0.5">
                <span className="ui-overline">{SCOPE_META[scope].title}</span>
                <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {SCOPE_META[scope].subtitle}
                </span>
              </div>

              <div className="space-y-1.5">
                {items.map((cmd) => {
                  const combo = effectiveBindings[cmd.id];
                  const isRecordingThis = recordingId === cmd.id;
                  const isCustomized = Object.prototype.hasOwnProperty.call(overrides, cmd.id);
                  const parts = combo ? formatComboParts(combo, isMac) : [];

                  return (
                    <div
                      key={cmd.id}
                      className="ui-row flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[12.5px] font-semibold">{cmd.label}</div>
                        <div className="text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                          {cmd.description}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {isRecordingThis ? (
                          <button
                            type="button"
                            onClick={stopRecording}
                            aria-live="polite"
                            className="animate-pulse rounded-[5px] px-2.5 py-1 text-[11px] font-semibold"
                            style={{
                              backgroundColor: 'var(--primary-soft)',
                              color: 'var(--primary)',
                            }}
                          >
                            Presioná una tecla… (Esc cancela)
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startRecording(cmd.id)}
                            title="Cambiar atajo"
                            className="ui-btn-ghost inline-flex items-center gap-1 px-1.5 py-1 text-[11px]"
                          >
                            {parts.length > 0 ? (
                              parts.map((part, idx) => (
                                <span key={`${part}-${idx}`} className="inline-flex items-center gap-1">
                                  {idx > 0 && (
                                    <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                                      +
                                    </span>
                                  )}
                                  <kbd className="ui-kbd">{part}</kbd>
                                </span>
                              ))
                            ) : (
                              <span className="px-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                                Sin asignar
                              </span>
                            )}
                          </button>
                        )}

                        {combo !== null && !isRecordingThis && (
                          <button
                            type="button"
                            onClick={() => {
                              setPendingConflict(null);
                              setBinding(cmd.id, null);
                            }}
                            title="Quitar atajo"
                            aria-label={`Quitar atajo de ${cmd.label}`}
                            className="ui-btn-ghost p-1"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {isCustomized && !isRecordingThis && (
                          <button
                            type="button"
                            onClick={() => {
                              setPendingConflict(null);
                              resetBinding(cmd.id);
                            }}
                            title="Restaurar valor por defecto"
                            aria-label={`Restaurar atajo de ${cmd.label}`}
                            className="ui-btn-ghost p-1"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
