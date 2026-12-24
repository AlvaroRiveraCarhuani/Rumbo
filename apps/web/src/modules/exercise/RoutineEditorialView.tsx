import type { PlanBlock } from '@rumbo/core';

interface RoutineEditorialViewProps {
  readonly dayLabel: string;
  readonly blocks: readonly PlanBlock[];
  readonly defaultRestSec: number;
  readonly onOpenClock: (seconds: number) => void;
  readonly onOpenPlan: () => void;
}

function formatShort(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}

export function RoutineEditorialView({
  dayLabel,
  blocks,
  defaultRestSec,
  onOpenClock,
  onOpenPlan,
}: RoutineEditorialViewProps) {
  return (
    <div className="mx-auto flex h-full w-full max-w-[1100px] flex-col gap-4 overflow-y-auto pb-4">
      <div
        className="flex flex-wrap items-end justify-between gap-3 border-b pb-3"
        style={{ borderColor: 'var(--border-default)' }}
      >
        <div>
          <p
            className="font-mono text-[11px] font-bold uppercase tracking-widest"
            style={{ color: 'var(--accent)' }}
          >
            RUTINA EDITORIAL · {dayLabel.toUpperCase()}
          </p>
          <h2
            className="mt-0.5 text-2xl font-bold tracking-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            {dayLabel}
          </h2>
        </div>
        <button
          type="button"
          onClick={onOpenPlan}
          className="rounded-full border px-3 py-1.5 text-xs font-bold"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-default)',
            color: 'var(--text-secondary)',
          }}
        >
          Editar bloques en Plan semanal
        </button>
      </div>

      {blocks.length === 0 ? (
        <div
          className="flex flex-1 flex-col items-center justify-center rounded-2xl border p-8 text-center"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-default)',
          }}
        >
          <h3 className="text-base font-bold" style={{ fontFamily: 'var(--font-display)' }}>
            Todavía no cargaste bloques para {dayLabel}
          </h3>
          <p className="mt-1 max-w-md text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Podés entrenar con tus fotos en la pestaña <strong>Imagen</strong>, escribir libremente en <strong>Nota libre</strong>, o definir bloques en tu <strong>Plan semanal</strong>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {blocks.map((block, index) => (
            <article
              key={block.id}
              className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl border p-5 shadow-sm"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-default)',
              }}
            >
              <span
                className="absolute top-4 bottom-4 left-0 w-1 rounded-r"
                style={{ backgroundColor: 'var(--primary)' }}
              />
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-xs font-bold tracking-wider"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {String(index + 1).padStart(2, '0')} //
                  </span>
                  {block.time && (
                    <span
                      className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold"
                      style={{
                        backgroundColor: 'var(--primary-soft)',
                        color: 'var(--primary)',
                      }}
                    >
                      {block.time}
                    </span>
                  )}
                </div>

                <h3
                  className="mt-2 text-xl font-bold leading-snug"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  {block.title}
                </h3>

                {block.items.length > 0 && (
                  <ul className="mt-3 space-y-1.5">
                    {block.items.map((item, itemIdx) => (
                      <li
                        key={`${block.id}-${itemIdx}`}
                        className="text-sm leading-relaxed"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        • {item}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div
                className="flex items-center justify-end border-t border-dashed pt-3"
                style={{ borderColor: 'var(--border-default)' }}
              >
                <button
                  type="button"
                  onClick={() => onOpenClock(defaultRestSec)}
                  className="rounded-full border px-3.5 py-1.5 font-mono text-xs font-bold transition-colors hover:opacity-90"
                  style={{
                    backgroundColor: 'var(--accent-soft)',
                    borderColor: 'var(--accent)',
                    color: 'var(--accent)',
                  }}
                >
                  Cronómetro {formatShort(defaultRestSec)} →
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
