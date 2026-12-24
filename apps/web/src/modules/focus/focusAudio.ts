import { createOutput, getAudioContext, primeAudio } from '../../audio/audioCore';
import { SoundMixer } from '../../audio/soundMixer';

export type FlipClockEdition = 'solari' | 'twemco' | 'walnut';
export type HourglassEdition = 'brass' | 'obsidian' | 'silver';
export type BraunDialEdition = 'braun-white' | 'graphite' | 'cartografia-ed';
export type AmbientSoundId = 'rain' | 'brown' | 'wind' | 'fire';

function readLegacyFocusSoundEnabled(): boolean | undefined {
  try {
    const raw = window.localStorage.getItem('rumbo:preferences:v1');
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as { focusSoundEnabled?: unknown };
    return typeof parsed.focusSoundEnabled === 'boolean' ? parsed.focusSoundEnabled : undefined;
  } catch {
    return undefined;
  }
}

/** Shared mixer for the focus module: instrument ticks, ambient bed and finish alarm. */
export const focusMixer = new SoundMixer(
  'rumbo:focus:mixer:v1',
  [
    { id: 'instrument', label: 'Instrumento', defaultEnabled: true, defaultVolume: 1 },
    { id: 'ambient', label: 'Ambiente', defaultEnabled: true, defaultVolume: 1 },
    { id: 'alarm', label: 'Al final', defaultEnabled: true, defaultVolume: 1 },
  ],
  { masterEnabled: readLegacyFocusSoundEnabled() ?? true },
);

let lastFlapSoundTs = 0;

function readyContext(): AudioContext | null {
  const ac = getAudioContext();
  if (!ac) return null;
  primeAudio();
  return ac;
}

/** 3-part physical split-flap clack (PVC latch + impact slap + edition-tuned hollow chassis thud). */
export function playFlipClack(edition: FlipClockEdition, isHeavyMinute = true): void {
  const level = focusMixer.level('instrument');
  if (level <= 0) return;
  const nowMs = performance.now();
  if (nowMs - lastFlapSoundTs < (isHeavyMinute ? 55 : 130)) return;
  lastFlapSoundTs = nowMs;

  const ac = readyContext();
  if (!ac) return;
  try {
    const out = createOutput(ac, level);
    const t0 = ac.currentTime;
    const vol = isHeavyMinute ? 1.0 : 0.24;

    const clickOsc = ac.createOscillator();
    const clickGain = ac.createGain();
    clickOsc.type = 'triangle';
    clickOsc.frequency.setValueAtTime(2400, t0);
    clickOsc.frequency.exponentialRampToValueAtTime(600, t0 + 0.008);
    clickGain.gain.setValueAtTime(0.03 * vol, t0);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.009);
    clickOsc.connect(clickGain).connect(out);
    clickOsc.start(t0);
    clickOsc.stop(t0 + 0.011);

    const tHit = t0 + (isHeavyMinute ? 0.035 : 0.015);
    const len = Math.floor(ac.sampleRate * 0.032);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, 3.6);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = edition === 'walnut' ? 760 : edition === 'twemco' ? 1120 : 940;
    bp.Q.value = 1.35;
    const hitGain = ac.createGain();
    hitGain.gain.value = 0.22 * vol;
    src.connect(bp).connect(hitGain).connect(out);
    src.start(tHit);

    if (isHeavyMinute) {
      const thudOsc = ac.createOscillator();
      const thudGain = ac.createGain();
      thudOsc.type = 'sine';
      const baseHz = edition === 'walnut' ? 145 : edition === 'twemco' ? 195 : 172;
      thudOsc.frequency.setValueAtTime(baseHz, tHit);
      thudOsc.frequency.exponentialRampToValueAtTime(baseHz * 0.52, tHit + 0.048);
      thudGain.gain.setValueAtTime(0.085, tHit);
      thudGain.gain.exponentialRampToValueAtTime(0.0001, tHit + 0.052);
      thudOsc.connect(thudGain).connect(out);
      thudOsc.start(tHit);
      thudOsc.stop(tHit + 0.055);
    }
  } catch {
    // Ignore audio context errors
  }
}

export function playBraunRatchet(volume = 0.055): void {
  const level = focusMixer.level('instrument');
  if (level <= 0) return;
  const ac = readyContext();
  if (!ac) return;
  try {
    const out = createOutput(ac, level);
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1150, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(290, ac.currentTime + 0.02);
    g.gain.setValueAtTime(volume, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.024);
    osc.connect(g).connect(out);
    osc.start();
    osc.stop(ac.currentTime + 0.028);
  } catch {
    // Ignore audio context errors
  }
}

export function playBraunAlarm(): void {
  const level = focusMixer.level('alarm');
  if (level <= 0) return;
  const ac = readyContext();
  if (!ac) return;
  try {
    const out = createOutput(ac, level);
    [0, 0.14, 0.28].forEach((offset) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = 1320;
      const t = ac.currentTime + offset;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.1);
    });
  } catch {
    // Ignore audio context errors
  }
}

