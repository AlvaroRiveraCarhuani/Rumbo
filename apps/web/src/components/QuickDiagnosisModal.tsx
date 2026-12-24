import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Flame,
  GitBranchPlus,
  Pause,
  ShieldAlert,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  CycleOutcome,
  Diagnosis,
  DiagnosisCause,
  FiniteResource,
  Goal,
  RecalibrationAction,
  UpdateGoalDetailsPatch,
} from '@rumbo/core';
import type {
  CreateRelationPayload,
  RecordCyclePayload,
  SnapshotResponse,
} from '../api/rumbo-client';
import { useDismiss } from '../hooks/use-dismiss';
import { formatResource } from './GoalBadges';

interface QuickDiagnosisModalProps {
  readonly goal: Goal | null;
  readonly period: string;
  readonly snapshot: SnapshotResponse;
  readonly busy: boolean;
  readonly onClose: () => void;
  readonly onRecordCycle: (payload: RecordCyclePayload) => Promise<unknown>;
  readonly onUpdateDetails: (
    goalId: string,
    patch: UpdateGoalDetailsPatch,
  ) => Promise<unknown>;
  readonly onCreateRelation: (payload: CreateRelationPayload) => Promise<unknown>;
}

const CAUSE_OPTIONS: readonly {
  readonly id: DiagnosisCause;
  readonly label: string;
  readonly hint: string;
}[] = [
  {
    id: 'trigger_missed',
    label: 'Se me pasó / pereza / faltó disparador',
    hint: 'No faltó capacidad, sino un momento o señal clara para arrancar.',
  },
  {
    id: 'resource_shortage',
    label: 'Faltó tiempo, energía o dinero',
    hint: 'El día o la semana se llenaron y esta meta quedó sin margen.',
  },
  {
    id: 'blocked_by_goal',
    label: 'Me frenó otra meta',
    hint: 'Un cimiento previo no estuvo firme y arrastró a esta meta.',
  },
  {
    id: 'miscalibrated',
    label: 'Meta mal calibrada',
    hint: 'El objetivo era demasiado grande o cambió la prioridad actual.',
  },
];

