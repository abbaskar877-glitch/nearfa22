// Real-time Web Audio vocal isolator / aggressive music suppressor
// Uses:
//   1. True Mid/Side decomposition (M = 0.5*(L+R), S = 0.5*(L-R))
//   2. Dynamic RMS side-energy ducking (suppresses centered stereo bleed whenever
//      wide stereo music/instrumentation dominates the mix)
//   3. Dual-stage 24 dB/oct bandpass isolation (195 Hz – 4.3 kHz)
//   4. Targeted harmonic/piano/bass/strings cuts (260 Hz, 460 Hz, 780 Hz)
//   5. Speech formant presence & consonant intelligibility boosts (1.6 kHz, 2.95 kHz)
//   6. Fast leveling compressor + soft limiter so dialogue stays crystal clear & loud.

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

    // 1. Untouched Bypass Path
    const bypassGain = ctx.createGain();
    source.connect(bypassGain);
    bypassGain.connect(ctx.destination);

    // 2. True Mid / Side Matrix Decomposition
    const splitter = ctx.createChannelSplitter(2);
    source.connect(splitter);

    // Mid = 0.5 * (L + R) — keeps center-panned dialogue
    const midGainL = ctx.createGain();
    const midGainR = ctx.createGain();
    midGainL.gain.value = 0.5;
    midGainR.gain.value = 0.5;
    const midSum = ctx.createGain();
    midSum.gain.value = 1.0;
    splitter.connect(midGainL, 0);
    splitter.connect(midGainR, 1);
    midGainL.connect(midSum);
    midGainR.connect(midSum);

    // Side = 0.5 * (L - R) — measures wide stereo background music / SFX
    const sideGainL = ctx.createGain();
    const sideGainR = ctx.createGain();
    sideGainL.gain.value = 0.5;
    sideGainR.gain.value = -0.5;
    const sideSum = ctx.createGain();
    sideSum.gain.value = 1.0;
    splitter.connect(sideGainL, 0);
    splitter.connect(sideGainR, 1);
    sideGainL.connect(sideSum);
    sideGainR.connect(sideSum);

    // RMS analysers for adaptive music-vs-voice gating
    const midAnalyser = ctx.createAnalyser();
    midAnalyser.fftSize = 512;
    const sideAnalyser = ctx.createAnalyser();
    sideAnalyser.fftSize = 512;
    midSum.connect(midAnalyser);
    sideSum.connect(sideAnalyser);

    // Dynamic anti-music gate driven by Mid vs Side energy ratio
    const dynamicGate = ctx.createGain();
    dynamicGate.gain.value = 1.0;

    // 3. Dual-Stage 24 dB/oct Highpass (remove kick drums, basslines, rumble < 195 Hz)
    const hp1 = ctx.createBiquadFilter();
    hp1.type = "highpass";
    hp1.frequency.value = 195;
    hp1.Q.value = 0.707;
    const hp2 = ctx.createBiquadFilter();
    hp2.type = "highpass";
    hp2.frequency.value = 215;
    hp2.Q.value = 0.707;

    // 4. Targeted background instrument attenuation (warm chords, strings, synth pads)
    const bassMudCut = ctx.createBiquadFilter();
    bassMudCut.type = "peaking";
    bassMudCut.frequency.value = 265;
    bassMudCut.Q.value = 1.25;
    bassMudCut.gain.value = -7.5;

    const chordBedCut = ctx.createBiquadFilter();
    chordBedCut.type = "peaking";
    chordBedCut.frequency.value = 460;
    chordBedCut.Q.value = 1.1;
    chordBedCut.gain.value = -6.0;

    const boxCut = ctx.createBiquadFilter();
    boxCut.type = "peaking";
    boxCut.frequency.value = 760;
    boxCut.Q.value = 1.2;
    boxCut.gain.value = -3.0;

    // 5. Speech formant clarity & consonant edge boosts
    const formantBoost = ctx.createBiquadFilter();
    formantBoost.type = "peaking";
    formantBoost.frequency.value = 1600;
    formantBoost.Q.value = 0.85;
    formantBoost.gain.value = 7.5;

    const consonantBoost = ctx.createBiquadFilter();
    consonantBoost.type = "peaking";
    consonantBoost.frequency.value = 2950;
    consonantBoost.Q.value = 1.05;
    consonantBoost.gain.value = 5.5;

    // 6. Dual-Stage 24 dB/oct Lowpass (kill cymbals, shimmer, high synth leads > 4.3 kHz)
    const lp1 = ctx.createBiquadFilter();
    lp1.type = "lowpass";
    lp1.frequency.value = 4450;
    lp1.Q.value = 0.707;
    const lp2 = ctx.createBiquadFilter();
    lp2.type = "lowpass";
    lp2.frequency.value = 4150;
    lp2.Q.value = 0.707;

    // 7. Dual-stage vocal leveling & soft brickwall limiting
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -26;
    comp.knee.value = 14;
    comp.ratio.value = 4.2;
    comp.attack.value = 0.004;
    comp.release.value = 0.14;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 3;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.06;

    const isolatedGain = ctx.createGain();

    // Subtle vocal-band mid-side filter wiring
    midSum.connect(dynamicGate);
    dynamicGate.connect(hp1);
    hp1.connect(hp2);
    hp2.connect(bassMudCut);
    bassMudCut.connect(chordBedCut);
    chordBedCut.connect(boxCut);
    boxCut.connect(formantBoost);
    formantBoost.connect(consonantBoost);
    consonantBoost.connect(lp1);
    lp1.connect(lp2);
    lp2.connect(comp);
    comp.connect(limiter);
    limiter.connect(isolatedGain);
    isolatedGain.connect(ctx.destination);

    const midBuf = new Float32Array(midAnalyser.fftSize);
    const sideBuf = new Float32Array(sideAnalyser.fftSize);
    let destroyed = false;
    let desiredEnabled = initialEnabled;
    let rafTimer: number | null = null;

    const computeRms = (arr: Float32Array) => {
      let sum = 0;
      for (let i = 0; i < arr.length; i += 1) {
        const v = arr[i];
        sum += v * v;
      }
      return Math.sqrt(sum / arr.length);
    };

    const tickAdaptiveGate = () => {
      if (destroyed) return;
      if (desiredEnabled && ctx.state === "running") {
        midAnalyser.getFloatTimeDomainData(midBuf);
        sideAnalyser.getFloatTimeDomainData(sideBuf);
        const midRms = computeRms(midBuf);
        const sideRms = computeRms(sideBuf);
        // If wide stereo music dominates strongly over center energy, aggressively duck bed
        // (preserving a 0.22 floor so centered whispers or mono tracks never drop to silence)
        let targetGate = 1.0;
        if (sideRms > 0.012) {
          const dominance = sideRms / (midRms + 0.008);
          if (dominance > 0.92) {
            targetGate = Math.max(0.22, 1 - (dominance - 0.92) * 0.72);
          } else if (dominance > 0.58) {
            targetGate = Math.max(0.58, 1 - (dominance - 0.58) * 0.65);
          }
        }
        dynamicGate.gain.setTargetAtTime(targetGate, ctx.currentTime, 0.035);
      } else {
        dynamicGate.gain.setTargetAtTime(1.0, ctx.currentTime, 0.05);
      }
      rafTimer = window.setTimeout(tickAdaptiveGate, 45);
    };

    const applyGains = () => {
      if (destroyed) return;
      const now = ctx.currentTime;
      const shouldIsolate = desiredEnabled && ctx.state === "running";
      bypassGain.gain.setTargetAtTime(shouldIsolate ? 0 : 1, now, 0.025);
      isolatedGain.gain.setTargetAtTime(shouldIsolate ? 1.65 : 0, now, 0.025);
    };

    ctx.onstatechange = () => {
      applyGains();
    };

    applyGains();
    tickAdaptiveGate();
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
        if (rafTimer !== null) {
          window.clearTimeout(rafTimer);
          rafTimer = null;
        }
        ctx.onstatechange = null;
        void ctx.close().catch(() => {});
      },
    };
  } catch {
    return null;
  }
}
