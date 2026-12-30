import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  Loader2,
  Mic,
  ScrollText,
  Sparkles,
} from "lucide-react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import {
  IeltsListeningModule,
  IeltsReadingModule,
  IeltsSpeakingModule,
  IeltsVocabModule,
} from "../components/ielts/IeltsStageModules";
import { loadIeltsStage } from "../data/ielts/loader";
import { IELTS_TOTAL_STAGES, useIeltsProgress } from "../data/ielts/progress";
import type { IeltsModuleKey, IeltsStage } from "../data/ielts/types";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { cn } from "../lib/utils";

const MODULE_TABS: Array<{
  key: IeltsModuleKey;
  label: string;
  Icon: typeof BookOpen;
}> = [
  { key: "vocab", label: "المفردات", Icon: BookOpen },
  { key: "listening", label: "الاستماع", Icon: Headphones },
  { key: "reading", label: "القراءة", Icon: ScrollText },
  { key: "speaking", label: "المحادثة", Icon: Mic },
];

export function IeltsStagePage() {
  const { stageNumber: param } = useParams();
  const navigate = useNavigate();
  const { user, ready } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const {
    progress,
    markVisitedStage,
    toggleVocabMastered,
    markModuleComplete,
    completeStage,
    logErrors,
  } = useIeltsProgress(user?.id);

  const stageNum = useMemo(() => {
    const parsed = Number.parseInt(param || "1", 10);
    if (!Number.isFinite(parsed) || parsed < 1) return 1;
    return Math.min(IELTS_TOTAL_STAGES, parsed);
  }, [param]);

  const [stage, setStage] = useState<IeltsStage | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeModule, setActiveModule] = useState<IeltsModuleKey>("vocab");

  useEffect(() => {
    if (!isDev) return;
    let cancelled = false;
    setLoading(true);
    setActiveModule("vocab");
    markVisitedStage(stageNum);

    void loadIeltsStage(stageNum)
      .then((loaded) => {
        if (!cancelled) {
          setStage(loaded);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setLoading(false);
          toast.error("تعذر تحميل بيانات المرحلة");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isDev, markVisitedStage, stageNum]);

  const masteredSet = useMemo(
    () => new Set(progress.masteredVocabIds),
    [progress.masteredVocabIds],
  );

  if (!ready) return null;
  if (!isDev) return <Navigate to="/" replace />;

  const stageRecord = progress.stages[stageNum];
  const isCompleted = progress.completedStages.includes(stageNum);

  const handleFinishStage = () => {
    completeStage(stageNum);
    toast.success(`تم إتمام المرحلة ${stageNum} بنجاح`);
    if (stageNum < IELTS_TOTAL_STAGES) {
      navigate(`/ielts-mastery/${stageNum + 1}`);
    } else {
      navigate("/ielts-mastery");
    }
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-3xl px-4 pb-28 pt-3" dir="rtl">
      {/* Sticky Stage Header */}
      <div className="glass-panel sticky top-2 z-30 mb-4 rounded-2xl border border-[#C8B69E]/65 bg-[#FAF6EE]/95 p-3 shadow-md backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <Link
            to="/ielts-mastery"
            className="glass-pill inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#C8B69E]/60 bg-white/70 px-3 text-[11.5px] font-bold text-foreground transition active:scale-95 dark:bg-black/25"
          >
            <ArrowRight className="size-3.5" />
            <span>الفهرس</span>
          </Link>

          <div className="min-w-0 flex-1 text-center">
            <div className="flex items-center justify-center gap-1.5">
              <span className="truncate text-[13.5px] font-black text-foreground">
                المرحلة {stageNum} / {IELTS_TOTAL_STAGES}
              </span>
              {isCompleted && <CheckCircle2 className="size-4 shrink-0 text-[#B77B20]" />}
            </div>
            {stage && (
              <div className="truncate text-[10.5px] font-bold text-muted-foreground">
                {stage.arabicTitle} · Band {stage.bandTier}
              </div>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <Link
              to={`/ielts-mastery/${Math.max(1, stageNum - 1)}`}
              aria-label="المرحلة السابقة"
              className={cn(
                "glass-pill flex size-8 items-center justify-center rounded-full border border-[#C8B69E]/60 bg-white/70 text-foreground dark:bg-black/25",
                stageNum <= 1 && "pointer-events-none opacity-35",
              )}
            >
              <ArrowRight className="size-3.5" />
            </Link>
            <Link
              to={`/ielts-mastery/${Math.min(IELTS_TOTAL_STAGES, stageNum + 1)}`}
              aria-label="المرحلة التالية"
              className={cn(
                "glass-pill flex size-8 items-center justify-center rounded-full border border-[#C8B69E]/60 bg-white/70 text-foreground dark:bg-black/25",
                stageNum >= IELTS_TOTAL_STAGES && "pointer-events-none opacity-35",
              )}
            >
              <ArrowLeft className="size-3.5" />
            </Link>
          </div>
        </div>

        {/* 4 Module Switch Tabs */}
        <div className="mt-2.5 grid grid-cols-4 gap-1.5">
          {MODULE_TABS.map(({ key, label, Icon }) => {
            const done = Boolean(stageRecord?.modules?.[key]);
            const active = activeModule === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setActiveModule(key)}
                className={cn(
                  "flex h-9 items-center justify-center gap-1 rounded-xl border text-[11.5px] font-extrabold transition active:scale-95",
                  active
                    ? "glass-dark-btn border-[#3E2723] bg-[#3E2723] text-[#FAF6EE] shadow-sm"
                    : done
                      ? "border-[#B77B20]/55 bg-[#E2AB4B]/18 text-[#5A3912] dark:text-[#FDE8B0]"
                      : "glass-pill border-[#C8B69E]/55 bg-white/60 text-foreground/80 dark:bg-black/20",
                )}
              >
                <Icon className="size-3.5 shrink-0" />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stage Body */}
      {loading || !stage ? (
        <div className="glass-panel flex flex-col items-center justify-center rounded-2xl border border-[#C8B69E]/60 bg-[#FAF6EE] py-20 text-center">
          <Loader2 className="mb-2 size-6 animate-spin text-[#B77B20]" />
          <p className="text-[13px] font-bold text-muted-foreground">
            جاري تحميل المرحلة {stageNum}...
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Objective Banner */}
          <div className="glass-panel flex items-start gap-2.5 rounded-2xl border border-[#C8B69E]/55 bg-[#F6EFE2] p-3.5">
            <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#3E2723] text-[#FDE8B0]">
              <Sparkles className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] font-extrabold text-foreground" dir="ltr">
                {stage.title}
              </div>
              <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted-foreground" dir="ltr">
                {stage.objective}
              </p>
            </div>
          </div>

          {/* Active Module */}
          {activeModule === "vocab" && (
            <IeltsVocabModule
              items={stage.vocab}
              masteredIds={masteredSet}
              onToggleMastered={toggleVocabMastered}
              onMarkModuleDone={() => markModuleComplete(stageNum, "vocab")}
            />
          )}

          {activeModule === "listening" && (
            <IeltsListeningModule
              stageNumber={stageNum}
              stageTitle={stage.title}
              drill={stage.listening}
              onComplete={(pct) => {
                markModuleComplete(stageNum, "listening", pct);
                toast.success(`نتيجة الاستماع: ${pct}%`);
              }}
              onLogErrors={logErrors}
            />
          )}

          {activeModule === "reading" && (
            <IeltsReadingModule
              stageNumber={stageNum}
              stageTitle={stage.title}
              passage={stage.reading}
              onComplete={(pct) => {
                markModuleComplete(stageNum, "reading", pct);
                toast.success(`نتيجة القراءة: ${pct}%`);
              }}
              onLogErrors={logErrors}
            />
          )}

          {activeModule === "speaking" && (
            <IeltsSpeakingModule
              speaking={stage.speaking}
              onMarkModuleDone={() => {
                markModuleComplete(stageNum, "speaking");
                toast.success("تم تسجيل إتمام وحدة المحادثة");
              }}
            />
          )}

          {/* Complete Stage & Next CTA */}
          <div className="glass-panel rounded-2xl border border-[#B77B20]/45 bg-[#FAF6EE] p-4 shadow-sm">
            <button
              type="button"
              onClick={handleFinishStage}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#F5DAA6]/75 bg-[linear-gradient(180deg,#F9E7BE_0%,#E1B263_100%)] text-[14px] font-black text-[#2B170A] shadow-[0_8px_20px_-8px_rgba(43,23,10,0.45)] transition hover:brightness-105 active:scale-[0.99]"
            >
              <CheckCircle2 className="size-4.5" />
              <span>
                {stageNum < IELTS_TOTAL_STAGES
                  ? `إتمام المرحلة ${stageNum} والانتقال إلى ${stageNum + 1}`
                  : "إتمام المرحلة النهائية 300"}
              </span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
