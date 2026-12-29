import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  CalendarDays,
  Check,
  Clock,
  Eye,
  EyeOff,
  Film,
  Layers,
  Loader2,
  MessageSquareText,
  RotateCcw,
  Route as RouteIcon,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { NiBrain, type NiBrainSnapshot } from "../lib/niBrain";
import {
  buildNiContext,
  checkPresenceOnOpen,
  consumePendingHomeCelebration,
  type NiAssistantMode,
  type NiChatMessage,
  type NiMood,
  type NiPersona,
  type NiPlanStep,
  type NiStructuredPlan,
  readNiChatHistory,
  readNiHidden,
  readNiMuted,
  readNiPersona,
  readSavedNiPlan,
  subscribeNiEvents,
  subscribeNiOpen,
  subscribeNiVisibility,
  touchLastSeen,
  writeNiChatHistory,
  writeNiHidden,
  writeNiMuted,
  writeNiPersona,
  writeSavedNiPlan,
} from "../lib/niCompanion";
import { type DuoOverlayState, NiNaDuoDirector } from "../lib/niNaDuo";
import {
  playNiCheerSfx,
  playNiLaughGiggleSfx,
  playNiShoutScoldSfx,
  playNiTapSfx,
  setNiAudioMuted,
} from "../lib/niSounds";
import { usePrefs } from "../lib/prefs";
import { playAudio } from "../utils/audioEngine";
import { cn } from "../lib/utils";
import { hasBottomNav } from "./BottomNav";
import { NiRobot } from "./NiRobot";

