import { useMemo, useState } from 'react';
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import { Trash2 } from 'lucide-react';
import type { DerivedGoalSignals, FiniteResource, Goal, Relation, RelationKind } from '@rumbo/core';
import type { CreateRelationPayload, SnapshotResponse } from '../api/rumbo-client';
import { formatResource, SignalBadge, StatusBadge } from '../components/GoalBadges';

interface TechTreeViewProps {
  readonly snapshot: SnapshotResponse;
  readonly busy: boolean;
  readonly onCreateRelation: (payload: CreateRelationPayload) => Promise<unknown>;
  readonly onDeleteRelation: (relationId: string) => Promise<unknown>;
}

interface GoalNodeData extends Record<string, unknown> {
  readonly goal: Goal;
  readonly signals?: DerivedGoalSignals;
}

function GoalNode({ data }: NodeProps<Node<GoalNodeData>>) {
  const { goal, signals } = data;
  const hasInheritedRisk = (signals?.inheritedRiskFrom.length ?? 0) > 0;
  const hasConflict = (signals?.activeConflicts.length ?? 0) > 0;

  const borderColor =
    goal.status === 'at_risk' || hasInheritedRisk
      ? 'var(--status-risk)'
      : hasConflict
        ? 'var(--status-conflict)'
        : goal.status === 'active'
          ? 'var(--primary)'
          : 'var(--border-strong)';

  return (
    <div
      className="min-w-52 max-w-60 rounded-2xl border-2 px-3.5 py-3 shadow-sm"
      style={{
        backgroundColor: 'var(--bg-surface)',
        borderColor,
        borderStyle: hasInheritedRisk && goal.status !== 'at_risk' ? 'dashed' : 'solid',
        color: 'var(--text-primary)',
      }}
    >
      <Handle type="target" position={Position.Left} style={{ background: 'var(--primary)' }} />
      <div className="flex items-start justify-between gap-2">
        <span className="text-sm font-bold leading-snug">{goal.title}</span>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <StatusBadge status={goal.status} />
        {hasInheritedRisk && <SignalBadge tone="risk">Riesgo heredado</SignalBadge>}
        {hasConflict && <SignalBadge tone="conflict">Conflicto</SignalBadge>}
      </div>
      <Handle type="source" position={Position.Right} style={{ background: 'var(--accent)' }} />
    </div>
  );
}

const NODE_TYPES = { goalNode: GoalNode };

function computeLayeredPositions(
  goals: readonly Goal[],
  relations: readonly Relation[],
): Map<string, { x: number; y: number }> {
  const depth = new Map<string, number>();
  for (const goal of goals) {
    depth.set(goal.id, 0);
  }

  const requiresEdges = relations.filter((r) => r.kind === 'requires');
  for (let pass = 0; pass < goals.length; pass += 1) {
    let changed = false;
    for (const rel of requiresEdges) {
      const fromDepth = depth.get(rel.fromId) ?? 0;
      const toDepth = depth.get(rel.toId) ?? 0;
      if (toDepth < fromDepth + 1) {
        depth.set(rel.toId, fromDepth + 1);
        changed = true;
      }
    }
    if (!changed) break;
  }

  const columns = new Map<number, Goal[]>();
  for (const goal of goals) {
    const col = depth.get(goal.id) ?? 0;
    const list = columns.get(col) ?? [];
    list.push(goal);
    columns.set(col, list);
  }

  const positions = new Map<string, { x: number; y: number }>();
  for (const [col, colGoals] of columns.entries()) {
    colGoals.forEach((goal, rowIndex) => {
      positions.set(goal.id, {
        x: col * 300 + 24,
        y: rowIndex * 145 + 24,
      });
    });
  }
  return positions;
}

