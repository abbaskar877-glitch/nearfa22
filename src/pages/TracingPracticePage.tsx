import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  PenTool,
  Type,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { TracingCanvas, type TracingEvaluation } from "../components/TracingCanvas";
import { Button } from "../components/ui/button";
import { getLangInfo, getLocalizedLangName, stopAllSpeech, usePrefs } from "../lib/prefs";
import { sentencesQuery, wordsQuery } from "../lib/queries";
import { cn } from "../lib/utils";
import {
  getTracingLetters,
  getTracingSentences,
  getTracingWords,
  isRtlText,
  type PracticeItem,
  type TracingMode,
} from "../lib/writingPracticeData";

type PracticeTab = TracingMode | "custom";

function defaultCustomSample(lang: string): string {
  const samples: Record<string, string> = {
    ar: "مرحباً بكم",
    fa: "سلام دوست من",
    ur: "سلام دوست",
    ja: "こんにちは",
    zh: "你好世界",
    ko: "안녕하세요",
    ru: "Привет",
    uk: "Привіт друже",
    el: "Καλημέρα",
    hi: "नमस्ते दोस्त",
    bn: "নমস্কার বন্ধু",
    th: "สวัสดีครับ",
    pt: "Olá amigo",
    id: "Halo teman",
    vi: "Xin chào bạn",
    sw: "Habari rafiki",
    tl: "Kumusta ka",
    nl: "Hallo vriend",
    sv: "Hej vän",
    pl: "Cześć przyjacielu",
    ro: "Salut prietene",
    ms: "Hai kawan",
    no: "Hei venn",
    da: "Hej ven",
    fi: "Hei ystävä",
    cs: "Ahoj příteli",
    hu: "Szia barátom",
    az: "Salam dost",
    uz: "Salom doʻst",
    kk: "Сәлем дос",
    ps: "سلام ملګریه",
    am: "ሰላም ጓደኛዬ",
    ta: "வணக்கம் நண்பரே",
    mr: "नमस्कार मित्रा",
    te: "నమస్కారం మిత్రమా",
    ne: "नमस्ते साथी",
    zu: "Sawubona mngane",
    so: "Salaan saaxiib",
    af: "Hallo vriend",
    sr: "Здраво пријатељу",
    bg: "Здравей приятелю",
    sq: "Përshëndetje mik",
    sk: "Ahoj priateľu",
    ka: "გამარჯობა მეგობარო",
    pcm: "How far my padi",
    yue: "你好世界",
    gu: "નમસ્તે મિત્ર",
    kn: "ನಮಸ್ಕಾರ ಸ್ನೇಹಿತ",
    my: "မင်္ဂလာပါ",
    ml: "നമസ്കാരം സുഹൃത്തേ",
    km: "សួស្តី មិត្តភក្តិ",
    si: "ආයුබෝවන් මිතුර",
    hr: "Bok prijatelju",
  };
  return samples[lang] ?? "Hello world";
}

