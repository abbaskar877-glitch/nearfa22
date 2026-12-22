// Real-time Web Audio vocal isolator / music suppressor
// Uses center-channel extraction (eliminating wide stereo background music),
// multi-band vocal presence shaping, music-band attenuation, and adaptive makeup
// compression so spoken dialogue always stays loud, crisp, and never mutes.

export interface VocalIsolatorGraph {
  setEnabled: (enabled: boolean) => void;
  resume: () => void;
  destroy: () => void;
}

export function createVocalIsolatorGraph(
  video: HTMLVideoElement,
  initialEnabled: boolean,
): VocalIsolatorGraph | null {
  try {
    type AudioCtxCtor = typeof AudioContext;
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: AudioCtxCtor }).webkitAudioContext;
    if (!Ctx) return null;

    const ctx = new Ctx();
    const source = ctx.createMediaElementSource(video);

    // 1. Clean Untouched Bypass Path
    const bypassGain = ctx.createGain();
    source.connect(bypassGain);
    bypassGain.connect(ctx.destination);

    // 2. Smooth Vocal-Isolation / Music-Suppression Path
    // Extract center Mid channel (0.55 * L + 0.55 * R) to cancel wide stereo music/reverb
    const splitter = ctx.createChannelSplitter(2);
    source.connect(splitter);

    const midSum = ctx.createGain();
    midSum.gain.value = 0.55;
    splitter.connect(midSum, 0);
    splitter.connect(midSum, 1);

    // Cut sub-bass & heavy drum thump (< 170 Hz) without thinning voices
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 170;
    hp.Q.value = 0.7;

    // Tuck away low-mid orchestral chords & muddy background beds
    const chordCut = ctx.createBiquadFilter();
    chordCut.type = "peaking";
    chordCut.frequency.value = 320;
    chordCut.Q.value = 0.75;
    chordCut.gain.value = -4.5;

    // Lift core spoken English vocal clarity (1.75 kHz formants)
    const vocalLift = ctx.createBiquadFilter();
    vocalLift.type = "peaking";
    vocalLift.frequency.value = 1750;
    vocalLift.Q.value = 0.85;
    vocalLift.gain.value = 6.5;

    // Lift consonant crispness (3 kHz)
    const consonantLift = ctx.createBiquadFilter();
    consonantLift.type = "peaking";
    consonantLift.frequency.value = 3000;
    consonantLift.Q.value = 1.0;
    consonantLift.gain.value = 3.5;

    // Soften high cymbals & bright synth music (> 5.8 kHz)
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 5800;
    lp.Q.value = 0.7;

    // Smooth dynamics leveling so dialogue never drops out or clips
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -24;
    comp.knee.value = 16;
    comp.ratio.value = 3.0;
    comp.attack.value = 0.005;
    comp.release.value = 0.18;

    const isolatedGain = ctx.createGain();

    midSum.connect(hp);
    hp.connect(chordCut);
    chordCut.connect(vocalLift);
    vocalLift.connect(consonantLift);
    consonantLift.connect(lp);
    lp.connect(comp);
    comp.connect(isolatedGain);
    isolatedGain.connect(ctx.destination);

    let destroyed = false;
    let desiredEnabled = initialEnabled;

    const applyGains = () => {
      if (destroyed) return;
      const now = ctx.currentTime;
      const shouldIsolate = desiredEnabled && ctx.state === "running";
      bypassGain.gain.setTargetAtTime(shouldIsolate ? 0 : 1, now, 0.025);
      isolatedGain.gain.setTargetAtTime(shouldIsolate ? 1.45 : 0, now, 0.025);
    };

    ctx.onstatechange = () => {
      applyGains();
    };

    applyGains();
    if (ctx.state === "suspended") {
      void ctx.resume().then(() => applyGains()).catch(() => {});
    }

    return {
      setEnabled: (enabled: boolean) => {
        desiredEnabled = enabled;
        if (ctx.state === "suspended") {
          void ctx.resume().then(() => applyGains()).catch(() => {});
        }
        applyGains();
      },
      resume: () => {
        if (ctx.state === "suspended") {
          void ctx.resume().then(() => applyGains()).catch(() => {});
        } else {
          applyGains();
        }
      },
      destroy: () => {
        destroyed = true;
        ctx.onstatechange = null;
        void ctx.close().catch(() => {});
      },
    };
  } catch {
    return null;
  }
}
