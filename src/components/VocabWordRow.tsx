import { type ReactNode, useState } from "react";
import { Check, LoaderCircle, Plus, RotateCcw, Search, Square, Trash2, Volume2, Wand2, X } from "lucide-react";
import { MarkDifficultButton } from "./MarkDifficultButton";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import type { CustomVocabKind } from "../lib/customVocab";
import { openDevPosterStudio } from "../lib/devPosterBridge";
import { playAudio, replaySpeech, stopAllSpeech, useSpeechPlayback } from "../lib/prefs";
import type { ReviewItemDraft } from "../lib/reviewStore";
import { buildHighlightSegments } from "../lib/smartSearch";
import { cn } from "../lib/utils";

export const CEFR_LEVEL_CODES = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;

export type SearchSortMode = "relevance" | "default" | "shortest";
export type SearchMatchMode = "smart" | "exact";
export type LearnedFilterMode = "all" | "unlearned" | "learned";

export function HighlightedText({
  text,
  query,
  className,
}: {
  text: string;
  query?: string;
  className?: string;
}) {
  if (!query || !query.trim()) {
    return <span className={className}>{text}</span>;
  }
  const segments = buildHighlightSegments(text, query);
  return (
    <span className={className}>
      {segments.map((seg, i) =>
        seg.match ? (
          <mark
            key={i}
            className="rounded-xs bg-amber-300/50 px-0.5 text-inherit dark:bg-amber-400/30"
          >
            {seg.text}
          </mark>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </span>
  );
}

interface CustomVocabComposerProps {
  kind: CustomVocabKind;
  defaultLevel?: number;
  onAdd: (item: {
    kind: CustomVocabKind;
    target: string;
    meaning: string;
    pron?: string;
    level: number;
  }) => void;
  onClose: () => void;
}

export function CustomVocabComposer({
  kind,
  defaultLevel = 0,
  onAdd,
  onClose,
}: CustomVocabComposerProps) {
  const [target, setTarget] = useState("");
  const [meaning, setMeaning] = useState("");
  const [pron, setPron] = useState("");
  const [level, setLevel] = useState(() =>
    defaultLevel >= 0 && defaultLevel <= 5 ? defaultLevel : 0,
  );

  const isSentence = kind === "sentence";
  const canSubmit = target.trim().length > 0 && meaning.trim().length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    onAdd({
      kind,
      target: target.trim(),
      meaning: meaning.trim(),
      pron: pron.trim() || undefined,
      level,
    });
    setTarget("");
    setMeaning("");
    setPron("");
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="surface mt-2.5 space-y-2.5 rounded-2xl p-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-bold text-foreground">
          {isSentence ? "إضافة جملة جديدة" : "إضافة كلمة جديدة"}
        </p>
        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق"
          className="grid size-7 place-items-center rounded-full text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="size-4" />
        </button>
      </div>

      {isSentence ? (
        <textarea
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="اكتب الجملة باللغة المستهدفة…"
          dir="auto"
          rows={2}
          maxLength={240}
          className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
        />
      ) : (
        <input
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder="اكتب الكلمة باللغة المستهدفة…"
          dir="auto"
          maxLength={100}
          className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
        />
      )}

      <input
        value={meaning}
        onChange={(e) => setMeaning(e.target.value)}
        placeholder="المعنى…"
        dir="auto"
        maxLength={200}
        className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
      />

      <div className="flex items-center gap-2">
        <input
          value={pron}
          onChange={(e) => setPron(e.target.value)}
          placeholder="النطق (اختياري)"
          dir="auto"
          maxLength={200}
          className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
        />
        <select
          aria-label="المستوى"
          value={level}
          onChange={(e) => setLevel(Number(e.target.value))}
          className="h-10 shrink-0 rounded-xl border border-border bg-background px-2.5 text-xs font-semibold outline-none"
        >
          {CEFR_LEVEL_CODES.map((code, idx) => (
            <option key={code} value={idx}>
              {code}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center justify-end gap-2 pt-0.5">
        <button
          type="button"
          onClick={onClose}
          className="h-9 rounded-xl border border-border px-3.5 text-xs font-semibold text-muted-foreground transition hover:text-foreground"
        >
          إلغاء
        </button>
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition disabled:opacity-45"
        >
          <Plus className="size-3.5" />
          <span>حفظ</span>
        </button>
      </div>
    </form>
  );
}

interface VocabSearchHeaderProps {
  search: string;
  onSearchChange: (val: string) => void;
  placeholder: string;
  level?: number;
  onLevelChange?: (lvl: number) => void;
  countText: string;
  busy?: boolean;
  pos?: string;
  onPosChange?: (pos: string) => void;
  posOptions?: Array<{ value: string; label: string }>;
  actionSlot?: ReactNode;
}

export function VocabSearchHeader({
  search,
  onSearchChange,
  placeholder,
  level,
  onLevelChange,
  countText,
  busy = false,
  pos,
  onPosChange,
  posOptions,
  actionSlot,
}: VocabSearchHeaderProps) {
  const speech = useSpeechPlayback();

  return (
    <div className="mt-3 space-y-2 pb-1">
      <div className="flex items-center gap-2">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl bg-muted px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={placeholder}
            maxLength={120}
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          {busy && <LoaderCircle className="size-4 shrink-0 animate-spin text-muted-foreground" />}
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => onSearchChange("")}
              aria-label="مسح البحث"
              className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground transition hover:bg-background/80 hover:text-foreground active:scale-95"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          )}
        </label>

        {onLevelChange && level !== undefined && (
          <select
            aria-label="تصفية حسب المستوى"
            value={level}
            onChange={(e) => onLevelChange(Number(e.target.value))}
            className="h-11 shrink-0 rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-foreground outline-none"
          >
            <option value={-1}>كل المستويات</option>
            {CEFR_LEVEL_CODES.map((code, idx) => (
              <option key={code} value={idx}>
                {code}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 text-xs text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="tabular-nums">{countText}</span>
          {onPosChange && posOptions && posOptions.length > 0 && (
            <select
              aria-label="تصفية حسب نوع الكلمة"
              value={pos ?? ""}
              onChange={(e) => onPosChange(e.target.value)}
              className="h-8 rounded-lg border border-border bg-card px-2 text-[11px] font-semibold text-foreground outline-none"
            >
              {posOptions.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(speech.isPlaying || speech.lastKey) && (
            <>
              <button
                type="button"
                disabled={!speech.isPlaying}
                onClick={stopAllSpeech}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-medium text-foreground disabled:opacity-45"
              >
                <Square className="size-3" />
                <span>إيقاف</span>
              </button>
              <button
                type="button"
                onClick={() => replaySpeech()}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-2.5 text-[11px] font-medium text-foreground"
              >
                <RotateCcw className="size-3" />
                <span>إعادة</span>
              </button>
            </>
          )}
          {actionSlot}
        </div>
      </div>
    </div>
  );
}

interface VocabWordRowProps {
  rank?: number;
  levelCode?: string;
  posAr?: string;
  isCustom?: boolean;
  target: string;
  pronAr?: string;
  meaningAr: string;
  exampleEn?: string;
  exampleAr?: string;
  highlightQuery?: string;
  lang: string;
  isRtlTarget: boolean;
  learned: boolean;
  onToggleLearned: () => void;
  onDelete?: () => void;
  speechKey: string;
  reviewItem: ReviewItemDraft;
  cardMode?: boolean;
}

export function VocabWordRow({
  rank,
  levelCode,
  posAr,
  isCustom = false,
  target,
  pronAr,
  meaningAr,
  exampleEn,
  exampleAr,
  highlightQuery,
  lang,
  isRtlTarget,
  learned,
  onToggleLearned,
  onDelete,
  speechKey,
  reviewItem,
  cardMode = false,
}: VocabWordRowProps) {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const speech = useSpeechPlayback();
  const isSpeakingThis = speech.isPlaying && speech.activeKey === speechKey;

  const openWordPoster = () =>
    openDevPosterStudio({
      text: target,
      meaning: meaningAr,
      pronunciation: pronAr,
      lang,
      focusWord: target,
    });

  const metaParts: string[] = [];
  if (isCustom) metaParts.push("مضافة");
  else if (rank !== undefined) metaParts.push(String(rank));
  if (levelCode) metaParts.push(levelCode);
  if (posAr) metaParts.push(posAr);

  return (
    <li
      className={cn(
        "flex items-start gap-3 py-3.5 [content-visibility:auto] [contain-intrinsic-size:88px]",
        cardMode && "surface rounded-2xl px-4",
        learned && "bg-success/[0.04]",
      )}
    >
      <div className="min-w-0 flex-1">
        {metaParts.length > 0 && (
          <div className="mb-1 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
            {isCustom ? (
              <span className="font-semibold text-primary">مضافة</span>
            ) : (
              rank !== undefined && <span className="font-display tabular-nums">{rank}</span>
            )}
            {(isCustom || rank !== undefined) && (levelCode || posAr) && (
              <span aria-hidden="true">·</span>
            )}
            {levelCode && (
              <span dir="ltr" className="font-display">
                {levelCode}
              </span>
            )}
            {levelCode && posAr && <span aria-hidden="true">·</span>}
            {posAr && <span>{posAr}</span>}
          </div>
        )}

        <p
          dir={isRtlTarget ? "rtl" : "ltr"}
          onClick={isDev ? openWordPoster : undefined}
          title={isDev ? "اضغط لتعديل الكلمة وسحبها كصورة" : undefined}
          className={cn(
            "break-words font-display text-[17px] font-bold leading-snug text-foreground",
            isRtlTarget ? "text-right" : "text-left",
            isDev && "cursor-pointer transition hover:text-primary hover:underline decoration-primary/45 underline-offset-4",
          )}
        >
          <HighlightedText text={target} query={highlightQuery} />
        </p>

        {pronAr && (
          <p className="mt-1 break-words text-xs text-muted-foreground" dir="auto">
            <HighlightedText text={pronAr} query={highlightQuery} />
          </p>
        )}

        <p className="mt-0.5 break-words text-[13px] font-medium text-foreground/90" dir="auto">
          <HighlightedText text={meaningAr} query={highlightQuery} />
        </p>

        {highlightQuery?.trim() && (exampleEn || exampleAr) && (
          <div className="mt-1.5 space-y-0.5 border-s-2 border-border ps-2 text-[11.5px] text-muted-foreground">
            {exampleEn && (
              <p dir={isRtlTarget ? "rtl" : "ltr"} className="break-words">
                <HighlightedText text={exampleEn} query={highlightQuery} />
              </p>
            )}
            {exampleAr && (
              <p dir="auto" className="break-words">
                <HighlightedText text={exampleAr} query={highlightQuery} />
              </p>
            )}
          </div>
        )}
      </div>

      <div className="mt-2 flex shrink-0 items-center gap-1.5">
        {isDev && (
          <button
            type="button"
            onClick={openWordPoster}
            aria-label={`تحويل لصورة: ${target}`}
            title="تعديل وسحب كصورة"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-[#9E6E46]/35 bg-[#F3E6CE] text-[#6E4427] transition hover:bg-[#E7D4B3] active:scale-90 sm:size-10"
          >
            <Wand2 className="size-3.5" />
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            aria-label={`حذف: ${target}`}
            title="حذف الكلمة المضافة"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-border bg-card text-muted-foreground transition hover:text-destructive active:scale-90 sm:size-10"
          >
            <Trash2 className="size-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLearned}
          aria-label={learned ? `تم حفظ: ${target}` : `حفظ الكلمة: ${target}`}
          aria-pressed={learned}
          title={learned ? "تم حفظ الكلمة" : "حفظ الكلمة"}
          className={cn(
            "grid size-9 shrink-0 place-items-center rounded-full border transition active:scale-90 sm:size-10",
            learned
              ? "border-success/60 bg-success/15 text-success"
              : "border-border bg-card text-muted-foreground hover:text-foreground",
          )}
        >
          <Check className="size-4" strokeWidth={2.4} />
        </button>

        <MarkDifficultButton size="md" item={reviewItem} className="size-9 bg-card sm:size-10" />

        <button
          type="button"
          aria-label={`استمع: ${target}`}
          onClick={() =>
            isSpeakingThis ? stopAllSpeech() : playAudio(target, { lang, key: speechKey })
          }
          className={cn(
            "grid size-10 shrink-0 place-items-center rounded-full transition active:scale-90",
            isSpeakingThis ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
          )}
        >
          {isSpeakingThis ? <Square className="size-3.5" /> : <Volume2 className="size-4" />}
        </button>
      </div>
    </li>
  );
}
