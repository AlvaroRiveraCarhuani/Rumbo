import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Award,
  CalendarDays,
  Dumbbell,
  Plus,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { GoalBenchmark, GoalBenchmarkEntry } from '@rumbo/core';

const BENCHMARK_PRESETS: readonly { readonly name: string; readonly unit: string }[] = [
  { name: 'Press banca', unit: 'kg' },
  { name: 'Sentadilla', unit: 'kg' },
  { name: 'Peso muerto rumano', unit: 'kg' },
  { name: 'Dominadas', unit: 'reps' },
  { name: 'Press militar', unit: 'kg' },
];

const UNIT_PRESETS = ['kg', 'lb', 'reps', 'km', 'min'] as const;

function todayIsoDate(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(year, month - 1, day).toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatShortDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  if (!year || !month || !day) return isoDate;
  return new Date(year, month - 1, day).toLocaleDateString('es', {
    day: 'numeric',
    month: 'short',
  });
}

function formatValue(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

interface BenchmarkStats {
  readonly latest: GoalBenchmarkEntry | null;
  readonly previous: GoalBenchmarkEntry | null;
  readonly best: GoalBenchmarkEntry | null;
  readonly average: number | null;
  readonly latestDelta: number | null;
  readonly totalDelta: number | null;
}

function computeBenchmarkStats(entries: readonly GoalBenchmarkEntry[]): BenchmarkStats {
  if (entries.length === 0) {
    return {
      latest: null,
      previous: null,
      best: null,
      average: null,
      latestDelta: null,
      totalDelta: null,
    };
  }

  const latest = entries[0]!;
  const previous = entries[1] ?? null;
  const oldest = entries[entries.length - 1]!;
  let best = latest;
  let sum = 0;

  for (const entry of entries) {
    sum += entry.value;
    if (entry.value > best.value) {
      best = entry;
    }
  }

  const average = Math.round((sum / entries.length) * 10) / 10;
  const latestDelta = previous ? Math.round((latest.value - previous.value) * 10) / 10 : null;
  const totalDelta =
    entries.length >= 2 ? Math.round((latest.value - oldest.value) * 10) / 10 : null;

  return { latest, previous, best, average, latestDelta, totalDelta };
}

interface ChartPoint {
  readonly x: number;
  readonly y: number;
}

function buildSmoothCurve(points: readonly ChartPoint[]): string {
  if (points.length < 2) return '';
  if (points.length === 2) {
    const [p0, p1] = points;
    const midX = (p0!.x + p1!.x) / 2;
    return `M ${p0!.x.toFixed(1)} ${p0!.y.toFixed(1)} C ${midX.toFixed(1)} ${p0!.y.toFixed(1)}, ${midX.toFixed(1)} ${p1!.y.toFixed(1)}, ${p1!.x.toFixed(1)} ${p1!.y.toFixed(1)}`;
  }

  let path = `M ${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)]!;
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p3 = points[Math.min(points.length - 1, i + 2)]!;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return path;
}

function BenchmarkTrendChart({
  entries,
  unit,
}: {
  readonly entries: readonly GoalBenchmarkEntry[];
  readonly unit: string;
}) {
  const gradientId = useId();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [measuredWidth, setMeasuredWidth] = useState(640);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const update = () => {
      if (node.clientWidth > 0) setMeasuredWidth(node.clientWidth);
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (entries.length < 2) return null;

  const chronological = [...entries].reverse();
  const values = chronological.map((entry) => entry.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const span = maxVal - minVal;

  const chartWidth = Math.max(240, measuredWidth);
  const chartHeight = 132;
  const padX = 14;
  const padTop = 18;
  const padBottom = 16;
  const plotWidth = chartWidth - padX * 2;
  const plotHeight = chartHeight - padTop - padBottom;

  const points: readonly ChartPoint[] = chronological.map((entry, index) => {
    const x =
      chronological.length === 1
        ? chartWidth / 2
        : padX + (index / (chronological.length - 1)) * plotWidth;
    const normalized = span === 0 ? 0.5 : (entry.value - minVal) / span;
    const y = padTop + (1 - normalized) * plotHeight;
    return { x, y };
  });

  const linePath = buildSmoothCurve(points);
  const firstPt = points[0]!;
  const lastPt = points[points.length - 1]!;
  const areaPath = `${linePath} L ${lastPt.x.toFixed(1)} ${(chartHeight - padBottom + 4).toFixed(1)} L ${firstPt.x.toFixed(1)} ${(chartHeight - padBottom + 4).toFixed(1)} Z`;

  return (
    <div
      className="rounded-2xl border px-3 pt-2.5 pb-2"
      style={{
        backgroundColor: 'var(--bg-canvas)',
        borderColor: 'color-mix(in srgb, var(--border-default) 70%, transparent)',
      }}
    >
      <div
        className="mb-1 flex items-center justify-between text-[10px] font-bold"
        style={{ color: 'var(--text-muted)' }}
      >
        <span>Evolución</span>
        <span>
          {formatValue(minVal)} – {formatValue(maxVal)} {unit}
        </span>
      </div>
      <div ref={containerRef} className="w-full">
        <svg
          width={chartWidth}
          height={chartHeight}
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="block h-[132px] w-full overflow-visible"
          role="img"
          aria-label={`Evolución de marcas entre ${formatValue(minVal)} y ${formatValue(maxVal)} ${unit}`}
        >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        <line
          x1={padX}
          y1={padTop}
          x2={chartWidth - padX}
          y2={padTop}
          stroke="color-mix(in srgb, var(--border-strong) 30%, transparent)"
          strokeDasharray="4 4"
          strokeWidth={1}
        />
        <line
          x1={padX}
          y1={chartHeight - padBottom}
          x2={chartWidth - padX}
          y2={chartHeight - padBottom}
          stroke="color-mix(in srgb, var(--border-strong) 30%, transparent)"
          strokeDasharray="4 4"
          strokeWidth={1}
        />

        <path d={areaPath} fill={`url(#${gradientId})`} />
        <path
          d={linePath}
          fill="none"
          stroke="var(--primary)"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {chronological.map((entry, index) => {
          const point = points[index]!;
          const isBest = entry.value === maxVal;
          return (
            <g key={entry.id}>
              <title>
                {formatShortDate(entry.date)} · {formatValue(entry.value)} {unit}
                {entry.reps ? ` × ${entry.reps}` : ''}
              </title>
              {isBest && (
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={7.5}
                  fill="color-mix(in srgb, var(--status-done) 22%, transparent)"
                />
              )}
              <circle
                cx={point.x}
                cy={point.y}
                r={isBest ? 4.5 : 3.5}
                fill={isBest ? 'var(--status-done)' : 'var(--bg-surface)'}
                stroke={isBest ? 'var(--status-done)' : 'var(--primary)'}
                strokeWidth={2}
              />
            </g>
          );
        })}
      </svg>
      </div>
      <div
        className="mt-1 flex items-center justify-between px-1 text-[10px] font-bold"
        style={{ color: 'var(--text-muted)' }}
      >
        <span>{formatShortDate(chronological[0]!.date)}</span>
        <span>{formatShortDate(chronological[chronological.length - 1]!.date)}</span>
      </div>
    </div>
  );
}

interface BenchmarksSectionProps {
  readonly benchmarks: readonly GoalBenchmark[];
  readonly busy: boolean;
  readonly onCreateBenchmark: (input: {
    readonly name: string;
    readonly unit?: string;
    readonly initialEntry?: {
      readonly date: string;
      readonly value: number;
      readonly reps?: number;
      readonly note?: string;
    };
  }) => Promise<GoalBenchmark | void>;
  readonly onAddEntry: (
    benchmarkId: string,
    input: {
      readonly date: string;
      readonly value: number;
      readonly reps?: number;
      readonly note?: string;
    },
  ) => Promise<unknown>;
  readonly onRemoveEntry: (benchmarkId: string, entryId: string) => Promise<unknown>;
  readonly onDeleteBenchmark: (benchmarkId: string) => Promise<unknown>;
}

export function BenchmarksSection({
  benchmarks,
  busy,
  onCreateBenchmark,
  onAddEntry,
  onRemoveEntry,
  onDeleteBenchmark,
}: BenchmarksSectionProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);

  // Create benchmark form
  const [newName, setNewName] = useState('');
  const [newUnit, setNewUnit] = useState('kg');
  const [customUnitOpen, setCustomUnitOpen] = useState(false);
  const [initialValue, setInitialValue] = useState('');
  const [initialReps, setInitialReps] = useState('');
  const [initialDate, setInitialDate] = useState(todayIsoDate);
  const [initialNote, setInitialNote] = useState('');

  // Add entry form
  const [entryValue, setEntryValue] = useState('');
  const [entryReps, setEntryReps] = useState('');
  const [entryDate, setEntryDate] = useState(todayIsoDate);
  const [entryNote, setEntryNote] = useState('');

  const [saving, setSaving] = useState(false);

  const activeBenchmark =
    benchmarks.find((item) => item.id === selectedId) ?? benchmarks[0] ?? null;

  const openCreateModal = (preset?: { readonly name: string; readonly unit: string }) => {
    setNewName(preset?.name ?? '');
    setNewUnit(preset?.unit ?? 'kg');
    setCustomUnitOpen(false);
    setInitialValue('');
    setInitialReps('');
    setInitialDate(todayIsoDate());
    setInitialNote('');
    setCreateOpen(true);
  };

  const openLogModal = (benchmark: GoalBenchmark) => {
    const latest = benchmark.entries[0];
    setEntryValue(latest ? String(latest.value) : '');
    setEntryReps(latest?.reps ? String(latest.reps) : '');
    setEntryDate(todayIsoDate());
    setEntryNote('');
    setLogOpen(true);
  };

  const handleCreateSubmit = async () => {
    const trimmedName = newName.trim();
    if (!trimmedName || saving || busy) return;

    const parsedValue =
      initialValue.trim() === '' ? undefined : Number(initialValue.replace(',', '.'));
    if (parsedValue !== undefined && (!Number.isFinite(parsedValue) || parsedValue <= 0)) return;

    const parsedReps = initialReps.trim() === '' ? undefined : Number(initialReps);
    if (parsedReps !== undefined && (!Number.isInteger(parsedReps) || parsedReps <= 0)) return;

    setSaving(true);
    try {
      const created = await onCreateBenchmark({
        name: trimmedName,
        unit: newUnit.trim() || 'kg',
        initialEntry:
          parsedValue !== undefined
            ? {
                date: initialDate,
                value: parsedValue,
                reps: parsedReps,
                note: initialNote.trim() || undefined,
              }
            : undefined,
      });
      if (created) setSelectedId(created.id);
      setCreateOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleLogSubmit = async () => {
    if (!activeBenchmark || saving || busy) return;
    const parsedValue = Number(entryValue.replace(',', '.'));
    if (!Number.isFinite(parsedValue) || parsedValue <= 0) return;

    const parsedReps = entryReps.trim() === '' ? undefined : Number(entryReps);
    if (parsedReps !== undefined && (!Number.isInteger(parsedReps) || parsedReps <= 0)) return;

    setSaving(true);
    try {
      await onAddEntry(activeBenchmark.id, {
        date: entryDate,
        value: parsedValue,
        reps: parsedReps,
        note: entryNote.trim() || undefined,
      });
      setLogOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteBenchmark = async (benchmark: GoalBenchmark) => {
    if (!window.confirm(`¿Eliminar la marca "${benchmark.name}" y todo su historial?`)) return;
    await onDeleteBenchmark(benchmark.id);
    if (selectedId === benchmark.id) setSelectedId(null);
  };

  const handleRemoveEntry = async (benchmark: GoalBenchmark, entry: GoalBenchmarkEntry) => {
    if (
      !window.confirm(
        `¿Eliminar el registro de ${formatValue(entry.value)} ${benchmark.unit} (${formatDate(entry.date)})?`,
      )
    ) {
      return;
    }
    await onRemoveEntry(benchmark.id, entry.id);
  };

  const activeStats = activeBenchmark ? computeBenchmarkStats(activeBenchmark.entries) : null;

  return (
    <div className="mx-auto w-full max-w-[1260px]">
      {benchmarks.length === 0 ? (
        <section className="rumbo-panel mx-auto max-w-[560px] space-y-4 p-6 text-center">
          <div
            className="mx-auto grid h-12 w-12 place-items-center rounded-2xl"
            style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
          >
            <Dumbbell className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h2
              className="text-lg font-extrabold"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
            >
              Tus marcas clave (PRs)
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Registra solo los 3 a 5 levantamientos o métricas que te importan, sin cargar cada
              serie. Verás tu última marca, tu máximo histórico y tu media.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1">
            {BENCHMARK_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => openCreateModal(preset)}
                className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-extrabold transition-colors"
                style={{
                  borderColor: 'var(--border-default)',
                  backgroundColor: 'var(--bg-canvas)',
                  color: 'var(--text-primary)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                {preset.name}
              </button>
            ))}
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="inline-flex items-center gap-2 rounded-2xl px-5 py-2.5 text-sm font-extrabold transition-transform active:scale-[0.99]"
              style={{
                backgroundColor: 'var(--primary)',
                color: 'var(--primary-fg)',
                boxShadow: '0 6px 16px -8px color-mix(in srgb, var(--primary) 70%, transparent)',
              }}
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              Nueva marca personalizada
            </button>
          </div>
        </section>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)] lg:items-start">
          <aside className="space-y-3 lg:sticky lg:top-0">
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-xs font-extrabold tracking-wider uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                Mis marcas ({benchmarks.length})
              </h2>
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-extrabold transition-colors"
                style={{
                  borderColor: 'var(--border-default)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--primary)',
                }}
              >
                <Plus className="h-3.5 w-3.5 stroke-[2.6]" />
                Nueva
              </button>
            </div>

            <div className="space-y-2.5">
              {benchmarks.map((benchmark) => {
                const stats = computeBenchmarkStats(benchmark.entries);
                const isSelected = activeBenchmark?.id === benchmark.id;
                return (
                  <button
                    key={benchmark.id}
                    type="button"
                    onClick={() => setSelectedId(benchmark.id)}
                    className="rumbo-panel block w-full p-3.5 text-left transition-all"
                    style={{
                      borderColor: isSelected ? 'var(--primary)' : 'var(--border-default)',
                      boxShadow: isSelected
                        ? '0 0 0 3px color-mix(in srgb, var(--primary) 18%, transparent), var(--shadow-hud)'
                        : undefined,
                    }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className="truncate text-sm font-extrabold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {benchmark.name}
                      </span>
                      {stats.totalDelta !== null && stats.totalDelta !== 0 && (
                        <span
                          className="inline-flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                          style={{
                            backgroundColor:
                              stats.totalDelta > 0
                                ? 'var(--status-done-bg)'
                                : 'var(--bg-subtle)',
                            color:
                              stats.totalDelta > 0
                                ? 'var(--status-done)'
                                : 'var(--text-secondary)',
                          }}
                        >
                          {stats.totalDelta > 0 ? '+' : ''}
                          {stats.totalDelta} {benchmark.unit}
                        </span>
                      )}
                    </div>

                    {stats.latest ? (
                      <>
                        <div className="mt-2 flex items-baseline gap-1.5">
                          <span
                            className="text-2xl leading-none font-extrabold"
                            style={{
                              fontFamily: 'var(--font-display)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {formatValue(stats.latest.value)}
                          </span>
                          <span
                            className="text-xs font-extrabold"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {benchmark.unit}
                          </span>
                          {stats.latest.reps && (
                            <span
                              className="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold"
                              style={{
                                backgroundColor: 'var(--bg-canvas)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              × {stats.latest.reps}
                            </span>
                          )}
                          <span
                            className="ml-auto text-[10px] font-bold"
                            style={{ color: 'var(--text-muted)' }}
                          >
                            {formatShortDate(stats.latest.date)}
                          </span>
                        </div>
                        <div
                          className="mt-2 flex items-center gap-3 text-[10px] font-bold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          <span>
                            Máx:{' '}
                            <strong style={{ color: 'var(--text-secondary)' }}>
                              {formatValue(stats.best!.value)} {benchmark.unit}
                            </strong>
                          </span>
                          <span>
                            Media:{' '}
                            <strong style={{ color: 'var(--text-secondary)' }}>
                              {formatValue(stats.average!)} {benchmark.unit}
                            </strong>
                          </span>
                        </div>
                      </>
                    ) : (
                      <p className="mt-1.5 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                        Sin marcas registradas todavía
                      </p>
                    )}
                  </button>
                );
              })}
            </div>
          </aside>

          {activeBenchmark && activeStats && (
            <section className="rumbo-panel space-y-5 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p
                    className="text-[10px] font-extrabold tracking-wider uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Marca clave · {activeBenchmark.entries.length}{' '}
                    {activeBenchmark.entries.length === 1 ? 'registro' : 'registros'}
                  </p>
                  <h3
                    className="mt-0.5 text-2xl font-extrabold"
                    style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
                  >
                    {activeBenchmark.name}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openLogModal(activeBenchmark)}
                    className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold transition-transform active:scale-[0.99]"
                    style={{
                      backgroundColor: 'var(--primary)',
                      color: 'var(--primary-fg)',
                      boxShadow:
                        '0 6px 16px -8px color-mix(in srgb, var(--primary) 70%, transparent)',
                    }}
                  >
                    <Plus className="h-4 w-4 stroke-[3]" />
                    Registrar marca
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleDeleteBenchmark(activeBenchmark)}
                    aria-label={`Eliminar marca ${activeBenchmark.name}`}
                    title="Eliminar esta marca"
                    className="grid h-9 w-9 place-items-center rounded-full border transition-opacity disabled:opacity-30"
                    style={{
                      borderColor: 'var(--border-default)',
                      color: 'var(--status-conflict)',
                      backgroundColor: 'var(--bg-canvas)',
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {activeStats.latest ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <div
                      className="rounded-2xl border p-3.5"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'color-mix(in srgb, var(--border-default) 70%, transparent)',
                      }}
                    >
                      <p
                        className="text-[10px] font-extrabold tracking-wider uppercase"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Última marca
                      </p>
                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span
                          className="text-3xl leading-none font-extrabold"
                          style={{
                            fontFamily: 'var(--font-display)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {formatValue(activeStats.latest.value)}
                        </span>
                        <span
                          className="text-xs font-extrabold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {activeBenchmark.unit}
                        </span>
                        {activeStats.latest.reps && (
                          <span
                            className="text-xs font-extrabold"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            × {activeStats.latest.reps}
                          </span>
                        )}
                      </div>
                      <div
                        className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold"
                        style={{
                          color:
                            activeStats.latestDelta === null || activeStats.latestDelta === 0
                              ? 'var(--text-muted)'
                              : activeStats.latestDelta > 0
                                ? 'var(--status-done)'
                                : 'var(--text-secondary)',
                        }}
                      >
                        {activeStats.latestDelta !== null && activeStats.latestDelta !== 0 ? (
                          activeStats.latestDelta > 0 ? (
                            <TrendingUp className="h-3.5 w-3.5" />
                          ) : (
                            <TrendingDown className="h-3.5 w-3.5" />
                          )
                        ) : null}
                        {activeStats.latestDelta === null
                          ? formatDate(activeStats.latest.date)
                          : activeStats.latestDelta === 0
                            ? 'Igual a la anterior'
                            : `${activeStats.latestDelta > 0 ? '+' : ''}${activeStats.latestDelta} ${activeBenchmark.unit} vs anterior`}
                      </div>
                    </div>

                    <div
                      className="rounded-2xl border p-3.5"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'color-mix(in srgb, var(--border-default) 70%, transparent)',
                      }}
                    >
                      <p
                        className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider uppercase"
                        style={{ color: 'var(--status-done)' }}
                      >
                        <Award className="h-3.5 w-3.5" />
                        Máximo (PR)
                      </p>
                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span
                          className="text-3xl leading-none font-extrabold"
                          style={{
                            fontFamily: 'var(--font-display)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {formatValue(activeStats.best!.value)}
                        </span>
                        <span
                          className="text-xs font-extrabold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {activeBenchmark.unit}
                        </span>
                        {activeStats.best!.reps && (
                          <span
                            className="text-xs font-extrabold"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            × {activeStats.best!.reps}
                          </span>
                        )}
                      </div>
                      <p className="mt-1.5 text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                        Logrado el {formatDate(activeStats.best!.date)}
                      </p>
                    </div>

                    <div
                      className="rounded-2xl border p-3.5"
                      style={{
                        backgroundColor: 'var(--bg-canvas)',
                        borderColor: 'color-mix(in srgb, var(--border-default) 70%, transparent)',
                      }}
                    >
                      <p
                        className="text-[10px] font-extrabold tracking-wider uppercase"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Media
                      </p>
                      <div className="mt-1.5 flex items-baseline gap-1.5">
                        <span
                          className="text-3xl leading-none font-extrabold"
                          style={{
                            fontFamily: 'var(--font-display)',
                            color: 'var(--text-primary)',
                          }}
                        >
                          {formatValue(activeStats.average!)}
                        </span>
                        <span
                          className="text-xs font-extrabold"
                          style={{ color: 'var(--text-muted)' }}
                        >
                          {activeBenchmark.unit}
                        </span>
                      </div>
                      <p className="mt-1.5 text-[11px] font-bold" style={{ color: 'var(--text-muted)' }}>
                        Promedio de {activeBenchmark.entries.length}{' '}
                        {activeBenchmark.entries.length === 1 ? 'toma' : 'tomas'}
                      </p>
                    </div>
                  </div>

                  <BenchmarkTrendChart
                    entries={activeBenchmark.entries}
                    unit={activeBenchmark.unit}
                  />

                  <div className="space-y-2">
                    <h4
                      className="text-[11px] font-extrabold tracking-wider uppercase"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Historial
                    </h4>
                    <div className="space-y-1.5">
                      {activeBenchmark.entries.map((entry) => {
                        const isPr = entry.id === activeStats.best?.id;
                        return (
                          <div
                            key={entry.id}
                            className="flex items-center gap-3 rounded-2xl border px-3.5 py-2.5"
                            style={{
                              backgroundColor: 'var(--bg-canvas)',
                              borderColor:
                                'color-mix(in srgb, var(--border-default) 65%, transparent)',
                            }}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className="text-sm font-extrabold"
                                  style={{ color: 'var(--text-primary)' }}
                                >
                                  {formatValue(entry.value)} {activeBenchmark.unit}
                                </span>
                                {entry.reps && (
                                  <span
                                    className="rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                                    style={{
                                      backgroundColor: 'var(--bg-surface)',
                                      color: 'var(--text-secondary)',
                                    }}
                                  >
                                    × {entry.reps} reps
                                  </span>
                                )}
                                {isPr && (
                                  <span
                                    className="inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
                                    style={{
                                      backgroundColor: 'var(--status-done-bg)',
                                      color: 'var(--status-done)',
                                    }}
                                  >
                                    <Award className="h-3 w-3" />
                                    PR
                                  </span>
                                )}
                                <span
                                  className="text-[11px] font-bold"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  {formatDate(entry.date)}
                                </span>
                              </div>
                              {entry.note && (
                                <p
                                  className="mt-1 text-xs leading-snug"
                                  style={{ color: 'var(--text-secondary)' }}
                                >
                                  {entry.note}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleRemoveEntry(activeBenchmark, entry)}
                              aria-label={`Eliminar marca del ${formatDate(entry.date)}`}
                              title="Eliminar registro"
                              className="grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-opacity disabled:opacity-30"
                              style={{
                                borderColor: 'var(--border-default)',
                                color: 'var(--text-muted)',
                                backgroundColor: 'var(--bg-surface)',
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <div
                  className="rounded-2xl border border-dashed px-4 py-10 text-center"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                >
                  <p className="text-xs font-bold">Todavía no registraste marcas para {activeBenchmark.name}.</p>
                  <button
                    type="button"
                    onClick={() => openLogModal(activeBenchmark)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-extrabold"
                    style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[3]" />
                    Cargar primera marca
                  </button>
                </div>
              )}
            </section>
          )}
        </div>
      )}

      {createOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
            onClick={() => setCreateOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Nueva marca clave"
          >
            <div
              className="w-full space-y-4 rounded-t-3xl border p-5 shadow-2xl sm:max-w-[440px] sm:rounded-3xl"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <h3
                  className="text-base font-extrabold"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  Nueva marca clave
                </h3>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  aria-label="Cerrar"
                  className="grid h-8 w-8 place-items-center rounded-full border"
                  style={{
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                    backgroundColor: 'var(--bg-canvas)',
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-extrabold" style={{ color: 'var(--text-muted)' }}>
                  Ejercicio o métrica
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(event) => setNewName(event.target.value)}
                  maxLength={60}
                  placeholder="Ej. Press banca, Sentadilla, Dominadas"
                  className="rumbo-input"
                  autoFocus
                />
                <div className="flex flex-wrap gap-1.5">
                  {BENCHMARK_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => {
                        setNewName(preset.name);
                        setNewUnit(preset.unit);
                      }}
                      className="rounded-full border px-2.5 py-0.5 text-[10px] font-bold"
                      style={{
                        borderColor: 'var(--border-default)',
                        backgroundColor: 'var(--bg-canvas)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-[11px] font-extrabold" style={{ color: 'var(--text-muted)' }}>
                  Unidad
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {UNIT_PRESETS.map((unit) => {
                    const active = !customUnitOpen && newUnit === unit;
                    return (
                      <button
                        key={unit}
                        type="button"
                        onClick={() => {
                          setNewUnit(unit);
                          setCustomUnitOpen(false);
                        }}
                        className="rounded-full border px-3 py-1 text-[11px] font-extrabold transition-colors"
                        style={{
                          borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                          backgroundColor: active ? 'var(--primary-soft)' : 'var(--bg-canvas)',
                          color: active ? 'var(--primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {unit}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      setCustomUnitOpen(true);
                      if ((UNIT_PRESETS as readonly string[]).includes(newUnit)) {
                        setNewUnit('');
                      }
                    }}
                    className="rounded-full border px-3 py-1 text-[11px] font-extrabold transition-colors"
                    style={{
                      borderColor: customUnitOpen ? 'var(--primary)' : 'var(--border-default)',
                      backgroundColor: customUnitOpen ? 'var(--primary-soft)' : 'var(--bg-canvas)',
                      color: customUnitOpen ? 'var(--primary)' : 'var(--text-secondary)',
                    }}
                  >
                    Otra...
                  </button>
                </div>
                {customUnitOpen && (
                  <input
                    type="text"
                    value={newUnit}
                    onChange={(event) => setNewUnit(event.target.value)}
                    maxLength={12}
                    placeholder="Ej. seg, m, discos..."
                    aria-label="Unidad personalizada"
                    className="rumbo-input py-1.5 text-xs font-bold"
                    autoFocus
                  />
                )}
              </div>

              <div
                className="space-y-3 rounded-2xl border p-3.5"
                style={{
                  borderColor: 'var(--border-default)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <p
                  className="text-[10px] font-extrabold tracking-wider uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Primera marca (opcional)
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                      Marca ({newUnit || 'kg'})
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      step="0.5"
                      min="0.1"
                      value={initialValue}
                      onChange={(event) => setInitialValue(event.target.value)}
                      placeholder="Ej. 60"
                      className="rumbo-input py-1.5 text-sm font-extrabold"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                      Reps (opcional)
                    </span>
                    <input
                      type="number"
                      inputMode="numeric"
                      step="1"
                      min="1"
                      value={initialReps}
                      onChange={(event) => setInitialReps(event.target.value)}
                      placeholder="Ej. 5"
                      className="rumbo-input py-1.5 text-sm font-extrabold"
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={initialNote}
                  onChange={(event) => setInitialNote(event.target.value)}
                  maxLength={240}
                  placeholder="Nota corta (opcional)"
                  className="rumbo-input py-1.5 text-xs"
                />
                <label
                  className="flex items-center gap-2 text-[11px] font-bold"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <CalendarDays className="h-3.5 w-3.5" />
                  Fecha
                  <input
                    type="date"
                    value={initialDate}
                    max={todayIsoDate()}
                    onChange={(event) => setInitialDate(event.target.value)}
                    className="rumbo-input ml-auto w-auto py-1 text-[11px]"
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => void handleCreateSubmit()}
                disabled={!newName.trim() || saving || busy}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-extrabold transition-transform active:scale-[0.99] disabled:opacity-50"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                {saving ? 'Guardando...' : 'Crear marca'}
              </button>
            </div>
          </div>,
          document.body,
        )}

      {logOpen &&
        activeBenchmark &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
            onClick={() => setLogOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={`Registrar marca en ${activeBenchmark.name}`}
          >
            <div
              className="w-full space-y-4 rounded-t-3xl border p-5 shadow-2xl sm:max-w-[420px] sm:rounded-3xl"
              style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
              onClick={(event) => event.stopPropagation()}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p
                    className="text-[10px] font-extrabold tracking-wider uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Registrar marca
                  </p>
                  <h3
                    className="text-base font-extrabold"
                    style={{ fontFamily: 'var(--font-display)' }}
                  >
                    {activeBenchmark.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLogOpen(false)}
                  aria-label="Cerrar"
                  className="grid h-8 w-8 place-items-center rounded-full border"
                  style={{
                    borderColor: 'var(--border-default)',
                    color: 'var(--text-secondary)',
                    backgroundColor: 'var(--bg-canvas)',
                  }}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center justify-center gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0.1"
                  value={entryValue}
                  onChange={(event) => setEntryValue(event.target.value)}
                  placeholder="0.0"
                  aria-label={`Valor en ${activeBenchmark.unit}`}
                  className="w-28 border-none bg-transparent text-center text-[34px] font-extrabold outline-none"
                  style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
                  autoFocus
                />
                <span className="text-lg font-extrabold" style={{ color: 'var(--text-muted)' }}>
                  {activeBenchmark.unit}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block space-y-1">
                  <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                    Reps (opcional)
                  </span>
                  <input
                    type="number"
                    inputMode="numeric"
                    step="1"
                    min="1"
                    value={entryReps}
                    onChange={(event) => setEntryReps(event.target.value)}
                    placeholder="Ej. 5"
                    className="rumbo-input py-2 text-xs font-bold"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-[10px] font-bold" style={{ color: 'var(--text-muted)' }}>
                    Fecha
                  </span>
                  <input
                    type="date"
                    value={entryDate}
                    max={todayIsoDate()}
                    onChange={(event) => setEntryDate(event.target.value)}
                    className="rumbo-input py-2 text-xs font-bold"
                  />
                </label>
              </div>

              <input
                type="text"
                value={entryNote}
                onChange={(event) => setEntryNote(event.target.value)}
                maxLength={240}
                placeholder="Sensación, técnica o nota corta (opcional)"
                aria-label="Nota"
                className="rumbo-input py-2.5 text-xs"
              />

              <button
                type="button"
                onClick={() => void handleLogSubmit()}
                disabled={
                  !entryValue.trim() ||
                  !Number.isFinite(Number(entryValue.replace(',', '.'))) ||
                  Number(entryValue.replace(',', '.')) <= 0 ||
                  saving ||
                  busy
                }
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-extrabold transition-transform active:scale-[0.99] disabled:opacity-50"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                {saving ? 'Guardando...' : 'Guardar marca'}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
