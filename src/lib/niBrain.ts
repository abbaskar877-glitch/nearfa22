import type { NiMood } from "./niCompanion";

export type NiBrainAction =
  | "WALK"
  | "RUN"
  | "JUMP_TO_NEXT_CARD"
  | "FLIP_JUMP"
  | "JUMP_IN_PLACE"
  | "TRIP_FALL"
  | "TIRED_SIT"
  | "SLEEP"
  | "WAKE_UP"
  | "WAVE"
  | "DANCE"
  | "LOOK_AROUND"
  | "FIX_HAT"
  | "PEEK_FROM_BEHIND_A_CARD"
  | "DRAGGED"
  | "FALL_DROP"
  | "USER_PAUSE"
  | "DUO_SKIT";

export type AutonomousBrainAction =
  | "WALK"
  | "RUN"
  | "JUMP_TO_NEXT_CARD"
  | "FLIP_JUMP"
  | "JUMP_IN_PLACE"
  | "TRIP_FALL"
  | "TIRED_SIT"
  | "SLEEP"
  | "WAVE"
  | "DANCE"
  | "LOOK_AROUND"
  | "FIX_HAT"
  | "PEEK_FROM_BEHIND_A_CARD";

export interface NiPlatform {
  id: string;
  el: HTMLElement | null;
  kind: "home" | "card" | "row" | "bottom";
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
}

export interface NiBrainSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  rotDeg: number;
  scaleX: number;
  scaleY: number;
  energy: number;
  currentAction: NiBrainAction;
  actionQueue: AutonomousBrainAction[];
  mood: NiMood;
  clipBehindSide: "left" | "right" | null;
}

export interface NiBrainBubbleOpts {
  bypassCooldown?: boolean;
  durationMs?: number;
}

export interface NiBrainCallbacks {
  character?: "ni" | "na";
  onMoodChange: (mood: NiMood) => void;
  onDust: (x: number, y: number) => void;
  onBubble?: (text: string, opts?: NiBrainBubbleOpts) => void;
  onDebugUpdate?: (snap: NiBrainSnapshot) => void;
  onUserInterrupt?: () => void;
}

const NI_TAP_LINES = [
  "وجع! شبيك تنكزني؟ روح ادرس كلمة 😂🔥",
  "ها ولك مشتاقلي لو تضوج بيه؟ 😎",
  "تدري إذا كسّلت رح أصيح عليك بصوت عالي! 📢😂",
  "كفو بطل! شكم كلمة حفظت اليوم؟ 💪",
  "اضغطلي وافتح السوالف، عندي تحشيش هواي! ✨",
  "هلو عيني! يلا نكسر الإنجليزي اليوم 🔥",
];

const NA_TAP_LINES = [
  "ها شبيك تدك عليه؟ تريد تحشيش لو درس؟ 🌸😂",
  "ترى إذا تكسل رح نحاسبك أني وNI! 👀✨",
  "هلا بالبطل! طمنّي شخبار الدراسة اليوم؟ 💖",
  "دير بالك تنسى مراجعتك يا وردة! 🌷",
  "إي عيني! سمعني همّتك لو افتح الدردشة نسولف ✨",
  "أويلي! لا تفزّزني هيج يا مشاكس 😂💕",
];

const NI_WAKE_UP_LINES = [
  "ليش تكعدني جنت بحلم حلو! 😴💥",
  "شكو تصيح؟ ها يلا كعدت! ☀️😂",
  "أوووف خليتني أفز من الغفوة! 👀",
];

const NA_WAKE_UP_LINES = [
  "يمه فزّزتني من النوم! 😴✨",
  "صباحو! شكو تنكزني وأني نايمة؟ 🌸😂",
  "ها عيني كعدت، يلا ندرس؟ 💕",
];

const NI_DRAG_LINES = [
  "وين ماخذني ولك؟ نزلنييي! 😵",
  "ها ها! راسي افترّ دير بالك! 🌀",
  "على كيفك شبيك شايلني هيج?! 😂",
];

const NA_DRAG_LINES = [
  "يااا نزلني رح أدوخ! 😵‍💫",
  "ها ولك شنو شايلني لعبة؟! 😂",
  "خف شوي يا عمي انخبطت! 💕",
];

const NI_DROP_LINES = [
  "أخ ظهري انكسر 😂💥",
  "طحت مثل البطيخة! 🍉",
  "حاسبني بعدين عالشمْرة هاي! 😅",
];

const NA_DROP_LINES = [
  "أوووف زين ماتكسّرت! 💥",
  "هيج تشمرني؟ إلك حساب وياي! 😤😂",
  "يا ستار! زين نجوت ✨",
];

function pickRandomLine(lines: string[]): string {
  return lines[Math.floor(Math.random() * lines.length)];
}

const GRAVITY = 1520;
const MAX_ACTION_SEC = 3.8; // Never stuck in any pose longer than 4s

const ACTION_WEIGHTS: Record<AutonomousBrainAction, number> = {
  WALK: 16,
  RUN: 20,
  JUMP_TO_NEXT_CARD: 22,
  FLIP_JUMP: 18,
  JUMP_IN_PLACE: 12,
  TRIP_FALL: 4,
  TIRED_SIT: 2,
  SLEEP: 2,
  WAVE: 14,
  DANCE: 22,
  LOOK_AROUND: 8,
  FIX_HAT: 8,
  PEEK_FROM_BEHIND_A_CARD: 16,
};