export function playBrassBowl(): void {
  const level = focusMixer.level('alarm');
  if (level <= 0) return;
  const ac = readyContext();
  if (!ac) return;
  try {
    const out = createOutput(ac, level);
    [432, 864, 1296].forEach((freq, idx) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const peak = idx === 0 ? 0.065 : idx === 1 ? 0.024 : 0.01;
      g.gain.setValueAtTime(0.0001, ac.currentTime);
      g.gain.exponentialRampToValueAtTime(peak, ac.currentTime + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 2.4 - idx * 0.5);
      osc.connect(g).connect(out);
      osc.start();
      osc.stop(ac.currentTime + 2.5);
    });
  } catch {
    // Ignore audio context errors
  }
}

export function playFocusCompletionChime(): void {
  const level = focusMixer.level('alarm');
  if (level <= 0) return;
  const ac = readyContext();
  if (!ac) return;
  try {
    const out = createOutput(ac, level);
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = ac.currentTime + i * 0.14;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.055, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.9);
    });
  } catch {
    // Ignore audio context errors
  }
}

function updateNodeGain(gain: GainNode, target: number): void {
  const ac = getAudioContext();
  if (!ac) return;
  try {
    gain.gain.setTargetAtTime(Math.max(0.0001, target), ac.currentTime, 0.04);
  } catch {
    gain.gain.value = Math.max(0.0001, target);
  }
}

/** Continuous delicate granular quartz whisper while Hourglass flows. */
export class SandWhisperController {
  private nodes: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private unsubscribe: (() => void) | null = null;

  private refresh(): void {
    if (!this.nodes) return;
    updateNodeGain(this.nodes.gain, focusMixer.level('instrument') * 0.038);
  }

  start(): void {
    if (this.nodes) return;
    if (focusMixer.level('instrument') <= 0) return;
    const ac = readyContext();
    if (!ac) return;
    try {
      const len = ac.sampleRate * 3;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = Math.random() > 0.96 ? (Math.random() * 2 - 1) * 0.6 : (Math.random() * 2 - 1) * 0.08;
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 4600;
      bp.Q.value = 1.6;

      const gain = ac.createGain();
      const level = focusMixer.level('instrument') * 0.038;
      gain.gain.setValueAtTime(0.0001, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, level), ac.currentTime + 0.4);

      src.connect(bp).connect(gain).connect(ac.destination);
      src.start();
      this.nodes = { src, gain };
      this.unsubscribe = focusMixer.subscribe(() => this.refresh());
    } catch {
      this.nodes = null;
    }
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (!this.nodes) return;
    const ref = this.nodes;
    this.nodes = null;
    const ac = getAudioContext();
    try {
      if (ac) {
        ref.gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 0.22);
      }
      window.setTimeout(() => {
        try {
          ref.src.stop();
          ref.gain.disconnect();
        } catch {
          // Ignore already stopped
        }
      }, 250);
    } catch {
      // Ignore cleanup errors
    }
  }
}

/** Procedural offline-capable ambient soundscape engine (rain, brown noise, forest wind, fireplace). */
export class AmbientSoundController {
  private nodes: { src: AudioBufferSourceNode; gain: GainNode } | null = null;
  private activeId: AmbientSoundId | null = null;
  private unsubscribe: (() => void) | null = null;

  get current(): AmbientSoundId | null {
    return this.activeId;
  }

  private refresh(): void {
    if (!this.nodes) return;
    updateNodeGain(this.nodes.gain, focusMixer.level('ambient') * 0.25);
  }

  /** Kept for compatibility: routes into the shared mixer's ambient channel. */
  setVolume(vol01: number): void {
    focusMixer.setChannelVolume('ambient', vol01);
  }

  stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
    if (this.nodes) {
      try {
        this.nodes.src.stop();
        this.nodes.gain.disconnect();
      } catch {
        // Ignore cleanup errors
      }
      this.nodes = null;
    }
    this.activeId = null;
  }

  toggle(id: AmbientSoundId): AmbientSoundId | null {
    if (this.activeId === id) {
      this.stop();
      return null;
    }
    this.stop();
    const ac = readyContext();
    if (!ac) return null;

    try {
      const len = ac.sampleRate * 3;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);

      let lastOut = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        if (id === 'brown' || id === 'fire') {
          data[i] = (lastOut + 0.025 * white) / 1.025;
          lastOut = data[i]!;
          data[i]! *= 3.2;
          if (id === 'fire' && Math.random() > 0.9986) {
            data[i]! += (Math.random() - 0.5) * 0.65;
          }
        } else {
          lastOut = 0.96 * lastOut + 0.04 * white;
          data[i] = id === 'rain' ? white * 0.35 + lastOut * 0.9 : lastOut * 2.4;
        }
      }

      const src = ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = ac.createBiquadFilter();
      if (id === 'rain') {
        filter.type = 'bandpass';
        filter.frequency.value = 1100;
        filter.Q.value = 0.6;
      } else if (id === 'wind') {
        filter.type = 'bandpass';
        filter.frequency.value = 420;
        filter.Q.value = 1.4;
      } else if (id === 'fire') {
        filter.type = 'lowpass';
        filter.frequency.value = 650;
      } else {
        filter.type = 'lowpass';
        filter.frequency.value = 340;
      }

      const gain = ac.createGain();
      gain.gain.value = Math.max(0.0001, focusMixer.level('ambient') * 0.25);

      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();

      this.nodes = { src, gain };
      this.activeId = id;
      this.unsubscribe = focusMixer.subscribe(() => this.refresh());
      return id;
    } catch {
      this.stop();
      return null;
    }
  }
}
