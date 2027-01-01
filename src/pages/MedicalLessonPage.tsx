import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  BookText,
  ChevronLeft,
  Flame,
  LoaderCircle,
  RotateCcw,
  Star,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { MarkDifficultButton } from "../components/MarkDifficultButton";
import { QuestionView, SpeakButton } from "../components/QuestionView";
import { Button } from "../components/ui/button";
import { saveMedStars } from "../lib/activeSpecialty";
import { getLocalizedSpecialtyName } from "../lib/medicalIcons";
import { emitNiEvent } from "../lib/niCompanion";
import { getRequiredCorrect, isPassed } from "../lib/path";
import { usePrefs } from "../lib/prefs";
import { medicalSpecialtiesQuery, medicalStageQuery } from "../lib/queries";
import {
  generateStageQuestions,
  getCorrectAnswerText,
  PRAISES,
  RTL_LANGS,
  sfx,
  type StagePayload,
} from "../lib/questions";
import { cn } from "../lib/utils";

export function MedicalLessonPage() {
  const { specialty = "lab-analysis", unit: rawUnit = "0" } = useParams();
  const unit = Number(rawUnit);
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const [retryKey, setRetryKey] = useState(0);

  const specsQuery = useQuery(medicalSpecialtiesQuery("all", lang, prefs.uiLang));
  const specMeta = specsQuery.data?.find((s) => s.id === specialty);
  const maxUnits = specMeta ? Math.ceil(specMeta.wordCount / 20) : 250;

  const stageQuery = useQuery({
    ...medicalStageQuery(specialty, unit, lang, prefs.uiLang),
    enabled: Number.isInteger(unit) && unit >= 0 && unit < maxUnits,
  });

  if (!Number.isInteger(unit) || unit < 0 || unit >= maxUnits) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="text-xl font-bold">المرحلة التدريبية غير موجودة</h1>
        <Button asChild className="mt-6 rounded-2xl">
          <Link to={`/specialties/${specialty}`}>رجوع للتخصص</Link>
        </Button>
      </main>
    );
  }

  if (stageQuery.isError) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <p className="text-sm">تعذر تحميل المرحلة التدريبية.</p>
        <Button className="mt-4 rounded-2xl" onClick={() => stageQuery.refetch()}>
          إعادة المحاولة
        </Button>
        <Button asChild variant="link" className="mt-2">
          <Link to={`/specialties/${specialty}`}>رجوع للتخصص</Link>
        </Button>
      </main>
    );
  }

  const specDisplayName = specMeta
    ? getLocalizedSpecialtyName(specMeta, prefs.uiLang)
    : "التخصص";

  if (!stageQuery.data) {
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center px-6 text-center">
        <div className="node-current animate-pop grid size-20 place-items-center rounded-3xl">
          <span className="font-display text-3xl font-bold tabular-nums">{unit + 1}</span>
        </div>
        <h1 className="mt-5 text-xl font-bold">
          نجهّز مرحلة {specDisplayName}…
        </h1>
        <LoaderCircle className="mt-6 size-5 animate-spin text-muted-foreground" />
      </main>
    );
  }

  return (
    <MedicalSessionView
      key={`${lang}-${specialty}-${unit}-${retryKey}`}
      lang={lang}
      specialty={specialty}
      specialtyName={specDisplayName}
      domain={specMeta?.domain ?? "medical"}
      unit={unit}
      maxUnits={maxUnits}
      data={stageQuery.data}
      sound={prefs.sound}
      haptics={prefs.haptics}
      onRetry={() => setRetryKey((k) => k + 1)}
    />
  );
}

