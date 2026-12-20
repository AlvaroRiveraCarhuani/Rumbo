import { useState } from 'react';
import type { Cadence, Goal, Tag } from '@rumbo/core';
import type { CreateGoalPayload } from '../api/rumbo-client';

interface CreateGoalViewProps {
  readonly goals: readonly Goal[];
  readonly tags: readonly Tag[];
  readonly busy: boolean;
  readonly onCreateGoal: (payload: CreateGoalPayload) => Promise<unknown>;
  readonly onCreated: () => void;
}

export function CreateGoalView({
  goals,
  tags,
  busy,
  onCreateGoal,
  onCreated,
}: CreateGoalViewProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [title, setTitle] = useState('');
  const [kind, setKind] = useState<'recurring' | 'finite'>('recurring');
  const [cadence, setCadence] = useState<Cadence>('weekly');
  const [targetCount, setTargetCount] = useState('3');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [clarity, setClarity] = useState('');
  const [commitmentWhy, setCommitmentWhy] = useState('');
  const [ifThenPlan, setIfThenPlan] = useState('');
  const [prerequisiteGoalId, setPrerequisiteGoalId] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const toggleTag = (tagId: string) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((id) => id !== tagId) : [...prev, tagId],
    );
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setLocalError('Escribe un título claro para la meta.');
      setStep(1);
      return;
    }

    setLocalError(null);
    const parsedTarget = Number(targetCount);

    await onCreateGoal({
      kind,
      title: title.trim(),
      status: 'active',
      cadence: kind === 'recurring' ? cadence : undefined,
      targetCount:
        kind === 'recurring' && Number.isFinite(parsedTarget) && parsedTarget > 0
          ? parsedTarget
          : undefined,
      tagIds: selectedTags,
      clarity: clarity.trim() || undefined,
      commitmentWhy: commitmentWhy.trim() || undefined,
      ifThenPlan: ifThenPlan.trim() || undefined,
      prerequisiteGoalId: prerequisiteGoalId || undefined,
    });

    onCreated();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold">Crear meta (~30 segundos)</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Solo el título y el tipo son obligatorios. Lo demás lo agregas si te aporta claridad.
        </p>
      </div>

      {/* Step pills */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { n: 1 as const, label: '1. Qué y ritmo' },
          { n: 2 as const, label: '2. Para qué' },
          { n: 3 as const, label: '3. Prevención' },
        ].map((item) => {
          const active = step === item.n;
          return (
            <button
              key={item.n}
              type="button"
              onClick={() => setStep(item.n)}
              className="rounded-xl border px-3 py-2 text-xs font-bold transition-colors"
              style={{
                backgroundColor: active ? 'var(--primary-soft)' : 'var(--bg-surface)',
                borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                color: active ? 'var(--primary)' : 'var(--text-secondary)',
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="rumbo-card space-y-5 p-6">
        {localError && (
          <p
            className="rounded-xl px-3 py-2 text-xs font-semibold"
            style={{ backgroundColor: 'var(--status-conflict-bg)', color: 'var(--status-conflict)' }}
          >
            {localError}
          </p>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Título de la meta
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Invertir mensualmente en IBKR"
                className="rumbo-input"
                autoFocus
              />
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Tipo de meta
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    id: 'recurring' as const,
                    title: 'Recurrente',
                    desc: 'Cadencia continua (semanal o mensual)',
                  },
                  {
                    id: 'finite' as const,
                    title: 'Finita',
                    desc: 'Tiene condición de cierre (hito)',
                  },
                ].map((opt) => {
                  const active = kind === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setKind(opt.id)}
                      className="rounded-xl border p-3 text-left transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--primary-soft)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                      }}
                    >
                      <div className="text-sm font-bold">{opt.title}</div>
                      <div className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {kind === 'recurring' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Cadencia
                  </label>
                  <select
                    value={cadence}
                    onChange={(e) => setCadence(e.target.value as Cadence)}
                    className="rumbo-input"
                  >
                    <option value="weekly">Semanal</option>
                    <option value="monthly">Mensual</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                    Objetivo numérico (opcional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={targetCount}
                    onChange={(e) => setTargetCount(e.target.value)}
                    className="rumbo-input"
                  />
                </div>
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Etiquetas (opcional)
              </span>
              <div className="flex flex-wrap gap-2">
                {tags.map((tag) => {
                  const active = selectedTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className="rounded-full border px-3 py-1 text-xs font-bold transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-default)',
                        color: active ? 'var(--accent)' : 'var(--text-secondary)',
                      }}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Claridad (¿cuándo cuenta como cumplida?)
              </label>
              <input
                type="text"
                value={clarity}
                onChange={(e) => setClarity(e.target.value)}
                placeholder="Ej. 4 sesiones de 45 min por semana"
                className="rumbo-input"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Compromiso (¿por qué te importa?)
              </label>
              <textarea
                rows={3}
                value={commitmentWhy}
                onChange={(e) => setCommitmentWhy(e.target.value)}
                placeholder="Ej. Construir tranquilidad financiera sin depender de rachas"
                className="rumbo-input"
              />
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Plan Si-Entonces (WOOP — respaldo ante tropiezos)
              </label>
              <textarea
                rows={3}
                value={ifThenPlan}
                onChange={(e) => setIfThenPlan(e.target.value)}
                placeholder="Ej. Si llego al día 5 sin el excedente completo, invierto el mínimo y reviso presupuesto"
                className="rumbo-input"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Prerrequisito opcional (esta meta requiere...)
              </label>
              <select
                value={prerequisiteGoalId}
                onChange={(e) => setPrerequisiteGoalId(e.target.value)}
                className="rumbo-input"
              >
                <option value="">Ningún prerrequisito por ahora</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t pt-4" style={{ borderColor: 'var(--border-default)' }}>
          <div className="flex gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev - 1) as 1 | 2 | 3)}
                className="rounded-xl border px-4 py-2 text-xs font-bold"
                style={{ borderColor: 'var(--border-default)', color: 'var(--text-secondary)' }}
              >
                Atrás
              </button>
            )}
            {step < 3 && (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev + 1) as 1 | 2 | 3)}
                className="rounded-xl border px-4 py-2 text-xs font-bold"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-default)',
                  color: 'var(--text-primary)',
                }}
              >
                Opciones avanzadas
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            {busy ? 'Guardando...' : 'Guardar meta'}
          </button>
        </div>
      </form>
    </div>
  );
}
