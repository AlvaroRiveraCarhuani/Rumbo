import { useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import type { CadenceInput, CadencePreset, CadenceUnit, Goal, Tag } from '@rumbo/core';
import type { CreateGoalPayload } from '../api/rumbo-client';

interface CreateGoalModalProps {
  readonly goals: readonly Goal[];
  readonly tags: readonly Tag[];
  readonly busy: boolean;
  readonly initialPrerequisiteGoalId?: string;
  readonly onClose: () => void;
  readonly onCreateGoal: (payload: CreateGoalPayload) => Promise<unknown>;
}

export function CreateGoalModal({
  goals,
  tags,
  busy,
  initialPrerequisiteGoalId,
  onClose,
  onCreateGoal,
}: CreateGoalModalProps) {
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'recurring' | 'finite'>('recurring');
  const [cadenceMode, setCadenceMode] = useState<CadencePreset | 'custom'>('weekly');
  const [customEvery, setCustomEvery] = useState(2);
  const [customUnit, setCustomUnit] = useState<CadenceUnit>('weeks');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [prerequisiteGoalId, setPrerequisiteGoalId] = useState(initialPrerequisiteGoalId ?? '');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [clarity, setClarity] = useState('');
  const [commitmentWhy, setCommitmentWhy] = useState('');
  const [ifThenPlan, setIfThenPlan] = useState('');
  const [error, setError] = useState<string | null>(null);

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('Escribe un título corto para el nodo.');
      return;
    }
    setError(null);
    const selectedPrereq = prerequisiteGoalId
      ? goals.find((g) => g.id === prerequisiteGoalId)
      : undefined;
    const startsBlocked =
      selectedPrereq !== undefined &&
      ((selectedPrereq.kind === 'finite' && selectedPrereq.status !== 'completed') ||
        (selectedPrereq.kind === 'recurring' && selectedPrereq.status !== 'active'));

    const resolvedCadence: CadenceInput =
      cadenceMode === 'custom'
        ? { every: Math.max(1, Math.floor(customEvery) || 1), unit: customUnit }
        : cadenceMode;

    await onCreateGoal({
      kind,
      title: title.trim(),
      status: startsBlocked ? 'blocked' : 'active',
      cadence: kind === 'recurring' ? resolvedCadence : undefined,
      tagIds: selectedTags,
      prerequisiteGoalId: prerequisiteGoalId || undefined,
      clarity: clarity.trim() || undefined,
      commitmentWhy: commitmentWhy.trim() || undefined,
      ifThenPlan: ifThenPlan.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center p-4 backdrop-blur-xs"
      style={{ backgroundColor: 'rgba(10, 12, 18, 0.55)' }}
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => void handleSubmit(e)}
        className="rumbo-panel w-full max-w-md space-y-4 p-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold">Nuevo nodo</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-lg p-1"
            style={{ color: 'var(--text-secondary)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <p
            className="rounded-xl px-3 py-2 text-xs font-bold"
            style={{ backgroundColor: 'var(--status-conflict-bg)', color: 'var(--status-conflict)' }}
          >
            {error}
          </p>
        )}

        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej. Invertir en IBKR"
          className="rumbo-input"
          autoFocus
        />

        <div className="grid grid-cols-2 gap-2">
          {(
            [
              { id: 'recurring', label: 'Recurrente' },
              { id: 'finite', label: 'Hito finito' },
            ] as const
          ).map((opt) => {
            const active = kind === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setKind(opt.id)}
                className="rounded-xl border px-3 py-2 text-xs font-bold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--primary-soft)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                  color: active ? 'var(--primary)' : 'var(--text-primary)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {kind === 'recurring' && (
          <div className="space-y-2">
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'weekly', label: 'Semanal' },
                  { id: 'monthly', label: 'Mensual' },
                  { id: 'quarterly', label: 'Trimestral' },
                  { id: 'annual', label: 'Anual' },
                  { id: 'custom', label: 'Personalizada' },
                ] as const
              ).map((opt) => {
                const active = cadenceMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCadenceMode(opt.id)}
                    className="rounded-xl border px-3 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-default)',
                      color: active ? 'var(--accent)' : 'var(--text-secondary)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
            {cadenceMode === 'custom' && (
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  Cada
                </span>
                <input
                  type="number"
                  min={1}
                  max={365}
                  value={customEvery}
                  onChange={(e) => setCustomEvery(Math.max(1, Number(e.target.value) || 1))}
                  className="rumbo-input w-20 text-center"
                />
                <select
                  value={customUnit}
                  onChange={(e) => setCustomUnit(e.target.value as CadenceUnit)}
                  className="rumbo-input flex-1"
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

        {goals.length > 0 && (
          <select
            value={prerequisiteGoalId}
            onChange={(e) => setPrerequisiteGoalId(e.target.value)}
            className="rumbo-input"
          >
            <option value="">Nivel I — Sin prerrequisito</option>
            {goals.map((g) => (
              <option key={g.id} value={g.id}>
                Requiere: {g.title}
              </option>
            ))}
          </select>
        )}

        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => {
            const active = selectedTags.includes(tag.id);
            return (
              <button
                key={tag.id}
                type="button"
                onClick={() => toggleTag(tag.id)}
                className="rounded-full border px-2.5 py-1 text-[11px] font-bold"
                style={{
                  backgroundColor: active ? 'var(--primary-soft)' : 'var(--bg-canvas)',
                  borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                  color: active ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                {tag.name}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setShowAdvanced((prev) => !prev)}
          className="inline-flex items-center gap-1 text-xs font-bold"
          style={{ color: 'var(--text-secondary)' }}
        >
          {showAdvanced ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          Detalles opcionales (Por qué / WOOP)
        </button>

        {showAdvanced && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={clarity}
              onChange={(e) => setClarity(e.target.value)}
              placeholder="Criterio de cumplimiento"
              className="rumbo-input"
            />
            <input
              type="text"
              value={commitmentWhy}
              onChange={(e) => setCommitmentWhy(e.target.value)}
              placeholder="¿Por qué te importa?"
              className="rumbo-input"
            />
            <input
              type="text"
              value={ifThenPlan}
              onChange={(e) => setIfThenPlan(e.target.value)}
              placeholder="Plan Si-Entonces ante tropiezos"
              className="rumbo-input"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-60"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
        >
          {busy ? 'Añadiendo...' : 'Añadir al árbol'}
        </button>
      </form>
    </div>
  );
}
