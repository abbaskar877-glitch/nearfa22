import type { NiBrain, NiPlatform } from "./niBrain";

export type DuoSkitKind =
  | "OPENING_WELCOME"
  | "BONK_AND_FIGHT"
  | "SLIP_RESCUE_HUG"
  | "TAG_TICKLE_LAUGH"
  | "EXHAUSTED_RACE_NAP"
  | "PEEKABOO_SCARE"
  | "SYNC_DANCE_FLIPS"
  | "HIGHFIVE_DIZZY_HELP"
  | "COPYCAT_SHOWOFF"
  | "PARKOUR_FOLLOW"
  | "TRIP_CATCH_MIDAIR_HUG"
  | "DANCE_SPIN_HIGHFIVE"
  | "CLUMSY_TUMBLE_PAT";

export interface DuoOverlayState {
  rescueLink: { x1: number; y1: number; x2: number; y2: number } | null;
  hugPos: { x: number; y: number } | null;
  impactPos: { x: number; y: number; kind: "bonk" | "spark" } | null;
}

const GRAVITY = 1520;

const SkitRotation: DuoSkitKind[] = [
  "SLIP_RESCUE_HUG",
  "DANCE_SPIN_HIGHFIVE",
  "TRIP_CATCH_MIDAIR_HUG",
  "EXHAUSTED_RACE_NAP",
  "TAG_TICKLE_LAUGH",
  "CLUMSY_TUMBLE_PAT",
  "PEEKABOO_SCARE",
  "BONK_AND_FIGHT",
  "SYNC_DANCE_FLIPS",
  "HIGHFIVE_DIZZY_HELP",
  "COPYCAT_SHOWOFF",
  "PARKOUR_FOLLOW",
];

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * clamp(t, 0, 1);
}

function easeInOut(t: number): number {
  const c = clamp(t, 0, 1);
  return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
}

interface JumpArc {
  active: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  elapsed: number;
  duration: number;
  dest: NiPlatform | null;
  peakLift: number;
  spins?: number;
}

function startArc(
  brain: NiBrain,
  dest: NiPlatform | null,
  targetX: number,
  targetY: number,
  duration: number,
  spins = 0,
): JumpArc {
  brain.facing = targetX >= brain.x ? 1 : -1;
  brain.rotDeg = 0;
  brain.currentPlatform = null;
  brain.setMood(spins > 0 ? "happy" : "jump");
  return {
    active: true,
    startX: brain.x,
    startY: brain.y,
    targetX,
    targetY,
    elapsed: 0,
    duration: Math.max(0.26, duration),
    dest,
    peakLift: clamp(46 + Math.hypot(targetX - brain.x, targetY - brain.y) * 0.14, 48, 120),
    spins,
  };
}

function stepArc(brain: NiBrain, arc: JumpArc, dt: number): boolean {
  if (!arc.active) return true;
  arc.elapsed += dt;
  const p = clamp(arc.elapsed / arc.duration, 0, 1);
  if (arc.dest) {
    arc.targetY = arc.dest.top;
  }
  brain.x = lerp(arc.startX, arc.targetX, p);
  const linearY = lerp(arc.startY, arc.targetY, p);
  const parabola = 4 * p * (1 - p) * arc.peakLift;
  brain.y = linearY - parabola;
  if (arc.spins && arc.spins > 0) {
    brain.rotDeg = brain.facing * 360 * arc.spins * p;
  }
  if (p >= 1) {
    arc.active = false;
    brain.x = arc.targetX;
    brain.y = arc.targetY;
    brain.rotDeg = 0;
    brain.currentPlatform = arc.dest;
    brain.squashTime = 0.18;
    brain.emitDust(brain.x, brain.y);
    return true;
  }
  return false;
}

function moveHorizontal(brain: NiBrain, targetX: number, speed: number, dt: number): boolean {
  const dx = targetX - brain.x;
  if (Math.abs(dx) <= Math.max(3, speed * dt)) {
    brain.x = targetX;
    return true;
  }
  const dir: 1 | -1 = dx >= 0 ? 1 : -1;
  brain.facing = dir;
  brain.x += dir * speed * dt;
  return false;
}

export class NiNaDuoDirector {
  private readonly ni: NiBrain;
  private readonly na: NiBrain;
  private readonly onOverlay: (overlay: DuoOverlayState) => void;

  private activeSkit: DuoSkitKind | null = null;
  private skitIndex = 0;
  private cooldownTimer = 2.6;
  private phase = "";
  private phaseElapsed = 0;

  private stageCard: NiPlatform | null = null;
  private parkourQueue: NiPlatform[] = [];
  private parkourStepIdx = 0;
  private edgeDir: 1 | -1 = 1;
  private edgeX = 200;
  private slipStartX = 200;
  private slipStartY = 200;
  private pullStartX = 200;
  private pullStartY = 200;
  private lapCount = 0;
  private striker: "ni" | "na" = "ni";

  private niArc: JumpArc | null = null;
  private naArc: JumpArc | null = null;
  private lastOverlayHash = "";

  constructor(
    ni: NiBrain,
    na: NiBrain,
    onOverlay: (overlay: DuoOverlayState) => void,
    options?: { playOpeningSequence?: boolean },
  ) {
    this.ni = ni;
    this.na = na;
    this.onOverlay = onOverlay;

    if (options?.playOpeningSequence) {
      this.startOpeningWelcome();
    }
  }

  private startOpeningWelcome() {
    this.ni.refreshPlatforms();
    const heroOrTop =
      this.ni.platforms.find((p) => p.kind === "card" && p.width >= 140) ??
      this.ni.platforms.find((p) => p.kind !== "home" && p.width >= 100) ??
      null;

    this.activeSkit = "OPENING_WELCOME";
    this.stageCard = heroOrTop;
    this.phase = heroOrTop ? "JUMP_TO_WELCOME" : "WAVING";
    this.phaseElapsed = 0;

    this.ni.beginExternalControl();
    this.na.beginExternalControl();

    if (heroOrTop) {
      const midX = heroOrTop.left + heroOrTop.width * 0.5;
      this.niArc = startArc(this.ni, heroOrTop, midX - 24, heroOrTop.top, 0.56);
      this.naArc = startArc(this.na, heroOrTop, midX + 24, heroOrTop.top, 0.62);
    } else {
      this.ni.setMood("wave");
      this.na.setMood("wave");
    }
  }

