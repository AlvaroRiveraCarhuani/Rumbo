import { useSyncExternalStore } from 'react';
import {
  createOutput,
  decodeDataUrl,
  getAudioContext,
  primeAudio,
} from '../../../audio/audioCore';
import { SoundMixer } from '../../../audio/soundMixer';

export const AUDIO_STORAGE_KEY = 'rumbo:prototype:classic-timer-audio:v1';

export type TickPreset =
  | 'none'
  | 'soft_click'
  | 'mechanical'
  | 'escapement'
  | 'wood'
  | 'beep'
  | 'custom';

export type AlarmPreset =
  | 'buzzer'
  | 'alarm_bell'
  | 'boxing_bell'
  | 'triple_beep'
  | 'vintage_chime'
  | 'custom';

export interface SoundSettings {
  /** Master mute (mirrors the shared mixer). */
  readonly enabled: boolean;
  readonly tickPreset: TickPreset;
  readonly alarmPreset: AlarmPreset;
  readonly customTickName: string | null;
  readonly customAlarmName: string | null;
}

export const TICK_PRESETS: readonly { readonly id: TickPreset; readonly label: string }[] = [
  { id: 'none', label: 'Silencio' },
  { id: 'soft_click', label: 'Clic minimalista' },
  { id: 'mechanical', label: 'Mecánico clásico (1/s)' },
  { id: 'escapement', label: 'Escape rápido (5 Hz)' },
  { id: 'wood', label: 'Metrónomo madera' },
  { id: 'beep', label: 'Pulso deportivo' },
];

export const ALARM_PRESETS: readonly { readonly id: AlarmPreset; readonly label: string }[] = [
  { id: 'buzzer', label: 'Chicharra gym (zumbido)' },
  { id: 'triple_beep', label: 'Triple bip deportivo' },
  { id: 'boxing_bell', label: 'Campana de boxeo' },
  { id: 'alarm_bell', label: 'Despertador metálico' },
  { id: 'vintage_chime', label: 'Timbre suave' },
];

const TICK_IDS: readonly TickPreset[] = [
  'none',
  'soft_click',
  'mechanical',
  'escapement',
  'wood',
  'beep',
  'custom',
];
const ALARM_IDS: readonly AlarmPreset[] = [
  'buzzer',
  'alarm_bell',
  'boxing_bell',
  'triple_beep',
  'vintage_chime',
  'custom',
];

interface CustomAudioEntry {
  readonly name: string;
  readonly dataUrl: string;
  buffer: AudioBuffer | null;
  decoding: Promise<AudioBuffer | null> | null;
}

type SettingsListener = () => void;

interface PreviewOptions {
  /** Play even if the master or channel is muted (used by preview buttons). */
  readonly force?: boolean;
}

export const stopwatchMixer = new SoundMixer('rumbo:stopwatch:mixer:v1', [
  { id: 'tick', label: 'Por segundo', defaultEnabled: true, defaultVolume: 1 },
  { id: 'alarm', label: 'Al terminar', defaultEnabled: true, defaultVolume: 1 },
]);

class StopwatchSoundEngine {
  private tickPreset: TickPreset = 'mechanical';
  private alarmPreset: AlarmPreset = 'buzzer';
  private customTick: CustomAudioEntry | null = null;
  private customAlarm: CustomAudioEntry | null = null;
  private activeAlarmSource: AudioBufferSourceNode | null = null;
  private activeTickSource: AudioBufferSourceNode | null = null;
  private alarmRequestId = 0;
  private listeners = new Set<SettingsListener>();
  private snapshot: SoundSettings = this.buildSnapshot();

  constructor() {
    this.loadSaved();
    this.snapshot = this.buildSnapshot();
    stopwatchMixer.subscribe(() => {
      const mixer = stopwatchMixer.getSnapshot();
      if (!mixer.masterEnabled || !stopwatchMixer.isAudible('alarm')) this.stopAlarm();
      if (!mixer.masterEnabled || !stopwatchMixer.isAudible('tick')) this.stopTickAudio();
      this.emit();
    });
  }

  private buildSnapshot(): SoundSettings {
    return {
      enabled: stopwatchMixer.getSnapshot().masterEnabled,
      tickPreset: this.tickPreset,
      alarmPreset: this.alarmPreset,
      customTickName: this.customTick?.name ?? null,
      customAlarmName: this.customAlarm?.name ?? null,
    };
  }

  private emit() {
    this.snapshot = this.buildSnapshot();
    this.listeners.forEach((listener) => listener());
  }

