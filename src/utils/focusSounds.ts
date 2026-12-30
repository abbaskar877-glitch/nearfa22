/**
 * 20 real, lush, continuous Web Audio ambient focus soundscapes.
 * Synthesized live in-browser so they play seamlessly for 1 hour (60 min) or endlessly
 * with zero broken external URLs, zero CORS issues, zero audible loop seams, and instant start.
 */

export interface FocusSoundDef {
  id: string;
  nameAr: string;
  nameEn: string;
  category: "nature" | "cozy" | "noise" | "calm";
  emoji: string;
  descriptionAr: string;
}

export const FOCUS_SOUNDS: readonly FocusSoundDef[] = [
  // Nature (8)
  { id: "soft-rain", nameAr: "مطر هادئ", nameEn: "Soft Rain", category: "nature", emoji: "🌧️", descriptionAr: "زخات مطر لطيفة على النافذة" },
  { id: "heavy-rain", nameAr: "مطر غزير", nameEn: "Heavy Rain", category: "nature", emoji: "⛈️", descriptionAr: "مطر كثيف يغمر السكون" },
  { id: "distant-thunder", nameAr: "رعد بعيد ومطر", nameEn: "Rain & Thunder", category: "nature", emoji: "🌩️", descriptionAr: "مطر ناعم مع هدير رعد خافت" },
  { id: "ocean-waves", nameAr: "أمواج البحر", nameEn: "Ocean Waves", category: "nature", emoji: "🌊", descriptionAr: "مدّ وجزر متدرّج يبعث الهدوء" },
  { id: "mountain-wind", nameAr: "رياح الجبال", nameEn: "Mountain Wind", category: "nature", emoji: "🌬️", descriptionAr: "نسيم بارد يعبر القمم" },
  { id: "forest-breeze", nameAr: "نسيم الغابة", nameEn: "Forest Breeze", category: "nature", emoji: "🌲", descriptionAr: "حفيف أوراق الشجر المتناغم" },
  { id: "river-stream", nameAr: "جدول ماء", nameEn: "Flowing Stream", category: "nature", emoji: "💧", descriptionAr: "خرير مياه عذبة مستمر" },
  { id: "waterfall", nameAr: "شلال بعيد", nameEn: "Soft Waterfall", category: "nature", emoji: "🏞️", descriptionAr: "هدير مياه متواصل للتركيز العميق" },

  // Cozy / Places (6)
  { id: "campfire", nameAr: "نار الموقد", nameEn: "Warm Campfire", category: "cozy", emoji: "🔥", descriptionAr: "دفء الحطب وفرقعة هادئة" },
  { id: "night-crickets", nameAr: "ليل هادئ", nameEn: "Quiet Night", category: "cozy", emoji: "🌙", descriptionAr: "صراصير الليل في حديقة ساكنة" },
  { id: "coffee-shop", nameAr: "مقهى دافئ", nameEn: "Cafe Murmur", category: "cozy", emoji: "☕", descriptionAr: "أجواء مقهى خافتة ومريحة" },
  { id: "library-hush", nameAr: "سكون المكتبة", nameEn: "Quiet Library", category: "cozy", emoji: "📚", descriptionAr: "هواء مكتبة هادئة للقراءة" },
  { id: "night-train", nameAr: "قطار المساء", nameEn: "Night Train", category: "cozy", emoji: "🚆", descriptionAr: "إيقاع هادئ لعربات القطار" },
  { id: "airplane-cabin", nameAr: "رحلة جوية", nameEn: "Cabin Hum", category: "cozy", emoji: "✈️", descriptionAr: "طنين متوازن داخل الطائرة" },

  // Pure Focus Noise (3)
  { id: "brown-noise", nameAr: "ضجيج بني عميق", nameEn: "Brown Noise", category: "noise", emoji: "🟤", descriptionAr: "الأقوى لعزل الضوضاء والتركيز" },
  { id: "pink-noise", nameAr: "ضجيج وردي ناعم", nameEn: "Pink Noise", category: "noise", emoji: "🌸", descriptionAr: "متوازن ومريح للأذن لساعات" },
  { id: "white-noise", nameAr: "ضجيج أبيض صافي", nameEn: "White Noise", category: "noise", emoji: "⚪", descriptionAr: "تغطية صوتية ثابتة وموحدة" },

  // Deep Calm / Ambient (3)
  { id: "desert-wind", nameAr: "رياح الصحراء", nameEn: "Desert Dusk", category: "calm", emoji: "🏜️", descriptionAr: "هواء مسائي دافئ وممتد" },
  { id: "vinyl-crackle", nameAr: "دفء الفينيل", nameEn: "Vinyl Warmth", category: "calm", emoji: "💿", descriptionAr: "طنين أسطوانة قديمة هادئ" },
  { id: "zen-drone", nameAr: "رنّة التأمل", nameEn: "Calm Drone", category: "calm", emoji: "🪷", descriptionAr: "طبقة موسيقية دافئة تصفّي الذهن" },
];

