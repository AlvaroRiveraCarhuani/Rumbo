import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Hono } from 'hono';
import { cors } from 'hono/cors';
import {
  addGoalResource,
  addGoalSubGoal,
  connectGoalSubGoals,
  connectGoals,
  createGoal,
  disconnectGoalSubGoals,
  getGoalPeriodPlan,
  getGraphSnapshot,
  getPeriodSchedule,
  listGoalResourcesForGoal,
  recordGoalCycle,
  removeGoalResource,
  removeGoalSubGoal,
  saveGoalPlan,
  toggleGoalPeriodBlock,
  toggleGoalSubGoal,
  updateGoalDetails,
  updateGoalPeriodPlan,
  updateGoalResource,
  updateGoalStatus,
  type CadenceInput,
  type CreateGoalCommand,
  type CreateSubGoalInput,
  type GoalPlanConfig,
  type GoalResourceKind,
  type GoalStatus,
  type RecordGoalCycleCommand,
  type Relation,
  type RumboRepository,
  type UpdateGoalDetailsPatch,
  type UpdateGoalResourcePatch,
  type UpdatePeriodPlanPatch,
} from '@rumbo/core';

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_IMAGE_MIMES: Readonly<Record<string, string>> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
const EXT_TO_MIME: Readonly<Record<string, string>> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
};
const SAFE_UPLOAD_FILENAME_RE = /^[a-zA-Z0-9-]+\.(png|jpg|webp|gif)$/;

export interface CreateApiAppOptions {
  readonly uploadsDir?: string;
}

