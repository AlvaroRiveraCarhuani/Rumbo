import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flame,
  GitBranchPlus,
  Link2,
  ListChecks,
  Pause,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  CycleLog,
  DiagnosisCause,
  FiniteResource,
  Goal,
  GoalStatus,
  RecalibrationAction,
  Relation,
  UpdateGoalDetailsPatch,
} from '@rumbo/core';
import type { RecordCyclePayload, SnapshotResponse } from '../api/rumbo-client';
import { getCurrentWeekPeriod } from '../hooks/use-rumbo-data';
import type { ThemePack } from '../themes/types';
import { formatCadence, formatResource, SignalBadge, StatusBadge } from './GoalBadges';

interface NodeInspectorDrawerProps {
  readonly goal: Goal;
  readonly pack: ThemePack;
  readonly snapshot: SnapshotResponse;
  readonly cycles: readonly CycleLog[];
  readonly busy: boolean;
  readonly onClose: () => void;
  readonly onSelectGoal: (goalId: string) => void;
  readonly onOpenSubGoalGraph: (goalId: string) => void;
  readonly onCreateDependentGoal: (prerequisiteGoalId: string) => void;
  readonly onUpdateDetails: (goalId: string, patch: UpdateGoalDetailsPatch) => Promise<unknown>;
  readonly onUpdateStatus: (goalId: string, status: GoalStatus) => Promise<unknown>;
  readonly onAddSubGoal: (goalId: string, title: string) => Promise<unknown>;
  readonly onToggleSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRemoveSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRecordCycle: (payload: RecordCyclePayload) => Promise<unknown>;
  readonly onDeleteRelation: (relationId: string) => Promise<unknown>;
}

const CAUSES: readonly {
  readonly id: DiagnosisCause;
  readonly label: string;
  readonly defaultAction: RecalibrationAction;
}[] = [
  { id: 'trigger_missed', label: 'Olvido / disparador', defaultAction: 'keep' },
  { id: 'blocked_by_goal', label: 'Bloqueado por otra meta', defaultAction: 'link_blocker' },
  { id: 'resource_shortage', label: 'Falta de tiempo, energía o dinero', defaultAction: 'pause' },
  { id: 'miscalibrated', label: 'Meta mal calibrada', defaultAction: 'recalibrate' },
];

