type ShooterSound =
  | 'shoot'
  | 'botShoot'
  | 'ricochet'
  | 'hitTarget'
  | 'playerHit'
  | 'eliminated'
  | 'victory'
  | 'defeat';

let audioCtx: AudioContext | null = null;
let noiseBuffer: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioContextClass =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

function getNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) {
    return noiseBuffer;
  }
  const length = Math.floor(ctx.sampleRate * 0.25);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  noiseBuffer = buffer;
  return buffer;
}

function playGunshot(ctx: AudioContext, volume: number): void {
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = getNoiseBuffer(ctx);

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1450, now);
  filter.frequency.exponentialRampToValueAtTime(300, now + 0.11);
  filter.Q.value = 0.9;

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(volume, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

  src.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.13);

  const osc = ctx.createOscillator();
  const oscGain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(195, now);
  osc.frequency.exponentialRampToValueAtTime(52, now + 0.08);
  oscGain.gain.setValueAtTime(volume * 0.85, now);
  oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

  osc.connect(oscGain);
  oscGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.1);
}

function playRicochet(ctx: AudioContext): void {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  // Classic crisp pitch-gliding ricochet ping
  osc.type = 'sine';
  const startFreq = 1100 + Math.random() * 350;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(2400, now + 0.045);
  osc.frequency.exponentialRampToValueAtTime(750, now + 0.13);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.06, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  endFreq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType,
  peakGain: number
): void {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);
  if (endFreq !== frequency) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playShooterSound(effect: ShooterSound, muted: boolean): void {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    switch (effect) {
      case 'shoot':
        playGunshot(ctx, 0.18);
        break;
      case 'botShoot':
        playGunshot(ctx, 0.075);
        break;
      case 'ricochet':
        playRicochet(ctx);
        break;
      case 'hitTarget':
        playTone(ctx, 640, 920, 0, 0.09, 'sine', 0.09);
        break;
      case 'playerHit':
        playTone(ctx, 210, 80, 0, 0.12, 'sawtooth', 0.09);
        playTone(ctx, 130, 65, 0.05, 0.14, 'square', 0.05);
        break;
      case 'eliminated':
        playTone(ctx, 340, 85, 0, 0.26, 'sawtooth', 0.08);
        break;
      case 'victory':
        playTone(ctx, 523.25, 523.25, 0, 0.12, 'triangle', 0.09);
        playTone(ctx, 659.25, 659.25, 0.09, 0.12, 'triangle', 0.09);
        playTone(ctx, 783.99, 783.99, 0.18, 0.16, 'triangle', 0.09);
        playTone(ctx, 1046.5, 1046.5, 0.3, 0.28, 'triangle', 0.1);
        break;
      case 'defeat':
        playTone(ctx, 330, 220, 0, 0.18, 'triangle', 0.08);
        playTone(ctx, 220, 140, 0.16, 0.28, 'triangle', 0.08);
        break;
    }
  } catch {
    // Ignore browser audio restrictions
  }
}