const ALL_AUTONOMOUS_ACTIONS: AutonomousBrainAction[] = [
  "WALK",
  "RUN",
  "JUMP_TO_NEXT_CARD",
  "FLIP_JUMP",
  "JUMP_IN_PLACE",
  "TRIP_FALL",
  "TIRED_SIT",
  "SLEEP",
  "WAVE",
  "DANCE",
  "LOOK_AROUND",
  "FIX_HAT",
  "PEEK_FROM_BEHIND_A_CARD",
];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function measureHomePlatforms(): NiPlatform[] {
  if (typeof window === "undefined" || typeof document === "undefined") return [];
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const platforms: NiPlatform[] = [];
  const seen = new Set<HTMLElement>();

  const homeEl = document.querySelector<HTMLElement>("[data-ni-home='true']");
  if (homeEl) {
    const r = homeEl.getBoundingClientRect();
    if (r.width > 10 && r.bottom > 10 && r.top < vh) {
      platforms.push({
        id: "home",
        el: homeEl,
        kind: "home",
        left: r.left,
        right: r.right,
        top: r.bottom,
        bottom: r.bottom,
        width: r.width,
      });
      seen.add(homeEl);
    }
  }

  const naHomeEl = document.querySelector<HTMLElement>("[data-na-home='true']");
  if (naHomeEl) {
    const r = naHomeEl.getBoundingClientRect();
    if (r.width > 10 && r.bottom > 10 && r.top < vh) {
      platforms.push({
        id: "home-na",
        el: naHomeEl,
        kind: "home",
        left: r.left,
        right: r.right,
        top: r.bottom,
        bottom: r.bottom,
        width: r.width,
      });
      seen.add(naHomeEl);
    }
  }

  // Every visible Home card, list row & specialty carousel tile
  const cardNodes = document.querySelectorAll<HTMLElement>(
    "main .hero-card, main .surface, main .surface > a, main a.surface, main button.surface, main section a",
  );

  let idx = 0;
  cardNodes.forEach((el) => {
    if (seen.has(el)) return;
    seen.add(el);
    const r = el.getBoundingClientRect();
    if (r.width < 95 || r.height < 34) return;
    if (r.bottom < 48 || r.top > vh - 36) return;
    // Skip elements scrolled off horizontally inside carousel
    if (r.right < 24 || r.left > vw - 24) return;

    const left = Math.max(22, r.left + 20);
    const right = Math.min(vw - 22, r.right - 20);
    if (right - left < 52) return;

    const isRow = el.tagName === "A" && Boolean(el.parentElement?.classList.contains("divide-y"));
    platforms.push({
      id: `p-${idx++}`,
      el,
      kind: isRow ? "row" : "card",
      left,
      right,
      top: r.top,
      bottom: r.bottom,
      width: right - left,
    });
  });

  // Bottom nav bar as full-width platform
  const nav = document.querySelector<HTMLElement>("nav[aria-label='التنقل الرئيسي']");
  if (nav) {
    const r = nav.getBoundingClientRect();
    if (r.width > 100 && r.top > 120) {
      platforms.push({
        id: "bottom-bar",
        el: nav,
        kind: "bottom",
        left: Math.max(24, r.left + 24),
        right: Math.min(vw - 24, r.right - 24),
        top: r.top + 4,
        bottom: r.bottom,
        width: Math.max(80, r.width - 48),
      });
    }
  } else {
    // Fallback floor if nav isn't rendered
    platforms.push({
      id: "viewport-floor",
      el: null,
      kind: "bottom",
      left: 26,
      right: vw - 26,
      top: vh - 18,
      bottom: vh,
      width: Math.max(80, vw - 52),
    });
  }

  return platforms.sort((a, b) => a.top - b.top);
}

export class NiBrain {
  x = 80;
  y = 92;
  vx = 0;
  vy = 0;
  facing: 1 | -1 = 1;
  rotDeg = 0;
  scaleX = 1;
  scaleY = 1;
  squashTime = 0;
  energy = 100;

  currentAction: NiBrainAction = "LOOK_AROUND";
  lastAutonomousAction: AutonomousBrainAction | null = null;
  actionQueue: AutonomousBrainAction[] = [];
  mood: NiMood = "wave";
  clipBehindSide: "left" | "right" | null = null;

  platforms: NiPlatform[] = [];
  currentPlatform: NiPlatform | null = null;

  private actionElapsed = 0;
  private actionDuration = 0.65; // First movement starts < 1s
  private bootPhase = true;
  private pendingWakeUp = false;

  private targetPlatform: NiPlatform | null = null;
  private targetX = 160;
  private targetY = 140;
  private jumpFlightDuration = 0.55;
  private jumpElapsed = 0;
  private flipSpinDir = 1;
  private inAir = false;
  private bounceCount = 0;
  private inPlaceHopsLeft = 0;
  private fallPhase: "tumble" | "dizzy" | "recover" = "tumble";
  private fallTimer = 0;
  private tiredPhase: "pant" | "sit" = "pant";
  private peekSide: "left" | "right" = "right";
  private peekCard: NiPlatform | null = null;
  private dragVx = 0;
  private resumeTimeout = 0;

  externalControl = false;
  readonly character: "ni" | "na";

  private callbacks: NiBrainCallbacks;
  private debugTimer = 0;

  constructor(callbacks: NiBrainCallbacks) {
    this.callbacks = callbacks;
    this.character = callbacks.character ?? "ni";
    this.refreshPlatforms();
    this.snapToInitialHome();
    this.fillQueue();
  }

