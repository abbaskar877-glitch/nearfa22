import { useDeferredValue, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronDown, ChevronLeft, ChevronRight, LoaderCircle, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { LevelPickerSheet } from "../components/PathHeader";
import { SpeakButton } from "../components/QuestionView";
import { VocabWordRow } from "../components/VocabWordRow";
import { Button } from "../components/ui/button";
import { useLearnedItems } from "../lib/niCompanion";
import {
  CEFR_LEVELS,
  getCompletedStages,
  isNodeDone,
  stageToNode,
  usePathProgress,
  useSelectedPathLevel,
} from "../lib/path";
import { usePrefs } from "../lib/prefs";
import { pathStageQuery } from "../lib/queries";
import { RTL_LANGS } from "../lib/questions";
import { cn } from "../lib/utils";

const BATCH_SIZE = 5;

export function LearnVocabPage() {
  const [prefs, , prefsReady] = usePrefs();
  const lang = prefs.active;
  const isTablet = prefs.deviceMode === "tablet";
  const { progress, ready: pathReady } = usePathProgress(lang);
  const [pickedLevel, setPickedLevel] = useSelectedPathLevel(lang);
  const [levelModalOpen, setLevelModalOpen] = useState(false);

  const viewLevel = pickedLevel ?? Math.floor(Math.min(progress.next, 935) / 156);
  const getLevelDone = (lvl: number) =>
    Array.from({ length: 156 }, (_, idx) => lvl * 156 + idx).filter((n) =>
      isNodeDone(n, progress),
    ).length;

  const [kind, setKind] = useState<"words" | "sentences">("words");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query.trim().toLocaleLowerCase());
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);

  const completedStages = getCompletedStages(progress)
    .filter((s) => Math.floor(s / 130) === viewLevel)
    .reverse();

  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [viewLevel]);

  const visibleStages = completedStages.slice(0, visibleCount);

  return (
    <main className="mx-auto min-h-screen max-w-md overflow-x-clip pb-16 md:max-w-3xl lg:max-w-4xl">
      <div className="sticky top-0 z-20 border-b border-border bg-background/95 px-5 pb-3 pt-5 backdrop-blur">
        <header className="flex items-center gap-3">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" aria-label="رجوع">
              <ChevronRight />
            </Link>
          </Button>
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-bold">مفرداتي</h1>
            <p className="text-xs text-muted-foreground tabular-nums">
              <span dir="ltr" className="font-display">
                {CEFR_LEVELS[viewLevel].code}
              </span>{" "}
              · {(completedStages.length * 20).toLocaleString("en")} كلمة من{" "}
              {completedStages.length} مرحلة
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLevelModalOpen(true)}
            aria-haspopup="dialog"
            aria-label={`المستوى: ${CEFR_LEVELS[viewLevel].code}، اضغط للتغيير`}
            className="flex h-9 shrink-0 items-center gap-1 rounded-full border border-border bg-card px-3 text-xs font-semibold transition active:scale-95"
          >
            <span dir="ltr" className="font-display font-bold">
              {CEFR_LEVELS[viewLevel].code}
            </span>
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </button>
        </header>

        <div className="mt-3 flex gap-2">
          <label className="flex min-w-0 flex-1 items-center gap-2.5 rounded-full bg-muted px-4">
            <Search className="size-4 shrink-0 text-muted-foreground" />
            <input
              aria-label="ابحث بمفرداتي"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={60}
              placeholder="ابحث بالكلمة أو المعنى"
              className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
          </label>
          <div className="flex rounded-full bg-muted p-1 text-xs">
            {(["words", "sentences"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={kind === tab}
                onClick={() => setKind(tab)}
                className={cn(
                  "rounded-full px-3.5 py-1 transition",
                  kind === tab
                    ? "bg-foreground font-semibold text-background"
                    : "text-muted-foreground",
                )}
              >
                {tab === "words" ? "كلمات" : "جمل"}
              </button>
            ))}
          </div>
        </div>

        {deferredQuery && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            البحث يشمل المراحل المعروضة · اعرض مراحل أكثر حتى يوسع البحث
          </p>
        )}
      </div>

      <div className="px-5">
        {!pathReady || !prefsReady ? (
          <p className="p-10 text-center text-sm text-muted-foreground">جارِ التحميل…</p>
        ) : completedStages.length ? (
          <>
            {visibleStages.map((stage) => (
              <StageVocabSection
                key={`${lang}-${stage}`}
                lang={lang}
                stage={stage}
                kind={kind}
                q={deferredQuery}
                isTablet={isTablet}
              />
            ))}
            {visibleCount < completedStages.length && (
              <Button
                variant="secondary"
                className="mt-6 h-12 w-full rounded-2xl"
                onClick={() => setVisibleCount((c) => c + BATCH_SIZE)}
              >
                عرض مراحل أكثر ({completedStages.length - visibleCount} متبقية)
              </Button>
            )}
          </>
        ) : (
          <div className="mt-16 text-center">
            <p className="font-semibold">بعدك ما جمعت مفردات بهذا المستوى</p>
            <p className="mt-1 text-sm text-muted-foreground">
              كل مرحلة تخلصها تضيف 20 كلمة وجملها هنا.
            </p>
          </div>
        )}
      </div>

      {levelModalOpen && (
        <LevelPickerSheet
          level={viewLevel}
          done={getLevelDone}
          total={156}
          onClose={() => setLevelModalOpen(false)}
          onPick={(lvl) => {
            setPickedLevel(lvl);
            setLevelModalOpen(false);
            window.scrollTo({ top: 0 });
          }}
        />
      )}
    </main>
  );
}

