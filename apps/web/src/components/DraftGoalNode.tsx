import { useEffect, useRef, useState } from 'react';
import { Check, GitBranchPlus, X } from 'lucide-react';
import type { Node, NodeProps } from '@xyflow/react';
import type { CadenceInput, CadencePreset, CadenceUnit, Goal, GoalModuleId } from '@rumbo/core';
import type { CreateGoalPayload } from '../api/rumbo-client';

const MODULE_CHOICES: readonly {
  readonly id: GoalModuleId;
  readonly label: string;
}[] = [
  { id: 'generic', label: 'General' },
  { id: 'exercise', label: 'Ejercicio' },
  { id: 'focus', label: 'Foco' },
];

export interface DraftGoalNodeData extends Record<string, unknown> {
  readonly busy: boolean;
  readonly prerequisiteGoal?: Goal;
  readonly onClearPrerequisite?: () => void;
  readonly onCommit: (payload: CreateGoalPayload) => Promise<void>;
  readonly onCancel: () => void;
}

export type DraftGoalFlowNode = Node<DraftGoalNodeData, 'draftGoal'>;

export function DraftGoalNode({ data }: NodeProps<DraftGoalFlowNode>) {
  const [title, setTitle] = useState('');
  const [module, setModule] = useState<GoalModuleId>('generic');
  const [kind, setKind] = useState<'recurring' | 'finite'>('recurring');
  const [cadenceMode, setCadenceMode] = useState<CadencePreset | 'custom'>('weekly');
  const [customEvery, setCustomEvery] = useState(2);
  const [customUnit, setCustomUnit] = useState<CadenceUnit>('weeks');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, []);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || data.busy) return;

    const prereq = data.prerequisiteGoal;
    const startsBlocked =
      prereq !== undefined &&
      ((prereq.kind === 'finite' && prereq.status !== 'completed') ||
        (prereq.kind === 'recurring' && prereq.status !== 'active'));

    const resolvedCadence: CadenceInput =
      cadenceMode === 'custom'
        ? { every: Math.max(1, Math.floor(customEvery) || 1), unit: customUnit }
        : cadenceMode;

    await data.onCommit({
      kind,
      title: trimmed,
      module,
      status: startsBlocked ? 'blocked' : 'active',
      cadence: kind === 'recurring' ? resolvedCadence : undefined,
      prerequisiteGoalId: prereq?.id,
    });
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          data.onCancel();
        }
      }}
      className="nodrag nopan nowheel rumbo-panel w-[248px] space-y-2 border-2 border-dashed p-3 shadow-lg"
      style={{
        borderColor: 'var(--primary)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      {data.prerequisiteGoal && (
        <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
          <span
            className="inline-flex min-w-0 items-center gap-1 truncate rounded-full px-2 py-0.5"
            style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
          >
            <GitBranchPlus className="h-3 w-3 shrink-0" />
            <span className="truncate">Requiere: {data.prerequisiteGoal.title}</span>
          </span>
          {data.onClearPrerequisite && (
            <button
              type="button"
              onClick={data.onClearPrerequisite}
              aria-label="Quitar prerrequisito"
              className="rounded p-0.5 opacity-70 hover:opacity-100"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
      )}

      <input
        ref={inputRef}
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Nueva meta..."
        className="rumbo-input w-full py-1.5 text-xs font-bold"
      />

      {/* Goal type (module) chosen once at creation */}
      <div
        className="grid grid-cols-3 gap-1 rounded-lg border p-0.5 text-[10.5px] font-bold"
        style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
        role="radiogroup"
        aria-label="Tipo de meta"
      >
        {MODULE_CHOICES.map((choice) => {
          const active = module === choice.id;
          return (
            <button
              key={choice.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setModule(choice.id)}
              className="rounded-md px-1.5 py-1 transition-colors"
              style={{
                backgroundColor: active ? 'var(--primary-soft)' : 'transparent',
                color: active ? 'var(--primary)' : 'var(--text-secondary)',
              }}
            >
              {choice.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5">
        <div
          className="inline-flex flex-1 rounded-lg border p-0.5 text-[10px] font-bold"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
        >
          <button
            type="button"
            onClick={() => setKind('recurring')}
            className="flex-1 rounded-md px-1.5 py-1 transition-colors"
            style={{
              backgroundColor: kind === 'recurring' ? 'var(--primary-soft)' : 'transparent',
              color: kind === 'recurring' ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            Se repite
          </button>
          <button
            type="button"
            onClick={() => setKind('finite')}
            className="flex-1 rounded-md px-1.5 py-1 transition-colors"
            style={{
              backgroundColor: kind === 'finite' ? 'var(--primary-soft)' : 'transparent',
              color: kind === 'finite' ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            Única
          </button>
        </div>

        <button
          type="submit"
          disabled={data.busy || !title.trim()}
          aria-label="Guardar meta"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg disabled:opacity-45"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
        >
          <Check className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={data.onCancel}
          aria-label="Cancelar"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-lg border"
          style={{ borderColor: 'var(--border-default)', color: 'var(--text-muted)' }}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {kind === 'recurring' && (
        <div className="space-y-1.5">
          <select
            value={cadenceMode}
            onChange={(e) => setCadenceMode(e.target.value as CadencePreset | 'custom')}
            aria-label="Frecuencia"
            className="w-full rounded-lg border px-2 py-1 text-[11px] font-bold"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-primary)',
            }}
          >
            <option value="weekly">Semanal</option>
            <option value="monthly">Mensual</option>
            <option value="quarterly">Trimestral</option>
            <option value="annual">Anual</option>
            <option value="custom">Otra...</option>
          </select>

          {cadenceMode === 'custom' && (
            <div className="flex items-center gap-1.5 text-[11px] font-semibold">
              <span style={{ color: 'var(--text-secondary)' }}>Cada</span>
              <input
                type="number"
                min={1}
                max={365}
                value={customEvery}
                onChange={(e) => setCustomEvery(Number(e.target.value))}
                className="rumbo-input w-14 py-1 text-center text-[11px]"
              />
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as CadenceUnit)}
                className="flex-1 rounded-lg border px-1.5 py-1 text-[11px] font-bold"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="days">días</option>
                <option value="weeks">semanas</option>
                <option value="months">meses</option>
                <option value="years">años</option>
              </select>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
