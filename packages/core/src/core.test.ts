import { describe, expect, it } from 'vitest';
import {
  CADENCE_PRESETS,
  InMemoryRumboRepository,
  addGoalSubGoal,
  addRelation,
  buildGoal,
  computeDerivedSignals,
  connectGoalSubGoals,
  connectGoals,
  createGoal,
  disconnectGoalSubGoals,
  getFocusGoals,
  getGraphSnapshot,
  normalizeCadence,
  recordCycle,
  recordGoalCycle,
  removeGoalSubGoal,
  toggleGoalSubGoal,
  updateGoalStatus,
  type Goal,
  type Relation,
} from './index.js';

const sampleGoals: Goal[] = [
  {
    id: 'budget',
    title: 'Control monthly budget',
    kind: 'recurring',
    status: 'at_risk',
    cadence: CADENCE_PRESETS.monthly,
    tagIds: ['tag-finance'],
    subGoals: [],
  },
  {
    id: 'ibkr',
    title: 'Invest $200 in IBKR',
    kind: 'recurring',
    status: 'active',
    cadence: CADENCE_PRESETS.monthly,
    tagIds: ['tag-finance'],
    subGoals: [],
  },
  {
    id: 'freedom',
    title: '12-month expense portfolio',
    kind: 'finite',
    status: 'blocked',
    tagIds: ['tag-finance'],
    subGoals: [],
  },
  {
    id: 'sleep',
    title: 'Sleep 7.5 hours',
    kind: 'recurring',
    status: 'active',
    cadence: CADENCE_PRESETS.weekly,
    targetCount: 5,
    tagIds: ['tag-health'],
    subGoals: [],
  },
  {
    id: 'study',
    title: 'Technical certification',
    kind: 'finite',
    status: 'active',
    tagIds: ['tag-study'],
    subGoals: [],
  },
  {
    id: 'cook',
    title: 'Cook at home',
    kind: 'recurring',
    status: 'paused',
    cadence: CADENCE_PRESETS.weekly,
    tagIds: ['tag-health', 'tag-finance'],
    subGoals: [],
  },
];

describe('Domain: Goal graph invariants (DAG)', () => {
  it('allows valid requires chains and rejects direct or transitive cycles', () => {
    const r1 = addRelation(sampleGoals, [], {
      id: 'rel-1',
      fromId: 'budget',
      toId: 'ibkr',
      kind: 'requires',
    });
    expect(r1.ok).toBe(true);
    if (!r1.ok) return;

    const r2 = addRelation(sampleGoals, r1.value, {
      id: 'rel-2',
      fromId: 'ibkr',
      toId: 'freedom',
      kind: 'requires',
    });
    expect(r2.ok).toBe(true);
    if (!r2.ok) return;

    const cycle = addRelation(sampleGoals, r2.value, {
      id: 'rel-3',
      fromId: 'freedom',
      toId: 'budget',
      kind: 'requires',
    });
    expect(cycle.ok).toBe(false);
  });

  it('allows synergy (supports) relations without blocking cycles', () => {
    const base: Relation[] = [
      { id: 'r1', fromId: 'budget', toId: 'ibkr', kind: 'requires' },
    ];
    const synergy = addRelation(sampleGoals, base, {
      id: 'r2',
      fromId: 'ibkr',
      toId: 'budget',
      kind: 'supports',
    });
    expect(synergy.ok).toBe(true);
  });

  it('rejects self-loops', () => {
    const res = addRelation(sampleGoals, [], {
      id: 'r-self',
      fromId: 'ibkr',
      toId: 'ibkr',
      kind: 'requires',
    });
    expect(res.ok).toBe(false);
  });
});

describe('Domain: Derived signals & focus view', () => {
  it('propagates inherited risk transitively without mutating child own status', () => {
    const relations: Relation[] = [
      { id: 'r1', fromId: 'budget', toId: 'ibkr', kind: 'requires' },
      { id: 'r2', fromId: 'ibkr', toId: 'freedom', kind: 'requires' },
    ];

    const signals = computeDerivedSignals(sampleGoals, relations);
    const ibkrGoal = sampleGoals.find((g) => g.id === 'ibkr')!;

    expect(ibkrGoal.status).toBe('active');
    expect(signals.get('ibkr')?.inheritedRiskFrom).toEqual(['budget']);
    expect(signals.get('freedom')?.inheritedRiskFrom).toEqual(['budget']);
  });

  it('detects active resource conflicts only when both goals are active', () => {
    const relations: Relation[] = [
      {
        id: 'c1',
        fromId: 'sleep',
        toId: 'study',
        kind: 'competes_with',
        sharedResource: 'time',
      },
      {
        id: 'c2',
        fromId: 'cook',
        toId: 'study',
        kind: 'competes_with',
        sharedResource: 'time',
      },
    ];

    const signals = computeDerivedSignals(sampleGoals, relations);
    expect(signals.get('sleep')?.activeConflicts).toEqual([
      { otherGoalId: 'study', sharedResource: 'time' },
    ]);
    expect(signals.get('cook')?.activeConflicts).toEqual([]);
  });

  it('filters focus view to only active and at_risk goals', () => {
    const focusIds = getFocusGoals(sampleGoals).map((g) => g.id);
    expect(focusIds).toEqual(['budget', 'ibkr', 'sleep', 'study']);
  });
});

