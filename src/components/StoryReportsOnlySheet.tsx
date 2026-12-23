import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ExternalLink,
  Flag,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { STORY_SOURCE_LABELS } from "../lib/storyLibrary";
import {
  deleteStoryReportAdmin,
  fetchAllStoryReportsAdmin,
  setStoryReportStatusAdmin,
  STORY_REPORT_REASON_LABELS,
  type StoryReport,
} from "../lib/storyReports";
import { cn } from "../lib/utils";

function formatReportTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString("ar-IQ", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function StoryReportsOnlySheet({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const [reports, setReports] = useState<StoryReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<"all" | "open" | "resolved">("open");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReports = useCallback(async (forceFresh = false) => {
    try {
      const list = await fetchAllStoryReportsAdmin(forceFresh);
      setReports(list);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر جلب البلاغات حالياً");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadReports(true);
  }, [loadReports]);

  const counts = useMemo(() => {
    let open = 0;
    let resolved = 0;
    for (const r of reports) {
      if (r.status === "resolved") resolved += 1;
      else open += 1;
    }
    return { all: reports.length, open, resolved };
  }, [reports]);

  const visibleReports = useMemo(() => {
    if (filter === "open") return reports.filter((r) => r.status !== "resolved");
    if (filter === "resolved") return reports.filter((r) => r.status === "resolved");
    return reports;
  }, [reports, filter]);

  const handleToggleResolved = async (rep: StoryReport) => {
    if (busyId) return;
    const nextStatus = rep.status === "resolved" ? "open" : "resolved";
    setBusyId(rep.reportId);
    try {
      await setStoryReportStatusAdmin(rep.reportId, nextStatus);
      setReports((prev) =>
        prev.map((item) =>
          item.reportId === rep.reportId ? { ...item, status: nextStatus } : item,
        ),
      );
      toast.success(nextStatus === "resolved" ? "تم تعليم البلاغ كمُراجع" : "تمت إعادة فتح البلاغ");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحديث البلاغ");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (rep: StoryReport) => {
    if (busyId) return;
    setBusyId(rep.reportId);
    try {
      await deleteStoryReportAdmin(rep.reportId);
      setReports((prev) => prev.filter((item) => item.reportId !== rep.reportId));
      toast.success("تم حذف البلاغ");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حذف البلاغ");
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenStory = (rep: StoryReport) => {
    onClose();
    if (rep.storyUrl.startsWith("/")) {
      navigate(rep.storyUrl);
    } else {
      navigate("/stories");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إبلاغات القصص والروايات"
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-background/80 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex h-[100dvh] w-full max-w-md animate-rise flex-col overflow-hidden sm:h-[calc(100dvh-2rem)] sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-rose-500/12 text-rose-500">
              <Flag className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-base font-bold">إبلاغات القصص والروايات</h2>
                <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-bold text-rose-600 dark:text-rose-300">
                  <ShieldCheck className="size-3" /> مشرف البلاغات
                </span>
              </div>
              <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                {counts.open} مفتوح · {counts.resolved} مُراجع
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => {
                setRefreshing(true);
                void loadReports(true);
              }}
              aria-label="تحديث البلاغات"
              title="تحديث البلاغات"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95 disabled:opacity-60"
            >
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95"
            >
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="shrink-0 border-b border-border/50 px-3.5 py-2.5">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-muted/65 p-1">
            {(
              [
                { id: "open" as const, label: "المفتوحة", count: counts.open },
                { id: "resolved" as const, label: "المُراجعة", count: counts.resolved },
                { id: "all" as const, label: "الكل", count: counts.all },
              ]
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "flex h-9 items-center justify-center gap-1 rounded-lg px-2 text-xs font-bold transition whitespace-nowrap",
                    active
                      ? "bg-card text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="font-display text-[11px] opacity-75 tabular-nums">
                    ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-3">
          {loading ? (
            <div className="grid h-48 place-items-center text-muted-foreground">
              <LoaderCircle className="size-6 animate-spin text-primary" />
            </div>
          ) : visibleReports.length === 0 ? (
            <div className="py-16 text-center">
              <Flag className="mx-auto mb-2 size-7 text-muted-foreground/45" />
              <p className="text-xs text-muted-foreground">
                {filter === "open"
                  ? "لا توجد إبلاغات مفتوحة حالياً"
                  : "لا توجد إبلاغات في هذا القسم"}
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {visibleReports.map((rep) => {
                const busy = busyId === rep.reportId;
                const resolved = rep.status === "resolved";
                return (
                  <li
                    key={rep.reportId}
                    className={cn(
                      "rounded-2xl border p-3 transition",
                      resolved
                        ? "border-border/55 bg-background/50 opacity-80"
                        : "border-rose-500/30 bg-rose-500/[0.04]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <Flag
                            className={cn(
                              "size-3.5 shrink-0",
                              resolved ? "text-muted-foreground" : "text-rose-500",
                            )}
                          />
                          <h3 className="truncate text-sm font-bold text-foreground">
                            {rep.storyTitle}
                          </h3>
                        </div>
                        <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                          <span>{STORY_REPORT_REASON_LABELS[rep.reason]}</span>
                          <span> · {STORY_SOURCE_LABELS[rep.storyKind]}</span>
                          <span> · من {rep.reporterName}</span>
                        </p>
                      </div>
                      <span className="shrink-0 text-[10px] text-muted-foreground tabular-nums">
                        {formatReportTime(rep.createdAt)}
                      </span>
                    </div>

                    <p className="mt-2 whitespace-pre-wrap break-words rounded-xl bg-muted/50 px-2.5 py-2 text-xs leading-relaxed text-foreground/90">
                      {rep.details}
                    </p>

                    <div className="mt-2.5 flex items-center justify-between gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenStory(rep)}
                        className="inline-flex h-8 items-center gap-1 rounded-xl bg-primary/12 px-2.5 text-[11px] font-bold text-primary transition hover:bg-primary/20 whitespace-nowrap"
                      >
                        <ExternalLink className="size-3.5" />
                        <span>فتح القصة</span>
                      </button>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggleResolved(rep)}
                          className={cn(
                            "inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-[11px] font-semibold transition whitespace-nowrap disabled:opacity-50",
                            resolved
                              ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                              : "bg-muted text-foreground hover:bg-muted/80",
                          )}
                        >
                          <CheckCircle2 className="size-3.5" />
                          <span>{resolved ? "تمت المراجعة" : "تحديد كمُراجع"}</span>
                        </button>

                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDelete(rep)}
                          aria-label="حذف البلاغ"
                          title="حذف البلاغ"
                          className="grid size-8 place-items-center rounded-xl bg-destructive/12 text-destructive transition hover:bg-destructive/20 disabled:opacity-50"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
