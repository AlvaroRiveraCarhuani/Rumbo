import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeftRight,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Flame,
  Image as ImageIcon,
  Maximize2,
  Pencil,
  Plus,
  Scale,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import type { ProgressEntry } from '@rumbo/core';
import { resolveApiUrl } from '../../api/rumbo-client';

type WeightGoalMode = 'lose' | 'neutral' | 'gain';

const WEIGHT_GOAL_OPTIONS: readonly { readonly value: WeightGoalMode; readonly label: string }[] = [
  { value: 'lose', label: 'Bajar' },
  { value: 'neutral', label: 'Neutro' },
  { value: 'gain', label: 'Subir' },
];

function readWeightGoal(goalId: string): WeightGoalMode {
  if (typeof window === 'undefined') return 'neutral';
  try {
    const raw = window.localStorage.getItem(`rumbo:progress-weight-goal:${goalId}`);
    if (raw === 'lose' || raw === 'neutral' || raw === 'gain') return raw;
  } catch {
    // Ignore storage read errors in restricted contexts.
  }
  return 'neutral';
}

function saveWeightGoal(goalId: string, mode: WeightGoalMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`rumbo:progress-weight-goal:${goalId}`, mode);
  } catch {
    // Ignore storage write errors in restricted contexts.
  }
}

function resolveDeltaStyle(
  delta: number | null,
  mode: WeightGoalMode,
): { readonly color: string; readonly bg: string } {
  if (delta === null || delta === 0 || mode === 'neutral') {
    return { color: 'var(--text-secondary)', bg: 'var(--bg-subtle)' };
  }
  const isPositive = mode === 'lose' ? delta < 0 : delta > 0;
  return isPositive
    ? { color: 'var(--status-done)', bg: 'var(--status-done-bg)' }
    : { color: 'var(--status-risk)', bg: 'var(--status-risk-bg)' };
}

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

