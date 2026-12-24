import { mkdtempSync, rmSync, existsSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type Database from 'better-sqlite3';
import { createApiApp } from './app.js';
import { createSqliteDatabase } from './db/client.js';
import { DrizzleRumboRepository } from './adapters/drizzle-rumbo-repository.js';

describe('API integration with SQLite + Drizzle adapter', () => {
  let sqlite: Database.Database;
  let uploadsDir: string;
  let app: ReturnType<typeof createApiApp>;

  beforeEach(() => {
    const conn = createSqliteDatabase(':memory:');
    sqlite = conn.sqlite;
    uploadsDir = mkdtempSync(path.join(os.tmpdir(), 'rumbo-uploads-test-'));
    const repo = new DrizzleRumboRepository(conn.db);
    app = createApiApp(repo, { uploadsDir });
  });

  afterEach(() => {
    sqlite.close();
    rmSync(uploadsDir, { recursive: true, force: true });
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

  it('updates goal details including tags, motivation, and multi-line backup plans', async () => {
    await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'exercise',
        kind: 'recurring',
        title: 'Ejercicio',
        cadence: 'weekly',
      }),
    });

    const patchRes = await app.request('/api/goals/exercise', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        tagIds: ['tag-health'],
        commitmentWhy: 'Mejorar salud y energía',
        ifThenPlan: 'Pasarlo al día siguiente\nHacer media rutina en casa',
      }),
    });
    expect(patchRes.status).toBe(200);
    const body = (await patchRes.json()) as {
      goal: { tagIds: string[]; commitmentWhy?: string; ifThenPlan?: string };
    };
    expect(body.goal.tagIds).toEqual(['tag-health']);
    expect(body.goal.commitmentWhy).toBe('Mejorar salud y energía');
    expect(body.goal.ifThenPlan).toBe('Pasarlo al día siguiente\nHacer media rutina en casa');
  });

  it('persists rotating weekly plans, per-week overrides, block toggles, and schedule aggregation', async () => {
    await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'cook',
        kind: 'recurring',
        title: 'Cocinar',
        cadence: 'weekly',
      }),
    });
    await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'paused-study',
        kind: 'recurring',
        title: 'Estudiar alemán',
        cadence: 'weekly',
        status: 'paused',
      }),
    });

    const putPlan = await app.request('/api/goals/cook/plan', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        rotationMode: 'sequential',
        rotationAnchorPeriod: '2026-W52',
        templates: [
          {
            id: 'menu-1',
            name: 'Menú 1',
            activeDays: ['mon', 'tue', 'wed'],
            blocks: [
              {
                id: 'b-mon',
                day: 'mon',
                time: '13:00',
                title: 'Almuerzo',
                items: ['Pollo al horno', 'Ensalada'],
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
                items: ['Salmón'],
              },
            ],
          },
        ],
      }),
    });
    expect(putPlan.status).toBe(200);

    const w52 = (await (await app.request('/api/goals/cook/plan?period=2026-W52')).json()) as {
      plan: { resolvedTemplateId: string; blocks: Array<{ id: string }> };
    };
    const w53 = (await (await app.request('/api/goals/cook/plan?period=2026-W53')).json()) as {
      plan: { resolvedTemplateId: string };
    };
    expect(w52.plan.resolvedTemplateId).toBe('menu-1');
    expect(w53.plan.resolvedTemplateId).toBe('menu-2');

    // Override 2026-W52 only without altering base templates
    const patchPeriod = await app.request('/api/goals/cook/plan/period', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        period: '2026-W52',
        customActiveDays: ['mon', 'flexible'],
        customBlocks: [
          {
            id: 'b-mon',
            day: 'mon',
            time: '14:00',
            title: 'Almuerzo ajustado',
            items: ['Tacos'],
          },
        ],
      }),
    });
    expect(patchPeriod.status).toBe(200);

    const toggleBlock = await app.request(
      '/api/goals/cook/plan/period/blocks/b-mon/toggle',
      {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ period: '2026-W52' }),
      },
    );
    expect(toggleBlock.status).toBe(200);
    const toggledJson = (await toggleBlock.json()) as {
      plan: { completedBlockIds: string[]; isCustomizedForPeriod: boolean };
    };
    expect(toggledJson.plan.completedBlockIds).toEqual(['b-mon']);
    expect(toggledJson.plan.isCustomizedForPeriod).toBe(true);

    // Following cycle (2027-W01 -> menu-1) remains clean and uncustomized
    const w01 = (await (await app.request('/api/goals/cook/plan?period=2027-W01')).json()) as {
      plan: {
        resolvedTemplateId: string;
        isCustomizedForPeriod: boolean;
        completedBlockIds: string[];
      };
    };
    expect(w01.plan.resolvedTemplateId).toBe('menu-1');
    expect(w01.plan.isCustomizedForPeriod).toBe(false);
    expect(w01.plan.completedBlockIds).toEqual([]);

    // Schedule excludes paused goals and never changes goal status
    const scheduleRes = await app.request('/api/schedule?period=2026-W52');
    expect(scheduleRes.status).toBe(200);
    const schedule = (await scheduleRes.json()) as {
      entries: Array<{ goal: { id: string; status: string }; plan: { completedBlockIds: string[] } }>;
    };
    expect(schedule.entries.map((e) => e.goal.id)).toEqual(['cook']);
    expect(schedule.entries[0]?.goal.status).toBe('active');
    expect(schedule.entries[0]?.plan.completedBlockIds).toEqual(['b-mon']);
  });

  it('manages note/link resources and local image uploads with disk cleanup', async () => {
    await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'exercise',
        kind: 'recurring',
        title: 'Ejercicio',
        cadence: 'weekly',
      }),
    });

    const noteRes = await app.request('/api/goals/exercise/resources', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'res-note',
        kind: 'note',
        title: 'Calentamiento',
        content: '5 min movilidad de hombro',
      }),
    });
    expect(noteRes.status).toBe(201);

    const linkRes = await app.request('/api/goals/exercise/resources', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'res-link',
        kind: 'link',
        title: 'Video técnica',
        url: 'https://www.youtube.com/watch?v=abc123',
      }),
    });
    expect(linkRes.status).toBe(201);

    const patchRes = await app.request('/api/goals/exercise/resources/res-note', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ blockId: 'b-mon', title: 'Movilidad inicial' }),
    });
    expect(patchRes.status).toBe(200);

    // Reject unsupported upload MIME
    const badForm = new FormData();
    badForm.append('file', new File([new Uint8Array([1, 2, 3])], 'evil.svg', { type: 'image/svg+xml' }));
    const badUpload = await app.request('/api/goals/exercise/resources/image', {
      method: 'POST',
      body: badForm,
    });
    expect(badUpload.status).toBe(400);

    // Upload valid PNG image
    const pngBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
    const okForm = new FormData();
    okForm.append('file', new File([pngBytes], 'rutina.png', { type: 'image/png' }));
    okForm.append('title', 'Tabla de rutina');
    okForm.append('blockId', 'b-mon');

    const uploadRes = await app.request('/api/goals/exercise/resources/image', {
      method: 'POST',
      body: okForm,
    });
    expect(uploadRes.status).toBe(201);
    const uploaded = (await uploadRes.json()) as {
      resource: { id: string; url: string; storagePath: string; blockId?: string };
    };
    expect(uploaded.resource.blockId).toBe('b-mon');
    expect(existsSync(path.join(uploadsDir, uploaded.resource.storagePath))).toBe(true);

    // Serve image back
    const fetchImg = await app.request(uploaded.resource.url);
    expect(fetchImg.status).toBe(200);
    expect(fetchImg.headers.get('content-type')).toBe('image/png');
    const fetchedBytes = new Uint8Array(await fetchImg.arrayBuffer());
    expect(fetchedBytes).toEqual(pngBytes);

    // Reject path traversal
    const traversal = await app.request('/api/uploads/..%2Fsecret.png');
    expect(traversal.status).toBe(400);

    // Delete image resource -> removes file on disk too
    const delImg = await app.request(
      `/api/goals/exercise/resources/${uploaded.resource.id}`,
      { method: 'DELETE' },
    );
    expect(delImg.status).toBe(200);
    expect(existsSync(path.join(uploadsDir, uploaded.resource.storagePath))).toBe(false);

    const listRes = await app.request('/api/goals/exercise/resources');
    const listBody = (await listRes.json()) as { resources: Array<{ id: string }> };
    expect(listBody.resources.map((r) => r.id).sort()).toEqual(['res-link', 'res-note']);
  });

  it('creates, updates (including photo replace/remove with disk cleanup), and deletes progress entries', async () => {
    await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'fitness',
        kind: 'recurring',
        title: 'Ejercicio',
        cadence: 'weekly',
      }),
    });

    const png1 = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1]);
    const createForm = new FormData();
    createForm.append('date', '2026-12-19');
    createForm.append('weightKg', '84.4');
    createForm.append('note', 'Inicial');
    createForm.append('file', new File([png1], 'p1.png', { type: 'image/png' }));

    const createRes = await app.request('/api/goals/fitness/progress', {
      method: 'POST',
      body: createForm,
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      entry: { id: string; photoStoragePath: string; weightKg?: number; note?: string };
    };
    const oldFile = created.entry.photoStoragePath;
    expect(existsSync(path.join(uploadsDir, oldFile))).toBe(true);

    // Replace photo + edit weight and note
    const png2 = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 2]);
    const patchForm = new FormData();
    patchForm.append('date', '2026-12-20');
    patchForm.append('weightKg', '83.3');
    patchForm.append('note', 'Actualizada');
    patchForm.append('file', new File([png2], 'p2.png', { type: 'image/png' }));

    const patchRes = await app.request(`/api/goals/fitness/progress/${created.entry.id}`, {
      method: 'PATCH',
      body: patchForm,
    });
    expect(patchRes.status).toBe(200);
    const updated = (await patchRes.json()) as {
      entry: { id: string; date: string; weightKg?: number; note?: string; photoStoragePath?: string };
    };
    expect(updated.entry.date).toBe('2026-12-20');
    expect(updated.entry.weightKg).toBe(83.3);
    expect(updated.entry.note).toBe('Actualizada');
    expect(updated.entry.photoStoragePath).toBeTruthy();
    expect(updated.entry.photoStoragePath).not.toBe(oldFile);
    expect(existsSync(path.join(uploadsDir, oldFile))).toBe(false);
    expect(existsSync(path.join(uploadsDir, updated.entry.photoStoragePath!))).toBe(true);

    // Remove photo while keeping weight
    const newFile = updated.entry.photoStoragePath!;
    const removePhotoForm = new FormData();
    removePhotoForm.append('removePhoto', 'true');
    const removePhotoRes = await app.request(`/api/goals/fitness/progress/${created.entry.id}`, {
      method: 'PATCH',
      body: removePhotoForm,
    });
    expect(removePhotoRes.status).toBe(200);
    const withoutPhoto = (await removePhotoRes.json()) as {
      entry: { photoUrl?: string; weightKg?: number };
    };
    expect(withoutPhoto.entry.photoUrl).toBeUndefined();
    expect(withoutPhoto.entry.weightKg).toBe(83.3);
    expect(existsSync(path.join(uploadsDir, newFile))).toBe(false);
  });

  it('persists goal benchmarks (PRs/marks) and supports adding and removing entries', async () => {
    await app.request('/api/goals', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        id: 'strength',
        kind: 'recurring',
        title: 'Fuerza',
        cadence: 'weekly',
      }),
    });

    const createRes = await app.request('/api/goals/strength/benchmarks', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Press banca',
        unit: 'kg',
        initialEntry: {
          date: '2026-11-10',
          value: 55,
          reps: 5,
          note: 'Inicio de bloque',
        },
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as {
      benchmark: { id: string; name: string; entries: Array<{ id: string; value: number }> };
    };
    expect(created.benchmark.name).toBe('Press banca');
    expect(created.benchmark.entries).toHaveLength(1);

    const addEntryRes = await app.request(
      `/api/goals/strength/benchmarks/${created.benchmark.id}/entries`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          date: '2026-12-19',
          value: 62.5,
          reps: 5,
        }),
      },
    );
    expect(addEntryRes.status).toBe(201);
    const withTwo = (await addEntryRes.json()) as {
      benchmark: { entries: Array<{ id: string; value: number }> };
    };
    expect(withTwo.benchmark.entries.map((e) => e.value)).toEqual([62.5, 55]);

    const removeEntryRes = await app.request(
      `/api/goals/strength/benchmarks/${created.benchmark.id}/entries/${created.benchmark.entries[0]!.id}`,
      { method: 'DELETE' },
    );
    expect(removeEntryRes.status).toBe(200);
    const afterRemove = (await removeEntryRes.json()) as {
      benchmark: { entries: Array<{ value: number }> };
    };
    expect(afterRemove.benchmark.entries.map((e) => e.value)).toEqual([62.5]);

    const listRes = await app.request('/api/goals/strength/benchmarks');
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as { benchmarks: Array<{ id: string }> };
    expect(listBody.benchmarks).toHaveLength(1);

    const delRes = await app.request(
      `/api/goals/strength/benchmarks/${created.benchmark.id}`,
      { method: 'DELETE' },
    );
    expect(delRes.status).toBe(200);
  });

  it('persists and updates goal module (exercise / generic) in SQLite', async () => {
    const createRes = await app.request('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'mod-exercise',
        kind: 'recurring',
        title: 'Ejercicio',
        cadence: 'weekly',
        module: 'exercise',
      }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { goal: { module?: string } };
    expect(created.goal.module).toBe('exercise');

    const patchRes = await app.request('/api/goals/mod-exercise', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module: 'generic' }),
    });
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { goal: { module?: string } };
    expect(patched.goal.module).toBeUndefined();
  });

  it('persists focus module goals and Pomodoro/Flowtime focus sessions in SQLite', async () => {
    const createGoalRes = await app.request('/api/goals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: 'mod-focus',
        kind: 'recurring',
        title: 'Estudio profundo',
        cadence: 'weekly',
        module: 'focus',
      }),
    });
    expect(createGoalRes.status).toBe(201);
    const createdGoal = (await createGoalRes.json()) as { goal: { module?: string } };
    expect(createdGoal.goal.module).toBe('focus');

    const postRes = await app.request('/api/goals/mod-focus/focus/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        taskTitle: 'Motor de sesiones',
        mode: '25-5',
        plannedDurationSec: 1500,
        actualDurationSec: 1500,
        estimatedBlocks: 3,
        outcome: 'completed',
        interruptions: [
          { id: 'int-1', kind: 'internal', note: 'Idea de refactor', atSec: 320 },
        ],
      }),
    });
    expect(postRes.status).toBe(201);
    const createdSession = (await postRes.json()) as { session: { id: string } };

    const listRes = await app.request('/api/goals/mod-focus/focus/sessions');
    expect(listRes.status).toBe(200);
    const listBody = (await listRes.json()) as {
      sessions: Array<{ id: string }>;
      summary: { totalValidBlocks: number; internalInterruptions: number };
    };
    expect(listBody.sessions).toHaveLength(1);
    expect(listBody.summary.totalValidBlocks).toBe(1);
    expect(listBody.summary.internalInterruptions).toBe(1);

    const delRes = await app.request(
      `/api/goals/mod-focus/focus/sessions/${createdSession.session.id}`,
      { method: 'DELETE' },
    );
    expect(delRes.status).toBe(200);
  });
});
