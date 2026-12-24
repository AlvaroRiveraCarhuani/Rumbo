/**
 * Shared Web Audio core for all modules.
 * One AudioContext for the whole app, unlocked from a user gesture.
 */

let sharedAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (!sharedAudioCtx) {
    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      sharedAudioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  return sharedAudioCtx;
}

/** Call from a click/key press to unlock audio before any timer sound plays. */
export function primeAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
}

/** Creates an output gain node at the given level and connects it to the speakers. */
export function createOutput(ctx: AudioContext, level: number): GainNode {
  const out = ctx.createGain();
  out.gain.setValueAtTime(Math.max(0, level), ctx.currentTime);
  out.connect(ctx.destination);
  return out;
}

/** Decodes an uploaded data URL into an AudioBuffer (low-latency reuse on each play). */
export async function decodeDataUrl(dataUrl: string): Promise<AudioBuffer | null> {
  const ctx = getAudioContext();
  if (!ctx) return null;
  try {
    const response = await fetch(dataUrl);
    const data = await response.arrayBuffer();
    return await ctx.decodeAudioData(data);
  } catch {
    return null;
  }
}