export function TracingPracticePage() {
  const [prefs] = usePrefs();
  const [searchParams] = useSearchParams();
  const lang = prefs.active || "en";

  const initialModeParam = searchParams.get("mode");
  const initialCustomText = searchParams.get("text") || "";
  const initialCustomMeaning = searchParams.get("meaning") || "";

  const [tab, setTab] = useState<PracticeTab>(() => {
    if (initialModeParam === "letter" || initialModeParam === "word" || initialModeParam === "sentence") {
      return initialModeParam;
    }
    if (initialCustomText) return "custom";
    return "letter";
  });
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [customText, setCustomText] = useState(() => initialCustomText || defaultCustomSample(lang));
  const [customMeaning, setCustomMeaning] = useState(initialCustomMeaning);
  const [bestScores, setBestScores] = useState<Record<string, number>>({});

  useEffect(() => {
    setSelectedIndex(0);
    if (!initialCustomText) {
      setCustomText(defaultCustomSample(lang));
    }
  }, [lang, initialCustomText]);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, []);

  const needRemoteWords = lang !== "ar" && tab === "word";
  const needRemoteSentences = lang !== "ar" && tab === "sentence";

  const wordsQ = useQuery({
    ...wordsQuery(lang),
    enabled: needRemoteWords,
  });

  const sentencesQ = useQuery({
    ...sentencesQuery(0, "", 0, lang),
    enabled: needRemoteSentences,
  });

  const items: PracticeItem[] = useMemo(() => {
    if (tab === "letter") return getTracingLetters(lang);
    if (tab === "word") return getTracingWords(lang, wordsQ.data);
    if (tab === "sentence") return getTracingSentences(lang, sentencesQ.data?.items);
    return [];
  }, [tab, lang, wordsQ.data, sentencesQ.data?.items]);

  // If deep-linked with ?text=..., jump to matching item if present, or switch to custom
  useEffect(() => {
    if (!initialCustomText || tab === "custom") return;
    const foundIdx = items.findIndex(
      (it) => it.text.toLowerCase() === initialCustomText.trim().toLowerCase(),
    );
    if (foundIdx >= 0) {
      setSelectedIndex(foundIdx);
    }
  }, [initialCustomText, items, tab]);

  const safeIdx = items.length > 0 ? Math.min(selectedIndex, items.length - 1) : 0;
  const currentItem: PracticeItem | null =
    tab === "custom"
      ? {
          id: `custom-${lang}-${customText}`,
          text: customText.trim() || (lang === "ar" ? "أ" : "A"),
          meaning: customMeaning.trim() || "نص مخصص للتتبع",
          mode: "sentence",
        }
      : items[safeIdx] ?? null;

  const activeLangInfo = getLangInfo(lang);
  const activeLangName = getLocalizedLangName(lang, prefs.uiLang);

  const handleTabChange = (nextTab: PracticeTab) => {
    setTab(nextTab);
    setSelectedIndex(0);
  };

  const handleEvaluated = (result: TracingEvaluation) => {
    if (!currentItem) return;
    setBestScores((prev) => ({
      ...prev,
      [currentItem.id]: Math.max(prev[currentItem.id] ?? 0, result.score),
    }));
  };

  const handleNext = () => {
    if (items.length === 0) return;
    setSelectedIndex((idx) => (idx + 1) % items.length);
  };

  const handlePrev = () => {
    if (items.length === 0) return;
    setSelectedIndex((idx) => (idx - 1 + items.length) % items.length);
  };

  const completedCount = Object.values(bestScores).filter((s) => s >= 65).length;

  return (
    <main className="mx-auto min-h-screen max-w-md px-4 pb-24 pt-4 md:max-w-3xl lg:max-w-4xl lg:px-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" aria-label="رجوع">
              <ChevronRight className="size-5" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold sm:text-xl">التدريب على الخط والتتبع</h1>
            <p className="truncate text-xs text-muted-foreground">
              <Link to="/settings?open=langs" className="transition hover:text-foreground">
                {activeLangInfo.flag} {activeLangName}
              </Link>
              {" · "}تتبّع الحروف والكلمات والجمل
            </p>
          </div>
        </div>

        <div className="shrink-0 text-left tabular-nums">
          <span className="text-xs font-medium text-muted-foreground">متقن</span>
          <p className="font-display text-sm font-bold text-foreground">{completedCount}</p>
        </div>
      </header>

      {/* Practice Mode Tabs */}
      <nav
        aria-label="نوع التدريب"
        className="mt-3 grid grid-cols-4 gap-1 rounded-xl bg-muted p-1"
      >
        {(
          [
            { id: "letter", label: "الحروف" },
            { id: "word", label: "الكلمات" },
            { id: "sentence", label: "الجمل" },
            { id: "custom", label: "نص مخصص" },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => handleTabChange(m.id)}
            aria-pressed={tab === m.id}
            className={cn(
              "min-h-[40px] rounded-lg px-2 text-xs font-semibold transition whitespace-nowrap",
              tab === m.id
                ? "bg-card text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {m.label}
          </button>
        ))}
      </nav>

      {/* Custom Text Input */}
      {tab === "custom" ? (
        <section className="surface mt-3 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Type className="size-4 text-primary" aria-hidden="true" />
            <span>اكتب أي حرف أو كلمة أو جملة للتدرب عليها</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              value={customText}
              maxLength={80}
              dir={isRtlText(customText, lang) ? "rtl" : "ltr"}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="مثال: مرحباً أو Hello أو 日本語"
              className="h-11 rounded-xl border border-input bg-background px-3 text-sm font-medium outline-none focus:border-primary"
            />
            <input
              type="text"
              value={customMeaning}
              maxLength={80}
              dir="rtl"
              onChange={(e) => setCustomMeaning(e.target.value)}
              placeholder="المعنى (اختياري)"
              className="h-11 rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary"
            />
          </div>
        </section>
      ) : (
        /* Item Quick Picker & Navigator */
        <section className="surface mt-3 rounded-2xl p-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handlePrev}
              disabled={items.length <= 1}
              aria-label="العنصر السابق"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
            >
              <ChevronRight className="size-4" />
              <span>السابق</span>
            </button>

            <span className="font-display text-xs font-semibold text-muted-foreground tabular-nums">
              {items.length > 0 ? `${safeIdx + 1} / ${items.length}` : "0 / 0"}
            </span>

            <button
              type="button"
              onClick={handleNext}
              disabled={items.length <= 1}
              aria-label="العنصر التالي"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-border bg-card px-3 text-xs font-semibold text-foreground transition hover:bg-muted disabled:opacity-40 whitespace-nowrap"
            >
              <span>التالي</span>
              <ChevronLeft className="size-4" />
            </button>
          </div>

          {items.length > 0 && (
            <div
              className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-1"
              dir={isRtlText(items[0].text, lang) ? "rtl" : "ltr"}
            >
              {items.slice(0, 40).map((it, idx) => {
                const active = idx === safeIdx;
                const score = bestScores[it.id];
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => setSelectedIndex(idx)}
                    className={cn(
                      "inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-bold transition whitespace-nowrap",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : score !== undefined && score >= 65
                          ? "border-success/50 bg-success/10 text-foreground"
                          : "border-border bg-background/70 text-foreground hover:bg-muted",
                    )}
                  >
                    <span className="max-w-[140px] truncate">{it.text}</span>
                    {score !== undefined && (
                      <span className="font-display text-[10px] opacity-80 tabular-nums">
                        {score}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Main Tracing Canvas */}
      <section className="mt-4">
        {currentItem ? (
          <TracingCanvas
            key={`${lang}-${currentItem.id}`}
            text={currentItem.text}
            lang={lang}
            meaning={currentItem.meaning}
            pron={currentItem.pron}
            onEvaluated={handleEvaluated}
            onNext={handleNext}
            hasNext={tab !== "custom" && items.length > 1}
            nextLabel={tab === "letter" ? "الحرف التالي" : tab === "word" ? "الكلمة التالية" : "الجملة التالية"}
          />
        ) : (
          <div className="surface rounded-2xl p-8 text-center text-sm text-muted-foreground">
            <PenTool className="mx-auto mb-2 size-6 opacity-50" />
            <p>جارِ تجهيز قائمة التدريب…</p>
          </div>
        )}
      </section>
    </main>
  );
}
