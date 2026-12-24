import type { ReactNode } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useMixer, type SoundMixer } from './soundMixer';

interface SoundMixerPanelProps {
  readonly mixer: SoundMixer;
  /** Extra controls for a channel (sound presets, preview, upload), keyed by channel id. */
  readonly extras?: Readonly<Record<string, ReactNode>>;
  readonly className?: string;
}

/**
 * Shared system-style sound mixer used by every module:
 * master mute/volume plus one mute toggle and volume slider per channel.
 */
export function SoundMixerPanel({ mixer, extras, className }: SoundMixerPanelProps) {
  const snapshot = useMixer(mixer);
  const masterEnabled = snapshot.masterEnabled;

  return (
    <div className={className ?? 'space-y-2.5'}>
      <div className="flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-center gap-1.5">
          <p className="ui-overline">Canales</p>
          {!masterEnabled && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--status-risk, #dc2626) 14%, transparent)',
                color: 'var(--status-risk, #dc2626)',
              }}
            >
              <VolumeX className="h-3 w-3" />
              Silenciado
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => mixer.toggleMaster()}
          className={`${masterEnabled ? 'ui-btn-ghost' : 'ui-btn-primary'} px-2 py-1 text-[11px]`}
        >
          {masterEnabled ? 'Silenciar todo' : 'Activar todo'}
        </button>
      </div>

      <div className="space-y-1.5">
        {snapshot.channels.map((channel) => {
          const audible = masterEnabled && channel.enabled;
          return (
            <div
              key={channel.id}
              className="ui-row space-y-2.5 px-3 py-2.5 transition-opacity"
              style={{ opacity: audible ? 1 : 0.5 }}
            >
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => mixer.toggleChannel(channel.id)}
                  disabled={!masterEnabled}
                  aria-pressed={channel.enabled}
                  aria-label={
                    !masterEnabled
                      ? `${channel.label} silenciado por el sonido general`
                      : channel.enabled
                        ? `Silenciar ${channel.label}`
                        : `Activar ${channel.label}`
                  }
                  title={
                    !masterEnabled
                      ? 'Sonido general silenciado'
                      : `Silenciar o activar ${channel.label}`
                  }
                  className="ui-btn-ghost -ml-1.5 inline-flex items-center gap-1.5 px-1.5 py-0.5 text-xs font-semibold disabled:cursor-not-allowed"
                  style={{
                    color: audible ? 'var(--text-primary)' : 'var(--text-muted)',
                  }}
                >
                  {audible ? (
                    <Volume2 className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                  ) : (
                    <VolumeX className="h-3.5 w-3.5" />
                  )}
                  {channel.label}
                </button>
                <span
                  className="font-mono text-[11px] font-semibold tabular-nums"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {!masterEnabled ? 'Silenciado' : channel.enabled ? `${Math.round(channel.volume * 100)}%` : 'Off'}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={Math.round(channel.volume * 100)}
                disabled={!audible}
                onChange={(event) => mixer.setChannelVolume(channel.id, Number(event.target.value) / 100)}
                aria-label={`Volumen de ${channel.label}`}
                className="ui-range w-full disabled:opacity-40"
              />
              {extras?.[channel.id]}
            </div>
          );
        })}
      </div>

      <div className="flex items-center gap-3 px-0.5 pt-1">
        <span className="shrink-0 text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
          General
        </span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={Math.round(snapshot.masterVolume * 100)}
          disabled={!masterEnabled}
          onChange={(event) => mixer.setMasterVolume(Number(event.target.value) / 100)}
          aria-label="Volumen general"
          className="ui-range w-full disabled:opacity-40"
        />
        <span
          className="w-8 shrink-0 text-right font-mono text-[11px] font-semibold tabular-nums"
          style={{ color: 'var(--text-muted)' }}
        >
          {Math.round(snapshot.masterVolume * 100)}%
        </span>
      </div>
    </div>
  );
}
