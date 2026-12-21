import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  FolderOpen,
  ListChecks,
  Pause,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  CycleLog,
  DiagnosisCause,
  FiniteResource,
  Goal,
  GoalPlanConfig,
  GoalResource,
  GoalStatus,
  RecalibrationAction,
  ResolvedPeriodPlan,
  UpdateGoalDetailsPatch,
  UpdateGoalResourcePatch,
  UpdatePeriodPlanPatch,
} from '@rumbo/core';
import {
  rumboApi,
  type CreateGoalPayload,
  type CreateRelationPayload,
  type RecordCyclePayload,
  type SnapshotResponse,
} from '../../api/rumbo-client';
import { getCurrentWeekPeriod } from '../../hooks/use-rumbo-data';
import type { ThemePack } from '../../themes/types';
import { formatCadence, StatusBadge } from '../GoalBadges';
import { GlobalDependenciesBar } from './GlobalDependenciesBar';
import { ResourcesSection } from './ResourcesSection';
import { WeeklyPlanSection } from './WeeklyPlanSection';

type WorkspaceTab = 'plan' | 'resources' | 'milestones' | 'context';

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

interface GoalWorkspaceViewProps {
  readonly goal: Goal;
  readonly snapshot: SnapshotResponse;
  readonly cycles: readonly CycleLog[];
  readonly pack: ThemePack;
  readonly showBlockCheckboxes: boolean;
  readonly busy: boolean;
  readonly onBack: () => void;
  readonly onNavigateGoal: (goalId: string) => void;
  readonly onCreateGoal: (payload: CreateGoalPayload) => Promise<{ readonly goal: Goal }>;
  readonly onCreateRelation: (payload: CreateRelationPayload) => Promise<unknown>;
  readonly onDeleteRelation: (relationId: string) => Promise<unknown>;
  readonly onUpdateDetails: (goalId: string, patch: UpdateGoalDetailsPatch) => Promise<unknown>;
  readonly onUpdateStatus: (goalId: string, status: GoalStatus) => Promise<unknown>;
  readonly onAddSubGoal: (goalId: string, title: string) => Promise<unknown>;
  readonly onToggleSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRemoveSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRecordCycle: (payload: RecordCyclePayload) => Promise<unknown>;
  readonly onSaveGoalPlan: (goalId: string, config: GoalPlanConfig) => Promise<unknown>;
}

