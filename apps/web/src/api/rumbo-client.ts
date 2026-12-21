import type {
  CadenceInput,
  CreateSubGoalInput,
  CycleLog,
  CycleOutcome,
  DerivedGoalSignals,
  Diagnosis,
  FiniteResource,
  Goal,
  GoalPlanConfig,
  GoalResource,
  GoalStatus,
  PeriodSchedule,
  Relation,
  RelationKind,
  ResolvedPeriodPlan,
  Tag,
  UpdateGoalDetailsPatch,
  UpdateGoalResourcePatch,
  UpdatePeriodPlanPatch,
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

export function resolveApiUrl(path: string): string {
  if (!path) return path;
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${API_BASE}${path}`;
}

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

  updateGoalDetails(goalId: string, patch: UpdateGoalDetailsPatch): Promise<{ readonly goal: Goal }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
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

  saveGoalPlan(goalId: string, config: GoalPlanConfig): Promise<{ readonly goal: Goal }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/plan`, {
      method: 'PUT',
      body: JSON.stringify(config),
    });
  },

  getGoalPeriodPlan(
    goalId: string,
    period: string,
  ): Promise<{ readonly plan: ResolvedPeriodPlan }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/plan?period=${encodeURIComponent(period)}`,
    );
  },

  updateGoalPeriodPlan(
    goalId: string,
    period: string,
    patch: UpdatePeriodPlanPatch,
  ): Promise<{ readonly plan: ResolvedPeriodPlan }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/plan/period`, {
      method: 'PATCH',
      body: JSON.stringify({ period, ...patch }),
    });
  },

  toggleGoalPeriodBlock(
    goalId: string,
    period: string,
    blockId: string,
  ): Promise<{ readonly plan: ResolvedPeriodPlan }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/plan/period/blocks/${encodeURIComponent(blockId)}/toggle`,
      {
        method: 'PATCH',
        body: JSON.stringify({ period }),
      },
    );
  },

  getPeriodSchedule(period: string): Promise<PeriodSchedule> {
    return requestJson(`/api/schedule?period=${encodeURIComponent(period)}`);
  },

  listGoalResources(
    goalId: string,
  ): Promise<{ readonly resources: readonly GoalResource[] }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/resources`);
  },

  addGoalResource(
    goalId: string,
    body: {
      readonly kind: 'note' | 'link';
      readonly title: string;
      readonly content?: string;
      readonly url?: string;
      readonly blockId?: string;
    },
  ): Promise<{ readonly resource: GoalResource }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/resources`, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  },

  async uploadGoalImage(
    goalId: string,
    file: File,
    options?: { readonly title?: string; readonly blockId?: string },
  ): Promise<{ readonly resource: GoalResource }> {
    const formData = new FormData();
    formData.append('file', file);
    if (options?.title?.trim()) {
      formData.append('title', options.title.trim());
    }
    if (options?.blockId?.trim()) {
      formData.append('blockId', options.blockId.trim());
    }

    const response = await fetch(
      `${API_BASE}/api/goals/${encodeURIComponent(goalId)}/resources/image`,
      {
        method: 'POST',
        body: formData,
      },
    );
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      throw new Error(payload.error ?? `Error HTTP ${response.status}`);
    }
    return payload as { readonly resource: GoalResource };
  },

  updateGoalResource(
    goalId: string,
    resourceId: string,
    patch: UpdateGoalResourcePatch,
  ): Promise<{ readonly resource: GoalResource }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/resources/${encodeURIComponent(resourceId)}`,
      {
        method: 'PATCH',
        body: JSON.stringify(patch),
      },
    );
  },

  removeGoalResource(
    goalId: string,
    resourceId: string,
  ): Promise<{ readonly ok: boolean; readonly resource: GoalResource }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/resources/${encodeURIComponent(resourceId)}`,
      { method: 'DELETE' },
    );
  },
};
