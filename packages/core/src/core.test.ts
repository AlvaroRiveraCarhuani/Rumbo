import { describe, expect, it } from 'vitest';
import {
  CADENCE_PRESETS,
  InMemoryRumboRepository,
  addGoalBenchmarkEntry,
  addGoalProgressEntry,
  addGoalResource,
  addGoalSubGoal,
  addRelation,
  buildGoal,
  calculateFlowtimeRestMinutes,
  computeDerivedSignals,
  connectGoalSubGoals,
  connectGoals,
  createGoal,
  createGoalBenchmark,
  deleteGoalBenchmark,
  deleteGoalFocusSession,
  disconnectGoalSubGoals,
  getFocusGoals,
  getGoalPeriodPlan,
  getGraphSnapshot,
  getIsoWeekPeriodForDate,
  getPeriodSchedule,
  listGoalBenchmarks,
  listGoalFocusSessions,
  normalizeCadence,
  parseIsoWeekPeriod,
  recordCycle,
  recordGoalCycle,
  recordGoalFocusSession,
  removeGoalBenchmarkEntry,
  removeGoalResource,
  removeGoalSubGoal,
  resolveRestAfterFocusBlock,
  saveGoalPlan,
  toggleGoalPeriodBlock,
  toggleGoalSubGoal,
  updateGoalDetails,
  updateGoalPeriodPlan,
  updateGoalProgressEntry,
  updateGoalResource,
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

  it('updates goal details, deduplicates tags, clears nullable text fields, and rejects empty title', async () => {
    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'exercise',
      kind: 'recurring',
      title: 'Ejercicio',
      cadence: 'weekly',
    });

    const updated = await updateGoalDetails(repo, 'exercise', {
      tagIds: ['tag-health', 'tag-health'],
      commitmentWhy: '  Más energía diaria  ',
      ifThenPlan: 'Pasarlo al día siguiente\nHacer media rutina',
    });
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.value.tagIds).toEqual(['tag-health']);
      expect(updated.value.commitmentWhy).toBe('Más energía diaria');
      expect(updated.value.ifThenPlan).toBe('Pasarlo al día siguiente\nHacer media rutina');
    }

    const cleared = await updateGoalDetails(repo, 'exercise', { ifThenPlan: null });
    expect(cleared.ok).toBe(true);
    if (cleared.ok) {
      expect(cleared.value.ifThenPlan).toBeUndefined();
    }

    const emptyTitle = await updateGoalDetails(repo, 'exercise', { title: '   ' });
    expect(emptyTitle.ok).toBe(false);
  });
});

