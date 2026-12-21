import { useEffect, useMemo, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useNodesState,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import {
  ArrowLeft,
  Check,
  GitBranchPlus,
  LayoutGrid,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { Goal, SubGoal } from '@rumbo/core';
import { useNodePositions } from '../hooks/use-node-positions';
import type { ThemePack } from '../themes/types';
import { StatusBadge } from './GoalBadges';

const ROOT_NODE_ID = '__goal_root__';

interface GoalRootNodeData extends Record<string, unknown> {
  readonly goal: Goal;
  readonly pack: ThemePack;
  readonly doneCount: number;
  readonly totalCount: number;
}

interface SubGoalNodeData extends Record<string, unknown> {
  readonly subGoal: SubGoal;
  readonly pack: ThemePack;
  readonly busy: boolean;
  readonly selectedAsParent: boolean;
  readonly onToggle: (subGoalId: string) => void;
  readonly onPickParent: (subGoalId: string) => void;
  readonly onRemove: (subGoalId: string) => void;
}

function GoalRootNode({ data }: NodeProps<Node<GoalRootNodeData>>) {
  const { goal, pack, doneCount, totalCount } = data;
  const Icon = pack.icons.resolveGoalIcon(goal);

  return (
    <div
      className={`tech-tile ${pack.tileClassName} relative flex w-60 flex-col items-center rounded-2xl border-2 px-4 py-3.5 text-center select-none`}
      style={{
        borderColor: 'var(--primary)',
        boxShadow: '0 0 0 3px color-mix(in srgb, var(--primary) 22%, transparent), var(--shadow-hud)',
      }}
    >
      <div
        className="mb-2 grid h-11 w-11 place-items-center rounded-xl"
        style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div
        className="text-sm font-extrabold leading-tight"
        style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
      >
        {goal.title}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <StatusBadge status={goal.status} />
        <span className="text-[11px] font-bold" style={{ color: 'var(--primary)' }}>
          {doneCount}/{totalCount} pasos
        </span>
      </div>
      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        className="!h-3 !w-3 !border-2"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--primary)' }}
      />
    </div>
  );
}

function SubGoalTileNode({ data }: NodeProps<Node<SubGoalNodeData>>) {
  const { subGoal, pack, busy, selectedAsParent, onToggle, onPickParent, onRemove } = data;

  return (
    <div
      className={`tech-tile group ${pack.tileClassName} relative flex w-48 flex-col gap-2 rounded-2xl border-2 px-3.5 py-3 text-left select-none`}
      style={{
        borderColor: selectedAsParent
          ? 'var(--accent)'
          : subGoal.done
            ? 'var(--status-done)'
            : 'var(--border-strong)',
        boxShadow: selectedAsParent
          ? '0 0 0 3px color-mix(in srgb, var(--accent) 30%, transparent), var(--shadow-hud)'
          : 'var(--shadow-tile)',
      }}
    >
      <Handle
        id="top"
        type="target"
        position={Position.Top}
        className="!h-3 !w-3 !border-2 transition-transform hover:!scale-125"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--primary)' }}
      />
      <Handle
        id="bottom"
        type="source"
        position={Position.Bottom}
        className="!h-3 !w-3 !border-2 transition-transform hover:!scale-125"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--accent)' }}
      />

      <div className="flex items-start gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(subGoal.id);
          }}
          aria-label={subGoal.done ? 'Marcar pendiente' : 'Marcar completada'}
          className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition-colors"
          style={{
            backgroundColor: subGoal.done ? 'var(--status-done)' : 'transparent',
            borderColor: subGoal.done ? 'var(--status-done)' : 'var(--border-strong)',
            color: '#fffaf0',
          }}
        >
          {subGoal.done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
        </button>

        <span
          className={`flex-1 text-xs font-bold leading-snug ${subGoal.done ? 'line-through opacity-60' : ''}`}
          style={{ color: 'var(--text-primary)' }}
        >
          {subGoal.title}
        </span>
      </div>

      <div className="flex items-center justify-end gap-1 pt-0.5">
        <button
          type="button"
          disabled={busy}
          onClick={(e) => {
            e.stopPropagation();
            onPickParent(subGoal.id);
          }}
          title="Agregar paso conectado debajo de este"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[10px] font-bold"
          style={{
            backgroundColor: selectedAsParent ? 'var(--accent)' : 'var(--primary-soft)',
            color: selectedAsParent ? 'var(--accent-fg)' : 'var(--primary)',
          }}
        >
          <GitBranchPlus className="h-3 w-3" />
          Hijo
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={(e) => {
            e.stopPropagation();
            onRemove(subGoal.id);
          }}
          aria-label="Eliminar paso"
          className="rounded-lg p-1 hover:opacity-80"
          style={{ color: 'var(--status-conflict)' }}
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}

