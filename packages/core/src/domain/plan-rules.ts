import {
  WEEKDAYS,
  type CyclePlanState,
  type DomainResult,
  type Goal,
  type GoalPlanConfig,
  type PlanBlock,
  type PlanRotationMode,
  type PlanSlotDay,
  type PlanTemplate,
  type ResolvedPeriodPlan,
} from './entities.js';

const ISO_WEEK_RE = /^(\d{4})-W(\d{2})$/;
const TIME_24H_RE = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
const EPOCH_MONDAY_UTC_MS = Date.UTC(1970, 0, 5);
const VALID_SLOT_DAYS = new Set<PlanSlotDay>([...WEEKDAYS, 'flexible']);

/**
 * Parses an ISO week string (`YYYY-Www`) and returns a monotonic integer week index
 * based on its UTC Monday, or `undefined` if the week does not exist in that ISO year.
 */
export function parseIsoWeekPeriod(period: string): number | undefined {
  const match = ISO_WEEK_RE.exec(period.trim());
  if (!match) return undefined;

  const year = Number(match[1]);
  const week = Number(match[2]);
  if (week < 1 || week > 53) return undefined;

  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4IsoDay = jan4.getUTCDay() || 7;
  const week1MondayMs = jan4.getTime() - (jan4IsoDay - 1) * DAY_MS;
  const targetMondayMs = week1MondayMs + (week - 1) * WEEK_MS;

  // An ISO week belongs to the year of its Thursday.
  const thursday = new Date(targetMondayMs + 3 * DAY_MS);
  if (thursday.getUTCFullYear() !== year) return undefined;

  return Math.round((targetMondayMs - EPOCH_MONDAY_UTC_MS) / WEEK_MS);
}

const ISO_DATE_PREFIX_RE = /^(\d{4})-(\d{2})-(\d{2})/;

/**
 * Converts an ISO date (`YYYY-MM-DD`) or ISO timestamp into its ISO week period (`YYYY-Www`).
 */
export function getIsoWeekPeriodForDate(value: string): string | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  let year: number;
  let month: number;
  let day: number;

  const prefix = ISO_DATE_PREFIX_RE.exec(trimmed);
  if (prefix) {
    year = Number(prefix[1]);
    month = Number(prefix[2]);
    day = Number(prefix[3]);
  } else {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return undefined;
    year = parsed.getUTCFullYear();
    month = parsed.getUTCMonth() + 1;
    day = parsed.getUTCDate();
  }

  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return undefined;
  }

  utc.setUTCDate(utc.getUTCDate() + 4 - (utc.getUTCDay() || 7));
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / DAY_MS + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

/**
 * Validates optional 24-hour time strings (`HH:mm`). Empty/blank values normalize to `undefined`.
 */
export function validatePlanTime(
  time: string | undefined,
): DomainResult<string | undefined> {
  if (time === undefined) return { ok: true, value: undefined };
  const trimmed = time.trim();
  if (trimmed.length === 0) return { ok: true, value: undefined };
  if (!TIME_24H_RE.test(trimmed)) {
    return { ok: false, error: `Invalid time "${time}". Expected HH:mm (24h).` };
  }
  return { ok: true, value: trimmed };
}

export function isValidPlanSlotDay(day: string): day is PlanSlotDay {
  return VALID_SLOT_DAYS.has(day as PlanSlotDay);
}

/**
 * Normalizes and validates a single plan block.
 */
export function normalizePlanBlock(block: PlanBlock): DomainResult<PlanBlock> {
  const id = block.id.trim();
  if (!id) {
    return { ok: false, error: 'Plan block id cannot be empty.' };
  }
  const title = block.title.trim();
  if (!title) {
    return { ok: false, error: 'Plan block title cannot be empty.' };
  }
  if (!isValidPlanSlotDay(block.day)) {
    return { ok: false, error: `Unsupported plan day "${String(block.day)}".` };
  }

  const timeResult = validatePlanTime(block.time);
  if (!timeResult.ok) return timeResult;

  const items = block.items
    .map((item) => item.trim())
    .filter((item) => item.length > 0);

  return {
    ok: true,
    value: {
      id,
      day: block.day,
      time: timeResult.value,
      title,
      items,
    },
  };
}