describe('Domain & Application: Rotating weekly plans, cycle overrides, and resources', () => {
  it('rotates templates 1 -> 2 -> 1 -> 2 sequentially across 53-week ISO year boundaries', async () => {
    // 2026 has 53 ISO weeks: 2026-W52 -> 2026-W53 -> 2027-W01 -> 2027-W02
    expect(parseIsoWeekPeriod('2026-W53')).toBeDefined();
    expect(parseIsoWeekPeriod('2025-W53')).toBeUndefined();
    expect(parseIsoWeekPeriod('2026-W00')).toBeUndefined();

    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'cook',
      kind: 'recurring',
      title: 'Cocinar',
      cadence: 'weekly',
    });

    const saved = await saveGoalPlan(repo, 'cook', {
      rotationMode: 'sequential',
      rotationAnchorPeriod: '2026-W52',
      templates: [
        {
          id: 'menu-1',
          name: 'Menú 1',
          activeDays: ['mon', 'tue', 'wed'],
          blocks: [
            {
              id: 'b-mon-1',
              day: 'mon',
              time: '13:00',
              title: 'Almuerzo',
              items: ['Pollo al horno', 'Arroz'],
            },
          ],
        },
        {
          id: 'menu-2',
          name: 'Menú 2',
          activeDays: ['mon', 'wed'],
          blocks: [
            {
              id: 'b-mon-2',
              day: 'mon',
              time: '13:00',
              title: 'Almuerzo',
              items: ['Lentejas'],
            },
          ],
        },
      ],
    });
    expect(saved.ok).toBe(true);

    const w52 = await getGoalPeriodPlan(repo, 'cook', '2026-W52');
    const w53 = await getGoalPeriodPlan(repo, 'cook', '2026-W53');
    const w01 = await getGoalPeriodPlan(repo, 'cook', '2027-W01');
    const w02 = await getGoalPeriodPlan(repo, 'cook', '2027-W02');

    expect(w52.ok && w52.value.resolvedTemplateId).toBe('menu-1');
    expect(w53.ok && w53.value.resolvedTemplateId).toBe('menu-2');
    expect(w01.ok && w01.value.resolvedTemplateId).toBe('menu-1');
    expect(w02.ok && w02.value.resolvedTemplateId).toBe('menu-2');
  });

  it('supports manual rotation, per-week overrides, template reset, and non-punitive block toggles', async () => {
    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'cook',
      kind: 'recurring',
      title: 'Cocinar',
      cadence: 'weekly',
    });

    await saveGoalPlan(repo, 'cook', {
      rotationMode: 'manual',
      activeTemplateId: 'menu-1',
      templates: [
        {
          id: 'menu-1',
          name: 'Menú 1',
          activeDays: ['mon', 'tue', 'wed'],
          blocks: [
            { id: 'b1', day: 'mon', time: '13:00', title: 'Almuerzo', items: ['Pollo'] },
            { id: 'b2', day: 'wed', time: '13:00', title: 'Almuerzo', items: ['Pescado'] },
          ],
        },
        {
          id: 'plan-b',
          name: 'Semana rápida',
          activeDays: ['flexible'],
          blocks: [
            { id: 'bf', day: 'flexible', title: 'Viandas simples', items: ['Ensalada'] },
          ],
        },
      ],
    });

    // Override template just for 2026-W51
    const overridden = await updateGoalPeriodPlan(repo, 'cook', '2026-W51', {
      templateIdOverride: 'plan-b',
    });
    expect(overridden.ok).toBe(true);
    if (overridden.ok) {
      expect(overridden.value.resolvedTemplateId).toBe('plan-b');
      expect(overridden.value.isTemplateOverridden).toBe(true);
    }

    // Next week keeps manual activeTemplateId ('menu-1')
    const nextWeek = await getGoalPeriodPlan(repo, 'cook', '2026-W52');
    expect(nextWeek.ok && nextWeek.value.resolvedTemplateId).toBe('menu-1');
    expect(nextWeek.ok && nextWeek.value.isTemplateOverridden).toBe(false);

    // Customize blocks only for 2026-W52 and toggle completion without affecting goal.status
    const customized = await updateGoalPeriodPlan(repo, 'cook', '2026-W52', {
      customActiveDays: ['mon'],
      customBlocks: [
        { id: 'b1', day: 'mon', time: '13:30', title: 'Almuerzo', items: ['Pasta'] },
      ],
    });
    expect(customized.ok && customized.value.isCustomizedForPeriod).toBe(true);

    const toggledOn = await toggleGoalPeriodBlock(repo, 'cook', '2026-W52', 'b1');
    expect(toggledOn.ok && toggledOn.value.completedBlockIds).toEqual(['b1']);

    const toggledOff = await toggleGoalPeriodBlock(repo, 'cook', '2026-W52', 'b1');
    expect(toggledOff.ok && toggledOff.value.completedBlockIds).toEqual([]);

    const goalAfter = await repo.findGoalById('cook');
    expect(goalAfter?.status).toBe('active');

    // Reset 2026-W52 back to base template
    const reset = await updateGoalPeriodPlan(repo, 'cook', '2026-W52', {
      resetToTemplate: true,
    });
    expect(reset.ok && reset.value.isCustomizedForPeriod).toBe(false);
    expect(reset.ok && reset.value.blocks).toHaveLength(2);
  });

  it('aggregates daily/weekly schedule only for active and at_risk goals', async () => {
    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'cook',
      kind: 'recurring',
      title: 'Cocinar',
      cadence: 'weekly',
    });
    await createGoal(repo, {
      id: 'paused-goal',
      kind: 'recurring',
      title: 'Leer',
      cadence: 'weekly',
      status: 'paused',
    });
    await saveGoalPlan(repo, 'cook', {
      rotationMode: 'sequential',
      templates: [
        {
          id: 't1',
          name: 'Base',
          activeDays: ['mon'],
          blocks: [{ id: 'b1', day: 'mon', title: 'Almuerzo', items: ['Pollo'] }],
        },
      ],
    });
    await addGoalResource(repo, {
      id: 'res-1',
      goalId: 'cook',
      blockId: 'b1',
      kind: 'note',
      title: 'Tips de cocción',
      content: 'Marinar 30 min',
    });

    const schedule = await getPeriodSchedule(repo, '2026-W52');
    expect(schedule.ok).toBe(true);
    if (schedule.ok) {
      expect(schedule.value.entries.map((e) => e.goal.id)).toEqual(['cook']);
      expect(schedule.value.entries[0]?.plan.blocks).toHaveLength(1);
      expect(schedule.value.entries[0]?.resources).toHaveLength(1);
    }
  });

  it('validates and manages goal resources (note, link, image)', async () => {
    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'exercise',
      kind: 'recurring',
      title: 'Ejercicio',
      cadence: 'weekly',
    });

    const badLink = await addGoalResource(repo, {
      id: 'r-bad',
      goalId: 'exercise',
      kind: 'link',
      title: 'Video',
      url: 'javascript:alert(1)',
    });
    expect(badLink.ok).toBe(false);

    const goodLink = await addGoalResource(repo, {
      id: 'r-yt',
      goalId: 'exercise',
      kind: 'link',
      title: 'Técnica de sentadilla',
      url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });
    expect(goodLink.ok).toBe(true);

    const updated = await updateGoalResource(repo, 'exercise', 'r-yt', {
      blockId: 'mon-block',
      content: 'Revisar postura',
    });
    expect(updated.ok && updated.value.blockId).toBe('mon-block');

    const detached = await updateGoalResource(repo, 'exercise', 'r-yt', {
      blockId: null,
    });
    expect(detached.ok && detached.value.blockId).toBeUndefined();

    const removed = await removeGoalResource(repo, 'exercise', 'r-yt');
    expect(removed.ok && removed.value.id).toBe('r-yt');
  });

  it('updates goal progress entries, preserves invariants, and allows clearing optional fields', async () => {
    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'exercise',
      kind: 'recurring',
      title: 'Ejercicio',
      cadence: 'weekly',
    });

    const added = await addGoalProgressEntry(repo, {
      id: 'prog-1',
      goalId: 'exercise',
      date: '2026-12-19',
      weightKg: 84.5,
      note: 'Primera toma',
    });
    expect(added.ok).toBe(true);

    const updated = await updateGoalProgressEntry(repo, {
      entryId: 'prog-1',
      goalId: 'exercise',
      date: '2026-12-20',
      weightKg: 83.3,
      note: 'Nota corregida',
      photoUrl: '/api/uploads/new.png',
      photoStoragePath: 'new.png',
    });
    expect(updated.ok).toBe(true);
    if (updated.ok) {
      expect(updated.value.date).toBe('2026-12-20');
      expect(updated.value.weightKg).toBe(83.3);
      expect(updated.value.note).toBe('Nota corregida');
      expect(updated.value.photoUrl).toBe('/api/uploads/new.png');
    }

    const clearedPhotoAndNote = await updateGoalProgressEntry(repo, {
      entryId: 'prog-1',
      goalId: 'exercise',
      note: null,
      photoUrl: null,
      photoStoragePath: null,
    });
    expect(clearedPhotoAndNote.ok).toBe(true);
    if (clearedPhotoAndNote.ok) {
      expect(clearedPhotoAndNote.value.note).toBeUndefined();
      expect(clearedPhotoAndNote.value.photoUrl).toBeUndefined();
      expect(clearedPhotoAndNote.value.weightKg).toBe(83.3);
    }

    // Clearing the last remaining field must fail
    const emptyErr = await updateGoalProgressEntry(repo, {
      entryId: 'prog-1',
      goalId: 'exercise',
      weightKg: null,
    });
    expect(emptyErr.ok).toBe(false);
  });

  it('manages key goal benchmarks (PRs/marks) with newest-first sorting and validation', async () => {
    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'exercise',
      kind: 'recurring',
      title: 'Ejercicio',
      cadence: 'weekly',
    });

    const created = await createGoalBenchmark(repo, {
      id: 'bm-bench',
      goalId: 'exercise',
      name: '  Press banca  ',
      unit: 'kg',
      initialEntry: {
        id: 'e-1',
        date: '2026-11-10',
        value: 55,
        reps: 5,
        note: 'Base',
      },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;
    expect(created.value.name).toBe('Press banca');
    expect(created.value.entries).toHaveLength(1);

    const added = await addGoalBenchmarkEntry(repo, {
      id: 'e-2',
      goalId: 'exercise',
      benchmarkId: 'bm-bench',
      date: '2026-12-19',
      value: 62.5,
      reps: 5,
    });
    expect(added.ok).toBe(true);
    if (added.ok) {
      expect(added.value.entries.map((e) => e.id)).toEqual(['e-2', 'e-1']);
    }

    const badVal = await addGoalBenchmarkEntry(repo, {
      id: 'e-bad',
      goalId: 'exercise',
      benchmarkId: 'bm-bench',
      date: '2026-12-20',
      value: 0,
    });
    expect(badVal.ok).toBe(false);

    const afterRemove = await removeGoalBenchmarkEntry(repo, 'exercise', 'bm-bench', 'e-1');
    expect(afterRemove.ok && afterRemove.value.entries.map((e) => e.id)).toEqual(['e-2']);

    const listed = await listGoalBenchmarks(repo, 'exercise');
    expect(listed.ok && listed.value).toHaveLength(1);

    const deleted = await deleteGoalBenchmark(repo, 'exercise', 'bm-bench');
    expect(deleted.ok).toBe(true);

    const listedAfter = await listGoalBenchmarks(repo, 'exercise');
    expect(listedAfter.ok && listedAfter.value).toHaveLength(0);
  });

  it('supports specialized goal modules (exercise) with backwards-compatible generic default', async () => {
    const repo = new InMemoryRumboRepository();

    const created = await createGoal(repo, {
      id: 'workout',
      kind: 'recurring',
      title: 'Ejercicio',
      cadence: 'weekly',
      module: 'exercise',
    });
    expect(created.ok && created.value.goal.module).toBe('exercise');

    const switchedToGeneric = await updateGoalDetails(repo, 'workout', {
      module: 'generic',
    });
    expect(switchedToGeneric.ok && switchedToGeneric.value.module).toBeUndefined();

    const backToExercise = await updateGoalDetails(repo, 'workout', {
      module: 'exercise',
    });
    expect(backToExercise.ok && backToExercise.value.module).toBe('exercise');

    const invalid = await updateGoalDetails(repo, 'workout', {
      module: 'invalid' as unknown as 'exercise',
    });
    expect(invalid.ok).toBe(false);
  });

  it('supports focus module, Pomodoro/Flowtime rest rules, and focus session diagnostics', async () => {
    const repo = new InMemoryRumboRepository();

    const created = await createGoal(repo, {
      id: 'study',
      kind: 'recurring',
      title: 'Estudio profundo',
      cadence: 'weekly',
      module: 'focus',
    });
    expect(created.ok && created.value.goal.module).toBe('focus');

    // Pure rest rules
    expect(calculateFlowtimeRestMinutes(25 * 60)).toBe(5);
    expect(calculateFlowtimeRestMinutes(5 * 60)).toBe(3); // clamped min
    expect(calculateFlowtimeRestMinutes(200 * 60)).toBe(30); // clamped max
    expect(resolveRestAfterFocusBlock('25-5', 1, 1500)).toEqual({ kind: 'short', durationSec: 300 });
    expect(resolveRestAfterFocusBlock('25-5', 4, 1500)).toEqual({ kind: 'long', durationSec: 900 });
    expect(resolveRestAfterFocusBlock('flowtime', 1, 50 * 60)).toEqual({
      kind: 'proportional',
      durationSec: 600,
    });

    const completed = await recordGoalFocusSession(repo, {
      id: 'fs-1',
      goalId: 'study',
      taskTitle: 'Arquitectura Hexagonal',
      mode: '25-5',
      plannedDurationSec: 1500,
      actualDurationSec: 1500,
      estimatedBlocks: 3,
      outcome: 'completed',
      interruptions: [
        { id: 'i1', kind: 'internal', note: 'Revisar nota de pruebas', atSec: 420 },
        { id: 'i2', kind: 'external', note: 'Mensaje del equipo', atSec: 900 },
      ],
      endedAt: '2026-12-22T10:00:00.000Z',
    });
    expect(completed.ok).toBe(true);

    const annulled = await recordGoalFocusSession(repo, {
      id: 'fs-2',
      goalId: 'study',
      taskTitle: 'Arquitectura Hexagonal',
      mode: '25-5',
      plannedDurationSec: 1500,
      actualDurationSec: 600,
      estimatedBlocks: 3,
      outcome: 'annulled',
      annulReason: 'Interrupción externa',
      endedAt: '2026-12-22T11:00:00.000Z',
    });
    expect(annulled.ok).toBe(true);

    const listed = await listGoalFocusSessions(repo, 'study');
    expect(listed.ok).toBe(true);
    if (listed.ok) {
      expect(listed.value.sessions.map((s) => s.id)).toEqual(['fs-2', 'fs-1']);
      expect(listed.value.summary.totalValidBlocks).toBe(1);
      expect(listed.value.summary.totalFocusSeconds).toBe(1500);
      expect(listed.value.summary.totalAnnulledBlocks).toBe(1);
      expect(listed.value.summary.internalInterruptions).toBe(1);
      expect(listed.value.summary.externalInterruptions).toBe(1);
      expect(listed.value.summary.byTask[0]).toMatchObject({
        taskTitle: 'Arquitectura Hexagonal',
        estimatedBlocks: 3,
        completedBlocks: 1,
        annulledBlocks: 1,
      });
    }

    const deleted = await deleteGoalFocusSession(repo, 'study', 'fs-2');
    expect(deleted.ok).toBe(true);
    const afterDelete = await listGoalFocusSessions(repo, 'study');
    expect(afterDelete.ok && afterDelete.value.sessions.length).toBe(1);
  });

  it('aggregates module period activity (focus, progress, cycles, blocks) in getPeriodSchedule', async () => {
    expect(getIsoWeekPeriodForDate('2026-12-22')).toBe('2026-W52');
    expect(getIsoWeekPeriodForDate('2026-12-24T04:00:00.000Z')).toBe('2026-W52');
    expect(getIsoWeekPeriodForDate('2026-12-14')).toBe('2026-W51');
    expect(getIsoWeekPeriodForDate('invalid')).toBeUndefined();

    const repo = new InMemoryRumboRepository();
    await createGoal(repo, {
      id: 'study',
      kind: 'recurring',
      title: 'Estudio',
      cadence: 'weekly',
      module: 'focus',
    });
    await createGoal(repo, {
      id: 'exercise',
      kind: 'recurring',
      title: 'Ejercicio',
      cadence: 'weekly',
      module: 'exercise',
    });

    await recordGoalFocusSession(repo, {
      id: 'fs-w52-1',
      goalId: 'study',
      taskTitle: 'TypeScript',
      mode: '25-5',
      plannedDurationSec: 1500,
      actualDurationSec: 1500,
      outcome: 'completed',
      endedAt: '2026-12-22T15:00:00.000Z',
    });
    await recordGoalFocusSession(repo, {
      id: 'fs-w52-2',
      goalId: 'study',
      taskTitle: 'TypeScript',
      mode: '25-5',
      plannedDurationSec: 1500,
      actualDurationSec: 600,
      outcome: 'annulled',
      annulReason: 'Faltó tiempo',
      endedAt: '2026-12-23T15:00:00.000Z',
    });
    // Out-of-week session should not be counted in 2026-W52
    await recordGoalFocusSession(repo, {
      id: 'fs-w51-1',
      goalId: 'study',
      taskTitle: 'Old week',
      mode: '25-5',
      plannedDurationSec: 1500,
      actualDurationSec: 1500,
      outcome: 'completed',
      endedAt: '2026-12-15T15:00:00.000Z',
    });

    await addGoalProgressEntry(repo, {
      id: 'prog-w52',
      goalId: 'exercise',
      date: '2026-12-23',
      weightKg: 74.2,
    });
    await recordGoalCycle(repo, {
      id: 'cyc-w52-ex',
      goalId: 'exercise',
      period: '2026-W52',
      outcome: 'completed',
    });
    await recordGoalCycle(repo, {
      id: 'cyc-w52-study',
      goalId: 'study',
      period: '2026-W52',
      outcome: 'partial',
      diagnosis: {
        cause: 'resource_shortage',
        missingResource: 'time',
        actionTaken: 'keep',
      },
    });

    const schedule = await getPeriodSchedule(repo, '2026-W52');
    expect(schedule.ok).toBe(true);
    if (schedule.ok) {
      const studyEntry = schedule.value.entries.find((e) => e.goal.id === 'study');
      const exEntry = schedule.value.entries.find((e) => e.goal.id === 'exercise');
      expect(studyEntry?.activity).toEqual({
        focusCompletedBlocks: 1,
        focusTotalSeconds: 1500,
        focusAnnulledBlocks: 1,
        progressEntriesCount: 0,
        completedBlocksCount: 0,
        totalBlocksCount: 0,
        cycleCompletedCount: 0,
        cyclePartialCount: 1,
        cycleMissedCount: 0,
      });
      expect(exEntry?.activity).toEqual({
        focusCompletedBlocks: 0,
        focusTotalSeconds: 0,
        focusAnnulledBlocks: 0,
        progressEntriesCount: 1,
        completedBlocksCount: 0,
        totalBlocksCount: 0,
        cycleCompletedCount: 1,
        cyclePartialCount: 0,
        cycleMissedCount: 0,
      });
    }
  });
});
