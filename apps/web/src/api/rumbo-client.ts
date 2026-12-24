import type {
  CadenceInput,
  CreateSubGoalInput,
  CycleLog,
  CycleOutcome,
  DerivedGoalSignals,
  Diagnosis,
  FiniteResource,
  FocusModeId,
  FocusSession,
  FocusSessionOutcome,
  FocusStatsSummary,
  Goal,
  GoalBenchmark,
  GoalModuleId,
  GoalPlanConfig,
  GoalResource,
  GoalStatus,
  PeriodSchedule,
  ProgressEntry,
  RecordFocusInterruptionInput,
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
  readonly module?: GoalModuleId;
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

  renameSubGoal(
    goalId: string,
    subGoalId: string,
    title: string,
  ): Promise<{ readonly goal: Goal }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/subgoals/${encodeURIComponent(subGoalId)}`,
      { method: 'PATCH', body: JSON.stringify({ title }) },
    );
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

  listGoalProgress(
    goalId: string,
  ): Promise<{ readonly entries: readonly ProgressEntry[] }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/progress`);
  },

  async addGoalProgress(
    goalId: string,
    input: {
      readonly date: string;
      readonly weightKg?: number;
      readonly note?: string;
      readonly photo?: File;
    },
  ): Promise<{ readonly entry: ProgressEntry }> {
    const formData = new FormData();
    formData.append('date', input.date);
    if (input.weightKg !== undefined) {
      formData.append('weightKg', String(input.weightKg));
    }
    if (input.note?.trim()) {
      formData.append('note', input.note.trim());
    }
    if (input.photo) {
      formData.append('file', input.photo);
    }

    const response = await fetch(
      `${API_BASE}/api/goals/${encodeURIComponent(goalId)}/progress`,
      { method: 'POST', body: formData },
    );
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      throw new Error(payload.error ?? `Error HTTP ${response.status}`);
    }
    return payload as { readonly entry: ProgressEntry };
  },

  async updateGoalProgress(
    goalId: string,
    entryId: string,
    input: {
      readonly date?: string;
      readonly weightKg?: number | null;
      readonly note?: string | null;
      readonly photo?: File;
      readonly removePhoto?: boolean;
    },
  ): Promise<{ readonly entry: ProgressEntry }> {
    const formData = new FormData();
    if (input.date !== undefined) {
      formData.append('date', input.date);
    }
    if (input.weightKg !== undefined) {
      formData.append('weightKg', input.weightKg === null ? '' : String(input.weightKg));
    }
    if (input.note !== undefined) {
      formData.append('note', input.note === null ? '' : input.note.trim());
    }
    if (input.photo) {
      formData.append('file', input.photo);
    } else if (input.removePhoto) {
      formData.append('removePhoto', 'true');
    }

    const response = await fetch(
      `${API_BASE}/api/goals/${encodeURIComponent(goalId)}/progress/${encodeURIComponent(entryId)}`,
      { method: 'PATCH', body: formData },
    );
    const payload = (await response.json().catch(() => ({}))) as { error?: string };
    if (!response.ok) {
      throw new Error(payload.error ?? `Error HTTP ${response.status}`);
    }
    return payload as { readonly entry: ProgressEntry };
  },

  removeGoalProgress(
    goalId: string,
    entryId: string,
  ): Promise<{ readonly ok: boolean; readonly entry: ProgressEntry }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/progress/${encodeURIComponent(entryId)}`,
      { method: 'DELETE' },
    );
  },

  listGoalBenchmarks(
    goalId: string,
  ): Promise<{ readonly benchmarks: readonly GoalBenchmark[] }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/benchmarks`);
  },

  createGoalBenchmark(
    goalId: string,
    input: {
      readonly name: string;
      readonly unit?: string;
      readonly initialEntry?: {
        readonly date: string;
        readonly value: number;
        readonly reps?: number;
        readonly note?: string;
      };
    },
  ): Promise<{ readonly benchmark: GoalBenchmark }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/benchmarks`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  addGoalBenchmarkEntry(
    goalId: string,
    benchmarkId: string,
    input: {
      readonly date: string;
      readonly value: number;
      readonly reps?: number;
      readonly note?: string;
    },
  ): Promise<{ readonly benchmark: GoalBenchmark }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/benchmarks/${encodeURIComponent(benchmarkId)}/entries`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  },

  removeGoalBenchmarkEntry(
    goalId: string,
    benchmarkId: string,
    entryId: string,
  ): Promise<{ readonly benchmark: GoalBenchmark }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/benchmarks/${encodeURIComponent(benchmarkId)}/entries/${encodeURIComponent(entryId)}`,
      { method: 'DELETE' },
    );
  },

  deleteGoalBenchmark(
    goalId: string,
    benchmarkId: string,
  ): Promise<{ readonly ok: boolean; readonly benchmark: GoalBenchmark }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/benchmarks/${encodeURIComponent(benchmarkId)}`,
      { method: 'DELETE' },
    );
  },

  listGoalFocusSessions(
    goalId: string,
  ): Promise<{ readonly sessions: readonly FocusSession[]; readonly summary: FocusStatsSummary }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/focus/sessions`);
  },

  recordGoalFocusSession(
    goalId: string,
    input: {
      readonly subGoalId?: string;
      readonly taskTitle: string;
      readonly mode: FocusModeId;
      readonly plannedDurationSec: number;
      readonly actualDurationSec: number;
      readonly estimatedBlocks?: number;
      readonly outcome: FocusSessionOutcome;
      readonly annulReason?: string;
      readonly interruptions?: readonly RecordFocusInterruptionInput[];
      readonly startedAt?: string;
      readonly endedAt?: string;
    },
  ): Promise<{ readonly session: FocusSession }> {
    return requestJson(`/api/goals/${encodeURIComponent(goalId)}/focus/sessions`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  },

  deleteGoalFocusSession(
    goalId: string,
    sessionId: string,
  ): Promise<{ readonly ok: boolean; readonly id: string }> {
    return requestJson(
      `/api/goals/${encodeURIComponent(goalId)}/focus/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
    );
  },
};