/**
 * Normalizes a list of active slot days and ensures every day referenced by `blocks` is included.
 */
export function normalizeActiveDays(
  activeDays: readonly PlanSlotDay[],
  blocks: readonly PlanBlock[] = [],
): DomainResult<readonly PlanSlotDay[]> {
  const seen = new Set<PlanSlotDay>();
  const normalized: PlanSlotDay[] = [];

  for (const day of activeDays) {
    if (!isValidPlanSlotDay(day)) {
      return { ok: false, error: `Unsupported plan day "${String(day)}".` };
    }
    if (!seen.has(day)) {
      seen.add(day);
      normalized.push(day);
    }
  }

  for (const block of blocks) {
    if (!seen.has(block.day)) {
      seen.add(block.day);
      normalized.push(block.day);
    }
  }

  return { ok: true, value: normalized };
}

/**
 * Normalizes a list of plan blocks, enforcing unique block IDs.
 */
export function normalizePlanBlocks(
  blocks: readonly PlanBlock[],
): DomainResult<readonly PlanBlock[]> {
  const seenIds = new Set<string>();
  const normalized: PlanBlock[] = [];

  for (const raw of blocks) {
    const blockRes = normalizePlanBlock(raw);
    if (!blockRes.ok) return blockRes;
    if (seenIds.has(blockRes.value.id)) {
      return { ok: false, error: `Duplicate plan block id "${blockRes.value.id}".` };
    }
    seenIds.add(blockRes.value.id);
    normalized.push(blockRes.value);
  }

  return { ok: true, value: normalized };
}

/**
 * Normalizes and validates a weekly plan template.
 */
export function normalizePlanTemplate(
  template: PlanTemplate,
): DomainResult<PlanTemplate> {
  const id = template.id.trim();
  if (!id) {
    return { ok: false, error: 'Plan template id cannot be empty.' };
  }
  const name = template.name.trim();
  if (!name) {
    return { ok: false, error: 'Plan template name cannot be empty.' };
  }

  const blocksRes = normalizePlanBlocks(template.blocks);
  if (!blocksRes.ok) return blocksRes;

  const daysRes = normalizeActiveDays(template.activeDays, blocksRes.value);
  if (!daysRes.ok) return daysRes;

  return {
    ok: true,
    value: {
      id,
      name,
      activeDays: daysRes.value,
      blocks: blocksRes.value,
    },
  };
}

/**
 * Normalizes and validates a goal's complete rotating weekly plan configuration.
 */
export function normalizeGoalPlanConfig(
  config: GoalPlanConfig,
): DomainResult<GoalPlanConfig> {
  const rotationMode: PlanRotationMode = config.rotationMode;
  if (rotationMode !== 'sequential' && rotationMode !== 'manual') {
    return {
      ok: false,
      error: `Unsupported rotationMode "${String(rotationMode)}".`,
    };
  }

  let rotationAnchorPeriod: string | undefined;
  if (config.rotationAnchorPeriod !== undefined) {
    const trimmed = config.rotationAnchorPeriod.trim();
    if (trimmed.length > 0) {
      if (parseIsoWeekPeriod(trimmed) === undefined) {
        return {
          ok: false,
          error: `Invalid rotationAnchorPeriod "${config.rotationAnchorPeriod}". Expected YYYY-Www.`,
        };
      }
      rotationAnchorPeriod = trimmed;
    }
  }

  const seenTemplateIds = new Set<string>();
  const templates: PlanTemplate[] = [];
  for (const rawTpl of config.templates) {
    const tplRes = normalizePlanTemplate(rawTpl);
    if (!tplRes.ok) return tplRes;
    if (seenTemplateIds.has(tplRes.value.id)) {
      return {
        ok: false,
        error: `Duplicate plan template id "${tplRes.value.id}".`,
      };
    }
    seenTemplateIds.add(tplRes.value.id);
    templates.push(tplRes.value);
  }

  let activeTemplateId: string | undefined;
  if (config.activeTemplateId !== undefined) {
    const trimmed = config.activeTemplateId.trim();
    if (trimmed.length > 0) {
      if (!seenTemplateIds.has(trimmed)) {
        return {
          ok: false,
          error: `activeTemplateId "${trimmed}" does not match any template.`,
        };
      }
      activeTemplateId = trimmed;
    }
  }

  return {
    ok: true,
    value: {
      rotationMode,
      rotationAnchorPeriod,
      activeTemplateId,
      templates,
    },
  };
}