  private snapToInitialHome() {
    const targetId = this.character === "na" ? "home-na" : "home";
    const home =
      this.platforms.find((p) => p.id === targetId) ??
      this.platforms.find((p) => p.kind === "home");
    if (home) {
      this.currentPlatform = home;
      this.x =
        this.character === "na" && home.id === "home"
          ? Math.max(28, home.left - 24)
          : home.left + home.width / 2;
      this.y = home.top;
    } else if (typeof window !== "undefined") {
      this.x = this.character === "na" ? 104 : 58;
      this.y = 92;
    }
    this.bootPhase = true;
    this.actionElapsed = 0;
    this.actionDuration = this.character === "na" ? 0.9 : 0.62;
    this.currentAction = "WAVE";
    this.setMood("wave");
  }

  refreshPlatforms() {
    this.platforms = measureHomePlatforms();
    if (this.currentPlatform?.el) {
      const updated = this.platforms.find((p) => p.el === this.currentPlatform?.el);
      if (updated) this.currentPlatform = updated;
    }
    if (this.targetPlatform?.el) {
      const updatedTarget = this.platforms.find((p) => p.el === this.targetPlatform?.el);
      if (updatedTarget) {
        this.targetPlatform = updatedTarget;
        this.targetY = updatedTarget.top;
      }
    }
    if (this.peekCard?.el) {
      const updatedPeek = this.platforms.find((p) => p.el === this.peekCard?.el);
      if (updatedPeek) this.peekCard = updatedPeek;
    }
  }

  setMood(next: NiMood) {
    if (this.mood !== next) {
      this.mood = next;
      this.callbacks.onMoodChange(next);
    }
  }

  emitDust(x = this.x, y = this.y) {
    this.callbacks.onDust(x, y);
  }

  emitBubble(text: string, opts?: NiBrainBubbleOpts) {
    this.callbacks.onBubble?.(text, opts);
  }

  beginExternalControl() {
    this.externalControl = true;
    this.bootPhase = false;
    this.pendingWakeUp = false;
    this.clipBehindSide = null;
    this.inAir = false;
    this.currentAction = "DUO_SKIT";
    this.actionElapsed = 0;
  }

  endExternalControl(landingMood: NiMood = "happy") {
    this.externalControl = false;
    this.clipBehindSide = null;
    this.rotDeg = 0;
    this.vx = 0;
    this.vy = 0;
    this.inAir = false;
    this.currentAction = "WAVE";
    this.actionElapsed = 0;
    this.actionDuration = 0.8 + Math.random() * 0.5;
    this.setMood(landingMood);
  }

  isUserInteracting(): boolean {
    return (
      this.currentAction === "DRAGGED" ||
      this.currentAction === "FALL_DROP" ||
      this.currentAction === "USER_PAUSE"
    );
  }

  private pickWeightedAction(exclude: AutonomousBrainAction | null): AutonomousBrainAction {
    const candidates = ALL_AUTONOMOUS_ACTIONS.filter((a) => a !== exclude);
    const weighted = candidates.map((a) => {
      let w = ACTION_WEIGHTS[a];
      if (this.energy < 16) {
        if (a === "SLEEP") w *= 1.5;
        if (a === "TIRED_SIT") w *= 1.6;
        if (a === "RUN" || a === "FLIP_JUMP" || a === "JUMP_TO_NEXT_CARD") w *= 0.65;
      } else if (this.energy > 62) {
        if (a === "SLEEP") w *= 0.25;
        if (a === "DANCE" || a === "FLIP_JUMP" || a === "JUMP_TO_NEXT_CARD" || a === "RUN") {
          w *= 1.55;
        }
      }
      return { action: a, weight: Math.max(1, w) };
    });

    const total = weighted.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * total;
    for (const item of weighted) {
      r -= item.weight;
      if (r <= 0) return item.action;
    }
    return weighted[0].action;
  }

  private fillQueue() {
    while (this.actionQueue.length < 3) {
      const prev =
        this.actionQueue.length > 0
          ? this.actionQueue[this.actionQueue.length - 1]
          : this.lastAutonomousAction;
      this.actionQueue.push(this.pickWeightedAction(prev));
    }
  }

  private nextPlatformChoice(preferMoveAway = true): NiPlatform | null {
    const usable = this.platforms.filter((p) => p.width >= 42);
    if (usable.length === 0) return null;
    const others = usable.filter((p) => p.el !== this.currentPlatform?.el && p.id !== this.currentPlatform?.id);
    if (preferMoveAway && others.length > 0) {
      return others[Math.floor(Math.random() * others.length)];
    }
    return usable[Math.floor(Math.random() * usable.length)];
  }

  private startWakeUpAction() {
    this.pendingWakeUp = false;
    this.currentAction = "WAKE_UP";
    this.actionElapsed = 0;
    this.actionDuration = 1.45;
    this.inAir = false;
    this.vx = 0;
    this.vy = 0;
    this.rotDeg = 0;
    this.energy = Math.min(100, this.energy + 35);
    this.setMood("stretch");
    if (Math.random() < 0.78) {
      this.callbacks.onBubble?.(
        this.character === "na"
          ? pickRandomLine(["صباح النشاط يا حلوين! ☀️🌸", "كعدت! وين الكهوة والدرس؟ ☕✨"])
          : pickRandomLine(["كعدت! وين الشاي والدراسة؟ ☕😂", "صباح النشاط يا وحش! ☀️🔥"]),
      );
    }
    this.emitDebug();
  }

