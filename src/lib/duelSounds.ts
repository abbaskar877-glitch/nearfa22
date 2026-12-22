const DUEL_STATS_KEY = "lugha-duel-career-stats-v1";
const DUEL_MUTE_KEY = "lugha-duel-muted";

export interface DuelCareerStats {
  matchesPlayed: number;
  wins: number;
  draws: number;
  bestScore: number;
  totalPoints: number;
}

export function readDuelCareerStats(): DuelCareerStats {
  try {
    const raw = localStorage.getItem(DUEL_STATS_KEY);
    if (!raw) {
      return { matchesPlayed: 0, wins: 0, draws: 0, bestScore: 0, totalPoints: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<DuelCareerStats>;
    return {
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
      wins: Number(parsed.wins) || 0,
      draws: Number(parsed.draws) || 0,
      bestScore: Number(parsed.bestScore) || 0,
      totalPoints: Number(parsed.totalPoints) || 0,
    };
  } catch {
    return { matchesPlayed: 0, wins: 0, draws: 0, bestScore: 0, totalPoints: 0 };
  }
}

export function recordDuelMatchStats(input: {
  won: boolean;
  draw: boolean;
  score: number;
}): DuelCareerStats {
  const prev = readDuelCareerStats();
  const next: DuelCareerStats = {
    matchesPlayed: prev.matchesPlayed + 1,
    wins: prev.wins + (input.won ? 1 : 0),
    draws: prev.draws + (input.draw ? 1 : 0),
    bestScore: Math.max(prev.bestScore, input.score),
    totalPoints: prev.totalPoints + Math.max(0, input.score),
  };
  try {
    localStorage.setItem(DUEL_STATS_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function isDuelSoundMuted(): boolean {
  try {
    return localStorage.getItem(DUEL_MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function setDuelSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(DUEL_MUTE_KEY, muted ? "1" : "0");
  } catch {
    // ignore
  }
}

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (isDuelSoundMuted()) return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = "sine",
  gainPeak = 0.06,
  delaySec = 0,
) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const startAt = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startAt);
    gain.gain.setValueAtTime(0.0001, startAt);
    gain.gain.exponentialRampToValueAtTime(gainPeak, startAt + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startAt);
    osc.stop(startAt + durationSec + 0.02);
  } catch {
    // ignore audio synth errors
  }
}

export function playTapSfx() {
  playTone(480, 0.045, "sine", 0.035);
}

export function playPairSnapSfx(pairStep: number) {
  const notes = [523.25, 587.33, 659.25, 783.99];
  const f = notes[Math.min(notes.length - 1, Math.max(0, pairStep))];
  playTone(f, 0.11, "triangle", 0.065);
}

export function playPowerUpSfx() {
  playTone(659.25, 0.09, "sine", 0.055, 0);
  playTone(987.77, 0.14, "sine", 0.06, 0.07);
}

export function playCountdownBeep(final = false) {
  playTone(final ? 784 : 493.88, final ? 0.14 : 0.08, "sine", 0.05);
}

export function playCorrectSfx() {
  playTone(587.33, 0.1, "sine", 0.065, 0);
  playTone(880, 0.16, "triangle", 0.07, 0.075);
}

export function playWrongSfx() {
  // Warm gentle low wood tap (no harsh buzzer)
  playTone(293.66, 0.09, "sine", 0.04, 0);
  playTone(246.94, 0.13, "sine", 0.035, 0.08);
}

export function playOpponentLockSfx() {
  playTone(440, 0.05, "sine", 0.025);
}

export function playVictorySfx() {
  playTone(523.25, 0.11, "triangle", 0.065, 0);
  playTone(659.25, 0.11, "triangle", 0.065, 0.09);
  playTone(783.99, 0.13, "triangle", 0.07, 0.18);
  playTone(1046.5, 0.25, "triangle", 0.08, 0.28);
}
