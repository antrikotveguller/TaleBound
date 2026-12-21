// @vitest-environment jsdom
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {
  playTypewriterTestBurst,
  stopTypewriterTestBurst,
} from './typewriterAudio';

describe('typewriterAudio lifecycle and timer cleanup', () => {
  const originalAudioContext = window.AudioContext;

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    stopTypewriterTestBurst();
    window.AudioContext = originalAudioContext;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('cancels pending preview burst timers when stopTypewriterTestBurst is called', () => {
    const resume = vi.fn(() => Promise.resolve());
    const start = vi.fn();
    const stop = vi.fn();
    const connect = vi.fn();

    class FakeAudioContext {
      state: AudioContextState = 'running';
      currentTime = 0;
      sampleRate = 44100;
      destination = {};
      resume = resume;
      createBuffer = () => ({getChannelData: () => new Float32Array(128)});
      createBufferSource = () => ({buffer: null, connect, start, stop});
      createBiquadFilter = () => ({
        type: 'bandpass',
        frequency: {setValueAtTime: vi.fn()},
        Q: {setValueAtTime: vi.fn()},
        connect,
      });
      createGain = () => ({
        gain: {setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn()},
        connect,
      });
      createOscillator = () => ({
        type: 'triangle',
        frequency: {setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn()},
        connect,
        start,
        stop,
      });
    }
    window.AudioContext = FakeAudioContext as unknown as typeof AudioContext;

    playTypewriterTestBurst('classic-typewriter', 50, 1);
    vi.advanceTimersByTime(60);
    const callsBeforeStop = start.mock.calls.length;
    expect(callsBeforeStop).toBeGreaterThan(0);

    stopTypewriterTestBurst();
    vi.advanceTimersByTime(500);
    expect(start.mock.calls.length).toBe(callsBeforeStop);
  });

  it('recreates AudioContext if the previous shared instance transitioned to closed', async () => {
    vi.resetModules();
    let createdCount = 0;

    class ClosingAudioContext {
      state: AudioContextState;
      resume = vi.fn(() => Promise.resolve());
      constructor() {
        createdCount += 1;
        this.state = createdCount === 1 ? 'closed' : 'running';
      }
    }
    window.AudioContext = ClosingAudioContext as unknown as typeof AudioContext;

    const freshAudio = await import('./typewriterAudio');
    freshAudio.unlockTypewriterAudio();
    expect(createdCount).toBe(1);
    freshAudio.unlockTypewriterAudio();
    expect(createdCount).toBe(2);
  });
});