  private startNextAction() {
    this.bootPhase = false;
    if (this.pendingWakeUp) {
      this.startWakeUpAction();
      return;
    }

    this.fillQueue();
    let next = this.actionQueue.shift()!;
    if (next === this.lastAutonomousAction) {
      next = this.pickWeightedAction(this.lastAutonomousAction);
    }
    this.lastAutonomousAction = next;
    this.fillQueue();

    this.currentAction = next;
    this.actionElapsed = 0;
    this.clipBehindSide = null;
    this.rotDeg = 0;

    if (!this.currentPlatform && !this.inAir && this.platforms.length > 0) {
      const nearest = this.platforms.reduce((best, p) =>
        Math.abs(p.top - this.y) < Math.abs(best.top - this.y) ? p : best,
      );
      this.currentPlatform = nearest;
      this.y = nearest.top;
      this.x = clamp(this.x, nearest.left + 16, nearest.right - 16);
    }

    switch (next) {
      case "WALK": {
        if (!this.currentPlatform || this.currentPlatform.width < 105) {
          this.launchJumpToCard(false);
          break;
        }
        this.actionDuration = 2.0 + Math.random() * 1.4;
        this.inAir = false;
        const speed = 72 + Math.random() * 22;
        const dir =
          this.x <= this.currentPlatform.left + 28
            ? 1
            : this.x >= this.currentPlatform.right - 28
              ? -1
              : Math.random() < 0.5
                ? 1
                : -1;
        this.vx = dir * speed;
        this.vy = 0;
        this.facing = dir;
        this.setMood("walk");
        break;
      }

      case "RUN": {
        if (!this.currentPlatform || this.currentPlatform.width < 105) {
          this.launchJumpToCard(false);
          break;
        }
        this.actionDuration = 1.9 + Math.random() * 1.3;
        this.inAir = false;
        const speed = 158 + Math.random() * 38;
        const dir =
          this.x <= this.currentPlatform.left + 30
            ? 1
            : this.x >= this.currentPlatform.right - 30
              ? -1
              : Math.random() < 0.5
                ? 1
                : -1;
        this.vx = dir * speed;
        this.vy = 0;
        this.facing = dir;
        this.setMood("run");
        if (Math.random() < 0.45) {
          this.callbacks.onBubble?.(
            this.character === "na"
              ? pickRandomLine(["ألحكك ألحكك! 💨✨", "يلا سباق سريع! 🌸🚀"])
              : pickRandomLine(["وخروا وخروا جاي الصاروخ! 🚀😂", "تمرين سريع عالكارتات! ⚡"]),
          );
        }
        break;
      }

      case "JUMP_TO_NEXT_CARD": {
        this.launchJumpToCard(false);
        break;
      }

      case "FLIP_JUMP": {
        this.launchJumpToCard(true);
        break;
      }

      case "JUMP_IN_PLACE": {
        this.actionDuration = 1.5 + Math.random() * 0.9;
        this.inPlaceHopsLeft = 2 + (Math.random() < 0.4 ? 1 : 0);
        this.vx = 0;
        this.vy = -345;
        this.inAir = true;
        this.setMood("jump");
        break;
      }

      case "TRIP_FALL": {
        // Jump slightly outward and trip tumbling onto a lower card or floor!
        const lowerCards = this.platforms.filter((p) => p.top > this.y + 35 && p.width >= 90);
        const dest =
          lowerCards.length > 0
            ? lowerCards[Math.floor(Math.random() * Math.min(3, lowerCards.length))]
            : this.platforms[this.platforms.length - 1] ?? null;

        if (!dest || dest.top <= this.y + 18) {
          // Small comical trip in place -> dizzy!
          this.actionDuration = 2.6;
          this.fallPhase = "dizzy";
          this.fallTimer = 1.35;
          this.inAir = false;
          this.vx = 0;
          this.vy = 0;
          this.setMood("dizzy");
          if (Math.random() < 0.75) {
            this.callbacks.onBubble?.(
              this.character === "na"
                ? "أوووف تعثرت! لا تضحكون عليّ 😵‍💫💕"
                : "أخ رجلي! منو حط هالعتبة هنا؟! 😵‍💫😂",
            );
          }
          break;
        }

        const vw = typeof window !== "undefined" ? window.innerWidth : 400;
        this.targetPlatform = dest;
        this.targetX = clamp(
          dest.left + 26 + Math.random() * Math.max(16, dest.width - 52),
          28,
          vw - 28,
        );
        this.targetY = dest.top;
        this.jumpFlightDuration = 0.54;
        this.jumpElapsed = 0;
        this.fallPhase = "tumble";
        this.fallTimer = 0;
        this.currentPlatform = null;
        this.inAir = true;
        this.vx = (this.targetX - this.x) / this.jumpFlightDuration;
        this.vy = -175;
        this.facing = this.vx >= 0 ? 1 : -1;
        this.actionDuration = 3.1;
        this.setMood("fall");
        break;
      }

      case "TIRED_SIT": {
        if (!this.currentPlatform || this.currentPlatform.kind === "home") {
          // Hop to a spacious card first, or rest right here
          const cards = this.platforms.filter((p) => p.kind !== "home" && p.width >= 100);
          if (cards.length > 0 && !this.currentPlatform) {
            this.currentPlatform = cards[0];
            this.y = cards[0].top;
          }
        }
        this.actionDuration = 2.8 + Math.random() * 0.7;
        this.inAir = false;
        this.vx = 0;
        this.vy = 0;
        this.tiredPhase = "pant";
        this.setMood("tired");
        if (Math.random() < 0.45) {
          this.callbacks.onBubble?.(
            this.character === "na"
              ? "تعبت من الركض، استراحة دقيقة 😮‍💨🌷"
              : "جيبولي مي رح أموت من الركض 😂💧",
          );
        }
        break;
      }

      case "SLEEP": {
        this.actionDuration = 2.8 + Math.random() * 0.8;
        this.inAir = false;
        this.vx = 0;
        this.vy = 0;
        this.pendingWakeUp = true; // Always wakes up with a cute stretch right after!
        this.setMood("sleep");
        if (Math.random() < 0.42) {
          this.callbacks.onBubble?.(
            this.character === "na"
              ? "رح أغفي شوية، لا تسوون هوسة 😴💤"
              : "خلص الشحن... رح أنام دقيقتين 🔋😴",
          );
        }
        break;
      }

      case "WAVE": {
        this.actionDuration = 1.7 + Math.random() * 0.8;
        this.vx = 0;
        this.vy = 0;
        this.inAir = false;
        this.setMood("wave");
        if (Math.random() < 0.45) {
          this.callbacks.onBubble?.(
            this.character === "na"
              ? pickRandomLine(["هلو عيني! دا أشوفك تدرس لو لا 👀💕", "شلونك اليوم يا بطل؟ 🌸"])
              : pickRandomLine(["هلووو! دتدرس لو بس تباوع علينا؟ 👀😂", "شد حيلك إحنا وياك! 👋🔥"]),
          );
        }
        break;
      }

      case "DANCE": {
        this.actionDuration = 2.2 + Math.random() * 1.1;
        this.vx = 0;
        this.vy = 0;
        this.inAir = false;
        this.setMood("dance");
        if (Math.random() < 0.35) {
          this.callbacks.onBubble?.(
            this.character === "na" ? "رقصة الحماس! 💃✨" : "هز يا وز! 🕺🔥",
          );
        }
        break;
      }

      case "LOOK_AROUND": {
        this.actionDuration = 1.7 + Math.random() * 0.8;
        this.vx = 0;
        this.vy = 0;
        this.inAir = false;
        this.setMood("look");
        break;
      }

      case "FIX_HAT": {
        this.actionDuration = 1.7 + Math.random() * 0.7;
        this.vx = 0;
        this.vy = 0;
        this.inAir = false;
        this.setMood("fixhat");
        break;
      }

      case "PEEK_FROM_BEHIND_A_CARD": {
        const cards = this.platforms.filter((p) => p.kind === "card" || p.kind === "row");
        if (cards.length === 0) {
          this.currentAction = "LOOK_AROUND";
          this.actionDuration = 1.8;
          this.setMood("look");
          break;
        }
        const card = cards[Math.floor(Math.random() * Math.min(5, cards.length))];
        this.peekCard = card;
        this.peekSide = Math.random() < 0.5 ? "left" : "right";
        const edgeX = this.peekSide === "left" ? card.left - 22 : card.right + 22;
        const edgeY = Math.min(
          card.bottom - 4,
          card.top + Math.min(52, (card.bottom - card.top) * 0.65),
        );

        this.targetPlatform = card;
        this.targetX = clamp(
          edgeX,
          24,
          (typeof window !== "undefined" ? window.innerWidth : 400) - 24,
        );
        this.targetY = edgeY;
        this.jumpFlightDuration = 0.48;
        this.jumpElapsed = 0;
        this.inAir = true;
        this.currentPlatform = null;
        this.vx = (this.targetX - this.x) / this.jumpFlightDuration;
        this.vy =
          (this.targetY - this.y) / this.jumpFlightDuration -
          0.5 * GRAVITY * this.jumpFlightDuration;
        this.facing = this.peekSide === "left" ? 1 : -1;
        this.actionDuration = 2.5 + Math.random() * 0.8;
        this.setMood("jump");
        break;
      }
    }

    this.emitDebug();
  }