describe('Domain: Cycle logging & blameless diagnosis', () => {
  const ibkr = sampleGoals.find((g) => g.id === 'ibkr')!;
  const study = sampleGoals.find((g) => g.id === 'study')!;

  it('requires user-confirmed diagnosis when a cycle is missed', () => {
    const missingDiag = recordCycle(ibkr, {
      id: 'log-1',
      period: '2026-12',
      outcome: 'missed',
    });
    expect(missingDiag.ok).toBe(false);

    const validDiag = recordCycle(ibkr, {
      id: 'log-2',
      period: '2026-12',
      outcome: 'missed',
      diagnosis: {
        cause: 'blocked_by_goal',
        blockingGoalId: 'budget',
        actionTaken: 'recalibrate',
      },
    });
    expect(validDiag.ok).toBe(true);
  });

  it('supports partial outcomes without forcing a diagnosis', () => {
    const partial = recordCycle(ibkr, {
      id: 'log-3',
      period: '2026-12',
      outcome: 'partial',
      progressCount: 50,
    });
    expect(partial.ok).toBe(true);
  });

  it('rejects cycle logs on finite goals', () => {
    const res = recordCycle(study, {
      id: 'log-4',
      period: '2026-W51',
      outcome: 'completed',
    });
    expect(res.ok).toBe(false);
  });
});

