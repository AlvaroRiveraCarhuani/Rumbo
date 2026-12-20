import { Hono } from 'hono';
import { cors } from 'hono/cors';
import {
  addGoalSubGoal,
  connectGoalSubGoals,
  connectGoals,
  createGoal,
  disconnectGoalSubGoals,
  getGraphSnapshot,
  recordGoalCycle,
  removeGoalSubGoal,
  toggleGoalSubGoal,
  updateGoalStatus,
  type CadenceInput,
  type CreateGoalCommand,
  type CreateSubGoalInput,
  type GoalStatus,
  type RecordGoalCycleCommand,
  type Relation,
  type RumboRepository,
} from '@rumbo/core';

interface CreateGoalRequestBody {
  readonly id?: string;
  readonly kind?: 'finite' | 'recurring';
  readonly title?: string;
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
  readonly prerequisiteRelationId?: string;
}

export function createApiApp(repo: RumboRepository): Hono {
  const app = new Hono();
  app.use('/api/*', cors());

  app.get('/health', (c) => c.json({ ok: true }));

  app.get('/api/snapshot', async (c) => {
    const snapshot = await getGraphSnapshot(repo);
    return c.json({
      goals: snapshot.goals,
      relations: snapshot.relations,
      tags: snapshot.tags,
      focusGoals: snapshot.focusGoals,
      derivedSignals: Object.fromEntries(snapshot.derivedSignals),
    });
  });

  app.get('/api/goals', async (c) => {
    const goals = await repo.listGoals();
    return c.json({ goals });
  });

  app.post('/api/goals', async (c) => {
    const body = await c.req.json<CreateGoalRequestBody>();
    if (!body.kind || !body.title) {
      return c.json({ error: 'kind and title are required.' }, 400);
    }

    const recurringStatus =
      body.kind === 'recurring'
        ? body.status === 'completed'
          ? null
          : body.status
        : undefined;

    if (recurringStatus === null) {
      return c.json(
        { error: 'Recurring goals cannot start with status completed.' },
        400,
      );
    }

    const id = body.id ?? crypto.randomUUID();
    const shared = {
      id,
      title: body.title,
      tagIds: body.tagIds,
      subGoals: body.subGoals,
      clarity: body.clarity,
      commitmentWhy: body.commitmentWhy,
      ifThenPlan: body.ifThenPlan,
      notes: body.notes,
      prerequisiteGoalId: body.prerequisiteGoalId,
      prerequisiteRelationId: body.prerequisiteRelationId,
    };

    const command: CreateGoalCommand =
      body.kind === 'finite'
        ? { ...shared, kind: 'finite', status: body.status }
        : {
            ...shared,
            kind: 'recurring',
            cadence: body.cadence ?? 'weekly',
            targetCount: body.targetCount,
            status: recurringStatus,
          };

    const result = await createGoal(repo, command);
    if (!result.ok) {
      return c.json({ error: result.error }, 400);
    }
    return c.json(result.value, 201);
  });

  app.patch('/api/goals/:id/status', async (c) => {
    const id = c.req.param('id');
    const body = await c.req.json<{ status?: GoalStatus }>();
    if (!body.status) {
      return c.json({ error: 'status is required.' }, 400);
    }

    const result = await updateGoalStatus(repo, id, body.status);
    if (!result.ok) {
      const statusCode = result.error.includes('not found') ? 404 : 400;
      return c.json({ error: result.error }, statusCode);
    }
    return c.json({ goal: result.value });
  });

  app.post('/api/goals/:id/subgoals', async (c) => {
    const goalId = c.req.param('id');
    const body = await c.req.json<{
      id?: string;
      title?: string;
      done?: boolean;
      parentIds?: readonly string[];
    }>();
    if (!body.title) {
      return c.json({ error: 'title is required.' }, 400);
    }

    const result = await addGoalSubGoal(repo, goalId, {
      id: body.id ?? crypto.randomUUID(),
      title: body.title,
      done: body.done,
      parentIds: body.parentIds,
    });
    if (!result.ok) {
      const statusCode = result.error.includes('not found') ? 404 : 400;
      return c.json({ error: result.error }, statusCode);
    }
    return c.json({ goal: result.value }, 201);
  });

  app.post('/api/goals/:id/subgoals/connect', async (c) => {
    const goalId = c.req.param('id');
    const body = await c.req.json<{ fromId?: string; toId?: string }>();
    if (!body.fromId || !body.toId) {
      return c.json({ error: 'fromId and toId are required.' }, 400);
    }
    const result = await connectGoalSubGoals(repo, goalId, body.fromId, body.toId);
    if (!result.ok) {
      const statusCode = result.error.includes('not found') ? 404 : 400;
      return c.json({ error: result.error }, statusCode);
    }
    return c.json({ goal: result.value });
  });

  app.delete('/api/goals/:id/subgoals/connect', async (c) => {
    const goalId = c.req.param('id');
    const fromId = c.req.query('fromId');
    const toId = c.req.query('toId');
    if (!fromId || !toId) {
      return c.json({ error: 'fromId and toId query params are required.' }, 400);
    }
    const result = await disconnectGoalSubGoals(repo, goalId, fromId, toId);
    if (!result.ok) {
      const statusCode = result.error.includes('not found') ? 404 : 400;
      return c.json({ error: result.error }, statusCode);
    }
    return c.json({ goal: result.value });
  });

  app.patch('/api/goals/:id/subgoals/:subGoalId/toggle', async (c) => {
    const goalId = c.req.param('id');
    const subGoalId = c.req.param('subGoalId');
    const result = await toggleGoalSubGoal(repo, goalId, subGoalId);
    if (!result.ok) {
      const statusCode = result.error.includes('not found') ? 404 : 400;
      return c.json({ error: result.error }, statusCode);
    }
    return c.json({ goal: result.value });
  });

  app.delete('/api/goals/:id/subgoals/:subGoalId', async (c) => {
    const goalId = c.req.param('id');
    const subGoalId = c.req.param('subGoalId');
    const result = await removeGoalSubGoal(repo, goalId, subGoalId);
    if (!result.ok) {
      const statusCode = result.error.includes('not found') ? 404 : 400;
      return c.json({ error: result.error }, statusCode);
    }
    return c.json({ goal: result.value });
  });

  app.post('/api/relations', async (c) => {
    const body = await c.req.json<Partial<Relation>>();
    if (!body.fromId || !body.toId || !body.kind) {
      return c.json(
        { error: 'fromId, toId, and kind are required.' },
        400,
      );
    }

    const id = body.id ?? crypto.randomUUID();
    const relation: Relation =
      body.kind === 'competes_with'
        ? {
            id,
            fromId: body.fromId,
            toId: body.toId,
            kind: 'competes_with',
            sharedResource: body.sharedResource ?? 'time',
            note: body.note,
          }
        : {
            id,
            fromId: body.fromId,
            toId: body.toId,
            kind: body.kind,
            note: body.note,
          };

    const result = await connectGoals(repo, relation);
    if (!result.ok) {
      return c.json({ error: result.error }, 400);
    }
    return c.json({ relation: result.value }, 201);
  });

  app.delete('/api/relations/:id', async (c) => {
    await repo.deleteRelation(c.req.param('id'));
    return c.json({ ok: true });
  });

  app.get('/api/cycles', async (c) => {
    const goalId = c.req.query('goalId');
    const logs = await repo.listCycleLogs(goalId || undefined);
    return c.json({ logs });
  });

  app.post('/api/cycles', async (c) => {
    const body = await c.req.json<Partial<RecordGoalCycleCommand>>();
    if (!body.goalId || !body.period || !body.outcome) {
      return c.json(
        { error: 'goalId, period, and outcome are required.' },
        400,
      );
    }

    const result = await recordGoalCycle(repo, {
      id: body.id ?? crypto.randomUUID(),
      goalId: body.goalId,
      period: body.period,
      outcome: body.outcome,
      progressCount: body.progressCount,
      diagnosis: body.diagnosis,
      blockerRelationId: body.blockerRelationId,
    });

    if (!result.ok) {
      const statusCode = result.error.includes('not found') ? 404 : 400;
      return c.json({ error: result.error }, statusCode);
    }
    return c.json(result.value, 201);
  });

  return app;
}