  interrupt() {
    if (!this.activeSkit) {
      this.cooldownTimer = Math.max(this.cooldownTimer, 3.0);
      return;
    }
    this.finishSkit();
    this.cooldownTimer = 3.6;
  }

  private pickSpaciousCard(minWidth = 140): NiPlatform | null {
    this.ni.refreshPlatforms();
    const vw = typeof window !== "undefined" ? window.innerWidth : 400;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;

    const candidates = this.ni.platforms.filter(
      (p) =>
        (p.kind === "card" || p.kind === "row" || p.kind === "bottom") &&
        p.width >= minWidth &&
        p.top >= 105 &&
        p.top <= vh - 78 &&
        p.left >= 16 &&
        p.right <= vw - 16,
    );
    if (candidates.length === 0) {
      const fallback = this.ni.platforms.filter((p) => p.kind !== "home" && p.width >= 95);
      return fallback[0] ?? null;
    }
    return candidates[Math.floor(Math.random() * Math.min(6, candidates.length))];
  }

  private startSkit(kind: DuoSkitKind) {
    const card = this.pickSpaciousCard(kind === "SYNC_DANCE_FLIPS" ? 130 : 145);
    if (!card) {
      this.cooldownTimer = 2.6;
      return;
    }

    this.activeSkit = kind;
    this.stageCard = card;
    this.phase = "APPROACH";
    this.phaseElapsed = 0;
    this.niArc = null;
    this.naArc = null;
    this.lapCount = 0;
    this.parkourStepIdx = 0;

    this.ni.beginExternalControl();
    this.na.beginExternalControl();

    const vw = typeof window !== "undefined" ? window.innerWidth : 400;
    const midX = card.left + card.width * 0.5;

    switch (kind) {
      case "BONK_AND_FIGHT": {
        this.striker = Math.random() < 0.5 ? "ni" : "na";
        const leftSpot = Math.max(card.left + 24, midX - 24);
        const rightSpot = Math.min(card.right - 24, midX + 24);
        this.niArc =
          this.ni.currentPlatform?.el === card.el && Math.abs(this.ni.y - card.top) <= 12
            ? null
            : startArc(this.ni, card, leftSpot, card.top, 0.52);
        this.naArc =
          this.na.currentPlatform?.el === card.el && Math.abs(this.na.y - card.top) <= 12
            ? null
            : startArc(this.na, card, rightSpot, card.top, 0.55);
        if (!this.niArc) this.ni.setMood("walk");
        if (!this.naArc) this.na.setMood("walk");
        break;
      }

      case "SLIP_RESCUE_HUG": {
        const roomRight = vw - card.right >= 26;
        const roomLeft = card.left >= 26;
        this.edgeDir = roomRight ? 1 : roomLeft ? -1 : 1;
        this.edgeX = this.edgeDir === 1 ? card.right - 6 : card.left + 6;
        const naTargetX = this.edgeX - this.edgeDir * 20;
        const niTargetX = clamp(this.edgeX - this.edgeDir * 104, card.left + 20, card.right - 20);
        this.naArc =
          this.na.currentPlatform?.el === card.el && Math.abs(this.na.y - card.top) <= 12
            ? null
            : startArc(this.na, card, naTargetX, card.top, 0.54);
        this.niArc =
          this.ni.currentPlatform?.el === card.el && Math.abs(this.ni.y - card.top) <= 12
            ? null
            : startArc(this.ni, card, niTargetX, card.top, 0.58);
        break;
      }

      case "TAG_TICKLE_LAUGH":
      case "EXHAUSTED_RACE_NAP": {
        this.naArc = startArc(this.na, card, card.right - 26, card.top, 0.52);
        this.niArc = startArc(this.ni, card, card.left + 26, card.top, 0.56);
        break;
      }

      case "PEEKABOO_SCARE": {
        const rightEdge = card.right + 14;
        const clampedHideX = clamp(rightEdge, 22, vw - 22);
        const peekY = Math.min(card.bottom - 4, card.top + Math.min(46, (card.bottom - card.top) * 0.6));
        this.niArc = startArc(this.ni, card, clampedHideX, peekY, 0.5);
        this.naArc = startArc(this.na, card, card.left + 28, card.top, 0.54);
        break;
      }

      case "SYNC_DANCE_FLIPS":
      case "COPYCAT_SHOWOFF": {
        this.niArc = startArc(this.ni, card, Math.max(card.left + 24, midX - 28), card.top, 0.52);
        this.naArc = startArc(this.na, card, Math.min(card.right - 24, midX + 28), card.top, 0.55);
        break;
      }

      case "HIGHFIVE_DIZZY_HELP": {
        this.niArc = startArc(this.ni, card, card.left + 24, card.top, 0.5);
        this.naArc = startArc(this.na, card, card.right - 24, card.top, 0.5);
        break;
      }

      case "PARKOUR_FOLLOW": {
        this.ni.refreshPlatforms();
        const vh = typeof window !== "undefined" ? window.innerHeight : 800;
        const others = this.ni.platforms
          .filter((p) => p.kind !== "home" && p.width >= 100 && p.top >= 105 && p.top <= vh - 70)
          .sort(() => Math.random() - 0.5)
          .slice(0, 3);
        this.parkourQueue = others.length >= 2 ? others : [card];
        const first = this.parkourQueue[0];
        this.stageCard = first;
        this.naArc = startArc(this.na, first, first.left + first.width * 0.55, first.top, 0.48, 1);
        this.niArc = startArc(this.ni, first, first.left + first.width * 0.35, first.top, 0.56);
        break;
      }

      case "TRIP_CATCH_MIDAIR_HUG": {
        this.naArc = startArc(this.na, card, card.left + 26, card.top, 0.5);
        this.niArc = startArc(this.ni, card, card.right - 34, card.top, 0.54);
        break;
      }

      case "DANCE_SPIN_HIGHFIVE": {
        this.niArc = startArc(this.ni, card, Math.max(card.left + 24, midX - 26), card.top, 0.5);
        this.naArc = startArc(this.na, card, Math.min(card.right - 24, midX + 26), card.top, 0.52);
        break;
      }

      case "CLUMSY_TUMBLE_PAT": {
        this.naArc = startArc(this.na, card, card.left + 32, card.top, 0.5);
        this.niArc = startArc(this.ni, card, card.right - 26, card.top, 0.54);
        break;
      }
    }
  }

