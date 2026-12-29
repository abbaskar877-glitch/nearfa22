import { useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  Briefcase,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  Search,
  Square,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getLangInfo, getTargetTextDir, speak, stopAllSpeech, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

const DONE_KEY = "nearfa-roleplay-done-v1";
const BANK_PAGE_SIZE = 18;

function loadDoneIds(): string[] {
  try {
    const raw = localStorage.getItem(DONE_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function saveDoneIds(ids: string[]) {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event("lugha-sync"));
  } catch {
    // ignore
  }
}

function deterministicOrder<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) | 0;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) | 0;
    const j = Math.abs(seed) % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function normalizeTextForMatch(text: string): string {
  return text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenOverlapScore(spoken: string, target: string): number {
  const aWords = new Set(normalizeTextForMatch(spoken).split(" ").filter(Boolean));
  const bWords = normalizeTextForMatch(target).split(" ").filter(Boolean);
  if (bWords.length === 0) return 0;
  let hits = 0;
  for (const w of bWords) {
    if (aWords.has(w)) hits += 1;
  }
  return hits / bWords.length;
}

function getSpeechRecTag(langCode: string): string {
  const clean = langCode.trim().toLowerCase();
  const map: Record<string, string> = {
    en: "en-US",
    "en-gb": "en-GB",
    fr: "fr-FR",
    es: "es-ES",
    de: "de-DE",
    tr: "tr-TR",
    it: "it-IT",
    pt: "pt-BR",
    ru: "ru-RU",
    ja: "ja-JP",
    ko: "ko-KR",
    zh: "zh-CN",
    fa: "fa-IR",
    ar: "ar-SA",
    hi: "hi-IN",
    nl: "nl-NL",
    sv: "sv-SE",
    pl: "pl-PL",
    id: "id-ID",
  };
  return map[clean] || clean.split("-")[0] || "en-US";
}

type SpeechRecCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
};

function getSpeechRecCtor(): SpeechRecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecCtor;
    webkitSpeechRecognition?: SpeechRecCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

interface ScenarioSummary {
  id: string;
  category: string;
  titleAr: string;
  settingAr: string;
  levelAr: string;
  isInterview?: boolean;
  stepsCount: number;
}

interface ChoiceObj {
  id: string;
  text: string;
  ar: string;
  pron?: string;
  quality: "best" | "acceptable" | "mistake";
  feedbackAr: string;
}

interface ScenarioDetail {
  id: string;
  category: string;
  titleAr: string;
  settingAr: string;
  levelAr: string;
  steps: Array<{
    partnerRoleAr: string;
    partnerLine: string;
    partnerAr: string;
    partnerPron?: string;
    userPromptAr: string;
    hintAr: string;
    choices: ChoiceObj[];
  }>;
}

interface InterviewBankItem {
  id: string;
  theme: string;
  roleTagAr: string;
  question: string;
  questionAr: string;
  questionPron?: string;
  weakAnswer: string;
  weakReasonAr: string;
  strongAnswer: string;
  strongWhyAr: string;
  strongPron?: string;
  tipAr: string;
}

interface CompletedTurn {
  partnerLine: string;
  partnerAr: string;
  userLine: string;
  userAr: string;
}

