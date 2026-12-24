// Real-time Web Audio vocal isolator / music suppressor
// Works reliably on BOTH stereo AND mono cartoon/anime mixes using:
//   1. True Mid/Side decomposition (M = 0.5*(L+R), S = 0.5*(L-R))
//   2. Dedicated speech-band RMS detector (600 Hz – 2.9 kHz) + Side RMS detector
//      for adaptive music ducking between dialogue lines (even on mono tracks!)
//   3. Dual-stage 24 dB/oct highpass (220 Hz) & lowpass (3.8 kHz) speech passband
//   4. Deep music-bed attenuation cuts (275 Hz, 460 Hz, 720 Hz)
//   5. Speech formant & consonant intelligibility boosts (1.5 kHz, 2.85 kHz)
//   6. Fast leveling compressor + soft limiter for crisp, forward dialogue.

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

    // 1. Untouched Bypass Path (instant dry/wet toggle with zero video reload)
    const bypassGain = ctx.createGain();
    source.connect(bypassGain);
    bypassGain.connect(ctx.destination);

    // 2. True Mid / Side Matrix Decomposition
    const splitter = ctx.createChannelSplitter(2);
    source.connect(splitter);

    // Mid = 0.5 * (L + R) — preserves center-panned dialogue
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

    // Speech detector band (isolates human voice fundamentals/formants for mono music ducking)
    const speechDetectFilter = ctx.createBiquadFilter();
    speechDetectFilter.type = "bandpass";
    speechDetectFilter.frequency.value = 1350;
    speechDetectFilter.Q.value = 0.9;
    midSum.connect(speechDetectFilter);

    // Music-only low detector (bass/drums/chords energy)
    const musicLowDetect = ctx.createBiquadFilter();
    musicLowDetect.type = "lowpass";
    musicLowDetect.frequency.value = 240;
    musicLowDetect.Q.value = 0.8;
    midSum.connect(musicLowDetect);

    const speechAnalyser = ctx.createAnalyser();
    speechAnalyser.fftSize = 512;
    const musicLowAnalyser = ctx.createAnalyser();
    musicLowAnalyser.fftSize = 512;
    const sideAnalyser = ctx.createAnalyser();
    sideAnalyser.fftSize = 512;

    speechDetectFilter.connect(speechAnalyser);
    musicLowDetect.connect(musicLowAnalyser);
    sideSum.connect(sideAnalyser);

    // Dynamic anti-music gate driven by speech vs music/side energy
    const dynamicGate = ctx.createGain();
    dynamicGate.gain.value = 1.0;

    // 3. Dual-Stage 24 dB/oct Highpass (strip kick drums, basslines, rumble < 220 Hz)
    const hp1 = ctx.createBiquadFilter();
    hp1.type = "highpass";
    hp1.frequency.value = 220;
    hp1.Q.value = 0.707;
    const hp2 = ctx.createBiquadFilter();
    hp2.type = "highpass";
    hp2.frequency.value = 245;
    hp2.Q.value = 0.707;

    // 4. Deep background instrument attenuation (warm chords, strings, synth pads)
    const bassMudCut = ctx.createBiquadFilter();
    bassMudCut.type = "peaking";
    bassMudCut.frequency.value = 275;
    bassMudCut.Q.value = 1.25;
    bassMudCut.gain.value = -9.5;

    const chordBedCut = ctx.createBiquadFilter();
    chordBedCut.type = "peaking";
    chordBedCut.frequency.value = 460;
    chordBedCut.Q.value = 1.15;
    chordBedCut.gain.value = -8.0;

    const boxCut = ctx.createBiquadFilter();
    boxCut.type = "peaking";
    boxCut.frequency.value = 720;
    boxCut.Q.value = 1.3;
    boxCut.gain.value = -4.0;

    // 5. Speech formant clarity & consonant edge boosts
    const formantBoost = ctx.createBiquadFilter();
    formantBoost.type = "peaking";
    formantBoost.frequency.value = 1520;
    formantBoost.Q.value = 0.9;
    formantBoost.gain.value = 8.5;

    const consonantBoost = ctx.createBiquadFilter();
    consonantBoost.type = "peaking";
    consonantBoost.frequency.value = 2850;
    consonantBoost.Q.value = 1.05;
    consonantBoost.gain.value = 6.5;

    // 6. Dual-Stage 24 dB/oct Lowpass (kill cymbals, shimmer, high synth leads > 3.8 kHz)
    const lp1 = ctx.createBiquadFilter();
    lp1.type = "lowpass";
    lp1.frequency.value = 3950;
    lp1.Q.value = 0.707;
    const lp2 = ctx.createBiquadFilter();
    lp2.type = "lowpass";
    lp2.frequency.value = 3650;
    lp2.Q.value = 0.707;

    // 7. Vocal leveling & soft brickwall limiting
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -28;
    comp.knee.value = 12;
    comp.ratio.value = 5;
    comp.attack.value = 0.003;
    comp.release.value = 0.12;

    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.knee.value = 3;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.05;

    const isolatedGain = ctx.createGain();

    // Wire isolated vocal pipeline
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

    const speechBuf = new Float32Array(speechAnalyser.fftSize);
    const lowBuf = new Float32Array(musicLowAnalyser.fftSize);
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
        speechAnalyser.getFloatTimeDomainData(speechBuf);
        musicLowAnalyser.getFloatTimeDomainData(lowBuf);
        sideAnalyser.getFloatTimeDomainData(sideBuf);

        const speechRms = computeRms(speechBuf);
        const lowRms = computeRms(lowBuf);
        const sideRms = computeRms(sideBuf);

        let targetGate = 1.0;

        // Stereo music suppression: wide stereo instruments strongly ducked
        if (sideRms > 0.01) {
          const stereoRatio = sideRms / (speechRms + 0.012);
          if (stereoRatio > 0.85) {
            targetGate = Math.min(targetGate, Math.max(0.14, 1 - (stereoRatio - 0.85) * 0.78));
          } else if (stereoRatio > 0.5) {
            targetGate = Math.min(targetGate, Math.max(0.52, 1 - (stereoRatio - 0.5) * 0.65));
          }
        }

        // Mono/centered music suppression: heavy bass/chords without active voice band
        if (lowRms > 0.02 && speechRms < lowRms * 0.42) {
          targetGate = Math.min(targetGate, Math.max(0.24, 0.35 + (speechRms / (lowRms + 0.001))));
        } else if (speechRms < 0.009) {
          // Quiet background bed between spoken words
          targetGate = Math.min(targetGate, 0.32);
        }

        dynamicGate.gain.setTargetAtTime(targetGate, ctx.currentTime, targetGate > 0.7 ? 0.018 : 0.055);
      } else {
        dynamicGate.gain.setTargetAtTime(1.0, ctx.currentTime, 0.04);
      }
      rafTimer = window.setTimeout(tickAdaptiveGate, 35);
    };

    const applyGains = () => {
      if (destroyed) return;
      const now = ctx.currentTime;
      const shouldIsolate = desiredEnabled && ctx.state === "running";
      bypassGain.gain.setTargetAtTime(shouldIsolate ? 0 : 1, now, 0.02);
      isolatedGain.gain.setTargetAtTime(shouldIsolate ? 1.85 : 0, now, 0.02);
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

