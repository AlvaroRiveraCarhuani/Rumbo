import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Flag,
  Pause,
  Play,
  RotateCcw,
  Settings,
  SlidersHorizontal,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SoundMixerPanel } from '../../../audio/SoundMixerPanel';
import { ThemeBackdrop } from '../../../components/ThemeBackdrop';
import { useDismiss } from '../../../hooks/use-dismiss';
import type {
  ExerciseWatchStyle,
  ScreenBackgroundPreferences,
} from '../../../hooks/use-user-preferences';
import type { ThemePack } from '../../../themes/types';
import { useShortcutCommand, useShortcutScope } from '../../../shortcuts/ShortcutContext';
import { ClassicStopwatch } from './ClassicStopwatch';
import { ModernStopwatch } from './ModernStopwatch';
import { SportStopwatch, type SportShellColor } from './SportStopwatch';
import { TimeAdjuster } from './TimeAdjuster';
import {
  ALARM_PRESETS,
  TICK_PRESETS,
  useStopwatchSound,
  type AlarmPreset,
  type TickPreset,
} from './soundEngine';
import { formatPreset } from './timeFormat';
import { formatStopwatchParts, useStopwatchEngine } from './useStopwatchEngine';
import './stopwatches.css';

interface StopwatchTakeoverProps {
  readonly open: boolean;
  readonly pack: ThemePack;
  readonly animationsActive: boolean;
  readonly watchStyle: ExerciseWatchStyle;
  readonly initialSeconds: number;
  readonly autoStart: boolean;
  readonly focusBackdrop?: number;
  readonly screenBackground: ScreenBackgroundPreferences;
  readonly savedPresetsSec: readonly number[];
  readonly onSelectPreset: (seconds: number) => void;
  readonly onSaveCustomPreset: (seconds: number) => void;
  readonly onReplacePreset: (oldSeconds: number, newSeconds: number) => void;
  readonly onRemovePreset: (seconds: number) => void;
  readonly onReorderPresets: (fromIndex: number, toIndex: number) => void;
  readonly onOpenSettings: () => void;
  readonly onClose: () => void;
}

const SHELL_OPTIONS: readonly { readonly id: SportShellColor; readonly label: string }[] = [
  { id: 'obsidian', label: 'Obsidiana' },
  { id: 'yellow', label: 'Amarillo' },
  { id: 'cobalt', label: 'Cobalto' },
  { id: 'crimson', label: 'Carmesí' },
];