const SUB_NODE_TYPES = {
  goalRoot: GoalRootNode,
  subGoalTile: SubGoalTileNode,
};

interface SubGoalGraphViewProps {
  readonly goal: Goal;
  readonly pack: ThemePack;
  readonly busy: boolean;
  readonly onBack: () => void;
  readonly onAddSubGoal: (goalId: string, title: string, parentIds?: readonly string[]) => Promise<unknown>;
  readonly onToggleSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onRemoveSubGoal: (goalId: string, subGoalId: string) => Promise<unknown>;
  readonly onConnectSubGoals: (goalId: string, fromId: string, toId: string) => Promise<unknown>;
  readonly onDisconnectSubGoals: (goalId: string, fromId: string, toId: string) => Promise<unknown>;
}

function computeSubGoalPositions(subGoals: readonly SubGoal[]): Map<string, { x: number; y: number }> {
  const validIds = new Set(subGoals.map((s) => s.id));
  const depth = new Map<string, number>();
  for (const s of subGoals) depth.set(s.id, 1);

  for (let pass = 0; pass < subGoals.length; pass += 1) {
    let changed = false;
    for (const s of subGoals) {
      for (const pid of s.parentIds) {
        if (!validIds.has(pid)) continue;
        const pDepth = depth.get(pid) ?? 1;
        if ((depth.get(s.id) ?? 1) < pDepth + 1) {
          depth.set(s.id, pDepth + 1);
          changed = true;
        }
      }
    }
    if (!changed) break;
  }

  const rows = new Map<number, SubGoal[]>();
  for (const s of subGoals) {
    const d = depth.get(s.id) ?? 1;
    const list = rows.get(d) ?? [];
    list.push(s);
    rows.set(d, list);
  }

  const rowKeys = [...rows.keys()].sort((a, b) => a - b);
  const orderIndex = new Map<string, number>();
  const syncOrder = () => {
    for (const k of rowKeys) {
      (rows.get(k) ?? []).forEach((s, idx) => orderIndex.set(s.id, idx));
    }
  };
  syncOrder();

  // Simple top-down barycenter sort to align child sub-goals below their parents
  for (let i = 1; i < rowKeys.length; i += 1) {
    const row = rows.get(rowKeys[i]!) ?? [];
    row.sort((a, b) => {
      const avg = (ids: readonly string[]) => {
        const vals = ids.map((id) => orderIndex.get(id)).filter((v): v is number => v !== undefined);
        return vals.length > 0 ? vals.reduce((acc, v) => acc + v, 0) / vals.length : Number.MAX_SAFE_INTEGER;
      };
      return avg(a.parentIds) - avg(b.parentIds);
    });
    syncOrder();
  }

  const TILE_W = 192;
  const GAP_X = 56;
  const ROW_Y = 175;
  const positions = new Map<string, { x: number; y: number }>();

  for (const k of rowKeys) {
    const row = rows.get(k) ?? [];
    const totalW = row.length * TILE_W + Math.max(0, row.length - 1) * GAP_X;
    const startX = -totalW / 2;
    row.forEach((s, idx) => {
      positions.set(s.id, {
        x: startX + idx * (TILE_W + GAP_X),
        y: 50 + k * ROW_Y,
      });
    });
  }

  return positions;
}

