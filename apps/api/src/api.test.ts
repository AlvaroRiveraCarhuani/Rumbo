import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type Database from 'better-sqlite3';
import { createApiApp } from './app.js';
import { createSqliteDatabase } from './db/client.js';
import { DrizzleRumboRepository } from './adapters/drizzle-rumbo-repository.js';

describe('API integration with SQLite + Drizzle adapter', () => {
  let sqlite: Database.Database;
  let app: ReturnType<typeof createApiApp>;

  beforeEach(() => {
    const conn = createSqliteDatabase(':memory:');
    sqlite = conn.sqlite;
    const repo = new DrizzleRumboRepository(conn.db);
    app = createApiApp(repo);
  });

  afterEach(() => {
    sqlite.close();
  });

  it('persists goals, prevents DAG cycles, and computes inherited risk end-to-end', async () => {
    const g1 = await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'budget',
        kind: 'recurring',
        title: 'Control monthly budget',
        cadence: 'monthly',
        tagIds: ['tag-finance'],
      }),
    });
    expect(g1.status).toBe(201);

    const g2 = await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'ibkr',
        kind: 'recurring',
        title: 'Invest $200 in IBKR',
        cadence: 'monthly',
        tagIds: ['tag-finance'],
      }),
    });
    expect(g2.status).toBe(201);

    // Diagnose missed cycle and link budget as prerequisite
    const cycleRes = await app.request('/api/cycles', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        goalId: 'ibkr',
        period: '2026-12',
        outcome: 'missed',
        diagnosis: {
          cause: 'blocked_by_goal',
          blockingGoalId: 'budget',
          actionTaken: 'link_blocker',
        },
      }),
    });
    expect(cycleRes.status).toBe(201);

    // Attempt to close a cycle (ibkr -> budget) must fail with 400
    const cycleAttempt = await app.request('/api/relations', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        fromId: 'ibkr',
        toId: 'budget',
        kind: 'requires',
      }),
    });
    expect(cycleAttempt.status).toBe(400);

    // Mark budget at_risk and verify inherited risk on ibkr in snapshot
    const patchRes = await app.request('/api/goals/budget/status', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'at_risk' }),
    });
    expect(patchRes.status).toBe(200);

    const snapRes = await app.request('/api/snapshot');
    expect(snapRes.status).toBe(200);
    const snap = (await snapRes.json()) as {
      tags: Array<{ id: string }>;
      derivedSignals: Record<string, { inheritedRiskFrom: string[] }>;
    };

    expect(snap.tags.length).toBe(5);
    expect(snap.derivedSignals.ibkr?.inheritedRiskFrom).toEqual(['budget']);
  });

  it('rejects missed cycle without diagnosis', async () => {
    await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'train',
        kind: 'recurring',
        title: 'Train 4x/week',
        cadence: 'weekly',
      }),
    });

    const badCycle = await app.request('/api/cycles', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        goalId: 'train',
        period: '2026-W51',
        outcome: 'missed',
      }),
    });
    expect(badCycle.status).toBe(400);
  });

  it('persists custom cadences and supports sub-goal CRUD endpoints', async () => {
    const createRes = await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'dentist',
        kind: 'recurring',
        title: 'Dental checkup',
        cadence: { every: 6, unit: 'months' },
        subGoals: [{ id: 'sg-book', title: 'Book appointment' }],
      }),
    });
    expect(createRes.status).toBe(201);
    const createdBody = (await createRes.json()) as {
      goal: { cadence: { every: number; unit: string }; subGoals: Array<{ id: string; done: boolean }> };
    };
    expect(createdBody.goal.cadence).toEqual({ every: 6, unit: 'months' });
    expect(createdBody.goal.subGoals).toHaveLength(1);

    const addSubRes = await app.request('/api/goals/dentist/subgoals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'sg-go', title: 'Attend visit' }),
    });
    expect(addSubRes.status).toBe(201);

    const toggleSubRes = await app.request('/api/goals/dentist/subgoals/sg-book/toggle', {
      method: 'PATCH',
    });
    expect(toggleSubRes.status).toBe(200);
    const toggledBody = (await toggleSubRes.json()) as {
      goal: { subGoals: Array<{ id: string; done: boolean }> };
    };
    expect(toggledBody.goal.subGoals.find((s) => s.id === 'sg-book')?.done).toBe(true);

    const delSubRes = await app.request('/api/goals/dentist/subgoals/sg-go', {
      method: 'DELETE',
    });
    expect(delSubRes.status).toBe(200);
    const deletedBody = (await delSubRes.json()) as {
      goal: { subGoals: Array<{ id: string }> };
    };
    expect(deletedBody.goal.subGoals).toHaveLength(1);

    // Connect & disconnect sub-goals via REST
    await app.request('/api/goals/dentist/subgoals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id: 'sg-follow', title: 'Follow-up cleaning' }),
    });
    const connectRes = await app.request('/api/goals/dentist/subgoals/connect', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ fromId: 'sg-book', toId: 'sg-follow' }),
    });
    expect(connectRes.status).toBe(200);
    const connectedBody = (await connectRes.json()) as {
      goal: { subGoals: Array<{ id: string; parentIds: string[] }> };
    };
    expect(connectedBody.goal.subGoals.find((s) => s.id === 'sg-follow')?.parentIds).toEqual([
      'sg-book',
    ]);

    const disconnectRes = await app.request(
      '/api/goals/dentist/subgoals/connect?fromId=sg-book&toId=sg-follow',
      { method: 'DELETE' },
    );
    expect(disconnectRes.status).toBe(200);
    const disconnectedBody = (await disconnectRes.json()) as {
      goal: { subGoals: Array<{ id: string; parentIds: string[] }> };
    };
    expect(disconnectedBody.goal.subGoals.find((s) => s.id === 'sg-follow')?.parentIds).toEqual([]);
  });
});