  private launchJumpToCard(withFlip: boolean) {
    this.currentAction = withFlip ? "FLIP_JUMP" : "JUMP_TO_NEXT_CARD";
    this.lastAutonomousAction = this.currentAction;
    const dest = this.nextPlatformChoice(true);
    if (!dest) {
      this.currentAction = "JUMP_IN_PLACE";
      this.actionDuration = 1.4;
      this.inPlaceHopsLeft = 1;
      this.vy = -340;
      this.inAir = true;
      this.setMood("jump");
      return;
    }

    const tx =
      dest.width <= 70
        ? dest.left + dest.width / 2
        : dest.left + 18 + Math.random() * Math.max(14, dest.width - 36);
    const ty = dest.top;
    const dist = Math.hypot(tx - this.x, ty - this.y);
    const dur = clamp(0.42 + dist / 860, 0.42, 0.72);

    this.targetPlatform = dest;
    this.targetX = tx;
    this.targetY = ty;
    this.jumpFlightDuration = dur;
    this.jumpElapsed = 0;
    this.flipSpinDir = tx >= this.x ? 1 : -1;
    this.inAir = true;
    this.currentPlatform = null;

    this.vx = (tx - this.x) / dur;
    this.vy = (ty - this.y) / dur - 0.5 * GRAVITY * dur;
    if (Math.abs(tx - this.x) > 4) {
      this.facing = tx >= this.x ? 1 : -1;
    }
    this.actionDuration = dur + 0.48;
    this.setMood(withFlip ? "happy" : "jump");
  }

