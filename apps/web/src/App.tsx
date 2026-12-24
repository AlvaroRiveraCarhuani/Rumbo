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
  Home,
  Layers,
  LayoutGrid,
  ListTree,
  Network,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { FiniteResource, RelationKind } from '@rumbo/core';
import { CycleFocusView } from './components/CycleFocusView';
import { DraftGoalNode, type DraftGoalNodeData } from './components/DraftGoalNode';
import { formatResource } from './components/GoalBadges';
import { NodeInspectorDrawer } from './components/NodeInspectorDrawer';
import { QuickCreateGoalModal } from './components/QuickCreateGoalModal';
import {
  RelationalMapView,
  type MapRelationFilter,
} from './components/RelationalMapView';
import { SettingsModal, type SettingsTabId } from './components/SettingsModal';
import { ThemeBackdrop } from './components/ThemeBackdrop';
import { ThemesGallery } from './components/ThemesGallery';
import { GoalWorkspaceView } from './components/workspace/GoalWorkspaceView';
import { ExerciseModuleView } from './modules/exercise/ExerciseModuleView';
import { FocusModuleView } from './modules/focus/FocusModuleView';
import { resolveGoalModuleId } from './modules/registry';
import {
  ShortcutProvider,
  useShortcutCommand,
  useShortcutScope,
  useShortcutTitle,
} from './shortcuts/ShortcutContext';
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

