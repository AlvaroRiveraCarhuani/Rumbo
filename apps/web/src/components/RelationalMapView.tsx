import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Flame,
  GitBranchPlus,
  Plus,
  Sparkles,
} from 'lucide-react';
import type { Goal, Relation } from '@rumbo/core';
import type { SnapshotResponse } from '../api/rumbo-client';
import { getGoalModuleDescriptor, resolveGoalModuleId } from '../modules/registry';
import type { ThemePack } from '../themes/types';
import { formatCadence, formatResource, SignalBadge, StatusBadge } from './GoalBadges';

export type MapRelationFilter = 'all' | 'requires' | 'competes_with' | 'supports';

interface RelationalMapViewProps {
  readonly snapshot: SnapshotResponse;
  readonly pack: ThemePack;
  readonly filter: MapRelationFilter;
  readonly onOpenWorkspace: (goalId: string) => void;
  readonly onSelectGoal: (goalId: string) => void;
  readonly onCreateGoal: (prerequisiteGoalId?: string) => void;
}

interface GoalRelationsSummary {
  readonly requiresIn: readonly Goal[];
  readonly unlocksOut: readonly Goal[];
  readonly supportsIn: readonly Goal[];
  readonly supportsOut: readonly Goal[];
  readonly competesWith: readonly {
    readonly goal: Goal;
    readonly relation: Extract<Relation, { kind: 'competes_with' }>;
  }[];
}