export function GoalWorkspaceView({
  goal,
  snapshot,
  cycles,
  pack,
  showBlockCheckboxes,
  busy,
  onBack,
  onNavigateGoal,
  onCreateGoal,
  onCreateRelation,
  onDeleteRelation,
  onUpdateDetails,
  onUpdateStatus,
  onAddSubGoal,
  onToggleSubGoal,
  onRemoveSubGoal,
  onRecordCycle,
  onSaveGoalPlan,
}: GoalWorkspaceViewProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    goal.kind === 'recurring' ? 'plan' : 'milestones',
  );
  const [period, setPeriod] = useState<string>(() => getCurrentWeekPeriod());
  const [resolvedPlan, setResolvedPlan] = useState<ResolvedPeriodPlan | null>(null);
  const [resources, setResources] = useState<readonly GoalResource[]>([]);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);

  // Diagnosis inline state
  const [diagnosing, setDiagnosing] = useState(false);
  const [cause, setCause] = useState<DiagnosisCause>('blocked_by_goal');
  const [blockingGoalId, setBlockingGoalId] = useState('');
  const [missingResource, setMissingResource] = useState<FiniteResource>('time');
  const [actionTaken, setActionTaken] = useState<RecalibrationAction>('link_blocker');
  const [diagNote, setDiagNote] = useState('');

  // Milestones & Context form states
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [whyDraft, setWhyDraft] = useState(goal.commitmentWhy ?? '');
  const [notesDraft, setNotesDraft] = useState(goal.clarity ?? '');
  const [newPlanB, setNewPlanB] = useState('');

  const loadWorkspaceData = useCallback(async () => {
    try {
      setWorkspaceError(null);
      const [planRes, resList] = await Promise.all([
        rumboApi.getGoalPeriodPlan(goal.id, period),
        rumboApi.listGoalResources(goal.id),
      ]);
      setResolvedPlan(planRes.plan);
      setResources(resList.resources);
    } catch (err) {
      setWorkspaceError(
        err instanceof Error ? err.message : 'No se pudo cargar el espacio de la meta.',
      );
    }
  }, [goal.id, period]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Reset tab & local form state when switching to another goal
  useEffect(() => {
    setActiveTab(goal.kind === 'recurring' ? 'plan' : 'milestones');
    setDiagnosing(false);
    setNewMilestoneTitle('');
    setNewPlanB('');
    setWhyDraft(goal.commitmentWhy ?? '');
    setNotesDraft(goal.clarity ?? '');
  }, [goal.id, goal.kind]);

  useEffect(() => {
    setWhyDraft(goal.commitmentWhy ?? '');
    setNotesDraft(goal.clarity ?? '');
  }, [goal.commitmentWhy, goal.clarity]);

  const Icon = pack.icons.resolveGoalIcon(goal);
  const doneMilestones = goal.subGoals.filter((s) => s.done).length;
  const backupPlans = (goal.ifThenPlan ?? '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const goalCycles = cycles.filter((c) => c.goalId === goal.id).slice(-5).reverse();
  const candidateBlockers = snapshot.goals.filter((g) => g.id !== goal.id);

  const tabs: readonly {
    readonly id: WorkspaceTab;
    readonly label: string;
    readonly icon: React.ReactNode;
  }[] =
    goal.kind === 'recurring'
      ? [
          { id: 'plan', label: 'Plan semanal', icon: <CalendarDays className="h-3.5 w-3.5" /> },
          {
            id: 'resources',
            label: `Recursos (${resources.length})`,
            icon: <FolderOpen className="h-3.5 w-3.5" />,
          },
          {
            id: 'milestones',
            label: `Hitos (${doneMilestones}/${goal.subGoals.length})`,
            icon: <ListChecks className="h-3.5 w-3.5" />,
          },
          { id: 'context', label: 'Contexto y Planes B', icon: <Sparkles className="h-3.5 w-3.5" /> },
        ]
      : [
          {
            id: 'milestones',
            label: `Hitos (${doneMilestones}/${goal.subGoals.length})`,
            icon: <ListChecks className="h-3.5 w-3.5" />,
          },
          { id: 'plan', label: 'Plan semanal', icon: <CalendarDays className="h-3.5 w-3.5" /> },
          {
            id: 'resources',
            label: `Recursos (${resources.length})`,
            icon: <FolderOpen className="h-3.5 w-3.5" />,
          },
          { id: 'context', label: 'Contexto y Planes B', icon: <Sparkles className="h-3.5 w-3.5" /> },
        ];

  const handleSavePlan = async (config: GoalPlanConfig) => {
    await onSaveGoalPlan(goal.id, config);
    const refreshed = await rumboApi.getGoalPeriodPlan(goal.id, period);
    setResolvedPlan(refreshed.plan);
  };

  const handleUpdatePeriodPlan = async (patch: UpdatePeriodPlanPatch) => {
    try {
      setWorkspaceError(null);
      const res = await rumboApi.updateGoalPeriodPlan(goal.id, period, patch);
      setResolvedPlan(res.plan);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al actualizar semana.');
    }
  };

  const handleToggleBlock = async (blockId: string) => {
    try {
      setWorkspaceError(null);
      const res = await rumboApi.toggleGoalPeriodBlock(goal.id, period, blockId);
      setResolvedPlan(res.plan);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al marcar bloque.');
    }
  };

  const handleAddResource = async (body: {
    readonly kind: 'note' | 'link';
    readonly title: string;
    readonly content?: string;
    readonly url?: string;
    readonly blockId?: string;
  }) => {
    try {
      setWorkspaceError(null);
      const res = await rumboApi.addGoalResource(goal.id, body);
      setResources((prev) => [...prev, res.resource]);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al guardar recurso.');
    }
  };

  const handleUploadImage = async (
    file: File,
    options?: { readonly title?: string; readonly blockId?: string },
  ) => {
    try {
      setWorkspaceError(null);
      const res = await rumboApi.uploadGoalImage(goal.id, file, options);
      setResources((prev) => [...prev, res.resource]);
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al subir imagen.');
    }
  };

  const handleUpdateResource = async (
    resourceId: string,
    patch: UpdateGoalResourcePatch,
  ) => {
    try {
      setWorkspaceError(null);
      const res = await rumboApi.updateGoalResource(goal.id, resourceId, patch);
      setResources((prev) =>
        prev.map((item) => (item.id === resourceId ? res.resource : item)),
      );
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al actualizar recurso.');
    }
  };

  const handleRemoveResource = async (resourceId: string) => {
    try {
      setWorkspaceError(null);
      await rumboApi.removeGoalResource(goal.id, resourceId);
      setResources((prev) => prev.filter((item) => item.id !== resourceId));
    } catch (err) {
      setWorkspaceError(err instanceof Error ? err.message : 'Error al eliminar recurso.');
    }
  };

  const handleReportStumble = async (event: React.FormEvent) => {
    event.preventDefault();
    await onRecordCycle({
      goalId: goal.id,
      period,
      outcome: 'missed',
      diagnosis: {
        cause,
        blockingGoalId:
          cause === 'blocked_by_goal' && blockingGoalId ? blockingGoalId : undefined,
        missingResource: cause === 'resource_shortage' ? missingResource : undefined,
        actionTaken,
        note: diagNote.trim() || undefined,
      },
    });
    setDiagnosing(false);
    setDiagNote('');
  };

  const handleToggleTag = async (tagId: string) => {
    const nextTags = goal.tagIds.includes(tagId)
      ? goal.tagIds.filter((id) => id !== tagId)
      : [...goal.tagIds, tagId];
    await onUpdateDetails(goal.id, { tagIds: nextTags });
  };

  const handleAddPlanB = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPlanB.trim();
    if (!trimmed) return;
    setNewPlanB('');
    await onUpdateDetails(goal.id, {
      ifThenPlan: [...backupPlans, trimmed].join('\n'),
    });
  };

  const handleRemovePlanB = async (idx: number) => {
    const next = backupPlans.filter((_, i) => i !== idx);
    await onUpdateDetails(goal.id, {
      ifThenPlan: next.length > 0 ? next.join('\n') : null,
    });
  };

  return (
    <div
      className="relative z-10 h-full w-full overflow-y-auto px-4 pt-20 pb-14"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 62%, transparent)',
        backdropFilter: 'blur(3px)',
      }}
    >
      <div className="mx-auto max-w-5xl space-y-4">
        {/* Workspace Header */}
        <header className="rumbo-panel space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onBack}
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition-colors"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--primary-fg)',
                }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Red global
              </button>

              <div
                className="grid h-11 w-11 shrink-0 place-items-center rounded-xl"
                style={{
                  backgroundColor: 'var(--primary-soft)',
                  color: 'var(--primary)',
                }}
              >
                <Icon className="h-5 w-5" />
              </div>

              <div>
                <h1 className="text-lg font-extrabold leading-tight">{goal.title}</h1>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <StatusBadge status={goal.status} />
                  <span
                    className="text-xs font-semibold"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {goal.kind === 'recurring'
                      ? `Se repite · ${formatCadence(goal.cadence)}`
                      : 'Meta única'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {goal.kind === 'finite' && goal.status !== 'completed' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onUpdateStatus(goal.id, 'completed')}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--status-done)',
                    color: '#1b1404',
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Marcar lograda
                </button>
              )}

              {goal.kind === 'recurring' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setDiagnosing((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-60"
                  style={{
                    backgroundColor: diagnosing
                      ? 'var(--accent)'
                      : 'var(--accent-soft)',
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
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--primary-fg)',
                  }}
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
                  style={{
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Pause className="h-3.5 w-3.5" />
                  Pausar
                </button>
              )}
            </div>
          </div>

          {diagnosing && (
            <form
              onSubmit={(e) => void handleReportStumble(e)}
              className="space-y-3 border-t pt-3"
              style={{ borderColor: 'var(--border-default)' }}
            >
              <p className="text-xs font-bold">¿Qué frenó esta meta en {period}?</p>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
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
                        backgroundColor: active
                          ? 'var(--accent-soft)'
                          : 'var(--bg-canvas)',
                        borderColor: active
                          ? 'var(--accent)'
                          : 'var(--border-default)',
                        color: active ? 'var(--accent)' : 'var(--text-primary)',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {cause === 'blocked_by_goal' && (
                  <select
                    value={blockingGoalId}
                    onChange={(e) => setBlockingGoalId(e.target.value)}
                    className="rumbo-input py-2 text-xs"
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
                    onChange={(e) =>
                      setMissingResource(e.target.value as FiniteResource)
                    }
                    className="rumbo-input py-2 text-xs"
                  >
                    <option value="time">Faltó tiempo</option>
                    <option value="energy">Faltó energía</option>
                    <option value="money">Faltó dinero</option>
                  </select>
                )}

                <input
                  type="text"
                  value={diagNote}
                  onChange={(e) => setDiagNote(e.target.value)}
                  placeholder="Nota breve (opcional)"
                  className="rumbo-input py-2 text-xs"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-60"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--accent-fg)',
                  }}
                >
                  {busy ? 'Guardando...' : 'Guardar y recalibrar'}
                </button>
              </div>
            </form>
          )}
        </header>

        {/* Global Dependencies Bar (Anti-duplication) */}
        <GlobalDependenciesBar
          goal={goal}
          goals={snapshot.goals}
          relations={snapshot.relations}
          busy={busy}
          onNavigateGoal={onNavigateGoal}
          onCreateGoal={onCreateGoal}
          onCreateRelation={onCreateRelation}
          onDeleteRelation={onDeleteRelation}
        />

        {workspaceError && (
          <div
            className="rumbo-panel px-4 py-2.5 text-xs font-bold"
            style={{
              borderColor: 'var(--status-conflict)',
              color: 'var(--status-conflict)',
            }}
          >
            {workspaceError}
          </div>
        )}

        {/* Section Tabs */}
        <nav className="hud-pill flex flex-wrap items-center gap-1 rounded-2xl p-1">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--primary)' : 'transparent',
                  color: active ? 'var(--primary-fg)' : 'var(--text-secondary)',
                }}
              >
                {tab.icon}
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Active Section */}
        {activeTab === 'plan' && (
          <WeeklyPlanSection
            goal={goal}
            period={period}
            resolvedPlan={resolvedPlan}
            resources={resources}
            showBlockCheckboxes={showBlockCheckboxes}
            busy={busy}
            onChangePeriod={setPeriod}
            onSavePlan={handleSavePlan}
            onUpdatePeriodPlan={handleUpdatePeriodPlan}
            onToggleBlock={handleToggleBlock}
            onOpenResourcesForBlock={() => setActiveTab('resources')}
          />
        )}

        {activeTab === 'resources' && (
          <ResourcesSection
            blocks={resolvedPlan?.blocks ?? []}
            resources={resources}
            busy={busy}
            onAddResource={handleAddResource}
            onUploadImage={handleUploadImage}
            onUpdateResource={handleUpdateResource}
            onRemoveResource={handleRemoveResource}
          />
        )}

        {activeTab === 'milestones' && (
          <div className="rumbo-panel space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold">Hitos / Pasos</h2>
              <span className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                {doneMilestones}/{goal.subGoals.length}
              </span>
            </div>

            {goal.subGoals.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Agrega pasos concretos para avanzar esta meta. Si un paso tiene impacto en otras metas, conéctalo arriba en la Red Global.
              </p>
            ) : (
              <div className="space-y-2">
                {goal.subGoals.map((sub) => (
                  <div
                    key={sub.id}
                    className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--border-default)',
                    }}
                  >
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onToggleSubGoal(goal.id, sub.id)}
                      className="flex flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className="grid h-4 w-4 shrink-0 place-items-center rounded border-2"
                        style={{
                          backgroundColor: sub.done
                            ? 'var(--primary)'
                            : 'transparent',
                          borderColor: sub.done
                            ? 'var(--primary)'
                            : 'var(--border-strong)',
                          color: 'var(--primary-fg)',
                        }}
                      >
                        {sub.done && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className={sub.done ? 'line-through opacity-60' : 'font-bold'}>
                        {sub.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onRemoveSubGoal(goal.id, sub.id)}
                      aria-label={`Eliminar ${sub.title}`}
                      className="rounded-lg p-1 opacity-70 hover:opacity-100"
                      style={{ color: 'var(--status-conflict)' }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = newMilestoneTitle.trim();
                if (!trimmed || busy) return;
                setNewMilestoneTitle('');
                void onAddSubGoal(goal.id, trimmed);
              }}
              className="flex items-center gap-2 pt-1"
            >
              <input
                type="text"
                value={newMilestoneTitle}
                onChange={(e) => setNewMilestoneTitle(e.target.value)}
                placeholder="Nuevo paso o hito (ej. Correr 5K, Comprar zapatillas)..."
                className="rumbo-input flex-1 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={busy || !newMilestoneTitle.trim()}
                className="inline-flex items-center gap-1 rounded-xl px-4 py-2 text-xs font-extrabold disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--primary-fg)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Agregar
              </button>
            </form>
          </div>
        )}

        {activeTab === 'context' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rumbo-panel space-y-3 p-4">
              {snapshot.tags.length > 0 && (
                <div className="space-y-1.5">
                  <span
                    className="block text-xs font-extrabold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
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
                          className="rounded-full border px-3 py-1 text-xs font-bold transition-colors"
                          style={{
                            backgroundColor: active
                              ? `${tag.color}22`
                              : 'var(--bg-canvas)',
                            borderColor: active
                              ? tag.color
                              : 'var(--border-default)',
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

              <div className="space-y-1">
                <label
                  htmlFor="ws-why"
                  className="block text-xs font-bold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  ¿Para qué te importa?
                </label>
                <textarea
                  id="ws-why"
                  rows={3}
                  value={whyDraft}
                  onChange={(e) => setWhyDraft(e.target.value)}
                  onBlur={() => {
                    const trimmed = whyDraft.trim();
                    if (trimmed !== (goal.commitmentWhy ?? '')) {
                      void onUpdateDetails(goal.id, {
                        commitmentWhy: trimmed || null,
                      });
                    }
                  }}
                  placeholder="Ej. Tener más energía y cuidar la salud a largo plazo"
                  className="rumbo-input w-full resize-none py-2 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="ws-notes"
                  className="block text-xs font-bold"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Notas generales (opcional)
                </label>
                <textarea
                  id="ws-notes"
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  onBlur={() => {
                    const trimmed = notesDraft.trim();
                    if (trimmed !== (goal.clarity ?? '')) {
                      void onUpdateDetails(goal.id, {
                        clarity: trimmed || null,
                      });
                    }
                  }}
                  placeholder="Criterios o recordatorios generales de esta meta"
                  className="rumbo-input w-full resize-none py-2 text-xs"
                />
              </div>
            </div>

            <div className="rumbo-panel space-y-3 p-4">
              <div className="space-y-2">
                <span
                  className="block text-xs font-extrabold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Planes B si se complica ({backupPlans.length})
                </span>
                {backupPlans.length > 0 && (
                  <div className="space-y-1.5">
                    {backupPlans.map((planText, idx) => (
                      <div
                        key={`${idx}-${planText}`}
                        className="flex items-start justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-default)',
                        }}
                      >
                        <span className="flex-1 leading-snug">{planText}</span>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleRemovePlanB(idx)}
                          aria-label="Eliminar plan B"
                          className="rounded p-0.5 opacity-60 hover:opacity-100"
                          style={{ color: 'var(--status-conflict)' }}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={(e) => void handleAddPlanB(e)} className="flex gap-2">
                  <input
                    type="text"
                    value={newPlanB}
                    onChange={(e) => setNewPlanB(e.target.value)}
                    placeholder="Ej. Preparar comida rápida de 15 min..."
                    className="rumbo-input flex-1 py-2 text-xs"
                  />
                  <button
                    type="submit"
                    disabled={busy || !newPlanB.trim()}
                    className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-bold disabled:opacity-50"
                    style={{
                      backgroundColor: 'var(--primary)',
                      color: 'var(--primary-fg)',
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </form>
              </div>

              {goalCycles.length > 0 && (
                <div
                  className="space-y-1.5 border-t pt-3"
                  style={{ borderColor: 'var(--border-default)' }}
                >
                  <span
                    className="block text-xs font-extrabold uppercase tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Historial reciente de ciclos
                  </span>
                  {goalCycles.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between rounded-xl border px-3 py-1.5 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-default)',
                      }}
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
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
