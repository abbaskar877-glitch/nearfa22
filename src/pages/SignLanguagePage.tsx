import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BookOpen,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Hand,
  Pause,
  Play,
  RotateCcw,
  Search,
  SkipBack,
  SkipForward,
  Sparkles,
  Star,
  User,
} from "lucide-react";
import { Link } from "react-router-dom";
import { FullBodySignStudio, type StudioSubMode } from "../components/FullBodySignStudio";
import { SignAvatar3D } from "../components/SignAvatar3D";
import { SignHandFigure } from "../components/SignHandFigure";
import { FULL_BODY_LANGUAGE_MAP } from "../lib/signLanguages/fullBodyCorpus";
import { Button } from "../components/ui/button";
import { usePrefs } from "../lib/prefs";
import {
  REGION_LABELS_AR,
  SIGN_ALPHABET_SYSTEMS,
  SIGN_MODULES,
  SIGN_SYSTEM_MAP,
  WORLD_SIGN_LANGUAGES,
  expandKoreanHangulToJamo,
  useSignLanguageProgress,
  type SignAlphabetSystem,
  type SignEntry,
  type WorldSignLanguageMeta,
  type WorldSignRegion,
} from "../lib/signLanguageData";
import { cn } from "../lib/utils";

type MainTab = "studio" | "world" | "alphabet" | "speller" | "modules";

function normalizeArabicLetter(ch: string, systemId: string): string {
  if (systemId === "arsl") {
    if (ch === "إ" || ch === "آ" || ch === "ا") return "أ";
    if (ch === "ى" || ch === "ئ") return "ي";
    if (ch === "ؤ") return "و";
  } else if (systemId === "irsl-fa" || systemId === "psl") {
    if (ch === "أ" || ch === "إ" || ch === "آ") return "ا";
    if (ch === "ي") return "ی";
    if (ch === "ك") return "ک";
    if (ch === "ة") return systemId === "psl" ? "ہ" : "ه";
  }
  return ch;
}

function buildSystemSymbolLookup(system: SignAlphabetSystem): Map<string, SignEntry> {
  const map = new Map<string, SignEntry>();
  for (const entry of system.entries) {
    const key =
      system.id === "tid"
        ? entry.symbol.toLocaleUpperCase("tr-TR")
        : entry.symbol.toUpperCase();
    if (!map.has(key)) {
      map.set(key, entry);
    }
    if (!map.has(entry.symbol)) {
      map.set(entry.symbol, entry);
    }
  }
  return map;
}

function parseSpellerTokensForSystem(
  raw: string,
  system: SignAlphabetSystem,
): Array<{ char: string; entry: SignEntry | null }> {
  const clean = raw.trim().slice(0, 32);
  if (!clean) return [];

  const lookup = buildSystemSymbolLookup(system);
  const chars = system.id === "ksl" ? expandKoreanHangulToJamo(clean) : Array.from(clean);
  const tokens: Array<{ char: string; entry: SignEntry | null }> = [];

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (ch === " ") {
      tokens.push({ char: " ", entry: null });
      continue;
    }

    // 1. Arabic ligature "لا"
    if (
      system.id === "arsl" &&
      ch === "ل" &&
      (chars[i + 1] === "ا" || chars[i + 1] === "أ" || chars[i + 1] === "إ")
    ) {
      tokens.push({ char: "لا", entry: lookup.get("لا") ?? null });
      i++;
      continue;
    }

    // 2. Multi-character digraphs / trigraphs (DGS SCH, LSE CH/LL/RR, CSL ZH/CH/SH)
    const upperThree = (ch + (chars[i + 1] ?? "") + (chars[i + 2] ?? "")).toUpperCase();
    if (upperThree === "SCH" && lookup.has("SCH")) {
      tokens.push({ char: "SCH", entry: lookup.get("SCH") ?? null });
      i += 2;
      continue;
    }
    const upperTwo = (ch + (chars[i + 1] ?? "")).toUpperCase();
    if (["CH", "LL", "RR", "ZH", "SH"].includes(upperTwo) && lookup.has(upperTwo)) {
      tokens.push({ char: upperTwo, entry: lookup.get(upperTwo) ?? null });
      i += 1;
      continue;
    }

    // 3. Exact or locale-aware uppercase match
    const upper =
      system.id === "tid" ? ch.toLocaleUpperCase("tr-TR") : ch.toUpperCase();
    if (lookup.has(upper)) {
      tokens.push({ char: upper, entry: lookup.get(upper) ?? null });
      continue;
    }

    // 4. Normalized Arabic / Persian / Urdu forms
    const norm = normalizeArabicLetter(ch, system.id);
    if (lookup.has(norm)) {
      tokens.push({ char: norm, entry: lookup.get(norm) ?? null });
      continue;
    }

    // 5. Fallback accent stripping for Latin systems (e.g. É -> E if system has no É)
    const stripped = upper.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    if (stripped && lookup.has(stripped)) {
      tokens.push({ char: upper, entry: lookup.get(stripped) ?? null });
    }
  }

  return tokens;
}