export function RoleplayPage() {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const [tab, setTab] = useState<"scenarios" | "bank" | "mock">("scenarios");
  const [category, setCategory] = useState<string>("all");
  const [doneIds, setDoneIds] = useState<string[]>(() => loadDoneIds());

  // Scenario Theater State
  const [activeScenarioId, setActiveScenarioId] = useState<string | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [history, setHistory] = useState<CompletedTurn[]>([]);
  const [pickedChoice, setPickedChoice] = useState<ChoiceObj | null>(null);
  const [showArabic, setShowArabic] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [slowMode, setSlowMode] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isReplayingFull, setIsReplayingFull] = useState(false);
  const replayTimerRef = useRef<number | null>(null);

  // Interview Bank State
  const [bankTheme, setBankTheme] = useState("all");
  const [bankSearchInput, setBankSearchInput] = useState("");
  const [bankSearch, setBankSearch] = useState("");
  const [bankPage, setBankPage] = useState(0);

  // Mock Interview Simulator State
  const [mockSeed, setMockSeed] = useState(0);
  const [mockIdx, setMockIdx] = useState(0);
  const [mockReveal, setMockReveal] = useState(false);
  const [mockScores, setMockScores] = useState<Record<string, "confident" | "review">>({});
  const [mockFinished, setMockFinished] = useState(false);

  // Mic State
  const [isListening, setIsListening] = useState(false);
  const [micTranscript, setMicTranscript] = useState<string | null>(null);
  const [micStatus, setMicStatus] = useState<"matched" | "retry" | null>(null);
  const recRef = useRef<InstanceType<SpeechRecCtor> | null>(null);
  const supportsSpeechRec = useMemo(() => Boolean(getSpeechRecCtor()), []);

  const speechRate = slowMode ? 0.72 : 0.92;
  const dir = getTargetTextDir(lang);
  const langInfo = getLangInfo(lang);

  useEffect(() => {
    setBankPage(0);
    setActiveScenarioId(null);
  }, [lang]);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setBankSearch(bankSearchInput.trim());
      setBankPage(0);
    }, 240);
    return () => window.clearTimeout(t);
  }, [bankSearchInput]);

  useEffect(() => {
    return () => {
      stopAllSpeech();
      if (replayTimerRef.current !== null) window.clearTimeout(replayTimerRef.current);
      if (recRef.current) {
        try {
          recRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Queries
  const catalogQ = useQuery<{
    categories: Array<{ id: string; labelAr: string }>;
    categoryCounts: Record<string, number>;
    scenarios: ScenarioSummary[];
    interviewThemes: Array<{ id: string; labelAr: string }>;
    interviewThemeCounts: Record<string, number>;
    interviewBankTotal: number;
  }>({
    queryKey: ["roleplay-catalog", lang],
    queryFn: async () => {
      const r = await fetch(`/api/roleplay/catalog?lang=${encodeURIComponent(lang)}`);
      if (!r.ok) throw new Error("Failed loading catalog");
      return r.json();
    },
  });

  const scenarioQ = useQuery<{ lang: string; scenario: ScenarioDetail }>({
    queryKey: ["roleplay-scenario", activeScenarioId, lang],
    enabled: Boolean(activeScenarioId),
    queryFn: async () => {
      const r = await fetch(
        `/api/roleplay/scenario/${encodeURIComponent(activeScenarioId!)}?lang=${encodeURIComponent(lang)}`,
      );
      if (!r.ok) throw new Error("Failed loading scenario");
      return r.json();
    },
  });

  const bankQ = useQuery<{
    lang: string;
    total: number;
    page: number;
    totalPages: number;
    themes: Array<{ id: string; labelAr: string }>;
    items: InterviewBankItem[];
  }>({
    queryKey: ["interview-bank", lang, bankTheme, bankSearch, bankPage],
    enabled: tab === "bank",
    queryFn: async () => {
      const qs = new URLSearchParams({
        lang,
        theme: bankTheme,
        search: bankSearch,
        page: String(bankPage),
        pageSize: String(BANK_PAGE_SIZE),
      });
      const r = await fetch(`/api/roleplay/interview-bank?${qs.toString()}`);
      if (!r.ok) throw new Error("Failed loading bank");
      return r.json();
    },
    placeholderData: keepPreviousData,
  });

  const mockQ = useQuery<{ lang: string; questions: InterviewBankItem[] }>({
    queryKey: ["mock-interview", lang, bankTheme, mockSeed],
    enabled: tab === "mock",
    queryFn: async () => {
      const qs = new URLSearchParams({ lang, theme: bankTheme, count: "8" });
      const r = await fetch(`/api/roleplay/mock-interview?${qs.toString()}`);
      if (!r.ok) throw new Error("Failed loading mock interview");
      return r.json();
    },
  });

  const activeScenario = scenarioQ.data?.scenario ?? null;
  const currentStep =
    activeScenario && !isCompleted ? activeScenario.steps[stepIdx] ?? null : null;

  const orderedChoices = useMemo(() => {
    if (!activeScenario || !currentStep) return [];
    return deterministicOrder(currentStep.choices, `${activeScenario.id}-${stepIdx}`);
  }, [activeScenario, currentStep, stepIdx]);

  // Auto-speak partner prompt in theater
  useEffect(() => {
    if (!activeScenario || isCompleted || !currentStep) return;
    const t = window.setTimeout(() => {
      speak(currentStep.partnerLine, lang, speechRate, `rp-p-${stepIdx}`);
    }, 200);
    return () => window.clearTimeout(t);
  }, [activeScenario?.id, stepIdx, isCompleted, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const catalog = catalogQ.data;
  const scenarios = useMemo(() => {
    const list = catalog?.scenarios ?? [];
    return category === "all" ? list : list.filter((s) => s.category === category);
  }, [catalog?.scenarios, category]);

  // Auto-speak mock interviewer question
  const mockQuestions = mockQ.data?.questions ?? [];
  const currentMockQ = mockQuestions[mockIdx] ?? null;

  useEffect(() => {
    if (tab !== "mock" || mockFinished || !currentMockQ) return;
    const t = window.setTimeout(() => {
      speak(currentMockQ.question, lang, 0.92, `mock-q-${mockIdx}`);
    }, 200);
    return () => window.clearTimeout(t);
  }, [tab, mockIdx, mockFinished, currentMockQ?.id, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  const startScenario = (id: string) => {
    stopAllSpeech();
    setActiveScenarioId(id);
    setStepIdx(0);
    setHistory([]);
    setPickedChoice(null);
    setShowHint(false);
    setIsCompleted(false);
    setIsReplayingFull(false);
    setMicTranscript(null);
    setMicStatus(null);
  };

  const exitScenario = () => {
    stopAllSpeech();
    if (replayTimerRef.current !== null) window.clearTimeout(replayTimerRef.current);
    setIsReplayingFull(false);
    setActiveScenarioId(null);
  };

  const handleSelectChoice = (choice: ChoiceObj) => {
    if (!activeScenario || !currentStep) return;
    setPickedChoice(choice);
    setMicTranscript(null);
    setMicStatus(null);
    if (choice.quality !== "mistake") {
      speak(choice.text, lang, speechRate, `rp-u-${stepIdx}`);
    }
  };

  const handleAdvance = () => {
    if (!activeScenario || !currentStep || !pickedChoice || pickedChoice.quality === "mistake") {
      return;
    }
    const nextHistory: CompletedTurn[] = [
      ...history,
      {
        partnerLine: currentStep.partnerLine,
        partnerAr: currentStep.partnerAr,
        userLine: pickedChoice.text,
        userAr: pickedChoice.ar,
      },
    ];
    setHistory(nextHistory);
    setPickedChoice(null);
    setShowHint(false);
    setMicTranscript(null);
    setMicStatus(null);

    if (stepIdx + 1 >= activeScenario.steps.length) {
      setIsCompleted(true);
      if (!doneIds.includes(activeScenario.id)) {
        const nextDone = [...doneIds, activeScenario.id];
        setDoneIds(nextDone);
        saveDoneIds(nextDone);
      }
    } else {
      setStepIdx((i) => i + 1);
    }
  };

  const handleVoiceSpeak = (targetMode: "scenario" | "mock") => {
    const Ctor = getSpeechRecCtor();
    if (!Ctor) return;

    if (isListening && recRef.current) {
      try {
        recRef.current.stop();
      } catch {
        // ignore
      }
      setIsListening(false);
      return;
    }

    stopAllSpeech();
    const rec = new Ctor();
    rec.lang = getSpeechRecTag(lang);
    rec.interimResults = false;
    rec.maxAlternatives = 2;
    recRef.current = rec;
    setIsListening(true);
    setMicTranscript(null);
    setMicStatus(null);

    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript ?? "";
      setMicTranscript(spoken);
      if (targetMode === "scenario" && currentStep) {
        const validChoices = currentStep.choices.filter((c) => c.quality !== "mistake");
        let bestChoice = validChoices[0];
        let bestScore = 0;
        for (const vc of validChoices) {
          const s = tokenOverlapScore(spoken, vc.text);
          if (s > bestScore) {
            bestScore = s;
            bestChoice = vc;
          }
        }
        if (bestChoice && bestScore >= 0.42) {
          setMicStatus("matched");
          setPickedChoice(bestChoice);
        } else {
          setMicStatus("retry");
        }
      } else if (targetMode === "mock") {
        setMockReveal(true);
      }
      setIsListening(false);
    };

    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    try {
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const playFullConversation = () => {
    if (!activeScenario || history.length === 0) return;
    if (isReplayingFull) {
      stopAllSpeech();
      if (replayTimerRef.current !== null) window.clearTimeout(replayTimerRef.current);
      setIsReplayingFull(false);
      return;
    }

    setIsReplayingFull(true);
    const lines: string[] = [];
    for (const h of history) lines.push(h.partnerLine, h.userLine);

    let cursor = 0;
    const playNext = () => {
      if (cursor >= lines.length) {
        setIsReplayingFull(false);
        return;
      }
      const line = lines[cursor];
      speak(line, lang, speechRate, `rp-full-${cursor}`);
      const approxMs = Math.max(2200, Math.min(6000, line.split(" ").length * 420));
      cursor += 1;
      replayTimerRef.current = window.setTimeout(playNext, approxMs);
    };
    playNext();
  };

  const resetMockSession = () => {
    stopAllSpeech();
    setMockSeed((s) => s + 1);
    setMockIdx(0);
    setMockReveal(false);
    setMockScores({});
    setMockFinished(false);
    setMicTranscript(null);
  };

  // ============================================================================
  // RENDER: ACTIVE SCENARIO THEATER
  // ============================================================================
  if (activeScenarioId) {
    if (scenarioQ.isError) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="max-w-sm rounded-2xl border border-border bg-card p-6 text-center space-y-3">
            <p className="text-sm font-bold text-foreground">تعذّر تحميل هذا الحوار الآن</p>
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => scenarioQ.refetch()}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
              >
                إعادة المحاولة
              </button>
              <button
                type="button"
                onClick={exitScenario}
                className="rounded-xl border border-border px-4 py-2 text-xs font-medium text-muted-foreground"
              >
                رجوع
              </button>
            </div>
          </div>
        </div>
      );
    }

    if (scenarioQ.isLoading || !activeScenario) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center p-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span>جاري تحضير المحادثة بـ {langInfo.name}...</span>
          </div>
        </div>
      );
    }

    const totalSteps = activeScenario.steps.length;
    const progressPct = isCompleted
      ? 100
      : Math.round(
          ((stepIdx + (pickedChoice && pickedChoice.quality !== "mistake" ? 1 : 0)) / totalSteps) *
            100,
        );

    return (
      <div className="min-h-screen bg-background pb-24">
        <div className="mx-auto max-w-2xl px-4 pt-4">
          <div className="flex items-center justify-between gap-2 pb-3">
            <button
              type="button"
              onClick={exitScenario}
              className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
            >
              <ChevronRight className="h-4 w-4" />
              <span>كل المواقف</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlowMode((s) => !s)}
                className={cn(
                  "rounded-xl border px-2.5 py-1 text-xs font-medium transition",
                  slowMode
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {slowMode ? "بطيء 0.7x" : "سرعة عادية"}
              </button>
              <button
                type="button"
                onClick={() => setShowArabic((v) => !v)}
                className={cn(
                  "rounded-xl border px-2.5 py-1 text-xs font-medium transition",
                  showArabic
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {showArabic ? "الترجمة ظاهرة" : "إخفاء الترجمة"}
              </button>
            </div>
          </div>

          <div className="mb-5 space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <h1 className="text-lg font-bold text-foreground">
                {activeScenario.titleAr} ({langInfo.flag} {langInfo.name})
              </h1>
              <span className="text-xs font-medium text-muted-foreground">
                {isCompleted ? "مكتمل" : `${stepIdx + 1} / ${totalSteps}`}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {history.length > 0 && (
            <div className="mb-5 space-y-3">
              {history.map((turn, idx) => (
                <div key={idx} className="space-y-2">
                  <div className="flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => speak(turn.partnerLine, lang, speechRate)}
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition hover:bg-primary/10 hover:text-primary"
                      aria-label="استماع"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-border bg-card px-4 py-2.5">
                      <p className="text-sm font-medium text-foreground" dir={dir}>
                        {turn.partnerLine}
                      </p>
                      {showArabic && (
                        <p className="mt-1 text-xs text-muted-foreground">{turn.partnerAr}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-start justify-end gap-2.5">
                    <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-primary/10 px-4 py-2.5">
                      <p className="text-sm font-semibold text-foreground" dir={dir}>
                        {turn.userLine}
                      </p>
                      {showArabic && (
                        <p className="mt-1 text-xs text-muted-foreground">{turn.userAr}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => speak(turn.userLine, lang, speechRate)}
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary transition hover:bg-primary/20"
                      aria-label="استماع لردك"
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {currentStep && !isCompleted && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-border bg-card p-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold text-primary">
                    {currentStep.partnerRoleAr}
                  </span>
                  <button
                    type="button"
                    onClick={() => speak(currentStep.partnerLine, lang, speechRate)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-muted px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-muted/80"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                    <span>استمع</span>
                  </button>
                </div>

                <p className="text-lg font-semibold leading-relaxed text-foreground" dir={dir}>
                  {currentStep.partnerLine}
                </p>
                {currentStep.partnerPron && (
                  <p className="mt-1 text-xs text-muted-foreground">{currentStep.partnerPron}</p>
                )}
                {showArabic && (
                  <p className="mt-2 text-sm text-muted-foreground">{currentStep.partnerAr}</p>
                )}
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground">دورك في الرد</p>
                    <h2 className="mt-0.5 text-base font-bold text-foreground">
                      {currentStep.userPromptAr}
                    </h2>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setShowHint((h) => !h)}
                      className="inline-flex items-center gap-1 rounded-xl border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition hover:text-foreground"
                    >
                      <HelpCircle className="h-3.5 w-3.5" />
                      <span>تلميح</span>
                    </button>

                    {supportsSpeechRec && (
                      <button
                        type="button"
                        onClick={() => handleVoiceSpeak("scenario")}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition",
                          isListening
                            ? "bg-rose-500 text-white"
                            : "bg-primary/10 text-primary hover:bg-primary/20",
                        )}
                      >
                        {isListening ? (
                          <>
                            <MicOff className="h-3.5 w-3.5" />
                            <span>يستمع...</span>
                          </>
                        ) : (
                          <>
                            <Mic className="h-3.5 w-3.5" />
                            <span>انطق بصوتك</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {showHint && (
                  <p
                    className="rounded-xl bg-muted/60 px-3.5 py-2.5 text-xs font-medium text-muted-foreground"
                    dir="ltr"
                  >
                    {currentStep.hintAr}
                  </p>
                )}

                {micTranscript && (
                  <div
                    className={cn(
                      "rounded-xl px-3.5 py-2.5 text-xs",
                      micStatus === "matched"
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-300",
                    )}
                  >
                    <span className="font-semibold">
                      {micStatus === "matched"
                        ? "ممتاز! نطقك واضح وطابق الرد الصحيح: "
                        : "سمعنا: "}
                    </span>
                    <span dir={dir}>"{micTranscript}"</span>
                    {micStatus === "retry" && " — جرّب ببطء أو اختر الرد المناسب بالأسفل."}
                  </div>
                )}

                <div className="space-y-2.5">
                  {orderedChoices.map((choice) => {
                    const isSelected = pickedChoice?.id === choice.id;
                    const isMistake = isSelected && choice.quality === "mistake";
                    const isAccepted = isSelected && choice.quality !== "mistake";

                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => handleSelectChoice(choice)}
                        className={cn(
                          "w-full rounded-xl border p-3.5 text-start transition",
                          !isSelected && "border-border bg-background hover:border-primary/40 hover:bg-muted/30",
                          isMistake && "border-rose-500/60 bg-rose-500/5",
                          isAccepted && "border-emerald-500/60 bg-emerald-500/5",
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-semibold text-foreground" dir={dir}>
                              {choice.text}
                            </p>
                            {choice.pron && (
                              <p className="mt-0.5 text-[11px] text-muted-foreground">
                                {choice.pron}
                              </p>
                            )}
                          </div>
                          {isAccepted && (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500 mt-0.5" />
                          )}
                          {isMistake && (
                            <XCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
                          )}
                        </div>
                        {showArabic && (
                          <p className="mt-1 text-xs text-muted-foreground">{choice.ar}</p>
                        )}
                      </button>
                    );
                  })}
                </div>

                {pickedChoice && (
                  <div
                    className={cn(
                      "flex flex-col gap-3 rounded-xl p-3.5 text-sm sm:flex-row sm:items-center sm:justify-between",
                      pickedChoice.quality === "mistake"
                        ? "bg-rose-500/10 text-rose-700 dark:text-rose-300"
                        : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
                    )}
                  >
                    <p className="text-xs leading-relaxed font-medium">{pickedChoice.feedbackAr}</p>
                    {pickedChoice.quality !== "mistake" && (
                      <button
                        type="button"
                        onClick={handleAdvance}
                        className="shrink-0 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition hover:opacity-90"
                      >
                        {stepIdx + 1 >= totalSteps ? "إنهاء الموقف" : "الخطوة التالية"}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {isCompleted && (
            <div className="rounded-2xl border border-emerald-500/30 bg-card p-6 text-center space-y-4">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">أحسنت! أنهيت المحادثة بنجاح</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  يمكنك الاستماع للمحادثة كاملة دفعة واحدة لتثبيت النطق والإيقاع الطبيعي.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={playFullConversation}
                  className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                >
                  {isReplayingFull ? (
                    <>
                      <Square className="h-4 w-4" />
                      <span>إيقاف التشغيل</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>تشغيل المحادثة كاملة</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => startScenario(activeScenario.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-muted/50 px-4 py-2.5 text-sm font-medium text-foreground transition hover:bg-muted"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>إعادة الموقف</span>
                </button>
                <button
                  type="button"
                  onClick={exitScenario}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-medium text-muted-foreground transition hover:text-foreground"
                >
                  <span>موقف آخر</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: MAIN ROLEPLAY & INTERVIEW SUITE (3 CLEAN TABS)
  // ============================================================================
  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="mx-auto max-w-3xl px-4 pt-4 space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Link
              to="/"
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-card text-foreground transition hover:bg-muted"
              aria-label="العودة للرئيسية"
            >
              <ChevronRight className="h-5 w-5" />
            </Link>
            <div>
              <h1 className="text-xl font-bold text-foreground">
                مواقف المحادثة ومقابلات العمل
              </h1>
              <p className="text-xs text-muted-foreground">
                حوارات تفاعلية متكاملة + {catalog?.interviewBankTotal ?? 250}+ سؤال وجواب لإتقان المقابلات بكل اللغات
              </p>
            </div>
          </div>
        </div>

        {/* Suite Mode Tabs */}
        <div className="grid grid-cols-3 gap-1 rounded-2xl border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => setTab("scenarios")}
            className={cn(
              "rounded-xl px-2.5 py-2 text-xs font-semibold transition",
              tab === "scenarios"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            المواقف ({catalog?.scenarios.length ?? 30})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("bank");
              setBankPage(0);
            }}
            className={cn(
              "rounded-xl px-2.5 py-2 text-xs font-semibold transition",
              tab === "bank"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            بنك المقابلات ({catalog?.interviewBankTotal ?? 256})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("mock");
              resetMockSession();
            }}
            className={cn(
              "rounded-xl px-2.5 py-2 text-xs font-semibold transition",
              tab === "mock"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            محاكاة مقابلة حيّة
          </button>
        </div>

        {/* TAB 1: INTERACTIVE SCENARIOS */}
        {tab === "scenarios" && (
          <>
            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {(catalog?.categories ?? []).map((c) => {
                const count = catalog?.categoryCounts?.[c.id] ?? 0;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategory(c.id)}
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition",
                      category === c.id
                        ? "bg-foreground text-background"
                        : "bg-muted/60 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {c.labelAr} ({count})
                  </button>
                );
              })}
            </div>

            {catalogQ.isLoading ? (
              <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-12 text-sm text-muted-foreground gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>جاري التحميل...</span>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {scenarios.map((scenario) => {
                  const isDone = doneIds.includes(scenario.id);
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => startScenario(scenario.id)}
                      className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-4 text-start transition hover:border-primary/40 hover:bg-muted/20"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          {scenario.isInterview ? (
                            <Briefcase className="h-5 w-5" />
                          ) : (
                            <MessageSquare className="h-5 w-5" />
                          )}
                        </div>
                        {isDone && (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>مكتمل</span>
                          </span>
                        )}
                      </div>

                      <div className="mt-3">
                        <h2 className="text-base font-bold text-foreground transition group-hover:text-primary">
                          {scenario.titleAr}
                        </h2>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {scenario.settingAr}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between text-xs text-muted-foreground">
                        <span>
                          {scenario.stepsCount || 6} خطوات · {scenario.levelAr}
                        </span>
                        <span className="font-semibold text-primary">ابدأ الحوار ←</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* TAB 2: 256+ JOB INTERVIEW Q&A MASTERY BANK */}
        {tab === "bank" && (
          <div className="space-y-4">
            <div className="relative">
              <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={bankSearchInput}
                onChange={(e) => setBankSearchInput(e.target.value)}
                placeholder="ابحث عن سؤال مقابلة (مثال: راتب، ضعف، STAR، مبيعات، تقني، عن بعد...)"
                className="w-full rounded-xl border border-border bg-card py-2.5 pr-10 pl-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
              />
              {bankSearchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setBankSearchInput("");
                    setBankSearch("");
                    setBankPage(0);
                  }}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
              {(catalog?.interviewThemes ?? []).map((t) => {
                const count = catalog?.interviewThemeCounts?.[t.id] ?? 0;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setBankTheme(t.id);
                      setBankPage(0);
                    }}
                    className={cn(
                      "shrink-0 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-medium transition",
                      bankTheme === t.id
                        ? "bg-foreground text-background"
                        : "bg-muted/60 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {t.labelAr} ({count})
                  </button>
                );
              })}
            </div>

            {bankQ.isFetching && (bankQ.data?.items.length ?? 0) === 0 ? (
              <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-12 text-sm text-muted-foreground gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>جاري تجهيز بنك المقابلات بـ {langInfo.name}...</span>
              </div>
            ) : (bankQ.data?.items.length ?? 0) === 0 ? (
              <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                لا توجد أسئلة مطابقة لبحثك.
              </div>
            ) : (
              <div className="space-y-3">
                {bankQ.isFetching && (
                  <div className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>تحديث...</span>
                  </div>
                )}

                {(bankQ.data?.items ?? []).map((qa) => (
                  <article
                    key={qa.id}
                    className="rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-semibold text-primary">
                          {qa.roleTagAr}
                        </span>
                        <h2 className="mt-1 text-base font-bold text-foreground" dir={dir}>
                          {qa.question}
                        </h2>
                        {qa.questionPron && (
                          <p className="mt-0.5 text-xs text-muted-foreground">{qa.questionPron}</p>
                        )}
                        <p className="mt-1 text-xs text-muted-foreground">{qa.questionAr}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speak(qa.question, lang, 0.9, `iq-q-${qa.id}`)}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition hover:bg-primary/20"
                        aria-label="سماع السؤال"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="rounded-xl bg-rose-500/5 p-3 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                            فخ الإجابة الضعيفة ✕
                          </span>
                        </div>
                        <p className="text-xs font-medium text-foreground" dir={dir}>
                          "{qa.weakAnswer}"
                        </p>
                        <p className="text-[11px] text-muted-foreground">{qa.weakReasonAr}</p>
                      </div>

                      <div className="rounded-xl bg-emerald-500/8 p-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                            الإجابة النموذجية الفائزة ✓
                          </span>
                          <button
                            type="button"
                            onClick={() => speak(qa.strongAnswer, lang, 0.9, `iq-s-${qa.id}`)}
                            className="inline-flex items-center gap-1 rounded-lg bg-emerald-600/15 px-2 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300"
                          >
                            <Volume2 className="h-3 w-3" />
                            <span>استمع</span>
                          </button>
                        </div>
                        <p className="text-xs font-semibold leading-relaxed text-foreground" dir={dir}>
                          "{qa.strongAnswer}"
                        </p>
                        {qa.strongPron && (
                          <p className="text-[11px] text-muted-foreground">{qa.strongPron}</p>
                        )}
                        <p className="text-[11px] text-muted-foreground">{qa.strongWhyAr}</p>
                      </div>
                    </div>

                    <p className="border-t border-border/60 pt-2.5 text-xs font-medium text-primary">
                      نصيحة سريعة: {qa.tipAr}
                    </p>
                  </article>
                ))}

                {bankQ.data && bankQ.data.totalPages > 1 && (
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <button
                      type="button"
                      disabled={bankPage <= 0}
                      onClick={() => {
                        setBankPage((p) => Math.max(0, p - 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                      <span>السابق</span>
                    </button>
                    <span className="text-xs font-medium text-muted-foreground">
                      صفحة {bankQ.data.page + 1} من {bankQ.data.totalPages} ({bankQ.data.total} سؤال)
                    </span>
                    <button
                      type="button"
                      disabled={bankPage + 1 >= bankQ.data.totalPages}
                      onClick={() => {
                        setBankPage((p) => Math.min(bankQ.data!.totalPages - 1, p + 1));
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40"
                    >
                      <span>التالي</span>
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: LIVE MOCK INTERVIEW SIMULATOR */}
        {tab === "mock" && (
          <div className="space-y-4">
            {mockQ.isLoading || !currentMockQ ? (
              <div className="flex items-center justify-center rounded-2xl border border-border bg-card p-12 text-sm text-muted-foreground gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>جاري تحضير جلسة مقابلة حيّة بـ {langInfo.name}...</span>
              </div>
            ) : mockFinished ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-emerald-500/30 bg-card p-6 text-center space-y-4">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-500">
                  <Briefcase className="h-6 w-6" />
                </div>
                <h2 className="text-lg font-bold text-foreground">انتهت جلسة المقابلة التجريبية!</h2>
                <p className="text-sm text-muted-foreground">
                  تقييماً ذاتياً: أتقنتَ{" "}
                  <strong className="text-foreground">
                    {Object.values(mockScores).filter((v) => v === "confident").length}
                  </strong>{" "}
                  من أصل {mockQuestions.length} أسئلة بثقة عالية.
                </p>
                <div className="flex justify-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={resetMockSession}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>مقابلة جديدة بأسئلة مختلفة</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mx-auto max-w-2xl rounded-2xl border border-border bg-card p-5 space-y-5">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span className="font-semibold text-primary">{currentMockQ.roleTagAr}</span>
                  <span>
                    سؤال {mockIdx + 1} من {mockQuestions.length}
                  </span>
                </div>

                <div className="rounded-2xl bg-muted/40 p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-muted-foreground">المُحاور يسألك:</span>
                    <button
                      type="button"
                      onClick={() => speak(currentMockQ.question, lang, 0.9, `mq-${currentMockQ.id}`)}
                      className="inline-flex items-center gap-1 rounded-xl bg-card px-2.5 py-1 text-xs font-semibold text-foreground border border-border"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>أعد السؤال</span>
                    </button>
                  </div>
                  <p className="text-lg font-bold text-foreground" dir={dir}>
                    {currentMockQ.question}
                  </p>
                  {currentMockQ.questionPron && (
                    <p className="text-xs text-muted-foreground">{currentMockQ.questionPron}</p>
                  )}
                  <p className="text-xs text-muted-foreground">{currentMockQ.questionAr}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted-foreground">
                    أجب بصوتك أولاً ثم قارن إجابتك بالنموذج القيادي الفائز:
                  </p>
                  <div className="flex items-center gap-2">
                    {supportsSpeechRec && (
                      <button
                        type="button"
                        onClick={() => handleVoiceSpeak("mock")}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition",
                          isListening
                            ? "bg-rose-500 text-white"
                            : "bg-primary/10 text-primary hover:bg-primary/20",
                        )}
                      >
                        {isListening ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                        <span>{isListening ? "جاري الاستماع..." : "سجّل إجابتك بالمايك"}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setMockReveal((v) => !v)}
                      className="rounded-xl border border-border px-3.5 py-2 text-xs font-semibold text-foreground transition hover:bg-muted"
                    >
                      {mockReveal ? "إخفاء النموذج" : "اعرض الإجابة النموذجية"}
                    </button>
                  </div>
                </div>

                {micTranscript && (
                  <div className="rounded-xl bg-muted/60 p-3 text-xs">
                    <span className="font-semibold text-foreground">ما نطقتَه: </span>
                    <span dir={dir}>"{micTranscript}"</span>
                  </div>
                )}

                {mockReveal && (
                  <div className="space-y-3 border-t border-border/60 pt-4">
                    <div className="rounded-xl bg-emerald-500/10 p-3.5 space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                          الإجابة النموذجية الفائزة
                        </span>
                        <button
                          type="button"
                          onClick={() => speak(currentMockQ.strongAnswer, lang, 0.9)}
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>اسمع النطق المثالي</span>
                        </button>
                      </div>
                      <p className="text-sm font-semibold text-foreground leading-relaxed" dir={dir}>
                        "{currentMockQ.strongAnswer}"
                      </p>
                      <p className="text-xs text-muted-foreground">{currentMockQ.strongWhyAr}</p>
                    </div>

                    <p className="text-xs font-medium text-primary">
                      للتذكّر: {currentMockQ.tipAr}
                    </p>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMockScores((s) => ({ ...s, [currentMockQ.id]: "review" }));
                          setMockReveal(false);
                          setMicTranscript(null);
                          if (mockIdx + 1 >= mockQuestions.length) setMockFinished(true);
                          else setMockIdx((i) => i + 1);
                        }}
                        className="rounded-xl border border-border px-4 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
                      >
                        تحتاج تدريباً أكثر
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMockScores((s) => ({ ...s, [currentMockQ.id]: "confident" }));
                          setMockReveal(false);
                          setMicTranscript(null);
                          if (mockIdx + 1 >= mockQuestions.length) setMockFinished(true);
                          else setMockIdx((i) => i + 1);
                        }}
                        className="rounded-xl bg-primary px-5 py-2 text-xs font-bold text-primary-foreground"
                      >
                        أجبتُ بثقة — التالي ←
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
