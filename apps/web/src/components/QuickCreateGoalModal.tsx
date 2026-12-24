import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Flame, GitBranchPlus, Plus, ShieldAlert, X } from 'lucide-react';
import type {
  CadenceInput,
  CadencePreset,
  CadenceUnit,
  FiniteResource,
  Goal,
  GoalModuleId,
} from '@rumbo/core';
import type { CreateGoalPayload, CreateRelationPayload } from '../api/rumbo-client';
import { useDismiss } from '../hooks/use-dismiss';
import { GOAL_MODULE_REGISTRY } from '../modules/registry';

interface QuickCreateGoalModalProps {
  readonly open: boolean;
  readonly existingGoals: readonly Goal[];
  readonly busy: boolean;
  readonly initialPrerequisiteId?: string;
  readonly onClose: () => void;
  readonly onCreateGoal: (
    payload: CreateGoalPayload,
  ) => Promise<{ readonly goal: Goal }>;
  readonly onCreateRelation: (payload: CreateRelationPayload) => Promise<unknown>;
  readonly onCreated?: (goal: Goal) => void;
}

export function QuickCreateGoalModal({
  open,
  existingGoals,
  busy,
  initialPrerequisiteId,
  onClose,
  onCreateGoal,
  onCreateRelation,
  onCreated,
}: QuickCreateGoalModalProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  const [title, setTitle] = useState('');
  const [module, setModule] = useState<GoalModuleId>('generic');
  const [kind, setKind] = useState<'recurring' | 'finite'>('recurring');
  const [cadenceMode, setCadenceMode] = useState<CadencePreset | 'custom'>('weekly');
  const [customEvery, setCustomEvery] = useState(2);
  const [customUnit, setCustomUnit] = useState<CadenceUnit>('weeks');
  const [showNetworkOptions, setShowNetworkOptions] = useState(Boolean(initialPrerequisiteId));
  const [prerequisiteGoalId, setPrerequisiteGoalId] = useState(initialPrerequisiteId ?? '');
  const [competesWithGoalId, setCompetesWithGoalId] = useState('');
  const [conflictResource, setConflictResource] = useState<FiniteResource>('time');
  const [ifThenPlan, setIfThenPlan] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useDismiss(open, onClose, [dialogRef]);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setModule('generic');
    setKind('recurring');
    setCadenceMode('weekly');
    setCustomEvery(2);
    setCustomUnit('weeks');
    setPrerequisiteGoalId(initialPrerequisiteId ?? '');
    setCompetesWithGoalId('');
    setConflictResource('time');
    setIfThenPlan('');
    setShowNetworkOptions(Boolean(initialPrerequisiteId));
    const frame = requestAnimationFrame(() => titleInputRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [open, initialPrerequisiteId]);

  if (!open) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed || busy || submitting) return;

    const prereq = existingGoals.find((g) => g.id === prerequisiteGoalId);
    const startsBlocked =
      prereq !== undefined &&
      ((prereq.kind === 'finite' && prereq.status !== 'completed') ||
        (prereq.kind === 'recurring' && prereq.status !== 'active'));

    const resolvedCadence: CadenceInput =
      cadenceMode === 'custom'
        ? { every: Math.max(1, Math.floor(customEvery) || 1), unit: customUnit }
        : cadenceMode;

    setSubmitting(true);
    try {
      const created = await onCreateGoal({
        kind,
        title: trimmed,
        module,
        status: startsBlocked ? 'blocked' : 'active',
        cadence: kind === 'recurring' ? resolvedCadence : undefined,
        prerequisiteGoalId: prereq?.id,
        ifThenPlan: ifThenPlan.trim() || undefined,
      });

      if (competesWithGoalId && competesWithGoalId !== created.goal.id) {
        await onCreateRelation({
          fromId: created.goal.id,
          toId: competesWithGoalId,
          kind: 'competes_with',
          sharedResource: conflictResource,
        });
      }

      onCreated?.(created.goal);
      onClose();
    } catch {
      // Error surfaced via parent toast
    } finally {
      setSubmitting(false);
    }
  };

  const selectedModuleInfo =
    GOAL_MODULE_REGISTRY.find((entry) => entry.id === module) ?? GOAL_MODULE_REGISTRY[0]!;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center p-4"
      style={{ backgroundColor: 'rgba(10, 12, 18, 0.56)', backdropFilter: 'blur(3px)' }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-create-goal-title"
        className="ui-shell w-full max-w-md overflow-hidden border shadow-2xl"
        style={{ borderColor: 'var(--ui-divider)' }}
      >
        <div
          className="flex items-center justify-between px-4 py-3"
          style={{ borderBottom: '1px solid var(--ui-divider)' }}
        >
          <div>
            <h2 id="quick-create-goal-title" className="text-sm font-bold">
              Nueva meta
            </h2>
            <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
              Crea la meta rápido; las conexiones con la red son opcionales.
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
          <div className="space-y-1.5">
            <label htmlFor="quick-goal-name" className="ui-overline block">
              Nombre
            </label>
            <input
              id="quick-goal-name"
              ref={titleInputRef}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Presupuesto mensual, Estudiar inglés, Proyecto X"
              className="ui-input w-full px-3 py-2 text-sm font-medium"
            />
          </div>

          <div className="space-y-1.5">
            <span className="ui-overline block">Módulo a medida</span>
            <div className="ui-segmented grid w-full grid-cols-3">
              {GOAL_MODULE_REGISTRY.map((entry) => {
                const active = module === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setModule(entry.id)}
                    className={`ui-segmented-btn ${active ? 'is-active' : ''}`}
                  >
                    {entry.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {selectedModuleInfo.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1.5">
              <span className="ui-overline block">Tipo</span>
              <div className="ui-segmented grid w-full grid-cols-2">
                <button
                  type="button"
                  onClick={() => setKind('recurring')}
                  className={`ui-segmented-btn ${kind === 'recurring' ? 'is-active' : ''}`}
                >
                  Continua
                </button>
                <button
                  type="button"
                  onClick={() => setKind('finite')}
                  className={`ui-segmented-btn ${kind === 'finite' ? 'is-active' : ''}`}
                >
                  Única
                </button>
              </div>
            </div>

            {kind === 'recurring' ? (
              <div className="space-y-1.5">
                <label htmlFor="quick-goal-cadence" className="ui-overline block">
                  Ritmo
                </label>
                <select
                  id="quick-goal-cadence"
                  value={cadenceMode}
                  onChange={(e) => setCadenceMode(e.target.value as CadencePreset | 'custom')}
                  className="ui-input w-full px-2.5 py-2 text-xs font-semibold"
                >
                  <option value="weekly">Semanal</option>
                  <option value="monthly">Mensual</option>
                  <option value="quarterly">Trimestral</option>
                  <option value="annual">Anual</option>
                  <option value="custom">Personalizado...</option>
                </select>
              </div>
            ) : (
              <div className="flex items-end pb-1.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                Se cierra cuando cumples el objetivo final.
              </div>
            )}
          </div>

          {kind === 'recurring' && cadenceMode === 'custom' && (
            <div className="flex items-center gap-2 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Cada</span>
              <input
                type="number"
                min={1}
                max={365}
                value={customEvery}
                onChange={(e) => setCustomEvery(Number(e.target.value))}
                className="ui-input w-16 px-2 py-1.5 text-center text-xs font-semibold"
              />
              <select
                value={customUnit}
                onChange={(e) => setCustomUnit(e.target.value as CadenceUnit)}
                className="ui-input flex-1 px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="days">días</option>
                <option value="weeks">semanas</option>
                <option value="months">meses</option>
                <option value="years">años</option>
              </select>
            </div>
          )}

          {/* Progressive graph questions from foundations.md (optional) */}
          <div
            className="rounded-[6px] p-2.5"
            style={{ backgroundColor: 'var(--ui-row)' }}
          >
            <button
              type="button"
              onClick={() => setShowNetworkOptions((prev) => !prev)}
              className="flex w-full items-center justify-between text-left text-xs font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                {showNetworkOptions ? (
                  <ChevronDown className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
                )}
                Conexiones y Plan B (opcional)
              </span>
              <span className="text-[11px] font-normal" style={{ color: 'var(--text-muted)' }}>
                Red progresiva
              </span>
            </button>

            {showNetworkOptions && (
              <div className="mt-3 space-y-3">
                {existingGoals.length > 0 && (
                  <>
                    <div className="space-y-1">
                      <label
                        htmlFor="quick-goal-prereq"
                        className="flex items-center gap-1.5 text-[11px] font-semibold"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <GitBranchPlus className="h-3 w-3" style={{ color: 'var(--primary)' }} />
                        ¿Depende de alguna meta que ya tienes?
                      </label>
                      <select
                        id="quick-goal-prereq"
                        value={prerequisiteGoalId}
                        onChange={(e) => setPrerequisiteGoalId(e.target.value)}
                        className="ui-input w-full px-2.5 py-1.5 text-xs"
                      >
                        <option value="">Ninguna por ahora</option>
                        {existingGoals.map((g) => (
                          <option key={g.id} value={g.id}>
                            {g.title}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="quick-goal-compete"
                        className="flex items-center gap-1.5 text-[11px] font-semibold"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <Flame className="h-3 w-3" style={{ color: 'var(--status-conflict)' }} />
                        ¿Compite por tiempo, energía o dinero con otra?
                      </label>
                      <div className="flex gap-2">
                        <select
                          id="quick-goal-compete"
                          value={competesWithGoalId}
                          onChange={(e) => setCompetesWithGoalId(e.target.value)}
                          className="ui-input flex-1 px-2.5 py-1.5 text-xs"
                        >
                          <option value="">Sin conflicto declarado</option>
                          {existingGoals.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.title}
                            </option>
                          ))}
                        </select>
                        {competesWithGoalId && (
                          <select
                            aria-label="Recurso compartido"
                            value={conflictResource}
                            onChange={(e) =>
                              setConflictResource(e.target.value as FiniteResource)
                            }
                            className="ui-input px-2 py-1.5 text-xs font-semibold"
                          >
                            <option value="time">Tiempo</option>
                            <option value="energy">Energía</option>
                            <option value="money">Dinero</option>
                          </select>
                        )}
                      </div>
                    </div>
                  </>
                )}

                <div className="space-y-1">
                  <label
                    htmlFor="quick-goal-woop"
                    className="flex items-center gap-1.5 text-[11px] font-semibold"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    <ShieldAlert className="h-3 w-3" style={{ color: 'var(--accent)' }} />
                    ¿Qué podría frenarte? Plan B (Si-Entonces)
                  </label>
                  <input
                    id="quick-goal-woop"
                    type="text"
                    value={ifThenPlan}
                    onChange={(e) => setIfThenPlan(e.target.value)}
                    placeholder="Ej. Si se me va el tiempo, hago solo 1 bloque de 15 min"
                    className="ui-input w-full px-2.5 py-1.5 text-xs"
                  />
                </div>
              </div>
            )}
          </div>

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
              disabled={busy || submitting || !title.trim()}
              className="ui-btn-primary inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" />
              {submitting ? 'Creando...' : 'Crear meta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