  triggerTapReaction() {
    this.externalControl = false;
    this.callbacks.onUserInterrupt?.();
    const wasSleeping = this.currentAction === "SLEEP" || this.mood === "sleep";
    this.pendingWakeUp = false;
    this.clipBehindSide = null;
    this.rotDeg = 0;
    this.currentAction = "USER_PAUSE";
    this.actionElapsed = 0;
    this.actionDuration = 2.2;
    this.resumeTimeout = 2.2;
    this.inAir = true;
    this.vy = -360;
    this.vx = 0;
    this.setMood(wasSleeping ? "stretch" : "happy");
    this.energy = Math.min(100, this.energy + 18);
    const line = wasSleeping
      ? pickRandomLine(this.character === "na" ? NA_WAKE_UP_LINES : NI_WAKE_UP_LINES)
      : pickRandomLine(this.character === "na" ? NA_TAP_LINES : NI_TAP_LINES);
    this.callbacks.onBubble?.(line, { bypassCooldown: true, durationMs: 3200 });
    this.emitDebug();
  }

  triggerCelebration(message?: string) {
    this.externalControl = false;
    this.bootPhase = false;
    this.pendingWakeUp = false;
    this.clipBehindSide = null;
    this.rotDeg = 0;
    this.currentAction = "USER_PAUSE";
    this.actionElapsed = 0;
    this.actionDuration = 2.9;
    this.resumeTimeout = 2.9;
    this.inAir = true;
    this.vy = -420;
    this.vx = 0;
    this.setMood("cheer");
    this.energy = Math.min(100, this.energy + 30);
    this.callbacks.onDust(this.x, this.y);
    if (message) {
      this.callbacks.onBubble?.(message, { bypassCooldown: true, durationMs: 3800 });
    }
    this.emitDebug();
  }

  triggerDramaShout(severity: 1 | 2 | 3 | 4, message?: string) {
    this.externalControl = false;
    this.bootPhase = false;
    this.pendingWakeUp = false;
    this.clipBehindSide = null;
    this.rotDeg = 0;
    this.currentAction = "USER_PAUSE";
    this.actionElapsed = 0;
    this.actionDuration = severity >= 3 ? 3.4 : 2.6;
    this.resumeTimeout = this.actionDuration;
    this.inAir = true;
    this.vy = severity >= 3 ? -390 : -300;
    this.vx = 0;
    const mood: NiMood =
      severity >= 3
        ? this.character === "ni"
          ? "scold"
          : "shout"
        : severity === 2
          ? this.character === "ni"
            ? "shout"
            : "dramatic"
          : this.character === "ni"
            ? "laugh"
            : "dramatic";
    this.setMood(mood);
    this.callbacks.onDust(this.x, this.y);
    if (message) {
      this.callbacks.onBubble?.(message, {
        bypassCooldown: true,
        durationMs: severity >= 3 ? 4200 : 3200,
      });
    }
    this.emitDebug();
  }

  beginDrag() {
    this.externalControl = false;
    this.callbacks.onUserInterrupt?.();
    this.pendingWakeUp = false;
    this.clipBehindSide = null;
    this.currentAction = "DRAGGED";
    this.actionElapsed = 0;
    this.actionDuration = MAX_ACTION_SEC;
    this.inAir = true;
    this.currentPlatform = null;
    this.dragVx = 0;
    this.setMood("dangle");
    this.callbacks.onBubble?.(
      pickRandomLine(this.character === "na" ? NA_DRAG_LINES : NI_DRAG_LINES),
      { bypassCooldown: true, durationMs: 2500 },
    );
    this.emitDebug();
  }

  moveDrag(clientX: number, clientY: number, dx: number) {
    const vw = typeof window !== "undefined" ? window.innerWidth : 400;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;
    this.dragVx = clamp(dx * 24, -190, 190);
    this.x = clamp(clientX, 24, vw - 24);
    this.y = clamp(clientY + 20, 56, vh - 16);
    this.rotDeg = clamp(-dx * 0.85, -24, 24);
    this.scaleX = 1;
    this.scaleY = 1.05;
    if (Math.abs(dx) > 1.5) this.facing = dx >= 0 ? 1 : -1;
  }

  endDrag() {
    this.currentAction = "FALL_DROP";
    this.actionElapsed = 0;
    this.actionDuration = 2.0;
    this.resumeTimeout = 2.0;
    this.bounceCount = 0;
    this.inAir = true;
    this.vx = this.dragVx;
    this.vy = 45;
    this.setMood("fall");
    this.callbacks.onBubble?.(
      pickRandomLine(this.character === "na" ? NA_DROP_LINES : NI_DROP_LINES),
      { bypassCooldown: true, durationMs: 2400 },
    );
    this.emitDebug();
  }