function StageVocabSection({
  lang,
  stage,
  kind,
  q,
  isTablet,
}: {
  lang: string;
  stage: number;
  kind: "words" | "sentences";
  q: string;
  isTablet: boolean;
}) {
  const { data, isError, refetch, isLoading } = useQuery(pathStageQuery(lang, stage));
  const { learnedSet, toggleLearned } = useLearnedItems(lang);
  const level = Math.floor(stage / 130);
  const levelCode = CEFR_LEVELS[level].code;
  const items = (kind === "words" ? data?.words : data?.sentences) ?? [];
  const filtered = q
    ? items.filter(
        (item) =>
          item.target.toLocaleLowerCase().includes(q) ||
          item.gloss.toLocaleLowerCase().includes(q) ||
          item.key.toLowerCase().includes(q),
      )
    : items;

  if (q && data && !filtered.length) return null;

  return (
    <section className="mt-6">
      <div className="mb-2 flex items-center gap-2">
        <span className="node-idle grid size-9 shrink-0 place-items-center rounded-xl font-display text-sm font-bold tabular-nums">
          {(stage % 130) + 1}
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold">المرحلة {(stage % 130) + 1}</h2>
          <p className="text-[11px] text-muted-foreground">
            <span dir="ltr" className="font-display">
              {levelCode}
            </span>
          </p>
        </div>
        <Button asChild variant="ghost" size="sm" className="rounded-full text-xs">
          <Link to={`/lesson/${stageToNode(stage)}`}>
            <ChevronLeft className="size-3.5" /> تمرّن
          </Link>
        </Button>
      </div>

      {isLoading && (
        <div className="surface flex items-center justify-center gap-2 rounded-2xl p-6 text-xs text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" /> جارِ التحميل
        </div>
      )}

      {isError && (
        <div className="surface rounded-2xl p-4 text-sm">
          تعذر التحميل.{" "}
          <Button variant="link" onClick={() => refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      )}

      {data && kind === "words" && (
        <ul
          className={
            isTablet
              ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
              : "divide-y divide-border border-t border-border"
          }
        >
          {filtered.map((item, idx) => (
            <VocabWordRow
              key={item.key}
              rank={idx + 1}
              levelCode={levelCode}
              target={item.target}
              pronAr={item.pron}
              meaningAr={item.gloss}
              lang={lang}
              isRtlTarget={RTL_LANGS.has(lang)}
              learned={learnedSet.has(`v:${item.key}`)}
              onToggleLearned={() =>
                toggleLearned(`v:${item.key}`, item.target.split(" ").slice(0, 3).join(" "))
              }
              speechKey={`lv-${item.key}`}
              cardMode={isTablet}
              reviewItem={{
                kind: "word",
                target: item.target,
                meaningAr: item.gloss,
                pron: item.pron,
                lang,
                sourceType: "path",
                sourceLabelAr: `مفرداتي (${levelCode} · المرحلة ${(stage % 130) + 1})`,
                sourceUrl: `/lesson/${stageToNode(stage)}`,
              }}
            />
          ))}
        </ul>
      )}

      {data && kind === "sentences" && (
        <ul
          className={
            isTablet
              ? "grid grid-cols-1 gap-2.5 sm:grid-cols-2"
              : "divide-y divide-border border-t border-border"
          }
        >
          {filtered.map((item) => {
            const learned = learnedSet.has(`v:${item.key}`);
            return (
              <li
                key={item.key}
                className={cn(
                  "flex items-center gap-3 py-3.5 [content-visibility:auto] [contain-intrinsic-size:60px]",
                  isTablet && "surface rounded-2xl px-4",
                  learned && "bg-success/[0.04]",
                )}
              >
                <div className="min-w-0 flex-1">
                  <p
                    dir={RTL_LANGS.has(lang) ? "rtl" : "ltr"}
                    className="break-words text-sm font-semibold leading-relaxed"
                  >
                    {item.target}
                  </p>
                  {item.pron && (
                    <p data-no-ui-translate="true" className="mt-0.5 break-words text-xs text-muted-foreground">{item.pron}</p>
                  )}
                  <p className="mt-0.5 break-words text-xs text-muted-foreground">{item.gloss}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      toggleLearned(`v:${item.key}`, item.target.split(" ").slice(0, 3).join(" "))
                    }
                    aria-label={learned ? "محفوظة — اضغط للإلغاء" : "تم الحفظ"}
                    aria-pressed={learned}
                    title={learned ? "تم حفظها" : "تم حفظها"}
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-full border transition active:scale-90",
                      learned
                        ? "border-success/60 bg-success/15 text-success"
                        : "border-border bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Check className="size-3.5" strokeWidth={2.6} />
                  </button>
                  <MarkDifficultButton
                    size="sm"
                    item={{
                      kind: "sentence",
                      target: item.target,
                      meaningAr: item.gloss,
                      pron: item.pron,
                      lang,
                      sourceType: "path",
                      sourceLabelAr: `مفرداتي (${levelCode} · المرحلة ${(stage % 130) + 1})`,
                      sourceUrl: `/lesson/${stageToNode(stage)}`,
                    }}
                  />
                  <SpeakButton text={item.target} lang={lang} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
