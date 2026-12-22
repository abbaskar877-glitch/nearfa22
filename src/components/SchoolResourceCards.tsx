import { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Printer,
  RotateCcw,
  Search,
  Square,
  Volume2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import type {
  SchoolActivityUnit,
  SchoolEssay,
  SchoolPassageStory,
} from "../../server/schoolData";
import { replaySpeech, speak, stopAllSpeech, usePrefs, useSpeechPlayback } from "../lib/prefs";
import { RTL_LANGS } from "../lib/questions";
import {
  computeCheckStats,
  toggleSchoolRead,
  toggleSchoolUnderstood,
  useSchoolProgress,
} from "../lib/schoolProgress";
import { cn } from "../lib/utils";
import { MarkDifficultButton } from "./MarkDifficultButton";
import { Button } from "./ui/button";

export function CheckProgressControls({
  itemId,
  compact = false,
}: {
  itemId: string;
  compact?: boolean;
}) {
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const { readIds, understoodIds } = useSchoolProgress(lang);
  const isRead = readIds.includes(itemId);
  const isUnderstood = understoodIds.includes(itemId);

  return (
    <div
      className="inline-flex items-center gap-1.5"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => toggleSchoolRead(itemId, lang)}
        aria-pressed={isRead}
        className={cn(
          "inline-flex items-center gap-1 rounded-lg border font-medium transition whitespace-nowrap",
          compact ? "h-7 px-2 text-[11px]" : "h-8 px-2.5 text-xs",
          isRead
            ? "border-primary/40 bg-primary/10 text-primary"
            : "border-border bg-transparent text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "grid size-3.5 place-items-center rounded border text-[9px]",
            isRead
              ? "border-primary bg-primary text-primary-foreground"
              : "border-muted-foreground/50",
          )}
        >
          {isRead && <Check className="size-2.5" strokeWidth={3} />}
        </span>
        <span>قراءة</span>
      </button>

      <button
        type="button"
        onClick={() => toggleSchoolUnderstood(itemId, lang)}
        aria-pressed={isUnderstood}
        className={cn(
          "inline-flex items-center gap-1 rounded-lg border font-medium transition whitespace-nowrap",
          compact ? "h-7 px-2 text-[11px]" : "h-8 px-2.5 text-xs",
          isUnderstood
            ? "border-success/50 bg-success/15 text-foreground"
            : "border-border bg-transparent text-muted-foreground hover:text-foreground",
        )}
      >
        <span
          className={cn(
            "grid size-3.5 place-items-center rounded border text-[9px]",
            isUnderstood
              ? "border-success bg-success text-success-foreground"
              : "border-muted-foreground/50",
          )}
        >
          {isUnderstood && <Check className="size-2.5" strokeWidth={3} />}
        </span>
        <span>فهم</span>
      </button>
    </div>
  );
}