describe('Application: Use cases via InMemoryRumboRepository', () => {
  it('creates goals, links blockers from real diagnosis, and computes live graph snapshot', async () => {
    const repo = new InMemoryRumboRepository();

    const g1 = await createGoal(repo, {
      id: 'budget',
      kind: 'recurring',
      title: 'Control monthly budget',
      cadence: 'monthly',
      tagIds: ['tag-finance'],
    });
    expect(g1.ok).toBe(true);

    // Day 1: IBKR created standalone (progressive graph building)
    const g2 = await createGoal(repo, {
      id: 'ibkr',
      kind: 'recurring',
      title: 'Invest $200 in IBKR',
      cadence: 'monthly',
      tagIds: ['tag-finance'],
    });
    expect(g2.ok).toBe(true);

    // Month 1 slips: user diagnoses blocked_by_goal and chooses link_blocker
    const cycleRes = await recordGoalCycle(repo, {
      id: 'log-2026-12',
      goalId: 'ibkr',
      period: '2026-12',
      outcome: 'missed',
      diagnosis: {
        cause: 'blocked_by_goal',
        blockingGoalId: 'budget',
        actionTaken: 'link_blocker',
      },
    });
    expect(cycleRes.ok).toBe(true);
    if (!cycleRes.ok) return;
    expect(cycleRes.value.linkedRelation?.fromId).toBe('budget');
    expect(cycleRes.value.linkedRelation?.toId).toBe('ibkr');

    // Marking budget at_risk propagates inherited risk to ibkr without changing ibkr's own status
    const statusRes = await updateGoalStatus(repo, 'budget', 'at_risk');
    expect(statusRes.ok).toBe(true);

    const snapshot = await getGraphSnapshot(repo);
    expect(snapshot.derivedSignals.get('ibkr')?.inheritedRiskFrom).toEqual(['budget']);
    expect(snapshot.goals.find((g) => g.id === 'ibkr')?.status).toBe('active');
  });

  it('prevents marking a recurring goal as completed via updateGoalStatus', async () => {
    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'train',
      kind: 'recurring',
      title: 'Strength training',
      cadence: 'weekly',
      targetCount: 4,
    });

    const bad = await updateGoalStatus(repo, 'train', 'completed');
    expect(bad.ok).toBe(false);
  });

  it('rejects creating a cycle through connectGoals use case', async () => {
    const repo = new InMemoryRumboRepository();
    await createGoal(repo, { id: 'a', kind: 'finite', title: 'Goal A' });
    await createGoal(repo, {
      id: 'b',
      kind: 'finite',
      title: 'Goal B',
      prerequisiteGoalId: 'a',
    });

    const cycle = await connectGoals(repo, {
      id: 'rel-cycle',
      fromId: 'b',
      toId: 'a',
      kind: 'requires',
    });
    expect(cycle.ok).toBe(false);
  });

  it('normalizes preset and custom cadences and rejects invalid intervals', () => {
    expect(normalizeCadence('weekly')).toEqual({ ok: true, value: { every: 1, unit: 'weeks' } });
    expect(normalizeCadence('quarterly')).toEqual({ ok: true, value: { every: 3, unit: 'months' } });
    expect(normalizeCadence('annual')).toEqual({ ok: true, value: { every: 1, unit: 'years' } });
    expect(normalizeCadence({ every: 2, unit: 'weeks' })).toEqual({
      ok: true,
      value: { every: 2, unit: 'weeks' },
    });

    expect(normalizeCadence({ every: 0, unit: 'days' }).ok).toBe(false);
    expect(normalizeCadence({ every: 1.5, unit: 'months' }).ok).toBe(false);

    const marathon = buildGoal({
      id: 'marathon',
      kind: 'recurring',
      title: 'Run annual marathon',
      cadence: 'annual',
    });
    expect(marathon.ok).toBe(true);
    if (marathon.ok && marathon.value.kind === 'recurring') {
      expect(marathon.value.cadence).toEqual({ every: 1, unit: 'years' });
    }
  });

  it('manages internal A -> B sub-goals inside a Goal without polluting global graph', async () => {
    const repo = new InMemoryRumboRepository();
    const created = await createGoal(repo, {
      id: 'half-marathon',
      kind: 'finite',
      title: 'Run 21K',
      subGoals: [{ id: 'sg-1', title: 'Run 5K' }],
    });
    expect(created.ok).toBe(true);

    const added = await addGoalSubGoal(repo, 'half-marathon', {
      id: 'sg-2',
      title: 'Run 10K',
    });
    expect(added.ok).toBe(true);
    if (added.ok) {
      expect(added.value.subGoals).toHaveLength(2);
    }

    const toggled = await toggleGoalSubGoal(repo, 'half-marathon', 'sg-1');
    expect(toggled.ok).toBe(true);
    if (toggled.ok) {
      expect(toggled.value.subGoals[0]?.done).toBe(true);
    }

    const removed = await removeGoalSubGoal(repo, 'half-marathon', 'sg-2');
    expect(removed.ok).toBe(true);
    if (removed.ok) {
      expect(removed.value.subGoals).toHaveLength(1);
    }

    const emptyErr = await addGoalSubGoal(repo, 'half-marathon', {
      id: 'sg-empty',
      title: '   ',
    });
    expect(emptyErr.ok).toBe(false);
  });

  it('connects internal sub-goals as a DAG, rejects cycles, and cleans dangling refs on delete', async () => {
    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'muscle',
      kind: 'finite',
      title: 'Gain muscle mass',
      subGoals: [
        { id: 'sg-surplus', title: 'Caloric surplus' },
        { id: 'sg-protein', title: '140g protein daily' },
      ],
    });

    const connected = await connectGoalSubGoals(repo, 'muscle', 'sg-surplus', 'sg-protein');
    expect(connected.ok).toBe(true);
    if (connected.ok) {
      expect(connected.value.subGoals.find((s) => s.id === 'sg-protein')?.parentIds).toEqual([
        'sg-surplus',
      ]);
    }

    // Cycle should be rejected
    const cycleErr = await connectGoalSubGoals(repo, 'muscle', 'sg-protein', 'sg-surplus');
    expect(cycleErr.ok).toBe(false);

    // Disconnect works
    const disc = await disconnectGoalSubGoals(repo, 'muscle', 'sg-surplus', 'sg-protein');
    expect(disc.ok).toBe(true);
    if (disc.ok) {
      expect(disc.value.subGoals.find((s) => s.id === 'sg-protein')?.parentIds).toEqual([]);
    }

    // Re-connect and remove parent -> dangling reference cleaned automatically
    await connectGoalSubGoals(repo, 'muscle', 'sg-surplus', 'sg-protein');
    const removed = await removeGoalSubGoal(repo, 'muscle', 'sg-surplus');
    expect(removed.ok).toBe(true);
    if (removed.ok) {
      expect(removed.value.subGoals.find((s) => s.id === 'sg-protein')?.parentIds).toEqual([]);
    }
  });
});
