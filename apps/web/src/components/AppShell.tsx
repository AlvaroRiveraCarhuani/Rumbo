import { useState } from 'react';
import {
  Compass,
  GitBranch,
  HeartHandshake,
  Moon,
  Palette,
  PlusCircle,
  Sun,
  Target,
} from 'lucide-react';
import type {
  ThemeFont,
  ThemePalette,
  ThemeSettings,
} from '../hooks/use-theme';

export type ActiveTab = 'focus' | 'create' | 'diagnosis' | 'tree';

interface AppShellProps {
  readonly activeTab: ActiveTab;
  readonly onSelectTab: (tab: ActiveTab) => void;
  readonly theme: ThemeSettings;
  readonly onToggleMode: () => void;
  readonly onSelectPalette: (palette: ThemePalette) => void;
  readonly onSelectFont: (font: ThemeFont) => void;
  readonly children: React.ReactNode;
}

const NAV_ITEMS: readonly {
  readonly id: ActiveTab;
  readonly label: string;
  readonly shortLabel: string;
  readonly icon: typeof Target;
}[] = [
  { id: 'focus', label: 'Tu Semana', shortLabel: 'Semana', icon: Target },
  { id: 'create', label: 'Crear Meta', shortLabel: 'Crear', icon: PlusCircle },
  { id: 'diagnosis', label: 'Diagnóstico', shortLabel: 'Ciclo', icon: HeartHandshake },
  { id: 'tree', label: 'Mapa Tech Tree', shortLabel: 'Mapa', icon: GitBranch },
];

const PALETTES: readonly { readonly id: ThemePalette; readonly label: string }[] = [
  { id: 'salvia', label: 'Salvia & Coral' },
  { id: 'botanica', label: 'Botánica & Miel' },
  { id: 'indigo', label: 'Índigo & Durazno' },
];

const FONTS: readonly { readonly id: ThemeFont; readonly label: string }[] = [
  { id: 'bricolage', label: 'Bricolage' },
  { id: 'nunito', label: 'Nunito' },
  { id: 'outfit', label: 'Outfit' },
  { id: 'fraunces', label: 'Fraunces' },
];

export function AppShell({
  activeTab,
  onSelectTab,
  theme,
  onToggleMode,
  onSelectPalette,
  onSelectFont,
  children,
}: AppShellProps) {
  const [showAppearance, setShowAppearance] = useState(false);

  return (
    <div className="min-h-screen pb-24 md:pb-10">
      {/* Top Bar */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 90%, transparent)',
          borderColor: 'var(--border-default)',
        }}
      >
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectTab('focus')}
            className="flex items-center gap-2.5 text-left"
          >
            <span
              className="grid h-9 w-9 place-items-center rounded-xl text-white shadow-sm"
              style={{
                background: 'linear-gradient(135deg, var(--primary), var(--accent))',
              }}
            >
              <Compass className="h-5 w-5" />
            </span>
            <span className="text-xl font-extrabold tracking-tight" style={{ fontFamily: 'var(--font-display)' }}>
              Rumbo
            </span>
          </button>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1.5 md:flex" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className="inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-semibold transition-colors"
                  style={
                    isActive
                      ? {
                          backgroundColor: 'var(--primary-soft)',
                          color: 'var(--primary)',
                        }
                      : {
                          color: 'var(--text-secondary)',
                        }
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Appearance Controls */}
          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleMode}
              aria-label="Cambiar modo claro u oscuro"
              className="grid h-9 w-9 place-items-center rounded-xl border transition-colors"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-default)',
                color: 'var(--text-primary)',
              }}
            >
              {theme.mode === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setShowAppearance((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition-colors"
              style={{
                backgroundColor: showAppearance ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                borderColor: showAppearance ? 'var(--accent)' : 'var(--border-default)',
                color: showAppearance ? 'var(--accent)' : 'var(--text-primary)',
              }}
            >
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">Estilo</span>
            </button>

            {showAppearance && (
              <div
                className="rumbo-card absolute top-12 right-0 z-40 w-68 p-4"
                role="dialog"
                aria-label="Personalizar apariencia"
              >
                <div className="space-y-4">
                  <div>
                    <p
                      className="mb-2 text-xs font-bold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Paleta (60 · 30 · 10)
                    </p>
                    <div className="grid gap-1.5">
                      {PALETTES.map((p) => {
                        const active = theme.palette === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => onSelectPalette(p.id)}
                            className="flex items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-bold transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--primary-soft)' : 'var(--bg-canvas)',
                              borderColor: active ? 'var(--primary)' : 'var(--border-default)',
                              color: active ? 'var(--primary)' : 'var(--text-primary)',
                            }}
                          >
                            <span>{p.label}</span>
                            {active && <span>Activa</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <p
                      className="mb-2 text-xs font-bold uppercase tracking-wider"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      Tipografía
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {FONTS.map((f) => {
                        const active = theme.font === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => onSelectFont(f.id)}
                            className="rounded-xl border px-2.5 py-2 text-xs font-bold transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-canvas)',
                              borderColor: active ? 'var(--accent)' : 'var(--border-default)',
                              color: active ? 'var(--accent)' : 'var(--text-primary)',
                            }}
                          >
                            {f.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Page Content */}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">{children}</main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t px-2 py-2 backdrop-blur-md md:hidden"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--bg-surface) 94%, transparent)',
          borderColor: 'var(--border-default)',
        }}
        aria-label="Navegación móvil"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-bold transition-colors"
              style={{
                color: isActive ? 'var(--primary)' : 'var(--text-secondary)',
                backgroundColor: isActive ? 'var(--primary-soft)' : 'transparent',
              }}
            >
              <Icon className="h-5 w-5" />
              <span>{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
