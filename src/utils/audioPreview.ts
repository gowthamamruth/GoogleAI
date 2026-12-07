import { AudioChannel, MAX_VIBRATION_LEVEL } from '../types/profile';

let sharedAudioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioContext) {
    sharedAudioContext = new AudioCtx();
  }
  if (sharedAudioContext.state === 'suspended') {
    sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

export function triggerQuickSwitchVibration(vibrationLevel: number): void {
  if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  const clamped = Math.max(0, Math.min(MAX_VIBRATION_LEVEL, Math.round(vibrationLevel)));
  if (clamped === 0) {
    // Short tactile confirmation pulse when switching to a silent profile
    navigator.vibrate(30);
    return;
  }
  const pulseMs = 35 + clamped * 24;
  navigator.vibrate([pulseMs, 45, Math.round(pulseMs * 0.65)]);
}

export function previewAudioChannel(channel: AudioChannel, level: number): void {
  if (channel === 'vibration') {
    const clampedVib = Math.max(0, Math.min(MAX_VIBRATION_LEVEL, Math.round(level)));
    if (
      clampedVib > 0 &&
      typeof navigator !== 'undefined' &&
      typeof navigator.vibrate === 'function'
    ) {
      const pulseMs = 35 + clampedVib * 26;
      navigator.vibrate([pulseMs, 55, Math.round(pulseMs * 0.7)]);
    }
    return;
  }

  const clamped = Math.max(0, Math.min(100, level));
  if (clamped === 0) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const gainScale = (clamped / 100) * 0.24;

  if (channel === 'ring') {
    const notes = [587.33, 880, 587.33, 880];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.11;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainScale, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.1);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.11);
    });
    return;
  }

  if (channel === 'notification') {
    const notes = [659.25, 987.77];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + idx * 0.09;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(gainScale * 0.9, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.2);
    });
    return;
  }

  if (channel === 'media') {
    const chord = [261.63, 329.63, 392.0, 493.88];
    chord.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(gainScale * 0.45, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.45);
    });
  }
}