const HAND_TYPE_LABEL_AR: Record<WorldSignLanguageMeta["handType"], string> = {
  "one-handed": "بيد واحدة",
  "two-handed": "بكلتا اليدين",
  mixed: "يد أو يدين",
};

const REGION_ORDER: Array<WorldSignRegion | "all"> = [
  "all",
  "arab-mideast",
  "europe",
  "americas",
  "asia-pacific",
  "africa",
  "global",
];

export function SignLanguagePage() {
  const [prefs] = usePrefs();
  const isTablet = prefs.deviceMode === "tablet";
  const {
    progress,
    masteredSet,
    masteredCount,
    totalSigns,
    completedModuleCount,
    toggleMastered,
  } = useSignLanguageProgress();

  const [tab, setTab] = useState<MainTab>("studio");
  const [studioSubMode, setStudioSubMode] = useState<StudioSubMode>("signs");
  const [studioLangId, setStudioLangId] = useState<string>("arsl");
  const [alphaViewMode, setAlphaViewMode] = useState<"avatar" | "hand">("hand");
  const [spellerViewMode, setSpellerViewMode] = useState<"avatar" | "hand">("avatar");
  const [regionFilter, setRegionFilter] = useState<WorldSignRegion | "all">("all");
  const [worldQuery, setWorldQuery] = useState("");

  const [systemId, setSystemId] = useState<string>("arsl");
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [motionReplayKey, setMotionReplayKey] = useState<number>(0);

  // Live Fingerspelling Sandbox State
  const [spellerSystemId, setSpellerSystemId] = useState<string>("bsl");
  const [spellText, setSpellText] = useState("HELLO");
  const [spellIdx, setSpellIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [slowMode, setSlowMode] = useState(true);

  const activeSystem = useMemo(
    () => SIGN_SYSTEM_MAP.get(systemId) ?? SIGN_ALPHABET_SYSTEMS[0],
    [systemId],
  );
  const activeAlphabet = activeSystem.entries;
  const safeSelectedIdx = Math.min(selectedIdx, Math.max(0, activeAlphabet.length - 1));
  const activeLetter = activeAlphabet[safeSelectedIdx];

  const activeSpellerSystem = useMemo(
    () => SIGN_SYSTEM_MAP.get(spellerSystemId) ?? SIGN_ALPHABET_SYSTEMS[0],
    [spellerSystemId],
  );

  const spellerTokens = useMemo(
    () => parseSpellerTokensForSystem(spellText, activeSpellerSystem),
    [spellText, activeSpellerSystem],
  );
  const safeSpellIdx = Math.min(spellIdx, Math.max(0, spellerTokens.length - 1));
  const activeSpellToken = spellerTokens[safeSpellIdx] ?? null;

  const filteredWorldLanguages = useMemo(() => {
    const q = worldQuery.trim().toLowerCase();
    return WORLD_SIGN_LANGUAGES.filter((item) => {
      if (regionFilter !== "all" && item.region !== regionFilter) return false;
      if (!q) return true;
      return (
        item.countryAr.toLowerCase().includes(q) ||
        item.nameAr.toLowerCase().includes(q) ||
        item.nativeName.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.iso639_3.toLowerCase().includes(q) ||
        item.familyAr.toLowerCase().includes(q)
      );
    });
  }, [regionFilter, worldQuery]);

  useEffect(() => {
    setSelectedIdx(0);
    setMotionReplayKey(0);
  }, [systemId]);

  useEffect(() => {
    setSpellIdx(0);
    setIsPlaying(false);
  }, [spellText, spellerSystemId]);

  useEffect(() => {
    if (!isPlaying || spellerTokens.length === 0) return;
    const ms = slowMode ? 1250 : 750;
    const timer = window.setInterval(() => {
      setSpellIdx((prev) => {
        if (prev + 1 >= spellerTokens.length) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, ms);
    return () => window.clearInterval(timer);
  }, [isPlaying, slowMode, spellerTokens.length]);

  const openLanguageSystem = (targetSystemId: string) => {
    setSystemId(targetSystemId);
    setSelectedIdx(0);
    setTab("alphabet");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openSpellerForSystem = (targetSystem: SignAlphabetSystem) => {
    setSpellerSystemId(targetSystem.id);
    if (targetSystem.sampleWords.length > 0) {
      setSpellText(targetSystem.sampleWords[0]);
    }
    setTab("speller");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const openFullBodyStudio = (targetLangId: string) => {
    setStudioLangId(targetLangId);
    setTab("studio");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const progressPct = Math.round((masteredCount / Math.max(1, totalSigns)) * 100);

  return (
    <main
      className={cn(
        "mx-auto min-h-screen px-4 sm:px-5 pb-24 pt-6",
        isTablet ? "max-w-4xl" : "max-w-md lg:max-w-4xl",
      )}
    >
      {/* Header */}
      <header className="flex items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
          <Link to="/learn" aria-label="رجوع">
            <ChevronRight />
          </Link>
        </Button>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
          <Hand className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-bold">لغات الإشارة العالمية</h1>
          <p className="truncate text-[11px] text-muted-foreground tabular-nums">
            {WORLD_SIGN_LANGUAGES.length} لغة وطنية · {SIGN_ALPHABET_SYSTEMS.length} نظام أبجدي حقيقي ·{" "}
            {masteredCount}/{totalSigns} إشارة
          </p>
        </div>
        <span className="font-display text-xs font-bold tabular-nums text-primary">
          {progressPct}%
        </span>
      </header>

      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-500"
          style={{ width: `${Math.max(2, progressPct)}%` }}
        />
      </div>

      {/* 6 Clean Responsive Tabs */}
      <nav
        aria-label="أقسام لغة الإشارة"
        className="no-scrollbar mt-4 flex gap-1 overflow-x-auto rounded-xl bg-muted p-1 sm:grid sm:grid-cols-6"
      >
        <button
          type="button"
          onClick={() => {
            setTab("studio");
            setStudioSubMode("signs");
          }}
          className={cn(
            "flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-[11px] transition whitespace-nowrap",
            tab === "studio" && studioSubMode !== "bridge"
              ? "bg-card font-semibold text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <User className="size-3.5 shrink-0" />
          <span>الشخص الكامل</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("studio");
            setStudioSubMode("bridge");
          }}
          className={cn(
            "flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-[11px] transition whitespace-nowrap",
            tab === "studio" && studioSubMode === "bridge"
              ? "bg-card font-semibold text-primary shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Camera className="size-3.5 shrink-0" />
          <span>مترجم التخاطب</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("alphabet")}
          className={cn(
            "flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-[11px] transition whitespace-nowrap",
            tab === "alphabet"
              ? "bg-card font-semibold text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Hand className="size-3.5 shrink-0" />
          <span>الأبجديات 3D</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("speller")}
          className={cn(
            "flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-[11px] transition whitespace-nowrap",
            tab === "speller"
              ? "bg-card font-semibold text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Sparkles className="size-3.5 shrink-0" />
          <span>التهجئة</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("modules")}
          className={cn(
            "flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-[11px] transition whitespace-nowrap",
            tab === "modules"
              ? "bg-card font-semibold text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <BookOpen className="size-3.5 shrink-0" />
          <span>الدروس</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("world")}
          className={cn(
            "flex h-9 shrink-0 items-center justify-center gap-1 rounded-lg px-2.5 text-[11px] transition whitespace-nowrap",
            tab === "world"
              ? "bg-card font-semibold text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Globe2 className="size-3.5 shrink-0" />
          <span>أطلس العالم</span>
        </button>
      </nav>

      {/* ================================================================= */}
      {/* TAB 0: FULL-BODY 3D HUMAN SIGNER & CONVERSATION STUDIO            */}
      {/* ================================================================= */}
      {tab === "studio" && (
        <section className="mt-5 animate-rise" aria-label="استوديو الشخص الكامل ثلاثي الأبعاد">
          <FullBodySignStudio
            key={studioLangId}
            initialLangId={studioLangId}
            requestedSubMode={studioSubMode}
            onSubModeChange={setStudioSubMode}
            masteredIds={masteredSet}
            onToggleMastered={toggleMastered}
          />
        </section>
      )}

      {/* ================================================================= */}
      {/* TAB 1: WORLD SIGN LANGUAGES ATLAS                                 */}
      {/* ================================================================= */}
      {tab === "world" && (
        <section className="mt-5 space-y-4 animate-rise" aria-label="أطلس لغات الإشارة في العالم">
          <div className="surface rounded-2xl p-4">
            <h2 className="text-sm font-bold">
              كل لغة إشارة مستقلّة بتاريخها ونظامها (ليست لغة واحدة للجميع)
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              اختر أي دولة أو قارة لمعرفة عائلتها اللغوية الحقيقية (بيد واحدة مثل العربية والأمريكية
              والفرنسية والروسية واليابانية والكورية، أو بكلتا اليدين مثل البريطانية والأسترالية والهندية
              والتركية)، ثم افتح أبجديتها الفعلية ثلاثية الأبعاد مباشرة.
            </p>

            <div className="relative mt-3">
              <Search
                className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <input
                type="search"
                value={worldQuery}
                onChange={(e) => setWorldQuery(e.target.value)}
                placeholder="ابحث بالدولة أو اللغة أو الرمز (مثال: العراق، اليابان، BSL، rsl)..."
                className="h-10 w-full rounded-xl border border-input bg-background pl-3 pr-9 text-xs outline-none focus:border-primary"
              />
            </div>

            <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto pb-1">
              {REGION_ORDER.map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={cn(
                    "h-8 shrink-0 rounded-lg border px-3 text-[11px] font-semibold transition",
                    regionFilter === reg
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {REGION_LABELS_AR[reg]}
                </button>
              ))}
            </div>
          </div>

          <p className="px-1 text-[11px] font-medium text-muted-foreground tabular-nums">
            عرض {filteredWorldLanguages.length} من {WORLD_SIGN_LANGUAGES.length} لغة إشارة موثّقة
          </p>

          <div className={cn("grid gap-2.5", isTablet && "grid-cols-2")}>
            {filteredWorldLanguages.map((item) => {
              const targetSys = SIGN_SYSTEM_MAP.get(item.alphabetSystemId);
              return (
                <article
                  key={item.id}
                  className="surface flex flex-col justify-between rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold text-primary">
                        {item.countryAr}
                      </span>
                      <span dir="ltr" className="font-display text-[11px] font-bold text-muted-foreground">
                        {item.code}
                      </span>
                    </div>

                    <h3 className="mt-1 text-sm font-bold leading-snug">{item.nameAr}</h3>
                    <p dir="auto" className="text-[11px] text-muted-foreground">
                      {item.nativeName}
                    </p>

                    <p className="mt-2 text-[11px] font-medium text-foreground/85">
                      {HAND_TYPE_LABEL_AR[item.handType]} · {item.familyAr} · ISO {item.iso639_3}
                    </p>

                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                      {item.historicalNoteAr}
                    </p>
                  </div>

                  {targetSys && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
                      {FULL_BODY_LANGUAGE_MAP[targetSys.id] && (
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => openFullBodyStudio(targetSys.id)}
                          className="h-9 flex-1 rounded-xl text-xs font-semibold"
                        >
                          <User className="size-3.5" />
                          <span>الشخص الكامل</span>
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant={FULL_BODY_LANGUAGE_MAP[targetSys.id] ? "secondary" : "default"}
                        onClick={() => openLanguageSystem(targetSys.id)}
                        className="h-9 flex-1 rounded-xl text-xs font-semibold"
                      >
                        <span>الأبجدية ({targetSys.entries.length})</span>
                        <ArrowLeft className="size-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => openSpellerForSystem(targetSys)}
                        className="h-9 rounded-xl px-3 text-xs font-semibold"
                      >
                        تهجئة
                      </Button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* TAB 2: COMPLETE WORLD 3D ALPHABET INSPECTOR                       */}
      {/* ================================================================= */}
      {tab === "alphabet" && activeLetter && (
        <section className="mt-5 space-y-4 animate-rise" aria-label="الأبجديات الإشارية العالمية">
          {/* System Picker Strip */}
          <div className="surface rounded-2xl p-3">
            <label htmlFor="sign-system-select" className="block text-[11px] font-semibold text-muted-foreground">
              اختر نظام لغة الإشارة ({SIGN_ALPHABET_SYSTEMS.length} أبجدية ونظاماً حقيقياً)
            </label>
            <select
              id="sign-system-select"
              value={systemId}
              onChange={(e) => setSystemId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-xs font-semibold outline-none focus:border-primary"
            >
              {SIGN_ALPHABET_SYSTEMS.map((sys) => (
                <option key={sys.id} value={sys.id}>
                  {sys.shortCode} — {sys.nameAr} ({sys.entries.length})
                </option>
              ))}
            </select>

            <div className="no-scrollbar mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
              {SIGN_ALPHABET_SYSTEMS.map((sys) => (
                <button
                  key={sys.id}
                  type="button"
                  onClick={() => setSystemId(sys.id)}
                  className={cn(
                    "font-display h-7 shrink-0 rounded-lg border px-2.5 text-[11px] font-bold transition",
                    sys.id === systemId
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-muted-foreground hover:text-foreground",
                  )}
                >
                  {sys.shortCode}
                </button>
              ))}
            </div>

            <div className="mt-2.5 border-t border-border/60 pt-2.5 text-[11px] leading-relaxed text-muted-foreground">
              <p className="font-semibold text-foreground/90">
                {HAND_TYPE_LABEL_AR[activeSystem.handType]} · {activeSystem.scriptNameAr} ·{" "}
                {activeSystem.familyAr}
              </p>
              <p className="mt-0.5">{activeSystem.authenticityNoteAr}</p>
            </div>
          </div>

          {/* Focused 3D Stage */}
          <article className="surface rounded-3xl p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-[11px] text-muted-foreground">
                  {activeSystem.nameAr} · {safeSelectedIdx + 1} من {activeAlphabet.length}
                </p>
                <h2 className="mt-0.5 text-xl font-bold">{activeLetter.labelAr}</h2>
              </div>
              <span
                dir={activeSystem.scriptDirection}
                className="font-display grid min-w-12 shrink-0 place-items-center rounded-2xl bg-primary px-3 py-2 text-2xl font-bold text-primary-foreground"
              >
                {activeLetter.symbol}
              </span>
            </div>

            {/* View Toggle: Full Human Signer 3D vs Close-Up Hand */}
            <div className="mt-3 flex justify-center">
              <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setAlphaViewMode("avatar")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-semibold transition whitespace-nowrap",
                    alphaViewMode === "avatar"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <User className="size-3.5" />
                  <span>الشخص الكامل 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAlphaViewMode("hand")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-semibold transition whitespace-nowrap",
                    alphaViewMode === "hand"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Hand className="size-3.5" />
                  <span>تركيز اليد</span>
                </button>
              </div>
            </div>

            {/* Clean 3D Stage (automatically shows BOTH hands for BSL / TİD / ISL / two-hand letters!) */}
            {alphaViewMode === "avatar" ? (
              <div className="mt-3">
                <SignAvatar3D
                  pose={activeLetter.pose}
                  replayNonce={motionReplayKey}
                  compact
                />
              </div>
            ) : (
              <div className="mt-3 flex flex-col items-center justify-center rounded-2xl border border-border/70 bg-background/60 py-3">
                <SignHandFigure
                  pose={activeLetter.pose}
                  signId={activeLetter.id}
                  size="lg"
                  animate={Boolean(activeLetter.pose.motion && activeLetter.pose.motion !== "none")}
                  replayNonce={motionReplayKey}
                  showBodyZone={Boolean(activeLetter.pose.secondaryPose)}
                />
                {activeLetter.pose.motion && activeLetter.pose.motion !== "none" && (
                  <div className="mt-2 flex flex-col items-center gap-2">
                    <p className="text-xs font-medium text-primary">
                      {activeLetter.pose.motionHintAr}
                    </p>
                    <button
                      type="button"
                      onClick={() => setMotionReplayKey((k) => k + 1)}
                      className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-border bg-card px-3 text-xs font-semibold transition active:scale-95"
                    >
                      <RotateCcw className="size-3.5" />
                      <span>إعادة الحركة</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 space-y-2.5">
              <p className="text-sm font-semibold leading-relaxed">{activeLetter.shapeAr}</p>
              <ol className="space-y-1.5 text-xs leading-relaxed text-muted-foreground">
                {activeLetter.stepsAr.map((step, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <span className="font-display mt-0.5 grid size-4 shrink-0 place-items-center rounded-full bg-muted text-[10px] font-bold text-foreground">
                      {i + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
              {activeLetter.tipAr && (
                <p className="rounded-xl bg-muted/70 px-3 py-2 text-[11px] leading-relaxed text-foreground/90">
                  {activeLetter.tipAr}
                </p>
              )}
            </div>

            {/* Prev / Mastered / Next Bar */}
            <div className="mt-5 flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="السابق"
                disabled={safeSelectedIdx === 0}
                onClick={() => {
                  setSelectedIdx((i) => Math.max(0, i - 1));
                  setMotionReplayKey(0);
                }}
                className="size-10 shrink-0 rounded-xl"
              >
                <ChevronRight className="size-4" />
              </Button>

              <button
                type="button"
                onClick={() => toggleMastered(activeLetter.id)}
                className={cn(
                  "flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition active:scale-[0.98]",
                  masteredSet.has(activeLetter.id)
                    ? "border-success/40 bg-success/15 text-success"
                    : "border-border bg-card text-foreground hover:bg-muted",
                )}
              >
                <Check className="size-4" />
                <span>{masteredSet.has(activeLetter.id) ? "تم حفظ هذا الرمز" : "علّم كمتقَن"}</span>
              </button>

              <Button
                type="button"
                variant="secondary"
                size="icon"
                aria-label="التالي"
                disabled={safeSelectedIdx >= activeAlphabet.length - 1}
                onClick={() => {
                  setSelectedIdx((i) => Math.min(activeAlphabet.length - 1, i + 1));
                  setMotionReplayKey(0);
                }}
                className="size-10 shrink-0 rounded-xl"
              >
                <ChevronLeft className="size-4" />
              </Button>
            </div>
          </article>

          {/* Selectable Grid */}
          <div>
            <p className="mb-2 text-xs font-medium text-muted-foreground">
              اختر أي حرف أو مقطع للانتقال إليه مباشرة
            </p>
            <div
              dir={activeSystem.scriptDirection}
              className="grid grid-cols-6 gap-2 sm:grid-cols-7"
            >
              {activeAlphabet.map((item, idx) => {
                const selected = idx === safeSelectedIdx;
                const mastered = masteredSet.has(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setSelectedIdx(idx);
                      setMotionReplayKey(0);
                    }}
                    className={cn(
                      "relative grid h-11 place-items-center rounded-xl border px-1 text-sm font-bold transition active:scale-95",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : mastered
                          ? "border-success/40 bg-success/10 text-foreground"
                          : "border-border bg-card text-foreground hover:bg-muted",
                    )}
                  >
                    <span className="font-display truncate">{item.symbol}</span>
                    {mastered && !selected && (
                      <Check
                        className="absolute left-1 top-1 size-2.5 text-success"
                        strokeWidth={3}
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* TAB 3: MULTI-LANGUAGE LIVE FINGERSPELLING SPELLER                 */}
      {/* ================================================================= */}
      {tab === "speller" && (
        <section className="mt-5 space-y-4 animate-rise" aria-label="تهجئة الكلمات بلغات العالم">
          <div className="surface rounded-3xl p-5">
            <label htmlFor="speller-sys-select" className="block text-[11px] font-semibold text-muted-foreground">
              لغة الإشارة المستهدفة للتهجئة الحية
            </label>
            <select
              id="speller-sys-select"
              value={spellerSystemId}
              onChange={(e) => {
                const nextId = e.target.value;
                setSpellerSystemId(nextId);
                const nextSys = SIGN_SYSTEM_MAP.get(nextId);
                if (nextSys?.sampleWords[0]) {
                  setSpellText(nextSys.sampleWords[0]);
                }
              }}
              className="mt-1.5 h-10 w-full rounded-xl border border-input bg-background px-3 text-xs font-semibold outline-none focus:border-primary"
            >
              {SIGN_ALPHABET_SYSTEMS.filter((s) => s.id !== "is").map((sys) => (
                <option key={sys.id} value={sys.id}>
                  {sys.shortCode} — {sys.nameAr} ({HAND_TYPE_LABEL_AR[sys.handType]})
                </option>
              ))}
            </select>

            <label htmlFor="sign-speller-input" className="mt-3 block text-xs font-semibold">
              اكتب كلمة أو اسماً بلغة {activeSpellerSystem.shortCode}
            </label>
            <input
              id="sign-speller-input"
              type="text"
              maxLength={32}
              value={spellText}
              onChange={(e) => setSpellText(e.target.value)}
              placeholder={`مثال: ${activeSpellerSystem.sampleWords[0] ?? "HELLO"}`}
              dir={activeSpellerSystem.scriptDirection}
              className="mt-2 h-11 w-full rounded-xl border border-input bg-background px-3.5 text-sm font-medium outline-none focus:border-primary"
            />

            {/* Quick preset sample words for chosen language */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {activeSpellerSystem.sampleWords.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setSpellText(preset)}
                  className={cn(
                    "h-7 rounded-lg border px-2.5 text-[11px] font-medium transition",
                    spellText.trim() === preset
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-muted/60 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {preset}
                </button>
              ))}
            </div>

            {/* View Toggle for Speller */}
            <div className="mt-3 flex justify-center">
              <div className="inline-flex rounded-xl border border-border bg-muted/40 p-1 text-xs">
                <button
                  type="button"
                  onClick={() => setSpellerViewMode("avatar")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-semibold transition whitespace-nowrap",
                    spellerViewMode === "avatar"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <User className="size-3.5" />
                  <span>الشخص الكامل 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSpellerViewMode("hand")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1 font-semibold transition whitespace-nowrap",
                    spellerViewMode === "hand"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Hand className="size-3.5" />
                  <span>تركيز اليد</span>
                </button>
              </div>
            </div>

            {/* Active 3D Display */}
            <div className="mt-3 flex flex-col items-center justify-center rounded-2xl border border-border/70 bg-background/60 p-3">
              {spellerTokens.length === 0 ? (
                <p className="px-4 py-12 text-center text-xs text-muted-foreground">
                  اكتب أحرفاً من أبجدية ({activeSpellerSystem.shortCode}) أو اضغط أحد الأمثلة أعلاه لبدء التهجئة الحية
                </p>
              ) : activeSpellToken?.entry ? (
                <>
                  {spellerViewMode === "avatar" ? (
                    <SignAvatar3D
                      pose={activeSpellToken.entry.pose}
                      replayNonce={safeSpellIdx}
                      compact
                      minimal
                      liveCaption={{
                        ar: activeSpellToken.entry.labelAr,
                        gloss: `${activeSpellerSystem.shortCode} · ${activeSpellToken.char}`,
                      }}
                    />
                  ) : (
                    <SignHandFigure
                      pose={activeSpellToken.entry.pose}
                      signId={activeSpellToken.entry.id}
                      size="lg"
                      animate={Boolean(
                        activeSpellToken.entry.pose.motion &&
                          activeSpellToken.entry.pose.motion !== "none",
                      )}
                      replayNonce={safeSpellIdx}
                      showBodyZone={Boolean(activeSpellToken.entry.pose.secondaryPose)}
                    />
                  )}
                  <div className="mt-2 px-3 text-center">
                    <span className="font-display text-2xl font-bold text-primary">
                      {activeSpellToken.char}
                    </span>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {activeSpellToken.entry.shapeAr}
                    </p>
                  </div>
                </>
              ) : (
                <div className="py-14 text-center">
                  <p className="text-sm font-semibold">مسافة قصيرة</p>
                  <p className="mt-1 text-xs text-muted-foreground">فاصل بين الكلمات</p>
                </div>
              )}
            </div>

            {/* Playback Controls */}
            {spellerTokens.length > 0 && (
              <>
                <div className="mt-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label="الحرف السابق"
                      disabled={safeSpellIdx === 0}
                      onClick={() => {
                        setIsPlaying(false);
                        setSpellIdx((i) => Math.max(0, i - 1));
                      }}
                      className="size-10 rounded-xl"
                    >
                      <SkipForward className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      onClick={() => {
                        if (!isPlaying && safeSpellIdx >= spellerTokens.length - 1) {
                          setSpellIdx(0);
                        }
                        setIsPlaying((p) => !p);
                      }}
                      className="h-10 rounded-xl px-4 text-xs font-semibold"
                    >
                      {isPlaying ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                      <span>{isPlaying ? "إيقاف" : "تشغيل التهجئة"}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon"
                      aria-label="الحرف التالي"
                      disabled={safeSpellIdx >= spellerTokens.length - 1}
                      onClick={() => {
                        setIsPlaying(false);
                        setSpellIdx((i) => Math.min(spellerTokens.length - 1, i + 1));
                      }}
                      className="size-10 rounded-xl"
                    >
                      <SkipBack className="size-4" />
                    </Button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSlowMode((s) => !s)}
                    className="h-9 rounded-xl border border-border bg-card px-3 text-[11px] font-semibold transition active:scale-95"
                  >
                    السرعة: {slowMode ? "بطيء" : "عادي"}
                  </button>
                </div>

                {/* Clickable Sequence Strip */}
                <div
                  className="no-scrollbar mt-4 flex gap-1.5 overflow-x-auto pb-1"
                  dir={activeSpellerSystem.scriptDirection}
                >
                  {spellerTokens.map((tok, i) => (
                    <button
                      key={`${i}-${tok.char}`}
                      type="button"
                      onClick={() => {
                        setIsPlaying(false);
                        setSpellIdx(i);
                      }}
                      className={cn(
                        "font-display grid min-w-9 h-9 px-1.5 shrink-0 place-items-center rounded-xl border text-xs font-bold transition",
                        i === safeSpellIdx
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-card text-foreground hover:bg-muted",
                      )}
                    >
                      {tok.char === " " ? "·" : tok.char}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      {/* ================================================================= */}
      {/* TAB 4: STRUCTURED MODULES (STEP-BY-STEP LESSONS)                   */}
      {/* ================================================================= */}
      {tab === "modules" && (
        <section className="mt-5 space-y-3 animate-rise" aria-label="وحدات تعلّم لغة الإشارة">
          <div className="px-1">
            <h2 className="text-sm font-bold">
              خطة الإتقان العالمية · {completedModuleCount}/{SIGN_MODULES.length} وحدات مكتملة
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              تشمل العربية والأمريكية والبريطانية بكلتا اليدين والتركية والأوروبية والروسية وآسيا والإشارة الدولية.
            </p>
          </div>

          <div className={cn("grid gap-3", isTablet && "grid-cols-2")}>
            {SIGN_MODULES.map((mod) => {
              const modResult = progress.completedModules[mod.id];
              const doneCount = mod.signIds.filter((id) => masteredSet.has(id)).length;
              const isDone = Boolean(modResult && modResult.stars > 0);
              const pct = Math.round((doneCount / Math.max(1, mod.signIds.length)) * 100);

              return (
                <article
                  key={mod.id}
                  className="surface flex flex-col justify-between rounded-2xl p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                        الوحدة {mod.number} · {mod.signIds.length} إشارة
                      </span>
                      {isDone && (
                        <span className="flex items-center gap-0.5" aria-label={`${modResult.stars} نجوم`}>
                          {[1, 2, 3].map((st) => (
                            <Star
                              key={st}
                              className={cn(
                                "size-3.5",
                                st <= modResult.stars
                                  ? "fill-reward text-reward"
                                  : "text-muted-foreground/30",
                              )}
                            />
                          ))}
                        </span>
                      )}
                    </div>

                    <h3 className="mt-1.5 text-sm font-bold leading-snug">{mod.titleAr}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      {mod.descriptionAr}
                    </p>
                  </div>

                  <div className="mt-4">
                    <div className="mb-2 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                      <span>المُتقَن</span>
                      <span>
                        {doneCount}/{mod.signIds.length} ({pct}%)
                      </span>
                    </div>
                    <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          isDone ? "bg-success" : "bg-primary",
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <Button
                      asChild
                      variant={isDone ? "secondary" : "default"}
                      className="h-10 w-full rounded-xl text-xs font-semibold"
                    >
                      <Link to={`/sign-language/lesson/${mod.id}`}>
                        <Play className="size-3.5" />
                        <span>{isDone ? "مراجعة الوحدة" : doneCount > 0 ? "متابعة التعلم" : "ابدأ الوحدة"}</span>
                      </Link>
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </main>
  );
}