function TechTreeCanvasApp({
  userPrefs,
}: {
  readonly userPrefs: ReturnType<typeof useUserPreferences>;
}) {
  const [viewMode, setViewMode] = useState<'graph' | 'focus'>('focus');
  const [mapDisplayMode, setMapDisplayMode] = useState<'canvas' | 'chains'>('canvas');
  const [mapRelationFilter, setMapRelationFilter] = useState<MapRelationFilter>('all');
  const [drilledGoalId, setDrilledGoalId] = useState<string | null>(null);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [hoveredGoalId, setHoveredGoalId] = useState<string | null>(null);
  const [selectedRelationId, setSelectedRelationId] = useState<string | null>(null);
  const [showCrossEdges, setShowCrossEdges] = useState(false);
  const [draftPos, setDraftPos] = useState<{ readonly x: number; readonly y: number } | null>(null);
  const [draftPrerequisiteId, setDraftPrerequisiteId] = useState<string | undefined>(undefined);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [createModalPrereqId, setCreateModalPrereqId] = useState<string | undefined>(undefined);
  const [showSettingsPanel, setShowSettingsPanel] = useState(false);
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTabId>('general');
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
  const {
    preferences,
    toggleShowBlockCheckboxes,
    setFocusBackdrop,
    setScreenBackground,
    setExerciseWatchStyle,
    setExerciseAutoStartClock,
    setExerciseLastPresetSec,
    addExercisePreset,
    replaceExercisePreset,
    reorderExercisePreset,
    removeExercisePreset,
    setFocusClockStyle,
    setFocusMode,
    setFocusZenAutoHide,
    setFocusFlipEdition,
    setFocusHourglassEdition,
    setFocusDialEdition,
  } = userPrefs;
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
    connectSubGoals,
    disconnectSubGoals,
    renameSubGoal,
    toggleSubGoal,
    removeSubGoal,
    createRelation,
    deleteRelation,
    recordCycle,
    saveGoalPlan,
    seedStarterGraph,
  } = useRumboData();

  const selectedGoal = useMemo(
    () => snapshot?.goals.find((g) => g.id === selectedGoalId) ?? null,
    [snapshot, selectedGoalId],
  );

  const drilledGoal = useMemo(
    () => snapshot?.goals.find((g) => g.id === drilledGoalId) ?? null,
    [snapshot, drilledGoalId],
  );

  // Pomodoro and Stopwatch can draw their own themed background with its
  // ambient layer. In that case, skip the global ambient layer so it does not
  // keep animating hidden behind the module.
  const activeModuleId = drilledGoal ? resolveGoalModuleId(drilledGoal) : null;
  const activeScreenHasOwnAmbient =
    (activeModuleId === 'focus' && preferences.screenBackground.focus.enabled) ||
    (activeModuleId === 'exercise' && preferences.screenBackground.exercise.enabled);
  const AmbientLayer =
    animationsActive && !activeScreenHasOwnAmbient ? pack.animations.AmbientLayer : undefined;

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

  const highlightedNodeIds = useMemo(() => {
    if (!snapshot || mapRelationFilter === 'all') return null;
    const ids = new Set<string>();
    for (const rel of snapshot.relations) {
      if (rel.kind !== mapRelationFilter) continue;
      ids.add(rel.fromId);
      ids.add(rel.toId);
    }
    return ids;
  }, [snapshot, mapRelationFilter]);

  const nodes = useMemo<Node<TechTileData>[]>(() => {
    if (!snapshot || !layout) return [];
    return snapshot.goals.map((goal) => {
      const pos = layout.goalPositions.get(goal.id) ?? { x: 200, y: 100, tier: 0, branchIndex: 0 };
      const saved = manualPositions[goal.id];
      const dimmed =
        highlightedNodeIds !== null &&
        highlightedNodeIds.size > 0 &&
        !highlightedNodeIds.has(goal.id);
      return {
        id: goal.id,
        type: 'techTile',
        position: saved ? { x: saved.x, y: saved.y } : { x: pos.x, y: pos.y },
        initialWidth: 176,
        initialHeight: 112,
        data: {
          goal,
          signals: snapshot.derivedSignals[goal.id],
          dimmed,
          selectedTile: selectedGoalId === goal.id,
          pack,
        },
      };
    });
  }, [snapshot, layout, manualPositions, highlightedNodeIds, selectedGoalId, pack]);

  const edges = useMemo<Edge[]>(() => {
    if (!snapshot || !layout) return [];
    const flowEdges: Edge[] = [];
    for (const rel of snapshot.relations) {
      if (mapRelationFilter !== 'all' && rel.kind !== mapRelationFilter) {
        continue;
      }

      const fromPos = layout.goalPositions.get(rel.fromId);
      const toPos = layout.goalPositions.get(rel.toId);
      const fromGoal = goalById.get(rel.fromId);
      const isSelectedEdge = selectedRelationId === rel.id;
      const connectedToFocus =
        isSelectedEdge ||
        (activeFocusId !== null && (rel.fromId === activeFocusId || rel.toId === activeFocusId));
      const dimmedByFocus = activeFocusId !== null && !connectedToFocus;

      // Anti-Obsidian rule: in 'all' mode, cross-branch edges (supports / competes_with)
      // only show when focusing a connected node, selecting the edge, or toggling them on.
      if (
        mapRelationFilter === 'all' &&
        rel.kind !== 'requires' &&
        !showCrossEdges &&
        !connectedToFocus
      ) {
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
    mapRelationFilter,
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

  const openCreateModal = useCallback((prerequisiteGoalId?: string) => {
    setCreateModalPrereqId(prerequisiteGoalId);
    setCreateModalOpen(true);
    setSelectedRelationId(null);
    setPendingConn(null);
    setShowSettingsPanel(false);
    setSelectedGoalId(null);
  }, []);

  const openInlineDraft = (prerequisiteGoalId?: string) => {
    setViewMode('graph');
    setMapDisplayMode('canvas');
    setDrilledGoalId(null);
    setDraftPrerequisiteId(prerequisiteGoalId);
    setSelectedRelationId(null);
    setPendingConn(null);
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

  useShortcutScope('graph', !drilledGoal);

  useShortcutCommand('global.openSettings', () => {
    setSettingsInitialTab('general');
    setShowThemesGallery(false);
    setShowSettingsPanel((prev) => !prev);
  });

  useShortcutCommand('global.openWorlds', () => {
    setShowSettingsPanel(false);
    setShowThemesGallery((prev) => !prev);
  });

  useShortcutCommand(
    'global.backToMap',
    () => {
      setDrilledGoalId(null);
    },
    Boolean(drilledGoal),
  );

  useShortcutCommand('graph.toggleView', () => {
    setViewMode((prev) => (prev === 'graph' ? 'focus' : 'graph'));
    setSelectedRelationId(null);
    setPendingConn(null);
  });

  useShortcutCommand('graph.newGoal', () => {
    openCreateModal();
  });

  const settingsTitle = useShortcutTitle('Configuración', 'global.openSettings');
  const toggleViewTitle = useShortcutTitle('Cambiar vista', 'graph.toggleView');
  const newGoalTitle = useShortcutTitle('Nueva meta', 'graph.newGoal');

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
      return (
        g.status === 'at_risk' ||
        (sig?.inheritedRiskFrom.length ?? 0) > 0 ||
        (sig?.activeConflicts.length ?? 0) > 0
      );
    }).length;
  }, [snapshot]);

  const moduleBackLabel = viewMode === 'focus' ? 'Inicio' : 'Mapa';

  return (
    <div className="relative h-screen w-screen overflow-hidden" style={{ backgroundColor: 'var(--bg-canvas)' }}>
      {/* Theme Pack Background Layer */}
      <ThemeBackdrop pack={pack} className="z-0" />

      {/* Separable Theme Pack Ambient Animation Layer */}
      {AmbientLayer && <AmbientLayer />}

      {/* Main View: Focused Level-2 Goal Module OR Global Graph OR Cycle Focus */}
      {drilledGoal && snapshot ? (
        resolveGoalModuleId(drilledGoal) === 'exercise' ? (
          <ExerciseModuleView
            goal={drilledGoal}
            snapshot={snapshot}
            cycles={cycles}
            pack={pack}
            animationsActive={animationsActive}
            preferences={preferences}
            busy={busy}
            backLabel={moduleBackLabel}
            onBack={() => setDrilledGoalId(null)}
            onOpenSettings={(tab = 'exercise') => {
              setSettingsInitialTab(tab);
              setShowSettingsPanel(true);
            }}
            onNavigateGoal={(goalId) => setDrilledGoalId(goalId)}
            onCreateGoal={createGoal}
            onCreateRelation={createRelation}
            onDeleteRelation={deleteRelation}
            onRecordCycle={recordCycle}
            onSaveGoalPlan={saveGoalPlan}
            onSelectLastPreset={setExerciseLastPresetSec}
            onAddExercisePreset={addExercisePreset}
            onReplaceExercisePreset={replaceExercisePreset}
            onRemoveExercisePreset={removeExercisePreset}
            onReorderExercisePreset={reorderExercisePreset}
          />
        ) : resolveGoalModuleId(drilledGoal) === 'focus' ? (
          <FocusModuleView
            goal={drilledGoal}
            snapshot={snapshot}
            pack={pack}
            animationsActive={animationsActive}
            preferences={preferences}
            busy={busy}
            backLabel={moduleBackLabel}
            onBack={() => setDrilledGoalId(null)}
            onNavigateGoal={(goalId) => setDrilledGoalId(goalId)}
            onCreateGoal={createGoal}
            onCreateRelation={createRelation}
            onDeleteRelation={deleteRelation}
            onAddSubGoal={addSubGoal}
            onToggleSubGoal={toggleSubGoal}
            onSetFocusClockStyle={setFocusClockStyle}
            onSetFocusMode={setFocusMode}
            onSetFocusZenAutoHide={setFocusZenAutoHide}
            onSetFocusFlipEdition={setFocusFlipEdition}
            onSetFocusHourglassEdition={setFocusHourglassEdition}
            onSetFocusDialEdition={setFocusDialEdition}
          />
        ) : (
          <GoalWorkspaceView
            goal={drilledGoal}
            snapshot={snapshot}
            cycles={cycles}
            pack={pack}
            showBlockCheckboxes={preferences.showBlockCheckboxes}
            focusBackdrop={preferences.focusBackdrop}
            busy={busy}
            backLabel={moduleBackLabel}
            onBack={() => setDrilledGoalId(null)}
            onChangeFocusBackdrop={setFocusBackdrop}
            onNavigateGoal={(goalId) => setDrilledGoalId(goalId)}
            onCreateGoal={createGoal}
            onCreateRelation={createRelation}
            onDeleteRelation={deleteRelation}
            onUpdateDetails={updateGoalDetails}
            onUpdateStatus={updateGoalStatus}
            onAddSubGoal={addSubGoal}
            onConnectSubGoals={connectSubGoals}
            onDisconnectSubGoals={disconnectSubGoals}
            onRenameSubGoal={renameSubGoal}
            onToggleSubGoal={toggleSubGoal}
            onRemoveSubGoal={removeSubGoal}
            onRecordCycle={recordCycle}
            onSaveGoalPlan={saveGoalPlan}
          />
        )
      ) : viewMode === 'graph' ? (
        mapDisplayMode === 'chains' && snapshot ? (
          <RelationalMapView
            snapshot={snapshot}
            pack={pack}
            filter={mapRelationFilter}
            onOpenWorkspace={(goalId) => {
              setDrilledGoalId(goalId);
              setSelectedGoalId(null);
            }}
            onSelectGoal={(goalId) => setSelectedGoalId(goalId)}
            onCreateGoal={(prereqId) => openCreateModal(prereqId)}
          />
        ) : (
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
                setShowSettingsPanel(false);
              }}
              onNodeDoubleClick={(_, node) => {
                if (node.id === '__draft-goal__') return;
                setDraftPos(null);
                setDrilledGoalId(node.id);
                setSelectedGoalId(null);
                setSelectedRelationId(null);
                setPendingConn(null);
                setShowSettingsPanel(false);
              }}
              onEdgeClick={(_, edge) => {
                setDraftPos(null);
                setSelectedRelationId(edge.id);
                setSelectedGoalId(null);
                setPendingConn(null);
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
                  setShowSettingsPanel(false);
                  return;
                }
                setDraftPos(null);
                setDraftPrerequisiteId(undefined);
                setSelectedGoalId(null);
                setSelectedRelationId(null);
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
        )
      ) : (
        snapshot && (
          <CycleFocusView
            snapshot={snapshot}
            cycles={cycles}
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
            onUpdateDetails={updateGoalDetails}
            onToggleSubGoal={toggleSubGoal}
            onRecordCycle={recordCycle}
            onCreateRelation={createRelation}
            onCreateGoal={() => openCreateModal()}
            onSwitchToMap={() => setViewMode('graph')}
            onSeedStarterGraph={seedStarterGraph}
          />
        )
      )}

      {/* Top-Center View Switcher: Inicio (Primary) vs Mapa (Strategic) */}
      {!drilledGoal && (
        <div className="hud-pill fixed top-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-0.5 p-1">
          <button
            type="button"
            title={toggleViewTitle}
            onClick={() => {
              setViewMode('focus');
              setSelectedRelationId(null);
              setPendingConn(null);
            }}
            className={`ui-segmented-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs ${
              viewMode === 'focus' ? 'is-active' : ''
            }`}
          >
            <Home className="h-3.5 w-3.5" />
            Inicio
          </button>
          <button
            type="button"
            title={toggleViewTitle}
            onClick={() => {
              setViewMode('graph');
              setSelectedRelationId(null);
            }}
            className={`ui-segmented-btn inline-flex items-center gap-1.5 px-3 py-1.5 text-xs ${
              viewMode === 'graph' ? 'is-active' : ''
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            Mapa
            {alertCount > 0 && (
              <span
                className="ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold"
                style={{
                  backgroundColor: 'var(--status-risk-bg)',
                  color: 'var(--status-risk)',
                }}
                title={`${alertCount} meta(s) con riesgo o conflicto activo`}
              >
                {alertCount}
              </span>
            )}
          </button>
        </div>
      )}

      {/* Top-Right Settings (aligned inside module topbars) */}
      <button
        type="button"
        onClick={() => {
          setSettingsInitialTab('general');
          setShowSettingsPanel((prev) => !prev);
        }}
        title={settingsTitle}
        aria-label="Configuración"
        className={`fixed top-2.5 right-4 z-[45] inline-flex h-9 w-9 items-center justify-center rounded-[6px] transition-colors ${
          showSettingsPanel ? 'ui-btn-primary' : 'hud-pill ui-btn-ghost'
        }`}
      >
        <Settings className="h-4 w-4" />
      </button>

      {/* Obsidian-Style Global Settings Modal */}
      <SettingsModal
        open={showSettingsPanel}
        initialTab={settingsInitialTab}
        preferences={preferences}
        pack={pack}
        packs={packs}
        animationsEnabled={animationsEnabled}
        colorMode={colorMode}
        nightAvailable={nightAvailable}
        onClose={() => setShowSettingsPanel(false)}
        onOpenThemesGallery={() => {
          setShowSettingsPanel(false);
          setShowThemesGallery(true);
        }}
        onToggleBlockCheckboxes={toggleShowBlockCheckboxes}
        onChangeFocusBackdrop={setFocusBackdrop}
        onChangeScreenBackground={setScreenBackground}
        onSelectPack={selectPack}
        onToggleAnimations={toggleAnimations}
        onToggleColorMode={toggleColorMode}
        onSelectWatchStyle={setExerciseWatchStyle}
        onToggleAutoStartClock={setExerciseAutoStartClock}
        onAddExercisePreset={addExercisePreset}
        onRemoveExercisePreset={removeExercisePreset}
        onSetFocusClockStyle={setFocusClockStyle}
        onSetFocusMode={setFocusMode}
        onSetFocusZenAutoHide={setFocusZenAutoHide}
        onSetFocusFlipEdition={setFocusFlipEdition}
        onSetFocusHourglassEdition={setFocusHourglassEdition}
        onSetFocusDialEdition={setFocusDialEdition}
      />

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
          className="fixed top-16 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-[6px] px-4 py-2.5 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--status-conflict-bg)',
            color: 'var(--status-conflict)',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="ui-btn-ghost inline-flex items-center gap-1 px-2 py-1 text-xs"
            style={{ color: 'var(--status-conflict)' }}
          >
            <RefreshCw className="h-3 w-3" />
            Reintentar
          </button>
        </div>
      )}

      {/* Bottom Floating Strategic Dock (Mapa only) */}
      {!drilledGoal && viewMode === 'graph' && !pendingConn && !selectedRelation && (
        <div className="hud-pill fixed bottom-5 left-1/2 z-30 flex max-w-[95vw] -translate-x-1/2 flex-wrap items-center justify-center gap-2 p-1.5">
          <button
            type="button"
            title={newGoalTitle}
            onClick={() => openCreateModal()}
            className="ui-btn-primary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva meta
          </button>

          {/* Canvas vs Structured Chains toggle */}
          <div className="ui-segmented">
            <button
              type="button"
              onClick={() => setMapDisplayMode('canvas')}
              className={`ui-segmented-btn inline-flex items-center gap-1 ${
                mapDisplayMode === 'canvas' ? 'is-active' : ''
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              Canvas
            </button>
            <button
              type="button"
              onClick={() => setMapDisplayMode('chains')}
              className={`ui-segmented-btn inline-flex items-center gap-1 ${
                mapDisplayMode === 'chains' ? 'is-active' : ''
              }`}
            >
              <ListTree className="h-3.5 w-3.5" />
              Cadenas
            </button>
          </div>

          {/* Strategic reading filter */}
          <div className="ui-segmented hidden sm:inline-flex">
            {(
              [
                { id: 'all', label: 'Todo' },
                { id: 'requires', label: 'Dependencias' },
                { id: 'competes_with', label: 'Conflictos' },
                { id: 'supports', label: 'Sinergias' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setMapRelationFilter(opt.id)}
                className={`ui-segmented-btn ${
                  mapRelationFilter === opt.id ? 'is-active' : ''
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {mapDisplayMode === 'canvas' && mapRelationFilter === 'all' && (
            <button
              type="button"
              onClick={() => setShowCrossEdges((prev) => !prev)}
              title="Mostrar u ocultar todas las conexiones de aporte y conflicto en el canvas"
              className={`hidden items-center gap-1.5 rounded-[5px] px-2.5 py-1.5 text-[11px] font-medium transition-colors md:inline-flex ${
                showCrossEdges ? 'ui-btn-secondary' : 'ui-btn-ghost'
              }`}
            >
              Ver cruces
            </button>
          )}

          {mapDisplayMode === 'canvas' && hasCustomPositions && (
            <button
              type="button"
              onClick={handleResetLayout}
              title="Reordenar tarjetas automáticamente"
              className="ui-btn-secondary inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              Ordenar
            </button>
          )}
        </div>
      )}

      {/* Direct Edge Editor / Deleter on Canvas Click */}
      {!drilledGoal && viewMode === 'graph' && selectedRelation && !pendingConn && (
        <div className="rumbo-panel fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center gap-2 px-3.5 py-2.5 text-xs">
          <span className="font-semibold">
            {goalById.get(selectedRelation.fromId)?.title} →{' '}
            {goalById.get(selectedRelation.toId)?.title}
          </span>
          <button
            type="button"
            disabled={busy || selectedRelation.kind === 'requires'}
            onClick={() => void replaceSelectedRelation('requires')}
            className="ui-btn-primary px-2.5 py-1.5 text-xs"
          >
            Requiere
          </button>
          <button
            type="button"
            disabled={busy || selectedRelation.kind === 'supports'}
            onClick={() => void replaceSelectedRelation('supports')}
            className="ui-btn-secondary px-2.5 py-1.5 text-xs"
          >
            Aporta a
          </button>
          <div className="inline-flex items-center gap-1">
            <select
              value={conflictResource}
              onChange={(e) => setConflictResource(e.target.value as FiniteResource)}
              className="ui-input px-2 py-1.5 text-xs font-medium"
            >
              <option value="time">Tiempo</option>
              <option value="energy">Energía</option>
              <option value="money">Dinero</option>
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => void replaceSelectedRelation('competes_with')}
              className="inline-flex items-center gap-1 rounded-[5px] px-2.5 py-1.5 text-xs font-semibold disabled:opacity-50"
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
            className="ui-btn-ghost inline-flex items-center gap-1 px-2.5 py-1.5 text-xs disabled:opacity-50"
            style={{ color: 'var(--status-conflict)' }}
          >
            <Trash2 className="h-3.5 w-3.5" />
            Eliminar
          </button>
          <button
            type="button"
            onClick={() => setSelectedRelationId(null)}
            aria-label="Cerrar editor de conexión"
            className="ui-btn-ghost p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Drag-to-Connect Inline Picker */}
      {pendingConn && (
        <div className="rumbo-panel fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center gap-2 px-3.5 py-2.5 text-xs">
          <span className="font-semibold">
            {goalById.get(pendingConn.fromId)?.title} → {goalById.get(pendingConn.toId)?.title}:
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void confirmConnection('requires')}
            className="ui-btn-primary px-3 py-1.5 text-xs"
          >
            Requiere
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void confirmConnection('supports')}
            className="ui-btn-secondary px-3 py-1.5 text-xs"
          >
            Aporta a
          </button>
          <div className="inline-flex items-center gap-1">
            <select
              value={conflictResource}
              onChange={(e) => setConflictResource(e.target.value as FiniteResource)}
              className="ui-input px-2 py-1.5 text-xs font-medium"
            >
              <option value="time">Tiempo</option>
              <option value="energy">Energía</option>
              <option value="money">Dinero</option>
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() => void confirmConnection('competes_with')}
              className="inline-flex items-center gap-1 rounded-[5px] px-3 py-1.5 text-xs font-semibold"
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
            className="ui-btn-ghost p-1"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Empty Tree Welcome Overlay (Canvas mode only) */}
      {!loading &&
        viewMode === 'graph' &&
        mapDisplayMode === 'canvas' &&
        !drilledGoal &&
        snapshot &&
        snapshot.goals.length === 0 &&
        !draftPos && (
        <div className="pointer-events-none fixed inset-0 z-20 grid place-items-center p-4">
          <div className="rumbo-panel pointer-events-auto max-w-sm space-y-4 p-6 text-center">
            <div
              className="mx-auto grid h-12 w-12 place-items-center rounded-2xl"
              style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
            >
              <Sparkles className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold">Tu mapa estratégico</h1>
              <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                Empieza con tu primera meta o carga una red de ejemplo para ver dependencias y conflictos.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => openCreateModal()}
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
                {busy ? 'Cargando...' : 'Cargar red de ejemplo'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Progressive Create Goal Modal */}
      {snapshot && (
        <QuickCreateGoalModal
          open={createModalOpen}
          existingGoals={snapshot.goals}
          busy={busy}
          initialPrerequisiteId={createModalPrereqId}
          onClose={() => {
            setCreateModalOpen(false);
            setCreateModalPrereqId(undefined);
          }}
          onCreateGoal={createGoal}
          onCreateRelation={createRelation}
        />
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
          onCreateDependentGoal={(prereqId) =>
            viewMode === 'graph' && mapDisplayMode === 'canvas'
              ? openInlineDraft(prereqId)
              : openCreateModal(prereqId)
          }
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
  const userPrefs = useUserPreferences();

  return (
    <ShortcutProvider
      overrides={userPrefs.preferences.shortcutOverrides}
      onSetBinding={userPrefs.setShortcutBinding}
      onResetBinding={userPrefs.resetShortcutBinding}
      onResetAllBindings={userPrefs.resetAllShortcuts}
    >
      <ReactFlowProvider>
        <TechTreeCanvasApp userPrefs={userPrefs} />
      </ReactFlowProvider>
    </ShortcutProvider>
  );
}
