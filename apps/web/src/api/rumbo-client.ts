import type {
  CadenceInput,
  CreateSubGoalInput,
  CycleLog,
  CycleOutcome,
  DerivedGoalSignals,
  Diagnosis,
  FiniteResource,
  Goal,
  GoalStatus,
  Relation,
  RelationKind,
  Tag,
} from '@rumbo/core';

export interface SnapshotResponse {
  readonly goals: readonly Goal[];
  readonly relations: readonly Relation[];
  readonly tags: readonly Tag[];
  readonly focusGoals: readonly Goal[];
  readonly derivedSignals: Readonly<Record<string, DerivedGoalSignals>>;
}

export interface CreateGoalPayload {
  readonly kind: 'finite' | 'recurring';
  readonly title: string;
  readonly status?: GoalStatus;
  readonly cadence?: CadenceInput;
  readonly targetCount?: number;
  readonly tagIds?: readonly string[];
  readonly subGoals?: readonly CreateSubGoalInput[];
  readonly clarity?: string;
  readonly commitmentWhy?: string;
  readonly ifThenPlan?: string;
  readonly notes?: string;
  readonly prerequisiteGoalId?: string;
}

export interface CreateRelationPayload {
  readonly fromId: string;
  readonly toId: string;
  readonly kind: RelationKind;
  readonly sharedResource?: FiniteResource;
  readonly note?: string;
}

export interface RecordCyclePayload {
  readonly goalId: string;
  readonly period: string;
  readonly outcome: CycleOutcome;
  readonly progressCount?: number;
  readonly diagnosis?: Diagnosis;
}

const API_BASE = import.meta.env.VITE_API_URL ?? '';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  const payload = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new Error(payload.error ?? `Error HTTP ${response.status}`);
  }
  return payload as T;
}

export const rumboApi = {
  getSnapshot(): Promise<SnapshotResponse> {
    return requestJson<SnapshotResponse>('/api/snapshot');
  },

  listCycles(goalId?: string): Promise<{ readonly logs: readonly CycleLog[] }> {
    const query = goalId ? `?goalId=${encodeURIComponent(goalId)}` : '';
    return requestJson<{ readonly logs: readonly CycleLog[] }>(`/api/cycles${query}`);
  },

  createGoal(body: CreateGoalPayload): Promise<{ readonly goal: Goal; readonly prerequisiteRelation?: Relation }> {
    return requestJson('/api/goals', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  updateGoalStatus(goalId: string, status: GoalStatus): Promise<{ readonly goal: Goal }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },

  addSubGoal(
    goalId: string,
    title: string,
    parentIds?: readonly string[],
  ): Promise<{ readonly goal: Goal }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/subgoals`, {
      method: 'POST',
      body: JSON.stringify({ title, parentIds }),
    });
  },

  connectSubGoals(
    goalId: string,
    fromId: string,
    toId: string,
  ): Promise<{ readonly goal: Goal }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/subgoals/connect`, {
      method: 'POST',
      body: JSON.stringify({ fromId, toId }),
    });
  },

  disconnectSubGoals(
    goalId: string,
    fromId: string,
    toId: string,
  ): Promise<{ readonly goal: Goal }> {
    const query = `fromId=${encodeURIComponent(fromId)}&toId=${encodeURIComponent(toId)}`;
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/subgoals/connect?${query}`, {
      method: 'DELETE',
    });
  },

  toggleSubGoal(goalId: string, subGoalId: string): Promise<{ readonly goal: Goal }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/subgoals/${encodeURIComponent(subGoalId)}/toggle`,
      { method: 'PATCH' },
    );
  },

  removeSubGoal(goalId: string, subGoalId: string): Promise<{ readonly goal: Goal }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/subgoals/${encodeURIComponent(subGoalId)}`,
      { method: 'DELETE' },
    );
  },

  createRelation(body: CreateRelationPayload): Promise<{ readonly relation: Relation }> {
    return requestJson('/api/relations', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  deleteRelation(relationId: string): Promise<{ readonly ok: boolean }> {
    return requestJson(`/api/relations/${encodeURIComponent(relationId)}`, {
      method: 'DELETE',
    });
  },

  recordCycle(body: RecordCyclePayload): Promise<{ readonly log: CycleLog }> {
    return requestJson('/api/cycles', {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },
};