export function TechTreeView({
  snapshot,
  busy,
  onCreateRelation,
  onDeleteRelation,
}: TechTreeViewProps) {
  const [fromId, setFromId] = useState(snapshot.goals[0]?.id ?? '');
  const [toId, setToId] = useState(snapshot.goals[1]?.id ?? '');
  const [kind, setKind] = useState<RelationKind>('requires');
  const [sharedResource, setSharedResource] = useState<FiniteResource>('time');
  const [note, setNote] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const goalById = useMemo(
    () => new Map(snapshot.goals.map((g) => [g.id, g])),
    [snapshot.goals],
  );

  const { nodes, edges } = useMemo(() => {
    const positions = computeLayeredPositions(snapshot.goals, snapshot.relations);

    const flowNodes: Node<GoalNodeData>[] = snapshot.goals.map((goal) => ({
      id: goal.id,
      type: 'goalNode',
      position: positions.get(goal.id) ?? { x: 0, y: 0 },
      data: {
        goal,
        signals: snapshot.derivedSignals[goal.id],
      },
    }));

    const flowEdges: Edge[] = snapshot.relations.map((rel) => {
      if (rel.kind === 'requires') {
        return {
          id: rel.id,
          source: rel.fromId,
          target: rel.toId,
          label: 'requiere',
          style: { stroke: 'var(--edge-requires)', strokeWidth: 2.2 },
          markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--edge-requires)' },
        };
      }
      if (rel.kind === 'supports') {
        return {
          id: rel.id,
          source: rel.fromId,
          target: rel.toId,
          label: 'aporta a',
          animated: true,
          style: { stroke: 'var(--edge-supports)', strokeWidth: 2, strokeDasharray: '6 4' },
          markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--edge-supports)' },
        };
      }
      return {
        id: rel.id,
        source: rel.fromId,
        target: rel.toId,
        label: `compite (${formatResource(rel.sharedResource)})`,
        style: { stroke: 'var(--edge-competes)', strokeWidth: 2.4, strokeDasharray: '3 4' },
      };
    });

    return { nodes: flowNodes, edges: flowEdges };
  }, [snapshot]);

  const handleCreateRelation = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!fromId || !toId) {
      setLocalError('Selecciona ambas metas para crear la conexión.');
      return;
    }
    if (fromId === toId) {
      setLocalError('Una meta no puede conectarse consigo misma.');
      return;
    }
    setLocalError(null);
    try {
      await onCreateRelation({
        fromId,
        toId,
        kind,
        sharedResource: kind === 'competes_with' ? sharedResource : undefined,
        note: note.trim() || undefined,
      });
      setNote('');
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'No se pudo crear la conexión.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">Mapa Tech Tree</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
            Visualiza prerrequisitos (DAG), sinergias y conflictos por recursos finitos.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5" style={{ backgroundColor: 'var(--edge-requires)' }} />
            requiere
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 border-t-2 border-dashed" style={{ borderColor: 'var(--edge-supports)' }} />
            aporta_a
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-0.5 w-5 border-t-2 border-dotted" style={{ borderColor: 'var(--edge-competes)' }} />
            compite_con
          </span>
        </div>
      </div>

      {/* Interactive React Flow Canvas */}
      <section
        className="rumbo-card overflow-hidden"
        style={{ height: '460px', backgroundColor: 'var(--bg-canvas)' }}
      >
        {snapshot.goals.length === 0 ? (
          <div className="grid h-full place-items-center p-6 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
            Crea al menos dos metas para visualizar tu árbol tecnológico.
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            fitView
            fitViewOptions={{ padding: 0.2 }}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={20} size={1} color="var(--border-default)" />
            <Controls />
          </ReactFlow>
        )}
      </section>

      {/* Relation Management */}
      {snapshot.goals.length >= 2 && (
        <div className="grid gap-5 lg:grid-cols-2">
          <form onSubmit={(e) => void handleCreateRelation(e)} className="rumbo-card space-y-4 p-5">
            <h2 className="text-base font-bold">Conectar metas</h2>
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
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                  Meta origen (base)
                </label>
                <select value={fromId} onChange={(e) => setFromId(e.target.value)} className="rumbo-input">
                  {snapshot.goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                  Meta destino
                </label>
                <select value={toId} onChange={(e) => setToId(e.target.value)} className="rumbo-input">
                  {snapshot.goals.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                  Tipo de relación
                </label>
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as RelationKind)}
                  className="rumbo-input"
                >
                  <option value="requires">requiere (prerrequisito DAG)</option>
                  <option value="supports">aporta_a (sinergia)</option>
                  <option value="competes_with">compite_con (recurso finito)</option>
                </select>
              </div>
              {kind === 'competes_with' && (
                <div>
                  <label className="mb-1 block text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
                    Recurso compartido
                  </label>
                  <select
                    value={sharedResource}
                    onChange={(e) => setSharedResource(e.target.value as FiniteResource)}
                    className="rumbo-input"
                  >
                    <option value="time">Tiempo</option>
                    <option value="energy">Energía</option>
                    <option value="money">Dinero</option>
                  </select>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl px-4 py-2.5 text-sm font-bold disabled:opacity-60"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
            >
              {busy ? 'Conectando...' : 'Crear conexión'}
            </button>
          </form>

          <section className="rumbo-card space-y-3 p-5">
            <h2 className="text-base font-bold">Conexiones activas ({snapshot.relations.length})</h2>
            {snapshot.relations.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Todavía no hay conexiones entre metas.
              </p>
            ) : (
              <div className="space-y-2">
                {snapshot.relations.map((rel) => (
                  <div
                    key={rel.id}
                    className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
                  >
                    <div>
                      <strong>{goalById.get(rel.fromId)?.title ?? rel.fromId}</strong>{' '}
                      <span style={{ color: 'var(--text-muted)' }}>
                        {rel.kind === 'requires'
                          ? '→ requiere →'
                          : rel.kind === 'supports'
                            ? '→ aporta a →'
                            : `↔ compite (${formatResource(rel.sharedResource)}) ↔`}
                      </span>{' '}
                      <strong>{goalById.get(rel.toId)?.title ?? rel.toId}</strong>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void onDeleteRelation(rel.id)}
                      aria-label="Eliminar conexión"
                      className="rounded-lg p-1.5 transition-colors hover:opacity-80"
                      style={{ color: 'var(--status-conflict)' }}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
