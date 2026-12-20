import { useState } from 'react';
import type {
  CycleLog,
  CycleOutcome,
  DiagnosisCause,
  FiniteResource,
  Goal,
  RecalibrationAction,
} from '@rumbo/core';
import type { RecordCyclePayload } from '../api/rumbo-client';
import { getCurrentWeekPeriod } from '../hooks/use-rumbo-data';

interface DiagnosisViewProps {
  readonly goals: readonly Goal[];
  readonly cycles: readonly CycleLog[];
  readonly initialGoalId?: string;
  readonly busy: boolean;
  readonly onRecordCycle: (payload: RecordCyclePayload) => Promise<unknown>;
  readonly onRecorded: () => void;
}

const CAUSES: readonly {
  readonly id: DiagnosisCause;
  readonly title: string;
  readonly desc: string;
  readonly defaultAction: RecalibrationAction;
}[] = [
  {
    id: 'trigger_missed',
    title: 'Olvido o disparador',
    desc: 'Faltó un recordatorio o momento claro, no capacidad.',
    defaultAction: 'keep',
  },
  {
    id: 'blocked_by_goal',
    title: 'Bloqueado por otra meta',
    desc: 'Un cimiento o prerrequisito previo falló y frenó esta meta.',
    defaultAction: 'link_blocker',
  },
  {
    id: 'resource_shortage',
    title: 'Falta de recurso finito',
    desc: 'Faltó tiempo, energía o dinero durante el período.',
    defaultAction: 'pause',
  },
  {
    id: 'miscalibrated',
    title: 'Meta mal calibrada',
    desc: 'El objetivo era irreal o cambió tu prioridad actual.',
    defaultAction: 'recalibrate',
  },
];

