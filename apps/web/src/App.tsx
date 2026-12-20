import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import type { Goal } from '@rumbo/core';
import { AppShell, type ActiveTab } from './components/AppShell';
import { getCurrentWeekPeriod, useRumboData } from './hooks/use-rumbo-data';
import { useTheme } from './hooks/use-theme';
import { CreateGoalView } from './views/CreateGoalView';
import { DiagnosisView } from './views/DiagnosisView';
import { FocusWeekView } from './views/FocusWeekView';
import { TechTreeView } from './views/TechTreeView';

export function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('focus');
  const [diagnosisGoalId, setDiagnosisGoalId] = useState<string | undefined>(undefined);

  const { theme, toggleMode, setPalette, setFont } = useTheme();
  const {
    snapshot,
    cycles,
    loading,
    busy,
    error,
    refresh,
    createGoal,
    updateGoalStatus,
    createRelation,
    deleteRelation,
    recordCycle,
    seedStarterGraph,
  } = useRumboData();

  const handleQuickCompleteCycle = async (goal: Goal) => {
    await recordCycle({
      goalId: goal.id,
      period: getCurrentWeekPeriod(),
      outcome: 'completed',
      progressCount: goal.kind === 'recurring' ? goal.targetCount : undefined,
    });
  };

  const handleOpenDiagnosis = (goalId: string) => {
    setDiagnosisGoalId(goalId);
    setActiveTab('diagnosis');
  };

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      theme={theme}
      onToggleMode={toggleMode}
      onSelectPalette={setPalette}
      onSelectFont={setFont}
    >
      {error && (
        <div
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-sm"
          style={{
            backgroundColor: 'var(--status-conflict-bg)',
            borderColor: 'var(--status-conflict)',
            color: 'var(--status-conflict)',
          }}
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold"
            style={{ borderColor: 'var(--status-conflict)' }}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Reintentar
          </button>
        </div>
      )}

      {loading || !snapshot ? (
        <div className="rumbo-card p-8 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
          Cargando tu red de metas...
        </div>
      ) : (
        <>
          {activeTab === 'focus' && (
            <FocusWeekView
              snapshot={snapshot}
              cycles={cycles}
              busy={busy}
              onUpdateStatus={updateGoalStatus}
              onQuickCompleteCycle={handleQuickCompleteCycle}
              onOpenDiagnosis={handleOpenDiagnosis}
              onOpenCreate={() => setActiveTab('create')}
              onSeedStarter={seedStarterGraph}
            />
          )}

          {activeTab === 'create' && (
            <CreateGoalView
              goals={snapshot.goals}
              tags={snapshot.tags}
              busy={busy}
              onCreateGoal={createGoal}
              onCreated={() => setActiveTab('focus')}
            />
          )}

          {activeTab === 'diagnosis' && (
            <DiagnosisView
              goals={snapshot.goals}
              cycles={cycles}
              initialGoalId={diagnosisGoalId}
              busy={busy}
              onRecordCycle={recordCycle}
              onRecorded={() => setActiveTab('focus')}
            />
          )}

          {activeTab === 'tree' && (
            <TechTreeView
              snapshot={snapshot}
              busy={busy}
              onCreateRelation={createRelation}
              onDeleteRelation={deleteRelation}
            />
          )}
        </>
      )}
    </AppShell>
  );
}