export function getCurrentIsoWeekPeriod(date = new Date()): string {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
  utc.setUTCDate(utc.getUTCDate() + 4 - (utc.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(
    ((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function errorStatusFor(error: string): 400 | 404 {
  return error.includes('not found') ? 404 : 400;
}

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

export function createApiApp(
  repo: RumboRepository,
  options?: CreateApiAppOptions,
): Hono {
  const uploadsDir =
    options?.uploadsDir ?? path.resolve(process.cwd(), 'uploads');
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

  app.patch('/api/goals/:id', async (c) => {
    const id = c.req.param('id');
    const body = await c.req.json<UpdateGoalDetailsPatch>();
    const result = await updateGoalDetails(repo, id, body);
    if (!result.ok) {
      const statusCode = result.error.includes('not found') ? 404 : 400;
      return c.json({ error: result.error }, statusCode);
    }
    return c.json({ goal: result.value });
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
      const statusCode = errorStatusFor(result.error);
      return c.json({ error: result.error }, statusCode);
    }
    return c.json(result.value, 201);
  });

  // --- Weekly Rotating Plans & Cycle Overrides ---

  app.put('/api/goals/:id/plan', async (c) => {
    const goalId = c.req.param('id');
    const body = await c.req.json<Partial<GoalPlanConfig>>();
    if (!body.rotationMode || !Array.isArray(body.templates)) {
      return c.json(
        { error: 'rotationMode and templates array are required.' },
        400,
      );
    }

    const result = await saveGoalPlan(repo, goalId, {
      rotationMode: body.rotationMode,
      rotationAnchorPeriod: body.rotationAnchorPeriod,
      activeTemplateId: body.activeTemplateId,
      templates: body.templates,
    });
    if (!result.ok) {
      return c.json({ error: result.error }, errorStatusFor(result.error));
    }
    return c.json({ goal: result.value });
  });

  app.get('/api/goals/:id/plan', async (c) => {
    const goalId = c.req.param('id');
    const period = c.req.query('period') ?? getCurrentIsoWeekPeriod();
    const result = await getGoalPeriodPlan(repo, goalId, period);
    if (!result.ok) {
      return c.json({ error: result.error }, errorStatusFor(result.error));
    }
    return c.json({ plan: result.value });
  });

  app.patch('/api/goals/:id/plan/period', async (c) => {
    const goalId = c.req.param('id');
    const body = await c.req.json<
      UpdatePeriodPlanPatch & { readonly period?: string }
    >();
    const period = body.period ?? getCurrentIsoWeekPeriod();
    const result = await updateGoalPeriodPlan(repo, goalId, period, {
      templateIdOverride: body.templateIdOverride,
      customActiveDays: body.customActiveDays,
      customBlocks: body.customBlocks,
      resetToTemplate: body.resetToTemplate,
    });
    if (!result.ok) {
      return c.json({ error: result.error }, errorStatusFor(result.error));
    }
    return c.json({ plan: result.value });
  });

  app.patch('/api/goals/:id/plan/period/blocks/:blockId/toggle', async (c) => {
    const goalId = c.req.param('id');
    const blockId = c.req.param('blockId');
    const body = await c.req
      .json<{ readonly period?: string }>()
      .catch(() => ({ period: undefined }));
    const period = body.period ?? getCurrentIsoWeekPeriod();
    const result = await toggleGoalPeriodBlock(repo, goalId, period, blockId);
    if (!result.ok) {
      return c.json({ error: result.error }, errorStatusFor(result.error));
    }
    return c.json({ plan: result.value });
  });

  app.get('/api/schedule', async (c) => {
    const period = c.req.query('period') ?? getCurrentIsoWeekPeriod();
    const result = await getPeriodSchedule(repo, period);
    if (!result.ok) {
      return c.json({ error: result.error }, 400);
    }
    return c.json(result.value);
  });

  // --- Goal Resources (notes, links, local images) ---

  app.get('/api/goals/:id/resources', async (c) => {
    const goalId = c.req.param('id');
    const result = await listGoalResourcesForGoal(repo, goalId);
    if (!result.ok) {
      return c.json({ error: result.error }, errorStatusFor(result.error));
    }
    return c.json({ resources: result.value });
  });

  app.post('/api/goals/:id/resources', async (c) => {
    const goalId = c.req.param('id');
    const body = await c.req.json<{
      readonly id?: string;
      readonly blockId?: string;
      readonly kind?: GoalResourceKind;
      readonly title?: string;
      readonly content?: string;
      readonly url?: string;
    }>();

    if (!body.kind || !body.title) {
      return c.json({ error: 'kind and title are required.' }, 400);
    }
    if (body.kind === 'image') {
      return c.json(
        { error: 'Use POST /api/goals/:id/resources/image for image uploads.' },
        400,
      );
    }

    const result = await addGoalResource(repo, {
      id: body.id ?? crypto.randomUUID(),
      goalId,
      blockId: body.blockId,
      kind: body.kind,
      title: body.title,
      content: body.content,
      url: body.url,
    });
    if (!result.ok) {
      return c.json({ error: result.error }, errorStatusFor(result.error));
    }
    return c.json({ resource: result.value }, 201);
  });

  app.post('/api/goals/:id/resources/image', async (c) => {
    const goalId = c.req.param('id');
    const goal = await repo.findGoalById(goalId);
    if (!goal) {
      return c.json({ error: `Goal "${goalId}" not found.` }, 404);
    }

    const formData = await c.req.formData();
    const fileEntry = formData.get('file');
    if (
      !fileEntry ||
      typeof fileEntry === 'string' ||
      typeof fileEntry.arrayBuffer !== 'function'
    ) {
      return c.json({ error: 'Multipart field "file" is required.' }, 400);
    }

    const ext = ALLOWED_IMAGE_MIMES[fileEntry.type];
    if (!ext) {
      return c.json(
        {
          error: `Unsupported image type "${fileEntry.type || 'unknown'}". Allowed: png, jpeg, webp, gif.`,
        },
        400,
      );
    }

    const bytes = new Uint8Array(await fileEntry.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
      return c.json(
        { error: 'Image size must be between 1 byte and 10 MB.' },
        400,
      );
    }

    const rawTitle = formData.get('title');
    const rawBlockId = formData.get('blockId');
    const rawId = formData.get('id');
    const title =
      typeof rawTitle === 'string' && rawTitle.trim().length > 0
        ? rawTitle.trim()
        : fileEntry.name?.trim() || 'Imagen';
    const blockId =
      typeof rawBlockId === 'string' && rawBlockId.trim().length > 0
        ? rawBlockId.trim()
        : undefined;
    const resourceId =
      typeof rawId === 'string' && rawId.trim().length > 0
        ? rawId.trim()
        : crypto.randomUUID();

    const filename = `${crypto.randomUUID()}.${ext}`;
    const diskPath = path.join(uploadsDir, filename);

    await mkdir(uploadsDir, { recursive: true });
    await writeFile(diskPath, bytes);

    const result = await addGoalResource(repo, {
      id: resourceId,
      goalId,
      blockId,
      kind: 'image',
      title,
      url: `/api/uploads/${filename}`,
      storagePath: filename,
      mimeType: fileEntry.type,
    });

    if (!result.ok) {
      await unlink(diskPath).catch(() => undefined);
      return c.json({ error: result.error }, errorStatusFor(result.error));
    }

    return c.json({ resource: result.value }, 201);
  });

  app.patch('/api/goals/:id/resources/:resourceId', async (c) => {
    const goalId = c.req.param('id');
    const resourceId = c.req.param('resourceId');
    const body = await c.req.json<UpdateGoalResourcePatch>();

    const result = await updateGoalResource(repo, goalId, resourceId, body);
    if (!result.ok) {
      return c.json({ error: result.error }, errorStatusFor(result.error));
    }
    return c.json({ resource: result.value });
  });

  app.delete('/api/goals/:id/resources/:resourceId', async (c) => {
    const goalId = c.req.param('id');
    const resourceId = c.req.param('resourceId');

    const result = await removeGoalResource(repo, goalId, resourceId);
    if (!result.ok) {
      return c.json({ error: result.error }, errorStatusFor(result.error));
    }

    if (
      result.value.kind === 'image' &&
      result.value.storagePath &&
      SAFE_UPLOAD_FILENAME_RE.test(result.value.storagePath)
    ) {
      await unlink(path.join(uploadsDir, result.value.storagePath)).catch(
        (err: NodeJS.ErrnoException) => {
          if (err.code !== 'ENOENT') throw err;
        },
      );
    }

    return c.json({ ok: true, resource: result.value });
  });

  app.get('/api/uploads/:filename', async (c) => {
    const filename = c.req.param('filename');
    if (!SAFE_UPLOAD_FILENAME_RE.test(filename)) {
      return c.json({ error: 'Invalid upload filename.' }, 400);
    }

    const diskPath = path.join(uploadsDir, filename);
    try {
      const data = await readFile(diskPath);
      const ext = filename.split('.').pop() ?? 'png';
      const contentType = EXT_TO_MIME[ext] ?? 'application/octet-stream';
      return new Response(data, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Cache-Control': 'public, max-age=31536000, immutable',
        },
      });
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
        return c.json({ error: 'Upload not found.' }, 404);
      }
      throw err;
    }
  });

  return app;
}