export function QuickDiagnosisModal({
  goal,
  period,
  snapshot,
  busy,
  onClose,
  onRecordCycle,
  onUpdateDetails,
  onCreateRelation,
}: QuickDiagnosisModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const [outcome, setOutcome] = useState<CycleOutcome>('partial');
  const [progressCount, setProgressCount] = useState<string>('');
  const [cause, setCause] = useState<DiagnosisCause>('resource_shortage');
  const [missingResource, setMissingResource] = useState<FiniteResource>('time');
  const [blockingGoalId, setBlockingGoalId] = useState<string>('');
  const [linkBlocker, setLinkBlocker] = useState(true);
  const [conflictPeerId, setConflictPeerId] = useState<string>('');
  const [actionTaken, setActionTaken] = useState<RecalibrationAction>('keep');
  const [note, setNote] = useState('');
  const [ifThenDraft, setIfThenDraft] = useState('');
  const [editingIfThen, setEditingIfThen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useDismiss(goal !== null, onClose, [dialogRef]);

  useEffect(() => {
    if (!goal) return;
    setOutcome('partial');
    setProgressCount('');
    setCause('resource_shortage');
    setMissingResource('time');
    setBlockingGoalId('');
    setLinkBlocker(true);
    setConflictPeerId('');
    setActionTaken('keep');
    setNote('');
    setIfThenDraft(goal.ifThenPlan ?? '');
    setEditingIfThen(false);
  }, [goal]);

  const otherGoals = useMemo(
    () => (goal ? snapshot.goals.filter((g) => g.id !== goal.id) : []),
    [goal, snapshot.goals],
  );

  const otherActiveGoals = useMemo(
    () =>
      otherGoals.filter((g) => g.status === 'active' || g.status === 'at_risk'),
    [otherGoals],
  );

  const existingConflicts = useMemo(() => {
    if (!goal) return [];
    return snapshot.derivedSignals[goal.id]?.activeConflicts ?? [];
  }, [goal, snapshot.derivedSignals]);

  const goalById = useMemo(
    () => new Map(snapshot.goals.map((g) => [g.id, g])),
    [snapshot.goals],
  );

  if (!goal) return null;

  const isRecurring = goal.kind === 'recurring';
  const needsDiagnosis = outcome === 'missed' || outcome === 'partial';

  const canSubmit =
    !busy &&
    !submitting &&
    (!isRecurring ||
      !needsDiagnosis ||
      (cause !== 'blocked_by_goal' || Boolean(blockingGoalId)));

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    try {
      const trimmedIfThen = ifThenDraft.trim();
      const currentIfThen = (goal.ifThenPlan ?? '').trim();
      if (trimmedIfThen !== currentIfThen) {
        await onUpdateDetails(goal.id, {
          ifThenPlan: trimmedIfThen || null,
        });
      }

      if (isRecurring) {
        let diagnosis: Diagnosis | undefined;
        if (needsDiagnosis) {
          const resolvedAction: RecalibrationAction =
            cause === 'blocked_by_goal' && linkBlocker && blockingGoalId
              ? 'link_blocker'
              : actionTaken;

          diagnosis = {
            cause,
            blockingGoalId: cause === 'blocked_by_goal' ? blockingGoalId : undefined,
            missingResource: cause === 'resource_shortage' ? missingResource : undefined,
            actionTaken: resolvedAction,
            note: note.trim() || undefined,
          };
        }

        const parsedProgress =
          progressCount.trim() !== '' && Number.isFinite(Number(progressCount))
            ? Math.max(0, Math.floor(Number(progressCount)))
            : undefined;

        await onRecordCycle({
          goalId: goal.id,
          period,
          outcome,
          progressCount: parsedProgress,
          diagnosis,
        });
      }

      // Progressive graph growth: optionally link a discovered resource conflict
      if (
        needsDiagnosis &&
        cause === 'resource_shortage' &&
        conflictPeerId &&
        conflictPeerId !== goal.id
      ) {
        const alreadyLinked = snapshot.relations.some(
          (r) =>
            r.kind === 'competes_with' &&
            ((r.fromId === goal.id && r.toId === conflictPeerId) ||
              (r.fromId === conflictPeerId && r.toId === goal.id)),
        );
        if (!alreadyLinked) {
          await onCreateRelation({
            fromId: goal.id,
            toId: conflictPeerId,
            kind: 'competes_with',
            sharedResource: missingResource,
            note: 'Detectado en diagnóstico del ciclo',
          });
        }
      }

      onClose();
    } catch {
      // Error surfaced by parent toast
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 18, 0.56)', backdropFilter: 'blur(3px)' }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-diagnosis-title"
        className="ui-shell max-h-[90vh] w-full max-w-lg overflow-y-auto border shadow-2xl"
        style={{ borderColor: 'var(--ui-divider)' }}
      >
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ borderBottom: '1px solid var(--ui-divider)' }}
        >
          <div className="min-w-0">
            <h2 id="quick-diagnosis-title" className="truncate text-sm font-bold">
              {goal.title} · {period}
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              Registro sin culpa: captura qué ocurrió para ajustar el plan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="ui-btn-ghost p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4 p-4">
          {isRecurring ? (
            <div className="space-y-2">
              <span className="ui-overline block">Cómo fue este ciclo</span>
              <div className="ui-segmented grid w-full grid-cols-3">
                <button
                  type="button"
                  onClick={() => setOutcome('completed')}
                  className={`ui-segmented-btn ${outcome === 'completed' ? 'is-active' : ''}`}
                >
                  Cumplido
                </button>
                <button
                  type="button"
                  onClick={() => setOutcome('partial')}
                  className={`ui-segmented-btn ${outcome === 'partial' ? 'is-active' : ''}`}
                >
                  Parcial
                </button>
                <button
                  type="button"
                  onClick={() => setOutcome('missed')}
                  className={`ui-segmented-btn ${outcome === 'missed' ? 'is-active' : ''}`}
                >
                  No cumplido
                </button>
              </div>

              {goal.targetCount && (
                <div className="flex items-center gap-2 pt-1 text-xs">
                  <label
                    htmlFor="diag-progress-count"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Avance (meta: {goal.targetCount}):
                  </label>
                  <input
                    id="diag-progress-count"
                    type="number"
                    min={0}
                    max={999}
                    value={progressCount}
                    onChange={(e) => setProgressCount(e.target.value)}
                    placeholder={`ej. ${Math.max(1, goal.targetCount - 1)}`}
                    className="ui-input w-20 px-2 py-1 text-xs font-semibold"
                  />
                </div>
              )}
            </div>
          ) : (
            <div
              className="rounded-[6px] p-3 text-xs"
              style={{ backgroundColor: 'var(--ui-row)', color: 'var(--text-secondary)' }}
            >
              Esta es una meta única. Puedes ajustar su Plan B o registrar un conflicto de recursos si algo la está frenando.
            </div>
          )}

          {/* 4 universal root causes */}
          {needsDiagnosis && (
            <div className="space-y-2">
              <span className="ui-overline block">Qué pasó realmente</span>
              <div className="space-y-1.5">
                {CAUSE_OPTIONS.map((opt) => {
                  const selected = cause === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setCause(opt.id);
                        if (opt.id === 'miscalibrated') {
                          setActionTaken('recalibrate');
                        } else if (opt.id === 'blocked_by_goal') {
                          setActionTaken('link_blocker');
                        } else {
                          setActionTaken('keep');
                        }
                      }}
                      className="flex w-full items-start gap-2.5 rounded-[6px] px-3 py-2 text-left transition-colors"
                      style={{
                        backgroundColor: selected
                          ? 'var(--primary-soft)'
                          : 'var(--ui-row)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span
                        className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border"
                        style={{
                          borderColor: selected
                            ? 'var(--primary)'
                            : 'var(--border-strong)',
                          backgroundColor: selected ? 'var(--primary)' : 'transparent',
                          color: 'var(--primary-fg)',
                        }}
                      >
                        {selected && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-semibold">{opt.label}</span>
                        <span
                          className="block text-[11px]"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {opt.hint}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Cause-specific controls */}
              {cause === 'resource_shortage' && (
                <div
                  className="space-y-2.5 rounded-[6px] p-3"
                  style={{ backgroundColor: 'var(--ui-row)' }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold">Recurso que faltó</span>
                    <div className="ui-segmented">
                      {(['time', 'energy', 'money'] as const).map((res) => (
                        <button
                          key={res}
                          type="button"
                          onClick={() => setMissingResource(res)}
                          className={`ui-segmented-btn capitalize ${
                            missingResource === res ? 'is-active' : ''
                          }`}
                        >
                          {formatResource(res)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {existingConflicts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      {existingConflicts.map((c) => (
                        <span
                          key={`${c.otherGoalId}-${c.sharedResource}`}
                          className="inline-flex items-center gap-1 rounded-[4px] px-2 py-0.5 font-semibold"
                          style={{
                            backgroundColor: 'var(--status-conflict-bg)',
                            color: 'var(--status-conflict)',
                          }}
                        >
                          <Flame className="h-3 w-3" />
                          Ya compite ({formatResource(c.sharedResource)}) con{' '}
                          {goalById.get(c.otherGoalId)?.title ?? 'meta'}
                        </span>
                      ))}
                    </div>
                  )}

                  {otherActiveGoals.length > 0 && (
                    <div className="space-y-1">
                      <label
                        htmlFor="diag-conflict-peer"
                        className="block text-[11px] font-semibold"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        ¿Otra meta se llevó ese {formatResource(missingResource)}? (opcional, conecta en el Mapa)
                      </label>
                      <select
                        id="diag-conflict-peer"
                        value={conflictPeerId}
                        onChange={(e) => setConflictPeerId(e.target.value)}
                        className="ui-input w-full px-2.5 py-1.5 text-xs"
                      >
                        <option value="">No enlazar conflicto ahora</option>
                        {otherActiveGoals.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              )}

              {cause === 'blocked_by_goal' && (
                <div
                  className="space-y-2 rounded-[6px] p-3"
                  style={{ backgroundColor: 'var(--ui-row)' }}
                >
                  <label
                    htmlFor="diag-blocker-select"
                    className="flex items-center gap-1.5 text-xs font-semibold"
                  >
                    <GitBranchPlus className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                    Meta que actuó como bloqueo
                  </label>
                  <select
                    id="diag-blocker-select"
                    value={blockingGoalId}
                    onChange={(e) => setBlockingGoalId(e.target.value)}
                    className="ui-input w-full px-2.5 py-1.5 text-xs"
                  >
                    <option value="">Selecciona una meta...</option>
                    {otherGoals.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.title}
                      </option>
                    ))}
                  </select>

                  <label className="flex cursor-pointer items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={linkBlocker}
                      onChange={(e) => setLinkBlocker(e.target.checked)}
                    />
                    <span>Guardar como dependencia (requiere) en el Mapa</span>
                  </label>
                </div>
              )}

              {cause === 'miscalibrated' && (
                <div
                  className="flex flex-wrap items-center gap-2 rounded-[6px] p-3"
                  style={{ backgroundColor: 'var(--ui-row)' }}
                >
                  <span className="text-xs font-semibold">Decisión:</span>
                  <button
                    type="button"
                    onClick={() => setActionTaken('recalibrate')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs ${
                      actionTaken === 'recalibrate' ? 'ui-btn-primary' : 'ui-btn-secondary'
                    }`}
                  >
                    <SlidersHorizontal className="h-3 w-3" />
                    Recalibrar ritmo
                  </button>
                  <button
                    type="button"
                    onClick={() => setActionTaken('pause')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs ${
                      actionTaken === 'pause' ? 'ui-btn-primary' : 'ui-btn-secondary'
                    }`}
                  >
                    <Pause className="h-3 w-3" />
                    Pausar sin culpa
                  </button>
                </div>
              )}
            </div>
          )}

          {/* WOOP / Plan B box */}
          <div
            className="space-y-2 rounded-[6px] p-3"
            style={{ backgroundColor: 'var(--ui-row)' }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <ShieldAlert className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} />
                Plan B (Si-Entonces)
              </span>
              {goal.ifThenPlan && !editingIfThen && (
                <button
                  type="button"
                  onClick={() => setEditingIfThen(true)}
                  className="ui-btn-ghost px-2 py-0.5 text-[11px]"
                >
                  Editar
                </button>
              )}
            </div>

            {goal.ifThenPlan && !editingIfThen ? (
              <p
                className="rounded-[5px] px-2.5 py-2 text-xs leading-relaxed font-medium"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  color: 'var(--text-primary)',
                }}
              >
                {goal.ifThenPlan}
              </p>
            ) : (
              <input
                type="text"
                value={ifThenDraft}
                onChange={(e) => setIfThenDraft(e.target.value)}
                placeholder="Ej. Si llego tarde del día, hago solo 1 bloque corto de 15 min"
                className="ui-input w-full px-2.5 py-1.5 text-xs"
              />
            )}
          </div>

          {needsDiagnosis && (
            <div className="space-y-1">
              <label htmlFor="diag-note" className="ui-overline block">
                Nota breve (opcional)
              </label>
              <input
                id="diag-note"
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ej. Se me fue la tarde y solo alcancé a entrenar"
                className="ui-input w-full px-2.5 py-1.5 text-xs"
              />
            </div>
          )}

          {cause === 'blocked_by_goal' && needsDiagnosis && !blockingGoalId && (
            <p
              className="flex items-center gap-1.5 text-[11px] font-semibold"
              style={{ color: 'var(--status-risk)' }}
            >
              <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
              Elige qué meta bloqueó este ciclo para poder guardarlo.
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="ui-btn-ghost px-3 py-1.5 text-xs"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!canSubmit}
              className="ui-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
            >
              <Check className="h-3.5 w-3.5" />
              {submitting ? 'Guardando...' : 'Guardar registro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