export function RelationalMapView({
  snapshot,
  pack,
  filter,
  onOpenWorkspace,
  onSelectGoal,
  onCreateGoal,
}: RelationalMapViewProps) {
  const goalById = useMemo(
    () => new Map(snapshot.goals.map((g) => [g.id, g])),
    [snapshot.goals],
  );

  const relationsByGoal = useMemo(() => {
    const map = new Map<string, GoalRelationsSummary>();
    for (const g of snapshot.goals) {
      map.set(g.id, {
        requiresIn: [],
        unlocksOut: [],
        supportsIn: [],
        supportsOut: [],
        competesWith: [],
      });
    }

    for (const rel of snapshot.relations) {
      const from = goalById.get(rel.fromId);
      const to = goalById.get(rel.toId);
      if (!from || !to) continue;

      const fromEntry = map.get(from.id)!;
      const toEntry = map.get(to.id)!;

      if (rel.kind === 'requires') {
        map.set(from.id, { ...fromEntry, unlocksOut: [...fromEntry.unlocksOut, to] });
        map.set(to.id, { ...toEntry, requiresIn: [...toEntry.requiresIn, from] });
      } else if (rel.kind === 'supports') {
        map.set(from.id, { ...fromEntry, supportsOut: [...fromEntry.supportsOut, to] });
        map.set(to.id, { ...toEntry, supportsIn: [...toEntry.supportsIn, from] });
      } else {
        map.set(from.id, {
          ...fromEntry,
          competesWith: [...fromEntry.competesWith, { goal: to, relation: rel }],
        });
        map.set(to.id, {
          ...toEntry,
          competesWith: [...toEntry.competesWith, { goal: from, relation: rel }],
        });
      }
    }

    return map;
  }, [snapshot.goals, snapshot.relations, goalById]);

  const filteredGoals = useMemo(() => {
    if (filter === 'all') return snapshot.goals;
    return snapshot.goals.filter((g) => {
      const rels = relationsByGoal.get(g.id);
      if (!rels) return false;
      if (filter === 'requires') {
        return rels.requiresIn.length > 0 || rels.unlocksOut.length > 0;
      }
      if (filter === 'competes_with') {
        return rels.competesWith.length > 0;
      }
      return rels.supportsIn.length > 0 || rels.supportsOut.length > 0;
    });
  }, [snapshot.goals, filter, relationsByGoal]);

  return (
    <div
      className="relative z-10 h-full w-full overflow-y-auto px-4 pt-20 pb-24"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 76%, transparent)',
        backdropFilter: 'blur(3px)',
      }}
    >
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div>
            <h1
              className="text-lg font-bold tracking-tight"
              style={{ color: 'var(--text-primary)' }}
            >
              Cadenas y relaciones
            </h1>
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Vista estructurada de qué sostiene a qué, sinergias y conflictos por recursos finitos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onCreateGoal()}
            className="ui-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva meta
          </button>
        </div>

        {filteredGoals.length === 0 ? (
          <div className="rumbo-panel p-8 text-center">
            <p className="text-sm font-semibold">
              {snapshot.goals.length === 0
                ? 'Todavía no hay metas en tu red.'
                : 'No hay metas con este tipo de conexión todavía.'}
            </p>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
              {snapshot.goals.length === 0
                ? 'Crea tu primera meta y conecta dependencias a medida que aparezcan.'
                : 'Cambia el filtro a "Todo" o registra un bloqueo/conflicto desde Inicio.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filteredGoals.map((goal) => {
              const Icon = pack.icons.resolveGoalIcon(goal);
              const moduleMeta = getGoalModuleDescriptor(resolveGoalModuleId(goal));
              const rels = relationsByGoal.get(goal.id)!;
              const signals = snapshot.derivedSignals[goal.id];
              const hasAnyRel =
                rels.requiresIn.length > 0 ||
                rels.unlocksOut.length > 0 ||
                rels.supportsIn.length > 0 ||
                rels.supportsOut.length > 0 ||
                rels.competesWith.length > 0;

              return (
                <div key={goal.id} className="rumbo-panel space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <div
                        className="grid h-9 w-9 shrink-0 place-items-center rounded-[6px]"
                        style={{
                          backgroundColor: 'var(--primary-soft)',
                          color: 'var(--primary)',
                        }}
                      >
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold">{goal.title}</span>
                          <StatusBadge status={goal.status} />
                        </div>
                        <div
                          className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span>{moduleMeta.shortLabel}</span>
                          <span>·</span>
                          <span>
                            {goal.kind === 'recurring'
                              ? formatCadence(goal.cadence)
                              : 'Meta única'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenWorkspace(goal.id)}
                        className="ui-btn-secondary inline-flex items-center gap-1 px-2.5 py-1.5 text-xs"
                      >
                        Entrar
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectGoal(goal.id)}
                        className="ui-btn-ghost px-2.5 py-1.5 text-xs"
                      >
                        Detalle
                      </button>
                      <button
                        type="button"
                        onClick={() => onCreateGoal(goal.id)}
                        title="Crear meta que depende de esta"
                        className="ui-btn-ghost inline-flex items-center gap-1 px-2 py-1.5 text-xs"
                      >
                        <GitBranchPlus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Derived risk / conflict alerts */}
                  {((signals?.inheritedRiskFrom.length ?? 0) > 0 ||
                    (signals?.activeConflicts.length ?? 0) > 0) && (
                    <div className="flex flex-wrap gap-1.5">
                      {signals?.inheritedRiskFrom.map((srcId) => (
                        <SignalBadge key={srcId} tone="risk">
                          <AlertTriangle className="h-3 w-3" />
                          Cimiento en riesgo: {goalById.get(srcId)?.title ?? srcId}
                        </SignalBadge>
                      ))}
                      {signals?.activeConflicts.map((c) => (
                        <SignalBadge
                          key={`${c.otherGoalId}-${c.sharedResource}`}
                          tone="conflict"
                        >
                          <Flame className="h-3 w-3" />
                          Choque activo ({formatResource(c.sharedResource)}) con{' '}
                          {goalById.get(c.otherGoalId)?.title ?? 'meta'}
                        </SignalBadge>
                      ))}
                    </div>
                  )}

                  {/* Structured relation strips */}
                  {hasAnyRel ? (
                    <div
                      className="grid gap-2 border-t pt-2.5 text-xs sm:grid-cols-2"
                      style={{ borderColor: 'var(--ui-divider)' }}
                    >
                      {(filter === 'all' || filter === 'requires') &&
                        rels.requiresIn.length > 0 && (
                          <div className="space-y-1">
                            <span className="ui-overline block">Sostenida por</span>
                            <div className="flex flex-wrap gap-1.5">
                              {rels.requiresIn.map((parent) => (
                                <button
                                  key={parent.id}
                                  type="button"
                                  onClick={() => onSelectGoal(parent.id)}
                                  className="ui-row ui-row-interactive inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium"
                                >
                                  {parent.title}
                                  <ArrowRight className="h-3 w-3 opacity-60" />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      {(filter === 'all' || filter === 'requires') &&
                        rels.unlocksOut.length > 0 && (
                          <div className="space-y-1">
                            <span className="ui-overline block">Desbloquea / sostiene</span>
                            <div className="flex flex-wrap gap-1.5">
                              {rels.unlocksOut.map((child) => (
                                <button
                                  key={child.id}
                                  type="button"
                                  onClick={() => onSelectGoal(child.id)}
                                  className="ui-row ui-row-interactive inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium"
                                >
                                  <ArrowRight className="h-3 w-3 opacity-60" />
                                  {child.title}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      {(filter === 'all' || filter === 'supports') &&
                        (rels.supportsIn.length > 0 || rels.supportsOut.length > 0) && (
                          <div className="space-y-1">
                            <span className="ui-overline block">Sinergias</span>
                            <div className="flex flex-wrap gap-1.5">
                              {rels.supportsIn.map((g) => (
                                <button
                                  key={`in-${g.id}`}
                                  type="button"
                                  onClick={() => onSelectGoal(g.id)}
                                  className="ui-row ui-row-interactive inline-flex items-center gap-1 px-2 py-1 text-[11px]"
                                >
                                  <Sparkles
                                    className="h-3 w-3"
                                    style={{ color: 'var(--edge-supports)' }}
                                  />
                                  {g.title} aporta
                                </button>
                              ))}
                              {rels.supportsOut.map((g) => (
                                <button
                                  key={`out-${g.id}`}
                                  type="button"
                                  onClick={() => onSelectGoal(g.id)}
                                  className="ui-row ui-row-interactive inline-flex items-center gap-1 px-2 py-1 text-[11px]"
                                >
                                  <Sparkles
                                    className="h-3 w-3"
                                    style={{ color: 'var(--edge-supports)' }}
                                  />
                                  Aporta a {g.title}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                      {(filter === 'all' || filter === 'competes_with') &&
                        rels.competesWith.length > 0 && (
                          <div className="space-y-1">
                            <span className="ui-overline block">Compite por recursos</span>
                            <div className="flex flex-wrap gap-1.5">
                              {rels.competesWith.map(({ goal: peer, relation }) => (
                                <button
                                  key={relation.id}
                                  type="button"
                                  onClick={() => onSelectGoal(peer.id)}
                                  className="inline-flex items-center gap-1 rounded-[5px] px-2 py-1 text-[11px] font-medium"
                                  style={{
                                    backgroundColor: 'var(--status-conflict-bg)',
                                    color: 'var(--status-conflict)',
                                  }}
                                >
                                  <Flame className="h-3 w-3" />
                                  {peer.title} ({formatResource(relation.sharedResource)})
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                    </div>
                  ) : (
                    <p
                      className="border-t pt-2 text-[11px]"
                      style={{
                        borderColor: 'var(--ui-divider)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      Sin conexiones todavía. Conéctala solo cuando detectes una dependencia, sinergia o choque real.
                    </p>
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