export function SubGoalGraphView({
  goal,
  pack,
  busy,
  onBack,
  onAddSubGoal,
  onToggleSubGoal,
  onRemoveSubGoal,
  onConnectSubGoals,
  onDisconnectSubGoals,
}: SubGoalGraphViewProps) {
  const [newTitle, setNewTitle] = useState('');
  const [selectedParentId, setSelectedParentId] = useState<string | null>(null);
  const [selectedEdge, setSelectedEdge] = useState<{ fromId: string; toId: string } | null>(null);
  const {
    positions: manualPositions,
    hasCustomPositions,
    setPosition: setManualPosition,
    clearPositions: clearManualPositions,
  } = useNodePositions(`rumbo:subgoal-positions:v1:${goal.id}`);

  const subGoalById = useMemo(
    () => new Map(goal.subGoals.map((s) => [s.id, s])),
    [goal.subGoals],
  );

  const doneCount = goal.subGoals.filter((s) => s.done).length;

  const { nodes, edges } = useMemo(() => {
    const positions = computeSubGoalPositions(goal.subGoals);

    const savedRoot = manualPositions[ROOT_NODE_ID];
    const rootNode: Node<GoalRootNodeData> = {
      id: ROOT_NODE_ID,
      type: 'goalRoot',
      position: savedRoot ? { x: savedRoot.x, y: savedRoot.y } : { x: -120, y: 20 },
      initialWidth: 240,
      initialHeight: 136,
      selectable: false,
      data: {
        goal,
        pack,
        doneCount,
        totalCount: goal.subGoals.length,
      },
    };

    const subNodes: Node<SubGoalNodeData>[] = goal.subGoals.map((sub) => {
      const autoPos = positions.get(sub.id) ?? { x: 0, y: 220 };
      const saved = manualPositions[sub.id];
      return {
        id: sub.id,
        type: 'subGoalTile',
        position: saved ? { x: saved.x, y: saved.y } : autoPos,
        initialWidth: 192,
        initialHeight: 96,
        data: {
          subGoal: sub,
          pack,
          busy,
          selectedAsParent: selectedParentId === sub.id,
          onToggle: (id) => void onToggleSubGoal(goal.id, id),
          onPickParent: (id) =>
            setSelectedParentId((prev) => (prev === id ? null : id)),
          onRemove: (id) => {
            if (selectedParentId === id) setSelectedParentId(null);
            void onRemoveSubGoal(goal.id, id);
          },
        },
      };
    });

    const flowEdges: Edge[] = [];
    for (const sub of goal.subGoals) {
      if (sub.parentIds.length === 0) {
        flowEdges.push({
          id: `root-${sub.id}`,
          source: ROOT_NODE_ID,
          target: sub.id,
          sourceHandle: 'bottom',
          targetHandle: 'top',
          type: 'smoothstep',
          selectable: false,
          style: {
            stroke: 'var(--border-strong)',
            strokeWidth: 1.8,
            strokeDasharray: '5 4',
            opacity: 0.7,
          },
        });
      } else {
        for (const pid of sub.parentIds) {
          const isSelected =
            selectedEdge?.fromId === pid && selectedEdge?.toId === sub.id;
          flowEdges.push({
            id: `sub-${pid}-${sub.id}`,
            source: pid,
            target: sub.id,
            sourceHandle: 'bottom',
            targetHandle: 'top',
            type: 'smoothstep',
            interactionWidth: 24,
            style: {
              stroke: isSelected ? 'var(--accent)' : 'var(--edge-requires)',
              strokeWidth: isSelected ? 3.5 : 2.2,
              cursor: 'pointer',
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              color: isSelected ? 'var(--accent)' : 'var(--edge-requires)',
            },
          });
        }
      }
    }

    return {
      nodes: [rootNode, ...subNodes] as Node[],
      edges: flowEdges,
    };
  }, [
    goal,
    pack,
    busy,
    doneCount,
    manualPositions,
    selectedParentId,
    selectedEdge,
    onToggleSubGoal,
    onRemoveSubGoal,
  ]);

  const handleConnect = (connection: Connection) => {
    if (
      !connection.source ||
      !connection.target ||
      connection.source === connection.target ||
      connection.source === ROOT_NODE_ID ||
      connection.target === ROOT_NODE_ID
    ) {
      return;
    }
    void onConnectSubGoals(goal.id, connection.source, connection.target);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    setNewTitle('');
    await onAddSubGoal(
      goal.id,
      trimmed,
      selectedParentId ? [selectedParentId] : undefined,
    );
  };

  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node>([]);

  useEffect(() => {
    setFlowNodes((prev) => {
      const prevById = new Map(prev.map((n) => [n.id, n]));
      return nodes.map((next) => {
        const existing = prevById.get(next.id);
        return existing?.measured ? { ...next, measured: existing.measured } : next;
      });
    });
  }, [nodes, setFlowNodes]);

  const selectedParent = selectedParentId ? subGoalById.get(selectedParentId) : null;

  return (
    <div className="relative z-10 h-full w-full">
      {/* Top Breadcrumb Bar */}
      <div className="hud-pill fixed top-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-2xl px-3 py-1.5 text-xs">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1 font-extrabold transition-colors"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Red global
        </button>
        <span style={{ color: 'var(--text-muted)' }}>›</span>
        <span className="max-w-[200px] truncate font-extrabold">{goal.title}</span>
        <span className="font-bold" style={{ color: 'var(--primary)' }}>
          {doneCount}/{goal.subGoals.length}
        </span>
        {hasCustomPositions && (
          <button
            type="button"
            onClick={clearManualPositions}
            title="Reordenar pasos automáticamente"
            className="ml-1 inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-bold transition-colors hover:opacity-85"
            style={{
              backgroundColor: 'var(--bg-canvas)',
              borderColor: 'var(--border-default)',
              color: 'var(--text-secondary)',
            }}
          >
            <LayoutGrid className="h-3 w-3" />
            Ordenar
          </button>
        )}
      </div>

      <ReactFlow
        nodes={flowNodes}
        edges={edges}
        nodeTypes={SUB_NODE_TYPES}
        onNodesChange={onNodesChange}
        onNodeDragStop={(_, node) => setManualPosition(node.id, node.position)}
        onConnect={handleConnect}
        onEdgeClick={(_, edge) => {
          if (edge.source === ROOT_NODE_ID) return;
          setSelectedEdge({ fromId: edge.source, toId: edge.target });
        }}
        onPaneClick={() => setSelectedEdge(null)}
        fitView
        fitViewOptions={{ padding: 0.25, maxZoom: 1 }}
        minZoom={0.45}
        maxZoom={1.7}
        proOptions={{ hideAttribution: true }}
      >
        {pack.background.showGridDots && (
          <Background
            variant={BackgroundVariant.Dots}
            gap={24}
            size={1.2}
            color="var(--border-strong)"
          />
        )}
        <Controls position="bottom-left" showInteractive={false} />
      </ReactFlow>

      {/* Edge disconnect bar */}
      {selectedEdge && (
        <div className="rumbo-panel fixed bottom-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 px-4 py-2.5 text-xs">
          <span className="font-bold">
            {subGoalById.get(selectedEdge.fromId)?.title} →{' '}
            {subGoalById.get(selectedEdge.toId)?.title}
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              const target = selectedEdge;
              setSelectedEdge(null);
              void onDisconnectSubGoals(goal.id, target.fromId, target.toId);
            }}
            className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 font-bold"
            style={{ borderColor: 'var(--status-conflict)', color: 'var(--status-conflict)' }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Quitar conexión
          </button>
          <button
            type="button"
            onClick={() => setSelectedEdge(null)}
            aria-label="Cerrar"
            className="rounded-lg p-1"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Bottom Quick-Add Sub-goal Bar */}
      <form
        onSubmit={(e) => void handleAdd(e)}
        className="hud-pill fixed bottom-5 left-1/2 z-30 flex w-[min(92vw,540px)] -translate-x-1/2 items-center gap-2 rounded-2xl px-3 py-2"
      >
        {selectedParent && (
          <span
            className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
          >
            Bajo: {selectedParent.title}
            <button
              type="button"
              onClick={() => setSelectedParentId(null)}
              aria-label="Quitar padre"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        )}
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder={
            selectedParent
              ? `Nuevo paso después de "${selectedParent.title}"...`
              : 'Agregar submeta (ej. Superávit calórico, Rutina de hipertrofia)...'
          }
          className="rumbo-input flex-1 py-1.5 text-xs"
        />
        <button
          type="submit"
          disabled={busy || !newTitle.trim()}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl px-3.5 py-1.5 text-xs font-extrabold disabled:opacity-50"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
        >
          <Plus className="h-3.5 w-3.5" />
          Agregar
        </button>
      </form>
    </div>
  );
}