export function DiagnosisView({
  goals,
  cycles,
  initialGoalId,
  busy,
  onRecordCycle,
  onRecorded,
}: DiagnosisViewProps) {
  const recurringGoals = goals.filter((g) => g.kind === 'recurring');
  const [goalId, setGoalId] = useState(initialGoalId || recurringGoals[0]?.id || '');
  const [period, setPeriod] = useState(getCurrentWeekPeriod());
  const [outcome, setOutcome] = useState<CycleOutcome>('missed');
  const [progressCount, setProgressCount] = useState('');
  const [cause, setCause] = useState<DiagnosisCause>('blocked_by_goal');
  const [blockingGoalId, setBlockingGoalId] = useState('');
  const [missingResource, setMissingResource] = useState<FiniteResource>('time');
  const [actionTaken, setActionTaken] = useState<RecalibrationAction>('link_blocker');
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const selectedGoal = recurringGoals.find((g) => g.id === goalId);
  const candidateBlockers = goals.filter((g) => g.id !== goalId);

  if (recurringGoals.length === 0) {
    return (
      <section className="rumbo-card mx-auto max-w-xl p-6 text-center">
        <h1 className="text-xl font-bold">Diagnóstico sin culpa</h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Necesitas al menos una meta recurrente para registrar ciclos y diagnósticos.
        </p>
      </section>
    );
  }

  const handleCauseSelect = (nextCause: DiagnosisCause, defaultAction: RecalibrationAction) => {
    setCause(nextCause);
    setActionTaken(defaultAction);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!goalId) {
      setLocalError('Selecciona una meta recurrente.');
      return;
    }
    setLocalError(null);

    const parsedProgress = Number(progressCount);
    await onRecordCycle({
      goalId,
      period: period.trim() || getCurrentWeekPeriod(),
      outcome,
      progressCount:
        progressCount && Number.isFinite(parsedProgress) ? parsedProgress : undefined,
      diagnosis:
        outcome === 'missed'
          ? {
              cause,
              blockingGoalId: cause === 'blocked_by_goal' && blockingGoalId ? blockingGoalId : undefined,
              missingResource: cause === 'resource_shortage' ? missingResource : undefined,
              actionTaken,
              note: note.trim() || undefined,
            }
          : undefined,
    });

    onRecorded();
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold">Registro de ciclo y diagnóstico sin culpa</h1>
        <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Rumbo nunca asume por qué falló un ciclo. Cuando algo no se cumple, lo diagnosticas en un
          toque para recalibrar el plan real.
        </p>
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

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Meta recurrente
            </label>
            <select
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="rumbo-input"
            >
              {recurringGoals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Período
            </label>
            <input
              type="text"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rumbo-input"
            />
          </div>
        </div>

        {/* Outcome selector */}
        <div>
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Resultado del ciclo
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'completed', label: 'Cumplido' },
                { id: 'partial', label: 'Parcial' },
                { id: 'missed', label: 'No cumplido' },
              ] as const
            ).map((opt) => {
              const active = outcome === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setOutcome(opt.id)}
                  className="rounded-xl border px-3 py-2.5 text-xs font-bold transition-colors"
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
        </div>

        {outcome === 'partial' && (
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
              Avance logrado {selectedGoal?.kind === 'recurring' && selectedGoal.targetCount ? `(de ${selectedGoal.targetCount})` : ''}
            </label>
            <input
              type="number"
              min={0}
              value={progressCount}
              onChange={(e) => setProgressCount(e.target.value)}
              placeholder="Ej. 3"
              className="rumbo-input"
            />
          </div>
        )}

        {outcome === 'missed' && (
          <div className="space-y-4 border-t pt-4" style={{ borderColor: 'var(--border-default)' }}>
            <p className="text-sm font-bold">¿Cuál fue la causa raíz real?</p>
            <div className="grid gap-2">
              {CAUSES.map((item) => {
                const active = cause === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleCauseSelect(item.id, item.defaultAction)}
                    className="rounded-xl border p-3 text-left transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--accent)' : 'var(--border-default)',
                    }}
                  >
                    <div className="text-sm font-bold">{item.title}</div>
                    <div className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {item.desc}
                    </div>
                  </button>
                );
              })}
            </div>

            {cause === 'blocked_by_goal' && (
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  ¿Qué meta bloqueó este ciclo? (se enlaza con requiere)
                </label>
                <select
                  value={blockingGoalId}
                  onChange={(e) => setBlockingGoalId(e.target.value)}
                  className="rumbo-input"
                >
                  <option value="">Seleccionar meta bloqueadora (opcional)</option>
                  {candidateBlockers.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {cause === 'resource_shortage' && (
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Recurso faltante
                </label>
                <select
                  value={missingResource}
                  onChange={(e) => setMissingResource(e.target.value as FiniteResource)}
                  className="rumbo-input"
                >
                  <option value="time">Tiempo</option>
                  <option value="energy">Energía</option>
                  <option value="money">Dinero</option>
                </select>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Acción de recalibración
                </label>
                <select
                  value={actionTaken}
                  onChange={(e) => setActionTaken(e.target.value as RecalibrationAction)}
                  className="rumbo-input"
                >
                  <option value="keep">Mantener plan y ajustar disparador</option>
                  <option value="recalibrate">Recalibrar objetivo</option>
                  <option value="pause">Pausar temporalmente</option>
                  <option value="link_blocker">Enlazar meta bloqueadora</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                  Nota breve (opcional)
                </label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ej. Semana de entregas en el trabajo"
                  className="rumbo-input"
                />
              </div>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={busy}
          className="w-full rounded-xl px-5 py-2.5 text-sm font-bold disabled:opacity-60"
          style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
        >
          {busy ? 'Guardando registro...' : 'Guardar ciclo'}
        </button>
      </form>

      {/* Recent Cycle History */}
      {cycles.length > 0 && (
        <section className="rumbo-card p-5">
          <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Historial reciente ({cycles.length})
          </h2>
          <div className="mt-3 space-y-2">
            {[...cycles].reverse().slice(0, 6).map((log) => {
              const goalTitle = goals.find((g) => g.id === log.goalId)?.title ?? log.goalId;
              return (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
                >
                  <div>
                    <strong>{goalTitle}</strong> · <span style={{ color: 'var(--text-muted)' }}>{log.period}</span>
                  </div>
                  <span className="font-bold">
                    {log.outcome === 'completed'
                      ? 'Cumplido'
                      : log.outcome === 'partial'
                        ? `Parcial${log.progressCount !== undefined ? ` (${log.progressCount})` : ''}`
                        : 'No cumplido'}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