function diffDaysBetween(isoA: string, isoB: string): number | null {
  const a = new Date(`${isoA}T00:00:00Z`).getTime();
  const b = new Date(`${isoB}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round(Math.abs(b - a) / 86_400_000);
}

function formatWeight(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

const ROW_HEIGHT = 102;
const TOP_PADDING = 58;
const BOTTOM_PADDING = 48;
const PUCK_WIDTH = 68;
const PUCK_HEIGHT = 54;
const LATEST_PUCK_WIDTH = 82;
const LATEST_PUCK_HEIGHT = 65;

interface TrailPoint {
  readonly x: number;
  readonly y: number;
}

function buildSmoothTrailPath(points: readonly TrailPoint[]): string {
  if (points.length < 2) return '';
  if (points.length === 2) {
    const [p0, p1] = points;
    const midY = (p0!.y + p1!.y) / 2;
    return `M ${p0!.x.toFixed(1)} ${p0!.y.toFixed(1)} C ${p0!.x.toFixed(1)} ${midY.toFixed(1)}, ${p1!.x.toFixed(1)} ${midY.toFixed(1)}, ${p1!.x.toFixed(1)} ${p1!.y.toFixed(1)}`;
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

function useContainerWidth() {
  const ref = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const update = () => setWidth(node.clientWidth);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(min-width: 1024px)').matches : false,
  );
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const media = window.matchMedia('(min-width: 1024px)');
    const handleChange = () => setIsDesktop(media.matches);
    handleChange();
    media.addEventListener('change', handleChange);
    return () => media.removeEventListener('change', handleChange);
  }, []);
  return isDesktop;
}

type WeightedEntry = ProgressEntry & { readonly weightKg: number };
type PhotoEntry = ProgressEntry & { readonly photoUrl: string };

interface WeightTrendCardProps {
  readonly weighted: readonly WeightedEntry[];
  readonly activeEntryId: string | null;
  readonly weightGoal: WeightGoalMode;
  readonly onSelectEntry: (entryId: string) => void;
}

function WeightTrendCard({
  weighted,
  activeEntryId,
  weightGoal,
  onSelectEntry,
}: WeightTrendCardProps) {
  const gradientId = useId();
  if (weighted.length < 2) return null;

  const chronological = [...weighted].reverse();
  const weights = chronological.map((entry) => entry.weightKg);
  const minWeight = Math.min(...weights);
  const maxWeight = Math.max(...weights);
  const firstWeight = chronological[0]!.weightKg;
  const latestWeight = chronological[chronological.length - 1]!.weightKg;
  const totalDelta = Math.round((latestWeight - firstWeight) * 10) / 10;
  const deltaStyle = resolveDeltaStyle(totalDelta, weightGoal);
  const strokeColor =
    weightGoal === 'neutral' || totalDelta === 0 ? 'var(--primary)' : deltaStyle.color;

  const chartWidth = 248;
  const chartHeight = 96;
  const padX = 12;
  const padTop = 18;
  const padBottom = 16;
  const plotWidth = chartWidth - padX * 2;
  const plotHeight = chartHeight - padTop - padBottom;
  const span = maxWeight - minWeight;

  const points: readonly TrailPoint[] = chronological.map((entry, index) => {
    const x =
      chronological.length === 1
        ? chartWidth / 2
        : padX + (index / (chronological.length - 1)) * plotWidth;
    const normalized = span === 0 ? 0.5 : (entry.weightKg - minWeight) / span;
    const y = padTop + (1 - normalized) * plotHeight;
    return { x, y };
  });

  const linePath = buildSmoothTrailPath(points);
  const firstPoint = points[0]!;
  const lastPoint = points[points.length - 1]!;
  const areaPath = `${linePath} L ${lastPoint.x.toFixed(1)} ${(chartHeight - padBottom + 4).toFixed(1)} L ${firstPoint.x.toFixed(1)} ${(chartHeight - padBottom + 4).toFixed(1)} Z`;

  return (
    <section className="rumbo-panel space-y-3 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3
          className="text-xs font-extrabold tracking-wider uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          Evolución de peso
        </h3>
        <span
          className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-extrabold"
          style={{ backgroundColor: deltaStyle.bg, color: deltaStyle.color }}
        >
          {totalDelta !== 0 ? (
            totalDelta < 0 ? (
              <TrendingDown className="h-3 w-3" />
            ) : (
              <TrendingUp className="h-3 w-3" />
            )
          ) : null}
          {totalDelta === 0
            ? 'Estable'
            : `${totalDelta > 0 ? '+' : ''}${totalDelta} kg total`}
        </span>
      </div>

      <div
        className="rounded-2xl border px-2 pt-2 pb-1.5"
        style={{
          backgroundColor: 'var(--bg-canvas)',
          borderColor: 'color-mix(in srgb, var(--border-default) 70%, transparent)',
        }}
      >
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-[96px] w-full overflow-visible"
          role="img"
          aria-label={`Evolución de peso desde ${formatWeight(firstWeight)} kg hasta ${formatWeight(latestWeight)} kg`}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.01" />
            </linearGradient>
          </defs>

          <line
            x1={padX}
            y1={padTop}
            x2={chartWidth - padX}
            y2={padTop}
            stroke="color-mix(in srgb, var(--border-strong) 30%, transparent)"
            strokeDasharray="3 4"
            strokeWidth={1}
          />
          <line
            x1={padX}
            y1={chartHeight - padBottom}
            x2={chartWidth - padX}
            y2={chartHeight - padBottom}
            stroke="color-mix(in srgb, var(--border-strong) 30%, transparent)"
            strokeDasharray="3 4"
            strokeWidth={1}
          />

          <text
            x={padX}
            y={padTop - 5}
            fontSize="9"
            fontWeight="700"
            fill="var(--text-muted)"
          >
            {formatWeight(maxWeight)} kg
          </text>
          <text
            x={chartWidth - padX}
            y={chartHeight - padBottom + 11}
            textAnchor="end"
            fontSize="9"
            fontWeight="700"
            fill="var(--text-muted)"
          >
            {formatWeight(minWeight)} kg
          </text>

          <path d={areaPath} fill={`url(#${gradientId})`} />
          <path
            d={linePath}
            fill="none"
            stroke={strokeColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {chronological.map((entry, index) => {
            const point = points[index]!;
            const isSelected = entry.id === activeEntryId;
            return (
              <g
                key={entry.id}
                onClick={() => onSelectEntry(entry.id)}
                style={{ cursor: 'pointer' }}
              >
                <title>
                  {formatShortDate(entry.date)} · {formatWeight(entry.weightKg)} kg
                </title>
                <circle cx={point.x} cy={point.y} r={10} fill="transparent" />
                {isSelected && (
                  <circle
                    cx={point.x}
                    cy={point.y}
                    r={7.5}
                    fill={`color-mix(in srgb, ${strokeColor} 22%, transparent)`}
                  />
                )}
                <circle
                  cx={point.x}
                  cy={point.y}
                  r={isSelected ? 4.5 : 3.2}
                  fill={isSelected ? strokeColor : 'var(--bg-surface)'}
                  stroke={strokeColor}
                  strokeWidth={2}
                />
              </g>
            );
          })}
        </svg>
        <div
          className="mt-0.5 flex items-center justify-between px-1 text-[10px] font-bold"
          style={{ color: 'var(--text-muted)' }}
        >
          <span>{formatShortDate(chronological[0]!.date)}</span>
          <span>{formatShortDate(chronological[chronological.length - 1]!.date)}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl px-2 py-1.5" style={{ backgroundColor: 'var(--bg-canvas)' }}>
          <div
            className="text-[9px] font-extrabold tracking-wide uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Inicio
          </div>
          <div className="mt-0.5 text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
            {formatWeight(firstWeight)} kg
          </div>
        </div>
        <div className="rounded-xl px-2 py-1.5" style={{ backgroundColor: 'var(--bg-canvas)' }}>
          <div
            className="text-[9px] font-extrabold tracking-wide uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Mínimo
          </div>
          <div className="mt-0.5 text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
            {formatWeight(minWeight)} kg
          </div>
        </div>
        <div className="rounded-xl px-2 py-1.5" style={{ backgroundColor: 'var(--bg-canvas)' }}>
          <div
            className="text-[9px] font-extrabold tracking-wide uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Máximo
          </div>
          <div className="mt-0.5 text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
            {formatWeight(maxWeight)} kg
          </div>
        </div>
      </div>
    </section>
  );
}

interface EntryDetailContentProps {
  readonly entry: ProgressEntry;
  readonly index: number;
  readonly total: number;
  readonly delta: number | null;
  readonly weightGoal: WeightGoalMode;
  readonly busy: boolean;
  readonly onEdit: () => void;
  readonly onRemove: () => void;
  readonly onViewPhoto: (url: string, title: string) => void;
  readonly onPrev: () => void;
  readonly onNext: () => void;
  readonly onClose?: () => void;
}

function EntryDetailContent({
  entry,
  index,
  total,
  delta,
  weightGoal,
  busy,
  onEdit,
  onRemove,
  onViewPhoto,
  onPrev,
  onNext,
  onClose,
}: EntryDetailContentProps) {
  const deltaStyle = resolveDeltaStyle(delta, weightGoal);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p
            className="text-[10px] font-extrabold tracking-wider uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            {index === 0 ? 'Último registro' : `Registro · ${index + 1} de ${total}`}
          </p>
          <h3
            className="mt-0.5 text-lg font-extrabold"
            style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
          >
            {formatDate(entry.date)}
          </h3>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            disabled={busy}
            onClick={onEdit}
            aria-label={`Editar registro del ${formatDate(entry.date)}`}
            title="Editar registro"
            className="grid h-8 w-8 place-items-center rounded-full border transition-opacity disabled:opacity-30"
            style={{
              borderColor: 'var(--border-default)',
              color: 'var(--text-secondary)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onRemove}
            aria-label={`Eliminar registro del ${formatDate(entry.date)}`}
            title="Eliminar registro"
            className="grid h-8 w-8 place-items-center rounded-full border transition-opacity disabled:opacity-30"
            style={{
              borderColor: 'var(--border-default)',
              color: 'var(--status-conflict)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            <Trash2 className="h-4 w-4" />
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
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
          )}
        </div>
      </div>

      {entry.photoUrl ? (
        <div
          className="group relative h-[260px] overflow-hidden rounded-2xl border sm:h-[300px]"
          style={{
            borderColor: 'var(--border-default)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <button
            type="button"
            onClick={() =>
              onViewPhoto(resolveApiUrl(entry.photoUrl!), `Progreso · ${formatDate(entry.date)}`)
            }
            className="block h-full w-full"
            style={{ cursor: 'zoom-in' }}
            aria-label={`Ver foto completa del ${formatDate(entry.date)}`}
            title="Ver foto completa"
          >
            <img
              src={resolveApiUrl(entry.photoUrl)}
              alt={`Progreso del ${formatDate(entry.date)}`}
              className="h-full w-full object-contain"
            />
            <span
              className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-extrabold opacity-85 transition-opacity group-hover:opacity-100"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-primary)',
              }}
            >
              <Maximize2 className="h-3 w-3" />
              Ampliar
            </span>
          </button>
        </div>
      ) : (
        <div
          className="flex items-center gap-2.5 rounded-2xl border border-dashed px-3.5 py-3 text-[11px] font-bold"
          style={{
            borderColor: 'var(--border-default)',
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-muted)',
          }}
        >
          <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Sin foto en este registro</span>
        </div>
      )}

      {typeof entry.weightKg === 'number' && (
        <div>
          <div className="flex items-baseline gap-1.5">
            <span
              className="text-[38px] leading-none font-extrabold"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
            >
              {formatWeight(entry.weightKg)}
            </span>
            <span className="text-sm font-extrabold" style={{ color: 'var(--text-muted)' }}>
              kg
            </span>
          </div>
          <div
            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold"
            style={{ color: delta === null ? 'var(--text-muted)' : deltaStyle.color }}
          >
            {delta !== null && delta !== 0 ? (
              delta < 0 ? (
                <TrendingDown className="h-3.5 w-3.5" />
              ) : (
                <TrendingUp className="h-3.5 w-3.5" />
              )
            ) : null}
            {delta === null
              ? 'Primer peso registrado'
              : delta === 0
                ? 'Sin cambio vs anterior'
                : `${delta > 0 ? '+' : ''}${delta} kg vs anterior`}
          </div>
        </div>
      )}

      {entry.note && (
        <p
          className="rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-secondary)',
            border: '1px solid color-mix(in srgb, var(--border-default) 70%, transparent)',
          }}
        >
          {entry.note}
        </p>
      )}

      <div
        className="flex items-center justify-between gap-2 border-t pt-3"
        style={{ borderColor: 'color-mix(in srgb, var(--border-default) 65%, transparent)' }}
      >
        <button
          type="button"
          disabled={index <= 0}
          onClick={onPrev}
          aria-label="Registro más reciente"
          title="Registro más reciente"
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-extrabold transition-opacity disabled:opacity-30"
          style={{
            borderColor: 'var(--border-default)',
            color: 'var(--text-primary)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          <ChevronLeft className="h-4 w-4" />
          Reciente
        </button>
        <span className="text-[11px] font-extrabold" style={{ color: 'var(--text-muted)' }}>
          {index + 1} / {total}
        </span>
        <button
          type="button"
          disabled={index >= total - 1}
          onClick={onNext}
          aria-label="Registro más antiguo"
          title="Registro más antiguo"
          className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-extrabold transition-opacity disabled:opacity-30"
          style={{
            borderColor: 'var(--border-default)',
            color: 'var(--text-primary)',
            backgroundColor: 'var(--bg-canvas)',
          }}
        >
          Anterior
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

interface PhotoCompareModalProps {
  readonly photoEntries: readonly PhotoEntry[];
  readonly leftId: string;
  readonly rightId: string;
  readonly weightGoal: WeightGoalMode;
  readonly onChangeLeft: (id: string) => void;
  readonly onChangeRight: (id: string) => void;
  readonly onSwap: () => void;
  readonly onViewPhoto: (url: string, title: string) => void;
  readonly onClose: () => void;
}

function PhotoCompareModal({
  photoEntries,
  leftId,
  rightId,
  weightGoal,
  onChangeLeft,
  onChangeRight,
  onSwap,
  onViewPhoto,
  onClose,
}: PhotoCompareModalProps) {
  const leftEntry = photoEntries.find((entry) => entry.id === leftId) ?? photoEntries[photoEntries.length - 1]!;
  const rightEntry = photoEntries.find((entry) => entry.id === rightId) ?? photoEntries[0]!;
  const days = diffDaysBetween(leftEntry.date, rightEntry.date);
  const weightDiff =
    typeof leftEntry.weightKg === 'number' && typeof rightEntry.weightKg === 'number'
      ? Math.round((rightEntry.weightKg - leftEntry.weightKg) * 10) / 10
      : null;
  const diffStyle = resolveDeltaStyle(weightDiff, weightGoal);

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  return createPortal(
    <div
      className="fixed inset-0 z-[68] flex items-center justify-center overflow-y-auto bg-black/65 p-3 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Comparar fotos de progreso"
    >
      <div
        className="w-full max-w-[920px] space-y-4 rounded-3xl border p-4 shadow-2xl sm:p-5"
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-default)' }}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3
              className="text-base font-extrabold"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
            >
              Antes vs. Después
            </h3>
            {days !== null && (
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}
              >
                {days === 0 ? 'Mismo día' : `${days} ${days === 1 ? 'día' : 'días'}`}
              </span>
            )}
            {weightDiff !== null && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
                style={{ backgroundColor: diffStyle.bg, color: diffStyle.color }}
              >
                {weightDiff !== 0 ? (
                  weightDiff < 0 ? (
                    <TrendingDown className="h-3 w-3" />
                  ) : (
                    <TrendingUp className="h-3 w-3" />
                  )
                ) : null}
                {weightDiff === 0
                  ? 'Sin cambio de peso'
                  : `${weightDiff > 0 ? '+' : ''}${weightDiff} kg`}
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onSwap}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-extrabold"
              style={{
                borderColor: 'var(--border-default)',
                backgroundColor: 'var(--bg-canvas)',
                color: 'var(--text-secondary)',
              }}
              title="Intercambiar lados"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Intercambiar
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar comparador"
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
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            { label: 'Antes', entry: leftEntry, onChange: onChangeLeft, id: 'compare-left' },
            { label: 'Después', entry: rightEntry, onChange: onChangeRight, id: 'compare-right' },
          ].map(({ label, entry, onChange, id }) => (
            <div key={id} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={id}
                  className="text-[10px] font-extrabold tracking-wider uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {label}
                </label>
                <select
                  id={id}
                  value={entry.id}
                  onChange={(event) => onChange(event.target.value)}
                  className="rumbo-input w-auto py-1 text-[11px] font-bold"
                >
                  {photoEntries.map((option) => (
                    <option key={option.id} value={option.id}>
                      {formatDate(option.date)}
                      {typeof option.weightKg === 'number' ? ` · ${formatWeight(option.weightKg)} kg` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div
                className="group relative h-[300px] overflow-hidden rounded-2xl border sm:h-[380px]"
                style={{
                  borderColor: 'var(--border-default)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    onViewPhoto(resolveApiUrl(entry.photoUrl), `${label} · ${formatDate(entry.date)}`)
                  }
                  className="block h-full w-full"
                  style={{ cursor: 'zoom-in' }}
                  aria-label={`Ampliar foto de ${formatDate(entry.date)}`}
                >
                  <img
                    src={resolveApiUrl(entry.photoUrl)}
                    alt={`${label} — ${formatDate(entry.date)}`}
                    className="h-full w-full object-contain"
                  />
                  <span
                    className="pointer-events-none absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-extrabold opacity-80 transition-opacity group-hover:opacity-100"
                    style={{
                      backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
                      borderColor: 'var(--border-default)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <Maximize2 className="h-3 w-3" />
                    Ampliar
                  </span>
                </button>
              </div>

              <div className="flex items-baseline justify-between gap-2 px-0.5">
                <span className="text-xs font-extrabold" style={{ color: 'var(--text-primary)' }}>
                  {formatDate(entry.date)}
                </span>
                <span className="text-xs font-extrabold" style={{ color: 'var(--text-secondary)' }}>
                  {typeof entry.weightKg === 'number' ? `${formatWeight(entry.weightKg)} kg` : 'Sin peso'}
                </span>
              </div>
              {entry.note && (
                <p
                  className="line-clamp-2 rounded-xl px-3 py-2 text-[11px] leading-snug"
                  style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-secondary)' }}
                >
                  {entry.note}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}

interface ProgressSectionProps {
  readonly goalId: string;
  readonly entries: readonly ProgressEntry[];
  readonly busy: boolean;
  readonly weekStreak?: number;
  readonly onAdd: (input: {
    readonly date: string;
    readonly weightKg?: number;
    readonly note?: string;
    readonly photo?: File;
  }) => Promise<unknown>;
  readonly onUpdate: (
    entryId: string,
    input: {
      readonly date?: string;
      readonly weightKg?: number | null;
      readonly note?: string | null;
      readonly photo?: File;
      readonly removePhoto?: boolean;
    },
  ) => Promise<unknown>;
  readonly onRemove: (entryId: string) => Promise<unknown>;
  readonly onViewPhoto: (url: string, title: string) => void;
}

export function ProgressSection({
  goalId,
  entries,
  busy,
  weekStreak = 0,
  onAdd,
  onUpdate,
  onRemove,
  onViewPhoto,
}: ProgressSectionProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ProgressEntry | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [compareOpen, setCompareOpen] = useState(false);
  const [compareLeftId, setCompareLeftId] = useState<string>('');
  const [compareRightId, setCompareRightId] = useState<string>('');
  const [weightGoal, setWeightGoal] = useState<WeightGoalMode>(() => readWeightGoal(goalId));

  const [date, setDate] = useState(todayIsoDate);
  const [weight, setWeight] = useState('');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [photoKey, setPhotoKey] = useState(0);
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [timelineRef, timelineWidth] = useContainerWidth();
  const isDesktop = useIsDesktop();

  useEffect(() => {
    setWeightGoal(readWeightGoal(goalId));
  }, [goalId]);

  const handleChangeWeightGoal = (mode: WeightGoalMode) => {
    setWeightGoal(mode);
    saveWeightGoal(goalId, mode);
  };

  const weighted = entries.filter(
    (entry): entry is WeightedEntry => typeof entry.weightKg === 'number',
  );
  const photoEntries = entries.filter(
    (entry): entry is PhotoEntry => typeof entry.photoUrl === 'string' && entry.photoUrl.length > 0,
  );
  const latestWeight = weighted[0]?.weightKg ?? null;
  const previousWeight = weighted[1]?.weightKg ?? null;
  const weightDelta =
    latestWeight !== null && previousWeight !== null
      ? Math.round((latestWeight - previousWeight) * 10) / 10
      : null;
  const latestDeltaStyle = resolveDeltaStyle(weightDelta, weightGoal);

  const resolvedSelectedIndex = selectedId
    ? entries.findIndex((entry) => entry.id === selectedId)
    : -1;
  const activeIndex =
    resolvedSelectedIndex >= 0
      ? resolvedSelectedIndex
      : isDesktop && entries.length > 0
        ? 0
        : -1;
  const activeEntry = activeIndex >= 0 ? entries[activeIndex]! : null;
  const activeEntryId = activeEntry?.id ?? null;

  const olderWeighted =
    activeIndex >= 0
      ? entries.slice(activeIndex + 1).find((entry) => typeof entry.weightKg === 'number')
      : undefined;
  const activeDelta =
    activeEntry &&
    typeof activeEntry.weightKg === 'number' &&
    olderWeighted &&
    typeof olderWeighted.weightKg === 'number'
      ? Math.round((activeEntry.weightKg - olderWeighted.weightKg) * 10) / 10
      : null;

  const existingPhotoUrl =
    editingEntry?.photoUrl && !removeExistingPhoto ? resolveApiUrl(editingEntry.photoUrl) : null;
  const visiblePhotoPreview = photoPreview ?? existingPhotoUrl;
  const canSubmit =
    Boolean(weight.trim() || note.trim() || photo || existingPhotoUrl) && !busy && !saving;

  useEffect(() => {
    if (sheetOpen || compareOpen || entries.length === 0) return;
    if (!isDesktop && !selectedId) return;

    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.key === 'Escape' && !isDesktop && selectedId) {
        setSelectedId(null);
        return;
      }

      const currentIdx = activeIndex >= 0 ? activeIndex : 0;
      if ((event.key === 'ArrowLeft' || event.key === 'ArrowUp') && currentIdx > 0) {
        event.preventDefault();
        setSelectedId(entries[currentIdx - 1]!.id);
      } else if (
        (event.key === 'ArrowRight' || event.key === 'ArrowDown') &&
        currentIdx < entries.length - 1
      ) {
        event.preventDefault();
        setSelectedId(entries[currentIdx + 1]!.id);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [sheetOpen, compareOpen, isDesktop, selectedId, activeIndex, entries]);

  const resetForm = () => {
    setEditingEntry(null);
    setDate(todayIsoDate());
    setWeight('');
    setNote('');
    setPhoto(null);
    setRemoveExistingPhoto(false);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    setPhotoKey((prev) => prev + 1);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openCreateSheet = () => {
    resetForm();
    setSheetOpen(true);
  };

  const openEditSheet = (entry: ProgressEntry) => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setEditingEntry(entry);
    setDate(entry.date);
    setWeight(typeof entry.weightKg === 'number' ? String(entry.weightKg) : '');
    setNote(entry.note ?? '');
    setPhoto(null);
    setPhotoPreview(null);
    setRemoveExistingPhoto(false);
    setPhotoKey((prev) => prev + 1);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setSheetOpen(true);
  };

  const closeSheet = () => {
    setSheetOpen(false);
    resetForm();
  };

  const pickPhoto = (file: File | null) => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
    if (file) setRemoveExistingPhoto(false);
  };

  const clearPhotoInForm = () => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhoto(null);
    setPhotoPreview(null);
    setRemoveExistingPhoto(true);
    setPhotoKey((prev) => prev + 1);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;
    const parsedWeight = weight.trim() === '' ? undefined : Number(weight.replace(',', '.'));
    if (parsedWeight !== undefined && !Number.isFinite(parsedWeight)) return;
    setSaving(true);
    try {
      if (editingEntry) {
        await onUpdate(editingEntry.id, {
          date,
          weightKg: parsedWeight ?? null,
          note: note.trim() || null,
          photo: photo ?? undefined,
          removePhoto: !photo && removeExistingPhoto,
        });
        setSelectedId(editingEntry.id);
      } else {
        await onAdd({
          date,
          weightKg: parsedWeight,
          note: note.trim() || undefined,
          photo: photo ?? undefined,
        });
        setSelectedId(null);
      }
      closeSheet();
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveActive = async () => {
    if (!activeEntry) return;
    if (!window.confirm(`¿Eliminar el registro del ${formatDate(activeEntry.date)}?`)) return;
    await onRemove(activeEntry.id);
    setSelectedId(null);
  };

  const openPhotoComparator = () => {
    if (photoEntries.length < 2) return;
    const oldest = photoEntries[photoEntries.length - 1]!;
    const newest = photoEntries[0]!;
    const preferredRight =
      activeEntry?.photoUrl && activeEntry.id !== oldest.id ? activeEntry : newest;
    setCompareLeftId(oldest.id);
    setCompareRightId(preferredRight.id);
    setCompareOpen(true);
  };

  const timelineHeight =
    entries.length === 0
      ? 0
      : TOP_PADDING + (entries.length - 1) * ROW_HEIGHT + BOTTOM_PADDING;
  const centerX = timelineWidth / 2;
  const waveAmplitude =
    timelineWidth > 0
      ? Math.min(72, Math.max(28, (timelineWidth - LATEST_PUCK_WIDTH - 48) * 0.24))
      : 0;
  const positions: readonly TrailPoint[] = entries.map((_, index) => ({
    x: centerX + Math.sin(index * 0.92) * waveAmplitude,
    y: TOP_PADDING + index * ROW_HEIGHT,
  }));
  const trailPath =
    timelineWidth > 0
      ? buildSmoothTrailPath(positions.map((pt) => ({ x: pt.x, y: pt.y + 4 })))
      : '';
  const labelWidth =
    timelineWidth > 0 ? Math.min(120, Math.max(88, timelineWidth / 2 - 58)) : 112;

  return (
    <div className="mx-auto grid w-full max-w-[1260px] gap-6 md:grid-cols-[280px_minmax(0,1fr)] md:items-start lg:grid-cols-[290px_minmax(280px,1fr)_minmax(340px,410px)]">
      <div className="space-y-4 md:sticky md:top-0">
        <section className="rumbo-panel space-y-3 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2
                className="text-xs font-extrabold tracking-wider uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                Mi progreso
              </h2>
              {latestWeight !== null ? (
                <>
                  <div className="mt-2 flex items-baseline gap-1.5">
                    <span
                      className="text-[40px] leading-none font-extrabold"
                      style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
                    >
                      {formatWeight(latestWeight)}
                    </span>
                    <span className="text-sm font-extrabold" style={{ color: 'var(--text-muted)' }}>
                      kg
                    </span>
                  </div>
                  <div
                    className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold"
                    style={{
                      color: weightDelta === null ? 'var(--text-muted)' : latestDeltaStyle.color,
                    }}
                  >
                    {weightDelta !== null && weightDelta !== 0 ? (
                      weightDelta < 0 ? (
                        <TrendingDown className="h-3.5 w-3.5" />
                      ) : (
                        <TrendingUp className="h-3.5 w-3.5" />
                      )
                    ) : null}
                    {weightDelta === null
                      ? 'Primer registro'
                      : weightDelta === 0
                        ? 'Sin cambio vs anterior'
                        : `${weightDelta > 0 ? '+' : ''}${weightDelta} kg vs anterior`}
                  </div>
                </>
              ) : (
                <p
                  className="mt-1.5 text-[11px] leading-snug"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Aún no hay registros. Empieza con una foto o tu peso de hoy.
                </p>
              )}
            </div>
            {weekStreak > 0 && (
              <div
                className="flex shrink-0 flex-col items-center rounded-2xl px-3 py-2"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent)' }}
                title={`${weekStreak} ${weekStreak === 1 ? 'semana cumplida' : 'semanas cumplidas'} seguidas`}
              >
                <Flame className="h-4 w-4" />
                <span className="text-lg leading-tight font-extrabold">{weekStreak}</span>
                <span className="text-[9px] font-extrabold tracking-wide uppercase">
                  {weekStreak === 1 ? 'semana' : 'semanas'}
                </span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={openCreateSheet}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-extrabold transition-transform active:scale-[0.99]"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--primary-fg)',
              boxShadow: '0 6px 16px -8px color-mix(in srgb, var(--primary) 70%, transparent)',
            }}
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            Registrar hoy
          </button>

          {weighted.length > 0 && (
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span
                className="text-[10px] font-extrabold tracking-wide uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                Referencia
              </span>
              <div
                className="inline-flex rounded-full border p-0.5"
                role="group"
                aria-label="Referencia de variación de peso"
                style={{
                  borderColor: 'var(--border-default)',
                  backgroundColor: 'var(--bg-canvas)',
                }}
              >
                {WEIGHT_GOAL_OPTIONS.map((option) => {
                  const active = weightGoal === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => handleChangeWeightGoal(option.value)}
                      aria-pressed={active}
                      className="rounded-full px-2 py-0.5 text-[10px] font-extrabold transition-colors"
                      style={{
                        backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                        color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                        boxShadow: active ? '0 1px 3px rgba(0,0,0,0.12)' : 'none',
                      }}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <p className="text-[10px] leading-snug" style={{ color: 'var(--text-muted)' }}>
            Peso, foto y una nota corta. La foto es opcional.
          </p>
        </section>

        <WeightTrendCard
          weighted={weighted}
          activeEntryId={activeEntryId}
          weightGoal={weightGoal}
          onSelectEntry={(entryId) => setSelectedId(entryId)}
        />
      </div>

      <section className="min-w-0">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h2
            className="text-xs font-extrabold tracking-wider uppercase"
            style={{ color: 'var(--text-muted)' }}
          >
            Línea de tiempo
          </h2>
          <div className="flex items-center gap-2">
            {photoEntries.length >= 2 && (
              <button
                type="button"
                onClick={openPhotoComparator}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-extrabold transition-colors"
                style={{
                  borderColor: 'var(--border-default)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <Columns2 className="h-3.5 w-3.5" />
                Comparar fotos
              </button>
            )}
            {entries.length > 0 && (
              <span className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                {isDesktop
                  ? `${entries.length} ${entries.length === 1 ? 'registro' : 'registros'}`
                  : 'Toca un punto'}
              </span>
            )}
          </div>
        </div>
        {entries.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed px-3 py-8 text-center text-[11px] font-semibold"
            style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
          >
            Tu línea de tiempo empieza con el primer registro.
          </div>
        ) : (
          <div
            ref={timelineRef}
            className="relative mx-auto w-full max-w-[440px]"
            style={{ height: timelineHeight }}
          >
            {timelineWidth > 0 && trailPath && (
              <svg
                className="pointer-events-none absolute inset-0"
                width={timelineWidth}
                height={timelineHeight}
                aria-hidden="true"
              >
                <path
                  d={trailPath}
                  fill="none"
                  stroke="color-mix(in srgb, var(--border-strong) 58%, transparent)"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  strokeDasharray="7 10"
                />
              </svg>
            )}

            {timelineWidth > 0 &&
              entries.map((entry, index) => {
                const position = positions[index]!;
                const isLatest = index === 0;
                const isActive = entry.id === activeEntryId;
                const hasPhoto = Boolean(entry.photoUrl);
                const puckWidth = isLatest ? LATEST_PUCK_WIDTH : PUCK_WIDTH;
                const puckHeight = isLatest ? LATEST_PUCK_HEIGHT : PUCK_HEIGHT;
                const labelOnLeft = position.x > centerX + 4;
                const showPedestal = isLatest || isActive;
                const labelGap = showPedestal ? 24 : 16;
                const rawLabelLeft = labelOnLeft
                  ? position.x - puckWidth / 2 - labelGap - labelWidth
                  : position.x + puckWidth / 2 + labelGap;
                const labelLeft = Math.max(
                  4,
                  Math.min(timelineWidth - labelWidth - 4, rawLabelLeft),
                );
                const pedestalPadX = isLatest ? 24 : 20;
                const pedestalPadY = isLatest ? 18 : 16;
                return (
                  <div key={entry.id}>
                    {showPedestal && (
                      <div
                        className={`progress-puck-pedestal pointer-events-none absolute${
                          isActive ? ' is-active' : ''
                        }`}
                        aria-hidden="true"
                        style={{
                          left: position.x - (puckWidth + pedestalPadX) / 2,
                          top: position.y - (puckHeight + pedestalPadY) / 2 + 3,
                          width: puckWidth + pedestalPadX,
                          height: puckHeight + pedestalPadY,
                        }}
                      />
                    )}
                    <div
                      className="absolute"
                      style={{
                        left: position.x - puckWidth / 2,
                        top: position.y - puckHeight / 2,
                        width: puckWidth,
                        height: puckHeight,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedId(entry.id)}
                        aria-label={`Ver registro del ${formatDate(entry.date)}`}
                        aria-pressed={isActive}
                        title={`Ver registro del ${formatDate(entry.date)}`}
                        className={`progress-puck h-full w-full${isLatest ? ' is-latest' : ''}`}
                      >
                        {hasPhoto ? (
                          <Camera
                            className={`progress-puck-icon ${
                              isLatest ? 'h-6 w-6 stroke-[2.4]' : 'h-5 w-5 stroke-[2.3]'
                            }`}
                            aria-hidden="true"
                          />
                        ) : (
                          <Check
                            className={`progress-puck-icon ${
                              isLatest ? 'h-7 w-7 stroke-[3.5]' : 'h-5 w-5 stroke-[3.5]'
                            }`}
                            aria-hidden="true"
                          />
                        )}
                      </button>
                    </div>
                    <div
                      className="pointer-events-none absolute flex flex-col justify-center"
                      style={{
                        left: labelLeft,
                        top: position.y - 20,
                        width: labelWidth,
                        height: 44,
                        textAlign: labelOnLeft ? 'right' : 'left',
                      }}
                    >
                      <span
                        className={`text-[12px] leading-tight ${
                          isActive || isLatest ? 'font-extrabold' : 'font-bold'
                        }`}
                        style={{
                          color:
                            isActive || isLatest
                              ? 'var(--text-primary)'
                              : 'var(--text-secondary)',
                        }}
                      >
                        {formatShortDate(entry.date)}
                      </span>
                      <span
                        className="mt-0.5 text-[11px] leading-tight font-bold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {typeof entry.weightKg === 'number'
                          ? `${formatWeight(entry.weightKg)} kg`
                          : hasPhoto
                            ? 'Con foto'
                            : 'Registro'}
                      </span>
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </section>

      <aside className="hidden lg:sticky lg:top-0 lg:block">
        {activeEntry ? (
          <div className="rumbo-panel p-5">
            <EntryDetailContent
              entry={activeEntry}
              index={activeIndex}
              total={entries.length}
              delta={activeDelta}
              weightGoal={weightGoal}
              busy={busy}
              onEdit={() => openEditSheet(activeEntry)}
              onRemove={() => void handleRemoveActive()}
              onViewPhoto={onViewPhoto}
              onPrev={() => {
                if (activeIndex > 0) setSelectedId(entries[activeIndex - 1]!.id);
              }}
              onNext={() => {
                if (activeIndex < entries.length - 1) setSelectedId(entries[activeIndex + 1]!.id);
              }}
            />
          </div>
        ) : (
          <div
            className="rumbo-panel flex flex-col items-center justify-center gap-2 p-8 text-center"
            style={{ color: 'var(--text-muted)' }}
          >
            <Scale className="h-8 w-8 opacity-60" aria-hidden="true" />
            <p className="text-xs font-bold">Aquí verás el detalle de cada registro</p>
            <p className="text-[11px] leading-snug">
              Peso, variación, foto y notas sin salir de la línea de tiempo.
            </p>
          </div>
        )}
      </aside>

      {!isDesktop &&
        activeEntry &&
        selectedId &&
        createPortal(
          <div
            className="fixed inset-0 z-[65] flex items-center justify-center overflow-y-auto bg-black/60 p-3 sm:p-5"
            onClick={() => setSelectedId(null)}
            role="dialog"
            aria-modal="true"
            aria-label={`Detalle del registro del ${formatDate(activeEntry.date)}`}
          >
            <div
              className="w-full max-w-[460px] rounded-3xl border p-5 shadow-2xl"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-default)',
              }}
              onClick={(event) => event.stopPropagation()}
            >
              <EntryDetailContent
                entry={activeEntry}
                index={activeIndex}
                total={entries.length}
                delta={activeDelta}
                weightGoal={weightGoal}
                busy={busy}
                onEdit={() => openEditSheet(activeEntry)}
                onRemove={() => void handleRemoveActive()}
                onViewPhoto={onViewPhoto}
                onPrev={() => {
                  if (activeIndex > 0) setSelectedId(entries[activeIndex - 1]!.id);
                }}
                onNext={() => {
                  if (activeIndex < entries.length - 1) setSelectedId(entries[activeIndex + 1]!.id);
                }}
                onClose={() => setSelectedId(null)}
              />
            </div>
          </div>,
          document.body,
        )}

      {compareOpen && photoEntries.length >= 2 && (
        <PhotoCompareModal
          photoEntries={photoEntries}
          leftId={compareLeftId}
          rightId={compareRightId}
          weightGoal={weightGoal}
          onChangeLeft={setCompareLeftId}
          onChangeRight={setCompareRightId}
          onSwap={() => {
            setCompareLeftId(compareRightId);
            setCompareRightId(compareLeftId);
          }}
          onViewPhoto={onViewPhoto}
          onClose={() => setCompareOpen(false)}
        />
      )}

      {sheetOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-end justify-center bg-black/50 sm:items-center sm:p-4"
            onClick={closeSheet}
            role="dialog"
            aria-modal="true"
            aria-label={editingEntry ? 'Editar registro de progreso' : 'Registrar progreso'}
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
                  {editingEntry ? 'Editar registro' : '¿Cómo vas hoy?'}
                </h3>
                <button
                  type="button"
                  onClick={closeSheet}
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
                <label className="block cursor-pointer">
                  {visiblePhotoPreview ? (
                    <span
                      className="relative block overflow-hidden rounded-2xl border"
                      style={{ borderColor: 'var(--primary)' }}
                    >
                      <img
                        src={visiblePhotoPreview}
                        alt="Vista previa de la foto"
                        className="h-[200px] w-full object-cover"
                      />
                      <span
                        className="absolute right-2 bottom-2 rounded-full px-2.5 py-1 text-[10px] font-extrabold"
                        style={{ backgroundColor: 'var(--bg-surface)', color: 'var(--primary)' }}
                      >
                        Cambiar foto
                      </span>
                    </span>
                  ) : (
                    <span
                      className="flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-dashed py-6 text-xs font-extrabold"
                      style={{
                        borderColor: 'var(--border-strong)',
                        color: 'var(--primary)',
                        backgroundColor: 'var(--bg-canvas)',
                      }}
                    >
                      <ImageIcon className="h-5 w-5" />
                      Agregar foto
                      <span
                        className="text-[10px] font-semibold"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Toca para elegir una imagen
                      </span>
                    </span>
                  )}
                  <input
                    key={photoKey}
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(event) => pickPhoto(event.target.files?.[0] ?? null)}
                    className="hidden"
                  />
                </label>

                {visiblePhotoPreview && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={clearPhotoInForm}
                      className="text-[11px] font-bold underline-offset-2 hover:underline"
                      style={{ color: 'var(--status-conflict)' }}
                    >
                      Quitar foto
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-center gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="1"
                  max="999"
                  value={weight}
                  onChange={(event) => setWeight(event.target.value)}
                  placeholder="0.0"
                  aria-label="Peso en kg"
                  className="w-28 border-none bg-transparent text-center text-[34px] font-extrabold outline-none"
                  style={{ fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}
                />
                <span className="text-lg font-extrabold" style={{ color: 'var(--text-muted)' }}>
                  kg
                </span>
              </div>

              <input
                type="text"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                maxLength={240}
                placeholder="Una nota corta (opcional)"
                aria-label="Nota"
                className="rumbo-input w-full py-2.5 text-xs"
              />

              <label
                className="flex items-center gap-2 text-[11px] font-bold"
                style={{ color: 'var(--text-muted)' }}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                Fecha
                <input
                  type="date"
                  value={date}
                  max={todayIsoDate()}
                  onChange={(event) => setDate(event.target.value)}
                  className="rumbo-input ml-auto w-auto py-1 text-[11px]"
                />
              </label>

              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={!canSubmit}
                className="inline-flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-extrabold transition-transform active:scale-[0.99] disabled:opacity-50"
                style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
              >
                {saving ? 'Guardando...' : editingEntry ? 'Guardar cambios' : 'Guardar'}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
