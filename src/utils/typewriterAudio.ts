import {SceneItem, ThemeSettings, TypewriterSoundId} from '../types/project';

const MIN_KEY_SOUND_INTERVAL_MS = 20;

let sharedAudioCtx: AudioContext | null = null;
let sharedNoiseBuffer: AudioBuffer | null = null;
let testBurstTimers: number[] = [];
let lastKeySoundAtMs = -Infinity;
let lifecycleListenersAttached = false;

interface WindowWithWebkitAudio extends Window {
  webkitAudioContext?: typeof AudioContext;
}

function getNowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

function attachAudioLifecycleListeners(): void {
  if (lifecycleListenersAttached) return;
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  lifecycleListenersAttached = true;

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      suspendTypewriterAudio();
    }
  });
  window.addEventListener('pagehide', () => {
    suspendTypewriterAudio();
  });
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as WindowWithWebkitAudio).webkitAudioContext;
  if (!AudioCtx) return null;

  attachAudioLifecycleListeners();

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
    sharedNoiseBuffer = null;
    lastKeySoundAtMs = -Infinity;
  }
  return sharedAudioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (sharedNoiseBuffer && sharedNoiseBuffer.sampleRate === ctx.sampleRate) {
    return sharedNoiseBuffer;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.08));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    channel[i] = Math.random() * 2 - 1;
  }
  sharedNoiseBuffer = buffer;
  return buffer;
}

export function suspendTypewriterAudio(): void {
  stopTypewriterTestBurst();
  lastKeySoundAtMs = -Infinity;
  if (
    sharedAudioCtx &&
    sharedAudioCtx.state === 'running' &&
    typeof sharedAudioCtx.suspend === 'function'
  ) {
    try {
      const pending = sharedAudioCtx.suspend();
      if (pending && typeof pending.catch === 'function') {
        pending.catch(() => {});
      }
    } catch {
      // Ignore suspend failures in restricted browser audio states
    }
  }
}

export function unlockTypewriterAudio(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
}

export function playTypewriterKeySound(
  soundId: TypewriterSoundId,
  muted = false,
  volume = 1,
): void {
  const safeVolume = Math.max(0, Math.min(1, Number.isFinite(volume) ? volume : 1));
  if (muted || soundId === 'none' || safeVolume <= 0) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  if (ctx.state !== 'running') return;

  const nowMs = getNowMs();
  if (nowMs - lastKeySoundAtMs < MIN_KEY_SOUND_INTERVAL_MS) {
    return;
  }
  lastKeySoundAtMs = nowMs;

  const now = ctx.currentTime;
  const pitchJitter = 0.92 + Math.random() * 0.16;
  const gainJitter = (0.85 + Math.random() * 0.25) * safeVolume;

  if (soundId === 'classic-typewriter') {
    // Crisp mechanical snap (band-passed noise burst)
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900 * pitchJitter, now);
    filter.Q.setValueAtTime(1.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(Math.max(0.0001, 0.16 * gainJitter), now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.025);

    // Warm mechanical thud body
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(215 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.028);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(Math.max(0.0001, 0.17 * gainJitter), now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.032);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.035);
    return;
  }

  if (soundId === 'soft-keyboard') {
    // Gentle damped keycap tap
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1050 * pitchJitter, now);
    filter.Q.setValueAtTime(1.3, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(Math.max(0.0001, 0.08 * gainJitter), now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.015);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.018);

    // Subtle soft sine thock
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(155, now + 0.018);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(Math.max(0.0001, 0.085 * gainJitter), now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.02);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.022);
    return;
  }

  if (soundId === 'retro-8bit') {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    const baseFreq = 560 * pitchJitter;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.setValueAtTime(baseFreq * 1.12, now + 0.009);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(Math.max(0.0001, 0.055 * gainJitter), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.03);
  }
}

export function stopTypewriterTestBurst(): void {
  if (typeof window !== 'undefined') {
    testBurstTimers.forEach((id) => window.clearTimeout(id));
  }
  testBurstTimers = [];
  lastKeySoundAtMs = -Infinity;
}

export function playTypewriterTestBurst(
  soundId: TypewriterSoundId,
  speedMs: number,
  volume = 1,
): void {
  stopTypewriterTestBurst();

  if (soundId === 'none' || volume <= 0) return;
  unlockTypewriterAudio();

  const stepMs = Math.max(26, Math.min(75, speedMs));
  const taps = 5;
  for (let i = 0; i < taps; i += 1) {
    const timer = window.setTimeout(() => {
      playTypewriterKeySound(soundId, false, volume);
    }, i * stepMs);
    testBurstTimers.push(timer);
  }
}

export function getTypewriterCharDelay(
  text: string,
  revealedIndex: number,
  baseSpeedMs: number,
): number {
  const ch = text[revealedIndex] ?? '';
  const next = text[revealedIndex + 1] ?? '';

  // For consecutive dots like "...", pause noticeably only after the final dot
  if (ch === '.' && next === '.') {
    return Math.max(14, Math.round(baseSpeedMs * 0.75));
  }

  if (ch === '.' || ch === '!' || ch === '?' || ch === '…') {
    return baseSpeedMs + Math.max(150, Math.round(baseSpeedMs * 5.2));
  }

  if (ch === ',' || ch === ';' || ch === ':') {
    return baseSpeedMs + Math.max(70, Math.round(baseSpeedMs * 2.5));
  }

  if (ch === '\n') {
    return baseSpeedMs + Math.max(110, Math.round(baseSpeedMs * 3.4));
  }

  if (ch === ' ' || ch === '\t') {
    return Math.max(8, Math.round(baseSpeedMs * 0.65));
  }

  // Slight organic timing jitter per letter
  return Math.max(8, Math.round(baseSpeedMs * (0.88 + Math.random() * 0.24)));
}

export function resolveSceneTypewriter(
  theme: ThemeSettings,
  scene: SceneItem | null | undefined,
): {sound: TypewriterSoundId; speedMs: number} {
  if (scene?.typewriterMode === 'custom') {
    return {
      sound: scene.typewriterSound ?? theme.typewriterSound,
      speedMs:
        typeof scene.typewriterSpeedMs === 'number'
          ? scene.typewriterSpeedMs
          : theme.typewriterSpeedMs,
    };
  }
  return {
    sound: theme.typewriterSound,
    speedMs: theme.typewriterSpeedMs,
  };
}