function speakEnglishUtterance(text: string) {
  if (typeof window === "undefined") return;
  const clean = text.replace(/[^\p{L}\p{N}\s'.,!?-]/gu, "").trim();
  if (!clean) return;
  playAudio(clean, { lang: "en" });
}

function renderFormattedLine(line: string, lineKey: string) {
  // Split **bold** segments safely without dangerouslySetInnerHTML
  const boldParts = line.split(/(\*\*[^*]+\*\*)/g);
  return boldParts.map((part, idx) => {
    const isBold = part.startsWith("**") && part.endsWith("**") && part.length > 4;
    const content = isBold ? part.slice(2, -2) : part;

    // Detect standalone short English phrases (2–32 chars Latin words) to offer quick audio
    const enMatch = content.match(/^([A-Za-z][A-Za-z0-9'.,!? -]{1,30})$/);
    if (enMatch) {
      return (
        <span key={`${lineKey}-${idx}`} dir="ltr" className="inline font-semibold text-foreground">
          {content}
          <button
            type="button"
            onClick={() => speakEnglishUtterance(content)}
            aria-label={`استمع لنطق ${content.trim()}`}
            className="mx-1 inline-flex size-4 items-center justify-center rounded bg-primary/10 text-primary align-middle transition hover:bg-primary/20 active:scale-90"
          >
            <Volume2 className="size-2.5" />
          </button>
        </span>
      );
    }

    if (isBold) {
      return (
        <strong key={`${lineKey}-${idx}`} className="font-bold text-foreground">
          {content}
        </strong>
      );
    }

    return <React.Fragment key={`${lineKey}-${idx}`}>{content}</React.Fragment>;
  });
}

function FormattedNiMessage({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-1 text-right text-[12.5px] leading-relaxed">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={`sp-${i}`} className="h-1" />;
        if (/^[-*_]{3,}$/.test(trimmed)) {
          return <hr key={`hr-${i}`} className="my-1.5 border-border/60" />;
        }
        const headingMatch = trimmed.match(/^#{1,4}\s+(.+)$/);
        if (headingMatch) {
          return (
            <p key={`hd-${i}`} className="pt-1 text-[13px] font-bold text-primary">
              {renderFormattedLine(headingMatch[1], `hd-${i}`)}
            </p>
          );
        }
        const cleanBullet = trimmed.replace(/^[-*•]\s+/, "");
        const isBullet = cleanBullet !== trimmed;
        return (
          <p key={`ln-${i}`} className={cn(isBullet && "pr-2")}>
            {isBullet && <span className="ml-1.5 text-primary">•</span>}
            {renderFormattedLine(isBullet ? cleanBullet : trimmed, `ln-${i}`)}
          </p>
        );
      })}
    </div>
  );
}

function getTrackIcon(route: string) {
  if (route === "/words" || route === "/review") return BookOpen;
  if (route === "/sentences") return MessageSquareText;
  if (route === "/cartoons") return Film;
  if (route === "/stories" || route === "/ai-coach") return Layers;
  return RouteIcon;
}

interface DustPuff {
  id: number;
  x: number;
  y: number;
}

const NI_HOME_SIZE = 44;
const NI_HOME_H = Math.round((NI_HOME_SIZE * 440) / 380); // ~51px
const NI_FEET_OFFSET_Y = Math.round((NI_HOME_H * 400) / 440); // ~46px

const AI_MODES: Array<{
  id: NiAssistantMode;
  label: string;
  placeholder: string;
  prompts: string[];
}> = [
  {
    id: "chat",
    label: "سوالف وتعلّم",
    placeholder: "اسأل NI أي شي — شارع، مشهد تمثيلي، نطق، تحشيش...",
    prompts: ["🎭 بلّش وياي مشهد تمثيلي يضحك!", "🔥 حجي الشارع مو الكتاب", "🤫 عطني سر نطق يخليني أحجي مثل الأجانب"],
  },
  {
    id: "plan",
    label: "جدول وخطة",
    placeholder: "",
    prompts: [],
  },
  {
    id: "correct",
    label: "تصحيح سريع",
    placeholder: "اكتب جملة وNI يضحك وياك ويعدّلها لنسخة الأجانب...",
    prompts: ["💣 حشّش وصحح: I am go to work yesterday", "😂 صحح: She don't like coffee", "🔥 شلون أكول أنا مشغول بالشارع؟"],
  },
  {
    id: "quiz",
    label: "ألعاب وتحدي",
    placeholder: "اطلب مشهد، فخ ترجمة، أو تحدي 5 ثواني...",
    prompts: ["🎭 حطني بموقف يضحك واختبرني!", "⚡ تحدي سرعة 5 ثواني!", "🎲 اسألني سؤال غريب باللغة"],
  },
];

const PLAN_LEVEL_OPTIONS = [
  { value: "صفر", title: "صفر", desc: "من الحروف والأبجدية والأساسيات" },
  { value: "مبتدئ", title: "مبتدئ (A1)", desc: "أعرف كلمات بسيطة وأريد التأسيس" },
  { value: "فوق المبتدئ", title: "فوق المبتدئ (A2)", desc: "أفهم جملاً بسيطة وأريد التوسع" },
  { value: "متوسط", title: "متوسط (B1–B2)", desc: "أقرأ وأفهم وأريد الطلاقة والمحادثة" },
  { value: "محترف", title: "محترف (C1–C2)", desc: "إتقان متقدم، نطق، ومفردات تخصصية" },
];

const PLAN_TYPE_OPTIONS = [
  { value: "جدول أسبوعي متكامل (7 أيام)", title: "جدول أسبوعي (7 أيام)", desc: "توزيع ذكي على كل أيام الأسبوع" },
  { value: "خطة يومية مركزة (روتين يومي)", title: "روتين يومي ثابت", desc: "خطوات مرتبة تطبقها كل يوم" },
  { value: "خطة مكثفة (30 يوم)", title: "خطة مكثفة (30 يوم)", desc: "4 أسابيع متصاعدة لقفزة كبيرة" },
  { value: "مراجعة وحفظ وتقوية النطق", title: "تقوية النطق والحفظ", desc: "تركيز على السمع والقصص والتكرار" },
];

const PLAN_TIME_OPTIONS = [
  { value: "15 دقيقة يومياً", title: "15 دقيقة / يوم", desc: "خفيف ومضمون الاستمرار" },
  { value: "30 دقيقة يومياً", title: "30 دقيقة / يوم", desc: "توازن مثالي لكل الأقسام" },
  { value: "ساعة كاملة يومياً", title: "ساعة كاملة / يوم", desc: "تقدّم سريع ونتيجة واضحة" },
  { value: "ساعة ونصف أو أكثر", title: "ساعة ونص+ / يوم", desc: "انغماس وتعلّم مكثف" },
];

const PLAN_FOCUS_OPTIONS = [
  { value: "شامل (المسار + الكلمات + الجمل + المقاطع + القصص)", title: "شامل كلشي", desc: "المسار والكلمات والجمل والمقاطع والقصص" },
  { value: "المحادثة والنطق والقراءة", title: "المحادثة والنطق", desc: "قصص + المعلم الذكي + مقاطع كرتونية" },
  { value: "تأسيس وحفظ سريع", title: "تأسيس ومفردات", desc: "المسار + القاموس + الجمل والمراجعة" },
  { value: "مدرسي وتخصصات", title: "مدرسي وتخصصات", desc: "مناهج المدارس والتخصصات العلمية" },
];

let openingSequenceTriggered = false;
let initialWelcomeShown = false;

const IDLE_STUDY_BANTER: Array<{ who: "ni" | "na"; mood: NiMood; text: string }> = [
  { who: "ni", mood: "laugh", text: "دا تدرس بصمت؟ سولف وياي ترى أني أضحّك أحسن من الكتاب! 😂🔥" },
  { who: "na", mood: "cheer", text: "عفيه بالبطل! كل كلمة تحفظها تقربك خطوة للعالمية 🌟🙌" },
  { who: "ni", mood: "dance", text: "لا تتصفن هواي! اضغط علينا نتحشّش ونتعلم ⚡😎" },
  { who: "na", mood: "happy", text: "تذكّر تقرأ بصوت عالي! حتى لو غلطت إحنا هنا نصفكلك 🎙️💕" },
  { who: "ni", mood: "shout", text: "ألووو! شخبار الحماس؟ ترى حاط عيني على إجاباتك 👀📢" },
  { who: "na", mood: "laugh", text: "إذا حسيت بملل، تعال نلعب تحدي سريع ويا NI 😂🌷" },
];

export function NiCompanion() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { user, profile } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const isDevRef = useRef(isDev);
  isDevRef.current = isDev;
  const isHome = pathname === "/";
  const isDebug = useMemo(() => {
    const q = search || (typeof window !== "undefined" ? window.location.search : "");
    return new URLSearchParams(q).has("ni-debug");
  }, [search]);

  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const uiLang = prefs.uiLang || "ar";

  const [isOpen, setIsOpen] = useState(false);
  const [activePersona, setActivePersona] = useState<NiPersona>(() => readNiPersona());
  const [activeMode, setActiveMode] = useState<NiAssistantMode>("chat");
  const [isHidden, setIsHidden] = useState(() => readNiHidden());
  const [isMuted, setIsMuted] = useState(() => readNiMuted());
  const [mood, setMood] = useState<NiMood>("happy");
  const [naMood, setNaMood] = useState<NiMood>("wave");
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const [naBubbleText, setNaBubbleText] = useState<string | null>(null);
  const [celebrateBurst, setCelebrateBurst] = useState<number>(0);
  const [shoutBurst, setShoutBurst] = useState<number>(0);
  const [wrongHelpOffer, setWrongHelpOffer] = useState<boolean>(false);
  const [dustPuff, setDustPuff] = useState<DustPuff | null>(null);
  const [naDustPuff, setNaDustPuff] = useState<DustPuff | null>(null);
  const [debugSnap, setDebugSnap] = useState<NiBrainSnapshot | null>(null);
  const [isPeekingClip, setIsPeekingClip] = useState(false);
  const [isNaPeekingClip, setIsNaPeekingClip] = useState(false);
  const [duoOverlay, setDuoOverlay] = useState<DuoOverlayState>({
    rescueLink: null,
    hugPos: null,
    impactPos: null,
  });

  const [tabHidden, setTabHidden] = useState(() =>
    typeof document !== "undefined" ? document.hidden : false,
  );

  const [messages, setMessages] = useState<NiChatMessage[]>(() => readNiChatHistory());
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);

  // Guided Study Plan Wizard State
  const [savedPlan, setSavedPlan] = useState<NiStructuredPlan | null>(() => readSavedNiPlan());
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [planLevel, setPlanLevel] = useState<string>("");
  const [planType, setPlanType] = useState<string>("");
  const [planTime, setPlanTime] = useState<string>("");
  const [planFocus, setPlanFocus] = useState<string>(PLAN_FOCUS_OPTIONS[0].value);
  const [planNotes, setPlanNotes] = useState<string>("");
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [planError, setPlanError] = useState<string | null>(null);

  const moodResetTimerRef = useRef<number | null>(null);
  const naMoodResetTimerRef = useRef<number | null>(null);
  const bubbleTimerRef = useRef<number | null>(null);
  const naBubbleTimerRef = useRef<number | null>(null);
  const awayTimerRef = useRef<number | null>(null);
  const lastBubbleAtRef = useRef<number>(0);
  const lastNaBubbleAtRef = useRef<number>(0);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const [niFacing, setNiFacing] = useState<1 | -1>(1);
  const [naFacing, setNaFacing] = useState<1 | -1>(-1);
  const [niLook, setNiLook] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [naLook, setNaLook] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const actorRef = useRef<HTMLDivElement | null>(null);
  const naActorRef = useRef<HTMLDivElement | null>(null);
  const ni3dRef = useRef<HTMLDivElement | null>(null);
  const na3dRef = useRef<HTMLDivElement | null>(null);
  const brainRef = useRef<NiBrain | null>(null);
  const naBrainRef = useRef<NiBrain | null>(null);
  const duoRef = useRef<NiNaDuoDirector | null>(null);
  const dragRef = useRef({
    who: "ni" as NiPersona,
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    lastTs: 0,
    vx: 0,
    vy: 0,
    moved: false,
  });
  const lastTapRef = useRef<{ who: NiPersona; at: number }>({ who: "ni", at: 0 });

  const isHomeRef = useRef(isHome);
  isHomeRef.current = isHome;
  const isDebugRef = useRef(isDebug);
  isDebugRef.current = isDebug;
  const isPeekingRef = useRef(false);
  const isNaPeekingRef = useRef(false);

  // Strictly close any open Ni/Na modal if user navigates away from Home Screen
  useEffect(() => {
    if (!isHome) {
      setIsOpen(false);
      setBubbleText(null);
      setNaBubbleText(null);
    }
  }, [isHome]);

  const navVisible = hasBottomNav(pathname);

  const clearTimers = () => {
    if (moodResetTimerRef.current !== null) {
      window.clearTimeout(moodResetTimerRef.current);
      moodResetTimerRef.current = null;
    }
    if (naMoodResetTimerRef.current !== null) {
      window.clearTimeout(naMoodResetTimerRef.current);
      naMoodResetTimerRef.current = null;
    }
    if (bubbleTimerRef.current !== null) {
      window.clearTimeout(bubbleTimerRef.current);
      bubbleTimerRef.current = null;
    }
    if (naBubbleTimerRef.current !== null) {
      window.clearTimeout(naBubbleTimerRef.current);
      naBubbleTimerRef.current = null;
    }
    if (awayTimerRef.current !== null) {
      window.clearTimeout(awayTimerRef.current);
      awayTimerRef.current = null;
    }
  };

  useEffect(() => {
    setNiAudioMuted(isMuted);
  }, [isMuted]);

  const triggerCalmMood = useCallback((nextMood: NiMood, durationMs = 3400, nextNaMood?: NiMood) => {
    if (moodResetTimerRef.current !== null) {
      window.clearTimeout(moodResetTimerRef.current);
      moodResetTimerRef.current = null;
    }
    setMood(nextMood);
    if (nextMood !== "idle" && nextMood !== "think" && durationMs > 0) {
      moodResetTimerRef.current = window.setTimeout(() => {
        if (!isHomeRef.current) setMood("idle");
        moodResetTimerRef.current = null;
      }, durationMs);
    }

    if (nextNaMood) {
      if (naMoodResetTimerRef.current !== null) {
        window.clearTimeout(naMoodResetTimerRef.current);
        naMoodResetTimerRef.current = null;
      }
      setNaMood(nextNaMood);
      if (nextNaMood !== "idle" && nextNaMood !== "think" && durationMs > 0) {
        naMoodResetTimerRef.current = window.setTimeout(() => {
          if (!isHomeRef.current) setNaMood("idle");
          naMoodResetTimerRef.current = null;
        }, durationMs);
      }
    }
  }, []);

  const showBubble = useCallback(
    (text: string, opts?: { bypassCooldown?: boolean; durationMs?: number; offerHelp?: boolean }) => {
      if (isMuted || isHidden) return;
      const now = Date.now();
      if (!opts?.bypassCooldown && now - lastBubbleAtRef.current < 3_000) {
        return;
      }
      lastBubbleAtRef.current = now;
      setBubbleText(text);
      setWrongHelpOffer(Boolean(opts?.offerHelp));
      if (bubbleTimerRef.current !== null) {
        window.clearTimeout(bubbleTimerRef.current);
      }
      bubbleTimerRef.current = window.setTimeout(() => {
        setBubbleText(null);
        setWrongHelpOffer(false);
        bubbleTimerRef.current = null;
      }, opts?.durationMs ?? 3800);
    },
    [isMuted, isHidden],
  );

  const showNaBubble = useCallback(
    (text: string, opts?: { bypassCooldown?: boolean; durationMs?: number }) => {
      if (isMuted || isHidden) return;
      const now = Date.now();
      if (!opts?.bypassCooldown && now - lastNaBubbleAtRef.current < 3_000) {
        return;
      }
      lastNaBubbleAtRef.current = now;
      setNaBubbleText(text);
      if (naBubbleTimerRef.current !== null) {
        window.clearTimeout(naBubbleTimerRef.current);
      }
      naBubbleTimerRef.current = window.setTimeout(() => {
        setNaBubbleText(null);
        naBubbleTimerRef.current = null;
      }, opts?.durationMs ?? 3800);
    },
    [isMuted, isHidden],
  );

  const showBubbleRef = useRef(showBubble);
  showBubbleRef.current = showBubble;
  const showNaBubbleRef = useRef(showNaBubble);
  showNaBubbleRef.current = showNaBubble;

  const spawnDust = useCallback((x: number, y: number) => {
    const id = Date.now() + Math.random();
    setDustPuff({ id, x, y });
    window.setTimeout(() => {
      setDustPuff((curr) => (curr && curr.id === id ? null : curr));
    }, 380);
  }, []);

  const spawnNaDust = useCallback((x: number, y: number) => {
    const id = Date.now() + Math.random();
    setNaDustPuff({ id, x, y });
    window.setTimeout(() => {
      setNaDustPuff((curr) => (curr && curr.id === id ? null : curr));
    }, 380);
  }, []);

  useEffect(() => {
    const unsubVis = subscribeNiVisibility((hidden) => {
      setIsHidden(hidden);
      if (hidden) {
        setBubbleText(null);
        setNaBubbleText(null);
      }
    });
    const onVis = () => {
      const hidden = document.hidden;
      setTabHidden(hidden);
      if (hidden) touchLastSeen();
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      unsubVis();
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  useEffect(() => {
    return subscribeNiOpen((mode, persona) => {
      if (!isDevRef.current) {
        toast.info("المحادثة مع نا وني ستتوفر قريباً");
        return;
      }
      if (mode) setActiveMode(mode);
      if (persona) {
        setActivePersona(persona);
        writeNiPersona(persona);
      }
      setBubbleText(null);
      setNaBubbleText(null);
      triggerCalmMood("happy", 1600, "happy");
      setIsOpen(true);
    });
  }, [triggerCalmMood]);

  useEffect(() => {
    if (isHidden) return;
    const presence = checkPresenceOnOpen(lang);
    const firstName = profile?.name?.trim()?.split(/\s+/)[0] || "";
    const callName = firstName ? `يا ${firstName}` : "يا بطل";

    if (!initialWelcomeShown) {
      initialWelcomeShown = true;
      if (!isHomeRef.current) triggerCalmMood("wave", 5200, "cheer");

      if (presence === "away") {
        showBubble(`وينك مختفي ${callName}؟ مشتاقينلك! 👀🔥`, {
          bypassCooldown: true,
          durationMs: 5200,
        });
        showNaBubble("هلا بعودتك! يلا اليوم نعوض ونحرق المراحل 🌸💪", {
          bypassCooldown: true,
          durationMs: 5200,
        });
      } else if (presence === "streak7") {
        showBubble(`وحش ${callName}! ٧ أيام متواصلة بدون انقطاع! 🔥🎉`, {
          bypassCooldown: true,
          durationMs: 5200,
        });
        showNaBubble("أسطورة والله! فخورين بيك حيل 🌟💕", {
          bypassCooldown: true,
          durationMs: 5200,
        });
      } else {
        const niWelcomes = [
          `هلو ${callName}! منوّر التطبيق، جاهز نكسر اللغة؟ 👋🔥`,
          `يا هلا ${callName}! اليوم يوم الحماس والضحك 😂✨`,
          `أهلاً ${callName}! شد حيلك إحنا مراقبيك اليوم 👀🔥`,
        ];
        const naWelcomes = [
          "هلا بيك! نورتنا والله يا وردة 🌸💕",
          "أهلاً وسهلاً! يلا نبدي بطاقة عالية ✨🌷",
          "صباحو لو مسائو! أني وNI حاضرين للدعم 💖🚀",
        ];
        showBubble(niWelcomes[Math.floor(Math.random() * niWelcomes.length)], {
          bypassCooldown: true,
          durationMs: 5200,
        });
        showNaBubble(naWelcomes[Math.floor(Math.random() * naWelcomes.length)], {
          bypassCooldown: true,
          durationMs: 5200,
        });
      }
    }

    return () => {
      touchLastSeen();
      clearTimers();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Lively ambient banter on non-home pages so NI & NA feel playful & expressive
  useEffect(() => {
    if (isHome || isHidden || isMuted || isOpen || tabHidden) return;
    const id = window.setInterval(() => {
      const line = IDLE_STUDY_BANTER[Math.floor(Math.random() * IDLE_STUDY_BANTER.length)];
      if (line.who === "na") {
        triggerCalmMood("happy", 3400, line.mood);
        showNaBubble(line.text, { durationMs: 4200 });
      } else {
        triggerCalmMood(line.mood, 3400, "happy");
        showBubble(line.text, { durationMs: 4200 });
      }
    }, 18_000);
    return () => window.clearInterval(id);
  }, [isHome, isHidden, isMuted, isOpen, tabHidden, showBubble, showNaBubble, triggerCalmMood]);

  const triggerCelebrateBurst = useCallback(() => {
    const id = Date.now() + Math.random();
    setCelebrateBurst(id);
    window.setTimeout(() => {
      setCelebrateBurst((curr) => (curr === id ? 0 : curr));
    }, 2200);
  }, []);

  const triggerShoutBurst = useCallback(() => {
    const id = Date.now() + Math.random();
    setShoutBurst(id);
    window.setTimeout(() => {
      setShoutBurst((curr) => (curr === id ? 0 : curr));
    }, 1400);
  }, []);

  useEffect(() => {
    return subscribeNiEvents(({ type, label, wrongStreak = 0, correctStreak = 0 }) => {
      if (isHidden) return;
      const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
      const cleanLabel = label && label.trim().length > 0 && label.trim().length <= 24 ? label.trim() : "";

      const triggerCelebMsg = (niMsg: string, naMsg?: string, duration = 3800) => {
        if (!isMuted) playNiCheerSfx(Math.max(5, correctStreak));
        if (isHomeRef.current && brainRef.current) {
          duoRef.current?.interrupt();
          brainRef.current.triggerCelebration(niMsg);
          if (naMsg && naBrainRef.current) {
            naBrainRef.current.triggerCelebration(naMsg);
          }
        } else {
          triggerCalmMood("cheer", duration, "highfive");
          showBubble(niMsg, { bypassCooldown: true, durationMs: duration });
          if (naMsg) showNaBubble(naMsg, { bypassCooldown: true, durationMs: duration });
        }
        triggerCelebrateBurst();
      };

      if (type === "word_mastered") {
        const msg = cleanLabel
          ? pick([
              `هوووهووو! «${cleanLabel}» صارت بجيبك للأبد 🔥🎉`,
              `عااااشت إيدك!! أتقنت «${cleanLabel}» يا وحش 🌟📢`,
              `برافووو! «${cleanLabel}» انطبعت براسك 🚀✨`,
            ])
          : pick([
              "هوووهووو! كلمة جديدة انضافت لرصيدك 🔥🎉",
              "عااااشت إيدك!! مستواك دا يطير فوك 🌟🚀",
              "كفووو بطل! استمر على هالحماس 👏🔥",
            ]);
        triggerCelebMsg(msg, "أقوى بطل والله! كلّش فخورة بيك 🌸🥳", 3600);
      } else if (type === "progress_step") {
        const msg = cleanLabel || "عاشت إيدك! تقدّم يجنّن اليوم 🔥✨";
        if (!isMuted) playNiCheerSfx(2);
        if (isHomeRef.current && brainRef.current) {
          brainRef.current.triggerCelebration(msg);
        } else {
          triggerCalmMood("celebrate", 3000, "happy");
          showBubble(msg, { bypassCooldown: true });
        }
      } else if (type === "correct") {
        setWrongHelpOffer(false);
        if (!isMuted) playNiCheerSfx(correctStreak);

        if (correctStreak >= 5) {
          const niShout = pick([
            `يا ساااااتر!! ${correctStreak} صح ورا بعض؟! إنت أسطورة رسمية 👑🔥📢`,
            `هوووهووو!! ${correctStreak} على التوالي بلا ولا غلطة! وحش الميدان 🏆🚀`,
          ]);
          const naCheer = pick([
            "هلهووولة للبطل!! الكل يصفكلك اليوم 🎉🥳✨",
            "ولك عفية عفية!! ماكو شي يوكف بوجهك 🌟💖",
          ]);
          if (isHomeRef.current && brainRef.current) {
            duoRef.current?.interrupt();
            brainRef.current.triggerCelebration(niShout);
            naBrainRef.current?.triggerCelebration(naCheer);
          } else {
            triggerCalmMood("cheer", 3800, "highfive");
            showBubble(niShout, { bypassCooldown: true, durationMs: 3800 });
            showNaBubble(naCheer, { bypassCooldown: true, durationMs: 3800 });
          }
          triggerCelebrateBurst();
        } else if (correctStreak >= 3) {
          const niCheer = pick([
            `هوووهووو ${correctStreak} صح بالتمام! نار وشرار 🔥🎉`,
            `ولك عاااش!! هاتريك أسطوري (${correctStreak} صح) 🚀👏`,
          ]);
          const naCheer = pick([
            "عفيه هيج الحجي! كمل كمل يا وحش 🌟💕",
            "تجنّن!! لسانك وعقلك صايرين طيارة ✨🥳",
          ]);
          triggerCalmMood("cheer", 3200, "dance");
          showBubble(niCheer, { bypassCooldown: true, durationMs: 3200 });
          showNaBubble(naCheer, { bypassCooldown: true, durationMs: 3200 });
          triggerCelebrateBurst();
        } else {
          triggerCalmMood("celebrate", 2600, "happy");
          if (correctStreak === 2 || Math.random() < 0.72) {
            const praise = pick([
              "عاشت إيدك يا وحش! 🔥",
              "مضبوطة مية بالمية! 👌✨",
              "إي هيج الحجي! كفو عليك 🚀",
              "والله ذيب! كمل كمل 💪😂",
              "تجنّن! ضربة معلم 🎯🎉",
            ]);
            if (Math.random() < 0.45) {
              showNaBubble(praise, { durationMs: 2800 });
            } else {
              showBubble(praise, { durationMs: 2800 });
            }
          }
        }
      } else if (type === "wrong") {
        const ws = Math.max(1, wrongStreak);
        if (!isMuted) playNiShoutScoldSfx(ws);
        triggerShoutBurst();

        if (ws >= 4) {
          const niYell = pick([
            `ألوووو الطوارئ؟! ${ws} غلطات ورا بعض؟! أصحى يا بطل جبت الميكروفون 🚨📢😂`,
            `ولك لااااا!! ${ws} مرات تغلط؟! تعال أكعدك وأشرحلكياها بمزاج 📢🔥😂`,
          ]);
          const naDrama = pick([
            `يمههه ${ws} غلطات?! لحكيله NI رح يطك عقله! تعال نشرحهالك سوا 😱📢`,
            "حبيبي وقف ثانية! اضغط «اشرحلي الحل» وأني وNI نفهمكياها بثواني 💡🌸",
          ]);
          if (isHomeRef.current && brainRef.current) {
            duoRef.current?.interrupt();
            brainRef.current.triggerDramaShout(4, niYell);
            naBrainRef.current?.triggerDramaShout(4, naDrama);
          } else {
            triggerCalmMood("scold", 4500, "dramatic");
            showBubble(niYell, { bypassCooldown: true, durationMs: 5200, offerHelp: true });
            showNaBubble(naDrama, { bypassCooldown: true, durationMs: 5200 });
          }
        } else if (ws === 3) {
          const niYell = pick([
            "لااااا عااااد!! ٣ غلطات ورا بعض؟! أصحى يا معوّد ركّز بالسؤال 📢🔥😂",
            "ولك ٣ غلطات عالتوالي!! شغّلنا الميكروفون يا ناااس أصحى 📢🚨",
          ]);
          const naYell = pick([
            "يمه لا تغلط الرابعة! خذ نفس واقرأ الاختيارات زين 😱📢",
            "هوووب هوووب! NI صاح بالميكروفون، ركّز شوية إنت تكدر تجيبها 💪📢",
          ]);
          if (isHomeRef.current && brainRef.current) {
            duoRef.current?.interrupt();
            brainRef.current.triggerDramaShout(3, niYell);
            naBrainRef.current?.triggerDramaShout(3, naYell);
          } else {
            triggerCalmMood("scold", 4000, "shout");
            showBubble(niYell, { bypassCooldown: true, durationMs: 4400, offerHelp: true });
            showNaBubble(naYell, { bypassCooldown: true, durationMs: 4400 });
          }
        } else if (ws === 2) {
          const niWarn = pick([
            "ولك ثااانية؟! رح أشغّل الميكروفون إذا عدتها 📢😤",
            "أوكف أوكف غلطتين ورا بعض! شبيك متسرع؟ 👀📢",
          ]);
          const naWarn = pick([
            "دير بالك يا بطل، هاي الثانية! اقرأ زين قبل لا تضغط 😅⚡",
            "همم انتبه! NI بدأ يعصب عالميكروفون 😂🌸",
          ]);
          if (isHomeRef.current && brainRef.current) {
            duoRef.current?.interrupt();
            brainRef.current.triggerDramaShout(2, niWarn);
            naBrainRef.current?.triggerDramaShout(2, naWarn);
          } else {
            triggerCalmMood("shout", 3400, "dramatic");
            showBubble(niWarn, { bypassCooldown: true, durationMs: 3600 });
            showNaBubble(naWarn, { bypassCooldown: true, durationMs: 3600 });
          }
        } else {
          if (isHomeRef.current && brainRef.current) {
            brainRef.current.triggerDramaShout(1);
          } else {
            triggerCalmMood("laugh", 2800, "dramatic");
          }
          if (Math.random() < 0.42) {
            showNaBubble(
              pick([
                "أوبس! فلتت منك هاي 😂 ركّز وحاول بعد مرة 🌸",
                "لا تستعجل يا بطل، إنت تعرفها! 💡",
              ]),
              { bypassCooldown: true, durationMs: 3200 },
            );
          } else {
            showBubble(
              pick([
                "لاااا ولك شنو هالغلط 😂 ركّز عفية وصحّحها!",
                "هاهاها وكعت بالفخ! 👀 عيدها بسرعة!",
                "يمعود هاي سهلة! شد حيلك وجرب مرة ثانية 🔥",
              ]),
              { bypassCooldown: true, durationMs: 3200 },
            );
          }
        }
      } else if (type === "stage_complete") {
        const msg = cleanLabel
          ? `ألف مبرووووك!! خلّصت ${cleanLabel} بالضربة القاضية 🔥🎉`
          : pick([
              "هوووهووو!! خلّصت المرحلة بنجاح أسطوري 🔥🎉",
              "ألف مبروووك الإنجاز!! مستواك صار نار 🌟📢",
              "وحش رسمي!! الكل يصفكلك اليوم 🏆🔥",
            ]);
        triggerCelebMsg(msg, "مبروووك يا بطل! هسة نحتفل أنا وNI 🥳💖", 4400);
      } else if (type === "streak_7") {
        triggerCelebMsg(
          "٧ أيام متواصلة؟! إنت ملك الاستمرارية 👑🔥🎉",
          "أقوى التزام بالتطبيق والله!! فخورين بيك حيل 🌟🥳",
          4400,
        );
      }
    });
  }, [
    isHidden,
    isMuted,
    showBubble,
    showNaBubble,
    triggerCalmMood,
    triggerCelebrateBurst,
    triggerShoutBurst,
  ]);

  useEffect(() => {
    if (!isHome || isHidden || isOpen || tabHidden) {
      brainRef.current = null;
      naBrainRef.current = null;
      duoRef.current = null;
      setDuoOverlay({ rescueLink: null, hugPos: null, impactPos: null });
      return;
    }

    // Lively Pixar-Style 3D Depth-Scale + True 3D Full-Body Turn + Choreographed Duo Skits Engine
    let cachedVw = typeof window !== "undefined" ? window.innerWidth : 390;
    let cachedVh = typeof window !== "undefined" ? window.innerHeight : 844;
    const vw = () => cachedVw;
    const vh = () => cachedVh;
    const onViewportResize = () => {
      cachedVw = window.innerWidth || 390;
      cachedVh = window.innerHeight || 844;
    };
    window.addEventListener("resize", onViewportResize, { passive: true });
    const minYBound = () => Math.max(130, vh() * 0.16);
    const maxYBound = () => Math.max(240, vh() - 118);

    interface ActorPhys {
      x: number;
      y: number;
      targetX: number;
      targetY: number;
      vx: number;
      vy: number;
      jumpZ: number; // height off ground (positive = upright leap in air)
      vz: number;
      zDepth: number; // 3D depth scale (0.60 = deep inside app, 1.0 = normal, 1.14 = close foreground!)
      targetZDepth: number;
      turnY: number; // smooth 3D Y-axis full-body turn angle in degrees (0 = right, 180 = left, +360 = full pirouette!)
      targetTurnY: number;
      sx: number; // squash-and-stretch X
      sy: number; // squash-and-stretch Y
      tilt: number; // subtle upright body lean (-12..12 deg ONLY — NEVER upside-down!)
      dragging: boolean;
      flung: boolean;
      facing: 1 | -1;
      mood: NiMood;
      lockedUntil: number;
    }

    const startX = Math.max(52, Math.min(vw() - 125, vw() * 0.24));
    const startY = Math.max(minYBound(), Math.min(maxYBound(), vh() * 0.62));

    const niPos: ActorPhys = {
      x: startX,
      y: startY,
      targetX: startX + 18,
      targetY: startY,
      vx: 0,
      vy: 0,
      jumpZ: 0,
      vz: 0,
      zDepth: 1,
      targetZDepth: 1,
      turnY: 0,
      targetTurnY: 0,
      sx: 1,
      sy: 1,
      tilt: 0,
      dragging: false,
      flung: false,
      facing: 1,
      mood: "wave",
      lockedUntil: 0,
    };

    const naPos: ActorPhys = {
      x: Math.min(vw() - 52, startX + 62),
      y: startY,
      targetX: Math.min(vw() - 52, startX + 76),
      targetY: startY,
      vx: 0,
      vy: 0,
      jumpZ: 0,
      vz: 0,
      zDepth: 1,
      targetZDepth: 1,
      turnY: -20,
      targetTurnY: -20,
      sx: 1,
      sy: 1,
      tilt: 0,
      dragging: false,
      flung: false,
      facing: -1,
      mood: "happy",
      lockedUntil: 0,
    };

    const setActorMood = (who: NiPersona, next: NiMood, lockMs = 0) => {
      const a = who === "ni" ? niPos : naPos;
      if (a.mood !== next) {
        a.mood = next;
        if (who === "ni") setMood(next);
        else setNaMood(next);
      }
      if (lockMs > 0) {
        a.lockedUntil = Math.max(a.lockedUntil, performance.now() + lockMs);
      }
    };

    const setActorFacing = (who: NiPersona, dir: 1 | -1) => {
      const a = who === "ni" ? niPos : naPos;
      if (a.facing !== dir) {
        a.facing = dir;
        // Turn whole 3D body smoothly to a sculpted 3/4 facing angle (+22° right, -22° left)
        const baseLoops = Math.round(a.targetTurnY / 360) * 360;
        a.targetTurnY = baseLoops + (dir === 1 ? 22 : -22);
        if (who === "ni") setNiFacing(dir);
        else setNaFacing(dir);
      }
    };

    const triggerJump = (a: ActorPhys, power = 320, doPirouette = false) => {
      a.vz = Math.max(a.vz, power);
      a.sx = 0.85;
      a.sy = 1.18;
      if (doPirouette) {
        // Silky upright 360° 3D full-body pirouette around vertical Y-axis!
        a.targetTurnY += a.facing * 360;
      }
    };

    const timers: number[] = [];
    const schedule = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timers.push(id);
      return id;
    };
    const clearSkitTimers = () => {
      while (timers.length > 0) {
        const id = timers.pop();
        if (id !== undefined) window.clearTimeout(id);
      }
    };

    let skitIndex = 0;
    let nextSkitAt = performance.now() + 2400;
    let pointerPos = { x: vw() * 0.5, y: vh() * 0.45, activeAt: 0 };
    let stuntCycle = 0;

    // 16 Rich, Varied, Natural-Pace Choreographed 3D Duo Skits (More Variety, Calm Lifelike Tempo!)
    const runNextSkit = (now: number) => {
      if (niPos.dragging || naPos.dragging || niPos.flung || naPos.flung) {
        nextSkitAt = now + 2800;
        return;
      }

      const w = vw();
      const h = vh();
      const padX = 54;
      const minY = minYBound();
      const maxY = maxYBound();
      const midY = Math.max(minY + 30, Math.min(maxY - 20, h * (0.54 + Math.random() * 0.25)));
      const skitType = skitIndex % 16;
      skitIndex += 1;

      if (skitType === 0) {
        // SKIT 1: 3D Deep-Dive Inside the App & Calm Joyful Comeback!
        const deepX = w * (0.34 + Math.random() * 0.32);
        const deepY = Math.max(minY + 20, h * 0.36);
        niPos.targetX = deepX - 28;
        niPos.targetY = deepY;
        naPos.targetX = deepX + 28;
        naPos.targetY = deepY;
        niPos.targetZDepth = 0.62;
        naPos.targetZDepth = 0.62;
        setActorMood("ni", "run", 1700);
        setActorMood("na", "run", 1700);
        triggerJump(niPos, 200);
        triggerJump(naPos, 220);

        schedule(() => {
          setActorMood("ni", "peek", 1400);
          setActorMood("na", "wave", 1400);
        }, 1800);

        schedule(() => {
          const nearX = Math.max(padX + 40, Math.min(w - padX - 40, w * (0.28 + Math.random() * 0.44)));
          niPos.targetX = nearX - 32;
          niPos.targetY = midY;
          naPos.targetX = nearX + 32;
          naPos.targetY = midY;
          niPos.targetZDepth = 1.08;
          naPos.targetZDepth = 1.08;
          setActorMood("ni", "run", 1300);
          setActorMood("na", "run", 1300);
          triggerJump(niPos, 240, true);
          triggerJump(naPos, 240, true);
        }, 3250);

        schedule(() => {
          niPos.targetZDepth = 1;
          naPos.targetZDepth = 1;
          setActorFacing("ni", 1);
          setActorFacing("na", -1);
          setActorMood("ni", "laugh", 1700);
          setActorMood("na", "laugh", 1700);
        }, 4650);

        nextSkitAt = now + 7800;
      } else if (skitType === 1) {
        // SKIT 2: Groovy Sync Dance Party + Graceful 3D Pirouette!
        const centerX = Math.max(padX + 40, Math.min(w - padX - 40, w * (0.28 + Math.random() * 0.44)));
        niPos.targetX = centerX - 34;
        niPos.targetY = midY;
        naPos.targetX = centerX + 34;
        naPos.targetY = midY;
        niPos.targetZDepth = 1.04;
        naPos.targetZDepth = 1.04;
        setActorMood("ni", "walk", 1050);
        setActorMood("na", "walk", 1050);

        schedule(() => {
          setActorFacing("ni", 1);
          setActorFacing("na", -1);
          setActorMood("ni", "dance", 3400);
          setActorMood("na", "dance", 3400);
          triggerJump(niPos, 190);
          triggerJump(naPos, 190);
        }, 1150);

        schedule(() => {
          triggerJump(niPos, 300, true);
          triggerJump(naPos, 300, true);
          setActorMood("ni", "cheer", 1500);
          setActorMood("na", "cheer", 1500);
          niPos.targetZDepth = 1;
          naPos.targetZDepth = 1;
        }, 4550);

        nextSkitAt = now + 7600;
      } else if (skitType === 2) {
        // SKIT 3: Hide-and-Seek in 3D Depth!
        const hider: NiPersona = Math.random() < 0.5 ? "na" : "ni";
        const seeker: NiPersona = hider === "na" ? "ni" : "na";
        const hiderPos = hider === "ni" ? niPos : naPos;
        const seekerPos = seeker === "ni" ? niPos : naPos;

        hiderPos.targetX = Math.max(padX + 30, Math.min(w - padX - 30, w * (0.22 + Math.random() * 0.56)));
        hiderPos.targetY = Math.max(minY + 18, h * 0.34);
        hiderPos.targetZDepth = 0.58;
        setActorMood(hider, "run", 1500);

        seekerPos.targetX = w * 0.5;
        seekerPos.targetY = midY;
        seekerPos.targetZDepth = 1.04;
        setActorMood(seeker, "look", 2600);

        schedule(() => {
          setActorFacing(seeker, -seekerPos.facing as 1 | -1);
          setActorMood(seeker, "think", 1200);
          setActorMood(hider, "peek", 1400);
        }, 1600);

        schedule(() => {
          // Surprise pop-out right up to the seeker!
          hiderPos.targetX = Math.max(padX + 20, Math.min(w - padX - 20, seekerPos.x + 48));
          hiderPos.targetY = seekerPos.y;
          hiderPos.targetZDepth = 1.06;
          triggerJump(hiderPos, 280, true);
          setActorMood(hider, "laugh", 1800);
          triggerJump(seekerPos, 240);
          setActorMood(seeker, "celebrate", 1800);
        }, 3100);

        schedule(() => {
          hiderPos.targetZDepth = 1;
          seekerPos.targetZDepth = 1;
        }, 4900);

        nextSkitAt = now + 7400;
      } else if (skitType === 3) {
        // SKIT 4: Cozy Sit & Chat Together!
        const benchX = Math.max(padX + 45, Math.min(w - padX - 45, w * (0.3 + Math.random() * 0.4)));
        const benchY = Math.min(maxY - 12, h * 0.78);
        niPos.targetX = benchX - 28;
        niPos.targetY = benchY;
        naPos.targetX = benchX + 28;
        naPos.targetY = benchY;
        niPos.targetZDepth = 1;
        naPos.targetZDepth = 1;
        setActorMood("ni", "walk", 1100);
        setActorMood("na", "walk", 1100);

        schedule(() => {
          setActorFacing("ni", 1);
          setActorFacing("na", -1);
          setActorMood("ni", "sit", 3600);
          setActorMood("na", "sit", 3600);
        }, 1200);

        schedule(() => {
          setActorMood("ni", "happy", 1500);
          setActorMood("na", "wave", 1500);
          triggerJump(niPos, 150);
          triggerJump(naPos, 150);
        }, 4800);

        nextSkitAt = now + 7600;
      } else if (skitType === 4) {
        // SKIT 5: Upright Mid-Air High-Five!
        const centerX = w * 0.5;
        niPos.targetX = Math.max(padX, centerX - 108);
        naPos.targetX = Math.min(w - padX, centerX + 108);
        niPos.targetY = midY;
        naPos.targetY = midY;
        niPos.targetZDepth = 1;
        naPos.targetZDepth = 1;
        setActorMood("ni", "walk", 1050);
        setActorMood("na", "walk", 1050);

        schedule(() => {
          niPos.targetX = centerX - 24;
          naPos.targetX = centerX + 24;
          setActorFacing("ni", 1);
          setActorFacing("na", -1);
          setActorMood("ni", "run", 800);
          setActorMood("na", "run", 800);
        }, 1100);

        schedule(() => {
          triggerJump(niPos, 390);
          triggerJump(naPos, 390);
          setActorMood("ni", "highfive", 1800);
          setActorMood("na", "highfive", 1800);
        }, 1900);

        schedule(() => {
          setActorMood("ni", "celebrate", 1600);
          setActorMood("na", "celebrate", 1600);
          triggerJump(niPos, 210);
          triggerJump(naPos, 210);
        }, 3650);

        nextSkitAt = now + 7400;
      } else if (skitType === 5) {
        // SKIT 6: Curious Glass Inspection (Walk up close to inspect user!)
        const viewX = w * 0.5;
        const viewY = Math.min(maxY - 16, h * 0.66);
        niPos.targetX = viewX - 36;
        niPos.targetY = viewY;
        naPos.targetX = viewX + 36;
        naPos.targetY = viewY;
        niPos.targetZDepth = 1.16;
        naPos.targetZDepth = 1.16;
        setActorMood("ni", "walk", 1200);
        setActorMood("na", "walk", 1200);

        schedule(() => {
          setActorMood("ni", "peek", 2200);
          setActorMood("na", "look", 2200);
        }, 1300);

        schedule(() => {
          setActorMood("ni", "wave", 1700);
          setActorMood("na", "laugh", 1700);
          triggerJump(niPos, 170);
          triggerJump(naPos, 180);
        }, 3550);

        schedule(() => {
          niPos.targetZDepth = 1;
          naPos.targetZDepth = 1;
        }, 5300);

        nextSkitAt = now + 7400;
      } else if (skitType === 6) {
        // SKIT 7: Hat & Long-Hair Flair Show-Off (Ni fixes hat, Na does graceful slow 3D twirl!)
        const stageX = Math.max(padX + 46, Math.min(w - padX - 46, w * 0.5));
        niPos.targetX = stageX - 34;
        niPos.targetY = midY;
        naPos.targetX = stageX + 34;
        naPos.targetY = midY;
        niPos.targetZDepth = 1.05;
        naPos.targetZDepth = 1.05;

        schedule(() => {
          setActorMood("ni", "fixhat", 2200);
          setActorMood("na", "happy", 1000);
        }, 700);

        schedule(() => {
          // Na gracefully turns 360° in 3D showing off her flowing lower-back hair!
          naPos.targetTurnY += 360;
          setActorMood("na", "dance", 2400);
          setActorMood("ni", "cheer", 2200);
          triggerJump(naPos, 230);
        }, 1800);

        schedule(() => {
          niPos.targetZDepth = 1;
          naPos.targetZDepth = 1;
        }, 4500);

        nextSkitAt = now + 7000;
      } else if (skitType === 7) {
        // SKIT 8: 3D Oval Tag & Chase (Loops deep into the background & returns forward!)
        const goRight = niPos.x < w * 0.5;
        const farX = goRight ? w - padX - 24 : padX + 24;
        niPos.targetX = farX;
        niPos.targetY = Math.max(minY + 20, h * 0.44);
        niPos.targetZDepth = 0.72;
        setActorMood("ni", "run", 1700);
        triggerJump(niPos, 210);

        schedule(() => {
          naPos.targetX = goRight ? Math.max(padX, farX - 58) : Math.min(w - padX, farX + 58);
          naPos.targetY = Math.max(minY + 20, h * 0.44);
          naPos.targetZDepth = 0.74;
          setActorMood("na", "run", 1700);
          triggerJump(naPos, 210);
        }, 300);

        schedule(() => {
          niPos.targetX = w * 0.5 - 32;
          niPos.targetY = midY;
          niPos.targetZDepth = 1.06;
          naPos.targetX = w * 0.5 + 32;
          naPos.targetY = midY;
          naPos.targetZDepth = 1.06;
          setActorMood("ni", "run", 1400);
          setActorMood("na", "run", 1400);
        }, 2000);

        schedule(() => {
          niPos.targetZDepth = 1;
          naPos.targetZDepth = 1;
          setActorFacing("ni", 1);
          setActorFacing("na", -1);
          setActorMood("ni", "laugh", 1700);
          setActorMood("na", "laugh", 1700);
          triggerJump(niPos, 200, true);
          triggerJump(naPos, 200, true);
        }, 3500);

        nextSkitAt = now + 7400;
      } else if (skitType === 8) {
        // SKIT 9: Cozy Morning Stretch & Happy Sway!
        niPos.targetZDepth = 1.02;
        naPos.targetZDepth = 1.02;
        setActorMood("ni", "stretch", 2600);
        setActorMood("na", "stretch", 2600);

        schedule(() => {
          setActorMood("ni", "happy", 1800);
          setActorMood("na", "happy", 1800);
          triggerJump(niPos, 160);
          triggerJump(naPos, 160);
          niPos.targetZDepth = 1;
          naPos.targetZDepth = 1;
        }, 2700);

        nextSkitAt = now + 6200;
      } else if (skitType === 9) {
        // SKIT 10: Stylish Backward Moonwalk Glide!
        const startLeft = niPos.x < w * 0.5;
        const destX = startLeft ? Math.min(w - padX - 64, w * 0.72) : Math.max(padX + 20, w * 0.22);
        niPos.targetX = destX;
        naPos.targetX = Math.min(w - padX, destX + 52);
        niPos.targetY = midY;
        naPos.targetY = midY;
        setActorMood("ni", "dance", 2500);
        setActorMood("na", "dance", 2500);

        schedule(() => {
          // Graceful 3D full-body spin stop pose!
          niPos.targetTurnY += 360;
          naPos.targetTurnY -= 360;
          setActorMood("ni", "celebrate", 1600);
          setActorMood("na", "celebrate", 1600);
        }, 2550);

        nextSkitAt = now + 6600;
      } else if (skitType === 10) {
        // SKIT 11: Close-Up Foreground Wave + Background Dance!
        const closer: NiPersona = Math.random() < 0.5 ? "ni" : "na";
        const backer: NiPersona = closer === "ni" ? "na" : "ni";
        const closerPos = closer === "ni" ? niPos : naPos;
        const backerPos = backer === "ni" ? niPos : naPos;

        closerPos.targetX = Math.max(padX + 30, Math.min(w - padX - 30, w * 0.5));
        closerPos.targetY = Math.min(maxY, h * 0.72);
        closerPos.targetZDepth = 1.14;

        backerPos.targetX = Math.max(padX + 20, Math.min(w - padX - 20, w * 0.25));
        backerPos.targetY = Math.max(minY + 25, h * 0.42);
        backerPos.targetZDepth = 0.68;

        setActorMood(closer, "wave", 2800);
        setActorMood(backer, "dance", 3200);
        triggerJump(closerPos, 200);

        schedule(() => {
          closerPos.targetZDepth = 1;
          backerPos.targetZDepth = 1;
          backerPos.targetX = Math.min(w - padX, closerPos.targetX + 54);
          backerPos.targetY = closerPos.targetY;
          setActorMood(backer, "walk", 1300);
        }, 3200);

        nextSkitAt = now + 7000;
      } else if (skitType === 11) {
        // SKIT 12: Mirror Mime Game (Copy each other's moves face-to-face!)
        const cx = Math.max(padX + 46, Math.min(w - padX - 46, w * 0.5));
        niPos.targetX = cx - 32;
        naPos.targetX = cx + 32;
        niPos.targetY = midY;
        naPos.targetY = midY;
        setActorMood("ni", "walk", 900);
        setActorMood("na", "walk", 900);

        schedule(() => {
          setActorFacing("ni", 1);
          setActorFacing("na", -1);
          setActorMood("ni", "wave", 1000);
          schedule(() => setActorMood("na", "wave", 1000), 260);
        }, 1000);

        schedule(() => {
          triggerJump(niPos, 250);
          setActorMood("ni", "happy", 1000);
          schedule(() => {
            triggerJump(naPos, 250);
            setActorMood("na", "happy", 1000);
          }, 280);
        }, 2350);

        schedule(() => {
          niPos.targetTurnY += 360;
          naPos.targetTurnY -= 360;
          setActorMood("ni", "laugh", 1500);
          setActorMood("na", "laugh", 1500);
        }, 3800);

        nextSkitAt = now + 7200;
      } else if (skitType === 12) {
        // SKIT 13: Playful Tease & Gentle Comforting Hug!
        const anchorX = Math.max(padX + 55, Math.min(w - padX - 55, naPos.x));
        naPos.targetX = anchorX;
        naPos.targetY = midY;
        niPos.targetX = anchorX - 48;
        niPos.targetY = midY;
        niPos.targetZDepth = 1;
        naPos.targetZDepth = 1;
        setActorMood("ni", "peek", 1100);

        schedule(() => {
          setActorFacing("ni", 1);
          setActorFacing("na", -1);
          setActorMood("ni", "squabble", 1050);
          setActorMood("na", "dramatic", 1050);
          triggerJump(niPos, 170);
          triggerJump(naPos, 190);
        }, 1150);

        schedule(() => {
          niPos.vx = -165;
          niPos.targetX = Math.max(padX, anchorX - 104);
          triggerJump(niPos, 250, true);
          setActorMood("ni", "dizzy", 1900);
          setActorMood("na", "laugh", 1700);
          triggerJump(naPos, 160);
        }, 2250);

        schedule(() => {
          naPos.targetX = Math.min(w - padX, niPos.targetX + 46);
          setActorMood("na", "hug", 2100);
          setActorMood("ni", "shy", 2100);
          triggerJump(naPos, 140);
        }, 4200);

        nextSkitAt = now + 7900;
      } else if (skitType === 13) {
        // SKIT 14: Synchronized Proud March Parade!
        const goRight = niPos.x < w * 0.5;
        const endX = goRight ? w - padX - 74 : padX + 20;
        niPos.targetX = endX;
        naPos.targetX = endX + 48;
        niPos.targetY = midY;
        naPos.targetY = midY;
        niPos.targetZDepth = 1.02;
        naPos.targetZDepth = 1.02;
        setActorMood("ni", "walk", 2400);
        setActorMood("na", "walk", 2400);

        schedule(() => {
          setActorMood("ni", "cheer", 1600);
          setActorMood("na", "cheer", 1600);
          triggerJump(niPos, 220);
          triggerJump(naPos, 220);
          niPos.targetZDepth = 1;
          naPos.targetZDepth = 1;
        }, 2500);

        nextSkitAt = now + 6600;
      } else if (skitType === 14) {
        // SKIT 15: Synchronized Slow 3D Ballet Pirouette Show-Off!
        const stageX = Math.max(padX + 44, Math.min(w - padX - 44, w * (0.3 + Math.random() * 0.4)));
        niPos.targetX = stageX - 30;
        niPos.targetY = midY;
        naPos.targetX = stageX + 30;
        naPos.targetY = midY;
        niPos.targetZDepth = 1.06;
        naPos.targetZDepth = 1.06;

        schedule(() => {
          setActorMood("ni", "spin", 1600);
          setActorMood("na", "spin", 1600);
          triggerJump(niPos, 380, true);
          triggerJump(naPos, 380, true);
        }, 900);

        schedule(() => {
          setActorMood("ni", "celebrate", 1700);
          setActorMood("na", "celebrate", 1700);
          triggerJump(niPos, 220);
          triggerJump(naPos, 220);
          niPos.targetZDepth = 1;
          naPos.targetZDepth = 1;
        }, 2500);

        nextSkitAt = now + 6800;
      } else {
        // SKIT 16: Relaxed Side-Stroll & Warm Friendly Wave!
        const sideLeft = Math.random() < 0.5;
        const targetAnchorX = sideLeft ? padX + 26 : w - padX - 78;
        niPos.targetX = targetAnchorX;
        niPos.targetY = midY;
        naPos.targetX = Math.min(w - padX, targetAnchorX + 54);
        naPos.targetY = midY;
        niPos.targetZDepth = 0.96;
        naPos.targetZDepth = 0.96;
        setActorMood("ni", "walk", 1500);
        setActorMood("na", "walk", 1500);

        schedule(() => {
          niPos.targetZDepth = 1;
          naPos.targetZDepth = 1;
          setActorMood("ni", "wave", 2200);
          setActorMood("na", "happy", 2200);
          triggerJump(niPos, 160);
          triggerJump(naPos, 185);
        }, 1650);

        nextSkitAt = now + 6600;
      }
    };

    // 9 Rich Upright Interactive Stunts when User Taps Ni or Na!
    const triggerFunTapStunt = (who: NiPersona) => {
      clearSkitTimers();
      const me = who === "ni" ? niPos : naPos;
      const partner: NiPersona = who === "ni" ? "na" : "ni";
      const partnerPos = partner === "ni" ? niPos : naPos;
      const stunt = stuntCycle % 9;
      stuntCycle += 1;
      nextSkitAt = performance.now() + 5800;

      if (stunt === 0) {
        // 1. Silky Upright 3D Full-Body Pirouette!
        setActorMood(who, "spin", 1350);
        triggerJump(me, 390, true);
        setActorMood(partner, "cheer", 1500);
        triggerJump(partnerPos, 220);
      } else if (stunt === 1) {
        // 2. Tickle Giggle Fit!
        setActorMood(who, "laugh", 1900);
        triggerJump(me, 240);
        if (!isMuted) playNiLaughGiggleSfx();
        schedule(() => {
          setActorMood(partner, "laugh", 1500);
          triggerJump(partnerPos, 200);
        }, 240);
      } else if (stunt === 2) {
        // 3. Instant Groovy Dance Duo!
        setActorMood("ni", "dance", 2800);
        setActorMood("na", "dance", 2800);
        triggerJump(niPos, 200);
        triggerJump(naPos, 200);
      } else if (stunt === 3) {
        // 4. 3D Close-Up Friendly Wave!
        me.targetZDepth = 1.16;
        setActorMood(who, "wave", 2100);
        triggerJump(me, 200);
        schedule(() => {
          me.targetZDepth = 1;
        }, 2000);
      } else if (stunt === 4) {
        // 5. Warm Heart-Toss & Hug!
        setActorFacing("ni", niPos.x < naPos.x ? 1 : -1);
        setActorFacing("na", naPos.x < niPos.x ? 1 : -1);
        setActorMood(who, "hug", 2200);
        setActorMood(partner, "shy", 2200);
        triggerJump(me, 200);
        partnerPos.targetX = Math.max(54, Math.min(vw() - 54, me.x + (me.x < vw() * 0.5 ? 48 : -48)));
        partnerPos.targetY = me.y;
      } else if (stunt === 5) {
        // 6. Curious Peek & Head Tilt!
        me.targetZDepth = 1.12;
        setActorMood(who, "peek", 2000);
        setActorMood(partner, "look", 1800);
        schedule(() => {
          me.targetZDepth = 1;
        }, 1900);
      } else if (stunt === 6) {
        // 7. Cozy Stretch Together!
        setActorMood("ni", "stretch", 2200);
        setActorMood("na", "stretch", 2200);
      } else if (stunt === 7) {
        // 8. Quick 3D Depth Dive & Pop Back!
        me.targetZDepth = 0.64;
        setActorMood(who, "run", 900);
        schedule(() => {
          me.targetZDepth = 1.06;
          triggerJump(me, 260, true);
          setActorMood(who, "celebrate", 1400);
        }, 950);
        schedule(() => {
          me.targetZDepth = 1;
        }, 2350);
      } else {
        // 9. Hat-Fix / Hair-Twirl Proud Pose!
        setActorMood(who, who === "ni" ? "fixhat" : "happy", 1900);
        me.targetTurnY += 360;
        setActorMood(partner, "cheer", 1800);
      }
    };

    // Interactive Drag & Throw / Tap Proxy
    const makeProxyBrain = (pos: ActorPhys, persona: NiPersona) =>
      ({
        beginDrag: () => {
          clearSkitTimers();
          pos.dragging = true;
          pos.flung = false;
          pos.vx = 0;
          pos.vy = 0;
          pos.jumpZ = 14;
          pos.vz = 0;
          pos.targetZDepth = 1.08;
          pos.sx = 0.9;
          pos.sy = 1.14;
          setActorMood(persona, "happy", 800);
        },
        moveDrag: (cx: number, cy: number, dx = 0) => {
          pos.x = Math.max(36, Math.min(vw() - 36, cx));
          pos.y = Math.max(90, Math.min(vh() - 80, cy));
          pos.targetX = pos.x;
          pos.targetY = pos.y;
          pos.tilt = Math.max(-14, Math.min(14, dx * 1.4));
          if (Math.abs(dx) > 2.5) setActorFacing(persona, dx > 0 ? 1 : -1);
        },
        endDrag: (flingVx = 0, flingVy = 0) => {
          pos.dragging = false;
          pos.targetZDepth = 1;
          const speed = Math.hypot(flingVx, flingVy);
          if (speed > 180) {
            // Elastic Fling with Upright 3D Y-Axis Pirouette (NEVER upside-down!)
            pos.flung = true;
            pos.vx = Math.max(-880, Math.min(880, flingVx));
            pos.vy = Math.max(-720, Math.min(720, flingVy));
            pos.vz = 260;
            pos.targetTurnY += (flingVx >= 0 ? 1 : -1) * 360;
            setActorMood(persona, "dizzy", 2100);
            if (!isMuted) playNiLaughGiggleSfx();

            const partner: NiPersona = persona === "ni" ? "na" : "ni";
            const partnerPos = partner === "ni" ? niPos : naPos;
            setActorMood(partner, "dramatic", 900);
            schedule(() => {
              partnerPos.targetX = Math.max(54, Math.min(vw() - 54, pos.x + 52));
              partnerPos.targetY = Math.max(minYBound(), Math.min(maxYBound(), pos.y));
              setActorMood(partner, "laugh", 1600);
            }, 650);
          } else {
            pos.targetX = pos.x;
            pos.targetY = pos.y;
            pos.vz = 140;
            setActorMood(persona, "happy", 1200);
          }
          nextSkitAt = performance.now() + 5200;
        },
        triggerTapReaction: () => {
          const now = performance.now();
          const last = lastTapRef.current;
          if (last.who === persona && now - last.at < 340) {
            lastTapRef.current = { who: persona, at: 0 };
            handleOpenPanel(persona);
          } else {
            lastTapRef.current = { who: persona, at: now };
            triggerFunTapStunt(persona);
          }
        },
        triggerCelebration: () => {
          setActorMood(persona, "celebrate", 2400);
          triggerJump(pos, 380, true);
        },
        triggerDramaShout: () => {
          setActorMood(persona, persona === "ni" ? "dramatic" : "hug", 2000);
          triggerJump(pos, 260);
        },
        refreshPlatforms: () => {},
      }) as unknown as NiBrain;

    brainRef.current = makeProxyBrain(niPos, "ni");
    naBrainRef.current = makeProxyBrain(naPos, "na");
    duoRef.current = null;
    setMood("wave");
    setNaMood("happy");
    setIsPeekingClip(false);
    setIsNaPeekingClip(false);

    // Live Pointer Eye-Tracking + Excited Scroll Play
    const onGlobalPointerMove = (e: PointerEvent) => {
      pointerPos = { x: e.clientX, y: e.clientY, activeAt: performance.now() };
    };
    let lastScrollY = window.scrollY;
    let lastScrollReactAt = 0;
    const onWindowScroll = () => {
      const currY = window.scrollY;
      const delta = Math.abs(currY - lastScrollY);
      lastScrollY = currY;
      const now = performance.now();
      if (delta > 34 && now - lastScrollReactAt > 1800 && !niPos.dragging && !naPos.dragging) {
        lastScrollReactAt = now;
        triggerJump(niPos, 280, true);
        triggerJump(naPos, 310, true);
        setActorMood("ni", "cheer", 1050);
        setActorMood("na", "laugh", 1050);
      }
    };
    window.addEventListener("pointermove", onGlobalPointerMove, { passive: true });
    window.addEventListener("scroll", onWindowScroll, { passive: true });

    const pendingCeleb = consumePendingHomeCelebration();
    if (pendingCeleb) {
      schedule(() => {
        setActorMood("ni", "celebrate", 2600);
        setActorMood("na", "celebrate", 2600);
        triggerJump(niPos, 400, true);
        triggerJump(naPos, 400, true);
      }, 360);
    }

    const startMs = performance.now();
    let lastTs = startMs;
    let lastIdleWriteTs = 0;
    let lastLookSyncTs = 0;
    let rafId = 0;

    const stepActor = (a: ActorPhys, who: NiPersona, dt: number, now: number) => {
      const w = vw();
      const minX = 40;
      const maxX = Math.max(80, w - 40);
      const minY = minYBound();
      const maxY = maxYBound();

      if (!a.dragging) {
        if (a.flung) {
          a.x += a.vx * dt;
          a.y += a.vy * dt;
          a.vx *= Math.pow(0.26, dt);
          a.vy *= Math.pow(0.26, dt);

          let bounced = false;
          if (a.x < minX) {
            a.x = minX;
            a.vx = Math.abs(a.vx) * 0.72;
            bounced = true;
          } else if (a.x > maxX) {
            a.x = maxX;
            a.vx = -Math.abs(a.vx) * 0.72;
            bounced = true;
          }
          if (a.y < minY) {
            a.y = minY;
            a.vy = Math.abs(a.vy) * 0.72;
            bounced = true;
          } else if (a.y > maxY) {
            a.y = maxY;
            a.vy = -Math.abs(a.vy) * 0.72;
            bounced = true;
          }
          if (bounced) {
            a.sx = 1.22;
            a.sy = 0.8;
            a.vz = Math.max(a.vz, 200);
            a.targetTurnY += 360;
          }

          if (Math.hypot(a.vx, a.vy) < 42 && a.jumpZ <= 1) {
            a.flung = false;
            a.targetX = a.x;
            a.targetY = a.y;
          }
        } else {
          const dx = a.targetX - a.x;
          const dy = a.targetY - a.y;
          const accel = 5.6;
          a.vx = (a.vx + dx * accel * dt) * Math.pow(0.08, dt);
          a.vy = (a.vy + dy * accel * dt) * Math.pow(0.08, dt);
          a.x = Math.max(minX, Math.min(maxX, a.x + a.vx * dt * 1.95));
          a.y = Math.max(minY, Math.min(maxY, a.y + a.vy * dt * 1.95));
        }

        // Upright jump gravity & juicy cartoon landing squash-and-stretch
        if (a.jumpZ > 0 || a.vz > 0) {
          a.jumpZ += a.vz * dt;
          a.vz -= 1220 * dt;
          if (a.jumpZ <= 0) {
            a.jumpZ = 0;
            if (Math.abs(a.vz) > 120) {
              a.sx = 1.16;
              a.sy = 0.85;
            }
            a.vz = 0;
          }
        }

        // Subtle upright body lean only (-10..10 deg — NEVER flips upside down!)
        const targetLean = Math.max(-10, Math.min(10, a.vx * 0.042));
        a.tilt += (targetLean - a.tilt) * Math.min(1, dt * 9);

        // Smooth 3D full-body facing turn whenever moving left/right
        if (Math.abs(a.vx) > 22) {
          setActorFacing(who, a.vx > 0 ? 1 : -1);
        }
        const speed = Math.hypot(a.vx, a.vy);
        if (now >= a.lockedUntil && !a.flung) {
          if (speed > 92) {
            setActorMood(who, "run");
          } else if (speed > 24) {
            setActorMood(who, "walk");
          } else if (a.mood !== "idle") {
            setActorMood(who, "idle");
          }
        }
      }

      // Smoothly interpolate 3D depth scale & graceful 3D full-body Y-axis turn angle!
      a.zDepth += (a.targetZDepth - a.zDepth) * Math.min(1, dt * 3.2);
      a.turnY += (a.targetTurnY - a.turnY) * Math.min(1, dt * 5.2);
      a.sx += (1 - a.sx) * Math.min(1, dt * 10);
      a.sy += (1 - a.sy) * Math.min(1, dt * 10);
    };

    const applyTransform = (now: number) => {
      const t = (now - startMs) / 1000;
      const niFloat = niPos.jumpZ > 0 ? 0 : Math.sin(t * 2.0) * 2.2;
      const naFloat = naPos.jumpZ > 0 ? 0 : Math.sin(t * 2.0 + 1.3) * 2.2;
      // Gentle natural 3D volume sway (±14°) so you constantly perceive their sculpted 3D depth!
      const niSculptSway = Math.sin(t * 1.15) * 14;
      const naSculptSway = Math.sin(t * 1.15 + 1.8) * 14;

      const el = actorRef.current;
      if (el) {
        const tx = (niPos.x - NI_HOME_SIZE / 2).toFixed(1);
        const ty = (niPos.y - NI_HOME_H / 2 - niPos.jumpZ + niFloat).toFixed(1);
        const scX = (niPos.sx * niPos.zDepth).toFixed(3);
        const scY = (niPos.sy * niPos.zDepth).toFixed(3);
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${niPos.tilt.toFixed(1)}deg) scale(${scX}, ${scY})`;
        el.style.opacity = niPos.zDepth < 0.78 ? "0.92" : "1";
      }
      const el3d = ni3dRef.current;
      if (el3d) {
        el3d.style.transform = `perspective(660px) rotateY(${(niPos.turnY + niSculptSway).toFixed(1)}deg)`;
      }
      const naEl = naActorRef.current;
      if (naEl) {
        const tx = (naPos.x - NI_HOME_SIZE / 2).toFixed(1);
        const ty = (naPos.y - NI_HOME_H / 2 - naPos.jumpZ + naFloat).toFixed(1);
        const scX = (naPos.sx * naPos.zDepth).toFixed(3);
        const scY = (naPos.sy * naPos.zDepth).toFixed(3);
        naEl.style.transform = `translate3d(${tx}px, ${ty}px, 0) rotate(${naPos.tilt.toFixed(1)}deg) scale(${scX}, ${scY})`;
        naEl.style.opacity = naPos.zDepth < 0.78 ? "0.92" : "1";
      }
      const naEl3d = na3dRef.current;
      if (naEl3d) {
        naEl3d.style.transform = `perspective(660px) rotateY(${(naPos.turnY + naSculptSway).toFixed(1)}deg)`;
      }
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      const isActiveMotion =
        niPos.dragging ||
        naPos.dragging ||
        niPos.flung ||
        naPos.flung ||
        niPos.jumpZ > 0 ||
        naPos.jumpZ > 0 ||
        Math.abs(niPos.vx) > 3 ||
        Math.abs(niPos.vy) > 3 ||
        Math.abs(naPos.vx) > 3 ||
        Math.abs(naPos.vy) > 3 ||
        Math.abs(niPos.targetTurnY - niPos.turnY) > 1.2 ||
        Math.abs(naPos.targetTurnY - naPos.turnY) > 1.2 ||
        Math.abs(niPos.targetZDepth - niPos.zDepth) > 0.015 ||
        Math.abs(naPos.targetZDepth - naPos.zDepth) > 0.015;

      // Throttle stationary idle breathing/sway to ~18fps instead of saturating 60-120fps on mobile
      if (!isActiveMotion && now - lastIdleWriteTs < 54 && now < nextSkitAt) {
        return;
      }

      const dt = Math.min((now - lastTs) / 1000, 0.06);
      lastTs = now;
      lastIdleWriteTs = now;

      if (now >= nextSkitAt) {
        runNextSkit(now);
      }

      stepActor(niPos, "ni", dt, now);
      stepActor(naPos, "na", dt, now);

      if (!niPos.dragging && !naPos.dragging && !niPos.flung && !naPos.flung && now - lastLookSyncTs > 680) {
        lastLookSyncTs = now;
        const focusPointer = now - pointerPos.activeAt < 3500;
        const niTargetX = focusPointer ? pointerPos.x : naPos.x;
        const niTargetY = focusPointer ? pointerPos.y : naPos.y;
        const naTargetX = focusPointer ? pointerPos.x : niPos.x;
        const naTargetY = focusPointer ? pointerPos.y : niPos.y;

        const nextNiX = Math.max(-1, Math.min(1, (niTargetX - niPos.x) / 180));
        const nextNiY = Math.max(-1, Math.min(1, (niTargetY - niPos.y) / 180));
        const nextNaX = Math.max(-1, Math.min(1, (naTargetX - naPos.x) / 180));
        const nextNaY = Math.max(-1, Math.min(1, (naTargetY - naPos.y) / 180));

        setNiLook((prev) =>
          Math.abs(nextNiX - prev.x) > 0.2 || Math.abs(nextNiY - prev.y) > 0.2
            ? { x: Number(nextNiX.toFixed(2)), y: Number(nextNiY.toFixed(2)) }
            : prev,
        );
        setNaLook((prev) =>
          Math.abs(nextNaX - prev.x) > 0.2 || Math.abs(nextNaY - prev.y) > 0.2
            ? { x: Number(nextNaX.toFixed(2)), y: Number(nextNaY.toFixed(2)) }
            : prev,
        );
      }

      applyTransform(now);
    };

    applyTransform(startMs);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      clearSkitTimers();
      window.removeEventListener("resize", onViewportResize);
      window.removeEventListener("pointermove", onGlobalPointerMove);
      window.removeEventListener("scroll", onWindowScroll);
      brainRef.current = null;
      naBrainRef.current = null;
      duoRef.current = null;
      setDuoOverlay({ rescueLink: null, hugPos: null, impactPos: null });
    };
  }, [isHome, isHidden, isOpen, tabHidden, prefs.deviceMode, isMuted]);

  useEffect(() => {
    writeNiChatHistory(messages);
    if (isOpen && activeMode !== "plan") {
      window.setTimeout(() => {
        listEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 40);
    }
  }, [messages, isOpen, activeMode]);

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    writeNiMuted(next);
    setNiAudioMuted(next);
    if (next) {
      setBubbleText(null);
      setNaBubbleText(null);
      setWrongHelpOffer(false);
    } else {
      playNiLaughGiggleSfx();
      triggerCalmMood("cheer", 2200, "dance");
      showBubble("رجعتلك الصوت والحماس! 🔥📢", { bypassCooldown: true });
    }
  };

  const handleToggleRobotHidden = () => {
    const next = !isHidden;
    setIsHidden(next);
    writeNiHidden(next);
    if (next) {
      setBubbleText(null);
      setNaBubbleText(null);
    } else {
      triggerCalmMood("wave", 2400);
      showBubble("رجعتلك!", { bypassCooldown: true });
      showNaBubble("وياك أني بعد! 🌸", { bypassCooldown: true });
    }
  };

  const handleOpenPanel = (persona?: NiPersona) => {
    if (!isDevRef.current) {
      toast.info("المحادثة مع نا وني ستتوفر قريباً");
      return;
    }
    if (persona) {
      setActivePersona(persona);
      writeNiPersona(persona);
    }
    setBubbleText(null);
    setNaBubbleText(null);
    triggerCalmMood("happy", 1600);
    setIsOpen(true);
  };

  const handleSelectPersona = (persona: NiPersona) => {
    setActivePersona(persona);
    writeNiPersona(persona);
  };

  const handleClearChat = () => {
    setMessages([]);
    writeNiChatHistory([]);
  };

  const handleNavigateRoute = (route?: string) => {
    if (!route) return;
    setIsOpen(false);
    navigate(route);
  };

  const onHomePointerDown = (who: NiPersona) => (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      who,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTs: performance.now(),
      vx: 0,
      vy: 0,
      moved: false,
    };
  };

  const onHomePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const brain = d.who === "na" ? naBrainRef.current : brainRef.current;
    if (d.pointerId !== e.pointerId || !brain) return;

    const dist = Math.hypot(e.clientX - d.startX, e.clientY - d.startY);
    if (!d.moved && dist >= 8) {
      d.moved = true;
      brain.beginDrag();
    }
    if (d.moved) {
      const now = performance.now();
      const dtSec = Math.max(0.008, (now - d.lastTs) / 1000);
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      d.vx = d.vx * 0.45 + (dx / dtSec) * 0.55;
      d.vy = d.vy * 0.45 + (dy / dtSec) * 0.55;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.lastTs = now;
      brain.moveDrag(e.clientX, e.clientY, dx);
    }
  };

  const onHomePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    const brain = d.who === "na" ? naBrainRef.current : brainRef.current;
    if (d.pointerId !== e.pointerId) return;
    d.pointerId = -1;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    if (!brain) return;
    if (!d.moved) {
      if (!isMuted) playNiTapSfx(d.who);
      brain.triggerTapReaction();
    } else {
      (brain.endDrag as unknown as (vx?: number, vy?: number) => void)(d.vx, d.vy);
    }
  };

  const sendToNi = async (rawText: string, modeOverride?: NiAssistantMode) => {
    const clean = rawText.trim();
    if (!clean || isSending) return;
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("nearfa-learning-pulse"));
    }
    const sendMode = modeOverride ?? activeMode;
    if (sendMode === "plan") {
      setActiveMode("chat");
    }

    const persona = activePersona;
    const personaName = persona === "na" ? "NA" : "NI";

    const userMsg: NiChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: clean,
    };
    const streamMsgId = `m-${Date.now() + 1}`;
    const historyPayload = messages.slice(-6).map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg].slice(-10));
    setInput("");
    setIsSending(true);
    setMood("think");

    let gotFirstDelta = false;

    const upsertStreamReply = (patch: Partial<NiChatMessage> & { text: string }) => {
      setMessages((prev) => {
        const idx = prev.findIndex((m) => m.id === streamMsgId);
        const nextItem: NiChatMessage = {
          id: streamMsgId,
          role: "model",
          persona,
          ...patch,
        };
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = nextItem;
          return copy;
        }
        return [...prev, nextItem].slice(-10);
      });
    };

    try {
      const context = buildNiContext(lang, uiLang);
      const res = await fetch("/api/ni/chat-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          mode: sendMode === "plan" ? "chat" : sendMode,
          persona,
          history: historyPayload,
          context,
        }),
      });

      const contentType = res.headers.get("content-type") ?? "";
      if (!res.ok || contentType.includes("application/json")) {
        const errData = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(errData?.error || `تعذر التواصل مع ${personaName} (${res.status})`);
      }

      if (res.body && contentType.includes("text/event-stream")) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let finalized = false;

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          const lines = buffer.split("\n\n");
          buffer = lines.pop() ?? "";

          for (const block of lines) {
            const dataLine = block
              .split("\n")
              .find((l) => l.startsWith("data:"))
              ?.slice(5)
              .trim();
            if (!dataLine) continue;

            const evt = JSON.parse(dataLine) as {
              text?: string;
              done?: boolean;
              reply?: string;
              mood?: NiMood;
              suggestions?: string[];
              plan?: NiPlanStep[];
              error?: string;
            };

            if (evt.error) {
              throw new Error(evt.error);
            }

            if (typeof evt.text === "string" && evt.text.length > 0) {
              gotFirstDelta = true;
              upsertStreamReply({ text: evt.text, mood: "think" });
            }

            if (evt.done) {
              finalized = true;
              const replyMood: NiMood = evt.mood || "happy";
              upsertStreamReply({
                text: String(evt.reply ?? ""),
                mood: replyMood,
                suggestions: Array.isArray(evt.suggestions) ? evt.suggestions.slice(0, 3) : [],
              });
              triggerCalmMood(replyMood, 4000);
            }
          }
        }

        if (finalized || gotFirstDelta) {
          return;
        }
      }

      const fallbackRes = await fetch("/api/ni/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: clean,
          mode: sendMode === "plan" ? "chat" : sendMode,
          persona,
          history: historyPayload,
          context,
        }),
      });
      const data = await fallbackRes.json();
      if (!fallbackRes.ok) {
        throw new Error(data?.error || `تعذر التواصل مع ${personaName}`);
      }

      const replyMood: NiMood = data.mood || "happy";
      upsertStreamReply({
        text: String(data.reply ?? ""),
        mood: replyMood,
        suggestions: Array.isArray(data.suggestions) ? data.suggestions.slice(0, 3) : [],
      });
      triggerCalmMood(replyMood, 4000);
    } catch (error) {
      const errText =
        error instanceof Error && error.message.trim()
          ? error.message.trim()
          : `حدث خطأ مؤقت أثناء التواصل مع ${personaName}، حاول مجدداً.`;
      const errMsg: NiChatMessage = {
        id: streamMsgId,
        role: "model",
        persona,
        text: errText,
        mood: "sad",
        suggestions: ["جرّب مرة ثانية", "اشرح لي كلمة مع مثال"],
      };
      setMessages((prev) => {
        const filtered = prev.filter((m) => m.id !== streamMsgId);
        return [...filtered, errMsg].slice(-10);
      });
      triggerCalmMood("sad", 3500);
    } finally {
      setIsSending(false);
    }
  };

  const handleGenerateStructuredPlan = async () => {
    if (isGeneratingPlan) return;
    setPlanError(null);
    setIsGeneratingPlan(true);
    setMood("think");

    try {
      const res = await fetch("/api/ni/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          level: planLevel || "مبتدئ",
          scheduleType: planType || PLAN_TYPE_OPTIONS[0].value,
          dailyTime: planTime || PLAN_TIME_OPTIONS[1].value,
          focus: planFocus || PLAN_FOCUS_OPTIONS[0].value,
          notes: planNotes.trim() || undefined,
          persona: activePersona,
          context: buildNiContext(lang, uiLang),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `تعذر بناء الخطة (${res.status})`);
      }
      const nextPlan = data as NiStructuredPlan;
      setSavedPlan(nextPlan);
      writeSavedNiPlan(nextPlan);
      triggerCalmMood("celebrate", 4000);
    } catch (error) {
      setPlanError(
        error instanceof Error && error.message.trim()
          ? error.message.trim()
          : "حدث خطأ أثناء بناء الخطة، حاول مجدداً.",
      );
      triggerCalmMood("sad", 3000);
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const resetPlanWizard = () => {
    setSavedPlan(null);
    writeSavedNiPlan(null);
    setPlanError(null);
    setWizardStep(1);
    setPlanLevel("");
    setPlanType("");
    setPlanTime("");
    setPlanFocus(PLAN_FOCUS_OPTIONS[0].value);
    setPlanNotes("");
  };

  const latestModelSuggestions = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i];
      if (m.role === "model") {
        return m.suggestions ?? [];
      }
    }
    return [];
  }, [messages]);

  const learnerSummary = useMemo(() => buildNiContext(lang), [lang, isOpen]);
  const activeModeConfig = AI_MODES.find((m) => m.id === activeMode) ?? AI_MODES[0];

  const allowedCornerMood = (m: NiMood): NiMood =>
    m === "wave" ||
    m === "sleep" ||
    m === "happy" ||
    m === "celebrate" ||
    m === "sad" ||
    m === "dance" ||
    m === "think" ||
    m === "hug" ||
    m === "shy" ||
    m === "laugh" ||
    m === "highfive" ||
    m === "spin" ||
    m === "squabble" ||
    m === "dizzy" ||
    m === "peek" ||
    m === "cheer" ||
    m === "shout" ||
    m === "scold" ||
    m === "dramatic" ||
    m === "comfort" ||
    m === "bonked"
      ? m
      : "idle";

  const calmCornerMood: NiMood = allowedCornerMood(mood);
  const calmCornerNaMood: NiMood = allowedCornerMood(naMood);

  // STRICT HOME-SCREEN-ONLY RULE: Never show Ni & Na (neither sprites nor names/pills) on any page other than Home ("/")
  if (!isHome) {
    return null;
  }

  return (
    <>
      {isDebug && isHome && !isHidden && debugSnap && (
        <div
          dir="ltr"
          className="pointer-events-none fixed left-2 top-2 z-50 rounded-lg bg-black/85 px-2.5 py-1 font-mono text-[10px] font-semibold text-white shadow-md backdrop-blur"
        >
          <div>{debugSnap.currentAction} · {debugSnap.mood} · E:{Math.round(debugSnap.energy)}</div>
          <div className="text-[9px] text-zinc-300">
            pos:({Math.round(debugSnap.x)},{Math.round(debugSnap.y)}) q:[{debugSnap.actionQueue.slice(0, 2).join(", ")}]
          </div>
        </div>
      )}

      {/* HOME MODE ONLY: Lively Pixar-Sculpted Interactive Duo (NI & NA) — strictly zero text overlays */}
      {!isHidden && !isOpen && isHome && (
        <div
          aria-hidden="false"
          className="pointer-events-none fixed inset-0 z-[35]"
        >
          {/* NI Companion — Tap for fun stunt, Double-tap for chat, Drag & Throw for bounce physics */}
          <div
            ref={actorRef}
            onPointerDown={onHomePointerDown("ni")}
            onPointerMove={onHomePointerMove}
            onPointerUp={onHomePointerUp}
            onPointerCancel={onHomePointerUp}
            style={{ width: NI_HOME_SIZE, height: NI_HOME_H }}
            className="pointer-events-auto fixed left-0 top-0 cursor-grab select-none touch-none will-change-transform active:cursor-grabbing"
          >
            <div ref={ni3dRef} style={{ width: NI_HOME_SIZE, height: NI_HOME_H, transformStyle: "preserve-3d" }}>
              <NiRobot
                character="ni"
                mood={mood}
                size={NI_HOME_SIZE}
                external3d
                lookX={niLook.x}
                lookY={niLook.y}
              />
            </div>
          </div>

          {/* NA Companion — Tap for fun stunt, Double-tap for chat, Drag & Throw for bounce physics */}
          <div
            ref={naActorRef}
            onPointerDown={onHomePointerDown("na")}
            onPointerMove={onHomePointerMove}
            onPointerUp={onHomePointerUp}
            onPointerCancel={onHomePointerUp}
            style={{ width: NI_HOME_SIZE, height: NI_HOME_H }}
            className="pointer-events-auto fixed left-0 top-0 cursor-grab select-none touch-none will-change-transform active:cursor-grabbing"
          >
            <div ref={na3dRef} style={{ width: NI_HOME_SIZE, height: NI_HOME_H, transformStyle: "preserve-3d" }}>
              <NiRobot
                character="na"
                mood={naMood}
                size={NI_HOME_SIZE}
                external3d
                lookX={naLook.x}
                lookY={naLook.y}
              />
            </div>
          </div>
        </div>
      )}

      {/* 9:16 Full Mobile Vertical Advanced AI Model Workspace */}
      {isOpen && (
        <div
          dir="rtl"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm sm:p-4"
          onClick={() => setIsOpen(false)}
        >
          <section
            role="dialog"
            data-ni-modal="true"
            aria-label={activePersona === "na" ? "نموذج الذكاء الاصطناعي NA" : "نموذج الذكاء الاصطناعي NI"}
            onClick={(e) => e.stopPropagation()}
            className="flex h-[100dvh] w-full max-w-md flex-col overflow-hidden bg-card/95 backdrop-blur-xl sm:aspect-[9/16] sm:h-auto sm:max-h-[94dvh] sm:rounded-3xl sm:border sm:border-border/80 sm:shadow-2xl"
          >
            {/* Header */}
            <header className="flex items-center justify-between gap-2 border-b border-border/70 px-4 pb-2.5 pt-[calc(0.75rem+env(safe-area-inset-top))]">
              <div className="flex min-w-0 items-center gap-2">
                <div className="-my-1.5 shrink-0">
                  <NiRobot character={activePersona} mood={calmCornerMood} size={42} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm font-bold text-foreground">
                      {activePersona === "na" ? "NA AI" : "NI AI"}
                    </h2>
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                        activePersona === "na"
                          ? "bg-pink-500/15 text-pink-600 dark:text-pink-400"
                          : "bg-primary/12 text-primary",
                      )}
                    >
                      {learnerSummary.levelCode}
                    </span>
                  </div>
                  <p className="truncate text-[10px] text-muted-foreground">
                    {learnerSummary.stageLabel} · {learnerSummary.streakDays} يوم · {learnerSummary.xp} XP
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {/* Switch between NI & NA */}
                <div
                  role="tablist"
                  aria-label="اختر المساعد"
                  className="flex items-center rounded-xl border border-border bg-secondary/70 p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activePersona === "ni"}
                    onClick={() => handleSelectPersona("ni")}
                    className={cn(
                      "rounded-lg px-2 py-1 text-[10.5px] font-bold transition",
                      activePersona === "ni"
                        ? "bg-card text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    NI
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activePersona === "na"}
                    onClick={() => handleSelectPersona("na")}
                    className={cn(
                      "rounded-lg px-2 py-1 text-[10.5px] font-bold transition",
                      activePersona === "na"
                        ? "bg-pink-500 text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    NA
                  </button>
                </div>

                {activeMode !== "plan" && messages.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearChat}
                    aria-label="مسح المحادثة"
                    title="محادثة جديدة"
                    className="grid size-8 place-items-center rounded-xl bg-secondary text-muted-foreground transition hover:text-foreground active:scale-95"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted ? "تفعيل تنبيهات NI" : "كتم تنبيهات NI"}
                  title={isMuted ? "تفعيل التنبيهات" : "كتم التنبيهات"}
                  className={cn(
                    "grid size-8 place-items-center rounded-xl transition active:scale-95",
                    isMuted
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : "bg-secondary text-muted-foreground hover:text-foreground",
                  )}
                >
                  {isMuted ? <VolumeX className="size-4" /> : <Volume2 className="size-4" />}
                </button>

                <button
                  type="button"
                  onClick={handleToggleRobotHidden}
                  aria-label={isHidden ? "إظهار الروبوت بالشاشة" : "إخفاء الروبوت من الشاشة"}
                  title={isHidden ? "إظهار الروبوت" : "إخفاء الروبوت"}
                  className={cn(
                    "grid size-8 place-items-center rounded-xl transition active:scale-95",
                    isHidden
                      ? "bg-primary/15 text-primary"
                      : "bg-secondary text-muted-foreground hover:text-foreground",
                  )}
                >
                  {isHidden ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
                </button>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  aria-label="إغلاق"
                  className="grid size-8 place-items-center rounded-xl bg-secondary text-foreground transition active:scale-95"
                >
                  <X className="size-4" />
                </button>
              </div>
            </header>

            {/* 4 Smart AI Modes Bar */}
            <div className="grid grid-cols-4 gap-1 border-b border-border/60 bg-secondary/40 px-3 py-2">
              {AI_MODES.map((m) => {
                const Icon =
                  m.id === "chat"
                    ? MessageSquareText
                    : m.id === "plan"
                      ? CalendarDays
                      : m.id === "correct"
                        ? BookOpenCheck
                        : Zap;
                const active = activeMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveMode(m.id)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[10.5px] font-semibold transition active:scale-95",
                      active
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "text-muted-foreground hover:bg-card hover:text-foreground",
                    )}
                  >
                    <Icon className="size-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {/* STUDY PLAN INTERACTIVE WIZARD & RESULT ("جدول وخطة") */}
            {activeMode === "plan" ? (
              <div className="flex-1 overflow-y-auto px-4 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                {savedPlan ? (
                  <div className="space-y-3">
                    {/* Plan Overview Card */}
                    <div className="hero-card rounded-2xl p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-bold text-primary">
                            <CalendarDays className="size-3" />
                            {savedPlan.levelLabel} · {savedPlan.dailyTimeLabel}
                          </span>
                          <h3 className="mt-1.5 text-sm font-bold text-foreground">
                            {savedPlan.title}
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={resetPlanWizard}
                          className="flex shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-2.5 py-1.5 text-[10.5px] font-semibold text-foreground transition active:scale-95"
                        >
                          <RotateCcw className="size-3" />
                          <span>خطة جديدة</span>
                        </button>
                      </div>
                      <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                        {savedPlan.summary}
                      </p>
                    </div>

                    {/* 5 App Tracks: المسار · الكلمات · الجمل · المقاطع · القصص */}
                    <div className="space-y-1.5">
                      <h4 className="text-[11px] font-bold text-muted-foreground">
                        خطة التعلم الشاملة داخل التطبيق
                      </h4>
                      <div className="space-y-2">
                        {savedPlan.tracks.map((track, idx) => {
                          const Icon = getTrackIcon(track.route);
                          return (
                            <div
                              key={`track-${idx}`}
                              className="surface flex items-start justify-between gap-2.5 rounded-2xl border border-border/80 p-3"
                            >
                              <div className="flex min-w-0 flex-1 items-start gap-2.5">
                                <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                                  <Icon className="size-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-xs font-bold text-foreground">
                                      {track.area}
                                    </span>
                                    <span className="inline-flex items-center gap-0.5 rounded-md bg-secondary px-1.5 py-0.5 text-[9.5px] font-semibold text-muted-foreground">
                                      <Clock className="size-2.5" />
                                      {track.minutes} د
                                    </span>
                                  </div>
                                  <p className="mt-0.5 text-[11.5px] font-semibold text-primary">
                                    {track.target}
                                  </p>
                                  <p className="mt-0.5 text-[11px] leading-snug text-muted-foreground">
                                    {track.howToStudy}
                                  </p>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleNavigateRoute(track.route)}
                                className="flex shrink-0 items-center gap-0.5 rounded-xl bg-primary px-2.5 py-1.5 text-[10.5px] font-semibold text-primary-foreground transition active:scale-95"
                              >
                                <span>ابدأ</span>
                                <ArrowLeft className="size-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Step-by-step Schedule */}
                    {savedPlan.schedule.length > 0 && (
                      <div className="space-y-1.5">
                        <h4 className="text-[11px] font-bold text-muted-foreground">
                          {savedPlan.scheduleTypeLabel}
                        </h4>
                        <div className="surface divide-y divide-border/70 rounded-2xl border border-border/80 px-3">
                          {savedPlan.schedule.map((row, idx) => (
                            <div
                              key={`sch-${idx}`}
                              className="flex items-center justify-between gap-2 py-2.5"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-bold text-primary">
                                    {row.period}
                                  </span>
                                  {row.focus && (
                                    <span className="text-[10px] font-semibold text-muted-foreground">
                                      · {row.focus}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-0.5 text-[11.5px] leading-snug text-foreground">
                                  {row.tasks}
                                </p>
                              </div>
                              {row.route && (
                                <button
                                  type="button"
                                  onClick={() => handleNavigateRoute(row.route)}
                                  className="shrink-0 rounded-lg bg-secondary px-2 py-1 text-[10px] font-semibold text-foreground transition hover:bg-primary hover:text-primary-foreground active:scale-95"
                                >
                                  افتح
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Pro Tips */}
                    {savedPlan.proTips.length > 0 && (
                      <div className="surface space-y-1.5 rounded-2xl border border-border/80 p-3">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-foreground">
                          <Sparkles className={cn("size-3.5", activePersona === "na" ? "text-pink-500" : "text-primary")} />
                          <span>نصائح {activePersona === "na" ? "NA" : "NI"} لمستواك</span>
                        </div>
                        <ul className="space-y-1 text-[11px] leading-relaxed text-muted-foreground">
                          {savedPlan.proTips.map((tip, i) => (
                            <li key={`tip-${i}`} className="flex items-start gap-1.5">
                              <Check className="mt-0.5 size-3 shrink-0 text-primary" />
                              <span>{tip}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Progress indicator */}
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-primary">
                        السؤال {wizardStep} من 4
                      </span>
                      <div className="flex gap-1">
                        {[1, 2, 3, 4].map((s) => (
                          <span
                            key={s}
                            className={cn(
                              "h-1.5 rounded-full transition-all",
                              s === wizardStep
                                ? "w-5 bg-primary"
                                : s < wizardStep
                                  ? "w-2.5 bg-primary/50"
                                  : "w-2.5 bg-border",
                            )}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Summary tags of answered questions */}
                    {(planLevel || planType || planTime) && (
                      <div className="flex flex-wrap gap-1">
                        {planLevel && (
                          <button
                            type="button"
                            onClick={() => setWizardStep(1)}
                            className="rounded-lg bg-secondary px-2 py-0.5 text-[10px] font-semibold text-foreground"
                          >
                            المستوى: {planLevel}
                          </button>
                        )}
                        {planType && (
                          <button
                            type="button"
                            onClick={() => setWizardStep(2)}
                            className="rounded-lg bg-secondary px-2 py-0.5 text-[10px] font-semibold text-foreground"
                          >
                            {planType}
                          </button>
                        )}
                        {planTime && (
                          <button
                            type="button"
                            onClick={() => setWizardStep(3)}
                            className="rounded-lg bg-secondary px-2 py-0.5 text-[10px] font-semibold text-foreground"
                          >
                            {planTime}
                          </button>
                        )}
                      </div>
                    )}

                    {/* Step 1: Level */}
                    {wizardStep === 1 && (
                      <div className="space-y-2">
                        <div className="surface rounded-2xl border border-border/70 p-3">
                          <p className="text-xs font-bold text-foreground">
                            أهلاً بيك! قبل ما أصمم لك أقوى جدول، كولي: شنو مستواك الحالي بالإنجليزي؟
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          {PLAN_LEVEL_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setPlanLevel(opt.value);
                                setWizardStep(2);
                              }}
                              className={cn(
                                "surface flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-right transition active:scale-[0.99]",
                                planLevel === opt.value
                                  ? "border-primary bg-primary/8"
                                  : "border-border/80 hover:border-primary/40",
                              )}
                            >
                              <div>
                                <p className="text-xs font-bold text-foreground">{opt.title}</p>
                                <p className="text-[10.5px] text-muted-foreground">{opt.desc}</p>
                              </div>
                              <ArrowLeft className="size-4 text-muted-foreground" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Step 2: Schedule Type */}
                    {wizardStep === 2 && (
                      <div className="space-y-2">
                        <div className="surface rounded-2xl border border-border/70 p-3">
                          <p className="text-xs font-bold text-foreground">
                            ممتاز ({planLevel})! هسة شنو نوع الجدول اللي تفضله؟
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          {PLAN_TYPE_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setPlanType(opt.value);
                                setWizardStep(3);
                              }}
                              className={cn(
                                "surface flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-right transition active:scale-[0.99]",
                                planType === opt.value
                                  ? "border-primary bg-primary/8"
                                  : "border-border/80 hover:border-primary/40",
                              )}
                            >
                              <div>
                                <p className="text-xs font-bold text-foreground">{opt.title}</p>
                                <p className="text-[10.5px] text-muted-foreground">{opt.desc}</p>
                              </div>
                              <ArrowLeft className="size-4 text-muted-foreground" />
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setWizardStep(1)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground"
                        >
                          <ArrowRight className="size-3.5" /> رجوع للمستوى
                        </button>
                      </div>
                    )}

                    {/* Step 3: Daily Time */}
                    {wizardStep === 3 && (
                      <div className="space-y-2">
                        <div className="surface rounded-2xl border border-border/70 p-3">
                          <p className="text-xs font-bold text-foreground">
                            شكد الوقت اللي تكدر تلتزم بيه يومياً للدراسة؟
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          {PLAN_TIME_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => {
                                setPlanTime(opt.value);
                                setWizardStep(4);
                              }}
                              className={cn(
                                "surface flex w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-right transition active:scale-[0.99]",
                                planTime === opt.value
                                  ? "border-primary bg-primary/8"
                                  : "border-border/80 hover:border-primary/40",
                              )}
                            >
                              <div>
                                <p className="text-xs font-bold text-foreground">{opt.title}</p>
                                <p className="text-[10.5px] text-muted-foreground">{opt.desc}</p>
                              </div>
                              <ArrowLeft className="size-4 text-muted-foreground" />
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => setWizardStep(2)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-muted-foreground"
                        >
                          <ArrowRight className="size-3.5" /> رجوع لنوع الجدول
                        </button>
                      </div>
                    )}

                    {/* Step 4: Focus & Generate */}
                    {wizardStep === 4 && (
                      <div className="space-y-2.5">
                        <div className="surface rounded-2xl border border-border/70 p-3">
                          <p className="text-xs font-bold text-foreground">
                            آخر سؤال: شنو أكثر شي تحب نركّز عليه بالخطة؟
                          </p>
                        </div>
                        <div className="grid grid-cols-1 gap-1.5">
                          {PLAN_FOCUS_OPTIONS.map((opt) => (
                            <button
                              key={opt.value}
                              type="button"
                              onClick={() => setPlanFocus(opt.value)}
                              className={cn(
                                "surface flex w-full items-center justify-between rounded-2xl border px-3.5 py-2 text-right transition active:scale-[0.99]",
                                planFocus === opt.value
                                  ? "border-primary bg-primary/8"
                                  : "border-border/80 hover:border-primary/40",
                              )}
                            >
                              <div>
                                <p className="text-xs font-bold text-foreground">{opt.title}</p>
                                <p className="text-[10.5px] text-muted-foreground">{opt.desc}</p>
                              </div>
                              {planFocus === opt.value && <Check className="size-4 text-primary" />}
                            </button>
                          ))}
                        </div>

                        <input
                          type="text"
                          value={planNotes}
                          onChange={(e) => setPlanNotes(e.target.value)}
                          placeholder="هدف إضافي اختياري (مثلاً: سفر، امتحان، عمل)..."
                          className="min-h-[38px] w-full rounded-xl border border-border bg-background/80 px-3 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/50"
                        />

                        {planError && (
                          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-[11px] font-semibold text-red-600 dark:text-red-400">
                            {planError}
                          </div>
                        )}

                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => setWizardStep(3)}
                            disabled={isGeneratingPlan}
                            className="rounded-xl border border-border bg-secondary px-3 py-2.5 text-xs font-semibold text-foreground transition active:scale-95"
                          >
                            رجوع
                          </button>
                          <button
                            type="button"
                            onClick={handleGenerateStructuredPlan}
                            disabled={isGeneratingPlan}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-primary-foreground shadow-sm transition active:scale-95 disabled:opacity-60"
                          >
                            {isGeneratingPlan ? (
                              <>
                                <Loader2 className="size-4 animate-spin" />
                                <span>جاري تصميم خطتك الشاملة...</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="size-4" />
                                <span>صمّم خطتي القوية الآن</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* Messages Stream for chat / correct / quiz */}
                <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
                  {messages.length === 0 ? (
                    <div className="space-y-3 py-2">
                      <div className="surface rounded-2xl border border-border/70 p-3.5 text-right">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                          <Sparkles className={cn("size-3.5", activePersona === "na" ? "text-pink-500" : "text-primary")} />
                          <span>
                            {activePersona === "na"
                              ? "NA — صديقتك اللي تضحّك وتعلّم"
                              : "NI — صديقك المحشّش واللماح"}
                          </span>
                        </div>
                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
                          {activePersona === "na"
                            ? "هلا والله! أني NA — سولف وياي بدون رسميات: نضحك، نقارن حجي الكتاب بحجي الشارع، نصحح جملك، ونختبرك بثواني!"
                            : "هلو عيني! أني NI — بدون مقدمات روبوتية ولا تضييع وقت: اسألني أي شي، أو جرّب تعدل جملتك وتاخذها مثل ما يكولوها الأجانب صدك!"}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <p className="text-[10.5px] font-semibold text-muted-foreground">
                          جرب بسرعة:
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {activeModeConfig.prompts.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => sendToNi(chip, activeMode)}
                              className="rounded-xl border border-border bg-secondary/80 px-3 py-1.5 text-xs font-semibold text-foreground transition hover:border-primary/40 active:scale-95"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={cn(
                            "flex flex-col gap-1",
                            msg.role === "user" ? "items-start" : "items-end",
                          )}
                        >
                          {msg.role === "model" && (
                            <span
                              className={cn(
                                "px-1.5 text-[9.5px] font-bold",
                                msg.persona === "na"
                                  ? "text-pink-600 dark:text-pink-400"
                                  : "text-primary",
                              )}
                            >
                              {msg.persona === "na" ? "NA" : "NI"}
                            </span>
                          )}
                          <div
                            className={cn(
                              "max-w-[92%] rounded-2xl px-3.5 py-2.5",
                              msg.role === "user"
                                ? "rounded-tr-sm bg-primary text-xs leading-relaxed text-primary-foreground"
                                : cn(
                                    "surface rounded-tl-sm border text-foreground",
                                    msg.persona === "na"
                                      ? "border-pink-400/35"
                                      : "border-border/80",
                                  ),
                            )}
                          >
                            {msg.role === "user" ? (
                              <p className="whitespace-pre-wrap">{msg.text}</p>
                            ) : (
                              <FormattedNiMessage text={msg.text} />
                            )}
                          </div>
                        </div>
                      ))}

                      {isSending && (
                        <div className="flex justify-end">
                          <div className="surface flex items-center gap-2 rounded-2xl rounded-tl-sm border border-border/80 px-3.5 py-2 text-xs text-muted-foreground">
                            <Loader2 className="size-3.5 animate-spin text-primary" />
                            <span>جاري الإجابة...</span>
                          </div>
                        </div>
                      )}

                      {!isSending && latestModelSuggestions.length > 0 && (
                        <div className="flex flex-wrap justify-end gap-1.5 pt-1">
                          {latestModelSuggestions.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => sendToNi(chip)}
                              className="rounded-xl border border-primary/25 bg-primary/8 px-2.5 py-1 text-[11px] font-semibold text-primary transition hover:bg-primary/15 active:scale-95"
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  <div ref={listEndRef} />
                </div>

                {messages.length > 0 && !isSending && (
                  <div className="flex gap-1.5 overflow-x-auto border-t border-border/50 px-3 py-1.5 no-scrollbar">
                    {activeModeConfig.prompts.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => sendToNi(chip, activeMode)}
                        className="shrink-0 rounded-lg bg-secondary/70 px-2.5 py-1 text-[10px] font-semibold text-muted-foreground transition hover:text-foreground active:scale-95"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendToNi(input);
                  }}
                  className="flex items-center gap-2 border-t border-border/70 bg-card/80 px-3 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))]"
                >
                  <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={
                      activePersona === "na"
                        ? activeModeConfig.placeholder.replace(/NI/g, "NA")
                        : activeModeConfig.placeholder
                    }
                    disabled={isSending}
                    className="min-h-[42px] flex-1 rounded-2xl border border-border bg-background/80 px-3.5 text-xs text-foreground outline-none placeholder:text-muted-foreground focus:border-primary/50"
                  />
                  <button
                    type="submit"
                    disabled={isSending || !input.trim()}
                    aria-label="إرسال"
                    className="grid size-[42px] shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground transition active:scale-95 disabled:opacity-45"
                  >
                    {isSending ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <Send className="size-4" />
                    )}
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </>
  );
}