  private startNextSkit() {
    const kind = SkitRotation[this.skitIndex % SkitRotation.length];
    this.skitIndex += 1;
    this.startSkit(kind);
  }

  private finishSkit() {
    this.activeSkit = null;
    this.stageCard = null;
    this.niArc = null;
    this.naArc = null;
    this.ni.endExternalControl("happy");
    this.na.endExternalControl("happy");
    this.emitOverlay({ rescueLink: null, hugPos: null, impactPos: null });
  }

  private emitOverlay(state: DuoOverlayState) {
    const hash = [
      state.rescueLink
        ? `r:${Math.round(state.rescueLink.x1)},${Math.round(state.rescueLink.y1)},${Math.round(state.rescueLink.x2)},${Math.round(state.rescueLink.y2)}`
        : "",
      state.hugPos ? `h:${Math.round(state.hugPos.x)},${Math.round(state.hugPos.y)}` : "",
      state.impactPos ? `i:${state.impactPos.kind}:${Math.round(state.impactPos.x)},${Math.round(state.impactPos.y)}` : "",
    ].join("|");
    if (hash === this.lastOverlayHash && !state.rescueLink) return;
    this.lastOverlayHash = hash;
    this.onOverlay(state);
  }

  step(dtRaw: number) {
    const dt = clamp(dtRaw, 0.001, 0.05);

    if (this.ni.isUserInteracting() || this.na.isUserInteracting()) {
      if (this.activeSkit && this.activeSkit !== "OPENING_WELCOME") {
        this.finishSkit();
      }
      return;
    }

    if (!this.activeSkit) {
      this.cooldownTimer -= dt;
      if (this.cooldownTimer <= 0) {
        this.startNextSkit();
      }
      return;
    }

    const card = this.stageCard;
    if (card?.el) {
      const found = this.ni.platforms.find((p) => p.el === card.el);
      if (found) this.stageCard = found;
    }

    this.phaseElapsed += dt;
    const activeCard = this.stageCard;

    switch (this.activeSkit) {
      case "OPENING_WELCOME":
        this.stepOpeningWelcome(activeCard, dt);
        break;
      case "BONK_AND_FIGHT":
        if (activeCard) this.stepBonkAndFight(activeCard, dt);
        else this.finishSkit();
        break;
      case "SLIP_RESCUE_HUG":
        if (activeCard) this.stepSlipRescueHug(activeCard, dt);
        else this.finishSkit();
        break;
      case "TAG_TICKLE_LAUGH":
        if (activeCard) this.stepTagTickleLaugh(activeCard, dt);
        else this.finishSkit();
        break;
      case "EXHAUSTED_RACE_NAP":
        if (activeCard) this.stepExhaustedRaceNap(activeCard, dt);
        else this.finishSkit();
        break;
      case "PEEKABOO_SCARE":
        if (activeCard) this.stepPeekabooScare(activeCard, dt);
        else this.finishSkit();
        break;
      case "SYNC_DANCE_FLIPS":
        if (activeCard) this.stepSyncDanceFlips(activeCard, dt);
        else this.finishSkit();
        break;
      case "HIGHFIVE_DIZZY_HELP":
        if (activeCard) this.stepHighFiveDizzyHelp(activeCard, dt);
        else this.finishSkit();
        break;
      case "COPYCAT_SHOWOFF":
        if (activeCard) this.stepCopycatShowoff(activeCard, dt);
        else this.finishSkit();
        break;
      case "PARKOUR_FOLLOW":
        this.stepParkourFollow(dt);
        break;
      case "TRIP_CATCH_MIDAIR_HUG":
        if (activeCard) this.stepTripCatchMidairHug(activeCard, dt);
        else this.finishSkit();
        break;
      case "DANCE_SPIN_HIGHFIVE":
        if (activeCard) this.stepDanceSpinHighFive(activeCard, dt);
        else this.finishSkit();
        break;
      case "CLUMSY_TUMBLE_PAT":
        if (activeCard) this.stepClumsyTumblePat(activeCard, dt);
        else this.finishSkit();
        break;
    }
  }

  // 0. First 6 seconds welcoming the user, then immediately one hits the other -> fight!
  private stepOpeningWelcome(card: NiPlatform | null, dt: number) {
    if (this.phase === "JUMP_TO_WELCOME" && card) {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (niDone && naDone) {
        this.phase = "WAVING";
        this.ni.facing = 1;
        this.na.facing = -1;
        this.ni.setMood("wave");
        this.na.setMood("wave");
      }
    } else if (card) {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed > 2.4 && this.phaseElapsed <= 4.4) {
        this.ni.setMood("dance");
        this.na.setMood("dance");
      } else if (this.phaseElapsed > 4.4 && this.phaseElapsed < 6.0) {
        this.ni.setMood("celebrate");
        this.na.setMood("happy");
      }
    }

