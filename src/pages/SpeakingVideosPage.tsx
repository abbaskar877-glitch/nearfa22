import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Gauge,
  LoaderCircle,
  MapPin,
  Mic,
  Play,
  Plane,
  Briefcase,
  Sparkles,
  Star,
  Users,
  Video,
} from "lucide-react";
import { Link } from "react-router-dom";
import { PathHeader } from "../components/PathHeader";
import { Button } from "../components/ui/button";
import { getLangInfo, getLocalizedLangName, usePrefs } from "../lib/prefs";
import {
  speakingVideosCatalogQuery,
  useSpeakingVideosProgress,
  type SpeakingSceneTheme,
  type SpeakingVideoLesson,
} from "../lib/speakingVideosData";
import { cn } from "../lib/utils";

function SceneThemeIcon({
  theme,
  className,
}: {
  theme: SpeakingSceneTheme;
  className?: string;
}) {
  switch (theme) {
    case "greeting":
      return <Users className={className} />;
    case "cafe":
      return <Coffee className={className} />;
    case "street":
      return <MapPin className={className} />;
    case "office":
      return <Briefcase className={className} />;
    case "travel":
      return <Plane className={className} />;
    case "studio":
      return <Mic className={className} />;
  }
}

export function SpeakingVideosPage() {
  const [prefs] = usePrefs();
  const isTablet = prefs.deviceMode === "tablet";
  const lang = prefs.active || "en";
  const langInfo = getLangInfo(lang);
  const localizedLangName = getLocalizedLangName(lang, prefs.uiLang);
  const { progress, completedCount } = useSpeakingVideosProgress(lang);

  const [selectedLevelIdx, setSelectedLevelIdx] = useState<number>(0);

  const catalogQuery = useQuery(speakingVideosCatalogQuery(lang, prefs.uiLang || "ar"));
  const levels = catalogQuery.data?.levels ?? [];
  const videos = catalogQuery.data?.videos ?? [];

  const activeLevel =
    levels.find((l) => l.levelIdx === selectedLevelIdx) ?? levels[0];
  const levelVideos = videos.filter((v) => v.levelIdx === selectedLevelIdx);
  const totalVideos = videos.length || 24;

  const totalStars = Object.values(progress.completed).reduce(
    (sum, item) => sum + (item.stars ?? 0),
    0,
  );

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-24 pt-5">
      <header className="flex items-center gap-2.5">
        <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
          <Link to="/learn" aria-label="رجوع للمسار">
            <ChevronRight />
          </Link>
        </Button>
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
          <Video className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold leading-tight">
            فيديوهات التكلم السلس
          </h1>
          <p className="truncate text-[11px] text-muted-foreground tabular-nums">
            {langInfo.flag} {localizedLangName} · {completedCount}/{totalVideos} فيديو · ★{" "}
            {totalStars}
          </p>
        </div>
      </header>

      <div className="mt-2.5">
        <PathHeader active="path" hideLevelPicker />
      </div>

      {/* Progression Hero Banner */}
      <section className="mt-4 rounded-2xl bg-primary px-4 py-4 text-primary-foreground shadow-sm">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold tracking-tight">
            من الكلام البطيء حتى فهم المتحدث السريع
          </h2>
          <span className="font-display text-xs font-semibold opacity-90 tabular-nums">
            A1 → C2
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed opacity-85">
          تدرّب بمشاهد تفاعلية مسرّعة تدريجياً من <strong dir="ltr">0.75x</strong> للمبتدئ
          حتى <strong dir="ltr">1.42x</strong> بدون نص لتفهم أي متحدث سريع بثقة.
        </p>

        {/* Level selector pills */}
        <div className="mt-3 grid grid-cols-6 gap-1" dir="ltr">
          {["A1", "A2", "B1", "B2", "C1", "C2"].map((code, idx) => {
            const levelDoneCount = videos.filter(
              (v) => v.levelIdx === idx && Boolean(progress.completed[v.id]),
            ).length;
            const isSel = selectedLevelIdx === idx;
            return (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedLevelIdx(idx)}
                className={cn(
                  "flex flex-col items-center rounded-xl py-1.5 font-display text-xs font-bold transition",
                  isSel
                    ? "bg-primary-foreground text-primary shadow-xs"
                    : "bg-primary-foreground/15 text-primary-foreground/90 hover:bg-primary-foreground/25",
                )}
              >
                <span>{code}</span>
                <span className="mt-0.5 text-[9px] font-medium opacity-80 tabular-nums">
                  {levelDoneCount}/4
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Level Summary */}
      {activeLevel && (
        <section className="surface mt-3.5 rounded-2xl px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-bold text-foreground">
                <span dir="ltr" className="font-display text-primary">
                  {activeLevel.code}
                </span>{" "}
                · {activeLevel.nameAr}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                {activeLevel.goalAr}
              </p>
            </div>
            <span className="flex shrink-0 items-center gap-1 rounded-xl bg-secondary px-2.5 py-1 text-[10.5px] font-bold text-secondary-foreground whitespace-nowrap">
              <Gauge className="size-3.5 text-primary" />
              <span>{activeLevel.speedLabelAr}</span>
            </span>
          </div>
        </section>
      )}

      {/* Video Lessons List */}
      {catalogQuery.isPending && !catalogQuery.data ? (
        <div className="flex flex-col items-center justify-center gap-2 py-14 text-muted-foreground">
          <LoaderCircle className="size-6 animate-spin text-primary" />
          <p className="text-xs">نجهّز فيديوهات {localizedLangName}…</p>
        </div>
      ) : catalogQuery.isError ? (
        <div className="surface mt-4 rounded-2xl p-6 text-center text-xs text-muted-foreground">
          <p>تعذّر تحميل دروس الفيديو.</p>
          <Button variant="link" size="sm" onClick={() => catalogQuery.refetch()} className="mt-1">
            إعادة المحاولة
          </Button>
        </div>
      ) : (
        <div
          className={cn(
            "mt-3.5 space-y-2.5",
            isTablet && "grid grid-cols-1 gap-3 space-y-0 sm:grid-cols-2",
          )}
        >
          {levelVideos.map((video, idx) => (
            <SpeakingVideoCard
              key={video.id}
              video={video}
              orderNum={idx + 1}
              completion={progress.completed[video.id]}
            />
          ))}
        </div>
      )}

      {/* Quick Next/Prev Level Navigation */}
      {levels.length > 0 && (
        <div className="mt-5 flex items-center justify-between gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={selectedLevelIdx <= 0}
            onClick={() => {
              setSelectedLevelIdx((p) => Math.max(0, p - 1));
              window.scrollTo({ top: 0 });
            }}
            className="h-10 rounded-xl px-3 text-xs font-semibold"
          >
            <ChevronRight className="size-4" />
            <span>المستوى السابق</span>
          </Button>
          <span className="text-[11px] text-muted-foreground tabular-nums">
            المستوى {selectedLevelIdx + 1} / {levels.length}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={selectedLevelIdx >= levels.length - 1}
            onClick={() => {
              setSelectedLevelIdx((p) => Math.min(levels.length - 1, p + 1));
              window.scrollTo({ top: 0 });
            }}
            className="h-10 rounded-xl px-3 text-xs font-semibold"
          >
            <span>المستوى التالي</span>
            <ChevronLeft className="size-4" />
          </Button>
        </div>
      )}
    </main>
  );
}

function SpeakingVideoCard({
  video,
  orderNum,
  completion,
}: {
  video: SpeakingVideoLesson;
  orderNum: number;
  completion?: {
    stars: number;
    accuracy: number;
    maxRateMastered: number;
  };
}) {
  const isDone = Boolean(completion);

  return (
    <Link
      to={`/speaking-videos/${video.id}`}
      className={cn(
        "surface flex items-center gap-3.5 rounded-2xl p-3.5 transition hover:border-primary/50 active:scale-[0.99]",
        isDone && "border-success/40",
      )}
    >
      <div
        className={cn(
          "relative grid size-14 shrink-0 place-items-center rounded-2xl",
          isDone
            ? "bg-success/12 text-success"
            : "bg-primary/10 text-primary",
        )}
      >
        <SceneThemeIcon theme={video.sceneTheme} className="size-6" />
        <span
          className={cn(
            "absolute -bottom-1 -left-1 grid size-6 place-items-center rounded-full shadow-xs",
            isDone
              ? "bg-success text-success-foreground"
              : "bg-primary text-primary-foreground",
          )}
        >
          {isDone ? (
            <CheckCircle2 className="size-3.5" />
          ) : (
            <Play className="size-3 fill-current" />
          )}
        </span>
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10.5px] font-semibold text-primary">
            الدرس {orderNum} · {video.speedLabelAr}
          </span>
          {isDone && completion ? (
            <span className="flex items-center gap-0.5">
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  className={cn(
                    "size-3",
                    s <= completion.stars
                      ? "fill-reward text-reward"
                      : "text-muted-foreground/30",
                  )}
                />
              ))}
            </span>
          ) : (
            <span className="flex items-center gap-1 text-[10.5px] text-muted-foreground tabular-nums">
              <Clock className="size-3" />
              <span>{video.durationSec} ث</span>
            </span>
          )}
        </div>

        <h3 className="mt-0.5 truncate text-sm font-bold text-foreground">
          {video.titleAr}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
          {video.subtitleAr}
        </p>

        {isDone && completion && completion.maxRateMastered > 0 && (
          <p className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-success">
            <Sparkles className="size-3" />
            <span>
              أُتقن حتى سرعة{" "}
              <span dir="ltr" className="font-display">
                {completion.maxRateMastered}x
              </span>{" "}
              ({completion.accuracy}%)
            </span>
          </p>
        )}
      </div>

      <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}
