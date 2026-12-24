import { useQuery } from "@tanstack/react-query";
import { createPortal } from "react-dom";
import { Brain, Check, ChevronDown, ChevronLeft, GraduationCap, Library, Map, Stethoscope, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useActiveSpecialty } from "../lib/activeSpecialty";
import { LEVEL_ZERO_LESSONS, useLevelZeroProgress } from "../lib/levelZero";
import { CEFR_LEVELS, getLocalizedCefrLevel } from "../lib/path";
import { usePrefs } from "../lib/prefs";
import { medicalSpecialtiesQuery } from "../lib/queries";
import { useReviewStore } from "../lib/reviewStore";
import { cn } from "../lib/utils";

interface PathHeaderProps {
  active: "path" | "oxford" | "vocab" | "specialty";
  level?: number;
  onLevel?: () => void;
  hideLevelPicker?: boolean;
}

export function PathHeader({ active, level = 0, onLevel, hideLevelPicker = false }: PathHeaderProps) {
  const tabClass =
    "flex h-7 items-center justify-center gap-1 rounded-[10px] px-2 text-[10.5px] transition whitespace-nowrap shrink-0";
  const [prefs] = usePrefs();
  const { dueCount } = useReviewStore(prefs.active);
  const [activeSpecId] = useActiveSpecialty(prefs.active);
  const specQ = useQuery({
    ...medicalSpecialtiesQuery("all", prefs.active, prefs.uiLang),
    enabled: Boolean(activeSpecId),
  });
  const activeSpec = activeSpecId
    ? (specQ.data ?? []).find((s) => s.id === activeSpecId)
    : undefined;
  const specialtyLabel = activeSpec ? `مسار ${activeSpec.nameAr}` : "مسار التخصص";
  const specialtyTo = activeSpecId ? `/medical/${encodeURIComponent(activeSpecId)}` : "/medical";

  return (
    <div className="mt-2.5 flex items-center gap-1.5">
      <nav
        className="no-scrollbar flex flex-1 items-center gap-0.5 overflow-x-auto rounded-xl bg-muted p-0.5"
        aria-label="أقسام المسار"
      >
        {active === "oxford" ? (
          <span aria-current="page" className={cn(tabClass, "bg-background font-semibold shadow-sm text-primary")}>
            <GraduationCap className="size-3 shrink-0" /> أوكسفورد
          </span>
        ) : (
          <Link to="/oxford-path" className={cn(tabClass, "text-muted-foreground hover:text-foreground")}>
            <GraduationCap className="size-3 shrink-0" /> أوكسفورد
          </Link>
        )}
        {active === "path" ? (
          <span aria-current="page" className={cn(tabClass, "bg-background font-semibold shadow-sm")}>
            <Map className="size-3 shrink-0" /> مسار التعلّم
          </span>
        ) : (
          <Link to="/learn" className={cn(tabClass, "text-muted-foreground hover:text-foreground")}>
            <Map className="size-3 shrink-0" /> مسار التعلّم
          </Link>
        )}
        {active === "specialty" ? (
          <span aria-current="page" className={cn(tabClass, "max-w-[130px] bg-background font-semibold shadow-sm text-primary")}>
            <Stethoscope className="size-3 shrink-0" />
            <span className="truncate">{specialtyLabel}</span>
          </span>
        ) : (
          <Link to={specialtyTo} className={cn(tabClass, "max-w-[130px] text-muted-foreground hover:text-foreground")}>
            <Stethoscope className="size-3 shrink-0" />
            <span className="truncate">{specialtyLabel}</span>
          </Link>
        )}
        {active === "vocab" ? (
          <span aria-current="page" className={cn(tabClass, "bg-background font-semibold shadow-sm")}>
            <Library className="size-3 shrink-0" /> المفردات
          </span>
        ) : (
          <Link to="/learn/vocab" className={cn(tabClass, "text-muted-foreground hover:text-foreground")}>
            <Library className="size-3 shrink-0" /> المفردات
          </Link>
        )}
        <Link to="/review" className={cn(tabClass, "text-muted-foreground hover:text-foreground")}>
          <Brain className="size-3 shrink-0" />
          <span>مراجعة</span>
          {dueCount > 0 && (
            <span className="rounded-full bg-primary px-1 py-0.5 text-[9px] font-bold leading-none text-primary-foreground tabular-nums">
              {dueCount}
            </span>
          )}
        </Link>
      </nav>
      {!hideLevelPicker && onLevel && (
        <button
          type="button"
          onClick={onLevel}
          aria-haspopup="dialog"
          aria-label={`المستوى: ${CEFR_LEVELS[level].code}، اضغط للتغيير`}
          className="flex h-8 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-2 text-[11px] font-semibold transition active:scale-95"
        >
          المستوى
          <span
            dir="ltr"
            className="rounded-md bg-primary px-1.5 py-0.5 font-display text-[10px] font-bold leading-none text-primary-foreground"
          >
            {CEFR_LEVELS[level].code}
          </span>
          <ChevronDown className="size-3 text-muted-foreground" />
        </button>
      )}
    </div>
  );
}