export function EssayReaderCard({
  essay,
  showLessonLink = true,
  defaultExpanded = true,
}: {
  essay: SchoolEssay;
  showLessonLink?: boolean;
  defaultExpanded?: boolean;
}) {
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const isRtlTarget = RTL_LANGS.has(lang);
  const targetDir = isRtlTarget ? "rtl" : "ltr";
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [showTranslation, setShowTranslation] = useState(true);
  const [copied, setCopied] = useState(false);
  const speech = useSpeechPlayback();

  const fullEnglish = essay.paragraphs.map((p) => p.en).join("\n\n");
  const fullKey = `essay-${essay.id}-full`;
  const isEssayPlaying =
    speech.isPlaying && (speech.activeKey?.startsWith(`essay-${essay.id}`) ?? false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullEnglish);
      setCopied(true);
      toast.success("تم نسخ النص");
      setTimeout(() => setCopied(false), 1600);
    } catch {
      toast.error("تعذر النسخ");
    }
  };

  return (
    <article className="rounded-2xl border border-border bg-muted/35 p-4 space-y-3">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-start justify-between gap-3 text-right"
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="text-[11px] text-muted-foreground tabular-nums">
            الوحدة {essay.unitNumber} · {essay.titleEn}
          </div>
          <h3 className="text-sm font-semibold text-foreground leading-snug">
            {essay.titleAr}
          </h3>
        </div>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground mt-1 transition-transform",
            expanded && "rotate-180",
          )}
        />
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border/60 py-2">
        <CheckProgressControls itemId={essay.id} compact />

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition whitespace-nowrap"
          >
            {showTranslation ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
            <span>{showTranslation ? "إخفاء الترجمة" : "إظهار الترجمة"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              speech.isPlaying && speech.activeKey === fullKey
                ? stopAllSpeech()
                : speak(fullEnglish, lang, 0.9, fullKey)
            }
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition whitespace-nowrap",
              isEssayPlaying
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            <Volume2 className="size-3" />
            <span>استماع</span>
          </button>

          <button
            type="button"
            disabled={!isEssayPlaying && !speech.isPlaying}
            onClick={stopAllSpeech}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition whitespace-nowrap disabled:opacity-45"
          >
            <Square className="size-3" />
            <span>إيقاف</span>
          </button>

          <button
            type="button"
            onClick={() =>
              speech.lastKey?.startsWith(`essay-${essay.id}`)
                ? replaySpeech()
                : speak(fullEnglish, lang, 0.9, fullKey)
            }
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition whitespace-nowrap"
          >
            <RotateCcw className="size-3" />
            <span>إعادة</span>
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition whitespace-nowrap"
          >
            {copied ? <Check className="size-3 text-primary" /> : <Copy className="size-3" />}
            <span>{copied ? "نُسخ" : "نسخ"}</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-3">
          <div className="divide-y divide-border/50">
            {essay.paragraphs.map((para, idx) => (
              <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p
                    dir={targetDir}
                    className={cn(
                      "text-[13.5px] leading-relaxed text-foreground whitespace-pre-line flex-1",
                      isRtlTarget ? "text-right" : "text-left",
                    )}
                  >
                    {para.en}
                  </p>
                  <div className="flex items-center gap-1 shrink-0 mt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        speech.isPlaying && speech.activeKey === `essay-${essay.id}-p-${idx}`
                          ? stopAllSpeech()
                          : speak(para.en, lang, 0.9, `essay-${essay.id}-p-${idx}`)
                      }
                      aria-label={
                        speech.isPlaying && speech.activeKey === `essay-${essay.id}-p-${idx}`
                          ? "إيقاف"
                          : "استمع"
                      }
                      className={cn(
                        "grid size-7 place-items-center rounded-lg transition",
                        speech.isPlaying && speech.activeKey === `essay-${essay.id}-p-${idx}`
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {speech.isPlaying && speech.activeKey === `essay-${essay.id}-p-${idx}` ? (
                        <Square className="size-3.5" />
                      ) : (
                        <Volume2 className="size-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => speak(para.en, lang, 0.9, `essay-${essay.id}-p-${idx}`)}
                      aria-label="إعادة"
                      className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition"
                    >
                      <RotateCcw className="size-3.5" />
                    </button>
                  </div>
                </div>

                {showTranslation && (
                  <p
                    dir="rtl"
                    className="text-[11px] leading-relaxed text-muted-foreground text-right whitespace-pre-line"
                  >
                    {para.ar}
                  </p>
                )}
              </div>
            ))}
          </div>

          {essay.tipsAr && essay.tipsAr.length > 0 && (
            <div className="border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground space-y-1">
              {essay.tipsAr.map((tip, idx) => (
                <p key={idx}>• {tip}</p>
              ))}
            </div>
          )}

          {showLessonLink && essay.lessonId && (
            <div className="flex justify-end pt-1">
              <Link
                to={`/school/lesson/${essay.lessonId}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <span>الدرس والاختبار</span>
                <ChevronLeft className="size-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

const KIND_LABELS: Record<SchoolPassageStory["kind"], string> = {
  passage: "قطعة",
  story: "قصة",
  literature: "أدب",
};

export function PassageStoryCard({
  item,
  showLessonLink = true,
  defaultExpanded = false,
  defaultQAsExpanded = false,
}: {
  item: SchoolPassageStory;
  showLessonLink?: boolean;
  defaultExpanded?: boolean;
  defaultQAsExpanded?: boolean;
}) {
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const isRtlTarget = RTL_LANGS.has(lang);
  const targetDir = isRtlTarget ? "rtl" : "ltr";
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [qasExpanded, setQasExpanded] = useState(defaultQAsExpanded);
  const [showTranslation, setShowTranslation] = useState(true);
  const [hideAnswers, setHideAnswers] = useState(false);
  const [revealedAnswers, setRevealedAnswers] = useState<Set<number>>(() => new Set());
  const [qaSearch, setQaSearch] = useState("");
  const speech = useSpeechPlayback();

  const fullEnglish = item.paragraphs.map((p) => p.en).join("\n\n");
  const fullKey = `passage-${item.id}-full`;
  const isPassagePlaying =
    speech.isPlaying && (speech.activeKey?.startsWith(`passage-${item.id}`) ?? false);
  const filteredQAs = item.bookletQAs
    .map((qa, idx) => ({ qa, idx }))
    .filter(({ qa }) => {
      const q = qaSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        qa.qEn.toLowerCase().includes(q) ||
        qa.qAr.toLowerCase().includes(q) ||
        qa.aEn.toLowerCase().includes(q) ||
        qa.aAr.toLowerCase().includes(q)
      );
    });

  const toggleRevealQA = (idx: number) => {
    setRevealedAnswers((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  return (
    <article className="rounded-2xl border border-border bg-muted/35 p-4 space-y-3">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-start justify-between gap-3 text-right"
      >
        <div className="min-w-0 flex-1 space-y-0.5">
          <div className="text-[11px] text-muted-foreground tabular-nums">
            {KIND_LABELS[item.kind]} · الوحدة {item.unitNumber} · {item.bookletQAs.length} سؤال وجواب
          </div>
          <h3 className="text-sm font-semibold text-foreground leading-snug">
            {item.titleAr}
          </h3>
        </div>
        <ChevronDown
          className={cn(
            "size-4 shrink-0 text-muted-foreground mt-1 transition-transform",
            expanded && "rotate-180",
          )}
        />
      </button>

      <div className="flex flex-wrap items-center justify-between gap-2 border-y border-border/60 py-2">
        <CheckProgressControls itemId={item.id} compact />

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowTranslation((v) => !v)}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition whitespace-nowrap"
          >
            {showTranslation ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
            <span>{showTranslation ? "إخفاء الترجمة" : "إظهار الترجمة"}</span>
          </button>

          <button
            type="button"
            onClick={() =>
              speech.isPlaying && speech.activeKey === fullKey
                ? stopAllSpeech()
                : speak(fullEnglish, lang, 0.9, fullKey)
            }
            className={cn(
              "inline-flex h-7 items-center gap-1 rounded-lg border px-2 text-[11px] font-medium transition whitespace-nowrap",
              isPassagePlaying
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:text-foreground",
            )}
          >
            <Volume2 className="size-3" />
            <span>استماع</span>
          </button>

          <button
            type="button"
            disabled={!isPassagePlaying && !speech.isPlaying}
            onClick={stopAllSpeech}
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition whitespace-nowrap disabled:opacity-45"
          >
            <Square className="size-3" />
            <span>إيقاف</span>
          </button>

          <button
            type="button"
            onClick={() =>
              speech.lastKey?.startsWith(`passage-${item.id}`)
                ? replaySpeech()
                : speak(fullEnglish, lang, 0.9, fullKey)
            }
            className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition whitespace-nowrap"
          >
            <RotateCcw className="size-3" />
            <span>إعادة</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="space-y-4">
          {/* Full English Text */}
          <div className="divide-y divide-border/50">
            {item.paragraphs.map((para, idx) => (
              <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <p
                    dir={targetDir}
                    className={cn(
                      "text-[13.5px] leading-relaxed text-foreground whitespace-pre-line flex-1",
                      isRtlTarget ? "text-right" : "text-left",
                    )}
                  >
                    {para.en}
                  </p>
                  <div className="flex items-center gap-1 shrink-0 mt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        speech.isPlaying && speech.activeKey === `passage-${item.id}-p-${idx}`
                          ? stopAllSpeech()
                          : speak(para.en, lang, 0.9, `passage-${item.id}-p-${idx}`)
                      }
                      aria-label={
                        speech.isPlaying && speech.activeKey === `passage-${item.id}-p-${idx}`
                          ? "إيقاف"
                          : "استمع"
                      }
                      className={cn(
                        "grid size-7 place-items-center rounded-lg transition",
                        speech.isPlaying && speech.activeKey === `passage-${item.id}-p-${idx}`
                          ? "bg-primary text-primary-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )}
                    >
                      {speech.isPlaying && speech.activeKey === `passage-${item.id}-p-${idx}` ? (
                        <Square className="size-3.5" />
                      ) : (
                        <Volume2 className="size-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => speak(para.en, lang, 0.9, `passage-${item.id}-p-${idx}`)}
                      aria-label="إعادة"
                      className="grid size-7 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition"
                    >
                      <RotateCcw className="size-3.5" />
                    </button>
                  </div>
                </div>

                {showTranslation && (
                  <p
                    dir="rtl"
                    className="text-[11px] leading-relaxed text-muted-foreground text-right whitespace-pre-line"
                  >
                    {para.ar}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Booklet Verbatim Q&As */}
          <div className="border-t border-border pt-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setQasExpanded((v) => !v)}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary"
              >
                <span>أسئلة الملزمة ({item.bookletQAs.length})</span>
                <ChevronDown
                  className={cn("size-3.5 transition-transform", qasExpanded && "rotate-180")}
                />
              </button>

              {qasExpanded && (
                <button
                  type="button"
                  onClick={() => {
                    setHideAnswers((v) => !v);
                    setRevealedAnswers(new Set());
                  }}
                  className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground transition"
                >
                  {hideAnswers ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                  <span>{hideAnswers ? "إظهار الأجوبة" : "إخفاء الأجوبة"}</span>
                </button>
              )}
            </div>

            {qasExpanded && (
              <div className="space-y-2.5">
                {item.bookletQAs.length >= 8 && (
                  <div className="relative">
                    <Search className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      value={qaSearch}
                      onChange={(e) => setQaSearch(e.target.value)}
                      placeholder="بحث في الأسئلة..."
                      className="w-full h-8 rounded-lg border border-border bg-background pr-8 pl-3 text-xs outline-none focus:border-primary/50"
                    />
                  </div>
                )}

                <div className="divide-y divide-border/50">
                  {filteredQAs.map(({ qa, idx }) => {
                    const isAnswerVisible = !hideAnswers || revealedAnswers.has(idx);

                    return (
                      <div key={idx} className="py-2.5 first:pt-0 last:pb-0 space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0 flex-1">
                            <span className="text-[11px] font-semibold text-muted-foreground tabular-nums pt-0.5 shrink-0">
                              {idx + 1}.
                            </span>
                            <div className="min-w-0 flex-1 space-y-0.5">
                              <p
                                dir={targetDir}
                                className={cn(
                                  "text-[13px] font-medium text-foreground leading-snug",
                                  isRtlTarget ? "text-right" : "text-left",
                                )}
                              >
                                {qa.qEn}
                              </p>
                              {showTranslation && (
                                <p dir="rtl" className="text-[11px] text-muted-foreground text-right">
                                  {qa.qAr}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <MarkDifficultButton
                              size="xs"
                              item={{
                                id: `sq:${lang}:${item.id}:${idx}`,
                                kind: "school_question",
                                target: qa.qEn,
                                answerEn: qa.aEn,
                                meaningAr: qa.aAr || qa.qAr,
                                noteAr: qa.noteAr,
                                lang,
                                sourceType: "school_qa",
                                sourceLabelAr: item.titleAr,
                                sourceUrl: item.lessonId ? `/school/lesson/${item.lessonId}` : "/school",
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => speak(qa.qEn, lang)}
                              aria-label="استمع"
                              className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
                            >
                              <Volume2 className="size-3" />
                            </button>
                          </div>
                        </div>

                        {isAnswerVisible ? (
                          <div className="pr-5 space-y-0.5">
                            <div className="flex items-start justify-between gap-2">
                              <p
                                dir={targetDir}
                                className={cn(
                                  "text-[13px] font-semibold text-primary flex-1 leading-snug",
                                  isRtlTarget ? "text-right" : "text-left",
                                )}
                              >
                                {qa.aEn}
                              </p>
                              <button
                                type="button"
                                onClick={() => speak(qa.aEn, lang)}
                                aria-label="استمع"
                                className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
                              >
                                <Volume2 className="size-3" />
                              </button>
                            </div>
                            {showTranslation && (
                              <p dir="rtl" className="text-[11px] text-muted-foreground text-right">
                                {qa.aAr}
                              </p>
                            )}
                            {qa.noteAr && (
                              <p dir="rtl" className="text-[11px] text-primary/90 text-right">
                                {qa.noteAr}
                              </p>
                            )}
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => toggleRevealQA(idx)}
                            className="mr-5 text-[11px] font-medium text-primary hover:underline"
                          >
                            إظهار الجواب
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {showLessonLink && item.lessonId && (
            <div className="flex justify-end pt-1">
              <Link
                to={`/school/lesson/${item.lessonId}`}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                <span>الاختبار التفاعلي</span>
                <ChevronLeft className="size-3.5" />
              </Link>
            </div>
          )}
        </div>
      )}
    </article>
  );
}

export function ActivityBookViewer({
  gradeId,
  gradeNameAr,
  gradeNameEn,
  activityUnits,
}: {
  gradeId: string;
  gradeNameAr: string;
  gradeNameEn: string;
  activityUnits: SchoolActivityUnit[];
}) {
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const isRtlTarget = RTL_LANGS.has(lang);
  const targetDir = isRtlTarget ? "rtl" : "ltr";
  const [selectedUnitNum, setSelectedUnitNum] = useState<number | "all">("all");
  const [readerOpen, setReaderOpen] = useState(false);
  const [readerUnitIdx, setReaderUnitIdx] = useState(0);
  const [showArabic, setShowArabic] = useState(true);
  const [hideAnswers, setHideAnswers] = useState(false);
  const [revealedItems, setRevealedItems] = useState<Set<string>>(() => new Set());
  const [fontScale, setFontScale] = useState<"normal" | "large">("normal");

  const { readIds, understoodIds } = useSchoolProgress(lang);
  const abStats = computeCheckStats(
    activityUnits.map((u) => u.id),
    new Set(readIds),
    new Set(understoodIds),
  );

  const visibleUnits =
    selectedUnitNum === "all"
      ? activityUnits
      : activityUnits.filter((u) => u.unitNumber === selectedUnitNum);

  const toggleItemReveal = (key: string) => {
    setRevealedItems((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const renderExercise = (
    unit: SchoolActivityUnit,
    ex: SchoolActivityUnit["exercises"][number],
    inReader = false,
  ) => (
    <div key={ex.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-xs font-semibold text-foreground">{ex.titleAr}</h4>
        <span dir="ltr" className="text-[11px] text-muted-foreground">
          {ex.pageRef}
        </span>
      </div>

      <div className="divide-y divide-border/40">
        {ex.items.map((item, iIdx) => {
          const itemKey = `${unit.id}-${ex.id}-${iIdx}`;
          const isShown = !hideAnswers || revealedItems.has(itemKey);

          return (
            <div key={itemKey} className="py-2 space-y-1">
              <div className="flex items-start justify-between gap-2">
                <p
                  dir={targetDir}
                  className={cn(
                    "text-foreground leading-snug flex-1",
                    isRtlTarget ? "text-right" : "text-left",
                    inReader && fontScale === "large" ? "text-[15px]" : "text-[13px]",
                  )}
                >
                  <span className="text-muted-foreground mr-1.5">{iIdx + 1}.</span>
                  {item.promptEn}
                </p>
                <button
                  type="button"
                  onClick={() => speak(item.promptEn, lang)}
                  aria-label="استمع"
                  className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
                >
                  <Volume2 className="size-3" />
                </button>
              </div>

              {isShown ? (
                <div className="flex items-start justify-between gap-2 pl-4">
                  <p
                    dir={targetDir}
                    className={cn(
                      "font-semibold text-primary flex-1",
                      isRtlTarget ? "text-right" : "text-left",
                      inReader && fontScale === "large" ? "text-[15px]" : "text-[13px]",
                    )}
                  >
                    {item.answerEn}
                  </p>
                  <button
                    type="button"
                    onClick={() => speak(item.answerEn, lang)}
                    aria-label="استمع للحل"
                    className="grid size-6 shrink-0 place-items-center rounded text-muted-foreground hover:text-foreground"
                  >
                    <Volume2 className="size-3" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => toggleItemReveal(itemKey)}
                  className="text-[11px] font-medium text-primary hover:underline"
                >
                  إظهار الحل
                </button>
              )}

              {showArabic && item.ar && (
                <p dir="rtl" className="text-[11px] text-muted-foreground text-right">
                  {item.ar}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const activeReaderUnit = activityUnits[readerUnitIdx] ?? activityUnits[0];

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-muted/35 p-4 space-y-3 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              النشاطات المحلولة — {gradeNameAr}
            </h2>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              نسبة الفهم: {abStats.understoodPct}% ({abStats.understoodCount}/{abStats.total})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              onClick={() => {
                setReaderUnitIdx(0);
                setReaderOpen(true);
              }}
              className="h-8 rounded-lg px-3 text-xs font-medium gap-1.5"
            >
              <Maximize2 className="size-3.5" />
              <span>مشغل القراءة</span>
            </Button>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => window.print()}
              className="h-8 rounded-lg px-3 text-xs font-medium gap-1.5"
            >
              <Printer className="size-3.5" />
              <span>PDF</span>
            </Button>

            <Button
              asChild
              variant="secondary"
              size="sm"
              className="h-8 rounded-lg px-3 text-xs font-medium gap-1.5"
            >
              <a
                href={`/api/school/grade/${encodeURIComponent(gradeId)}/activity-booklet?download=1&lang=${encodeURIComponent(lang)}`}
                download={`activity-book-${gradeId}.html`}
              >
                <Download className="size-3.5" />
                <span>تنزيل</span>
              </a>
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowArabic((v) => !v)}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              {showArabic ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
              <span>{showArabic ? "إخفاء الترجمة" : "إظهار الترجمة"}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setHideAnswers((v) => !v);
                setRevealedItems(new Set());
              }}
              className="inline-flex h-7 items-center gap-1 rounded-lg border border-border px-2 text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              {hideAnswers ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
              <span>{hideAnswers ? "إظهار الحلول" : "إخفاء الحلول"}</span>
            </button>
          </div>

          <div className="no-scrollbar flex gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedUnitNum("all")}
              className={cn(
                "shrink-0 h-7 rounded-lg px-2.5 text-[11px] font-medium transition",
                selectedUnitNum === "all"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              الكل
            </button>
            {activityUnits.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelectedUnitNum(u.unitNumber)}
                className={cn(
                  "shrink-0 h-7 rounded-lg px-2 text-[11px] font-medium transition tabular-nums",
                  selectedUnitNum === u.unitNumber
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted",
                )}
              >
                {u.unitNumber}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-4 no-print">
        {visibleUnits.map((unit) => (
          <section
            key={unit.id}
            className="rounded-2xl border border-border bg-muted/35 p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-2.5">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-foreground">{unit.titleAr}</h3>
                <p
                  dir={targetDir}
                  className={cn(
                    "text-[11px] text-muted-foreground",
                    isRtlTarget ? "text-right" : "text-left",
                  )}
                >
                  {unit.titleEn}
                </p>
              </div>
              <CheckProgressControls itemId={unit.id} compact />
            </div>

            <div className="divide-y divide-border/60">
              {unit.exercises.map((ex) => renderExercise(unit, ex, false))}
            </div>
          </section>
        ))}
      </div>

      {/* Fullscreen In-App Activity Book Reader */}
      {readerOpen && activeReaderUnit && (
        <div className="fixed inset-0 z-50 bg-background flex flex-col no-print">
          <header className="border-b border-border px-4 py-2.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Button
                type="button"
                variant="secondary"
                size="icon"
                onClick={() => setReaderOpen(false)}
                className="size-8 rounded-lg shrink-0"
                aria-label="إغلاق"
              >
                <Minimize2 className="size-4" />
              </Button>
              <div className="min-w-0">
                <h2 className="text-xs font-semibold truncate">{activeReaderUnit.titleAr}</h2>
                <p className="text-[11px] text-muted-foreground truncate">{gradeNameAr}</p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setFontScale((s) => (s === "normal" ? "large" : "normal"))}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-medium"
              >
                {fontScale === "normal" ? (
                  <ZoomIn className="size-3.5" />
                ) : (
                  <ZoomOut className="size-3.5" />
                )}
                <span>{fontScale === "normal" ? "تكبير" : "عادي"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowArabic((v) => !v)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-medium"
              >
                {showArabic ? <EyeOff className="size-3.5" /> : <Eye className="size-3.5" />}
                <span>{showArabic ? "إخفاء" : "ترجمة"}</span>
              </button>

              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => window.print()}
                className="h-8 rounded-lg text-[11px] font-medium gap-1"
              >
                <Printer className="size-3.5" />
                <span>PDF</span>
              </Button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto px-4 py-5">
            <div className="mx-auto max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border">
                <h3 className="text-sm font-semibold">{activeReaderUnit.titleAr}</h3>
                <CheckProgressControls itemId={activeReaderUnit.id} compact />
              </div>

              <div className="divide-y divide-border/60">
                {activeReaderUnit.exercises.map((ex) =>
                  renderExercise(activeReaderUnit, ex, true),
                )}
              </div>
            </div>
          </div>

          <footer className="border-t border-border px-4 py-2.5 flex items-center justify-between">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={readerUnitIdx === 0}
              onClick={() => setReaderUnitIdx((i) => Math.max(0, i - 1))}
              className="h-8 rounded-lg text-xs gap-1"
            >
              <ChevronRight className="size-3.5" />
              <span>السابق</span>
            </Button>

            <span className="text-xs text-muted-foreground tabular-nums">
              {readerUnitIdx + 1} / {activityUnits.length}
            </span>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={readerUnitIdx >= activityUnits.length - 1}
              onClick={() =>
                setReaderUnitIdx((i) => Math.min(activityUnits.length - 1, i + 1))
              }
              className="h-8 rounded-lg text-xs gap-1"
            >
              <span>التالي</span>
              <ChevronLeft className="size-3.5" />
            </Button>
          </footer>
        </div>
      )}

      {/* Printable Clean PDF Sheet */}
      <div className="print-only-sheet">
        <div className="border-b border-neutral-300 pb-3 mb-5">
          <h1 className="text-xl font-bold text-black">
            النشاطات المحلولة — {gradeNameAr}
          </h1>
          <p
            dir={targetDir}
            className={cn("text-xs text-neutral-600 mt-1", isRtlTarget ? "text-right" : "text-left")}
          >
            {gradeNameEn} — Solved Activity Book
          </p>
        </div>

        <div className="space-y-5">
          {activityUnits.map((unit) => (
            <section key={unit.id} className="space-y-2.5">
              <div className="bg-neutral-100 border border-neutral-300 rounded px-3 py-1.5">
                <h2 className="text-base font-bold text-black">{unit.titleAr}</h2>
              </div>
              {unit.exercises.map((ex) => (
                <div
                  key={ex.id}
                  className="border border-neutral-300 rounded p-3 space-y-1.5 print-break-avoid"
                >
                  <div className="flex justify-between gap-2 border-b border-neutral-200 pb-1">
                    <h3 className="text-xs font-bold text-black">{ex.titleAr}</h3>
                    <span dir="ltr" className="text-[11px] text-neutral-600">
                      {ex.pageRef}
                    </span>
                  </div>
                  <ol className="list-decimal pr-4 space-y-1 text-xs">
                    {ex.items.map((item, idx) => (
                      <li key={idx} className="print-break-avoid">
                        <p
                          dir={targetDir}
                          className={cn("text-black", isRtlTarget ? "text-right" : "text-left")}
                        >
                          {item.promptEn}
                        </p>
                        <p
                          dir={targetDir}
                          className={cn(
                            "font-bold text-emerald-800",
                            isRtlTarget ? "text-right" : "text-left",
                          )}
                        >
                          {item.answerEn}
                        </p>
                        {item.ar && <p className="text-neutral-700">{item.ar}</p>}
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