  step(dtRaw: number) {
    const dt = clamp(dtRaw, 0.001, 0.05);
    this.actionElapsed += dt;

    // Elastic squash & stretch recovery
    if (this.squashTime > 0) {
      this.squashTime = Math.max(0, this.squashTime - dt);
      const p = this.squashTime / 0.18;
      this.scaleX = 1 + 0.24 * p;
      this.scaleY = 1 - 0.20 * p;
    } else if (this.currentAction !== "DRAGGED") {
      this.scaleX += (1 - this.scaleX) * 0.24;
      this.scaleY += (1 - this.scaleY) * 0.24;
    }

    if (this.externalControl) {
      this.debugTick(dt);
      return;
    }

    // Energy curve
    if (this.currentAction === "RUN" || this.currentAction === "FLIP_JUMP") {
      this.energy = Math.max(0, this.energy - 11 * dt);
    } else if (
      this.currentAction === "WALK" ||
      this.currentAction === "JUMP_TO_NEXT_CARD" ||
      this.currentAction === "JUMP_IN_PLACE"
    ) {
      this.energy = Math.max(0, this.energy - 5.5 * dt);
    } else if (this.currentAction === "SLEEP") {
      this.energy = Math.min(100, this.energy + 24 * dt);
    } else if (this.currentAction === "TIRED_SIT") {
      this.energy = Math.min(100, this.energy + 14 * dt);
    } else if (this.currentAction !== "DRAGGED") {
      this.energy = Math.min(100, this.energy + 5 * dt);
    }

    if (this.currentAction === "DRAGGED") {
      this.rotDeg *= 0.88;
      this.debugTick(dt);
      return;
    }

    if (this.currentAction === "FALL_DROP") {
      if (this.inAir) {
        const prevY = this.y;
        const vw = window.innerWidth;
        this.x = clamp(this.x + this.vx * dt, 24, vw - 24);
        this.y += this.vy * dt;
        this.vy += GRAVITY * dt;
        this.rotDeg += (this.vx >= 0 ? 1 : -1) * 440 * dt;

        let landed: NiPlatform | null = null;
        if (this.vy > 0) {
          for (const p of this.platforms) {
            if (prevY <= p.top + 12 && this.y >= p.top && this.x >= p.left - 12 && this.x <= p.right + 12) {
              landed = p;
              break;
            }
          }
        }
        const fallbackFloor = window.innerHeight - 16;
        if (landed || this.y >= fallbackFloor) {
          const hitY = landed ? landed.top : fallbackFloor;
          this.y = hitY;
          if (this.bounceCount === 0 && this.vy > 210) {
            this.bounceCount = 1;
            this.vy = -Math.min(340, this.vy * 0.42);
            this.vx *= 0.45;
            this.squashTime = 0.16;
            this.callbacks.onDust(this.x, hitY);
          } else {
            this.inAir = false;
            this.vx = 0;
            this.vy = 0;
            this.rotDeg = 0;
            this.squashTime = 0.2;
            this.currentPlatform = landed;
            this.callbacks.onDust(this.x, hitY);
            this.setMood("happy");
          }
        }
      } else {
        if (this.currentPlatform) this.y = this.currentPlatform.top;
        this.resumeTimeout -= dt;
        if (this.resumeTimeout <= 0 || this.actionElapsed >= MAX_ACTION_SEC) {
          this.startNextAction();
        }
      }
      this.debugTick(dt);
      return;
    }

    if (this.currentAction === "USER_PAUSE") {
      if (this.inAir) {
        this.y += this.vy * dt;
        this.vy += GRAVITY * dt;
        const groundY = this.currentPlatform ? this.currentPlatform.top : this.y;
        if (this.vy > 0 && this.y >= groundY) {
          this.y = groundY;
          this.vy = 0;
          this.inAir = false;
          this.squashTime = 0.18;
          this.callbacks.onDust(this.x, groundY);
        }
      } else if (this.currentPlatform) {
        this.y = this.currentPlatform.top;
      }
      this.resumeTimeout -= dt;
      if (this.resumeTimeout <= 0 || this.actionElapsed >= MAX_ACTION_SEC) {
        this.startNextAction();
      }
      this.debugTick(dt);
      return;
    }

    if (this.bootPhase) {
      if (this.currentPlatform) {
        this.x = this.currentPlatform.left + this.currentPlatform.width / 2;
        this.y = this.currentPlatform.top;
      }
      if (this.actionElapsed >= this.actionDuration) {
        this.startNextAction();
      }
      this.debugTick(dt);
      return;
    }

    switch (this.currentAction) {
      case "WALK":
      case "RUN": {
        const plat = this.currentPlatform;
        if (!plat) {
          this.startNextAction();
          break;
        }
        this.y = plat.top;
        this.x += this.vx * dt;
        if (this.x <= plat.left + 10) {
          this.x = plat.left + 10;
          // At card left edge, sometimes leap down or flip across!
          if (this.currentAction === "RUN" && Math.random() < 0.35) {
            this.launchJumpToCard(Math.random() < 0.45);
            break;
          }
          this.vx = Math.abs(this.vx);
          this.facing = 1;
        } else if (this.x >= plat.right - 10) {
          this.x = plat.right - 10;
          if (this.currentAction === "RUN" && Math.random() < 0.3) {
            this.launchJumpToCard(Math.random() < 0.4);
            break;
          }
          this.vx = -Math.abs(this.vx);
          this.facing = -1;
        }
        break;
      }

      case "JUMP_TO_NEXT_CARD":
      case "FLIP_JUMP": {
        if (this.inAir) {
          this.jumpElapsed += dt;
          const remaining = Math.max(0.05, this.jumpFlightDuration - this.jumpElapsed);
          if (this.targetPlatform) {
            this.targetY = this.targetPlatform.top;
            this.vx = (this.targetX - this.x) / remaining;
          }
          this.x += this.vx * dt;
          this.y += this.vy * dt;
          this.vy += GRAVITY * dt;

          if (this.currentAction === "FLIP_JUMP") {
            const prog = clamp(this.jumpElapsed / this.jumpFlightDuration, 0, 1);
            this.rotDeg = this.flipSpinDir * 360 * prog;
          }

          if ((this.vy > 0 && this.y >= this.targetY) || this.jumpElapsed >= this.jumpFlightDuration + 0.16) {
            this.y = this.targetY;
            this.x = this.targetX;
            this.vx = 0;
            this.vy = 0;
            this.rotDeg = 0;
            this.inAir = false;
            this.currentPlatform = this.targetPlatform;
            this.squashTime = 0.2;
            this.callbacks.onDust(this.x, this.y);
            this.setMood(this.currentAction === "FLIP_JUMP" ? "celebrate" : "happy");
          }
        } else if (this.currentPlatform) {
          this.y = this.currentPlatform.top;
        }
        break;
      }

      case "TRIP_FALL": {
        if (this.fallPhase === "tumble") {
          this.jumpElapsed += dt;
          this.x += this.vx * dt;
          this.y += this.vy * dt;
          this.vy += GRAVITY * dt;
          this.rotDeg += this.facing * 520 * dt;

          if ((this.vy > 0 && this.y >= this.targetY) || this.jumpElapsed >= this.jumpFlightDuration + 0.25) {
            this.y = this.targetY;
            this.x = this.targetX;
            this.vx = 0;
            this.vy = 0;
            this.rotDeg = 0;
            this.inAir = false;
            this.currentPlatform = this.targetPlatform;
            this.squashTime = 0.22;
            this.callbacks.onDust(this.x, this.y);
            this.fallPhase = "dizzy";
            this.fallTimer = 1.25;
            this.setMood("dizzy");
          }
        } else if (this.fallPhase === "dizzy") {
          if (this.currentPlatform) this.y = this.currentPlatform.top;
          this.fallTimer -= dt;
          if (this.fallTimer <= 0) {
            this.fallPhase = "recover";
            this.fallTimer = 0.55;
            this.setMood("happy");
          }
        } else {
          if (this.currentPlatform) this.y = this.currentPlatform.top;
          this.fallTimer -= dt;
          if (this.fallTimer <= 0) {
            this.startNextAction();
            return;
          }
        }
        break;
      }

      case "TIRED_SIT": {
        if (this.currentPlatform) this.y = this.currentPlatform.top;
        if (this.tiredPhase === "pant" && this.actionElapsed >= 1.15) {
          this.tiredPhase = "sit";
          this.setMood("sit");
        }
        break;
      }

      case "JUMP_IN_PLACE": {
        const groundY = this.currentPlatform ? this.currentPlatform.top : this.y;
        if (this.inAir) {
          this.y += this.vy * dt;
          this.vy += GRAVITY * dt;
          if (this.vy > 0 && this.y >= groundY) {
            this.y = groundY;
            this.squashTime = 0.16;
            this.callbacks.onDust(this.x, groundY);
            if (this.inPlaceHopsLeft > 1) {
              this.inPlaceHopsLeft -= 1;
              this.vy = -315;
            } else {
              this.vy = 0;
              this.inAir = false;
              this.setMood("happy");
            }
          }
        } else {
          this.y = groundY;
        }
        break;
      }

      case "PEEK_FROM_BEHIND_A_CARD": {
        if (this.inAir) {
          this.jumpElapsed += dt;
          const remaining = Math.max(0.05, this.jumpFlightDuration - this.jumpElapsed);
          if (this.peekCard) {
            this.targetY = Math.min(
              this.peekCard.bottom - 4,
              this.peekCard.top + Math.min(50, (this.peekCard.bottom - this.peekCard.top) * 0.65),
            );
            this.vx = (this.targetX - this.x) / remaining;
          }
          this.x += this.vx * dt;
          this.y += this.vy * dt;
          this.vy += GRAVITY * dt;

          if ((this.vy > 0 && this.y >= this.targetY) || this.jumpElapsed >= this.jumpFlightDuration + 0.14) {
            this.inAir = false;
            this.vx = 0;
            this.vy = 0;
            this.x = this.targetX;
            this.y = this.targetY;
            this.rotDeg = this.peekSide === "left" ? -24 : 24;
            this.clipBehindSide = this.peekSide;
            this.setMood("peek");
            if (Math.random() < 0.72) {
              this.callbacks.onBubble?.(
                this.character === "na"
                  ? pickRandomLine(["دا أراقبك من ورا الكارت 👀😂", "بووو! شفتك! 👻"])
                  : pickRandomLine(["أباوعلك دا تدرس لو تتهرب؟ 👀😂", "صادووه! شفتك شفتك 👻"]),
              );
            }
          }
        } else if (this.peekCard) {
          this.y = Math.min(
            this.peekCard.bottom - 4,
            this.peekCard.top + Math.min(50, (this.peekCard.bottom - this.peekCard.top) * 0.65),
          );
          if (this.actionElapsed > this.actionDuration - 0.35) {
            this.rotDeg *= 0.85;
          }
        }
        break;
      }

      case "SLEEP":
      case "WAKE_UP":
      case "WAVE":
      case "DANCE":
      case "LOOK_AROUND":
      case "FIX_HAT": {
        if (this.currentPlatform) this.y = this.currentPlatform.top;
        break;
      }
    }

    if (this.actionElapsed >= this.actionDuration || this.actionElapsed >= MAX_ACTION_SEC) {
      this.startNextAction();
    }

    this.debugTick(dt);
  }

  private debugTick(dt: number) {
    this.debugTimer += dt;
    if (this.debugTimer >= 0.12) {
      this.debugTimer = 0;
      this.emitDebug();
    }
  }

  emitDebug() {
    this.callbacks.onDebugUpdate?.({
      x: this.x,
      y: this.y,
      vx: this.vx,
      vy: this.vy,
      facing: this.facing,
      rotDeg: this.rotDeg,
      scaleX: this.scaleX,
      scaleY: this.scaleY,
      energy: this.energy,
      currentAction: this.currentAction,
      actionQueue: [...this.actionQueue],
      mood: this.mood,
      clipBehindSide: this.clipBehindSide,
    });
  }
}
