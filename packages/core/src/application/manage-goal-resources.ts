import type {
  DomainResult,
  GoalId,
  GoalResource,
  GoalResourceId,
  GoalResourceKind,
  PlanBlockId,
} from '../domain/entities.js';
import type { RumboRepository } from '../ports/rumbo-repository.js';

export interface AddGoalResourceInput {
  readonly id: GoalResourceId;
  readonly goalId: GoalId;
  readonly blockId?: PlanBlockId;
  readonly kind: GoalResourceKind;
  readonly title: string;
  readonly content?: string;
  readonly url?: string;
  readonly storagePath?: string;
  readonly mimeType?: string;
  readonly createdAt?: string;
}

export interface UpdateGoalResourcePatch {
  readonly title?: string;
  readonly content?: string | null;
  readonly url?: string;
  readonly blockId?: PlanBlockId | null;
}

function validateHttpUrl(rawUrl: string | undefined): DomainResult<string> {
  const trimmed = rawUrl?.trim() ?? '';
  if (!trimmed) {
    return { ok: false, error: 'Resource URL cannot be empty.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return {
        ok: false,
        error: 'Resource URL must use http or https protocol.',
      };
    }
    return { ok: true, value: trimmed };
  } catch {
    return { ok: false, error: `Invalid resource URL "${rawUrl}".` };
  }
}

/**
 * Use case: lists all resources (notes, links, images) attached to a goal.
 */
export async function listGoalResourcesForGoal(
  repo: RumboRepository,
  goalId: GoalId,
): Promise<DomainResult<readonly GoalResource[]>> {
  const goal = await repo.findGoalById(goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${goalId}" not found.` };
  }
  const resources = await repo.listGoalResources(goalId);
  return { ok: true, value: resources };
}

/**
 * Use case: attaches a note, link, or uploaded image reference to a goal (or a specific plan block).
 */
export async function addGoalResource(
  repo: RumboRepository,
  input: AddGoalResourceInput,
): Promise<DomainResult<GoalResource>> {
  const goal = await repo.findGoalById(input.goalId);
  if (!goal) {
    return { ok: false, error: `Goal "${input.goalId}" not found.` };
  }

  const title = input.title.trim();
  if (!title) {
    return { ok: false, error: 'Resource title cannot be empty.' };
  }

  const blockId = input.blockId?.trim() || undefined;
  const createdAt = input.createdAt ?? new Date().toISOString();

  let resource: GoalResource;

  if (input.kind === 'link') {
    const urlRes = validateHttpUrl(input.url);
    if (!urlRes.ok) return urlRes;
    resource = {
      id: input.id,
      goalId: input.goalId,
      blockId,
      kind: 'link',
      title,
      url: urlRes.value,
      content: input.content?.trim() || undefined,
      createdAt,
    };
  } else if (input.kind === 'image') {
    const storagePath = input.storagePath?.trim() ?? '';
    const url = input.url?.trim() ?? '';
    if (!storagePath || !url) {
      return {
        ok: false,
        error: 'Image resources require storagePath and url.',
      };
    }
    resource = {
      id: input.id,
      goalId: input.goalId,
      blockId,
      kind: 'image',
      title,
      url,
      storagePath,
      mimeType: input.mimeType?.trim() || undefined,
      content: input.content?.trim() || undefined,
      createdAt,
    };
  } else if (input.kind === 'note') {
    resource = {
      id: input.id,
      goalId: input.goalId,
      blockId,
      kind: 'note',
      title,
      content: input.content?.trim() || undefined,
      createdAt,
    };
  } else {
    return {
      ok: false,
      error: `Unsupported resource kind "${String(input.kind)}".`,
    };
  }

  await repo.saveGoalResource(resource);
  return { ok: true, value: resource };
}

/**
 * Use case: updates editable fields of an existing goal resource.
 */
export async function updateGoalResource(
  repo: RumboRepository,
  goalId: GoalId,
  resourceId: GoalResourceId,
  patch: UpdateGoalResourcePatch,
): Promise<DomainResult<GoalResource>> {
  const existing = await repo.findGoalResourceById(resourceId);
  if (!existing || existing.goalId !== goalId) {
    return {
      ok: false,
      error: `Resource "${resourceId}" not found for goal "${goalId}".`,
    };
  }

  let nextTitle = existing.title;
  if (patch.title !== undefined) {
    const trimmed = patch.title.trim();
    if (!trimmed) {
      return { ok: false, error: 'Resource title cannot be empty.' };
    }
    nextTitle = trimmed;
  }

  let nextUrl = existing.url;
  if (patch.url !== undefined) {
    if (existing.kind !== 'link') {
      return {
        ok: false,
        error: 'Only link resources can update their URL.',
      };
    }
    const urlRes = validateHttpUrl(patch.url);
    if (!urlRes.ok) return urlRes;
    nextUrl = urlRes.value;
  }

  let nextContent = existing.content;
  if (patch.content === null) {
    nextContent = undefined;
  } else if (patch.content !== undefined) {
    const trimmed = patch.content.trim();
    nextContent = trimmed.length > 0 ? trimmed : undefined;
  }

  let nextBlockId = existing.blockId;
  if (patch.blockId === null) {
    nextBlockId = undefined;
  } else if (patch.blockId !== undefined) {
    const trimmed = patch.blockId.trim();
    nextBlockId = trimmed.length > 0 ? trimmed : undefined;
  }

  const updated: GoalResource = {
    ...existing,
    title: nextTitle,
    url: nextUrl,
    content: nextContent,
    blockId: nextBlockId,
  };

  await repo.saveGoalResource(updated);
  return { ok: true, value: updated };
}

/**
 * Use case: deletes a resource from a goal and returns the removed record so
 * infrastructure can clean up stored files on disk if applicable.
 */
export async function removeGoalResource(
  repo: RumboRepository,
  goalId: GoalId,
  resourceId: GoalResourceId,
): Promise<DomainResult<GoalResource>> {
  const existing = await repo.findGoalResourceById(resourceId);
  if (!existing || existing.goalId !== goalId) {
    return {
      ok: false,
      error: `Resource "${resourceId}" not found for goal "${goalId}".`,
    };
  }

  await repo.deleteGoalResource(resourceId);
  return { ok: true, value: existing };
}