function MedicalSessionView({
  lang,
  specialty,
  specialtyName,
  domain,
  unit,
  maxUnits,
  data,
  sound,
  haptics,
  onRetry,
}: {
  lang: string;
  specialty: string;
  specialtyName: string;
  domain: string;
  unit: number;
  maxUnits: number;
  data: StagePayload;
  sound: boolean;
  haptics: boolean;
  onRetry: () => void;
}) {
  const navigate = useNavigate();
  const seed = `med:${lang}:${specialty}:${unit}`;
  const questions = useMemo(() => generateStageQuestions(data, lang, seed), [data, lang, seed]);

  const [phase, setPhase] = useState<"start" | "play" | "end">("start");
  const [queue, setQueue] = useState<number[]>(() => questions.map((_, idx) => idx));
  const [pos, setPos] = useState(0);
  const [stats, setStats] = useState({ correct: 0, wrong: 0, xp: 0, combo: 0, best: 0 });
  const [missed, setMissed] = useState<number[]>([]);
  const [pendingAnswer, setPendingAnswer] = useState<{ ok: boolean; picked: string } | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; praise: string } | null>(null);
  const finishedRef = useRef(false);

  const currentQIdx = queue[pos];
  const currentQ = questions[currentQIdx];
  const isRetryItem = queue.slice(0, pos).includes(currentQIdx);
  const firstTryCount = questions.length - missed.length;
  const required = getRequiredCorrect(questions.length);
  const passed = isPassed(firstTryCount, questions.length);

  const submitResult = (ok: boolean) => {
    setFeedback({ ok, praise: PRAISES[Math.floor(Math.random() * PRAISES.length)] });
    if (!ok && !isRetryItem) {
      setMissed((prev) => (prev.includes(currentQIdx) ? prev : [...prev, currentQIdx]));
    }
    setStats((prev) => {
      const nextCombo = ok ? prev.combo + 1 : 0;
      return {
        correct: prev.correct + (ok ? 1 : 0),
        wrong: prev.wrong + (ok ? 0 : 1),
        xp: prev.xp + (ok ? (isRetryItem ? 5 : 10) + (nextCombo >= 5 ? 5 : 0) : 0),
        combo: nextCombo,
        best: Math.max(prev.best, nextCombo),
      };
    });
    if (ok) {
      sfx.correct(sound, haptics);
      emitNiEvent("correct");
    } else {
      sfx.wrong(sound, haptics);
      emitNiEvent("wrong");
    }
  };

  const finishLesson = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    const acc = stats.correct / Math.max(1, stats.correct + stats.wrong);
    const stars = acc >= 0.9 ? 3 : acc >= 0.75 ? 2 : 1;
    if (passed) {
      saveMedStars(specialty, unit, stars, lang);
      emitNiEvent("stage_complete");
    }
    sfx.finish(sound);
    setPhase("end");
  };

  const advance = () => {
    let nextQueue = queue;
    if (
      feedback &&
      !feedback.ok &&
      currentQ &&
      currentQ.kind !== "match" &&
      queue.filter((i) => i === currentQIdx).length < 3
    ) {
      nextQueue = queue.slice();
      nextQueue.splice(Math.min(pos + 4, nextQueue.length), 0, currentQIdx);
      setQueue(nextQueue);
    }
    setPendingAnswer(null);
    setFeedback(null);
    if (pos + 1 >= nextQueue.length) {
      finishLesson();
      return;
    }
    setPos(pos + 1);
  };

  if (phase === "start") {
    return (
      <main className="tablet-narrow-read glow mx-auto flex min-h-screen max-w-md flex-col px-5 pb-10 pt-6">
        <Link
          to={`/specialties/${specialty}`}
          aria-label="رجوع"
          className="grid size-10 place-items-center rounded-full text-muted-foreground"
        >
          <X className="size-5" />
        </Link>
        <div className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="node-current animate-pop grid size-20 place-items-center rounded-3xl">
            <span className="font-display text-3xl font-bold tabular-nums">{unit + 1}</span>
          </div>
          <p className="mt-5 text-xs text-muted-foreground">{specialtyName}</p>
          <h1 className="mt-1 text-2xl font-bold">المرحلة {unit + 1}</h1>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
            {domain === "engineering"
              ? "تدريب تفاعلي على المصطلحات والجمل الهندسية والتقنية."
              : domain === "medical"
                ? "تدريب تفاعلي على مصطلحات وجمل التخصص الطبي السريرية."
                : "تدريب تفاعلي على المصطلحات والجمل العملية في هذا التخصص."}
          </p>
          <div className="mt-6 grid w-full grid-cols-3 gap-3">
            <div className="surface rounded-2xl p-3 text-center">
              <div className="flex justify-center text-muted-foreground">
                <BookText className="size-4" />
              </div>
              <div className="mt-1.5 font-display text-xl font-bold tabular-nums">
                {data.words.length}
              </div>
              <div className="text-[11px] text-muted-foreground">مصطلح تخصصي</div>
            </div>
            <div className="surface rounded-2xl p-3 text-center">
              <div className="flex justify-center text-muted-foreground">
                <Trophy className="size-4" />
              </div>
              <div className="mt-1.5 font-display text-xl font-bold tabular-nums">
                {data.sentences.length}
              </div>
              <div className="text-[11px] text-muted-foreground">جملة عملية</div>
            </div>
            <div className="surface rounded-2xl p-3 text-center">
              <div className="flex justify-center text-muted-foreground">
                <Target className="size-4" />
              </div>
              <div className="mt-1.5 font-display text-xl font-bold tabular-nums">
                {questions.length}
              </div>
              <div className="text-[11px] text-muted-foreground">سؤال</div>
            </div>
          </div>
        </div>
        <Button onClick={() => setPhase("play")} className="h-14 rounded-2xl text-base font-bold">
          ابدأ المرحلة
        </Button>
      </main>
    );
  }

  if (phase === "end") {
    const accuracy = Math.round((stats.correct / Math.max(1, stats.correct + stats.wrong)) * 100);
    const stars = accuracy >= 90 ? 3 : accuracy >= 75 ? 2 : 1;
    const nextUnit = unit + 1 < maxUnits ? unit + 1 : null;

    return (
      <main className="tablet-narrow-read glow mx-auto min-h-screen max-w-md px-5 pb-10 pt-10 text-center">
        <div className="animate-pop text-7xl">{passed ? "🎉" : "💪"}</div>
        <h1 className="mt-4 text-2xl font-bold">
          {passed ? "أتممت المرحلة بنجاح!" : "قربت! حاول مرة ثانية"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {specialtyName} · المرحلة {unit + 1}
        </p>
        <div
          className={cn(
            "mx-auto mt-4 w-fit rounded-2xl px-4 py-2 text-sm font-semibold",
            passed ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive",
          )}
        >
          <span className="font-display tabular-nums">
            {firstTryCount}/{questions.length}
          </span>{" "}
          صحيحة من أول مرة · المطلوب{" "}
          <span className="font-display tabular-nums">{required}</span>
        </div>

        {passed && (
          <div className="mt-5 flex justify-center gap-2">
            {[1, 2, 3].map((idx) => (
              <Star
                key={idx}
                className={cn(
                  "size-10 animate-pop",
                  idx <= stars ? "fill-reward text-reward" : "text-muted",
                )}
              />
            ))}
          </div>
        )}

        <section className="mt-8 text-start">
          <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold">
            <BookText className="size-4" /> مصطلحات الوحدة ({data.words.length})
          </h2>
          <ul className="surface max-h-72 divide-y divide-border overflow-y-auto rounded-2xl">
            {data.words.map((w) => (
              <li key={w.key} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p
                    data-target-text="true"
                    dir={RTL_LANGS.has(lang) ? "rtl" : "ltr"}
                    className={cn(
                      "font-semibold",
                      RTL_LANGS.has(lang) ? "text-right" : "text-left",
                    )}
                  >
                    {w.target}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {w.gloss}
                    {w.pron && <span> · <span data-no-ui-translate="true">{w.pron}</span></span>}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <MarkDifficultButton
                    size="sm"
                    item={{
                      kind: "word",
                      target: w.target,
                      meaningAr: w.gloss,
                      pron: w.pron,
                      lang,
                      sourceType: "specialty",
                      sourceLabelAr: `${specialtyName} · المرحلة ${unit + 1}`,
                      sourceUrl: `/specialties/${specialty}/lesson/${unit}`,
                    }}
                  />
                  <SpeakButton text={w.target} lang={lang} />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-8 grid gap-3">
          {!passed && (
            <Button className="h-14 rounded-2xl text-base font-semibold" onClick={onRetry}>
              <RotateCcw /> أعد المحاولة
            </Button>
          )}
          {passed && nextUnit !== null && (
            <Button
              className="h-14 rounded-2xl text-base font-semibold"
              onClick={() => navigate(`/specialties/${specialty}/lesson/${nextUnit}`)}
            >
              المرحلة التالية <ChevronLeft />
            </Button>
          )}
          <Button asChild variant="secondary" className="h-12 rounded-2xl">
            <Link to={`/specialties/${specialty}`}>رجوع للتخصص</Link>
          </Button>
        </div>
      </main>
    );
  }

  if (!currentQ) return null;

  const uniqueAnswered = Math.min(
    questions.length,
    queue.slice(0, pos).filter((idx, i) => queue.indexOf(idx) === i).length,
  );

  return (
    <main className="tablet-narrow-read mx-auto flex min-h-screen max-w-md flex-col px-5 pb-40 pt-5">
      <header className="flex items-center gap-3">
        <Link
          to={`/specialties/${specialty}`}
          aria-label="خروج"
          className="grid size-9 place-items-center rounded-full text-muted-foreground"
        >
          <X className="size-5" />
        </Link>
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-success transition-all duration-500"
            style={{ width: `${(pos / queue.length) * 100}%` }}
          />
        </div>
        <span
          className={cn(
            "flex items-center gap-1 text-sm font-bold tabular-nums",
            stats.combo >= 3 ? "text-reward" : "text-muted-foreground",
          )}
        >
          <Flame className="size-4" />
          {stats.combo}
        </span>
      </header>

      <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="tabular-nums">
          سؤال {uniqueAnswered + (isRetryItem ? 0 : 1)} من {questions.length}
        </span>
        <span className="flex items-center gap-1 tabular-nums">
          <Zap className="size-3" />
          {stats.xp}
        </span>
      </div>

      <section className={cn("mt-6 flex-1", feedback && !feedback.ok && "animate-shake")} key={pos}>
        <QuestionView
          q={currentQ}
          lang={lang}
          langName={specialtyName}
          locked={!!feedback}
          seed={`${seed}:${pos}`}
          onReady={setPendingAnswer}
          onMatchDone={(mistakes) => submitResult(mistakes === 0)}
          reviewSource={{
            sourceType: "specialty",
            sourceLabelAr: `${specialtyName} · المرحلة ${unit + 1}`,
            sourceUrl: `/specialties/${specialty}/lesson/${unit}`,
          }}
        />
      </section>

      <footer
        className={cn(
          "fixed inset-x-0 bottom-0 z-20 border-t border-border px-5 pb-6 pt-4 transition-colors",
          feedback
            ? feedback.ok
              ? "bg-success text-success-foreground"
              : "bg-destructive text-destructive-foreground"
            : "bg-background",
        )}
      >
        <div className="mx-auto max-w-md">
          {feedback && (
            <div className="mb-3 animate-rise">
              <p className="text-lg font-bold">
                {feedback.ok ? feedback.praise : "مو هيج، الجواب الصحيح:"}
              </p>
              {!feedback.ok && currentQ.kind !== "match" && (
                <p dir="auto" className="mt-1 break-words text-base font-semibold">
                  {getCorrectAnswerText(currentQ)}
                </p>
              )}
            </div>
          )}

          {feedback ? (
            <Button
              onClick={advance}
              className="h-14 w-full rounded-2xl bg-background text-base font-bold text-foreground hover:bg-background/90"
            >
              متابعة
            </Button>
          ) : currentQ.kind === "match" ? (
            <p className="py-4 text-center text-xs text-muted-foreground">
              اختر كلمة ثم معناها
            </p>
          ) : (
            <Button
              disabled={!pendingAnswer}
              onClick={() => pendingAnswer && submitResult(pendingAnswer.ok)}
              className="h-14 w-full rounded-2xl text-base font-bold"
            >
              تحقّق
            </Button>
          )}
        </div>
      </footer>
    </main>
  );
}