  subscribe = (listener: SettingsListener) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): SoundSettings => this.snapshot;

  private loadSaved() {
    try {
      const raw = window.localStorage.getItem(AUDIO_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw) as {
        tickPreset?: string;
        alarmPreset?: string;
        customTick?: { name?: string; dataUrl?: string } | null;
        customAlarm?: { name?: string; dataUrl?: string } | null;
      };
      if (saved.tickPreset && TICK_IDS.includes(saved.tickPreset as TickPreset)) {
        this.tickPreset = saved.tickPreset as TickPreset;
      }
      if (saved.alarmPreset && ALARM_IDS.includes(saved.alarmPreset as AlarmPreset)) {
        this.alarmPreset = saved.alarmPreset as AlarmPreset;
      }
      if (saved.customTick?.dataUrl) {
        this.customTick = {
          name: saved.customTick.name || 'audio-segundo',
          dataUrl: saved.customTick.dataUrl,
          buffer: null,
          decoding: null,
        };
      }
      if (saved.customAlarm?.dataUrl) {
        this.customAlarm = {
          name: saved.customAlarm.name || 'audio-alarma',
          dataUrl: saved.customAlarm.dataUrl,
          buffer: null,
          decoding: null,
        };
      }
      if (this.tickPreset === 'custom' && !this.customTick) this.tickPreset = 'mechanical';
      if (this.alarmPreset === 'custom' && !this.customAlarm) this.alarmPreset = 'buzzer';
    } catch {
      // Ignore storage errors
    }
  }

  private persist() {
    try {
      const payload = {
        tickPreset: this.tickPreset,
        alarmPreset: this.alarmPreset,
        customTick:
          this.customTick && this.customTick.dataUrl.length < 1_800_000
            ? { name: this.customTick.name, dataUrl: this.customTick.dataUrl }
            : null,
        customAlarm:
          this.customAlarm && this.customAlarm.dataUrl.length < 1_800_000
            ? { name: this.customAlarm.name, dataUrl: this.customAlarm.dataUrl }
            : null,
      };
      window.localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }

  toggleEnabled() {
    stopwatchMixer.toggleMaster();
    if (stopwatchMixer.getSnapshot().masterEnabled) this.playButtonBeep(2200);
  }

  setTickPreset(preset: TickPreset) {
    this.tickPreset = preset;
    this.persist();
    this.emit();
    if (stopwatchMixer.isAudible('tick') && preset !== 'none') this.playTick(true);
  }

  setAlarmPreset(preset: AlarmPreset) {
    this.alarmPreset = preset;
    this.persist();
    this.emit();
    if (stopwatchMixer.isAudible('alarm')) this.playFinishAlarm();
  }

  setCustomAudio(slot: 'tick' | 'alarm', fileName: string, dataUrl: string) {
    const entry: CustomAudioEntry = {
      name: fileName,
      dataUrl,
      buffer: null,
      decoding: null,
    };
    if (slot === 'tick') {
      this.customTick = entry;
      this.tickPreset = 'custom';
    } else {
      this.customAlarm = entry;
      this.alarmPreset = 'custom';
    }
    this.persist();
    this.emit();
    // Decode now (the upload happens inside a user gesture) to avoid latency on first play.
    void this.ensureBuffer(entry);
  }

  /** Call from a user gesture (start button) to unlock audio before the first tick. */
  prime() {
    primeAudio();
    if (this.customTick) void this.ensureBuffer(this.customTick);
    if (this.customAlarm) void this.ensureBuffer(this.customAlarm);
  }

  stopTickAudio() {
    if (this.activeTickSource) {
      try {
        this.activeTickSource.stop();
      } catch {
        // Source already stopped
      }
      this.activeTickSource = null;
    }
  }

  stopAlarm() {
    this.alarmRequestId += 1;
    if (this.activeAlarmSource) {
      try {
        this.activeAlarmSource.stop();
      } catch {
        // Source already stopped
      }
      this.activeAlarmSource = null;
    }
  }

  /** Plays a short tick sequence from the sound test button, even if muted. */
  previewTick() {
    this.prime();
    const ctx = getAudioContext();
    if (!ctx) return;
    const run = () => {
      if (this.tickPreset === 'none') return;
      if (this.tickPreset === 'custom') {
        this.playTick(true, 0, { force: true });
        return;
      }
      for (let i = 0; i < 4; i++) {
        this.playTick(i % 2 === 0, i * 0.42, { force: true });
      }
    };
    if (ctx.state === 'suspended') {
      void ctx.resume().then(run).catch(() => {});
    } else {
      run();
    }
  }

  /** Plays the alarm preview, even if muted. */
  previewAlarm() {
    this.prime();
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => this.playFinishAlarm({ force: true }))
        .catch(() => {});
    } else {
      this.playFinishAlarm({ force: true });
    }
  }

  private uiLevel(): number {
    return stopwatchMixer.masterLevel();
  }

  private tickLevel(force: boolean): number {
    return stopwatchMixer.level('tick', force ? { force: true } : {});
  }

  private alarmLevel(force: boolean): number {
    return stopwatchMixer.level('alarm', force ? { force: true } : {});
  }

  private ensureBuffer(entry: CustomAudioEntry): Promise<AudioBuffer | null> {
    if (entry.buffer) return Promise.resolve(entry.buffer);
    if (entry.decoding) return entry.decoding;
    entry.decoding = (async () => {
      const buffer = await decodeDataUrl(entry.dataUrl);
      entry.buffer = buffer;
      return buffer;
    })().finally(() => {
      entry.decoding = null;
    });
    return entry.decoding;
  }

  private playCustomTick(entry: CustomAudioEntry, level: number, offsetSec: number) {
    const ctx = getAudioContext();
    if (!ctx) return;
    primeAudio();
    const playBuffer = (buffer: AudioBuffer) => {
      if (this.customTick !== entry) return;
      this.stopTickAudio();
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(createOutput(ctx, level * 0.72));
      source.start(ctx.currentTime + Math.max(0, offsetSec));
      this.activeTickSource = source;
      source.onended = () => {
        if (this.activeTickSource === source) this.activeTickSource = null;
      };
    };
    if (entry.buffer) {
      playBuffer(entry.buffer);
    } else {
      void this.ensureBuffer(entry).then((buffer) => {
        if (buffer) playBuffer(buffer);
      });
    }
  }

  /** Digital stopwatch piezo button beep. */
  playButtonBeep(freq = 2400) {
    const level = this.uiLevel();
    if (level <= 0) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    primeAudio();
    const out = createOutput(ctx, level);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.042);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.046);
  }

  /** Crisp metallic mechanical crown press click. */
  playCrownClick() {
    const level = this.uiLevel();
    if (level <= 0) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    primeAudio();
    const out = createOutput(ctx, level);
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.018);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.28));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2900, now);
    filter.Q.setValueAtTime(2.6, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
    noise.connect(filter).connect(gain).connect(out);
    noise.start(now);

    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1420, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.025);
    oscGain.gain.setValueAtTime(0.14, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
    osc.connect(oscGain).connect(out);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  /** Soft contemporary tap. */
  playTap(primary = true) {
    const level = this.uiLevel();
    if (level <= 0) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    primeAudio();
    const out = createOutput(ctx, level);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(primary ? 740 : 520, now);
    osc.frequency.exponentialRampToValueAtTime(primary ? 380 : 280, now + 0.024);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.028);
  }

  playTick(strong = true, offsetSec = 0, options: PreviewOptions = {}) {
    if (this.tickPreset === 'none') return;
    const force = options.force ?? false;
    const level = this.tickLevel(force);
    if (level <= 0) return;

    if (this.tickPreset === 'custom' && this.customTick) {
      this.playCustomTick(this.customTick, level, offsetSec);
      return;
    }

    const ctx = getAudioContext();
    if (!ctx) return;
    primeAudio();
    if (this.tickPreset === 'custom') return;
    const out = createOutput(ctx, level);
    const now = ctx.currentTime + offsetSec;

    if (this.tickPreset === 'soft_click') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1180, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.015);
      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.018);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.02);
      return;
    }

    if (this.tickPreset === 'wood') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(strong ? 860 : 680, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.032);
      gain.gain.setValueAtTime(strong ? 0.19 : 0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.038);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.04);
      return;
    }

    if (this.tickPreset === 'beep') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(strong ? 1950 : 1560, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.026);
      osc.connect(gain).connect(out);
      osc.start(now);
      osc.stop(now + 0.03);
      return;
    }

    // mechanical / escapement
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(strong ? 2350 : 1850, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.011);
    gain.gain.setValueAtTime(strong ? 0.13 : 0.05, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.016);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  playCountdownBeep() {
    const level = this.tickLevel(false);
    if (level <= 0) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    primeAudio();
    const out = createOutput(ctx, level);
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(2048, now);
    gain.gain.setValueAtTime(0.075, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  playPhaseSwitch(nextPhase: 'work' | 'rest') {
    const level = this.tickLevel(false);
    if (level <= 0) return;
    const ctx = getAudioContext();
    if (!ctx) return;
    primeAudio();
    const out = createOutput(ctx, level);
    const now = ctx.currentTime;
    const freqs = nextPhase === 'work' ? [1568, 2093] : [1318, 988];
    freqs.forEach((freq, idx) => {
      const t = now + idx * 0.1;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  playFinishAlarm(options: PreviewOptions = {}) {
    const level = this.alarmLevel(options.force ?? false);
    if (level <= 0) return;
    this.stopAlarm();

    if (this.alarmPreset === 'custom' && this.customAlarm) {
      const entry = this.customAlarm;
      const ctx = getAudioContext();
      if (!ctx) return;
      primeAudio();
      const requestId = this.alarmRequestId;
      const playBuffer = (buffer: AudioBuffer) => {
        if (requestId !== this.alarmRequestId) return;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.connect(createOutput(ctx, level * 0.9));
        source.start(0);
        this.activeAlarmSource = source;
        source.onended = () => {
          if (this.activeAlarmSource === source) this.activeAlarmSource = null;
        };
      };
      if (entry.buffer) {
        playBuffer(entry.buffer);
      } else {
        void this.ensureBuffer(entry).then((buffer) => {
          if (buffer) playBuffer(buffer);
        });
      }
      return;
    }

    const ctx = getAudioContext();
    if (!ctx) return;
    primeAudio();
    const out = createOutput(ctx, level);
    const now = ctx.currentTime;

    if (this.alarmPreset === 'buzzer') {
      [0, 0.72].forEach((offset, idx) => {
        const dur = idx === 1 ? 0.72 : 0.48;
        const t = now + offset;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(920, t);
        filter.Q.setValueAtTime(1.5, t);

        const master = ctx.createGain();
        master.gain.setValueAtTime(0.001, t);
        master.gain.linearRampToValueAtTime(0.28, t + 0.02);
        master.gain.setValueAtTime(0.26, t + dur - 0.06);
        master.gain.exponentialRampToValueAtTime(0.001, t + dur);
        filter.connect(master).connect(out);

        [148, 222, 296].forEach((freq, oscIdx) => {
          const osc = ctx.createOscillator();
          osc.type = oscIdx === 0 ? 'sawtooth' : 'square';
          osc.frequency.setValueAtTime(freq, t);
          const g = ctx.createGain();
          g.gain.setValueAtTime(oscIdx === 0 ? 0.55 : 0.24, t);
          osc.connect(g).connect(filter);
          osc.start(t);
          osc.stop(t + dur + 0.02);
        });
      });
      return;
    }

    if (this.alarmPreset === 'alarm_bell') {
      [0, 0.85].forEach((burstStart) => {
        for (let hit = 0; hit < 10; hit++) {
          const t = now + burstStart + hit * 0.055;
          [1520, 2960, 4280].forEach((freq, pIdx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(pIdx === 0 ? 0.13 : 0.065, t);
            gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.08);
            osc.connect(gain).connect(out);
            osc.start(t);
            osc.stop(t + 0.085);
          });
        }
      });
      return;
    }

    if (this.alarmPreset === 'boxing_bell') {
      [0, 0.34, 0.68].forEach((offset) => {
        const t = now + offset;
        [790, 1575, 2240, 3190].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = i === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.22 / (i + 1), t);
          gain.gain.exponentialRampToValueAtTime(0.0006, t + 1.05);
          osc.connect(gain).connect(out);
          osc.start(t);
          osc.stop(t + 1.1);
        });
      });
      return;
    }

    if (this.alarmPreset === 'triple_beep') {
      [
        { offset: 0, dur: 0.1 },
        { offset: 0.16, dur: 0.1 },
        { offset: 0.32, dur: 0.42 },
        { offset: 0.92, dur: 0.1 },
        { offset: 1.08, dur: 0.1 },
        { offset: 1.24, dur: 0.42 },
      ].forEach(({ offset, dur }) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(2048, t);
        gain.gain.setValueAtTime(0.11, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
        osc.connect(gain).connect(out);
        osc.start(t);
        osc.stop(t + dur + 0.01);
      });
      return;
    }

    // vintage_chime
    [1046.5, 1318.5, 1567.98].forEach((freq, i) => {
      const t = now + i * 0.13;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.65);
      osc.connect(gain).connect(out);
      osc.start(t);
      osc.stop(t + 0.68);
    });
  }
}

export const stopwatchSound = new StopwatchSoundEngine();

export function useStopwatchSound() {
  const settings = useSyncExternalStore(
    stopwatchSound.subscribe,
    stopwatchSound.getSnapshot,
    stopwatchSound.getSnapshot,
  );
  return {
    settings,
    mixer: stopwatchMixer,
    toggleEnabled: () => stopwatchSound.toggleEnabled(),
    setTickPreset: (preset: TickPreset) => stopwatchSound.setTickPreset(preset),
    setAlarmPreset: (preset: AlarmPreset) => stopwatchSound.setAlarmPreset(preset),
    setCustomAudio: (slot: 'tick' | 'alarm', fileName: string, dataUrl: string) =>
      stopwatchSound.setCustomAudio(slot, fileName, dataUrl),
    previewTick: () => stopwatchSound.previewTick(),
    previewAlarm: () => stopwatchSound.previewAlarm(),
    stopAlarm: () => stopwatchSound.stopAlarm(),
  };
}
