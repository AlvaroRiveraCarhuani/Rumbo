import { AlertTriangle, Check, CheckCircle2, ChevronRight, Flame, ListChecks, Plus } from 'lucide-react';
import type { Goal, GoalStatus } from '@rumbo/core';
import type { SnapshotResponse } from '../api/rumbo-client';
import type { ThemePack } from '../themes/types';
import { formatCadence, formatResource, SignalBadge, StatusBadge } from './GoalBadges';

interface CycleFocusViewProps {
  readonly snapshot: SnapshotResponse;
  readonly pack: ThemePack;
  readonly busy: boolean;
  readonly onSelectGoal: (goalId: string) => void;
  readonly onUpdateStatus: (goalId: string, status: GoalStatus) => Promise<unknown>;
  readonly onToggleSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onCreateGoal: () => void;
}

export function CycleFocusView({
  snapshot,
  pack,
  busy,
  onSelectGoal,
  onUpdateStatus,
  onToggleSubGoal,
  onCreateGoal,
}: CycleFocusViewProps) {
  const goalById = new Map(snapshot.goals.map((g) => [g.id, g]));
  const focusGoals: readonly Goal[] = snapshot.focusGoals;

  return (
    <div className="relative z-10 h-full w-full overflow-y-auto px-4 pt-24 pb-24">
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1
              className="text-xl font-extrabold tracking-tight"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
            >
              Foco del ciclo
            </h1>
            <p className="mt-0.5 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Solo metas activas o en riesgo. Sin bloqueadas, pausadas ni ruido del mapa global.
            </p>
          </div>
          <button
            type="button"
            onClick={onCreateGoal}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva meta
          </button>
        </div>

        {focusGoals.length === 0 ? (
          <div className="rumbo-panel p-8 text-center">
            <p className="text-sm font-bold">No hay metas activas en este ciclo</p>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              Crea una meta nueva o reactiva alguna desde la Red Global.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {focusGoals.map((goal) => {
              const Icon = pack.icons.resolveGoalIcon(goal);
              const signals = snapshot.derivedSignals[goal.id];
              const doneSubGoals = goal.subGoals.filter((s) => s.done).length;
              const nextSubGoal = goal.subGoals.find((s) => !s.done);

              return (
                <div
                  key={goal.id}
                  className="rumbo-panel flex flex-col gap-3 p-4 transition-shadow hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectGoal(goal.id)}
                      className="flex flex-1 items-start gap-3 text-left"
                    >
                      <div
                        className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                        style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-extrabold leading-tight">
                            {goal.title}
                          </span>
                          <StatusBadge status={goal.status} />
                        </div>
                        <div
                          className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span>
                            {goal.kind === 'recurring'
                              ? formatCadence(goal.cadence)
                              : 'Hito finito'}
                          </span>
                          {goal.subGoals.length > 0 && (
                            <span className="inline-flex items-center gap-1" style={{ color: 'var(--primary)' }}>
                              <ListChecks className="h-3 w-3" />
                              {doneSubGoals}/{goal.subGoals.length} pasos
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      {goal.kind === 'finite' && goal.status !== 'completed' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void onUpdateStatus(goal.id, 'completed')}
                          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold disabled:opacity-60"
                          style={{ backgroundColor: 'var(--status-done)', color: '#1b1404' }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Completar
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onSelectGoal(goal.id)}
                        className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-bold"
                        style={{
                          borderColor: 'var(--border-default)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Enfocar
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Next actionable sub-goal quick check */}
                  {nextSubGoal && (
                    <div
                      className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'var(--border-default)',
                      }}
                    >
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void onToggleSubGoal(goal.id, nextSubGoal.id)}
                        className="flex flex-1 items-center gap-2 text-left"
                      >
                        <span
                          className="grid h-4 w-4 shrink-0 place-items-center rounded border"
                          style={{ borderColor: 'var(--primary)' }}
                        >
                          <Check className="h-3 w-3 opacity-0" />
                        </span>
                        <span className="font-semibold">
                          Siguiente paso: {nextSubGoal.title}
                        </span>
                      </button>
                    </div>
                  )}

                  {/* Derived signals (inherited risk / active conflicts) */}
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
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
