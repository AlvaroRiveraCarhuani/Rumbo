import { useEffect, useRef, useState, type DragEvent } from 'react';
import { Minus, Pencil, Plus, Trash2, X } from 'lucide-react';
import { MAX_SECONDS } from './useStopwatchEngine';
import {
  formatPreset,
  MAX_SAVED_TIMES,
  normalizeTimeFields,
  parseCustomTime,
} from './timeFormat';

export { formatPreset, parseCustomTime };

interface TimeAdjusterProps {
  readonly presets: readonly number[];
  readonly activeSeconds: number;
  readonly editing: boolean;
  readonly onEditingChange: (open: boolean) => void;
  readonly onDraftChange: (seconds: number | null) => void;
  readonly onApply: (seconds: number) => void;
  readonly onSave: (seconds: number, replaceSeconds?: number) => void;
  readonly onRemove: (seconds: number) => void;
  readonly onReorder: (fromIndex: number, toIndex: number) => void;
}

export function TimeAdjuster({
  presets,
  activeSeconds,
  editing,
  onEditingChange,
  onDraftChange,
  onApply,
  onSave,
  onRemove,
  onReorder,
}: TimeAdjusterProps) {
  const [min, setMin] = useState('0');
  const [sec, setSec] = useState('00');
  const [editTarget, setEditTarget] = useState<number | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [overIndex, setOverIndex] = useState<number | null>(null);
  const minInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!editing) {
      setEditTarget(null);
      onDraftChange(null);
      return;
    }
    const base = editTarget ?? activeSeconds;
    setMin(String(Math.floor(base / 60)));
    setSec(String(base % 60));
    const timer = window.setTimeout(() => {
      minInputRef.current?.focus();
      minInputRef.current?.select();
    }, 40);
    return () => window.clearTimeout(timer);
  }, [editing, editTarget, activeSeconds, onDraftChange]);

  const parsed = parseCustomTime(min, sec);

  useEffect(() => {
    if (!editing) return;
    onDraftChange(parsed.seconds);
  }, [editing, parsed.seconds, onDraftChange]);

  const step = (field: 'min' | 'sec', delta: number) => {
    if (field === 'min') {
      const next = Math.max(0, Math.min(99, (Number(min) || 0) + delta));
      setMin(String(next));
      return;
    }
    const currentTotal = (Number(min) || 0) * 60 + (Number(sec) || 0);
    const nextTotal = Math.max(0, Math.min(MAX_SECONDS, currentTotal + delta));
    // Normalize seconds into the minute/second pair.
    setMin(String(nextTotal === 0 ? 0 : Math.floor(nextTotal / 60)));
    setSec(String(nextTotal % 60));
  };

  const visiblePresets = presets.slice(0, MAX_SAVED_TIMES);
  const addsNewTime =
    editTarget === null && parsed.seconds !== null && !presets.includes(parsed.seconds);
  const limitReached = addsNewTime && presets.length >= MAX_SAVED_TIMES;
  const canSave = parsed.seconds !== null && !limitReached;

  const handleSave = () => {
    if (!canSave || parsed.seconds === null) return;
    onSave(parsed.seconds, editTarget ?? undefined);
    onEditingChange(false);
  };

  const handleRemove = () => {
    if (editTarget === null || presets.length <= 1) return;
    onRemove(editTarget);
    onEditingChange(false);
  };

  const handleDragStart = (event: DragEvent<HTMLDivElement>, index: number) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', String(index));
    setDragIndex(index);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>, index: number) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (overIndex !== index) setOverIndex(index);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, index: number) => {
    event.preventDefault();
    const from = dragIndex ?? Number(event.dataTransfer.getData('text/plain'));
    if (Number.isInteger(from) && from !== index) onReorder(from, index);
    setDragIndex(null);
    setOverIndex(null);
  };

  return (
    <div className="rumbo-time-dock" data-editing={editing ? 'true' : 'false'}>
      <div className="rumbo-time-row">
        <div className="rumbo-time-heading">
          <span className="rumbo-time-label">Tiempo</span>
          <span className="rumbo-time-count">
            {presets.length}/{MAX_SAVED_TIMES}
          </span>
        </div>
        <div className="rumbo-time-chips" role="group" aria-label="Tiempos guardados">
          {visiblePresets.map((value) => {
            const index = presets.indexOf(value);
            const active = value === activeSeconds;
            const editingThis = editing && editTarget === value;
            return (
              <div
                key={value}
                className="rumbo-time-chip"
                data-active={active ? 'true' : 'false'}
                data-editing={editingThis ? 'true' : 'false'}
                data-dragging={dragIndex === index ? 'true' : 'false'}
                data-drag-over={overIndex === index ? 'true' : 'false'}
                draggable
                title="Arrastrá para cambiar el orden"
                onDragStart={(event) => handleDragStart(event, index)}
                onDragEnd={() => {
                  setDragIndex(null);
                  setOverIndex(null);
                }}
                onDragOver={(event) => handleDragOver(event, index)}
                onDrop={(event) => handleDrop(event, index)}
              >
                <button
                  type="button"
                  className="rumbo-time-chip-apply"
                  onClick={() => onApply(value)}
                  aria-pressed={active}
                >
                  {formatPreset(value)}
                </button>
                <button
                  type="button"
                  className="rumbo-time-chip-edit"
                  onClick={() => {
                    if (editingThis) {
                      onEditingChange(false);
                    } else {
                      setEditTarget(value);
                      onEditingChange(true);
                    }
                  }}
                  aria-label={`Editar tiempo ${formatPreset(value)}`}
                  title="Editar este tiempo"
                >
                  <Pencil size={10} />
                </button>
              </div>
            );
          })}
        </div>
        <button
          type="button"
          onClick={() => {
            if (!editing) setEditTarget(null);
            onEditingChange(!editing);
          }}
          aria-expanded={editing}
          className="rumbo-time-add"
          title="Agregar o ajustar un tiempo"
        >
          {editing ? <X size={14} /> : <Plus size={14} />}
          {editing ? 'Cerrar' : 'Ajustar'}
        </button>
      </div>

      {editing && (
        <div className="rumbo-time-editor">
          <div className="rumbo-time-editor-head">
            <div className="rumbo-time-editor-title">
              <span className="rumbo-time-editor-caption">
                {editTarget !== null ? 'Editando tiempo' : 'Nuevo tiempo'}
              </span>
              <p className="rumbo-time-reading" aria-live="polite">
                {formatPreset(parsed.seconds ?? activeSeconds)}
              </p>
            </div>
            {editTarget !== null && (
              <button
                type="button"
                className="rumbo-time-remove"
                onClick={handleRemove}
                disabled={presets.length <= 1}
                aria-label={`Eliminar tiempo ${formatPreset(editTarget)}`}
                title={
                  presets.length <= 1
                    ? 'Dejá al menos un tiempo guardado'
                    : 'Eliminar este tiempo'
                }
              >
                <Trash2 size={14} />
              </button>
            )}
          </div>

          <div className="rumbo-time-editor-row">
            <div className="rumbo-time-fields">
              <div className="rumbo-time-field">
                <span className="rumbo-time-field-label">Min</span>
                <div className="rumbo-time-stepper">
                  <button type="button" onClick={() => step('min', -1)} aria-label="Restar minuto">
                    <Minus size={13} />
                  </button>
                  <input
                    ref={minInputRef}
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    value={min}
                    onChange={(event) => setMin(event.target.value.replace(/[^\d]/g, ''))}
                    aria-label="Minutos"
                  />
                  <button type="button" onClick={() => step('min', 1)} aria-label="Sumar minuto">
                    <Plus size={13} />
                  </button>
                </div>
              </div>
              <span className="rumbo-time-colon">:</span>
              <div className="rumbo-time-field">
                <span className="rumbo-time-field-label">Seg</span>
                <div className="rumbo-time-stepper">
                  <button type="button" onClick={() => step('sec', -5)} aria-label="Restar 5 segundos">
                    <Minus size={13} />
                  </button>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={2}
                    value={sec}
                    onChange={(event) => setSec(event.target.value.replace(/[^\d]/g, ''))}
                    onBlur={() => {
                      const normalized = normalizeTimeFields(min, sec);
                      if (normalized) {
                        setMin(normalized.min);
                        setSec(normalized.sec);
                      }
                    }}
                    aria-label="Segundos"
                  />
                  <button type="button" onClick={() => step('sec', 5)} aria-label="Sumar 5 segundos">
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            </div>
            <button
              type="button"
              className="rumbo-time-save"
              onClick={handleSave}
              disabled={!canSave}
            >
              Guardar
            </button>
          </div>

          {limitReached && (
            <p className="rumbo-time-error rumbo-time-limit">
              Máximo {MAX_SAVED_TIMES} tiempos. Editá uno con el lápiz o borrá uno.
            </p>
          )}
        </div>
      )}

      {editing && parsed.error && <p className="rumbo-time-error">{parsed.error}</p>}
    </div>
  );
}
