import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Dumbbell, Keyboard, Layers, Palette, Plus, Sliders, Timer, X } from 'lucide-react';
import { FOCUS_MODE_IDS, FOCUS_MODE_PRESETS, type FocusModeId } from '@rumbo/core';
import { SoundMixerPanel } from '../audio/SoundMixerPanel';
import { useDismiss } from '../hooks/use-dismiss';
import type {
  ExerciseWatchStyle,
  FocusClockStyle,
  ScreenBackgroundPreferences,
  ScreenBackgroundTarget,
  UserPreferences,
} from '../hooks/use-user-preferences';
import { normalizeTimeFields, parseCustomTime } from '../modules/exercise/stopwatches/timeFormat';
import {
  focusMixer,
  type BraunDialEdition,
  type FlipClockEdition,
  type HourglassEdition,
} from '../modules/focus/focusAudio';
import type { ColorMode } from '../hooks/use-theme';
import { useShortcutModalBlocker, useShortcutsContext } from '../shortcuts/ShortcutContext';
import type { ThemePack } from '../themes/types';
import { ShortcutsSettingsTab } from './ShortcutsSettingsTab';

export type SettingsTabId =
  | 'general'
  | 'appearance'
  | 'shortcuts'
  | 'exercise'
  | 'focus'
  | 'future';

interface SettingsModalProps {
  readonly open: boolean;
  readonly initialTab?: SettingsTabId;
  readonly preferences: UserPreferences;
  readonly pack: ThemePack;
  readonly packs: readonly ThemePack[];
  readonly animationsEnabled: boolean;
  readonly colorMode: ColorMode;
  readonly nightAvailable: boolean;
  readonly onClose: () => void;
  readonly onOpenThemesGallery: () => void;
  readonly onToggleBlockCheckboxes: () => void;
  readonly onChangeFocusBackdrop: (value: number) => void;
  readonly onChangeScreenBackground: (
    target: ScreenBackgroundTarget,
    patch: Partial<ScreenBackgroundPreferences>,
  ) => void;
  readonly onSelectPack: (packId: string) => void;
  readonly onToggleAnimations: () => void;
  readonly onToggleColorMode: () => void;
  readonly onSelectWatchStyle: (style: ExerciseWatchStyle) => void;
  readonly onToggleAutoStartClock: (value: boolean) => void;
  readonly onAddExercisePreset: (seconds: number) => void;
  readonly onRemoveExercisePreset: (seconds: number) => void;
  readonly onSetFocusClockStyle: (style: FocusClockStyle) => void;
  readonly onSetFocusMode: (mode: FocusModeId) => void;
  readonly onSetFocusZenAutoHide: (enabled: boolean) => void;
  readonly onSetFocusFlipEdition: (edition: FlipClockEdition) => void;
  readonly onSetFocusHourglassEdition: (edition: HourglassEdition) => void;
  readonly onSetFocusDialEdition: (edition: BraunDialEdition) => void;
}

const WATCH_OPTIONS: readonly { readonly id: ExerciseWatchStyle; readonly label: string }[] = [
  { id: 'moderno', label: 'Moderno' },
  { id: 'clasico', label: 'Clásico' },
  { id: 'deportivo', label: 'Deportivo' },
];

const SCREEN_BACKGROUND_OPTIONS: readonly {
  readonly id: ScreenBackgroundTarget;
  readonly title: string;
  readonly description: string;
}[] = [
  {
    id: 'focus',
    title: 'Pomodoro (Foco)',
    description: 'Muestra el fondo del mundo activo en la pantalla de foco.',
  },
  {
    id: 'exercise',
    title: 'Cronómetro (Ejercicio)',
    description: 'Muestra el fondo del mundo activo en el cronómetro de descanso.',
  },
];

function SettingRange({
  label,
  ariaLabel = label,
  value,
  min,
  max,
  step,
  suffix,
  onChange,
}: {
  readonly label: string;
  readonly ariaLabel?: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly suffix: string;
  readonly onChange: (value: number) => void;
}) {
  return (
    <label className="flex items-center justify-between gap-3">
      <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
        {label}
      </span>
      <span className="flex items-center gap-3">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-label={ariaLabel}
          className="ui-range w-28"
        />
        <span
          className="w-12 text-right font-mono text-xs font-semibold tabular-nums"
          style={{ color: 'var(--text-secondary)' }}
        >
          {value}
          {suffix}
        </span>
      </span>
    </label>
  );
}