export function StopwatchTakeover({
  open,
  pack,
  animationsActive,
  watchStyle,
  initialSeconds,
  autoStart,
  focusBackdrop = 72,
  screenBackground,
  savedPresetsSec,
  onSelectPreset,
  onSaveCustomPreset,
  onReplacePreset,
  onRemovePreset,
  onReorderPresets,
  onOpenSettings,
  onClose,
}: StopwatchTakeoverProps) {
  const [showSidePanel, setShowSidePanel] = useState(false);
  const [sportShell, setSportShell] = useState<SportShellColor>('obsidian');
  const [activeSeconds, setActiveSeconds] = useState(initialSeconds);
  const [timeEditing, setTimeEditing] = useState(false);
  const [draftSeconds, setDraftSeconds] = useState<number | null>(null);
  const sound = useStopwatchSound();
  const sidePanelRef = useRef<HTMLElement | null>(null);
  const sideToggleRef = useRef<HTMLButtonElement | null>(null);

  useDismiss(showSidePanel, () => setShowSidePanel(false), [sidePanelRef, sideToggleRef], {
    escape: false,
  });

  useEffect(() => {
    if (open) {
      setActiveSeconds(initialSeconds);
      setTimeEditing(false);
      setDraftSeconds(null);
    }
  }, [open, initialSeconds]);

  const engine = useStopwatchEngine({
    initialSeconds: activeSeconds,
    autoStart,
    active: open,
  });

  useShortcutScope('stopwatch', open && !timeEditing && !showSidePanel);

  useShortcutCommand(
    'stopwatch.toggle',
    () => engine.toggle(),
    open && !timeEditing,
  );
  useShortcutCommand(
    'stopwatch.reset',
    () => engine.reset(true),
    open && !timeEditing,
  );
  useShortcutCommand(
    'stopwatch.lap',
    () => {
      if (engine.snap.mode === 'stopwatch' && engine.snap.status === 'running') {
        engine.recordLap();
      }
    },
    open && !timeEditing,
  );

  useEffect(() => {
    if (!open) return;
    const handleKey = (event: KeyboardEvent) => {
      if (
        event.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)
      ) {
        return;
      }
      if (event.key === 'Escape') {
        if (document.querySelector('[role="dialog"][aria-modal="true"]')) {
          return;
        }
        event.preventDefault();
        if (timeEditing) {
          setTimeEditing(false);
        } else if (showSidePanel) {
          setShowSidePanel(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, timeEditing, showSidePanel, onClose]);

  if (!open) return null;

  const AmbientLayer =
    animationsActive && screenBackground.animations ? pack.animations.AmbientLayer : undefined;

  const handleSecondary = () => {
    if (engine.snap.mode === 'stopwatch' && engine.snap.status === 'running') {
      engine.recordLap();
    } else {
      engine.reset(true);
    }
  };

  const handleApplyPreset = (sec: number) => {
    setActiveSeconds(sec);
    onSelectPreset(sec);
    engine.setCountdownSeconds(sec, autoStart);
    setTimeEditing(false);
  };

  const handleCycleTimer = () => {
    if (engine.snap.mode !== 'countdown') {
      engine.setCountdownSeconds(activeSeconds, autoStart);
      return;
    }
    if (savedPresetsSec.length === 0) return;
    const idx = savedPresetsSec.indexOf(activeSeconds);
    const next = savedPresetsSec[(idx + 1) % savedPresetsSec.length] ?? activeSeconds;
    handleApplyPreset(next);
  };

  const handleEditTimeFromWatch = () => {
    setTimeEditing((prev) => !prev);
  };

  const handleSaveTime = (sec: number, replaceSeconds?: number) => {
    if (replaceSeconds !== undefined) {
      onReplacePreset(replaceSeconds, sec);
    } else {
      onSaveCustomPreset(sec);
    }
    setActiveSeconds(sec);
    onSelectPreset(sec);
    engine.setCountdownSeconds(sec, autoStart);
  };

  const handleRemovePreset = (sec: number) => {
    if (savedPresetsSec.length <= 1) return;
    onRemovePreset(sec);
    if (sec === activeSeconds) {
      const next = savedPresetsSec.find((value) => value !== sec) ?? activeSeconds;
      setActiveSeconds(next);
      onSelectPreset(next);
      engine.setCountdownSeconds(next, autoStart);
    }
  };

  const isRunning = engine.snap.status === 'running';
  const primaryLabel = isRunning
    ? 'Pausar'
    : engine.snap.status === 'paused'
      ? 'Reanudar'
      : engine.snap.status === 'finished'
        ? 'Repetir'
        : 'Iniciar';

  const handleUpload = (slot: 'tick' | 'alarm', file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      sound.setCustomAudio(slot, file.name, reader.result);
      if (slot === 'tick') sound.previewTick();
      else sound.previewAlarm();
    };
    reader.readAsDataURL(file);
  };

  const previewMs = timeEditing && draftSeconds !== null ? draftSeconds * 1000 : null;

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex flex-col"
      style={{
        backgroundColor: screenBackground.enabled
          ? 'var(--bg-canvas)'
          : `color-mix(in srgb, var(--ui-backdrop) ${Math.max(72, focusBackdrop)}%, transparent)`,
        backgroundImage: screenBackground.enabled
          ? undefined
          : 'radial-gradient(circle at 50% 48%, color-mix(in srgb, var(--primary) 7%, transparent), transparent 52%)',
        color: 'var(--text-primary)',
      }}
    >
      {screenBackground.enabled && (
        <ThemeBackdrop
          pack={pack}
          opacity={screenBackground.opacity}
          brightness={screenBackground.brightness}
          blur={screenBackground.blur}
          ambientLayer={AmbientLayer}
          className="z-0"
        />
      )}
      {/* Minimal Top Bar */}
      <header
        className="relative z-10 flex h-14 shrink-0 items-center justify-between px-4 backdrop-blur-md sm:px-5"
        style={{
          backgroundColor: 'color-mix(in srgb, var(--ui-sidebar) 94%, transparent)',
          borderBottom: '1px solid var(--ui-divider)',
        }}
      >
        <button
          type="button"
          onClick={onClose}
          className="ui-btn-ghost inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver a la rutina
          <kbd className="ui-kbd ml-0.5 hidden text-[10px] sm:inline-flex">Esc</kbd>
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={sound.toggleEnabled}
            aria-label={sound.settings.enabled ? 'Silenciar sonido' : 'Activar sonido'}
            title={sound.settings.enabled ? 'Silenciar sonido' : 'Activar sonido'}
            className="ui-btn-ghost inline-flex h-8 w-8 items-center justify-center"
            style={{
              color: sound.settings.enabled ? 'var(--text-primary)' : 'var(--text-muted)',
            }}
          >
            {sound.settings.enabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>

          <button
            ref={sideToggleRef}
            type="button"
            onClick={() => setShowSidePanel((prev) => !prev)}
            className={`${showSidePanel ? 'ui-btn-secondary' : 'ui-btn-ghost'} inline-flex items-center gap-1.5 px-3 py-1.5 text-xs`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Modos y ajustes
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSidePanel(false);
              onOpenSettings();
            }}
            title="Configuración (cambiar reloj / tema)"
            aria-label="Configuración"
            className="ui-btn-ghost inline-flex h-8 w-8 items-center justify-center"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Main Centered Watch Stage (+ optional Side Panel) */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col items-center justify-center gap-6 overflow-y-auto px-4 py-4">
        <div className="flex shrink-0 flex-col items-center gap-4">
          {watchStyle === 'moderno' && (
            <ModernStopwatch
              snap={engine.snap}
              previewMs={previewMs}
              onToggle={engine.toggle}
              onReset={() => engine.reset(true)}
              onLap={engine.recordLap}
              onAdjust={engine.adjustCountdown}
              onEditTime={handleEditTimeFromWatch}
            />
          )}
          {watchStyle === 'clasico' && (
            <ClassicStopwatch
              snap={engine.snap}
              previewMs={previewMs}
              onToggle={engine.toggle}
              onSecondary={handleSecondary}
              onEditTime={handleEditTimeFromWatch}
            />
          )}
          {watchStyle === 'deportivo' && (
            <SportStopwatch
              snap={engine.snap}
              shell={sportShell}
              previewMs={previewMs}
              onToggle={engine.toggle}
              onSecondary={handleSecondary}
              onCycleTime={handleCycleTimer}
              onEditTime={handleEditTimeFromWatch}
            />
          )}

          {watchStyle !== 'moderno' && (
            <div
              className="rumbo-watch-controls"
              role="group"
              aria-label="Controles del cronómetro"
            >
              <button
                type="button"
                className="rumbo-wc-circle"
                onClick={() => engine.reset(true)}
                title="Reiniciar"
                aria-label="Reiniciar"
              >
                <RotateCcw size={17} />
              </button>
              <button
                type="button"
                className={`rumbo-wc-primary ${isRunning ? 'running' : ''}`}
                onClick={engine.toggle}
              >
                {isRunning ? (
                  <Pause size={15} className="fill-current" />
                ) : (
                  <Play size={15} className="fill-current" />
                )}
                <span>{primaryLabel}</span>
              </button>
              <button
                type="button"
                className="rumbo-wc-circle"
                onClick={engine.recordLap}
                disabled={!(engine.snap.mode === 'stopwatch' && isRunning)}
                title="Marcar vuelta"
                aria-label="Marcar vuelta"
              >
                <Flag size={16} />
              </button>
            </div>
          )}

          <TimeAdjuster
            presets={savedPresetsSec}
            activeSeconds={activeSeconds}
            editing={timeEditing}
            onEditingChange={setTimeEditing}
            onDraftChange={setDraftSeconds}
            onApply={handleApplyPreset}
            onSave={handleSaveTime}
            onRemove={handleRemovePreset}
            onReorder={onReorderPresets}
          />
        </div>

        {showSidePanel && (
          <aside
            ref={sidePanelRef}
            className="ui-shell w-full max-w-[350px] space-y-4 p-4 xl:fixed xl:top-[68px] xl:right-5 xl:z-20 xl:max-h-[calc(100vh-5.5rem)] xl:w-[350px] xl:overflow-y-auto"
          >
            {/* Mode Switcher */}
            <div>
              <p className="ui-overline mb-2">Modo del reloj</p>
              <div className="ui-segmented grid w-full grid-cols-3">
                {(
                  [
                    ['countdown', 'Regresiva'],
                    ['stopwatch', 'Cronómetro'],
                    ['interval', 'Intervalos'],
                  ] as const
                ).map(([modeId, label]) => {
                  const active = engine.snap.mode === modeId;
                  return (
                    <button
                      key={modeId}
                      type="button"
                      onClick={() => engine.setMode(modeId)}
                      className={`ui-segmented-btn whitespace-nowrap px-1 py-1.5 text-[11px] ${
                        active ? 'is-active' : ''
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>

            {engine.snap.mode === 'interval' && (
              <div className="space-y-2">
                <p className="ui-overline">Configuración de intervalos</p>
                <div className="grid grid-cols-3 gap-2">
                  <label className="flex flex-col gap-1 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Trabajo (s)
                    <input
                      type="number"
                      min={5}
                      max={600}
                      value={Math.round(engine.snap.intervalWorkMs / 1000)}
                      onChange={(e) => engine.updateInterval({ workSec: Number(e.target.value) })}
                      className="ui-input px-2 py-1.5 font-mono text-xs font-semibold tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Descanso (s)
                    <input
                      type="number"
                      min={5}
                      max={600}
                      value={Math.round(engine.snap.intervalRestMs / 1000)}
                      onChange={(e) => engine.updateInterval({ restSec: Number(e.target.value) })}
                      className="ui-input px-2 py-1.5 font-mono text-xs font-semibold tabular-nums"
                    />
                  </label>
                  <label className="flex flex-col gap-1 text-[11px] font-medium" style={{ color: 'var(--text-secondary)' }}>
                    Series
                    <input
                      type="number"
                      min={1}
                      max={20}
                      value={engine.snap.intervalTotalSets}
                      onChange={(e) => engine.updateInterval({ sets: Number(e.target.value) })}
                      className="ui-input px-2 py-1.5 font-mono text-xs font-semibold tabular-nums"
                    />
                  </label>
                </div>
              </div>
            )}

            {engine.snap.mode === 'stopwatch' && (
              <div>
                <p className="ui-overline mb-2">Vueltas ({engine.snap.laps.length})</p>
                {engine.snap.laps.length === 0 ? (
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Iniciá el cronómetro y usá el botón «Vuelta» para marcar vueltas.
                  </p>
                ) : (
                  <div className="max-h-40 space-y-1 overflow-y-auto">
                    {[...engine.snap.laps].reverse().map((lap) => {
                      const d = formatStopwatchParts(lap.deltaMs);
                      const t = formatStopwatchParts(lap.totalMs);
                      return (
                        <div
                          key={lap.index}
                          className="ui-row flex items-center justify-between px-2.5 py-1.5 font-mono text-xs tabular-nums"
                        >
                          <span style={{ color: 'var(--text-muted)' }}>#{lap.index}</span>
                          <span>+{d.mm}:{d.ss}.{d.cs}</span>
                          <span className="font-semibold">{t.mm}:{t.ss}.{t.cs}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {watchStyle === 'deportivo' && (
              <div className="pt-3" style={{ borderTop: '1px solid var(--ui-divider)' }}>
                <p className="ui-overline mb-2">Carcasa deportiva</p>
                <div className="grid grid-cols-2 gap-1.5">
                  {SHELL_OPTIONS.map((opt) => {
                    const active = sportShell === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSportShell(opt.id)}
                        className="ui-row ui-row-interactive px-2.5 py-1.5 text-left text-xs font-semibold"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--ui-control)',
                                boxShadow: 'inset 2.5px 0 0 var(--primary)',
                                color: 'var(--text-primary)',
                              }
                            : { color: 'var(--text-secondary)' }
                        }
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Saved times: full list when the dock has overflow */}
            <div className="pt-3" style={{ borderTop: '1px solid var(--ui-divider)' }}>
              <p className="ui-overline mb-2">Tiempos guardados ({savedPresetsSec.length})</p>
              <div className="grid max-h-44 grid-cols-3 gap-1.5 overflow-y-auto">
                {savedPresetsSec.map((value) => {
                  const active = value === activeSeconds;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => handleApplyPreset(value)}
                      aria-pressed={active}
                      className="ui-row ui-row-interactive px-2 py-1.5 font-mono text-[11px] font-semibold tabular-nums"
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--ui-control)',
                              boxShadow: 'inset 2.5px 0 0 var(--primary)',
                              color: 'var(--text-primary)',
                            }
                          : { color: 'var(--text-secondary)' }
                      }
                    >
                      {formatPreset(value)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Sound mixer */}
            <div className="pt-3" style={{ borderTop: '1px solid var(--ui-divider)' }}>
              <SoundMixerPanel
                mixer={sound.mixer}
                extras={{
                  tick: (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={sound.settings.tickPreset}
                        onChange={(e) => sound.setTickPreset(e.target.value as TickPreset)}
                        className="ui-input min-w-0 flex-1 px-2 py-1.5 text-xs font-medium"
                      >
                        {TICK_PRESETS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                        <option value="custom" disabled={!sound.settings.customTickName}>
                          {sound.settings.customTickName
                            ? `Propio: ${sound.settings.customTickName}`
                            : 'Archivo propio…'}
                        </option>
                      </select>
                      <button
                        type="button"
                        onClick={sound.previewTick}
                        aria-label="Probar sonido por segundo"
                        title="Probar sonido por segundo"
                        className="ui-btn-secondary grid h-8 w-8 shrink-0 place-items-center"
                      >
                        <Play className="h-3 w-3 fill-current" />
                      </button>
                      <label
                        className="ui-btn-secondary inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 px-2 text-[11px]"
                        title="Subir tu propio audio (.mp3, .wav, .ogg)"
                      >
                        <Upload className="h-3 w-3" />
                        Subir
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={(e) => {
                            handleUpload('tick', e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  ),
                  alarm: (
                    <div className="flex items-center gap-1.5">
                      <select
                        value={sound.settings.alarmPreset}
                        onChange={(e) => sound.setAlarmPreset(e.target.value as AlarmPreset)}
                        className="ui-input min-w-0 flex-1 px-2 py-1.5 text-xs font-medium"
                      >
                        {ALARM_PRESETS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                        <option value="custom" disabled={!sound.settings.customAlarmName}>
                          {sound.settings.customAlarmName
                            ? `Propio: ${sound.settings.customAlarmName}`
                            : 'Archivo propio…'}
                        </option>
                      </select>
                      <button
                        type="button"
                        onClick={sound.previewAlarm}
                        aria-label="Probar alarma y agitación"
                        title="Probar alarma y agitación"
                        className="ui-btn-secondary grid h-8 w-8 shrink-0 place-items-center"
                      >
                        <Play className="h-3 w-3 fill-current" />
                      </button>
                      <label
                        className="ui-btn-secondary inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 px-2 text-[11px]"
                        title="Subir tu propio audio (.mp3, .wav, .ogg)"
                      >
                        <Upload className="h-3 w-3" />
                        Subir
                        <input
                          type="file"
                          accept="audio/*"
                          className="hidden"
                          onChange={(e) => {
                            handleUpload('alarm', e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </label>
                    </div>
                  ),
                }}
              />
            </div>
          </aside>
        )}
      </div>
    </div>,
    document.body,
  );
}
