import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react';
import {
  Flame,
  Layers,
  LayoutGrid,
  ListChecks,
  Moon,
  Palette,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Sun,
  Trash2,
  Wand2,
  X,
} from 'lucide-react';
import type { FiniteResource, RelationKind } from '@rumbo/core';
import { CycleFocusView } from './components/CycleFocusView';
import { DraftGoalNode, type DraftGoalNodeData } from './components/DraftGoalNode';
import { formatResource } from './components/GoalBadges';
import { NodeInspectorDrawer } from './components/NodeInspectorDrawer';
import { ThemesGallery } from './components/ThemesGallery';
import { GoalWorkspaceView } from './components/workspace/GoalWorkspaceView';
import { computeTopDownTechTreeLayout } from './components/tech-tree-layout';
import {
  TechTileNode,
  type TechTileData,
} from './components/TechTileNode';
import { useNodePositions } from './hooks/use-node-positions';
import { useRumboData } from './hooks/use-rumbo-data';
import { useTheme } from './hooks/use-theme';
import { useUserPreferences } from './hooks/use-user-preferences';

const NODE_TYPES = {
  techTile: TechTileNode,
  draftGoal: DraftGoalNode,
};

interface PendingConnection {
  readonly fromId: string;
  readonly toId: string;
}

function TechTreeCanvasApp() {
  const [viewMode, setViewMode] = useState<'graph' | 'focus'>('graph');
  const [drilledGoalId, setDrilledGoalId] = useState<string | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [hoveredGoalId, setHoveredGoalId] = useState<string | null>(null);
  const [selectedRelationId, setSelectedRelationId] = useState<string | null>(null);
  const [showCrossEdges, setShowCrossEdges] = useState(false);
  const [draftPos, setDraftPos] = useState<{ readonly x: number; readonly y: number } | null>(null);
  const [draftPrerequisiteId, setDraftPrerequisiteId] = useState<string | undefined>(undefined);
  const [showWorldPanel, setShowWorldPanel] = useState(false);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [showThemesGallery, setShowThemesGallery] = useState(false);
  const [pendingConn, setPendingConn] = useState<PendingConnection | null>(null);
  const [conflictResource, setConflictResource] = useState<FiniteResource>('time');
  const { fitView, screenToFlowPosition } = useReactFlow();
  const prevGoalCountRef = useRef(0);
  const {
    positions: manualPositions,
    hasCustomPositions,
    setPosition: setManualPosition,
    clearPositions: clearManualPositions,
  } = useNodePositions('rumbo:graph-positions:v1');

  const {
    pack,
    packs,
    animationsEnabled,
    animationsActive,
    colorMode,
    nightAvailable,
    selectPack,
    toggleAnimations,
    toggleColorMode,
  } = useTheme();
  const { preferences, toggleShowBlockCheckboxes } = useUserPreferences();
  const {
    snapshot,
    cycles,
    loading,
    busy,
    error,
    refresh,
    createGoal,
    updateGoalDetails,
    updateGoalStatus,
    addSubGoal,
    toggleSubGoal,
    removeSubGoal,
    createRelation,
    deleteRelation,
    recordCycle,
    saveGoalPlan,
    seedStarterGraph,
  } = useRumboData();

  const BrandIcon = pack.icons.brand;
  const AmbientLayer = animationsActive ? pack.animations.AmbientLayer : undefined;

  const selectedGoal = useMemo(
    () => snapshot?.goals.find((g) => g.id === selectedGoalId) ?? null,
    [snapshot, selectedGoalId],
  );

  const drilledGoal = useMemo(
    () => snapshot?.goals.find((g) => g.id === drilledGoalId) ?? null,
    [snapshot, drilledGoalId],
  );

  const selectedRelation = useMemo(
    () => snapshot?.relations.find((r) => r.id === selectedRelationId) ?? null,
    [snapshot, selectedRelationId],
  );

  const goalById = useMemo(
    () => new Map((snapshot?.goals ?? []).map((g) => [g.id, g])),
    [snapshot],
  );

  const activeFocusId = selectedGoalId ?? hoveredGoalId;

  const layout = useMemo(
    () =>
      snapshot
        ? computeTopDownTechTreeLayout(snapshot.goals, snapshot.relations)
        : null,
    [snapshot],
  );

  const nodes = useMemo<Node<TechTileData>[]>(() => {
    if (!snapshot || !layout) return [];
    return snapshot.goals.map((goal) => {
      const pos = layout.goalPositions.get(goal.id) ?? { x: 200, y: 100, tier: 0, branchIndex: 0 };
      const saved = manualPositions[goal.id];
      return {
        id: goal.id,
        type: 'techTile',
        position: saved ? { x: saved.x, y: saved.y } : { x: pos.x, y: pos.y },
        initialWidth: 176,
        initialHeight: 112,
        data: {
          goal,
          signals: snapshot.derivedSignals[goal.id],
          dimmed: false,
          selectedTile: selectedGoalId === goal.id,
          pack,
        },
      };
    });
  }, [snapshot, layout, manualPositions, selectedGoalId, pack]);

  const edges = useMemo<Edge[]>(() => {
    if (!snapshot || !layout) return [];
    const flowEdges: Edge[] = [];
    for (const rel of snapshot.relations) {
      const fromPos = layout.goalPositions.get(rel.fromId);
      const toPos = layout.goalPositions.get(rel.toId);
      const fromGoal = goalById.get(rel.fromId);
      const isSelectedEdge = selectedRelationId === rel.id;
      const connectedToFocus =
        isSelectedEdge ||
        (activeFocusId !== null && (rel.fromId === activeFocusId || rel.toId === activeFocusId));
      const dimmedByFocus = activeFocusId !== null && !connectedToFocus;

      // Anti-Obsidian rule: cross-branch edges (supports / competes_with) only show
      // when focusing a connected node, selecting the edge, or toggling them on.
      if (rel.kind !== 'requires' && !showCrossEdges && !connectedToFocus) {
        continue;
      }

      const sameTier = fromPos && toPos && fromPos.tier === toPos.tier;
      const upwardEdge = fromPos && toPos && fromPos.tier > toPos.tier;

      const lateralHandles =
        fromPos && toPos
          ? fromPos.x <= toPos.x
            ? { sourceHandle: 'right-source', targetHandle: 'left-target' }
            : { sourceHandle: 'left-source', targetHandle: 'right-target' }
          : { sourceHandle: 'bottom', targetHandle: 'top' };

      const nonRequiresHandles =
        sameTier || upwardEdge
          ? lateralHandles
          : { sourceHandle: 'bottom', targetHandle: 'top' };

      if (rel.kind === 'requires') {
        const riskEdge = fromGoal?.status === 'at_risk' || fromGoal?.status === 'paused';
        const color = isSelectedEdge
          ? 'var(--accent)'
          : riskEdge
            ? 'var(--status-risk)'
            : 'var(--edge-requires)';
        flowEdges.push({
          id: rel.id,
          source: rel.fromId,
          target: rel.toId,
          sourceHandle: 'bottom',
          targetHandle: 'top',
          type: 'smoothstep',
          interactionWidth: 24,
          style: {
            stroke: color,
            strokeWidth: isSelectedEdge ? 3.8 : connectedToFocus ? 3.2 : riskEdge ? 2.5 : 2.1,
            opacity: dimmedByFocus ? 0.25 : 0.9,
            cursor: 'pointer',
          },
          markerEnd: { type: MarkerType.ArrowClosed, color },
        });
        continue;
      }

      if (rel.kind === 'supports') {
        flowEdges.push({
          id: rel.id,
          source: rel.fromId,
          target: rel.toId,
          ...nonRequiresHandles,
          type: 'default',
          interactionWidth: 24,
          animated:
            animationsActive && pack.animations.animateSynergyEdges && !dimmedByFocus,
          label: connectedToFocus ? 'aporta' : undefined,
          labelBgPadding: [6, 3] as [number, number],
          labelBgBorderRadius: 8,
          style: {
            stroke: 'var(--edge-supports)',
            strokeWidth: isSelectedEdge ? 3.6 : connectedToFocus ? 2.6 : 1.8,
            strokeDasharray: '6 4',
            opacity: connectedToFocus ? 0.95 : dimmedByFocus ? 0.16 : 0.6,
            cursor: 'pointer',
          },
          markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--edge-supports)' },
        });
        continue;
      }

      flowEdges.push({
        id: rel.id,
        source: rel.fromId,
        target: rel.toId,
        ...nonRequiresHandles,
        type: 'default',
        interactionWidth: 24,
        label: connectedToFocus ? formatResource(rel.sharedResource) : undefined,
        labelBgPadding: [6, 3] as [number, number],
        labelBgBorderRadius: 8,
        style: {
          stroke: 'var(--edge-competes)',
          strokeWidth: isSelectedEdge ? 3.6 : connectedToFocus ? 2.8 : 1.9,
          strokeDasharray: '3 4',
          opacity: connectedToFocus ? 0.95 : dimmedByFocus ? 0.16 : 0.65,
          cursor: 'pointer',
        },
      });
    }

    return flowEdges;
  }, [
    snapshot,
    layout,
    selectedRelationId,
    activeFocusId,
    showCrossEdges,
    goalById,
    animationsActive,
  ]);

  const handleConnect = useCallback((connection: Connection) => {
    if (!connection.source || !connection.target || connection.source === connection.target) {
      return;
    }
    if (connection.source.startsWith('tier-') || connection.target.startsWith('tier-')) {
      return;
    }
    setPendingConn({ fromId: connection.source, toId: connection.target });
  }, []);

  const confirmConnection = async (kind: RelationKind) => {
    if (!pendingConn) return;
    try {
      await createRelation({
        fromId: pendingConn.fromId,
        toId: pendingConn.toId,
        kind,
        sharedResource: kind === 'competes_with' ? conflictResource : undefined,
      });
      setPendingConn(null);
    } catch {
      // Error surfaced via toast
    }
  };

  const replaceSelectedRelation = async (kind: RelationKind) => {
    if (!selectedRelation) return;
    try {
      await deleteRelation(selectedRelation.id);
      await createRelation({
        fromId: selectedRelation.fromId,
        toId: selectedRelation.toId,
        kind,
        sharedResource: kind === 'competes_with' ? conflictResource : undefined,
      });
      setSelectedRelationId(null);
    } catch {
      // Error surfaced via toast
    }
  };

  const removeSelectedRelation = async () => {
    if (!selectedRelation) return;
    try {
      await deleteRelation(selectedRelation.id);
      setSelectedRelationId(null);
    } catch {
      // Error surfaced via toast
    }
  };

  const openInlineDraft = (prerequisiteGoalId?: string) => {
    setViewMode('graph');
    setDrilledGoalId(null);
    setDraftPrerequisiteId(prerequisiteGoalId);
    setSelectedRelationId(null);
    setPendingConn(null);
    setShowWorldPanel(false);
    setShowSettingsPanel(false);
    setSelectedGoalId(null);

    if (prerequisiteGoalId && layout?.goalPositions.has(prerequisiteGoalId)) {
      const parentPos = layout.goalPositions.get(prerequisiteGoalId)!;
      setDraftPos({ x: parentPos.x - 36, y: parentPos.y + 185 });
      return;
    }

    const center = screenToFlowPosition({
      x: window.innerWidth / 2,
      y: window.innerHeight / 2,
    });
    setDraftPos({ x: center.x - 124, y: center.y - 68 });
  };

  const handleDraftCommit = useCallback(
    async (payload: Parameters<typeof createGoal>[0]) => {
      const targetPos = draftPos;
      const created = await createGoal(payload);
      if (targetPos && created?.goal?.id) {
        setManualPosition(created.goal.id, {
          x: targetPos.x + 36,
          y: targetPos.y,
        });
      }
      setDraftPos(null);
      setDraftPrerequisiteId(undefined);
    },
    [createGoal, draftPos, setManualPosition],
  );

  const draftPrerequisiteGoal = draftPrerequisiteId
    ? goalById.get(draftPrerequisiteId)
    : undefined;

  const canvasNodes = useMemo<Node[]>(() => {
    if (!draftPos) return nodes;
    const draftNode: Node<DraftGoalNodeData> = {
      id: '__draft-goal__',
      type: 'draftGoal',
      position: { x: draftPos.x, y: draftPos.y },
      initialWidth: 248,
      initialHeight: 146,
      draggable: false,
      selectable: false,
      data: {
        busy,
        prerequisiteGoal: draftPrerequisiteGoal,
        onClearPrerequisite: () => setDraftPrerequisiteId(undefined),
        onCommit: handleDraftCommit,
        onCancel: () => {
          setDraftPos(null);
          setDraftPrerequisiteId(undefined);
        },
      },
    };
    return [...nodes, draftNode];
  }, [nodes, draftPos, busy, draftPrerequisiteGoal, handleDraftCommit]);

  const [flowNodes, setFlowNodes, onNodesChange] = useNodesState<Node>([]);

  useEffect(() => {
    setFlowNodes((prev) => {
      const prevById = new Map(prev.map((n) => [n.id, n]));
      return canvasNodes.map((next) => {
        const existing = prevById.get(next.id);
        return existing?.measured ? { ...next, measured: existing.measured } : next;
      });
    });
  }, [canvasNodes, setFlowNodes]);

  // Re-center viewport when goals appear from empty state (0 -> 1+)
  const goalCount = snapshot?.goals.length ?? 0;
  useEffect(() => {
    if (viewMode !== 'graph' || drilledGoal) return;
    const prevCount = prevGoalCountRef.current;
    prevGoalCountRef.current = goalCount;
    if (goalCount > 0 && prevCount === 0) {
      const frame = requestAnimationFrame(() => {
        void fitView({ padding: 0.25, maxZoom: 1, duration: 280 });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [goalCount, viewMode, drilledGoal, fitView]);

  const handleResetLayout = () => {
    clearManualPositions();
    requestAnimationFrame(() => {
      void fitView({ padding: 0.25, maxZoom: 1, duration: 280 });
    });
  };

  const alertCount = useMemo(() => {
    if (!snapshot) return 0;
    return snapshot.goals.filter((g) => {
      const sig = snapshot.derivedSignals[g.id];
      return g.status === 'at_risk' || (sig?.inheritedRiskFrom.length ?? 0) > 0;
    }).length;
  }, [snapshot]);

  return (
    <div className="relative h-screen w-screen overflow-hidden" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Theme Pack Background Layer */}
      {pack.background.kind === 'image' && pack.background.imageUrl && (
        <div
          className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${pack.background.imageUrl})` }}
          aria-hidden="true"
        />
      )}
      {pack.background.kind === 'gradient' && pack.background.gradientCss && (
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{ background: pack.background.gradientCss }}
          aria-hidden="true"
        />
      )}
      {pack.background.overlayCss && (
        <div
          className="pointer-events-none fixed inset-0 z-0"
          style={{ background: pack.background.overlayCss }}
          aria-hidden="true"
        />
      )}

      {/* Separable Theme Pack Ambient Animation Layer */}
      {AmbientLayer && <AmbientLayer />}

      {/* Main View: Focused Level-2 Goal Workspace OR Global Graph OR Cycle Focus */}
      {drilledGoal && snapshot ? (
        <GoalWorkspaceView
          goal={drilledGoal}
          snapshot={snapshot}
          cycles={cycles}
          pack={pack}
          showBlockCheckboxes={preferences.showBlockCheckboxes}
          busy={busy}
          onBack={() => setDrilledGoalId(null)}
          onNavigateGoal={(goalId) => setDrilledGoalId(goalId)}
          onCreateGoal={createGoal}
          onCreateRelation={createRelation}
          onDeleteRelation={deleteRelation}
          onUpdateDetails={updateGoalDetails}
          onUpdateStatus={updateGoalStatus}
          onAddSubGoal={addSubGoal}
          onToggleSubGoal={toggleSubGoal}
          onRemoveSubGoal={removeSubGoal}
          onRecordCycle={recordCycle}
          onSaveGoalPlan={saveGoalPlan}
        />
      ) : viewMode === 'graph' ? (
        <div className="relative z-10 h-full w-full">
          <ReactFlow
            nodes={flowNodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            onNodesChange={onNodesChange}
            onNodeDragStop={(_, node) => {
              if (node.id !== '__draft-goal__') {
                setManualPosition(node.id, node.position);
              }
            }}
            zoomOnDoubleClick={false}
            onConnect={handleConnect}
            onNodeClick={(_, node) => {
              if (node.id === '__draft-goal__') return;
              setDraftPos(null);
              setSelectedGoalId(node.id);
              setSelectedRelationId(null);
              setShowWorldPanel(false);
              setShowSettingsPanel(false);
            }}
            onNodeDoubleClick={(_, node) => {
              if (node.id === '__draft-goal__') return;
              setDraftPos(null);
              setDrilledGoalId(node.id);
              setSelectedGoalId(null);
              setSelectedRelationId(null);
              setPendingConn(null);
              setShowWorldPanel(false);
              setShowSettingsPanel(false);
            }}
            onEdgeClick={(_, edge) => {
              setDraftPos(null);
              setSelectedRelationId(edge.id);
              setSelectedGoalId(null);
              setPendingConn(null);
              setShowWorldPanel(false);
              setShowSettingsPanel(false);
            }}
            onNodeMouseEnter={(_, node) => {
              if (node.id !== '__draft-goal__') setHoveredGoalId(node.id);
            }}
            onNodeMouseLeave={() => setHoveredGoalId(null)}
            onPaneClick={(event) => {
              if (event.detail === 2) {
                const pos = screenToFlowPosition({ x: event.clientX, y: event.clientY });
                setDraftPos({ x: pos.x - 124, y: pos.y - 54 });
                setDraftPrerequisiteId(undefined);
                setSelectedGoalId(null);
                setSelectedRelationId(null);
                setPendingConn(null);
                setShowWorldPanel(false);
                setShowSettingsPanel(false);
                return;
              }
              setDraftPos(null);
              setDraftPrerequisiteId(undefined);
              setSelectedGoalId(null);
              setSelectedRelationId(null);
              setShowWorldPanel(false);
              setShowSettingsPanel(false);
            }}
            fitView
            fitViewOptions={{ padding: 0.2, maxZoom: 1 }}
            minZoom={0.4}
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
        </div>
      ) : (
        snapshot && (
          <CycleFocusView
            snapshot={snapshot}
            pack={pack}
            showBlockCheckboxes={preferences.showBlockCheckboxes}
            busy={busy}
            onToggleCheckboxes={toggleShowBlockCheckboxes}
            onSelectGoal={(goalId) => setSelectedGoalId(goalId)}
            onOpenWorkspace={(goalId) => {
              setDrilledGoalId(goalId);
              setSelectedGoalId(null);
            }}
            onUpdateStatus={updateGoalStatus}
            onToggleSubGoal={toggleSubGoal}
            onCreateGoal={() => openInlineDraft()}
          />
        )
      )}

      {/* Top-Left Brand + Live Pulse */}
      <div className="hud-pill fixed top-4 left-4 z-30 flex items-center gap-3 rounded-2xl px-3.5 py-2">
        <div
          className="grid h-9 w-9 place-items-center rounded-xl"
          style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
        >
          <BrandIcon className="h-5 w-5" />
        </div>
        <div className="pr-1">
          <div
            className="text-sm font-extrabold leading-none tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Rumbo
          </div>
          {snapshot && (
            <div
              className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span>{snapshot.focusGoals.length} activas</span>
              {alertCount > 0 && (
                <span style={{ color: 'var(--status-risk)' }}>
                  · {alertCount} alerta{alertCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Top-Center View Switcher: Global Graph vs Cycle Focus */}
      {!drilledGoal && (
        <div className="hud-pill fixed top-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-2xl p-1">
          <button
            type="button"
            onClick={() => {
              setViewMode('graph');
              setSelectedRelationId(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors"
            style={{
              backgroundColor: viewMode === 'graph' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'graph' ? 'var(--primary-fg)' : 'var(--text-secondary)',
            }}
          >
            <Layers className="h-3.5 w-3.5" />
            Red global
          </button>
          <button
            type="button"
            onClick={() => {
              setViewMode('focus');
              setSelectedRelationId(null);
              setPendingConn(null);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors"
            style={{
              backgroundColor: viewMode === 'focus' ? 'var(--primary)' : 'transparent',
              color: viewMode === 'focus' ? 'var(--primary-fg)' : 'var(--text-secondary)',
            }}
          >
            <ListChecks className="h-3.5 w-3.5" />
            Hoy / Semana
          </button>
        </div>
      )}

      {/* Top-Right Theme Pack + Separable Animation Toggle */}
      <div className="hud-pill fixed top-4 right-4 z-30 flex items-center gap-1.5 rounded-2xl p-1.5">
        <button
          type="button"
          onClick={toggleAnimations}
          title={animationsEnabled ? 'Animaciones activas' : 'Modo estático (sin animaciones)'}
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors"
          style={{
            backgroundColor: animationsEnabled ? 'var(--primary-soft)' : 'var(--bg-subtle)',
            color: animationsEnabled ? 'var(--primary)' : 'var(--text-muted)',
          }}
        >
          <Wand2 className="h-3.5 w-3.5" />
          <span className="hidden md:inline">
            {animationsEnabled ? 'Animado' : 'Estático'}
          </span>
        </button>

        {nightAvailable && (
          <button
            type="button"
            onClick={toggleColorMode}
            title={colorMode === 'dark' ? 'Cambiar a modo claro (día)' : 'Cambiar a modo oscuro (noche)'}
            aria-label={colorMode === 'dark' ? 'Cambiar a modo claro (día)' : 'Cambiar a modo oscuro (noche)'}
            className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors"
            style={{
              backgroundColor: colorMode === 'dark' ? 'var(--primary-soft)' : 'var(--bg-subtle)',
              color: colorMode === 'dark' ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            {colorMode === 'dark' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            <span className="hidden sm:inline">{colorMode === 'dark' ? 'Noche' : 'Día'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            setShowThemesGallery(true);
            setShowWorldPanel(false);
            setShowSettingsPanel(false);
          }}
          title="Ver todos los mundos de Rumbo"
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors"
          style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
        >
          <LayoutGrid className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Mundos</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowWorldPanel((prev) => !prev);
            setShowSettingsPanel(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition-colors"
          style={{
            backgroundColor: showWorldPanel ? 'var(--accent-soft)' : 'var(--bg-subtle)',
            color: showWorldPanel ? 'var(--accent)' : 'var(--text-primary)',
          }}
        >
          <Palette className="h-3.5 w-3.5" />
          <span>{pack.name}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setShowSettingsPanel((prev) => !prev);
            setShowWorldPanel(false);
          }}
          title="Configuración"
          aria-label="Configuración"
          className="inline-flex items-center justify-center rounded-xl p-1.5 text-xs font-bold transition-colors"
          style={{
            backgroundColor: showSettingsPanel ? 'var(--accent-soft)' : 'var(--bg-subtle)',
            color: showSettingsPanel ? 'var(--accent)' : 'var(--text-secondary)',
          }}
        >
          <Settings className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Settings Popover */}
      {showSettingsPanel && (
        <div className="rumbo-panel fixed top-16 right-4 z-40 w-80 space-y-3 p-4">
          <div className="flex items-center justify-between">
            <p
              className="text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Configuración
            </p>
            <button
              type="button"
              onClick={() => setShowSettingsPanel(false)}
              aria-label="Cerrar configuración"
              className="rounded-lg p-1"
              style={{ color: 'var(--text-muted)' }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div
            className="flex items-start justify-between gap-3 rounded-xl border p-3"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
          >
            <div>
              <div className="text-xs font-bold">Casillas opcionales en bloques</div>
              <div className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--text-secondary)' }}>
                {preferences.showBlockCheckboxes
                  ? 'Muestra casillas para tildar bloques en Hoy / Semana y en el Plan semanal (sin penalizaciones).'
                  : 'Modo solo guía visual: oculta las casillas para consultar tu semana sin tildar.'}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleShowBlockCheckboxes}
              className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold"
              style={{
                backgroundColor: preferences.showBlockCheckboxes ? 'var(--primary)' : 'var(--bg-subtle)',
                color: preferences.showBlockCheckboxes ? 'var(--primary-fg)' : 'var(--text-secondary)',
              }}
            >
              {preferences.showBlockCheckboxes ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      )}

      {/* Theme Packs Selector Popover */}
      {showWorldPanel && (
        <div className="rumbo-panel fixed top-16 right-4 z-40 w-80 space-y-4 p-4">
          <div>
            <p
              className="mb-2 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--text-muted)' }}
            >
              Mundos (Temas completos)
            </p>
            <div className="space-y-2">
              {packs.map((item) => {
                const active = item.id === pack.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectPack(item.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--primary-soft)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                    }}
                  >
                    <div>
                      <div className="text-xs font-extrabold">{item.name}</div>
                      <div className="mt-0.5 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        {item.subtitle}
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {item.previewSwatches.map((swatch) => (
                        <span
                          key={swatch}
                          className="h-4 w-4 rounded-full border"
                          style={{ backgroundColor: swatch, borderColor: 'rgba(0,0,0,0.18)' }}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="flex items-center justify-between rounded-xl border p-3"
            style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
          >
            <div>
              <div className="text-xs font-bold">Animaciones del tema</div>
              <div className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {pack.animations.label}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleAnimations}
              className="rounded-lg px-2.5 py-1 text-xs font-bold"
              style={{
                backgroundColor: animationsEnabled ? 'var(--primary)' : 'var(--bg-subtle)',
                color: animationsEnabled ? 'var(--primary-fg)' : 'var(--text-secondary)',
              }}
            >
              {animationsEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      )}

      {/* Separate Worlds Section: themed backgrounds, icons and animations */}
      {showThemesGallery && (
        <ThemesGallery
          packs={packs}
          activePackId={pack.id}
          onSelect={selectPack}
          onClose={() => setShowThemesGallery(false)}
        />
      )}

      {/* Error Toast */}
      {error && (
        <div
          className="hud-pill fixed top-20 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-2xl px-4 py-2.5 text-xs font-bold"
          style={{ borderColor: 'var(--status-conflict)', color: 'var(--status-conflict)' }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1 rounded-lg border px-2 py-1"
            style={{ borderColor: 'var(--status-conflict)' }}
          >
            <RefreshCw className="h-3 w-3" />
            Reintentar
          </button>
        </div>
      )}

      {/* Bottom Floating Dock (Global Graph only) */}
      {!drilledGoal && viewMode === 'graph' && !pendingConn && !selectedRelation && (
        <div className="hud-pill fixed bottom-5 left-1/2 z-30 flex -translate-x-1/2 items-center gap-3 rounded-2xl px-3 py-2">
          <button
            type="button"
            onClick={() => openInlineDraft()}
            className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            <Plus className="h-4 w-4" />
            Nueva meta
          </button>
          {hasCustomPositions && (
            <button
              type="button"
              onClick={handleResetLayout}
              title="Reordenar tarjetas automáticamente"
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors hover:opacity-85"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-secondary)',
              }}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Ordenar
            </button>
          )}
          <div
            className="hidden items-center gap-2.5 pr-1 text-[11px] font-semibold md:flex"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-0.5 w-4" style={{ backgroundColor: 'var(--edge-requires)' }} />
              requiere
            </span>
            <button
              type="button"
              onClick={() => setShowCrossEdges((prev) => !prev)}
              title="Mostrar u ocultar todas las conexiones de aporte y conflicto"
              className="inline-flex items-center gap-2 rounded-lg border px-2 py-1 transition-colors"
              style={{
                backgroundColor: showCrossEdges ? 'var(--accent-soft)' : 'transparent',
                borderColor: showCrossEdges ? 'var(--accent)' : 'var(--border-default)',
                color: showCrossEdges ? 'var(--accent)' : 'var(--text-secondary)',
              }}
            >
              <span className="inline-flex items-center gap-1">
                <span
                  className="inline-block h-0.5 w-3 border-t-2 border-dashed"
                  style={{ borderColor: 'var(--edge-supports)' }}
                />
                aporta
              </span>
              <span className="inline-flex items-center gap-1">
                <span
                  className="inline-block h-0.5 w-3 border-t-2 border-dotted"
                  style={{ borderColor: 'var(--edge-competes)' }}
                />
                compite
              </span>
            </button>
          </div>
        </div>
      )}

      {/* Direct Edge Editor / Deleter on Canvas Click */}
      {!drilledGoal && viewMode === 'graph' && selectedRelation && !pendingConn && (
        <div className="rumbo-panel fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center gap-2 px-4 py-3 text-xs">
          <span className="font-bold">
            {goalById.get(selectedRelation.fromId)?.title} →{' '}
            {goalById.get(selectedRelation.toId)?.title}
          </span>
          <button
            type="button"
            disabled={busy || selectedRelation.kind === 'requires'}
            onClick={() => void replaceSelectedRelation('requires')}
            className="rounded-xl px-2.5 py-1.5 font-bold disabled:opacity-50"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            Requiere
          </button>
          <button
            type="button"
            disabled={busy || selectedRelation.kind === 'supports'}
            onClick={() => void replaceSelectedRelation('supports')}
            className="rounded-xl px-2.5 py-1.5 font-bold disabled:opacity-50"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            Aporta a
          </button>
          <div className="inline-flex items-center gap-1">
            <select
              value={conflictResource}
              onChange={(e) => setConflictResource(e.target.value as FiniteResource)}
              className="rounded-lg border px-2 py-1 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="time">Tiempo</option>
              <option value="energy">Energía</option>
              <option value="money">Dinero</option>
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => void replaceSelectedRelation('competes_with')}
              className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 font-bold disabled:opacity-50"
              style={{ backgroundColor: 'var(--status-conflict-bg)', color: 'var(--status-conflict)' }}
            >
              <Flame className="h-3.5 w-3.5" />
              Compite
            </button>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void removeSelectedRelation()}
            className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 font-bold disabled:opacity-50"
            style={{ borderColor: 'var(--status-conflict)', color: 'var(--status-conflict)' }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Eliminar
          </button>
          <button
            type="button"
            onClick={() => setSelectedRelationId(null)}
            aria-label="Cerrar editor de conexión"
            className="rounded-lg p-1"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Drag-to-Connect Inline Picker */}
      {pendingConn && (
        <div className="rumbo-panel fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center gap-2 px-4 py-3 text-xs">
          <span className="font-bold">
            {goalById.get(pendingConn.fromId)?.title} → {goalById.get(pendingConn.toId)?.title}:
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void confirmConnection('requires')}
            className="rounded-xl px-3 py-1.5 font-bold"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            Requiere
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void confirmConnection('supports')}
            className="rounded-xl px-3 py-1.5 font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-fg)' }}
          >
            Aporta a
          </button>
          <div className="inline-flex items-center gap-1">
            <select
              value={conflictResource}
              onChange={(e) => setConflictResource(e.target.value as FiniteResource)}
              className="rounded-lg border px-2 py-1 text-xs font-bold"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-primary)',
              }}
            >
              <option value="time">Tiempo</option>
              <option value="energy">Energía</option>
              <option value="money">Dinero</option>
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => void confirmConnection('competes_with')}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 font-bold"
              style={{ backgroundColor: 'var(--status-conflict-bg)', color: 'var(--status-conflict)' }}
            >
              <Flame className="h-3.5 w-3.5" />
              Compite
            </button>
          </div>
          <button
            type="button"
            onClick={() => setPendingConn(null)}
            aria-label="Cancelar conexión"
            className="rounded-lg p-1"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Empty Tree Welcome Overlay */}
      {!loading && snapshot && snapshot.goals.length === 0 && !draftPos && (
        <div className="pointer-events-none fixed inset-0 z-20 grid place-items-center p-4">
          <div className="rumbo-panel pointer-events-auto max-w-sm space-y-4 p-6 text-center">
            <div
              className="mx-auto grid h-12 w-12 place-items-center rounded-2xl"
              style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
            >
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold">Tu árbol tecnológico</h1>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Empieza con tu primera meta o carga un árbol de ejemplo para probar niveles y conexiones.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => openInlineDraft()}
                className="rounded-xl px-4 py-2.5 text-xs font-extrabold"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                + Crear primera meta
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void seedStarterGraph()}
                className="rounded-xl border px-4 py-2 text-xs font-bold disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--accent-soft)',
                  borderColor: 'var(--accent)',
                  color: 'var(--accent)',
                }}
              >
                {busy ? 'Cargando...' : 'Cargar árbol de ejemplo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Focused Goal View */}
      {selectedGoal && snapshot && (
        <NodeInspectorDrawer
          goal={selectedGoal}
          pack={pack}
          snapshot={snapshot}
          cycles={cycles}
          busy={busy}
          onClose={() => setSelectedGoalId(null)}
          onSelectGoal={(goalId) => setSelectedGoalId(goalId)}
          onOpenSubGoalGraph={(goalId) => {
            setDrilledGoalId(goalId);
            setSelectedGoalId(null);
          }}
          onCreateDependentGoal={(prereqId) => openInlineDraft(prereqId)}
          onUpdateDetails={updateGoalDetails}
          onUpdateStatus={updateGoalStatus}
          onAddSubGoal={addSubGoal}
          onToggleSubGoal={toggleSubGoal}
          onRemoveSubGoal={removeSubGoal}
          onRecordCycle={recordCycle}
          onDeleteRelation={deleteRelation}
        />
      )}
    </div>
  );
}

export function App() {
  return (
    <ReactFlowProvider>
      <TechTreeCanvasApp />
    </ReactFlowProvider>
  );
}