const TAB_META: Readonly<Record<SettingsTabId, { readonly title: string; readonly subtitle: string }>> = {
  general: {
    title: 'General',
    subtitle: 'Comportamiento base de bloques y enfoque visual.',
  },
  appearance: {
    title: 'Apariencia',
    subtitle: 'Mundo activo, iluminación y movimiento ambiental.',
  },
  shortcuts: {
    title: 'Atajos de teclado',
    subtitle: 'Teclas rápidas por pantalla sin conflictos.',
  },
  exercise: {
    title: 'Ejercicio',
    subtitle: 'Cronómetro de descanso y tiempos guardados.',
  },
  focus: {
    title: 'Foco',
    subtitle: 'Modo de trabajo, reloj físico, sonido y comportamiento del santuario.',
  },
  future: {
    title: 'Próximos módulos',
    subtitle: 'Espacios especializados en preparación.',
  },
};

function formatPreset(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function SettingsModal({
  open,
  initialTab = 'general',
  preferences,
  pack,
  packs,
  animationsEnabled,
  colorMode,
  nightAvailable,
  onClose,
  onOpenThemesGallery,
  onToggleBlockCheckboxes,
  onChangeFocusBackdrop,
  onChangeScreenBackground,
  onSelectPack,
  onToggleAnimations,
  onToggleColorMode,
  onSelectWatchStyle,
  onToggleAutoStartClock,
  onAddExercisePreset,
  onRemoveExercisePreset,
  onSetFocusClockStyle,
  onSetFocusMode,
  onSetFocusZenAutoHide,
  onSetFocusFlipEdition,
  onSetFocusHourglassEdition,
  onSetFocusDialEdition,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTabId>(initialTab);
  const [addingPreset, setAddingPreset] = useState(false);
  const [customMin, setCustomMin] = useState('2');
  const [customSec, setCustomSec] = useState('15');
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const { isRecording } = useShortcutsContext();

  useShortcutModalBlocker(open);
  useDismiss(open, onClose, [dialogRef], { escape: !isRecording });

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      setAddingPreset(false);
    }
  }, [open, initialTab]);

  if (!open) return null;

  const customTimeParsed = parseCustomTime(customMin, customSec);
  const tabInfo = TAB_META[activeTab];

  const handleSavePreset = () => {
    if (customTimeParsed.seconds === null) return;
    onAddExercisePreset(customTimeParsed.seconds);
    setAddingPreset(false);
  };

  const handleNormalizeCustomSec = () => {
    const normalized = normalizeTimeFields(customMin, customSec);
    if (normalized) {
      setCustomMin(normalized.min);
      setCustomSec(normalized.sec);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(8, 10, 15, 0.62)', backdropFilter: 'blur(6px)' }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Configuración de Rumbo"
        className="ui-shell grid h-[min(590px,86vh)] w-full max-w-[840px] grid-cols-1 overflow-hidden sm:grid-cols-[204px_1fr]"
      >
        {/* Tone-separated sidebar (zero divider borders) */}
        <aside className="ui-sidebar flex flex-row gap-1 overflow-x-auto p-3 sm:flex-col sm:p-4">
          <p className="ui-overline hidden px-2.5 pt-1 pb-1.5 sm:block">Ajustes</p>

          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`ui-nav-item flex shrink-0 items-center gap-2.5 px-2.5 py-2 text-left text-[13px] font-medium ${
              activeTab === 'general' ? 'is-active font-semibold' : ''
            }`}
          >
            <Sliders className="h-3.5 w-3.5 opacity-75" />
            General
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('appearance')}
            className={`ui-nav-item flex shrink-0 items-center gap-2.5 px-2.5 py-2 text-left text-[13px] font-medium ${
              activeTab === 'appearance' ? 'is-active font-semibold' : ''
            }`}
          >
            <Palette className="h-3.5 w-3.5 opacity-75" />
            Apariencia
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('shortcuts')}
            className={`ui-nav-item flex shrink-0 items-center gap-2.5 px-2.5 py-2 text-left text-[13px] font-medium ${
              activeTab === 'shortcuts' ? 'is-active font-semibold' : ''
            }`}
          >
            <Keyboard className="h-3.5 w-3.5 opacity-75" />
            Atajos
          </button>

          <p className="ui-overline hidden px-2.5 pt-4 pb-1.5 sm:block">Módulos</p>

          <button
            type="button"
            onClick={() => setActiveTab('exercise')}
            className={`ui-nav-item flex shrink-0 items-center gap-2.5 px-2.5 py-2 text-left text-[13px] font-medium ${
              activeTab === 'exercise' ? 'is-active font-semibold' : ''
            }`}
          >
            <Dumbbell className="h-3.5 w-3.5 opacity-75" />
            Ejercicio
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('focus')}
            className={`ui-nav-item flex shrink-0 items-center gap-2.5 px-2.5 py-2 text-left text-[13px] font-medium ${
              activeTab === 'focus' ? 'is-active font-semibold' : ''
            }`}
          >
            <Timer className="h-3.5 w-3.5 opacity-75" />
            Foco
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('future')}
            className={`ui-nav-item flex shrink-0 items-center gap-2.5 px-2.5 py-2 text-left text-[13px] font-medium ${
              activeTab === 'future' ? 'is-active font-semibold' : ''
            }`}
          >
            <Layers className="h-3.5 w-3.5 opacity-75" />
            Próximos
          </button>
        </aside>

        {/* Main content pane */}
        <section className="flex min-h-0 flex-col overflow-y-auto p-6">
          <div
            className="mb-5 flex items-start justify-between gap-4 pb-3.5"
            style={{ borderBottom: '1px solid var(--ui-divider)' }}
          >
            <div>
              <h2
                className="text-[18px] font-semibold tracking-tight"
                style={{ fontFamily: 'var(--font-body)' }}
              >
                {tabInfo.title}
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {tabInfo.subtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar configuración"
              className="ui-btn-ghost p-1.5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {activeTab === 'general' && (
            <div className="space-y-2.5">
              <div className="ui-row flex items-center justify-between gap-4 px-4 py-3.5">
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold">Casillas opcionales en bloques</div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Muestra casillas para tildar bloques en Hoy / Semana y en el Plan semanal sin penalizaciones.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={preferences.showBlockCheckboxes}
                  aria-label="Casillas opcionales en bloques"
                  onClick={onToggleBlockCheckboxes}
                  className="ui-switch"
                />
              </div>

              <div className="ui-row flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold">Velo de foco en Nivel 2</div>
                  <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    Controla cuánto se atenúa el fondo temático al entrar a una meta.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={preferences.focusBackdrop}
                    onChange={(e) => onChangeFocusBackdrop(Number(e.target.value))}
                    aria-label="Intensidad del velo de foco"
                    className="ui-range w-28"
                  />
                  <span
                    className="w-10 text-right font-mono text-xs font-semibold tabular-nums"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {preferences.focusBackdrop}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'appearance' && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="ui-overline">Mundo visual</span>
                  <button
                    type="button"
                    onClick={onOpenThemesGallery}
                    className="ui-btn-secondary px-3 py-1.5 text-xs"
                  >
                    Ver galería de mundos
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {packs.map((item) => {
                    const active = item.id === pack.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectPack(item.id)}
                        className="ui-row ui-row-interactive relative flex items-center justify-between gap-3 overflow-hidden px-3.5 py-3 text-left"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--ui-control)',
                                boxShadow: 'inset 2.5px 0 0 var(--primary)',
                              }
                            : undefined
                        }
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-[13px] font-semibold">{item.name}</span>
                            {active && <span className="ui-badge-accent">Activo</span>}
                          </div>
                          <div className="mt-0.5 truncate text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                            {item.subtitle}
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          {item.previewSwatches.map((sw) => (
                            <span
                              key={sw}
                              className="h-3 w-3 rounded-[3px]"
                              style={{ backgroundColor: sw }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="ui-overline block">Atmósfera</span>

                <div className="ui-row flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold">Animaciones ambientales</div>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {pack.animations.label}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={animationsEnabled}
                    aria-label="Animaciones ambientales"
                    onClick={onToggleAnimations}
                    className="ui-switch"
                  />
                </div>

                {nightAvailable && (
                  <div className="ui-row flex items-center justify-between gap-4 px-4 py-3.5">
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold">Variante Día / Noche</div>
                      <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                        Cambia la iluminación del mundo actual.
                      </p>
                    </div>
                    <div className="ui-segmented" role="group" aria-label="Variante de iluminación">
                      <button
                        type="button"
                        onClick={() => {
                          if (colorMode !== 'light') onToggleColorMode();
                        }}
                        className={`ui-segmented-btn ${colorMode === 'light' ? 'is-active' : ''}`}
                      >
                        Día
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (colorMode !== 'dark') onToggleColorMode();
                        }}
                        className={`ui-segmented-btn ${colorMode === 'dark' ? 'is-active' : ''}`}
                      >
                        Noche
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <span className="ui-overline block">Fondo temático en pantallas</span>
                <p
                  className="px-0.5 text-xs leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  Elegí en qué pantallas se ve el fondo del mundo activo. Si está apagado, la pantalla
                  conserva su velo de siempre. Las animaciones se pueden apagar por pantalla y además
                  dependen del interruptor «Animaciones ambientales».
                </p>

                {SCREEN_BACKGROUND_OPTIONS.map((item) => {
                  const config = preferences.screenBackground[item.id];
                  return (
                    <div key={item.id} className="ui-row space-y-3 px-4 py-3.5">
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="text-[13px] font-semibold">{item.title}</div>
                          <p
                            className="mt-0.5 text-xs leading-relaxed"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            {item.description}
                          </p>
                        </div>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={config.enabled}
                          aria-label={`Mostrar fondo en ${item.title}`}
                          onClick={() =>
                            onChangeScreenBackground(item.id, { enabled: !config.enabled })
                          }
                          className="ui-switch"
                        />
                      </div>

                      {config.enabled && (
                        <div className="space-y-2.5 pt-1">
                          <div className="flex items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="text-xs font-medium">Animaciones del fondo</span>
                              {!animationsEnabled && (
                                <p
                                  className="mt-0.5 text-[11px] leading-snug"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  Requieren «Animaciones ambientales» activo.
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={config.animations}
                              aria-label={`Animaciones del fondo en ${item.title}`}
                              onClick={() =>
                                onChangeScreenBackground(item.id, {
                                  animations: !config.animations,
                                })
                              }
                              className="ui-switch"
                            />
                          </div>
                          <SettingRange
                            label="Opacidad"
                            ariaLabel={`Opacidad en ${item.title}`}
                            value={config.opacity}
                            min={0}
                            max={100}
                            step={5}
                            suffix="%"
                            onChange={(value) =>
                              onChangeScreenBackground(item.id, { opacity: value })
                            }
                          />
                          <SettingRange
                            label="Brillo"
                            ariaLabel={`Brillo en ${item.title}`}
                            value={config.brightness}
                            min={50}
                            max={150}
                            step={5}
                            suffix="%"
                            onChange={(value) =>
                              onChangeScreenBackground(item.id, { brightness: value })
                            }
                          />
                          <SettingRange
                            label="Desenfoque"
                            ariaLabel={`Desenfoque en ${item.title}`}
                            value={config.blur}
                            min={0}
                            max={20}
                            step={1}
                            suffix=" px"
                            onChange={(value) =>
                              onChangeScreenBackground(item.id, { blur: value })
                            }
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'shortcuts' && <ShortcutsSettingsTab />}

          {activeTab === 'exercise' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="ui-row flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold">Estilo de cronómetro</div>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Elegí cuál de los 3 cronómetros se abre en tu descanso.
                    </p>
                  </div>
                  <div className="ui-segmented" role="group" aria-label="Estilo de cronómetro">
                    {WATCH_OPTIONS.map((opt) => {
                      const active = preferences.exerciseWatchStyle === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => onSelectWatchStyle(opt.id)}
                          className={`ui-segmented-btn ${active ? 'is-active' : ''}`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="ui-row flex flex-wrap items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold">Inicio automático al abrir</div>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Desactivado entra listo en pausa para que decidas cuándo iniciar.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.exerciseAutoStartClock}
                    aria-label="Inicio automático al abrir el cronómetro"
                    onClick={() => onToggleAutoStartClock(!preferences.exerciseAutoStartClock)}
                    className="ui-switch"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <span className="ui-overline block">Tiempos guardados</span>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Accesos rápidos dentro del cronómetro de descanso.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddingPreset((prev) => !prev)}
                    className={`${addingPreset ? 'ui-btn-ghost' : 'ui-btn-secondary'} inline-flex items-center gap-1.5 px-3 py-1.5 text-xs`}
                  >
                    {addingPreset ? (
                      'Cancelar'
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        Nuevo tiempo
                      </>
                    )}
                  </button>
                </div>

                {addingPreset && (
                  <div className="ui-row space-y-2 px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Min
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          value={customMin}
                          onChange={(e) => setCustomMin(e.target.value.replace(/[^\d]/g, ''))}
                          className="ui-input w-14 px-2 py-1.5 text-center font-mono text-sm font-semibold tabular-nums"
                        />
                      </label>
                      <span className="font-mono text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
                        :
                      </span>
                      <label className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                        Seg
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={2}
                          value={customSec}
                          onChange={(e) => setCustomSec(e.target.value.replace(/[^\d]/g, ''))}
                          onBlur={handleNormalizeCustomSec}
                          className="ui-input w-14 px-2 py-1.5 text-center font-mono text-sm font-semibold tabular-nums"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={handleSavePreset}
                        disabled={customTimeParsed.seconds === null}
                        className="ui-btn-primary ml-auto px-3.5 py-1.5 text-xs"
                      >
                        Guardar
                      </button>
                    </div>
                    {customTimeParsed.error && (
                      <p
                        className="text-xs font-medium"
                        aria-live="polite"
                        style={{ color: 'var(--status-risk, #dc2626)' }}
                      >
                        {customTimeParsed.error}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {preferences.exercisePresetsSec.map((sec) => (
                    <span
                      key={sec}
                      className="ui-row inline-flex items-center gap-1.5 px-3 py-1.5 font-mono text-xs font-semibold tabular-nums"
                    >
                      {formatPreset(sec)}
                      {preferences.exercisePresetsSec.length > 1 && (
                        <button
                          type="button"
                          onClick={() => onRemoveExercisePreset(sec)}
                          aria-label={`Eliminar preset ${formatPreset(sec)}`}
                          className="ui-btn-ghost p-0.5"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'focus' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <span className="ui-overline block px-0.5">Modo de trabajo</span>
                <div className="grid grid-cols-1 gap-1.5">
                  {FOCUS_MODE_IDS.map((modeId) => {
                    const preset = FOCUS_MODE_PRESETS[modeId];
                    const active = preferences.focusMode === modeId;
                    return (
                      <button
                        key={modeId}
                        type="button"
                        onClick={() => onSetFocusMode(modeId)}
                        className="ui-row ui-row-interactive px-3.5 py-3 text-left"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--ui-control)',
                                boxShadow: 'inset 2.5px 0 0 var(--primary)',
                              }
                            : undefined
                        }
                      >
                        <div className="text-[13px] font-semibold">{preset.label}</div>
                        <div className="mt-0.5 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                          {preset.description}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="ui-overline block px-0.5">Reloj físico</span>
                <div className="grid grid-cols-1 gap-1.5">
                  {(
                    [
                      { id: 'flip', name: 'Flip Clock SF-04', desc: 'Placas abatibles 3D con clac mecánico' },
                      { id: 'hourglass', name: 'Reloj de Arena HG-25', desc: 'Arena fina volumétrica y cuenco final' },
                      { id: 'dial', name: 'Dial Mecánico DN-60', desc: 'Estilo Braun táctil con trinquete' },
                    ] as const
                  ).map((inst) => {
                    const active = preferences.focusClockStyle === inst.id;
                    return (
                      <button
                        key={inst.id}
                        type="button"
                        onClick={() => onSetFocusClockStyle(inst.id)}
                        className="ui-row ui-row-interactive px-3.5 py-3 text-left"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--ui-control)',
                                boxShadow: 'inset 2.5px 0 0 var(--primary)',
                              }
                            : undefined
                        }
                      >
                        <div className="text-[13px] font-semibold">{inst.name}</div>
                        <div className="mt-0.5 text-[11.5px]" style={{ color: 'var(--text-secondary)' }}>
                          {inst.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {preferences.focusClockStyle === 'flip' && (
                  <div className="ui-row flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
                    <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Acabado
                    </span>
                    <div className="ui-segmented" role="group" aria-label="Acabado del Flip Clock">
                      {(
                        [
                          { id: 'solari', label: 'Solari' },
                          { id: 'twemco', label: 'Twemco' },
                          { id: 'walnut', label: 'Nogal' },
                        ] as const
                      ).map((ed) => (
                        <button
                          key={ed.id}
                          type="button"
                          onClick={() => onSetFocusFlipEdition(ed.id)}
                          className={`ui-segmented-btn ${
                            preferences.focusFlipEdition === ed.id ? 'is-active' : ''
                          }`}
                        >
                          {ed.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {preferences.focusClockStyle === 'hourglass' && (
                  <div className="ui-row flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
                    <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Acabado
                    </span>
                    <div className="ui-segmented" role="group" aria-label="Acabado del Reloj de Arena">
                      {(
                        [
                          { id: 'brass', label: 'Latón' },
                          { id: 'obsidian', label: 'Obsidiana' },
                          { id: 'silver', label: 'Cuarzo' },
                        ] as const
                      ).map((ed) => (
                        <button
                          key={ed.id}
                          type="button"
                          onClick={() => onSetFocusHourglassEdition(ed.id)}
                          className={`ui-segmented-btn ${
                            preferences.focusHourglassEdition === ed.id ? 'is-active' : ''
                          }`}
                        >
                          {ed.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {preferences.focusClockStyle === 'dial' && (
                  <div className="ui-row flex flex-wrap items-center justify-between gap-3 px-3.5 py-3">
                    <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      Acabado
                    </span>
                    <div className="ui-segmented" role="group" aria-label="Acabado del Dial Braun">
                      {(
                        [
                          { id: 'braun-white', label: 'Blanco' },
                          { id: 'graphite', label: 'Grafito' },
                          { id: 'cartografia-ed', label: 'Arena' },
                        ] as const
                      ).map((ed) => (
                        <button
                          key={ed.id}
                          type="button"
                          onClick={() => onSetFocusDialEdition(ed.id)}
                          className={`ui-segmented-btn ${
                            preferences.focusDialEdition === ed.id ? 'is-active' : ''
                          }`}
                        >
                          {ed.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <span className="ui-overline block px-0.5">Comportamiento</span>
                <div className="ui-row flex items-center justify-between gap-4 px-4 py-3.5">
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold">Ocultar botones al no mover el mouse</div>
                    <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                      Modo zen: los controles se ocultan durante un bloque activo.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={preferences.focusZenAutoHide}
                    aria-label="Ocultar botones automáticamente"
                    onClick={() => onSetFocusZenAutoHide(!preferences.focusZenAutoHide)}
                    className="ui-switch"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="ui-overline block px-0.5">Sonido</span>
                <div
                  className="ui-row px-4 py-3.5"
                  style={{ border: 'none', backgroundColor: 'transparent', paddingLeft: 0, paddingRight: 0 }}
                >
                  <SoundMixerPanel mixer={focusMixer} />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'future' && (
            <div className="ui-row px-4 py-4">
              <div className="text-[13px] font-semibold">Módulos especializados en camino</div>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                El sistema está preparado para enchufar nuevos módulos por tipo de meta (Lectura, Finanzas, Idiomas) sin sobrecargar el grafo principal.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>,
    document.body,
  );
}