    // Right at ~6.0 seconds, stop welcoming and one suddenly smacks the other -> fight!
    if (this.phaseElapsed >= 6.0) {
      this.ni.endExternalControl("idle");
      this.na.endExternalControl("idle");
      this.startSkit("BONK_AND_FIGHT");
      // Skip straight to BONK_WINDUP since they are already standing face-to-face!
      if (this.stageCard) {
        this.phase = "BONK_WINDUP";
        this.phaseElapsed = 0;
        this.striker = "ni";
        this.niArc = null;
        this.naArc = null;
        this.ni.facing = 1;
        this.na.facing = -1;
        this.ni.setMood("strike");
        this.na.setMood("look");
        this.ni.emitBubble("خدي هاي المزحة! 💥😂", { bypassCooldown: true, durationMs: 1800 });
      }
    }
  }

  // 1. One hits the other ->💥 -> Fight -> NA Sulks -> NI Comforts -> Make Up
  private stepBonkAndFight(card: NiPlatform, dt: number) {
    const midX = card.left + card.width * 0.5;
    const leftSpot = Math.max(card.left + 24, midX - 22);
    const rightSpot = Math.min(card.right - 24, midX + 22);

    if (this.phase === "APPROACH") {
      const niDone = this.niArc?.active
        ? stepArc(this.ni, this.niArc, dt)
        : moveHorizontal(this.ni, leftSpot, 115, dt);
      const naDone = this.naArc?.active
        ? stepArc(this.na, this.naArc, dt)
        : moveHorizontal(this.na, rightSpot, 115, dt);
      if (!this.niArc?.active) this.ni.y = card.top;
      if (!this.naArc?.active) this.na.y = card.top;

      if (niDone && naDone) {
        this.phase = "BONK_WINDUP";
        this.phaseElapsed = 0;
        this.ni.facing = 1;
        this.na.facing = -1;
        if (this.striker === "ni") {
          this.ni.setMood("strike");
          this.na.setMood("look");
        } else {
          this.na.setMood("strike");
          this.ni.setMood("look");
        }
      }
      return;
    }

    if (this.phase === "BONK_WINDUP") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 0.45) {
        this.phase = "BONK_IMPACT";
        this.phaseElapsed = 0;
        if (this.striker === "ni") {
          this.na.setMood("bonked");
          this.na.vx = 110;
          this.na.vy = -170;
          this.na.emitDust(this.na.x, card.top);
          this.na.emitBubble("آخ! ولك ليش تضربني يا ملقوف؟! 😠💥", { bypassCooldown: true, durationMs: 2200 });
        } else {
          this.ni.setMood("bonked");
          this.ni.vx = -110;
          this.ni.vy = -170;
          this.ni.emitDust(this.ni.x, card.top);
          this.ni.emitBubble("يمه راسي! شبيج تخبلتي؟! 😵💥", { bypassCooldown: true, durationMs: 2200 });
        }
        this.emitOverlay({
          rescueLink: null,
          hugPos: null,
          impactPos: { x: (this.ni.x + this.na.x) / 2, y: card.top - 34, kind: "bonk" },
        });
      }
      return;
    }

    if (this.phase === "BONK_IMPACT") {
      const victim = this.striker === "ni" ? this.na : this.ni;
      const attacker = this.striker === "ni" ? this.ni : this.na;
      attacker.y = card.top;
      victim.x = clamp(victim.x + victim.vx * dt, card.left + 18, card.right - 18);
      victim.vy += GRAVITY * dt;
      victim.y = Math.min(card.top, victim.y + victim.vy * dt);
      if (victim.y >= card.top) victim.vx *= 0.85;

      if (this.phaseElapsed >= 0.72) {
        this.phase = "SQUABBLE";
        this.phaseElapsed = 0;
        this.ni.setMood("squabble");
        this.na.setMood("squabble");
        this.ni.emitBubble("تستاهلين جنت دا أشاقة 😂🔥", { durationMs: 2000 });
        this.emitOverlay({ rescueLink: null, hugPos: null, impactPos: null });
      }
      return;
    }

    if (this.phase === "SQUABBLE") {
      const niDone = moveHorizontal(this.ni, leftSpot, 140, dt);
      const naDone = moveHorizontal(this.na, rightSpot, 140, dt);
      this.ni.y = card.top;
      this.na.y = card.top;
      this.ni.facing = 1;
      this.na.facing = -1;
      if (niDone && naDone) {
        this.ni.x = leftSpot + Math.sin(this.phaseElapsed * 15) * 4;
        this.na.x = rightSpot - Math.sin(this.phaseElapsed * 15) * 4;
      }

      if (this.phaseElapsed >= 1.8) {
        this.phase = "NA_WALKS_SULK";
        this.phaseElapsed = 0;
        this.na.setMood("scold");
        this.ni.setMood("dramatic");
        this.na.emitBubble("ولك عااااد!! جبت الميكروفون لا تنحاش 📢😂", {
          bypassCooldown: true,
          durationMs: 2400,
        });
      }
      return;
    }

    if (this.phase === "NA_WALKS_SULK") {
      this.ni.y = card.top;
      this.na.y = card.top;
      const sulkSpot = Math.min(card.right - 20, card.left + card.width * 0.84);
      const arrived = moveHorizontal(this.na, sulkSpot, 115, dt);
      if (arrived) {
        this.na.facing = -1;
        this.na.setMood("shout");
        if (this.phaseElapsed >= 1.8) {
          this.phase = "NI_APPROACH_COMFORT";
          this.phaseElapsed = 0;
          this.ni.setMood("run");
          this.ni.emitBubble("يمههه لا تصيحين جيتج بالوردة! 😱🌹", { durationMs: 2000 });
        }
      }
      return;
    }

    if (this.phase === "NI_APPROACH_COMFORT") {
      this.ni.y = card.top;
      this.na.y = card.top;
      this.na.facing = -1;
      const reached = moveHorizontal(this.ni, this.na.x - 32, 125, dt);
      if (reached) {
        this.phase = "COMFORT";
        this.phaseElapsed = 0;
        this.ni.facing = 1;
        this.ni.setMood("comfort");
        this.na.setMood("laugh");
        this.ni.emitBubble("صلحناها؟ هاج وردة يا أم صوت عالي 😂🌹", { durationMs: 2100 });
      }
      return;
    }

    if (this.phase === "COMFORT") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.6) {
        this.phase = "MAKEUP";
        this.phaseElapsed = 0;
        this.na.facing = -1;
        this.na.setMood("cheer");
        this.ni.setMood("cheer");
        this.ni.vy = -250;
        this.na.emitBubble("هوووهووو تصالحنا! يلا ندرس ونفلش 🔥🎉", { durationMs: 2300 });
      }
      return;
    }

    if (this.phase === "MAKEUP") {
      this.ni.vy += GRAVITY * dt;
      this.ni.y = Math.min(card.top, this.ni.y + this.ni.vy * dt);
      if (this.ni.y >= card.top) {
        this.ni.y = card.top;
        this.ni.vy = 0;
      }
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.7) {
        this.finishSkit();
        this.cooldownTimer = 2.6 + Math.random() * 2.0;
      }
    }
  }

  // 2. NA slips near edge -> NI catches with full strength -> pulls up -> tight hug!
  private stepSlipRescueHug(card: NiPlatform, dt: number) {
    const dir = this.edgeDir;
    const edgeX = dir === 1 ? card.right - 6 : card.left + 6;
    this.edgeX = edgeX;

    if (this.phase === "APPROACH") {
      const naTargetX = edgeX - dir * 16;
      const niTargetX = clamp(edgeX - dir * 105, card.left + 20, card.right - 20);
      const naDone = this.naArc?.active
        ? stepArc(this.na, this.naArc, dt)
        : moveHorizontal(this.na, naTargetX, 118, dt);
      const niDone = this.niArc?.active
        ? stepArc(this.ni, this.niArc, dt)
        : moveHorizontal(this.ni, niTargetX, 115, dt);
      if (!this.naArc?.active) this.na.y = card.top;
      if (!this.niArc?.active) this.ni.y = card.top;

      if (naDone && niDone) {
        this.phase = "STUMBLE_TRIP";
        this.phaseElapsed = 0;
        this.na.facing = dir;
        this.na.setMood("trip");
        this.ni.facing = dir;
        this.ni.setMood("look");
      }
      return;
    }

    if (this.phase === "STUMBLE_TRIP") {
      // NA stumbles awkwardly first before sliding off the edge!
      this.ni.y = card.top;
      this.na.y = card.top - Math.abs(Math.sin(this.phaseElapsed * 14)) * 7;
      this.na.x = clamp(this.na.x + dir * 24 * dt, card.left + 12, card.right - 12);
      if (this.phaseElapsed >= 0.72) {
        this.phase = "SLIP";
        this.phaseElapsed = 0;
        this.slipStartX = this.na.x;
        this.slipStartY = card.top;
        this.na.facing = dir;
        this.na.setMood("slip");
        this.ni.facing = dir;
        this.ni.setMood("run");
        this.na.emitBubble("لحكنييي NI رح أطيح! 😱", { durationMs: 2200 });
        this.ni.emitBubble("اثبتي جيتج ركض! 💪", { durationMs: 2000 });
      }
      return;
    }

    if (this.phase === "SLIP") {
      const p = clamp(this.phaseElapsed / 0.8, 0, 1);
      const vw = typeof window !== "undefined" ? window.innerWidth : 400;
      const hangX = clamp(edgeX + dir * 20, 22, vw - 22);
      const hangY = card.top + 24;

      this.na.x = lerp(this.slipStartX, hangX, easeInOut(p));
      this.na.y = lerp(this.slipStartY, hangY, easeInOut(p)) + Math.sin(this.phaseElapsed * 18) * 1.6;
      this.na.rotDeg = dir * (14 + 26 * easeInOut(p)) + Math.sin(this.phaseElapsed * 22) * 5;
      this.na.facing = dir;

      const niCatchX = edgeX - dir * 18;
      this.ni.y = card.top;
      const niReached = moveHorizontal(this.ni, niCatchX, 200, dt);

      if (niReached && p >= 0.7) {
        this.phase = "CATCH_HOLD";
        this.phaseElapsed = 0;
        this.ni.facing = dir;
        this.ni.rotDeg = -dir * 18;
        this.ni.setMood("catch");
        this.ni.emitDust(this.ni.x, this.ni.y);
      }
      return;
    }

    if (this.phase === "CATCH_HOLD") {
      const vw = typeof window !== "undefined" ? window.innerWidth : 400;
      const hangX = clamp(edgeX + dir * 20, 22, vw - 22);
      const hangY = card.top + 24;
      const niCatchX = edgeX - dir * 18;

      this.ni.x = niCatchX + Math.sin(this.phaseElapsed * 20) * 1.1;
      this.ni.y = card.top;
      this.ni.facing = dir;
      this.ni.rotDeg = -dir * (17 + Math.sin(this.phaseElapsed * 14) * 3);

      this.na.x = hangX + Math.sin(this.phaseElapsed * 18) * 1.4;
      this.na.y = hangY + Math.sin(this.phaseElapsed * 16) * 2.2;
      this.na.rotDeg = dir * 36 + Math.sin(this.phaseElapsed * 18) * 5;

      this.emitOverlay({
        rescueLink: {
          x1: this.ni.x + dir * 12,
          y1: this.ni.y - 20,
          x2: this.na.x - dir * 4,
          y2: this.na.y - 24,
        },
        hugPos: null,
        impactPos: null,
      });

      if (this.phaseElapsed >= 1.4) {
        this.phase = "PULL_UP";
        this.phaseElapsed = 0;
        this.pullStartX = this.na.x;
        this.pullStartY = this.na.y;
      }
      return;
    }

    if (this.phase === "PULL_UP") {
      const p = easeInOut(this.phaseElapsed / 1.15);
      const safeX = clamp(edgeX - dir * 48, card.left + 20, card.right - 20);

      this.ni.x = lerp(edgeX - dir * 18, edgeX - dir * 24, p);
      this.ni.y = card.top;
      this.ni.rotDeg = -dir * lerp(18, 4, p);
      this.ni.scaleX = 1.07;

      this.na.x = lerp(this.pullStartX, safeX, p);
      this.na.y = lerp(this.pullStartY, card.top, p) - Math.sin(p * Math.PI) * 18;
      this.na.rotDeg = lerp(dir * 34, 0, p);

      this.emitOverlay({
        rescueLink: {
          x1: this.ni.x + dir * 10,
          y1: this.ni.y - 20,
          x2: this.na.x,
          y2: this.na.y - 20,
        },
        hugPos: null,
        impactPos: null,
      });

      if (p >= 1) {
        this.phase = "RUN_TO_HUG";
        this.phaseElapsed = 0;
        this.ni.rotDeg = 0;
        this.ni.scaleX = 1;
        this.na.y = card.top;
        this.na.rotDeg = 0;
        this.na.squashTime = 0.2;
        this.na.emitDust(this.na.x, card.top);
        this.na.setMood("happy");
        this.ni.setMood("happy");
        this.emitOverlay({ rescueLink: null, hugPos: null, impactPos: null });
      }
      return;
    }

    if (this.phase === "RUN_TO_HUG") {
      this.ni.y = card.top;
      this.na.y = card.top;
      const targetHugX = this.ni.x - dir * 21;
      const reached = moveHorizontal(this.na, targetHugX, 135, dt);
      if (reached || this.phaseElapsed >= 0.8) {
        this.phase = "HUG";
        this.phaseElapsed = 0;
        this.na.facing = this.ni.x >= this.na.x ? 1 : -1;
        this.ni.facing = this.na.x >= this.ni.x ? 1 : -1;
        this.ni.setMood("hug");
        this.na.setMood("hug");
        this.na.emitBubble("شكراً يا بطل أنقذتني! 🫂💗", { durationMs: 2200 });
      }
      return;
    }

    if (this.phase === "HUG") {
      this.ni.y = card.top;
      this.na.y = card.top;
      this.emitOverlay({
        rescueLink: null,
        hugPos: { x: (this.ni.x + this.na.x) / 2, y: card.top - 50 },
        impactPos: null,
      });
      if (this.phaseElapsed >= 2.5) {
        this.finishSkit();
        this.cooldownTimer = 2.8 + Math.random() * 2.0;
      }
    }
  }

  // 3. Tag Chase -> Tickle -> Hysterical Laughing Together
  private stepTagTickleLaugh(card: NiPlatform, dt: number) {
    const leftEdge = card.left + 24;
    const rightEdge = card.right - 24;

    if (this.phase === "APPROACH") {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (niDone && naDone) {
        this.phase = "CHASE_1";
        this.phaseElapsed = 0;
        this.ni.setMood("run");
        this.na.setMood("run");
      }
      return;
    }

    if (this.phase === "CHASE_1") {
      this.ni.y = card.top;
      this.na.y = card.top;
      const naDone = moveHorizontal(this.na, leftEdge, 175, dt);
      moveHorizontal(this.ni, this.na.x + 28, 165, dt);
      if (naDone || this.phaseElapsed >= 1.35) {
        this.phase = "CHASE_2";
        this.phaseElapsed = 0;
      }
      return;
    }

    if (this.phase === "CHASE_2") {
      this.ni.y = card.top;
      this.na.y = card.top;
      moveHorizontal(this.na, rightEdge, 145, dt);
      const caught = moveHorizontal(this.ni, this.na.x - 20, 190, dt);
      if (caught && Math.abs(this.ni.x - this.na.x) <= 24) {
        this.phase = "TICKLE_LAUGH";
        this.phaseElapsed = 0;
        this.ni.facing = 1;
        this.na.facing = -1;
        this.ni.setMood("laugh");
        this.na.setMood("laugh");
        this.na.emitBubble("كافي دغدغة ههههه 😂🤣", { durationMs: 2200 });
      }
      return;
    }

    if (this.phase === "TICKLE_LAUGH") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 2.3) {
        this.finishSkit();
        this.cooldownTimer = 2.6 + Math.random() * 2.0;
      }
    }
  }

  // 4. Exhausted Sprint Race -> Both Pant Tired -> Sit & Nap -> Wake Up Stretch
  private stepExhaustedRaceNap(card: NiPlatform, dt: number) {
    const leftEdge = card.left + 22;
    const rightEdge = card.right - 22;

    if (this.phase === "APPROACH") {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (niDone && naDone) {
        this.phase = "RACE";
        this.phaseElapsed = 0;
        this.lapCount = 0;
        this.ni.setMood("run");
        this.na.setMood("run");
      }
      return;
    }

    if (this.phase === "RACE") {
      this.ni.y = card.top;
      this.na.y = card.top;
      const target = this.lapCount % 2 === 0 ? rightEdge : leftEdge;
      const niDone = moveHorizontal(this.ni, target, 195, dt);
      const naDone = moveHorizontal(this.na, target, 205, dt);
      if (niDone && naDone) {
        this.lapCount += 1;
        if (this.lapCount >= 3) {
          this.phase = "TIRED_PANT";
          this.phaseElapsed = 0;
          this.ni.setMood("tired");
          this.na.setMood("tired");
          this.ni.emitDust(this.ni.x, card.top);
          this.na.emitDust(this.na.x, card.top);
        }
      }
      return;
    }

    if (this.phase === "TIRED_PANT") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.8) {
        this.phase = "NAP_TIME";
        this.phaseElapsed = 0;
        this.ni.setMood("sleep");
        this.na.setMood("sit");
      }
      return;
    }

    if (this.phase === "NAP_TIME") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 2.2) {
        this.phase = "WAKE_STRETCH";
        this.phaseElapsed = 0;
        this.na.setMood("wave");
        this.ni.setMood("stretch");
      }
      return;
    }

    if (this.phase === "WAKE_STRETCH") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.3) {
        this.finishSkit();
        this.cooldownTimer = 2.8 + Math.random() * 2.0;
      }
    }
  }

  // 5. Peekaboo Scare -> Startled Hop -> Playful Revenge Bonk!
  private stepPeekabooScare(card: NiPlatform, dt: number) {
    if (this.phase === "APPROACH") {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (niDone && naDone) {
        this.phase = "HIDE_PEEK";
        this.phaseElapsed = 0;
        this.ni.facing = -1;
        this.ni.rotDeg = 22;
        this.ni.clipBehindSide = "right";
        this.ni.setMood("peek");
        this.na.setMood("look");
      }
      return;
    }

    if (this.phase === "HIDE_PEEK") {
      this.na.y = card.top;
      moveHorizontal(this.na, card.right - 46, 65, dt);
      if (this.phaseElapsed >= 1.7) {
        this.phase = "SCARE_JUMP";
        this.phaseElapsed = 0;
        this.ni.clipBehindSide = null;
        this.ni.rotDeg = 0;
        this.niArc = startArc(this.ni, card, card.right - 22, card.top, 0.36);
        this.na.setMood("fall");
        this.na.vy = -240;
        this.na.vx = -95;
        this.ni.emitBubble("بووووو! 👻😂", { durationMs: 1800 });
        this.na.emitBubble("يمههه وكّعت كلبي! 😱", { durationMs: 1800 });
      }
      return;
    }

    if (this.phase === "SCARE_JUMP") {
      const niLanded = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      this.na.x = clamp(this.na.x + this.na.vx * dt, card.left + 20, card.right - 20);
      this.na.vy += GRAVITY * dt;
      this.na.y = Math.min(card.top, this.na.y + this.na.vy * dt);
      if (this.na.y >= card.top) this.na.vx = 0;

      if (niLanded && this.na.y >= card.top && this.phaseElapsed >= 0.7) {
        this.phase = "LAUGH_REVENGE";
        this.phaseElapsed = 0;
        this.ni.setMood("laugh");
        this.na.setMood("strike");
        this.na.emitBubble("تستاهل هالضربة يا خبيث! 💥😂", { durationMs: 1900 });
        this.emitOverlay({
          rescueLink: null,
          hugPos: null,
          impactPos: { x: (this.ni.x + this.na.x) / 2, y: card.top - 30, kind: "bonk" },
        });
      }
      return;
    }

    if (this.phase === "LAUGH_REVENGE") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 0.6) {
        this.ni.setMood("bonked");
        this.na.setMood("laugh");
        this.emitOverlay({ rescueLink: null, hugPos: null, impactPos: null });
      }
      if (this.phaseElapsed >= 1.6) {
        this.finishSkit();
        this.cooldownTimer = 2.6 + Math.random() * 2.0;
      }
    }
  }

  // 6. Synchronized Dance & Twin 360 Flips!
  private stepSyncDanceFlips(card: NiPlatform, dt: number) {
    if (this.phase === "APPROACH") {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (niDone && naDone) {
        this.phase = "SYNC_DANCE";
        this.phaseElapsed = 0;
        this.ni.facing = 1;
        this.na.facing = -1;
        this.ni.setMood("dance");
        this.na.setMood("dance");
      }
      return;
    }

    if (this.phase === "SYNC_DANCE") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 2.0) {
        this.phase = "TWIN_FLIP";
        this.phaseElapsed = 0;
        this.niArc = startArc(this.ni, card, this.ni.x, card.top, 0.58, 1);
        this.naArc = startArc(this.na, card, this.na.x, card.top, 0.58, 1);
      }
      return;
    }

    if (this.phase === "TWIN_FLIP") {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (niDone && naDone) {
        this.phase = "CHEER";
        this.phaseElapsed = 0;
        this.ni.setMood("celebrate");
        this.na.setMood("celebrate");
      }
      return;
    }

    if (this.phase === "CHEER") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.4) {
        this.finishSkit();
        this.cooldownTimer = 2.8 + Math.random() * 2.0;
      }
    }
  }

  // 7. Airborne High-Five Clash -> Dizzy Stars -> Comforting Hug
  private stepHighFiveDizzyHelp(card: NiPlatform, dt: number) {
    const midX = card.left + card.width * 0.5;
    if (this.phase === "APPROACH") {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (niDone && naDone) {
        this.phase = "DASH_CLASH";
        this.phaseElapsed = 0;
        this.niArc = startArc(this.ni, card, midX - 18, card.top, 0.48);
        this.naArc = startArc(this.na, card, midX + 18, card.top, 0.48);
      }
      return;
    }

    if (this.phase === "DASH_CLASH") {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (this.phaseElapsed >= 0.22 && this.phaseElapsed <= 0.45) {
        this.emitOverlay({
          rescueLink: null,
          hugPos: null,
          impactPos: { x: midX, y: Math.min(this.ni.y, this.na.y) - 36, kind: "spark" },
        });
      }
      if (niDone && naDone) {
        this.phase = "DIZZY_HELP";
        this.phaseElapsed = 0;
        this.ni.setMood("dizzy");
        this.na.setMood("comfort");
        this.emitOverlay({ rescueLink: null, hugPos: null, impactPos: null });
      }
      return;
    }

    if (this.phase === "DIZZY_HELP") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.6) {
        this.phase = "HUG_END";
        this.phaseElapsed = 0;
        this.ni.setMood("hug");
        this.na.setMood("hug");
      }
      return;
    }

    if (this.phase === "HUG_END") {
      this.ni.y = card.top;
      this.na.y = card.top;
      this.emitOverlay({
        rescueLink: null,
        hugPos: { x: (this.ni.x + this.na.x) / 2, y: card.top - 50 },
        impactPos: null,
      });
      if (this.phaseElapsed >= 1.8) {
        this.finishSkit();
        this.cooldownTimer = 2.6 + Math.random() * 2.0;
      }
    }
  }

  // 8. Copycat Hat-Fix & Double Spin -> Trip -> Laugh & Shy
  private stepCopycatShowoff(card: NiPlatform, dt: number) {
    if (this.phase === "APPROACH") {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (niDone && naDone) {
        this.phase = "SHOWOFF";
        this.phaseElapsed = 0;
        this.ni.facing = 1;
        this.na.facing = -1;
        this.ni.setMood("fixhat");
        this.na.setMood("look");
      }
      return;
    }

    if (this.phase === "SHOWOFF") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.1) {
        this.phase = "NA_OUTDOES";
        this.phaseElapsed = 0;
        this.naArc = startArc(this.na, card, this.na.x, card.top, 0.66, 2);
      }
      return;
    }

    if (this.phase === "NA_OUTDOES") {
      this.ni.y = card.top;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (naDone) {
        this.phase = "NI_TRIPS";
        this.phaseElapsed = 0;
        this.na.setMood("dance");
        this.niArc = startArc(this.ni, card, this.ni.x, card.top, 0.56, 2);
      }
      return;
    }

    if (this.phase === "NI_TRIPS") {
      this.na.y = card.top;
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      if (niDone) {
        this.phase = "GIGGLE";
        this.phaseElapsed = 0;
        this.ni.setMood("dizzy");
        this.na.setMood("laugh");
      }
      return;
    }

    if (this.phase === "GIGGLE") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.5) {
        this.finishSkit();
        this.cooldownTimer = 2.6 + Math.random() * 2.0;
      }
    }
  }

  // 9. Acrobatic Card-to-Card Parkour Train Across the Home Screen!
  private stepParkourFollow(dt: number) {
    const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
    const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;

    if (naDone && niDone) {
      this.parkourStepIdx += 1;
      if (this.parkourStepIdx < this.parkourQueue.length) {
        const nextCard = this.parkourQueue[this.parkourStepIdx];
        this.stageCard = nextCard;
        const spot = nextCard.left + 28 + Math.random() * Math.max(20, nextCard.width - 56);
        this.naArc = startArc(this.na, nextCard, spot, nextCard.top, 0.5, 1);
        this.niArc = startArc(this.ni, nextCard, clamp(spot - 28, nextCard.left + 18, nextCard.right - 18), nextCard.top, 0.56);
      } else {
        this.phase = "END_CHEER";
        this.ni.setMood("celebrate");
        this.na.setMood("celebrate");
        if (this.phaseElapsed >= 1.1) {
          this.finishSkit();
          this.cooldownTimer = 2.5 + Math.random() * 2.0;
        }
      }
    }
  }

  // 10. NA stumbles mid-card and slides forward -> NI sprints in to catch her firmly -> Tight Hug!
  private stepTripCatchMidairHug(card: NiPlatform, dt: number) {
    const midX = card.left + card.width * 0.5;

    if (this.phase === "APPROACH") {
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      if (naDone && niDone) {
        this.phase = "RUN_TRIP";
        this.phaseElapsed = 0;
        this.na.facing = 1;
        this.na.setMood("run");
        this.ni.facing = -1;
        this.ni.setMood("look");
      }
      return;
    }

    if (this.phase === "RUN_TRIP") {
      this.ni.y = card.top;
      this.na.y = card.top;
      const reachedMid = moveHorizontal(this.na, midX - 24, 145, dt);
      if (reachedMid) {
        this.phase = "TRIP_SLIDE";
        this.phaseElapsed = 0;
        this.na.setMood("trip");
        this.ni.setMood("run");
      }
      return;
    }

    if (this.phase === "TRIP_SLIDE") {
      this.na.x = clamp(this.na.x + 88 * dt, card.left + 18, card.right - 26);
      this.na.y = card.top;
      this.na.rotDeg = 18 + Math.sin(this.phaseElapsed * 20) * 8;
      if (this.phaseElapsed >= 0.45) {
        this.na.setMood("slip");
      }
      this.ni.y = card.top;
      const niCatchSpot = clamp(this.na.x + 24, card.left + 28, card.right - 18);
      const caught = moveHorizontal(this.ni, niCatchSpot, 210, dt);

      if (caught && Math.abs(this.ni.x - this.na.x) <= 28) {
        this.phase = "FIRM_CATCH";
        this.phaseElapsed = 0;
        this.ni.facing = -1;
        this.na.facing = 1;
        this.ni.setMood("catch");
        this.na.setMood("slip");
        this.ni.emitDust(this.ni.x, card.top);
        this.ni.emitBubble("كمشتج! انتبهي لا تطيرين 🛡️😂", { durationMs: 2000 });
      }
      return;
    }

    if (this.phase === "FIRM_CATCH") {
      this.ni.y = card.top;
      this.na.y = card.top;
      this.na.rotDeg = lerp(this.na.rotDeg, 0, clamp(this.phaseElapsed / 0.85, 0, 1));
      this.ni.rotDeg = 10;
      this.emitOverlay({
        rescueLink: {
          x1: this.ni.x - 8,
          y1: this.ni.y - 22,
          x2: this.na.x + 8,
          y2: this.na.y - 22,
        },
        hugPos: null,
        impactPos: null,
      });

      if (this.phaseElapsed >= 1.1) {
        this.phase = "HUG";
        this.phaseElapsed = 0;
        this.ni.rotDeg = 0;
        this.na.rotDeg = 0;
        this.ni.setMood("hug");
        this.na.setMood("hug");
        this.emitOverlay({
          rescueLink: null,
          hugPos: { x: (this.ni.x + this.na.x) / 2, y: card.top - 50 },
          impactPos: null,
        });
      }
      return;
    }

    if (this.phase === "HUG") {
      this.ni.y = card.top;
      this.na.y = card.top;
      moveHorizontal(this.na, this.ni.x - 20, 90, dt);
      this.emitOverlay({
        rescueLink: null,
        hugPos: { x: (this.ni.x + this.na.x) / 2, y: card.top - 50 },
        impactPos: null,
      });
      if (this.phaseElapsed >= 2.2) {
        this.finishSkit();
        this.cooldownTimer = 2.6 + Math.random() * 2.0;
      }
    }
  }

  // 11. Joyful Spin Twirl -> High Five Jump -> Spark!
  private stepDanceSpinHighFive(card: NiPlatform, dt: number) {
    const midX = card.left + card.width * 0.5;
    if (this.phase === "APPROACH") {
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      if (niDone && naDone) {
        this.phase = "SPIN_TWIRL";
        this.phaseElapsed = 0;
        this.ni.setMood("spin");
        this.na.setMood("spin");
      }
      return;
    }

    if (this.phase === "SPIN_TWIRL") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.5) {
        this.phase = "HIGHFIVE";
        this.phaseElapsed = 0;
        this.ni.facing = 1;
        this.na.facing = -1;
        this.ni.setMood("highfive");
        this.na.setMood("highfive");
        this.emitOverlay({
          rescueLink: null,
          hugPos: null,
          impactPos: { x: midX, y: card.top - 42, kind: "spark" },
        });
      }
      return;
    }

    if (this.phase === "HIGHFIVE") {
      this.ni.y = card.top;
      this.na.y = card.top;
      moveHorizontal(this.ni, midX - 18, 95, dt);
      moveHorizontal(this.na, midX + 18, 95, dt);
      if (this.phaseElapsed >= 1.45) {
        this.finishSkit();
        this.cooldownTimer = 2.6 + Math.random() * 2.0;
      }
    }
  }

  // 12. NA trips & gets dizzy -> NI rushes to comfort with flower -> Warm Hug!
  private stepClumsyTumblePat(card: NiPlatform, dt: number) {
    if (this.phase === "APPROACH") {
      const naDone = this.naArc?.active ? stepArc(this.na, this.naArc, dt) : true;
      const niDone = this.niArc?.active ? stepArc(this.ni, this.niArc, dt) : true;
      if (naDone && niDone) {
        this.phase = "TRIP_DIZZY";
        this.phaseElapsed = 0;
        this.na.facing = 1;
        this.na.setMood("trip");
        this.ni.facing = -1;
        this.ni.setMood("look");
      }
      return;
    }

    if (this.phase === "TRIP_DIZZY") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 0.65 && this.na.mood !== "dizzy") {
        this.na.setMood("dizzy");
        this.na.emitDust(this.na.x, card.top);
      }
      const reached = moveHorizontal(this.ni, this.na.x + 28, 125, dt);
      if (reached && this.phaseElapsed >= 1.65) {
        this.phase = "PAT_COMFORT";
        this.phaseElapsed = 0;
        this.ni.facing = -1;
        this.ni.setMood("comfort");
        this.na.setMood("shy");
      }
      return;
    }

    if (this.phase === "PAT_COMFORT") {
      this.ni.y = card.top;
      this.na.y = card.top;
      if (this.phaseElapsed >= 1.35) {
        this.phase = "HUG_THANKS";
        this.phaseElapsed = 0;
        this.ni.setMood("hug");
        this.na.setMood("hug");
      }
      return;
    }

    if (this.phase === "HUG_THANKS") {
      this.ni.y = card.top;
      this.na.y = card.top;
      moveHorizontal(this.na, this.ni.x - 20, 90, dt);
      this.emitOverlay({
        rescueLink: null,
        hugPos: { x: (this.ni.x + this.na.x) / 2, y: card.top - 50 },
        impactPos: null,
      });
      if (this.phaseElapsed >= 1.9) {
        this.finishSkit();
        this.cooldownTimer = 2.6 + Math.random() * 2.0;
      }
    }
  }
}