interface LevelPickerSheetProps {
  level: number;
  done: (lvl: number) => number;
  total: number;
  onPick: (lvl: number) => void;
  onClose: () => void;
}

export function LevelPickerSheet({ level, done, total, onPick, onClose }: LevelPickerSheetProps) {
  const [prefs] = usePrefs();
  const { completedCount, totalCount, progress } = useLevelZeroProgress(prefs.active);
  const lzPct = Math.round((completedCount / totalCount) * 100);

  return createPortal(
    <div
      className="fixed inset-0 z-[70] flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label="اختر المستوى"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex max-h-[85vh] w-full max-w-md animate-rise flex-col rounded-t-3xl px-4 pb-8 pt-3"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/40" />
        <div className="mt-3 flex items-center justify-between px-1">
          <div>
            <h2 className="text-lg font-bold">اختر المستوى</h2>
            <p className="text-xs text-muted-foreground">المستوى صفر (اختياري) + 6 مستويات من A1 إلى C2</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-8 place-items-center rounded-full bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        <ul className="mt-4 grid gap-2 overflow-y-auto pb-2">
          <li>
            <Link
              to="/level-zero"
              onClick={onClose}
              className="flex w-full items-center gap-3 rounded-2xl border border-dashed border-primary/50 bg-primary/5 p-3 text-right transition active:scale-[0.99]"
            >
              <span
                dir="ltr"
                className={cn(
                  "grid size-12 shrink-0 place-items-center rounded-xl font-display text-lg font-bold",
                  progress.graduated ? "node-done" : "node-idle",
                )}
              >
                0
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  المستوى صفر (اختياري)
                  <span className="text-[11px] font-normal text-muted-foreground">
                    · من أول حرف
                  </span>
                </span>
                <span className="mt-2 flex items-center gap-2">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                    <span
                      className="block h-full rounded-full bg-success"
                      style={{ width: `${lzPct}%` }}
                    />
                  </span>
                  <span className="font-display text-[10px] tabular-nums text-muted-foreground">
                    {completedCount}/{LEVEL_ZERO_LESSONS.length}
                  </span>
                </span>
              </span>
              <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
          {CEFR_LEVELS.map((info, idx) => {
            const locInfo = getLocalizedCefrLevel(idx, prefs.uiLang);
            const completed = done(idx);
            const selected = idx === level;
            const pct = Math.round((completed / total) * 100);
            return (
              <li key={info.code}>
                <button
                  type="button"
                  onClick={() => onPick(idx)}
                  aria-pressed={selected}
                  className={cn(
                    "flex w-full items-center gap-3 rounded-2xl border p-3 text-start transition active:scale-[0.99]",
                    selected
                      ? "border-primary/60 bg-secondary"
                      : "border-border bg-background/40",
                  )}
                >
                  <span
                    dir="ltr"
                    className={cn(
                      "grid size-12 shrink-0 place-items-center rounded-xl font-display text-lg font-bold",
                      completed === total
                        ? "node-done"
                        : selected
                          ? "node-current"
                          : "node-idle",
                    )}
                  >
                    {locInfo.code}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {locInfo.name}
                      <span className="text-[11px] font-normal text-muted-foreground">
                        · {locInfo.tag}
                      </span>
                    </span>
                    <span className="mt-2 flex items-center gap-2">
                      <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                        <span
                          className="block h-full rounded-full bg-success"
                          style={{ width: `${pct}%` }}
                        />
                      </span>
                      <span className="font-display text-[10px] tabular-nums text-muted-foreground">
                        {completed}/{total}
                      </span>
                    </span>
                  </span>
                  <span
                    className={cn(
                      "grid size-6 shrink-0 place-items-center rounded-full border",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border",
                    )}
                  >
                    {selected && <Check className="size-3.5" />}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body,
  );
}