export type FocusTimerMinutes = 15 | 30 | 60 | 0; // 0 = endless

function createNoiseBuffer(
  ctx: AudioContext,
  type: "white" | "pink" | "brown",
  seconds = 4
): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const out = buffer.getChannelData(ch);
    if (type === "white") {
      for (let i = 0; i < length; i++) {
        out[i] = Math.random() * 2 - 1;
      }
    } else if (type === "pink") {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.09;
        b6 = w * 0.115926;
      }
    } else {
      let lastOut = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        out[i] = (lastOut + 0.02 * w) / 1.02;
        lastOut = out[i];
        out[i] *= 2.8;
      }
    }
  }
  return buffer;
}

class FocusSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private activeIntervals: number[] = [];
  private currentId: string | null = null;
  private volume = 0.45;
  private timerHandle: number | null = null;
  private endAt: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx || this.ctx.state === "closed") {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0001;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private clearActiveNodes() {
    for (const id of this.activeIntervals) window.clearInterval(id);
    this.activeIntervals = [];
    for (const node of this.activeNodes) {
      try {
        if ("stop" in node && typeof (node as AudioScheduledSourceNode).stop === "function") {
          (node as AudioScheduledSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore
      }
    }
    this.activeNodes = [];
  }

  private makeLoopingNoise(
    ctx: AudioContext,
    type: "white" | "pink" | "brown",
    seconds = 4
  ): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = createNoiseBuffer(ctx, type, seconds);
    src.loop = true;
    src.start();
    this.activeNodes.push(src);
    return src;
  }

  private makeLfo(
    ctx: AudioContext,
    freq: number,
    amount: number,
    param: AudioParam
  ) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    g.gain.value = amount;
    osc.connect(g);
    g.connect(param);
    osc.start();
    this.activeNodes.push(osc, g);
  }

  private makeFilter(
    ctx: AudioContext,
    type: BiquadFilterType,
    freq: number,
    q = 0.7
  ): BiquadFilterNode {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    this.activeNodes.push(f);
    return f;
  }

  private makeGain(ctx: AudioContext, value: number): GainNode {
    const g = ctx.createGain();
    g.gain.value = value;
    this.activeNodes.push(g);
    return g;
  }

  private addCrackleLayer(
    ctx: AudioContext,
    dest: AudioNode,
    density: number,
    minFreq: number,
    maxFreq: number,
    vol: number
  ) {
    const iv = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running") return;
      if (Math.random() > density) return;
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.025), ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.22));
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = minFreq + Math.random() * (maxFreq - minFreq);
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.value = vol * (0.35 + Math.random() * 0.65);
      src.connect(bp);
      bp.connect(g);
      g.connect(dest);
      src.start();
    }, 110);
    this.activeIntervals.push(iv);
  }

  play(soundId: string, timerMinutes: FocusTimerMinutes = 60, volume?: number) {
    if (typeof volume === "number") this.volume = Math.max(0.02, Math.min(1, volume));
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    this.clearActiveNodes();
    this.currentId = soundId;

    const out = this.makeGain(ctx, 1);
    out.connect(this.masterGain);

    switch (soundId) {
      case "soft-rain": {
        const n = this.makeLoopingNoise(ctx, "pink");
        const lp = this.makeFilter(ctx, "lowpass", 1900, 0.5);
        const hp = this.makeFilter(ctx, "highpass", 280, 0.4);
        const g = this.makeGain(ctx, 0.85);
        n.connect(lp); lp.connect(hp); hp.connect(g); g.connect(out);
        this.addCrackleLayer(ctx, out, 0.35, 1800, 4200, 0.08);
        break;
      }
      case "heavy-rain": {
        const n1 = this.makeLoopingNoise(ctx, "pink");
        const lp = this.makeFilter(ctx, "lowpass", 2800, 0.6);
        const g1 = this.makeGain(ctx, 1.0);
        n1.connect(lp); lp.connect(g1); g1.connect(out);
        const n2 = this.makeLoopingNoise(ctx, "brown");
        const lp2 = this.makeFilter(ctx, "lowpass", 420, 0.6);
        const g2 = this.makeGain(ctx, 0.48);
        n2.connect(lp2); lp2.connect(g2); g2.connect(out);
        this.addCrackleLayer(ctx, out, 0.55, 1400, 3800, 0.11);
        break;
      }
      case "distant-thunder": {
        const rain = this.makeLoopingNoise(ctx, "pink");
        const lp = this.makeFilter(ctx, "lowpass", 1600, 0.5);
        const g = this.makeGain(ctx, 0.72);
        rain.connect(lp); lp.connect(g); g.connect(out);
        const iv = window.setInterval(() => {
          if (!this.ctx || Math.random() > 0.22) return;
          const now = ctx.currentTime;
          const src = ctx.createBufferSource();
          src.buffer = createNoiseBuffer(ctx, "brown", 3.5);
          const f = ctx.createBiquadFilter();
          f.type = "lowpass";
          f.frequency.setValueAtTime(140, now);
          f.frequency.exponentialRampToValueAtTime(55, now + 3.2);
          const tg = ctx.createGain();
          tg.gain.setValueAtTime(0.0001, now);
          tg.gain.linearRampToValueAtTime(0.65, now + 0.45);
          tg.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
          src.connect(f); f.connect(tg); tg.connect(out);
          src.start(now); src.stop(now + 3.5);
        }, 4500);
        this.activeIntervals.push(iv);
        break;
      }
      case "ocean-waves": {
        const n = this.makeLoopingNoise(ctx, "brown", 6);
        const lp = this.makeFilter(ctx, "lowpass", 520, 0.9);
        const g = this.makeGain(ctx, 0.58);
        n.connect(lp); lp.connect(g); g.connect(out);
        this.makeLfo(ctx, 0.11, 340, lp.frequency);
        this.makeLfo(ctx, 0.11, 0.32, g.gain);
        const foam = this.makeLoopingNoise(ctx, "pink", 5);
        const hp = this.makeFilter(ctx, "bandpass", 1200, 0.5);
        const fg = this.makeGain(ctx, 0.16);
        foam.connect(hp); hp.connect(fg); fg.connect(out);
        this.makeLfo(ctx, 0.11, 0.12, fg.gain);
        break;
      }
      case "mountain-wind": {
        const n = this.makeLoopingNoise(ctx, "pink", 5);
        const bp = this.makeFilter(ctx, "bandpass", 420, 2.8);
        const g = this.makeGain(ctx, 0.62);
        n.connect(bp); bp.connect(g); g.connect(out);
        this.makeLfo(ctx, 0.08, 220, bp.frequency);
        this.makeLfo(ctx, 0.06, 0.25, g.gain);
        break;
      }
      case "forest-breeze": {
        const n = this.makeLoopingNoise(ctx, "pink", 5);
        const bp = this.makeFilter(ctx, "bandpass", 920, 1.1);
        const g = this.makeGain(ctx, 0.52);
        n.connect(bp); bp.connect(g); g.connect(out);
        this.makeLfo(ctx, 0.14, 320, bp.frequency);
        this.makeLfo(ctx, 0.09, 0.18, g.gain);
        break;
      }
      case "river-stream": {
        const n = this.makeLoopingNoise(ctx, "white", 4);
        const bp = this.makeFilter(ctx, "bandpass", 1150, 0.9);
        const lp = this.makeFilter(ctx, "lowpass", 2400, 0.6);
        const g = this.makeGain(ctx, 0.34);
        n.connect(bp); bp.connect(lp); lp.connect(g); g.connect(out);
        this.makeLfo(ctx, 0.35, 190, bp.frequency);
        const b = this.makeLoopingNoise(ctx, "brown", 4);
        const blp = this.makeFilter(ctx, "lowpass", 350, 0.7);
        const bg = this.makeGain(ctx, 0.35);
        b.connect(blp); blp.connect(bg); bg.connect(out);
        break;
      }
      case "waterfall": {
        const n = this.makeLoopingNoise(ctx, "pink", 4);
        const lp = this.makeFilter(ctx, "lowpass", 1450, 0.5);
        const g = this.makeGain(ctx, 0.85);
        n.connect(lp); lp.connect(g); g.connect(out);
        const b = this.makeLoopingNoise(ctx, "brown", 4);
        const blp = this.makeFilter(ctx, "lowpass", 280, 0.6);
        const bg = this.makeGain(ctx, 0.65);
        b.connect(blp); blp.connect(bg); bg.connect(out);
        break;
      }
      case "campfire": {
        const b = this.makeLoopingNoise(ctx, "brown", 4);
        const lp = this.makeFilter(ctx, "lowpass", 260, 0.6);
        const g = this.makeGain(ctx, 0.52);
        b.connect(lp); lp.connect(g); g.connect(out);
        this.makeLfo(ctx, 0.25, 0.14, g.gain);
        this.addCrackleLayer(ctx, out, 0.42, 900, 3200, 0.28);
        break;
      }
      case "night-crickets": {
        const base = this.makeLoopingNoise(ctx, "brown", 4);
        const lp = this.makeFilter(ctx, "lowpass", 220, 0.6);
        const bg = this.makeGain(ctx, 0.25);
        base.connect(lp); lp.connect(bg); bg.connect(out);
        const iv = window.setInterval(() => {
          if (!this.ctx || Math.random() > 0.68) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          osc.type = "sine";
          osc.frequency.value = 3950 + Math.random() * 480;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, now);
          for (let k = 0; k < 3; k++) {
            const t = now + k * 0.085;
            g.gain.linearRampToValueAtTime(0.022, t + 0.018);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 0.068);
          }
          osc.connect(g); g.connect(out);
          osc.start(now); osc.stop(now + 0.32);
        }, 560);
        this.activeIntervals.push(iv);
        break;
      }
      case "coffee-shop": {
        const n = this.makeLoopingNoise(ctx, "pink", 6);
        const bp = this.makeFilter(ctx, "bandpass", 520, 0.8);
        const g = this.makeGain(ctx, 0.55);
        n.connect(bp); bp.connect(g); g.connect(out);
        this.makeLfo(ctx, 0.18, 120, bp.frequency);
        this.addCrackleLayer(ctx, out, 0.14, 2400, 5200, 0.09);
        break;
      }
      case "library-hush": {
        const n = this.makeLoopingNoise(ctx, "brown", 5);
        const lp = this.makeFilter(ctx, "lowpass", 310, 0.5);
        const g = this.makeGain(ctx, 0.42);
        n.connect(lp); lp.connect(g); g.connect(out);
        const p = this.makeLoopingNoise(ctx, "pink", 5);
        const plp = this.makeFilter(ctx, "lowpass", 900, 0.5);
        const pg = this.makeGain(ctx, 0.16);
        p.connect(plp); plp.connect(pg); pg.connect(out);
        break;
      }
      case "night-train": {
        const n = this.makeLoopingNoise(ctx, "brown", 4);
        const lp = this.makeFilter(ctx, "lowpass", 240, 0.8);
        const g = this.makeGain(ctx, 0.72);
        n.connect(lp); lp.connect(g); g.connect(out);
        const iv = window.setInterval(() => {
          if (!this.ctx) return;
          const now = ctx.currentTime;
          [0, 0.16, 0.48, 0.64].forEach((off) => {
            const osc = ctx.createOscillator();
            osc.type = "triangle";
            osc.frequency.setValueAtTime(92, now + off);
            osc.frequency.exponentialRampToValueAtTime(42, now + off + 0.09);
            const tg = ctx.createGain();
            tg.gain.setValueAtTime(0.0001, now + off);
            tg.gain.linearRampToValueAtTime(0.08, now + off + 0.01);
            tg.gain.exponentialRampToValueAtTime(0.0001, now + off + 0.11);
            osc.connect(tg); tg.connect(out);
            osc.start(now + off); osc.stop(now + off + 0.12);
          });
        }, 1250);
        this.activeIntervals.push(iv);
        break;
      }
      case "airplane-cabin": {
        const n = this.makeLoopingNoise(ctx, "brown", 5);
        const lp = this.makeFilter(ctx, "lowpass", 360, 0.7);
        const g = this.makeGain(ctx, 0.78);
        n.connect(lp); lp.connect(g); g.connect(out);
        const hum = ctx.createOscillator();
        hum.type = "sine";
        hum.frequency.value = 108;
        const hg = this.makeGain(ctx, 0.032);
        hum.connect(hg); hg.connect(out);
        hum.start();
        this.activeNodes.push(hum);
        break;
      }
      case "brown-noise": {
        const n = this.makeLoopingNoise(ctx, "brown", 5);
        const lp = this.makeFilter(ctx, "lowpass", 480, 0.5);
        const g = this.makeGain(ctx, 0.9);
        n.connect(lp); lp.connect(g); g.connect(out);
        break;
      }
      case "pink-noise": {
        const n = this.makeLoopingNoise(ctx, "pink", 5);
        const lp = this.makeFilter(ctx, "lowpass", 3200, 0.5);
        const g = this.makeGain(ctx, 0.72);
        n.connect(lp); lp.connect(g); g.connect(out);
        break;
      }
      case "white-noise": {
        const n = this.makeLoopingNoise(ctx, "white", 5);
        const lp = this.makeFilter(ctx, "lowpass", 4500, 0.5);
        const g = this.makeGain(ctx, 0.28);
        n.connect(lp); lp.connect(g); g.connect(out);
        break;
      }
      case "desert-wind": {
        const n = this.makeLoopingNoise(ctx, "brown", 6);
        const bp = this.makeFilter(ctx, "bandpass", 280, 1.9);
        const g = this.makeGain(ctx, 0.75);
        n.connect(bp); bp.connect(g); g.connect(out);
        this.makeLfo(ctx, 0.055, 110, bp.frequency);
        this.makeLfo(ctx, 0.045, 0.22, g.gain);
        break;
      }
      case "vinyl-crackle": {
        const b = this.makeLoopingNoise(ctx, "brown", 5);
        const lp = this.makeFilter(ctx, "lowpass", 190, 0.5);
        const g = this.makeGain(ctx, 0.28);
        b.connect(lp); lp.connect(g); g.connect(out);
        this.addCrackleLayer(ctx, out, 0.62, 1600, 6200, 0.14);
        break;
      }
      case "zen-drone": {
        const freqs = [110, 164.81, 220, 329.63];
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          osc.type = idx % 2 === 0 ? "sine" : "triangle";
          osc.frequency.value = f;
          const lp = this.makeFilter(ctx, "lowpass", 620, 0.7);
          const g = this.makeGain(ctx, idx === 0 ? 0.08 : 0.045 / idx);
          osc.connect(lp); lp.connect(g); g.connect(out);
          osc.start();
          this.activeNodes.push(osc);
          this.makeLfo(ctx, 0.07 + idx * 0.02, g.gain.value * 0.35, g.gain);
        });
        break;
      }
      default:
        break;
    }

    // Smooth fade-in
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.65);

    this.setTimer(timerMinutes);
  }

  setVolume(vol: number) {
    this.volume = Math.max(0.02, Math.min(1, vol));
    if (this.ctx && this.masterGain && this.currentId) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.12);
    }
  }

  setTimer(minutes: FocusTimerMinutes) {
    if (this.timerHandle) {
      window.clearTimeout(this.timerHandle);
      this.timerHandle = null;
    }
    if (minutes > 0) {
      this.endAt = Date.now() + minutes * 60 * 1000;
      this.timerHandle = window.setTimeout(() => {
        this.stop();
      }, minutes * 60 * 1000);
    } else {
      this.endAt = null;
    }
  }

  getRemainingSeconds(): number | null {
    if (!this.endAt || !this.currentId) return null;
    return Math.max(0, Math.round((this.endAt - Date.now()) / 1000));
  }

  stop() {
    if (this.timerHandle) {
      window.clearTimeout(this.timerHandle);
      this.timerHandle = null;
    }
    this.endAt = null;
    this.currentId = null;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
      window.setTimeout(() => {
        if (!this.currentId) this.clearActiveNodes();
      }, 420);
    } else {
      this.clearActiveNodes();
    }
  }

  getCurrentId(): string | null {
    return this.currentId;
  }
}

export const focusSoundEngine = new FocusSoundEngine();
