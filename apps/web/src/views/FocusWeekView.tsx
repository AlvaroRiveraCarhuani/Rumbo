import { AlertTriangle, CheckCircle2, Flame, PauseCircle, Sparkles } from 'lucide-react';
import type { CycleLog, Goal, GoalStatus } from '@rumbo/core';
import type { SnapshotResponse } from '../api/rumbo-client';
import { formatResource, SignalBadge, StatusBadge } from '../components/GoalBadges';
import { getCurrentWeekPeriod } from '../hooks/use-rumbo-data';

interface FocusWeekViewProps {
  readonly snapshot: SnapshotResponse;
  readonly cycles: readonly CycleLog[];
  readonly busy: boolean;
  readonly onUpdateStatus: (goalId: string, status: GoalStatus) => Promise<unknown>;
  readonly onQuickCompleteCycle: (goal: Goal) => Promise<unknown>;
  readonly onOpenDiagnosis: (goalId: string) => void;
  readonly onOpenCreate: () => void;
  readonly onSeedStarter: () => Promise<unknown>;
}

export function FocusWeekView({
  snapshot,
  cycles,
  busy,
  onUpdateStatus,
  onQuickCompleteCycle,
  onOpenDiagnosis,
  onOpenCreate,
  onSeedStarter,
}: FocusWeekViewProps) {
  const goalById = new Map(snapshot.goals.map((g) => [g.id, g]));
  const currentPeriod = getCurrentWeekPeriod();

  const inheritedRiskItems = snapshot.focusGoals
    .map((goal) => {
      const signals = snapshot.derivedSignals[goal.id];
      const sources = (signals?.inheritedRiskFrom ?? [])
        .map((id) => goalById.get(id)?.title)
        .filter((t): t is string => Boolean(t));
      return { goal, sources };
    })
    .filter((entry) => entry.sources.length > 0);

  const nonFocusGoals = snapshot.goals.filter(
    (g) => g.status !== 'active' && g.status !== 'at_risk',
  );

  if (snapshot.goals.length === 0) {
    return (
      <section className="rumbo-hero p-8 text-center">
        <div
          className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl"
          style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
        >
          <Sparkles className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-extrabold">Tu mapa de metas empieza aquí</h1>
        <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: 'var(--text-secondary)' }}>
          Crea tu primera meta en menos de 30 segundos o carga una red de ejemplo para explorar
          riesgo heredado, sinergias y el mapa Tech Tree.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={onOpenCreate}
            className="rounded-xl px-5 py-2.5 text-sm font-bold transition-transform hover:-translate-y-0.5"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            Crear primera meta
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void onSeedStarter()}
            className="rounded-xl border px-5 py-2.5 text-sm font-bold transition-colors disabled:opacity-60"
            style={{
              backgroundColor: 'var(--accent-soft)',
              borderColor: 'var(--accent)',
              color: 'var(--accent)',
            }}
          >
            {busy ? 'Cargando ejemplo...' : 'Cargar red de ejemplo'}
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Hero Summary */}
      <section className="rumbo-hero p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--primary)' }}>
              Período actual · {currentPeriod}
            </p>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">Tu brújula de esta semana</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              Solo ves metas activas o en riesgo. Lo bloqueado o pausado queda fuera del ruido diario.
            </p>
          </div>
          <div className="flex gap-3">
            <div
              className="rounded-2xl border px-4 py-2.5"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
            >
              <div className="text-xl font-extrabold" style={{ color: 'var(--primary)' }}>
                {snapshot.focusGoals.length}
              </div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                En foco
              </div>
            </div>
            <div
              className="rounded-2xl border px-4 py-2.5"
              style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
            >
              <div className="text-xl font-extrabold" style={{ color: 'var(--accent)' }}>
                {inheritedRiskItems.length}
              </div>
              <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Riesgos heredados
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Inherited Risk Alert Banner */}
      {inheritedRiskItems.length > 0 && (
        <section
          className="rounded-2xl border-l-4 p-4"
          style={{
            backgroundColor: 'var(--status-risk-bg)',
            borderLeftColor: 'var(--status-risk)',
          }}
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--status-risk)' }} />
            <div className="space-y-1 text-sm">
              <p className="font-bold" style={{ color: 'var(--status-risk)' }}>
                Cimientos en riesgo detectados automáticamente
              </p>
              {inheritedRiskItems.map(({ goal, sources }) => (
                <p key={goal.id} style={{ color: 'var(--text-primary)' }}>
                  <strong>{goal.title}</strong> depende de <em>{sources.join(', ')}</em>. Su estado
                  propio no fue alterado, pero conviene revisar la base.
                </p>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Focus Goals List */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Metas activas ({snapshot.focusGoals.length})</h2>
          <button
            type="button"
            onClick={onOpenCreate}
            className="text-xs font-bold underline-offset-4 hover:underline"
            style={{ color: 'var(--primary)' }}
          >
            + Nueva meta
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {snapshot.focusGoals.map((goal) => {
            const signals = snapshot.derivedSignals[goal.id];
            const goalCycles = cycles.filter((c) => c.goalId === goal.id);
            const latestCycle = goalCycles[goalCycles.length - 1];

            return (
              <article key={goal.id} className="rumbo-card flex flex-col justify-between gap-4 p-5">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold leading-snug">{goal.title}</h3>
                      <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        {goal.kind === 'recurring'
                          ? `Recurrente · ${goal.cadence === 'weekly' ? 'Semanal' : 'Mensual'}${
                              goal.targetCount ? ` (${goal.targetCount}x)` : ''
                            }`
                          : 'Meta finita'}
                      </p>
                    </div>
                    <StatusBadge status={goal.status} />
                  </div>

                  {goal.clarity && (
                    <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                      {goal.clarity}
                    </p>
                  )}

                  {goal.ifThenPlan && (
                    <p
                      className="rounded-xl px-3 py-2 text-xs"
                      style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-primary)' }}
                    >
                      <strong>Plan Si-Entonces:</strong> {goal.ifThenPlan}
                    </p>
                  )}

                  {/* Derived Signals */}
                  <div className="flex flex-wrap gap-1.5">
                    {(signals?.inheritedRiskFrom.length ?? 0) > 0 && (
                      <SignalBadge tone="risk">
                        Cimiento en riesgo ({signals?.inheritedRiskFrom.length})
                      </SignalBadge>
                    )}
                    {signals?.activeConflicts.map((conflict) => (
                      <SignalBadge key={`${conflict.otherGoalId}-${conflict.sharedResource}`} tone="conflict">
                        <Flame className="h-3 w-3" />
                        Compite ({formatResource(conflict.sharedResource)}) con{' '}
                        {goalById.get(conflict.otherGoalId)?.title ?? 'otra meta'}
                      </SignalBadge>
                    ))}
                    {(signals?.supports.length ?? 0) > 0 && (
                      <SignalBadge tone="accent">
                        Impulsa {signals?.supports.length} meta(s)
                      </SignalBadge>
                    )}
                  </div>

                  {latestCycle && (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Último registro ({latestCycle.period}):{' '}
                      <strong>
                        {latestCycle.outcome === 'completed'
                          ? 'Cumplido'
                          : latestCycle.outcome === 'partial'
                            ? 'Parcial'
                            : 'No cumplido'}
                      </strong>
                    </p>
                  )}
                </div>

                {/* Quick Actions */}
                <div className="flex flex-wrap items-center gap-2 border-t pt-3" style={{ borderColor: 'var(--border-default)' }}>
                  {goal.kind === 'recurring' ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onQuickCompleteCycle(goal)}
                        className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors disabled:opacity-60"
                        style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Cumplido
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onOpenDiagnosis(goal.id)}
                        className="rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors"
                        style={{
                          backgroundColor: 'var(--accent-soft)',
                          borderColor: 'var(--accent)',
                          color: 'var(--accent)',
                        }}
                      >
                        Registrar / Diagnosticar
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onUpdateStatus(goal.id, 'completed')}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-60"
                      style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Marcar completada
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onUpdateStatus(goal.id, 'paused')}
                    className="ml-auto inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
                    style={{
                      borderColor: 'var(--border-default)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    Pausar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Non-focus goals summary (collapsed visually) */}
      {nonFocusGoals.length > 0 && (
        <section className="rumbo-card p-5">
          <h2 className="text-sm font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
            Fuera del foco diario ({nonFocusGoals.length})
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {nonFocusGoals.map((goal) => (
              <div
                key={goal.id}
                className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
                style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
              >
                <span className="font-semibold">{goal.title}</span>
                <StatusBadge status={goal.status} />
                {goal.status !== 'completed' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onUpdateStatus(goal.id, 'active')}
                    className="font-bold underline-offset-2 hover:underline"
                    style={{ color: 'var(--primary)' }}
                  >
                    Reactivar
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
