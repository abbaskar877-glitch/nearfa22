let sharedNiAudioCtx: AudioContext | null = null;
let niGlobalMuted = false;

try {
  niGlobalMuted = localStorage.getItem("nearfa-ni-muted") === "1";
} catch {
  // ignore
}

export function setNiAudioMuted(muted: boolean): void {
  niGlobalMuted = muted;
}

export function isNiAudioMuted(): boolean {
  return niGlobalMuted;
}

function getNiAudioContext(): AudioContext | null {
  if (typeof window === "undefined" || niGlobalMuted) return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedNiAudioCtx) {
    sharedNiAudioCtx = new Ctor();
  }
  if (sharedNiAudioCtx.state === "suspended") {
    void sharedNiAudioCtx.resume().catch(() => {});
  }
  return sharedNiAudioCtx;
}

function scheduleTone(
  ctx: AudioContext,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  type: OscillatorType,
  gainPeak: number,
  delaySec = 0,
): void {
  try {
    const startAt = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), startAt);
    if (Math.abs(freqEnd - freqStart) > 1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), startAt + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(gainPeak, startAt + Math.min(0.018, durationSec * 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.025);
  } catch {
    // ignore WebAudio restrictions before gesture unlock
  }
}

export function playNiTapSfx(who: "ni" | "na"): void {
  const ctx = getNiAudioContext();
  if (!ctx) return;
  if (who === "ni") {
    // Playful bouncy robo-chirp
    scheduleTone(ctx, 520, 860, 0.075, "triangle", 0.08, 0);
    scheduleTone(ctx, 780, 1080, 0.08, "sine", 0.07, 0.065);
  } else {
    // Bright cheerful chime
    scheduleTone(ctx, 660, 990, 0.08, "sine", 0.08, 0);
    scheduleTone(ctx, 990, 1320, 0.11, "triangle", 0.07, 0.07);
  }
}

export function playNiCheerSfx(streak = 1): void {
  const ctx = getNiAudioContext();
  if (!ctx) return;
  if (streak >= 5) {
    // Stadium fanfare chord progression!
    scheduleTone(ctx, 523.25, 523.25, 0.09, "triangle", 0.085, 0);
    scheduleTone(ctx, 659.25, 659.25, 0.09, "triangle", 0.085, 0.07);
    scheduleTone(ctx, 783.99, 783.99, 0.1, "triangle", 0.09, 0.14);
    scheduleTone(ctx, 1046.5, 1174.66, 0.24, "sine", 0.1, 0.22);
    scheduleTone(ctx, 1318.5, 1567.98, 0.22, "triangle", 0.06, 0.26);
    return;
  }
  if (streak >= 3) {
    // Energetic triple cheer burst
    scheduleTone(ctx, 587.33, 587.33, 0.08, "triangle", 0.08, 0);
    scheduleTone(ctx, 783.99, 783.99, 0.09, "triangle", 0.085, 0.075);
    scheduleTone(ctx, 1046.5, 1108.73, 0.19, "sine", 0.095, 0.155);
    return;
  }
  // Lively happy pop
  scheduleTone(ctx, 587.33, 880, 0.095, "sine", 0.075, 0);
  scheduleTone(ctx, 880, 1046.5, 0.12, "triangle", 0.07, 0.075);
}

export function playNiShoutScoldSfx(wrongStreak: number): void {
  const ctx = getNiAudioContext();
  if (!ctx) return;
  if (wrongStreak >= 4) {
    // Maximum comedy drama megaphone alarm! ("HEY WAKE UP!")
    scheduleTone(ctx, 640, 440, 0.085, "sawtooth", 0.065, 0);
    scheduleTone(ctx, 720, 460, 0.085, "sawtooth", 0.07, 0.1);
    scheduleTone(ctx, 780, 390, 0.11, "sawtooth", 0.075, 0.2);
    scheduleTone(ctx, 320, 165, 0.2, "triangle", 0.09, 0.32);
    return;
  }
  if (wrongStreak === 3) {
    // Loud comical megaphone double-honk + cartoon drop
    scheduleTone(ctx, 560, 490, 0.09, "sawtooth", 0.06, 0);
    scheduleTone(ctx, 660, 430, 0.11, "sawtooth", 0.065, 0.11);
    scheduleTone(ctx, 340, 185, 0.18, "triangle", 0.085, 0.24);
    return;
  }
  if (wrongStreak === 2) {
    // Funny warning wah-wah slide
    scheduleTone(ctx, 420, 310, 0.11, "triangle", 0.08, 0);
    scheduleTone(ctx, 320, 210, 0.16, "sawtooth", 0.05, 0.11);
    return;
  }
  // Light playful cartoon boing
  scheduleTone(ctx, 360, 235, 0.13, "triangle", 0.075, 0);
}

export function playNiLaughGiggleSfx(): void {
  const ctx = getNiAudioContext();
  if (!ctx) return;
  scheduleTone(ctx, 520, 740, 0.06, "sine", 0.065, 0);
  scheduleTone(ctx, 580, 820, 0.06, "sine", 0.065, 0.075);
  scheduleTone(ctx, 640, 920, 0.08, "triangle", 0.07, 0.15);
}
