import { useRef } from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import type { Goal } from '@rumbo/core';
import { useDismiss } from '../hooks/use-dismiss';
import { useShortcutModalBlocker } from '../shortcuts/ShortcutContext';
import type { ThemePack } from '../themes/types';

interface ThemesGalleryProps {
  readonly packs: readonly ThemePack[];
  readonly activePackId: string;
  readonly onSelect: (packId: string) => void;
  readonly onClose: () => void;
}

const SAMPLE_GOALS: readonly Goal[] = [
  {
    id: 'sample-strength',
    title: 'Entrenar fuerza',
    kind: 'recurring',
    status: 'active',
    cadence: { every: 1, unit: 'weeks' },
    tagIds: ['tag-health'],
    subGoals: [],
  },
  {
    id: 'sample-sleep',
    title: 'Dormir 7.5h',
    kind: 'recurring',
    status: 'active',
    cadence: { every: 1, unit: 'weeks' },
    tagIds: ['tag-health'],
    subGoals: [],
  },
  {
    id: 'sample-cook',
    title: 'Cocinar en casa',
    kind: 'recurring',
    status: 'active',
    cadence: { every: 1, unit: 'weeks' },
    tagIds: ['tag-personal'],
    subGoals: [],
  },
  {
    id: 'sample-invest',
    title: 'Invertir en IBKR',
    kind: 'recurring',
    status: 'active',
    cadence: { every: 1, unit: 'months' },
    tagIds: ['tag-finance'],
    subGoals: [],
  },
  {
    id: 'sample-study',
    title: 'Aprobar certificación',
    kind: 'finite',
    status: 'active',
    tagIds: ['tag-study'],
    subGoals: [],
  },
  {
    id: 'sample-work',
    title: 'Proyecto de trabajo',
    kind: 'recurring',
    status: 'active',
    cadence: { every: 1, unit: 'weeks' },
    tagIds: ['tag-work'],
    subGoals: [],
  },
];

export function ThemesGallery({ packs, activePackId, onSelect, onClose }: ThemesGalleryProps) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useShortcutModalBlocker(true);
  useDismiss(true, onClose, [dialogRef], { outside: false });

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-50 overflow-y-auto p-4 sm:p-8"
      style={{ backgroundColor: 'var(--bg-canvas)' }}
      role="dialog"
      aria-label="Mundos de Rumbo"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div
              className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider"
              style={{ color: 'var(--accent)' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Mundos de Rumbo
            </div>
            <h1 className="mt-1 text-2xl font-extrabold sm:text-3xl">
              Un mundo cambia todo Rumbo
            </h1>
            <p className="mt-1 max-w-2xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              Cada mundo trae su paleta, su fondo, su propio set de iconos y sus animaciones.
              Elige uno y aplícalo a tu árbol: tus metas no cambian, solo cambia cómo se ven.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
          >
            <X className="h-3.5 w-3.5" />
            Volver al árbol
          </button>
        </div>

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {packs.map((item) => {
            const active = item.id === activePackId;
            const BrandIcon = item.icons.brand;
            const backgroundStyle =
              item.background.kind === 'image' && item.background.imageUrl
                ? {
                    backgroundImage: `url(${item.background.imageUrl})`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                  }
                : {
                    background: item.background.gradientCss ?? 'var(--bg-canvas)',
                  };

            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-2xl border"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                  boxShadow: 'var(--shadow-hud)',
                }}
              >
                {/* World preview strip */}
                <div className="relative h-36" style={backgroundStyle}>
                  <div
                    className="absolute inset-0"
                    style={{ background: item.background.overlayCss }}
                  />
                  <div
                    className="absolute inset-0 grid place-items-center"
                    style={{ color: '#fbf4e4' }}
                  >
                    <span
                      className="grid h-14 w-14 place-items-center rounded-2xl border"
                      style={{
                        backgroundColor: 'color-mix(in srgb, var(--bg-surface) 82%, transparent)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--primary)',
                        boxShadow: 'var(--shadow-tile)',
                      }}
                    >
                      <BrandIcon className="h-7 w-7" />
                    </span>
                  </div>
                  {active && (
                    <span
                      className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider"
                      style={{ backgroundColor: 'var(--primary)', color: 'var(--primary-fg)' }}
                    >
                      <Check className="h-3 w-3" />
                      En uso
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-lg font-extrabold leading-tight">{item.name}</h2>
                      <span
                        className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {item.colorScheme === 'dark' ? 'Oscuro' : item.night ? 'Claro · Oscuro' : 'Claro'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {item.subtitle}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.previewSwatches.map((swatch) => (
                      <span
                        key={swatch}
                        className="h-5 w-5 rounded-full border"
                        style={{ backgroundColor: swatch, borderColor: 'rgba(0,0,0,0.18)' }}
                      />
                    ))}
                    <span className="ml-1 text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                      {item.tierLabels.map((tier) => tier.label).join(' · ')}
                    </span>
                  </div>

                  {/* Icon set of this world */}
                  <div
                    className="rounded-xl border p-3"
                    style={{ backgroundColor: 'var(--bg-canvas)', borderColor: 'var(--border-default)' }}
                  >
                    <div
                      className="mb-2 text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Iconos propios del mundo
                    </div>
                    <div className="grid grid-cols-6 gap-2">
                      {SAMPLE_GOALS.map((goal) => {
                        const GoalIcon = item.icons.resolveGoalIcon(goal);
                        return (
                          <div key={goal.id} className="flex flex-col items-center gap-1">
                            <span
                              className="grid h-9 w-9 place-items-center rounded-xl border"
                              style={{
                                backgroundColor: 'var(--primary-soft)',
                                borderColor: 'var(--border-default)',
                                color: 'var(--primary)',
                              }}
                              title={goal.title}
                            >
                              <GoalIcon className="h-5 w-5" />
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div
                    className="text-[11px] font-semibold"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    Animaciones: {item.animations.label}
                  </div>

                  <div className="mt-auto pt-1">
                    <button
                      type="button"
                      onClick={() => onSelect(item.id)}
                      className="w-full rounded-xl px-3.5 py-2 text-xs font-extrabold transition-opacity disabled:opacity-70"
                      style={{
                        backgroundColor: active ? 'var(--bg-subtle)' : 'var(--primary)',
                        color: active ? 'var(--text-secondary)' : 'var(--primary-fg)',
                      }}
                      disabled={active}
                    >
                      {active ? 'Mundo aplicado' : 'Aplicar a Rumbo'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
