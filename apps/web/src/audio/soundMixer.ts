import { useSyncExternalStore } from 'react';

export interface MixerChannelConfig {
  readonly id: string;
  readonly label: string;
  readonly defaultEnabled?: boolean;
  readonly defaultVolume?: number;
}

export interface MixerChannelSnapshot {
  readonly id: string;
  readonly label: string;
  readonly enabled: boolean;
  readonly volume: number;
  readonly audible: boolean;
}

export interface MixerSnapshot {
  readonly masterEnabled: boolean;
  readonly masterVolume: number;
  readonly channels: readonly MixerChannelSnapshot[];
}

interface StoredMixer {
  readonly masterEnabled?: boolean;
  readonly masterVolume?: number;
  readonly channels?: Readonly<Record<string, { readonly enabled?: boolean; readonly volume?: number }>>;
}

export interface SoundMixerOptions {
  readonly masterEnabled?: boolean;
}

function clamp01(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(1, Math.max(0, value));
}

/**
 * Small persisted audio mixer: master mute/volume plus any number of named channels.
 * Timing modules ask it for a channel level at play time, so mute and volume apply
 * instantly without touching each sound implementation.
 */
export class SoundMixer {
  private masterEnabled: boolean;
  private masterVolume = 1;
  private readonly channels: Array<{
    readonly id: string;
    readonly label: string;
    enabled: boolean;
    volume: number;
  }>;
  private readonly listeners = new Set<() => void>();
  private snapshot: MixerSnapshot;

  constructor(
    private readonly storageKey: string,
    channelConfigs: readonly MixerChannelConfig[],
    options: SoundMixerOptions = {},
  ) {
    this.masterEnabled = options.masterEnabled ?? true;
    this.channels = channelConfigs.map((config) => ({
      id: config.id,
      label: config.label,
      enabled: config.defaultEnabled ?? true,
      volume: clamp01(config.defaultVolume, 1),
    }));
    this.loadSaved();
    this.snapshot = this.buildSnapshot();
  }

  private buildSnapshot(): MixerSnapshot {
    return {
      masterEnabled: this.masterEnabled,
      masterVolume: this.masterVolume,
      channels: this.channels.map((channel) => ({
        id: channel.id,
        label: channel.label,
        enabled: channel.enabled,
        volume: channel.volume,
        audible: this.masterEnabled && channel.enabled,
      })),
    };
  }

  private emit() {
    this.snapshot = this.buildSnapshot();
    this.listeners.forEach((listener) => listener());
  }

  private loadSaved() {
    try {
      const raw = window.localStorage.getItem(this.storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as StoredMixer;
      if (typeof saved.masterEnabled === 'boolean') this.masterEnabled = saved.masterEnabled;
      this.masterVolume = clamp01(saved.masterVolume, this.masterVolume);
      if (saved.channels) {
        for (const channel of this.channels) {
          const stored = saved.channels[channel.id];
          if (!stored) continue;
          if (typeof stored.enabled === 'boolean') channel.enabled = stored.enabled;
          channel.volume = clamp01(stored.volume, channel.volume);
        }
      }
    } catch {
      // Ignore storage errors
    }
  }

  private persist() {
    try {
      const channels: Record<string, { enabled: boolean; volume: number }> = {};
      for (const channel of this.channels) {
        channels[channel.id] = { enabled: channel.enabled, volume: channel.volume };
      }
      window.localStorage.setItem(
        this.storageKey,
        JSON.stringify({
          masterEnabled: this.masterEnabled,
          masterVolume: this.masterVolume,
          channels,
        }),
      );
    } catch {
      // Ignore quota errors
    }
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): MixerSnapshot => this.snapshot;

  setMasterEnabled(value: boolean) {
    this.masterEnabled = value;
    this.persist();
    this.emit();
  }

  toggleMaster() {
    this.setMasterEnabled(!this.masterEnabled);
  }

  setMasterVolume(value: number) {
    this.masterVolume = clamp01(value, this.masterVolume);
    this.persist();
    this.emit();
  }

  setChannelEnabled(id: string, value: boolean) {
    const channel = this.channels.find((item) => item.id === id);
    if (!channel || channel.enabled === value) return;
    channel.enabled = value;
    this.persist();
    this.emit();
  }

  toggleChannel(id: string) {
    const channel = this.channels.find((item) => item.id === id);
    if (!channel) return;
    this.setChannelEnabled(id, !channel.enabled);
  }

  setChannelVolume(id: string, value: number) {
    const channel = this.channels.find((item) => item.id === id);
    if (!channel) return;
    channel.volume = clamp01(value, channel.volume);
    this.persist();
    this.emit();
  }

  /** Gain for UI feedback sounds (button beeps, taps). */
  masterLevel(): number {
    return this.masterEnabled ? this.masterVolume : 0;
  }

  /**
   * Gain for a channel. Returns 0 when muted.
   * Pass `{ force: true }` for preview buttons that must be heard even while muted.
   */
  level(id: string, options: { readonly force?: boolean } = {}): number {
    const channel = this.channels.find((item) => item.id === id);
    if (!channel) return 0;
    if (options.force) return Math.max(0.6, this.masterVolume * channel.volume);
    if (!this.masterEnabled || !channel.enabled) return 0;
    return this.masterVolume * channel.volume;
  }

  isAudible(id: string): boolean {
    const channel = this.channels.find((item) => item.id === id);
    return this.masterEnabled && (channel?.enabled ?? false);
  }

  channelVolume(id: string): number {
    return this.channels.find((item) => item.id === id)?.volume ?? 0;
  }
}

export function useMixer(mixer: SoundMixer): MixerSnapshot {
  return useSyncExternalStore(mixer.subscribe, mixer.getSnapshot, mixer.getSnapshot);
}