export function NodeInspectorDrawer({
  goal,
  pack,
  snapshot,
  cycles,
  busy,
  onClose,
  onSelectGoal,
  onOpenSubGoalGraph,
  onCreateDependentGoal,
  onUpdateDetails,
  onUpdateStatus,
  onAddSubGoal,
  onToggleSubGoal,
  onRemoveSubGoal,
  onRecordCycle,
  onDeleteRelation,
}: NodeInspectorDrawerProps) {
  const [diagnosing, setDiagnosing] = useState(false);
  const [newSubGoalTitle, setNewSubGoalTitle] = useState('');
  const [cause, setCause] = useState<DiagnosisCause>('blocked_by_goal');
  const [blockingGoalId, setBlockingGoalId] = useState('');
  const [missingResource, setMissingResource] = useState<FiniteResource>('time');
  const [actionTaken, setActionTaken] = useState<RecalibrationAction>('link_blocker');
  const [note, setNote] = useState('');
  const [detailsOpen, setDetailsOpen] = useState(
    Boolean(goal.commitmentWhy || goal.ifThenPlan || goal.clarity),
  );
  const [whyDraft, setWhyDraft] = useState(goal.commitmentWhy ?? '');
  const [notesDraft, setNotesDraft] = useState(goal.clarity ?? '');
  const [newPlanB, setNewPlanB] = useState('');

  useEffect(() => {
    setWhyDraft(goal.commitmentWhy ?? '');
    setNotesDraft(goal.clarity ?? '');
    setNewPlanB('');
    setDetailsOpen(Boolean(goal.commitmentWhy || goal.ifThenPlan || goal.clarity));
  }, [goal.id, goal.commitmentWhy, goal.clarity, goal.ifThenPlan]);

  const backupPlans = (goal.ifThenPlan ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const handleToggleTag = async (tagId: string) => {
    const nextTags = goal.tagIds.includes(tagId)
      ? goal.tagIds.filter((id) => id !== tagId)
      : [...goal.tagIds, tagId];
    await onUpdateDetails(goal.id, { tagIds: nextTags });
  };

  const handleSaveWhy = async () => {
    const trimmed = whyDraft.trim();
    if (trimmed === (goal.commitmentWhy ?? '')) return;
    await onUpdateDetails(goal.id, { commitmentWhy: trimmed || null });
  };

  const handleSaveNotes = async () => {
    const trimmed = notesDraft.trim();
    if (trimmed === (goal.clarity ?? '')) return;
    await onUpdateDetails(goal.id, { clarity: trimmed || null });
  };

  const handleAddPlanB = async () => {
    const trimmed = newPlanB.trim();
    if (!trimmed) return;
    setNewPlanB('');
    const nextPlans = [...backupPlans, trimmed];
    await onUpdateDetails(goal.id, { ifThenPlan: nextPlans.join('\n') });
  };

  const handleRemovePlanB = async (indexToRemove: number) => {
    const nextPlans = backupPlans.filter((_, idx) => idx !== indexToRemove);
    await onUpdateDetails(goal.id, {
      ifThenPlan: nextPlans.length > 0 ? nextPlans.join('\n') : null,
    });
  };

  const Icon = pack.icons.resolveGoalIcon(goal);
  const signals = snapshot.derivedSignals[goal.id];
  const goalById = new Map(snapshot.goals.map((g) => [g.id, g]));
  const relatedEdges = snapshot.relations.filter(
    (r) => r.fromId === goal.id || r.toId === goal.id,
  );
  const goalCycles = cycles.filter((c) => c.goalId === goal.id).slice(-3).reverse();
  const candidateBlockers = snapshot.goals.filter((g) => g.id !== goal.id);

  const handleReportStumble = async (event: React.FormEvent) => {
    event.preventDefault();
    await onRecordCycle({
      goalId: goal.id,
      period: getCurrentWeekPeriod(),
      outcome: 'missed',
      diagnosis: {
        cause,
        blockingGoalId: cause === 'blocked_by_goal' && blockingGoalId ? blockingGoalId : undefined,
        missingResource: cause === 'resource_shortage' ? missingResource : undefined,
        actionTaken,
        note: note.trim() || undefined,
      },
    });
    setDiagnosing(false);
    setNote('');
  };

  const describeRelation = (rel: Relation) => {
    const isOut = rel.fromId === goal.id;
    const otherTitle = goalById.get(isOut ? rel.toId : rel.fromId)?.title ?? 'Meta';
    if (rel.kind === 'requires') {
      return isOut ? `Desbloquea → ${otherTitle}` : `Requiere ← ${otherTitle}`;
    }
    if (rel.kind === 'supports') {
      return isOut ? `Aporta a → ${otherTitle}` : `Impulsada por ← ${otherTitle}`;
    }
    return `Compite (${formatResource(rel.sharedResource)}) ↔ ${otherTitle}`;
  };

  return (
    <aside
      className="rumbo-panel fixed inset-x-3 bottom-3 z-40 flex max-h-[78vh] flex-col overflow-hidden md:inset-y-4 md:right-4 md:left-auto md:max-h-none md:w-96"
      role="dialog"
      aria-label={`Detalle de ${goal.title}`}
    >
      {/* Header */}
      <div
        className="flex items-start justify-between gap-3 border-b p-4"
        style={{ borderColor: 'var(--border-default)' }}
      >
        <div className="flex items-center gap-3">
          <div
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
            style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
          >
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-extrabold leading-tight">{goal.title}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <StatusBadge status={goal.status} />
              <span className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                {goal.kind === 'recurring'
                  ? `Se repite · ${formatCadence(goal.cadence)}`
                  : 'Meta única'}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar inspector"
          className="rounded-lg p-1.5 transition-colors hover:opacity-80"
          style={{ color: 'var(--text-secondary)' }}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Body */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {/* Derived Signals */}
        {((signals?.inheritedRiskFrom.length ?? 0) > 0 ||
          (signals?.activeConflicts.length ?? 0) > 0) && (
          <div className="flex flex-wrap gap-1.5">
            {signals?.inheritedRiskFrom.map((srcId) => (
              <SignalBadge key={srcId} tone="risk">
                <AlertTriangle className="h-3 w-3" />
                Base en riesgo: {goalById.get(srcId)?.title ?? srcId}
              </SignalBadge>
            ))}
            {signals?.activeConflicts.map((c) => (
              <SignalBadge key={`${c.otherGoalId}-${c.sharedResource}`} tone="conflict">
                <Flame className="h-3 w-3" />
                Compite ({formatResource(c.sharedResource)}) con{' '}
                {goalById.get(c.otherGoalId)?.title ?? 'meta'}
              </SignalBadge>
            ))}
          </div>
        )}

        {/* Open Level-2 Workspace */}
        <button
          type="button"
          onClick={() => onOpenSubGoalGraph(goal.id)}
          className="flex w-full items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-extrabold transition-opacity hover:opacity-90"
          style={{
            backgroundColor: 'var(--primary-soft)',
            borderColor: 'var(--primary)',
            color: 'var(--primary)',
          }}
        >
          <span>Abrir espacio de la meta (Plan semanal y Recursos)</span>
          <ArrowUpRight className="h-4 w-4 shrink-0" />
        </button>

        {/* Management-by-Exception Actions */}
        <div
          className="rounded-2xl border p-3.5"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
        >
          {goal.kind === 'recurring' && goal.status === 'active' && (
            <p className="mb-3 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Encaminada. No hace falta tildar nada: solo actúa si surge un bloqueo.
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            {goal.kind === 'finite' && goal.status !== 'completed' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onUpdateStatus(goal.id, 'completed')}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-60"
                style={{ backgroundColor: 'var(--status-done)', color: '#1b1404' }}
              >
                <CheckCircle2 className="h-4 w-4" />
                Marcar como lograda
              </button>
            )}

            {goal.kind === 'recurring' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => setDiagnosing((prev) => !prev)}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-60"
                style={{
                  backgroundColor: diagnosing ? 'var(--accent)' : 'var(--accent-soft)',
                  color: diagnosing ? 'var(--accent-fg)' : 'var(--accent)',
                }}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                {diagnosing ? 'Cancelar diagnóstico' : 'Reportar bloqueo'}
              </button>
            )}

            {goal.status !== 'active' && goal.status !== 'completed' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onUpdateStatus(goal.id, 'active')}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-60"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                <Play className="h-3.5 w-3.5" />
                Reactivar
              </button>
            )}

            {goal.status === 'active' && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void onUpdateStatus(goal.id, 'paused')}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold"
                style={{ borderColor: 'var(--border-default)', color: 'var(--text-secondary)' }}
              >
                <Pause className="h-3.5 w-3.5" />
                Pausar
              </button>
            )}
          </div>

          {/* Inline 4-Cause Blameless Diagnosis */}
          {diagnosing && (
            <form
              onSubmit={(e) => void handleReportStumble(e)}
              className="mt-3 space-y-3 border-t pt-3"
              style={{ borderColor: 'var(--border-default)' }}
            >
              <p className="text-xs font-bold">¿Qué frenó esta meta?</p>
              <div className="grid gap-1.5">
                {CAUSES.map((item) => {
                  const active = cause === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setCause(item.id);
                        setActionTaken(item.defaultAction);
                      }}
                      className="rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-surface)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-default)',
                        color: active ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              {cause === 'blocked_by_goal' && (
                <select
                  value={blockingGoalId}
                  onChange={(e) => setBlockingGoalId(e.target.value)}
                  className="rumbo-input"
                >
                  <option value="">Enlazar meta bloqueadora (opcional)</option>
                  {candidateBlockers.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              )}

              {cause === 'resource_shortage' && (
                <select
                  value={missingResource}
                  onChange={(e) => setMissingResource(e.target.value as FiniteResource)}
                  className="rumbo-input"
                >
                  <option value="time">Faltó tiempo</option>
                  <option value="energy">Faltó energía</option>
                  <option value="money">Faltó dinero</option>
                </select>
              )}

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota breve (opcional)"
                className="rumbo-input"
              />

              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-60"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
              >
                {busy ? 'Guardando...' : 'Guardar y recalibrar'}
              </button>
            </form>
          )}
        </div>

        {/* Human Context, Tags & Multiple Backup Plans */}
        <div
          className="rounded-2xl border p-3.5"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
        >
          <button
            type="button"
            onClick={() => setDetailsOpen((prev) => !prev)}
            className="flex w-full items-center justify-between text-left text-xs font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>
              Contexto y planes B
              {backupPlans.length > 0 ? ` (${backupPlans.length})` : ''}
            </span>
            {detailsOpen ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>

          {detailsOpen && (
            <div className="mt-3 space-y-3">
              {/* Tags */}
              {snapshot.tags.length > 0 && (
                <div className="space-y-1">
                  <span className="text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                    Área
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {snapshot.tags.map((tag) => {
                      const active = goal.tagIds.includes(tag.id);
                      return (
                        <button
                          key={tag.id}
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggleTag(tag.id)}
                          className="rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition-colors"
                          style={{
                            backgroundColor: active ? `${tag.color}22` : 'var(--bg-surface)',
                            borderColor: active ? tag.color : 'var(--border-default)',
                            color: active ? tag.color : 'var(--text-secondary)',
                          }}
                        >
                          {tag.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Why it matters */}
              <div className="space-y-1">
                <label
                  htmlFor="inspector-why"
                  className="block text-[11px] font-bold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  ¿Para qué te importa?
                </label>
                <textarea
                  id="inspector-why"
                  rows={2}
                  value={whyDraft}
                  onChange={(e) => setWhyDraft(e.target.value)}
                  onBlur={() => void handleSaveWhy()}
                  placeholder="Ej. Mejorar mi salud y tener más energía"
                  className="rumbo-input w-full resize-none py-1.5 text-xs"
                />
              </div>

              {/* Multiple Backup Plans */}
              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold" style={{ color: 'var(--text-secondary)' }}>
                  Planes B si se complica
                </span>
                {backupPlans.length > 0 && (
                  <div className="space-y-1.5">
                    {backupPlans.map((plan, idx) => (
                      <div
                        key={`${idx}-${plan}`}
                        className="flex items-start justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-default)',
                        }}
                      >
                        <span className="flex-1 leading-snug">{plan}</span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRemovePlanB(idx)}
                          aria-label="Eliminar plan B"
                          className="rounded-lg p-0.5 opacity-60 hover:opacity-100"
                          style={{ color: 'var(--status-conflict)' }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleAddPlanB();
                  }}
                  className="flex items-center gap-1.5"
                >
                  <input
                    type="text"
                    value={newPlanB}
                    onChange={(e) => setNewPlanB(e.target.value)}
                    placeholder="Ej. Pasarlo al día siguiente o hacer media rutina"
                    className="rumbo-input flex-1 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busy || !newPlanB.trim()}
                    aria-label="Agregar alternativa"
                    className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
                    style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>

              {/* Optional free notes */}
              <div className="space-y-1">
                <label
                  htmlFor="inspector-notes"
                  className="block text-[11px] font-bold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Notas (opcional)
                </label>
                <textarea
                  id="inspector-notes"
                  rows={2}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  onBlur={() => void handleSaveNotes()}
                  placeholder="Cualquier detalle útil para acordarte"
                  className="rumbo-input w-full resize-none py-1.5 text-xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* Internal Sub-goals (A -> B steps) */}
        <div
          className="rounded-2xl border p-3.5"
          style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
        >
          <div className="mb-2.5 flex items-center justify-between">
            <div
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              <ListChecks className="h-3.5 w-3.5" />
              Submetas (de A hacia B)
            </div>
            <div className="flex items-center gap-2">
              {goal.subGoals.length > 0 && (
                <span className="text-[11px] font-bold" style={{ color: 'var(--primary)' }}>
                  {goal.subGoals.filter((s) => s.done).length}/{goal.subGoals.length}
                </span>
              )}
              <button
                type="button"
                onClick={() => onOpenSubGoalGraph(goal.id)}
                className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold transition-colors hover:opacity-85"
                style={{
                  backgroundColor: 'var(--primary-soft)',
                  borderColor: 'var(--primary)',
                  color: 'var(--primary)',
                }}
              >
                <ArrowUpRight className="h-3 w-3" />
                Abrir espacio
              </button>
            </div>
          </div>

          {goal.subGoals.length > 0 && (
            <div className="mb-3 space-y-1.5">
              {goal.subGoals.map((sub) => (
                <div
                  key={sub.id}
                  className="flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
                >
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onToggleSubGoal(goal.id, sub.id)}
                    className="flex flex-1 items-center gap-2 text-left"
                  >
                    <span
                      className="grid h-4 w-4 shrink-0 place-items-center rounded border"
                      style={{
                        backgroundColor: sub.done ? 'var(--primary)' : 'transparent',
                        borderColor: sub.done ? 'var(--primary)' : 'var(--border-strong)',
                        color: 'var(--primary-fg)',
                      }}
                    >
                      {sub.done && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <span
                      className={sub.done ? 'line-through opacity-60' : 'font-semibold'}
                    >
                      {sub.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onRemoveSubGoal(goal.id, sub.id)}
                    aria-label="Eliminar submeta"
                    className="rounded-lg p-1 opacity-60 hover:opacity-100"
                    style={{ color: 'var(--status-conflict)' }}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = newSubGoalTitle.trim();
              if (!trimmed) return;
              setNewSubGoalTitle('');
              void onAddSubGoal(goal.id, trimmed);
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={newSubGoalTitle}
              onChange={(e) => setNewSubGoalTitle(e.target.value)}
              placeholder="Ej. Correr 5K, Inscribirse..."
              className="rumbo-input flex-1 py-1.5 text-xs"
            />
            <button
              type="submit"
              disabled={busy || !newSubGoalTitle.trim()}
              aria-label="Agregar submeta"
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold disabled:opacity-50"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
            >
              <Plus className="h-3.5 w-3.5" />
              Paso
            </button>
          </form>
        </div>

        {/* Connections */}
        <div>
          <div className="mb-2 flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              <Link2 className="h-3.5 w-3.5" />
              Conexiones ({relatedEdges.length})
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => onCreateDependentGoal(goal.id)}
              className="inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--primary-soft)',
                borderColor: 'var(--primary)',
                color: 'var(--primary)',
              }}
            >
              <GitBranchPlus className="h-3 w-3" />
              Crear dependiente
            </button>
          </div>
          {relatedEdges.length === 0 ? (
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Arrastra desde el punto inferior de una ficha al punto superior de otra para conectarlas.
            </p>
          ) : (
            <div className="space-y-1.5">
              {relatedEdges.map((rel) => {
                const otherId = rel.fromId === goal.id ? rel.toId : rel.fromId;
                return (
                  <div
                    key={rel.id}
                    className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectGoal(otherId)}
                      className="flex-1 text-left font-semibold hover:underline"
                    >
                      {describeRelation(rel)}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onDeleteRelation(rel.id)}
                      aria-label="Eliminar conexión"
                      className="rounded-lg p-1 hover:opacity-75"
                      style={{ color: 'var(--status-conflict)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Recent Diagnoses / Logs */}
        {goalCycles.length > 0 && (
          <div>
            <div className="mb-2 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
              Historial reciente
            </div>
            <div className="space-y-1.5">
              {goalCycles.map((log) => (
                <div
                  key={log.id}
                  className="flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs"
                  style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
                >
                  <span style={{ color: 'var(--text-muted)' }}>{log.period}</span>
                  <span className="font-bold">
                    {log.outcome === 'missed'
                      ? 'Bloqueo diagnosticado'
                      : log.outcome === 'partial'
                        ? 'Parcial'
                        : 'Cumplido'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
