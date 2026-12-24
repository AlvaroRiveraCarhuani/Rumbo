import { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Image as ImageIcon,
  Link2,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type {
  Goal,
  GoalPlanConfig,
  GoalResource,
  PlanBlock,
  PlanSlotDay,
  PlanTemplate,
  ResolvedPeriodPlan,
  UpdatePeriodPlanPatch,
} from '@rumbo/core';
import { getCurrentWeekPeriod, shiftIsoWeekPeriod } from '../../hooks/use-rumbo-data';
import { resolveApiUrl } from '../../api/rumbo-client';

const DAY_SLOTS: readonly {
  readonly id: PlanSlotDay;
  readonly chip: string;
  readonly label: string;
}[] = [
  { id: 'mon', chip: 'L', label: 'Lunes' },
  { id: 'tue', chip: 'M', label: 'Martes' },
  { id: 'wed', chip: 'X', label: 'Miércoles' },
  { id: 'thu', chip: 'J', label: 'Jueves' },
  { id: 'fri', chip: 'V', label: 'Viernes' },
  { id: 'sat', chip: 'S', label: 'Sábado' },
  { id: 'sun', chip: 'D', label: 'Domingo' },
  { id: 'flexible', chip: 'Flexible', label: 'Flexible' },
];

const DAY_ORDER = new Map<PlanSlotDay, number>(
  DAY_SLOTS.map((slot, idx) => [slot.id, idx]),
);

function sortSlotDays(days: readonly PlanSlotDay[]): PlanSlotDay[] {
  return [...new Set(days)].sort(
    (a, b) => (DAY_ORDER.get(a) ?? 99) - (DAY_ORDER.get(b) ?? 99),
  );
}

function sortBlocks(blocks: readonly PlanBlock[]): PlanBlock[] {
  return [...blocks].sort((a, b) => {
    if (a.time && b.time) return a.time.localeCompare(b.time);
    if (a.time && !b.time) return -1;
    if (!a.time && b.time) return 1;
    return a.title.localeCompare(b.title);
  });
}

interface WeeklyPlanSectionProps {
  readonly goal: Goal;
  readonly period: string;
  readonly resolvedPlan: ResolvedPeriodPlan | null;
  readonly resources: readonly GoalResource[];
  readonly showBlockCheckboxes?: boolean;
  readonly busy: boolean;
  readonly onChangePeriod: (nextPeriod: string) => void;
  readonly onSavePlan: (config: GoalPlanConfig) => Promise<unknown>;
  readonly onUpdatePeriodPlan: (patch: UpdatePeriodPlanPatch) => Promise<unknown>;
  readonly onToggleBlock: (blockId: string) => Promise<unknown>;
  readonly onOpenResourcesForBlock?: () => void;
  readonly onSetDayRoutineImage?: (day: PlanSlotDay, file: File) => Promise<unknown>;
  readonly onViewImage?: (resource: GoalResource) => void;
}

type EditScope = 'template' | 'period';

export function WeeklyPlanSection({
  goal,
  period,
  resolvedPlan,
  resources,
  showBlockCheckboxes = true,
  busy,
  onChangePeriod,
  onSavePlan,
  onUpdatePeriodPlan,
  onToggleBlock,
  onOpenResourcesForBlock,
  onSetDayRoutineImage,
  onViewImage,
}: WeeklyPlanSectionProps) {
  const [editScope, setEditScope] = useState<EditScope>('template');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string | null>(null);
  const [addingTemplate, setAddingTemplate] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [renamingTemplateId, setRenamingTemplateId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [showTextEditor, setShowTextEditor] = useState(false);

  // Block create/edit form state
  const [addingDay, setAddingDay] = useState<PlanSlotDay | null>(null);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [blockTitle, setBlockTitle] = useState('');
  const [blockTime, setBlockTime] = useState('');
  const [blockItemsText, setBlockItemsText] = useState('');
  const [extraDays, setExtraDays] = useState<readonly PlanSlotDay[]>([]);

  const planConfig: GoalPlanConfig = goal.plan ?? {
    rotationMode: 'sequential',
    templates: [],
  };
  const templates = planConfig.templates;
  const currentWeek = getCurrentWeekPeriod();

  const resolvedBaseTemplateId =
    resolvedPlan?.resolvedTemplateId ?? templates[0]?.id ?? null;

  const activeEditingTemplate: PlanTemplate | undefined = useMemo(() => {
    if (templates.length === 0) return undefined;
    if (editScope === 'template' && selectedTemplateId) {
      const found = templates.find((t) => t.id === selectedTemplateId);
      if (found) return found;
    }
    return templates.find((t) => t.id === resolvedBaseTemplateId) ?? templates[0];
  }, [templates, editScope, selectedTemplateId, resolvedBaseTemplateId]);

  // Decide which days & blocks to display based on scope and whether this week has overrides
  const showingPeriodView =
    editScope === 'period' ||
    Boolean(resolvedPlan?.isCustomizedForPeriod) ||
    Boolean(resolvedPlan?.isTemplateOverridden);

  const displayedActiveDays: readonly PlanSlotDay[] = useMemo(() => {
    if (showingPeriodView && resolvedPlan) {
      return sortSlotDays(resolvedPlan.activeDays);
    }
    return sortSlotDays(activeEditingTemplate?.activeDays ?? []);
  }, [showingPeriodView, resolvedPlan, activeEditingTemplate]);

  const displayedBlocks: readonly PlanBlock[] = useMemo(() => {
    if (showingPeriodView && resolvedPlan) {
      return resolvedPlan.blocks;
    }
    return activeEditingTemplate?.blocks ?? [];
  }, [showingPeriodView, resolvedPlan, activeEditingTemplate]);

  const completedSet = useMemo(
    () => new Set(resolvedPlan?.completedBlockIds ?? []),
    [resolvedPlan],
  );

  const resourcesByBlock = useMemo(() => {
    const map = new Map<string, GoalResource[]>();
    for (const res of resources) {
      if (!res.blockId) continue;
      const list = map.get(res.blockId) ?? [];
      list.push(res);
      map.set(res.blockId, list);
    }
    return map;
  }, [resources]);

  const resetBlockForm = () => {
    setAddingDay(null);
    setEditingBlockId(null);
    setBlockTitle('');
    setBlockTime('');
    setBlockItemsText('');
    setExtraDays([]);
  };

  const commitTemplateUpdate = async (
    nextTemplates: readonly PlanTemplate[],
    overrides?: Partial<Omit<GoalPlanConfig, 'templates'>>,
  ) => {
    await onSavePlan({
      rotationMode: overrides?.rotationMode ?? planConfig.rotationMode,
      rotationAnchorPeriod:
        overrides && 'rotationAnchorPeriod' in overrides
          ? overrides.rotationAnchorPeriod
          : planConfig.rotationAnchorPeriod,
      activeTemplateId:
        overrides && 'activeTemplateId' in overrides
          ? overrides.activeTemplateId
          : planConfig.activeTemplateId,
      templates: nextTemplates,
    });
  };

  const ensureTemplateExists = (): {
    readonly targetTemplate: PlanTemplate;
    readonly allTemplates: readonly PlanTemplate[];
  } => {
    if (activeEditingTemplate) {
      return { targetTemplate: activeEditingTemplate, allTemplates: templates };
    }
    const created: PlanTemplate = {
      id: `tpl-${crypto.randomUUID().slice(0, 8)}`,
      name: 'Plantilla 1',
      activeDays: [],
      blocks: [],
    };
    return { targetTemplate: created, allTemplates: [created] };
  };

  const handleToggleDayChip = async (day: PlanSlotDay) => {
    if (busy) return;
    const isActive = displayedActiveDays.includes(day);
    const dayBlocks = displayedBlocks.filter((b) => b.day === day);

    if (isActive && dayBlocks.length > 0) {
      const slotLabel = DAY_SLOTS.find((s) => s.id === day)?.label ?? day;
      const ok = window.confirm(
        `El día ${slotLabel} tiene ${dayBlocks.length} bloque(s). ¿Deseas desactivarlo y quitar esos bloques?`,
      );
      if (!ok) return;
    }

    const nextDays = isActive
      ? displayedActiveDays.filter((d) => d !== day)
      : sortSlotDays([...displayedActiveDays, day]);
    const nextBlocks = isActive
      ? displayedBlocks.filter((b) => b.day !== day)
      : displayedBlocks;

    if (editScope === 'period') {
      await onUpdatePeriodPlan({
        customActiveDays: nextDays,
        customBlocks: nextBlocks,
      });
      return;
    }

    const { targetTemplate, allTemplates } = ensureTemplateExists();
    const updatedTemplate: PlanTemplate = {
      ...targetTemplate,
      activeDays: nextDays,
      blocks: nextBlocks,
    };
    const nextTemplates = allTemplates.map((t) =>
      t.id === updatedTemplate.id ? updatedTemplate : t,
    );
    setSelectedTemplateId(updatedTemplate.id);
    await commitTemplateUpdate(nextTemplates);
  };

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newTemplateName.trim();
    if (!name || busy) return;

    const newTpl: PlanTemplate = {
      id: `tpl-${crypto.randomUUID().slice(0, 8)}`,
      name,
      activeDays: activeEditingTemplate?.activeDays ?? [],
      blocks: [],
    };

    const nextTemplates = [...templates, newTpl];
    const becomingMulti = templates.length === 1;
    setNewTemplateName('');
    setAddingTemplate(false);
    setEditScope('template');
    setSelectedTemplateId(newTpl.id);

    await commitTemplateUpdate(nextTemplates, {
      rotationMode: becomingMulti ? 'sequential' : planConfig.rotationMode,
      rotationAnchorPeriod: becomingMulti
        ? period
        : planConfig.rotationAnchorPeriod,
      activeTemplateId:
        planConfig.rotationMode === 'manual' ? newTpl.id : planConfig.activeTemplateId,
    });
  };

  const handleRenameTemplate = async (templateId: string) => {
    const trimmed = renameDraft.trim();
    setRenamingTemplateId(null);
    if (!trimmed || busy) return;
    const nextTemplates = templates.map((t) =>
      t.id === templateId ? { ...t, name: trimmed } : t,
    );
    await commitTemplateUpdate(nextTemplates);
  };

  const handleDeleteTemplate = async (tpl: PlanTemplate) => {
    if (busy) return;
    if (tpl.blocks.length > 0) {
      const ok = window.confirm(
        `¿Eliminar la plantilla "${tpl.name}" y sus ${tpl.blocks.length} bloque(s)?`,
      );
      if (!ok) return;
    }
    const nextTemplates = templates.filter((t) => t.id !== tpl.id);
    if (selectedTemplateId === tpl.id) {
      setSelectedTemplateId(nextTemplates[0]?.id ?? null);
    }
    await commitTemplateUpdate(nextTemplates, {
      activeTemplateId:
        planConfig.activeTemplateId === tpl.id
          ? nextTemplates[0]?.id
          : planConfig.activeTemplateId,
    });
  };

  const handleSaveBlockForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = blockTitle.trim();
    if (!title || busy) return;

    const items = blockItemsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const time = blockTime.trim() || undefined;

    let nextBlocks: PlanBlock[];
    let nextDays: PlanSlotDay[];

    if (editingBlockId) {
      nextBlocks = displayedBlocks.map((b) =>
        b.id === editingBlockId ? { ...b, title, time, items } : b,
      );
      nextDays = [...displayedActiveDays];
    } else if (addingDay) {
      const targetDays = sortSlotDays([addingDay, ...extraDays]);
      const createdBlocks: PlanBlock[] = targetDays.map((day) => ({
        id: `blk-${crypto.randomUUID().slice(0, 8)}`,
        day,
        time,
        title,
        items,
      }));
      nextBlocks = [...displayedBlocks, ...createdBlocks];
      nextDays = sortSlotDays([...displayedActiveDays, ...targetDays]);
    } else {
      return;
    }

    resetBlockForm();

    if (editScope === 'period') {
      await onUpdatePeriodPlan({
        customActiveDays: nextDays,
        customBlocks: nextBlocks,
      });
      return;
    }

    const { targetTemplate, allTemplates } = ensureTemplateExists();
    const updatedTemplate: PlanTemplate = {
      ...targetTemplate,
      activeDays: nextDays,
      blocks: nextBlocks,
    };
    const nextTemplates = allTemplates.map((t) =>
      t.id === updatedTemplate.id ? updatedTemplate : t,
    );
    setSelectedTemplateId(updatedTemplate.id);
    await commitTemplateUpdate(nextTemplates);
  };

  const handleDeleteBlock = async (blockId: string) => {
    if (busy) return;
    const nextBlocks = displayedBlocks.filter((b) => b.id !== blockId);

    if (editScope === 'period') {
      await onUpdatePeriodPlan({
        customActiveDays: [...displayedActiveDays],
        customBlocks: nextBlocks,
      });
      return;
    }

    if (!activeEditingTemplate) return;
    const updatedTemplate: PlanTemplate = {
      ...activeEditingTemplate,
      blocks: nextBlocks,
    };
    const nextTemplates = templates.map((t) =>
      t.id === updatedTemplate.id ? updatedTemplate : t,
    );
    await commitTemplateUpdate(nextTemplates);
  };

  const startEditBlock = (block: PlanBlock) => {
    setAddingDay(null);
    setEditingBlockId(block.id);
    setBlockTitle(block.title);
    setBlockTime(block.time ?? '');
    setBlockItemsText(block.items.join('\n'));
    setExtraDays([]);
  };

  const startAddBlock = (day: PlanSlotDay) => {
    setEditingBlockId(null);
    setAddingDay(day);
    setBlockTitle('');
    setBlockTime('');
    setBlockItemsText('');
    setExtraDays([]);
  };

  return (
    <div className="space-y-4">
      {onSetDayRoutineImage && (
        <div className="rumbo-panel space-y-3 p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-sm font-extrabold">Rutina de la semana</h2>
              <p
                className="mt-0.5 text-[11px] leading-snug"
                style={{ color: 'var(--text-secondary)' }}
              >
                Una imagen por día. Toca la imagen para verla completa.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {DAY_SLOTS.filter((slot) => slot.id !== 'flexible').map((slot) => {
                const active = displayedActiveDays.includes(slot.id);
                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={busy}
                    title={slot.label}
                    onClick={() => void handleToggleDayChip(slot.id)}
                    className="rounded-lg border px-2 py-1 text-[11px] font-extrabold transition-colors disabled:opacity-60"
                    style={{
                      backgroundColor: active ? 'var(--primary)' : 'var(--bg-canvas)',
                      borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                      color: active ? 'var(--primary-fg)' : 'var(--text-secondary)',
                    }}
                  >
                    {slot.chip}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setShowTextEditor((prev) => !prev)}
                className="rounded-lg border border-dashed px-2 py-1 text-[10px] font-bold"
                style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
              >
                {showTextEditor ? 'Ocultar texto' : 'Editar a mano'}
              </button>
            </div>
          </div>

          {displayedActiveDays.length === 0 ? (
            <div
              className="rounded-xl border border-dashed px-3 py-4 text-center text-[11px] font-semibold"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
            >
              Activa los días que entrenas para subir una imagen por día.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {displayedActiveDays.map((day) => {
                const slotMeta = DAY_SLOTS.find((s) => s.id === day);
                const dayBlocks = sortBlocks(displayedBlocks.filter((b) => b.day === day));
                const primaryBlock = dayBlocks[0];
                const imageRes = resources.find(
                  (res) =>
                    res.kind === 'image' &&
                    Boolean(res.url) &&
                    Boolean(res.blockId) &&
                    dayBlocks.some((b) => b.id === res.blockId),
                );
                const isDone = dayBlocks.length > 0 && dayBlocks.every((b) => completedSet.has(b.id));
                return (
                  <div
                    key={day}
                    className="flex flex-col overflow-hidden rounded-2xl border"
                    style={{
                      borderColor: isDone ? 'var(--status-done)' : 'var(--border-default)',
                      backgroundColor: 'var(--bg-canvas)',
                    }}
                  >
                    <button
                      type="button"
                      disabled={!imageRes}
                      onClick={() => imageRes && onViewImage?.(imageRes)}
                      aria-label={
                        imageRes
                          ? `Ver rutina del ${slotMeta?.label ?? day}`
                          : `Sin imagen para el ${slotMeta?.label ?? day}`
                      }
                      className="relative block h-[110px] w-full overflow-hidden"
                      style={{
                        backgroundColor: 'var(--bg-surface)',
                        cursor: imageRes ? 'zoom-in' : 'default',
                      }}
                    >
                      {imageRes ? (
                        <img
                          src={resolveApiUrl(imageRes.url!)}
                          alt={`Rutina del ${slotMeta?.label ?? day}`}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <span
                          className="flex h-full w-full flex-col items-center justify-center gap-1 text-[10px] font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <ImageIcon className="h-4 w-4 opacity-60" />
                          Sin imagen
                        </span>
                      )}
                      {isDone && (
                        <span
                          className="absolute top-1.5 right-1.5 grid h-5 w-5 place-items-center rounded-full"
                          style={{ backgroundColor: 'var(--status-done)', color: '#fffaf0' }}
                        >
                          <Check className="h-3 w-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                    <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
                      <div className="min-w-0">
                        <div
                          className="text-[10px] font-extrabold tracking-wider uppercase"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {slotMeta?.label ?? day}
                        </div>
                        <div className="truncate text-xs font-extrabold">
                          {primaryBlock?.title ?? 'Rutina'}
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {primaryBlock && showBlockCheckboxes && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void onToggleBlock(primaryBlock.id)}
                            title={
                              completedSet.has(primaryBlock.id)
                                ? 'Desmarcar hecho'
                                : 'Marcar hecho'
                            }
                            aria-label={
                              completedSet.has(primaryBlock.id)
                                ? 'Desmarcar hecho'
                                : 'Marcar hecho'
                            }
                            className="grid h-6 w-6 place-items-center rounded-lg border disabled:opacity-50"
                            style={{
                              borderColor: completedSet.has(primaryBlock.id)
                                ? 'var(--status-done)'
                                : 'var(--border-default)',
                              color: completedSet.has(primaryBlock.id)
                                ? 'var(--status-done)'
                                : 'var(--text-secondary)',
                              backgroundColor: 'var(--bg-surface)',
                            }}
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        )}
                        <label
                          className="inline-flex cursor-pointer items-center gap-1 rounded-lg border px-2 py-1 text-[10px] font-extrabold"
                          style={{
                            borderColor: 'var(--border-default)',
                            color: 'var(--primary)',
                            backgroundColor: 'var(--bg-surface)',
                          }}
                        >
                          {imageRes ? 'Cambiar' : 'Subir'}
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="hidden"
                            onChange={(event) => {
                              const file = event.target.files?.[0];
                              if (file) void onSetDayRoutineImage(day, file);
                              event.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {(!onSetDayRoutineImage || showTextEditor) && (
        <>
      {/* Top Toolbar: Week navigation + Template rotation + Edit scope */}
      <div className="rumbo-panel space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Week switcher */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangePeriod(shiftIsoWeekPeriod(period, -1))}
              aria-label="Semana anterior"
              className="rounded-xl border p-1.5 transition-colors hover:opacity-80"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
              }}
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <div
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-extrabold"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
              }}
            >
              <Calendar className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
              <span>{period}</span>
              {period === currentWeek && (
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{
                    backgroundColor: 'var(--primary-soft)',
                    color: 'var(--primary)',
                  }}
                >
                  Esta semana
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onChangePeriod(shiftIsoWeekPeriod(period, 1))}
              aria-label="Semana siguiente"
              className="rounded-xl border p-1.5 transition-colors hover:opacity-80"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
              }}
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            {period !== currentWeek && (
              <button
                type="button"
                onClick={() => onChangePeriod(currentWeek)}
                className="rounded-xl px-2.5 py-1.5 text-[11px] font-bold"
                style={{
                  backgroundColor: 'var(--primary-soft)',
                  color: 'var(--primary)',
                }}
              >
                Ir a hoy
              </button>
            )}
          </div>

          {/* Scope selector: Plantilla base vs Solo esta semana */}
          <div className="flex flex-wrap items-center gap-2">
            {(resolvedPlan?.isCustomizedForPeriod ||
              resolvedPlan?.isTemplateOverridden) && (
              <>
                <span
                  className="rounded-full px-2.5 py-1 text-[11px] font-bold"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent)',
                  }}
                >
                  Ajustada esta semana
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onUpdatePeriodPlan({ resetToTemplate: true })}
                  className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold"
                  style={{
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <RotateCcw className="h-3 w-3" />
                  Restaurar plantilla
                </button>
              </>
            )}

            <div
              className="inline-flex rounded-xl border p-0.5 text-[11px] font-bold"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
              }}
            >
              <button
                type="button"
                onClick={() => setEditScope('template')}
                className="rounded-lg px-2.5 py-1 transition-colors"
                style={{
                  backgroundColor:
                    editScope === 'template' ? 'var(--primary)' : 'transparent',
                  color:
                    editScope === 'template'
                      ? 'var(--primary-fg)'
                      : 'var(--text-secondary)',
                }}
              >
                Plantilla base
              </button>
              <button
                type="button"
                onClick={() => setEditScope('period')}
                className="rounded-lg px-2.5 py-1 transition-colors"
                style={{
                  backgroundColor:
                    editScope === 'period' ? 'var(--accent)' : 'transparent',
                  color:
                    editScope === 'period'
                      ? 'var(--accent-fg)'
                      : 'var(--text-secondary)',
                }}
              >
                Solo esta semana
              </button>
            </div>
          </div>
        </div>

        {/* Templates strip + rotation mode */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"
          style={{ borderColor: 'var(--border-default)' }}
        >
          <div className="flex flex-wrap items-center gap-1.5">
            {templates.map((tpl) => {
              const isSelected =
                editScope === 'period'
                  ? resolvedPlan?.resolvedTemplateId === tpl.id
                  : activeEditingTemplate?.id === tpl.id;
              const isAutoThisWeek = resolvedPlan?.resolvedTemplateId === tpl.id;

              if (renamingTemplateId === tpl.id) {
                return (
                  <form
                    key={tpl.id}
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleRenameTemplate(tpl.id);
                    }}
                    className="inline-flex items-center gap-1"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onBlur={() => void handleRenameTemplate(tpl.id)}
                      className="rumbo-input w-32 py-1 text-xs"
                    />
                  </form>
                );
              }

              return (
                <div
                  key={tpl.id}
                  className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--primary-soft)'
                      : 'var(--bg-canvas)',
                    borderColor: isSelected
                      ? 'var(--primary)'
                      : 'var(--border-default)',
                    color: isSelected
                      ? 'var(--primary)'
                      : 'var(--text-secondary)',
                  }}
                >
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      if (editScope === 'period') {
                        void onUpdatePeriodPlan({ templateIdOverride: tpl.id });
                      } else {
                        setSelectedTemplateId(tpl.id);
                        if (planConfig.rotationMode === 'manual') {
                          void commitTemplateUpdate(templates, {
                            activeTemplateId: tpl.id,
                          });
                        }
                      }
                    }}
                    className="inline-flex items-center gap-1.5"
                  >
                    <span>{tpl.name}</span>
                    {isAutoThisWeek && templates.length > 1 && (
                      <span className="text-[10px] opacity-75">· toca hoy</span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRenamingTemplateId(tpl.id);
                      setRenameDraft(tpl.name);
                    }}
                    aria-label={`Renombrar ${tpl.name}`}
                    className="rounded p-0.5 opacity-60 hover:opacity-100"
                  >
                    <Pencil className="h-3 w-3" />
                  </button>
                  {templates.length > 1 && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDeleteTemplate(tpl)}
                      aria-label={`Eliminar ${tpl.name}`}
                      className="rounded p-0.5 opacity-60 hover:opacity-100"
                      style={{ color: 'var(--status-conflict)' }}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}

            {addingTemplate ? (
              <form
                onSubmit={(e) => void handleCreateTemplate(e)}
                className="inline-flex items-center gap-1.5"
              >
                <input
                  type="text"
                  autoFocus
                  value={newTemplateName}
                  onChange={(e) => setNewTemplateName(e.target.value)}
                  placeholder="Ej. Menú 2 o Semana B..."
                  className="rumbo-input w-44 py-1 text-xs"
                />
                <button
                  type="submit"
                  disabled={busy || !newTemplateName.trim()}
                  className="rounded-xl px-2.5 py-1 text-xs font-bold disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--primary-fg)',
                  }}
                >
                  Crear
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAddingTemplate(false);
                    setNewTemplateName('');
                  }}
                  aria-label="Cancelar"
                  className="rounded-lg p-1"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setAddingTemplate(true)}
                className="inline-flex items-center gap-1 rounded-xl border border-dashed px-2.5 py-1 text-xs font-bold transition-colors hover:opacity-85"
                style={{
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-secondary)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Plantilla
              </button>
            )}
          </div>

          {templates.length >= 2 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                const nextMode =
                  planConfig.rotationMode === 'sequential' ? 'manual' : 'sequential';
                void commitTemplateUpdate(templates, {
                  rotationMode: nextMode,
                  rotationAnchorPeriod:
                    nextMode === 'sequential'
                      ? (planConfig.rotationAnchorPeriod ?? period)
                      : planConfig.rotationAnchorPeriod,
                  activeTemplateId:
                    nextMode === 'manual'
                      ? (activeEditingTemplate?.id ?? templates[0]?.id)
                      : planConfig.activeTemplateId,
                });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold"
              style={{
                backgroundColor:
                  planConfig.rotationMode === 'sequential'
                    ? 'var(--primary-soft)'
                    : 'var(--bg-canvas)',
                borderColor:
                  planConfig.rotationMode === 'sequential'
                    ? 'var(--primary)'
                    : 'var(--border-default)',
                color:
                  planConfig.rotationMode === 'sequential'
                    ? 'var(--primary)'
                    : 'var(--text-secondary)',
              }}
            >
              <Repeat className="h-3 w-3" />
              {planConfig.rotationMode === 'sequential'
                ? 'Rotación automática 1→2→1'
                : 'Selección manual'}
            </button>
          )}
        </div>

        {/* Active Day Chips: [L][M][X][J][V][S][D] + [Flexible] */}
        <div
          className="flex flex-wrap items-center gap-2 border-t pt-3"
          style={{ borderColor: 'var(--border-default)' }}
        >
          <span
            className="text-[11px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--text-muted)' }}
          >
            Días activos:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {DAY_SLOTS.map((slot) => {
              const active = displayedActiveDays.includes(slot.id);
              return (
                <button
                  key={slot.id}
                  type="button"
                  disabled={busy}
                  title={slot.label}
                  onClick={() => void handleToggleDayChip(slot.id)}
                  className="rounded-xl border px-3 py-1 text-xs font-extrabold transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--primary)' : 'var(--bg-canvas)',
                    borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                    color: active ? 'var(--primary-fg)' : 'var(--text-secondary)',
                  }}
                >
                  {slot.chip}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Empty Active Days Guidance (without fake preset data) */}
      {displayedActiveDays.length === 0 ? (
        <div className="rumbo-panel p-8 text-center">
          <p className="text-sm font-extrabold">Activa los días que necesitas para esta meta</p>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
            Enciende arriba L, M, X o Flexible para mostrar solo esas columnas y sumar bloques con horarios o ítems.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {displayedActiveDays.map((day) => {
            const slotMeta = DAY_SLOTS.find((s) => s.id === day)!;
            const dayBlocks = sortBlocks(
              displayedBlocks.filter((b) => b.day === day),
            );
            const isAddingHere = addingDay === day;

            return (
              <div key={day} className="rumbo-panel flex flex-col gap-3 p-4">
                <div
                  className="flex items-center justify-between border-b pb-2"
                  style={{ borderColor: 'var(--border-default)' }}
                >
                  <span className="text-sm font-extrabold">{slotMeta.label}</span>
                  <span className="text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                    {dayBlocks.length} {dayBlocks.length === 1 ? 'bloque' : 'bloques'}
                  </span>
                </div>

                {/* Blocks list */}
                <div className="space-y-2.5">
                  {dayBlocks.map((block) => {
                    const isEditingThis = editingBlockId === block.id;
                    const isDone = completedSet.has(block.id);
                    const attachedResources = resourcesByBlock.get(block.id) ?? [];

                    if (isEditingThis) {
                      return (
                        <form
                          key={block.id}
                          onSubmit={(e) => void handleSaveBlockForm(e)}
                          className="space-y-2 rounded-2xl border p-3"
                          style={{
                            backgroundColor: 'var(--bg-canvas)',
                            borderColor: 'var(--primary)',
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="time"
                              value={blockTime}
                              onChange={(e) => setBlockTime(e.target.value)}
                              aria-label="Hora opcional"
                              className="rumbo-input w-28 py-1 text-xs"
                            />
                            <input
                              type="text"
                              autoFocus
                              value={blockTitle}
                              onChange={(e) => setBlockTitle(e.target.value)}
                              placeholder="Título del bloque..."
                              className="rumbo-input flex-1 py-1 text-xs font-bold"
                            />
                          </div>
                          <textarea
                            rows={3}
                            value={blockItemsText}
                            onChange={(e) => setBlockItemsText(e.target.value)}
                            placeholder="Un ítem por línea (ej. Pollo al horno, Arroz)"
                            className="rumbo-input w-full resize-none py-1.5 text-xs"
                          />
                          <div className="flex justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={resetBlockForm}
                              className="rounded-xl border px-2.5 py-1 text-xs font-bold"
                              style={{
                                borderColor: 'var(--border-default)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              Cancelar
                            </button>
                            <button
                              type="submit"
                              disabled={busy || !blockTitle.trim()}
                              className="rounded-xl px-3 py-1 text-xs font-bold disabled:opacity-50"
                              style={{
                                backgroundColor: 'var(--primary)',
                                color: 'var(--primary-fg)',
                              }}
                            >
                              Guardar
                            </button>
                          </div>
                        </form>
                      );
                    }

                    return (
                      <div
                        key={block.id}
                        className="rounded-2xl border p-3 transition-colors"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor:
                            showBlockCheckboxes && isDone
                              ? 'var(--status-done)'
                              : 'var(--border-default)',
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          {showBlockCheckboxes ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void onToggleBlock(block.id)}
                              className="flex flex-1 items-start gap-2 text-left"
                              title="Marcar bloque completado en esta semana (opcional)"
                            >
                              <span
                                className="mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border-2"
                                style={{
                                  backgroundColor: isDone
                                    ? 'var(--status-done)'
                                    : 'transparent',
                                  borderColor: isDone
                                    ? 'var(--status-done)'
                                    : 'var(--border-strong)',
                                  color: '#fffaf0',
                                }}
                              >
                                {isDone && <Check className="h-3 w-3 stroke-[3]" />}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {block.time && (
                                    <span
                                      className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold"
                                      style={{
                                        backgroundColor: 'var(--primary-soft)',
                                        color: 'var(--primary)',
                                      }}
                                    >
                                      <Clock className="h-2.5 w-2.5" />
                                      {block.time}
                                    </span>
                                  )}
                                  <span
                                    className={`text-xs font-extrabold ${isDone ? 'line-through opacity-65' : ''}`}
                                  >
                                    {block.title}
                                  </span>
                                </div>
                              </div>
                            </button>
                          ) : (
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                {block.time && (
                                  <span
                                    className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-extrabold"
                                    style={{
                                      backgroundColor: 'var(--primary-soft)',
                                      color: 'var(--primary)',
                                    }}
                                  >
                                    <Clock className="h-2.5 w-2.5" />
                                    {block.time}
                                  </span>
                                )}
                                <span className="text-xs font-extrabold">
                                  {block.title}
                                </span>
                              </div>
                            </div>
                          )}

                          <div className="flex shrink-0 items-center gap-1">
                            <button
                              type="button"
                              onClick={() => startEditBlock(block)}
                              aria-label={`Editar ${block.title}`}
                              className="rounded-lg p-1 opacity-65 hover:opacity-100"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              <Pencil className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteBlock(block.id)}
                              aria-label={`Eliminar ${block.title}`}
                              className="rounded-lg p-1 opacity-65 hover:opacity-100"
                              style={{ color: 'var(--status-conflict)' }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          </div>
                        </div>

                        {block.items.length > 0 && (
                          <ul
                            className="mt-2 space-y-1 pl-6 text-xs"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {block.items.map((item, idx) => (
                              <li key={`${block.id}-item-${idx}`} className="list-disc">
                                {item}
                              </li>
                            ))}
                          </ul>
                        )}

                        {attachedResources.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5 pl-6">
                            {attachedResources.map((res) => (
                              <button
                                key={res.id}
                                type="button"
                                onClick={onOpenResourcesForBlock}
                                className="inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold"
                                style={{
                                  backgroundColor: 'var(--bg-surface)',
                                  borderColor: 'var(--border-default)',
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                {res.kind === 'image' ? (
                                  <ImageIcon className="h-2.5 w-2.5" />
                                ) : res.kind === 'link' ? (
                                  <Link2 className="h-2.5 w-2.5" />
                                ) : (
                                  <FileText className="h-2.5 w-2.5" />
                                )}
                                <span className="max-w-[120px] truncate">{res.title}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Add Block inline form or trigger */}
                {isAddingHere ? (
                  <form
                    onSubmit={(e) => void handleSaveBlockForm(e)}
                    className="space-y-2 rounded-2xl border p-3"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--primary)',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="time"
                        value={blockTime}
                        onChange={(e) => setBlockTime(e.target.value)}
                        aria-label="Hora opcional"
                        className="rumbo-input w-28 py-1 text-xs"
                      />
                      <input
                        type="text"
                        autoFocus
                        value={blockTitle}
                        onChange={(e) => setBlockTitle(e.target.value)}
                        placeholder="Ej. Almuerzo, Cena, Rutina..."
                        className="rumbo-input flex-1 py-1 text-xs font-bold"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={blockItemsText}
                      onChange={(e) => setBlockItemsText(e.target.value)}
                      placeholder="Ítems opcionales (1 por línea)"
                      className="rumbo-input w-full resize-none py-1.5 text-xs"
                    />
                    {displayedActiveDays.length > 1 && (
                      <div className="space-y-1">
                        <span
                          className="block text-[10px] font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          Agregar también en:
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {displayedActiveDays
                            .filter((d) => d !== day)
                            .map((otherDay) => {
                              const otherSlot = DAY_SLOTS.find((s) => s.id === otherDay)!;
                              const checked = extraDays.includes(otherDay);
                              return (
                                <button
                                  key={otherDay}
                                  type="button"
                                  onClick={() =>
                                    setExtraDays((prev) =>
                                      prev.includes(otherDay)
                                        ? prev.filter((x) => x !== otherDay)
                                        : [...prev, otherDay],
                                    )
                                  }
                                  className="rounded-lg border px-2 py-0.5 text-[10px] font-bold"
                                  style={{
                                    backgroundColor: checked
                                      ? 'var(--primary-soft)'
                                      : 'var(--bg-surface)',
                                    borderColor: checked
                                      ? 'var(--primary)'
                                      : 'var(--border-default)',
                                    color: checked
                                      ? 'var(--primary)'
                                      : 'var(--text-secondary)',
                                  }}
                                >
                                  {otherSlot.chip}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    )}
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={resetBlockForm}
                        className="rounded-xl border px-2.5 py-1 text-xs font-bold"
                        style={{
                          borderColor: 'var(--border-default)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        Cancelar
                      </button>
                      <button
                        type="submit"
                        disabled={busy || !blockTitle.trim()}
                        className="rounded-xl px-3 py-1 text-xs font-bold disabled:opacity-50"
                        style={{
                          backgroundColor: 'var(--primary)',
                          color: 'var(--primary-fg)',
                        }}
                      >
                        Agregar
                      </button>
                    </div>
                  </form>
                ) : (
                  <button
                    type="button"
                    onClick={() => startAddBlock(day)}
                    className="mt-auto inline-flex items-center justify-center gap-1 rounded-xl border border-dashed py-2 text-xs font-bold transition-colors hover:opacity-85"
                    style={{
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Agregar bloque
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
        </>
      )}
    </div>
  );
}