/**
 * Resolves which base template applies to a given ISO week period.
 */
export function resolveTemplateForPeriod(
  config: GoalPlanConfig | undefined,
  period: string,
): PlanTemplate | undefined {
  if (!config || config.templates.length === 0) return undefined;
  if (config.templates.length === 1) return config.templates[0];

  if (config.rotationMode === 'manual') {
    if (config.activeTemplateId) {
      const matched = config.templates.find((t) => t.id === config.activeTemplateId);
      if (matched) return matched;
    }
    return config.templates[0];
  }

  const targetIdx = parseIsoWeekPeriod(period);
  if (targetIdx === undefined) return config.templates[0];

  const anchorIdx = config.rotationAnchorPeriod
    ? (parseIsoWeekPeriod(config.rotationAnchorPeriod) ?? 0)
    : 0;
  const len = config.templates.length;
  const slotIndex = (((targetIdx - anchorIdx) % len) + len) % len;
  return config.templates[slotIndex];
}

/**
 * Combines a goal's base plan configuration with optional per-cycle overrides and checks.
 * Never mutates the goal's own status.
 */
export function resolveGoalPlanForPeriod(
  goal: Goal,
  period: string,
  cycleState?: CyclePlanState,
): ResolvedPeriodPlan {
  const baseTemplate = resolveTemplateForPeriod(goal.plan, period);
  let effectiveTemplate = baseTemplate;
  let isTemplateOverridden = false;

  if (cycleState?.templateIdOverride && goal.plan) {
    const overridden = goal.plan.templates.find(
      (t) => t.id === cycleState.templateIdOverride,
    );
    if (overridden) {
      effectiveTemplate = overridden;
      isTemplateOverridden = true;
    }
  }

  const hasCustomBlocks = cycleState?.customBlocks !== undefined;
  const hasCustomDays = cycleState?.customActiveDays !== undefined;
  const blocks = hasCustomBlocks
    ? (cycleState?.customBlocks ?? [])
    : (effectiveTemplate?.blocks ?? []);

  const baseDays = hasCustomDays
    ? (cycleState?.customActiveDays ?? [])
    : (effectiveTemplate?.activeDays ?? []);

  // Ensure days used by custom/template blocks always remain visible
  const seenDays = new Set<PlanSlotDay>(baseDays);
  const activeDays: PlanSlotDay[] = [...baseDays];
  for (const block of blocks) {
    if (!seenDays.has(block.day)) {
      seenDays.add(block.day);
      activeDays.push(block.day);
    }
  }

  const validBlockIds = new Set(blocks.map((b) => b.id));
  const completedBlockIds = (cycleState?.completedBlockIds ?? []).filter((id) =>
    validBlockIds.has(id),
  );

  return {
    goalId: goal.id,
    period,
    resolvedTemplateId: effectiveTemplate?.id,
    resolvedTemplateName: effectiveTemplate?.name,
    activeDays,
    blocks,
    completedBlockIds,
    isCustomizedForPeriod: hasCustomBlocks || hasCustomDays,
    isTemplateOverridden,
  };
}
