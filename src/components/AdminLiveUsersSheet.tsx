import React, { useCallback, useMemo, useState } from "react";
import {
  BarChart3,
  ChevronLeft,
  Clock,
  Gift,
  Globe,
  Laptop,
  LoaderCircle,
  MapPin,
  Radio,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  Users,
  X,
} from "lucide-react";
import { AdminUserInspectorSheet } from "./AdminUserInspectorSheet";
import { UserAvatar } from "./UserAvatar";
import { refreshAdminFirestoreStatsNow, useAppUserStats } from "../lib/analytics";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin } from "../lib/communityStories";
import { getCountryInfo } from "../lib/countryRegions";
import {
  fetchAdminLiveUsers,
  type AdminLiveUserEntry,
  type AdminLiveUsersData,
} from "../lib/locationPresence";
import { cn } from "../lib/utils";

let cachedManualLiveData: AdminLiveUsersData | null = null;
let cachedManualLiveAt = 0;

type RadarTab = "online" | "today" | "countries";

const PATH_LABELS_AR: Record<string, string> = {
  "/": "الشاشة الرئيسية",
  "/learn": "المسار التعليمي",
  "/level-zero": "المستوى صفر",
  "/words": "المفردات",
  "/sentences": "الجمل اليومية",
  "/specialties": "التخصصات الـ 250",
  "/medical": "التخصصات الطبية",
  "/school": "المنهج المدرسي",
  "/stories": "مكتبة القصص",
  "/illustrated-stories": "قصة متدرجة",
  "/listening": "الاستماع",
  "/podcasts": "البودكاست",
  "/cartoons": "الكرتون التعليمي",
  "/review": "المراجعة الذكية",
  "/ai-coach": "المدرّب الذكي",
  "/ni-na-call": "مكالمة NI و NA",
  "/top-300": "توب ٣٠٠",
  "/placement": "تحديد المستوى",
  "/oxford-path": "مسار أكسفورد",
  "/grammar": "القواعد الشاملة",
  "/tracing": "التدريب على الخط",
  "/spelling": "التدريب على الإملاء",
  "/translate": "الترجمة الفورية",
  "/profile": "البروفايل",
  "/settings": "الإعدادات",
  "/guide": "دلّيني · دليل التائهين",
};

function formatRouteAr(path: string): string {
  if (!path || path === "/") return "الشاشة الرئيسية";
  if (PATH_LABELS_AR[path]) return PATH_LABELS_AR[path];
  const prefix = "/" + path.split("/").filter(Boolean)[0];
  return PATH_LABELS_AR[prefix] || path;
}

function formatRelativeTimeAr(ts: number): string {
  if (!ts) return "—";
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return "الآن";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `منذ ${mins} د`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `منذ ${hrs} س`;
  const days = Math.floor(hrs / 24);
  return `منذ ${days} يوم`;
}

function formatActiveMinutes(sec: number): string {
  const safe = Math.max(0, Math.floor(sec || 0));
  const mins = Math.floor(safe / 60);
  if (mins < 1) return `${safe} ث`;
  if (mins < 60) return `${mins} د`;
  const hrs = Math.floor(mins / 60);
  return `${hrs} س ${mins % 60} د`;
}

function DeviceIcon({ type }: { type: AdminLiveUserEntry["deviceType"] }) {
  if (type === "desktop") return <Laptop className="size-3" />;
  if (type === "tablet") return <Tablet className="size-3" />;
  return <Smartphone className="size-3" />;
}

function deviceLabelAr(type: AdminLiveUserEntry["deviceType"]): string {
  if (type === "desktop") return "كمبيوتر";
  if (type === "tablet") return "تابلت";
  return "هاتف";
}

export function AdminLiveUsersSheet({ onClose }: { onClose: () => void }) {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);
  const appStats = useAppUserStats();
  const [data, setData] = useState<AdminLiveUsersData | null>(() => cachedManualLiveData);
  const [lastFetchedAt, setLastFetchedAt] = useState<number>(() => cachedManualLiveAt);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<RadarTab>("today");
  const [search, setSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState<string | null>(null);
  const [inspectingUser, setInspectingUser] = useState<{
    userId: string;
    displayName?: string;
    avatarUrl?: string;
    accountType?: "google" | "quick";
  } | null>(null);

  const monotonicTotalUsers = Math.max(
    appStats.totalUsers ?? 0,
    appStats.dailyUsers ?? 0,
    data?.totalTrackedCount ?? 0,
    data?.activeTodayCount ?? 0,
  );
  const displayDailyUsers = Math.max(
    appStats.dailyUsers ?? 0,
    data?.activeTodayCount ?? 0,
  );

  const loadData = useCallback(async () => {
    if (!isDev || loading) return;
    setLoading(true);
    setError(null);
    try {
      const [res] = await Promise.all([
        fetchAdminLiveUsers(user),
        refreshAdminFirestoreStatsNow().catch(() => null),
      ]);
      cachedManualLiveData = res;
      cachedManualLiveAt = Date.now();
      setData(res);
      setLastFetchedAt(cachedManualLiveAt);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "تعذّر تحميل بيانات المتصلين الآن.");
    } finally {
      setLoading(false);
    }
  }, [user, isDev, loading]);

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.users.filter((u) => {
      if (tab === "online" && !u.isOnline) return false;
      if (countryFilter && u.countryCode !== countryFilter) return false;
      if (!q) return true;
      const hay = [
        u.displayName,
        u.email || "",
        u.userId,
        u.countryNameAr,
        u.countryCode,
        u.city || "",
        u.region || "",
        formatRouteAr(u.currentPath),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [data, tab, search, countryFilter]);

  if (!isDev) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-50 flex items-end bg-background/75 backdrop-blur-sm sm:items-center sm:justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="المتصلون الآن وبيانات المواقع للمطوّر"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex max-h-[92dvh] w-full max-w-lg animate-rise flex-col overflow-hidden rounded-t-3xl border border-border/80 shadow-2xl sm:rounded-3xl"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-muted-foreground/40 sm:hidden" />

        {/* Header */}
        <header className="flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <Radio className="size-4.5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-extrabold text-foreground">
                المتصلون الآن وبيانات المواقع
              </h2>
              <p className="truncate text-[11px] text-muted-foreground">
                {lastFetchedAt > 0
                  ? `للمطوّر فقط · آخر تحديث يدوي ${formatRelativeTimeAr(lastFetchedAt)}`
                  : "للمطوّر فقط · التحديث عند الضغط على زر التحديث فقط"}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              aria-label="تحديث البيانات"
              className="inline-flex h-8.5 items-center gap-1.5 rounded-xl bg-primary px-2.5 text-[11px] font-bold text-primary-foreground transition hover:bg-primary/90 active:scale-95 disabled:opacity-60"
            >
              <RefreshCw className={cn("size-3.5", loading && "animate-spin")} />
              <span>تحديث</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق"
              className="grid size-8.5 place-items-center rounded-xl bg-muted text-foreground transition hover:bg-muted/80 active:scale-95"
            >
              <X className="size-4" />
            </button>
          </div>
        </header>

        {/* Live KPI Strip */}
        <div className="grid grid-cols-4 gap-2 border-b border-border/60 bg-muted/25 px-4 py-3 text-center">
          <div className="rounded-xl border border-primary/30 bg-primary/8 px-1.5 py-2">
            <p className="text-[10px] font-semibold text-primary">إجمالي الكلي</p>
            <p className="font-display mt-0.5 text-base font-extrabold tabular-nums text-foreground">
              {data || monotonicTotalUsers > 0 ? monotonicTotalUsers.toLocaleString("en-US") : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-1.5 py-2">
            <p className="text-[10px] font-semibold text-emerald-500">متصل الآن</p>
            <p className="font-display mt-0.5 text-base font-extrabold tabular-nums text-foreground">
              {data ? data.onlineNowCount.toLocaleString("en-US") : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/60 px-1.5 py-2">
            <p className="text-[10px] font-semibold text-muted-foreground">نشطو اليوم</p>
            <p className="font-display mt-0.5 text-base font-extrabold tabular-nums text-foreground">
              {data || displayDailyUsers > 0 ? displayDailyUsers.toLocaleString("en-US") : "—"}
            </p>
          </div>
          <div className="rounded-xl border border-border/70 bg-background/60 px-1.5 py-2">
            <p className="text-[10px] font-semibold text-muted-foreground">الدول</p>
            <p className="font-display mt-0.5 text-base font-extrabold tabular-nums text-foreground">
              {data ? data.countries.length.toLocaleString("en-US") : "—"}
            </p>
          </div>
        </div>

        {/* Segmented Tabs + Search */}
        <div className="space-y-2.5 border-b border-border/60 px-4 py-3">
          <div
            role="tablist"
            className="grid grid-cols-3 gap-1 rounded-xl border border-border/70 bg-muted/50 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === "today"}
              onClick={() => setTab("today")}
              className={cn(
                "h-8.5 rounded-lg text-xs font-bold transition",
                tab === "today"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              كل الحسابات ({data?.totalTrackedCount ?? 0})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "online"}
              onClick={() => setTab("online")}
              className={cn(
                "h-8.5 rounded-lg text-xs font-bold transition",
                tab === "online"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              متصل الآن ({data?.onlineNowCount ?? 0})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === "countries"}
              onClick={() => setTab("countries")}
              className={cn(
                "h-8.5 rounded-lg text-xs font-bold transition",
                tab === "countries"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              حسب البلد ({data?.countries.length ?? 0})
            </button>
          </div>

          {tab !== "countries" && (
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute right-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="ابحث بالاسم أو البلد أو المدينة أو البريد..."
                  className="h-9.5 w-full rounded-xl border border-border bg-background/80 pl-3 pr-8.5 text-xs outline-none focus:border-primary"
                />
              </div>
              {countryFilter && (
                <button
                  type="button"
                  onClick={() => setCountryFilter(null)}
                  className="inline-flex h-9.5 shrink-0 items-center gap-1 rounded-xl border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-bold text-primary"
                >
                  <span>{getCountryInfo(countryFilter)?.flag ?? "🌍"}</span>
                  <span>{getCountryInfo(countryFilter)?.nameAr ?? countryFilter}</span>
                  <X className="size-3" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-4 py-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
          {loading && !data ? (
            <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
              <LoaderCircle className="size-6 animate-spin text-primary" />
              <p className="mt-2 text-xs font-medium">جارٍ تحميل بيانات المتصلين والمواقع...</p>
            </div>
          ) : !data && !error ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 bg-muted/20 px-4 py-10 text-center">
              <Radio className="size-8 text-emerald-500" />
              <p className="mt-2.5 text-xs font-bold text-foreground">
                التحديث اليدوي للمتصلين والدول
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                لا يتم سحب أي قراءات تلقائياً حفاظاً على الحد اليومي. اضغط زر التحديث لعرض المتصلين والداخلين للتطبيق الآن.
              </p>
              <button
                type="button"
                onClick={() => void loadData()}
                className="mt-4 inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground shadow-xs transition hover:bg-primary/90 active:scale-95"
              >
                <RefreshCw className="size-3.5" />
                <span>تحديث وعرض المتصلين الآن</span>
              </button>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-center text-xs font-semibold text-destructive">
              {error}
            </div>
          ) : tab === "countries" ? (
            !data || data.countries.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">
                لا توجد بيانات دول مسجّلة بعد.
              </p>
            ) : (
              <ul className="divide-y divide-border/70 overflow-hidden rounded-2xl border border-border/70 bg-background/50">
                {data.countries.map((c) => {
                  const info = getCountryInfo(c.countryCode) ?? {
                    code: c.countryCode,
                    nameAr: c.countryNameAr || "غير محدد",
                    flag: "🌍",
                  };
                  return (
                    <li key={c.countryCode}>
                      <button
                        type="button"
                        onClick={() => {
                          setCountryFilter(c.countryCode);
                          setTab("today");
                        }}
                        className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-right transition hover:bg-muted/40"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="text-xl leading-none" aria-hidden="true">
                            {info.flag}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-foreground">
                              {c.countryNameAr || info.nameAr}
                            </p>
                            <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                              اليوم: {c.todayCount} · GPS دقيق: {c.gpsCount}
                            </p>
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {c.onlineCount > 0 && (
                            <span className="rounded-lg bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-emerald-500">
                              متصل الآن: {c.onlineCount}
                            </span>
                          )}
                          <span className="rounded-lg bg-muted px-2 py-0.5 text-[10.5px] font-bold text-foreground tabular-nums">
                            {c.totalCount}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )
          ) : filteredUsers.length === 0 ? (
            <div className="py-10 text-center">
              <Users className="mx-auto size-7 text-muted-foreground/50" />
              <p className="mt-2 text-xs font-semibold text-muted-foreground">
                {tab === "online"
                  ? "لا يوجد مستخدمون متصلون حالياً ضمن هذا الفلتر."
                  : "لا توجد نتائج مطابقة للبحث."}
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {filteredUsers.map((u) => {
                const info = getCountryInfo(u.countryCode) ?? {
                  code: u.countryCode,
                  nameAr: u.countryNameAr || "غير محدد",
                  flag: "🌍",
                };
                const locationText = [u.countryNameAr || info.nameAr, u.city, u.region]
                  .filter((p, idx, arr) => Boolean(p) && arr.indexOf(p) === idx)
                  .join(" · ");
                return (
                  <li
                    key={u.userId}
                    className="rounded-2xl border border-border/75 bg-background/60 p-3.5 transition hover:border-primary/45 hover:bg-muted/30"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setInspectingUser({
                          userId: u.userId,
                          displayName: u.displayName,
                          avatarUrl: u.avatarUrl,
                          accountType: u.accountType,
                        })
                      }
                      className="w-full text-right"
                    >
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <UserAvatar
                            src={u.avatarUrl}
                            name={u.displayName}
                            className="size-10 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="truncate text-xs font-extrabold text-foreground">
                                {u.displayName}
                              </p>
                              <span
                                className={cn(
                                  "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                                  u.isOnline
                                    ? "bg-emerald-500/15 text-emerald-500"
                                    : "bg-muted text-muted-foreground",
                                )}
                              >
                                {u.isOnline ? "متصل الآن" : formatRelativeTimeAr(u.lastSeenAt)}
                              </span>
                              <span className="rounded-md bg-muted/80 px-1.5 py-0.5 text-[9.5px] font-semibold text-muted-foreground">
                                {u.accountType === "google" ? "Google" : "سابق"}
                              </span>
                            </div>
                            {u.email && (
                              <p
                                dir="ltr"
                                className="mt-0.5 truncate text-right font-mono text-[10px] text-muted-foreground"
                              >
                                {u.email}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="shrink-0 text-lg leading-none" title={info.nameAr}>
                          {info.flag}
                        </span>
                      </div>

                      {/* Full Location & Activity Details */}
                      <div className="mt-2.5 grid grid-cols-1 gap-1.5 border-t border-border/60 pt-2.5 text-[11px]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
                            <MapPin className="size-3.5 shrink-0 text-primary" />
                            <span>{locationText || "غير محدد"}</span>
                          </span>
                          <span
                            className={cn(
                              "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                              u.locationSource === "gps"
                                ? "bg-primary/15 text-primary"
                                : "bg-amber-500/12 text-amber-500",
                            )}
                          >
                            {u.locationSource === "gps"
                              ? "GPS مفعّل"
                              : u.permissionState === "denied"
                                ? "تقديري (رفض GPS)"
                                : "تقديري (المنطقة الزمنية)"}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted-foreground">
                          <span className="inline-flex items-center gap-1">
                            <Globe className="size-3 text-primary/80" />
                            <span>{formatRouteAr(u.currentPath)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <DeviceIcon type={u.deviceType} />
                            <span>{deviceLabelAr(u.deviceType)}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="size-3" />
                            <span>اليوم: {formatActiveMinutes(u.todayActiveSeconds)}</span>
                          </span>
                          <span className="font-mono uppercase text-[10px]">
                            {u.learningLang}
                          </span>
                          {u.timezone && (
                            <span dir="ltr" className="font-mono text-[10px]">
                              {u.timezone}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Direct Developer Action Row */}
                      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/8 px-3 py-1.5 text-[11px] font-bold text-primary">
                        <span className="inline-flex items-center gap-1.5">
                          <BarChart3 className="size-3.5" />
                          <span>فتح الحساب · منح Pro أو هدايا</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Gift className="size-3.5 text-amber-500" />
                          <ChevronLeft className="size-3.5" />
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {inspectingUser && (
        <AdminUserInspectorSheet
          initialUserId={inspectingUser.userId}
          initialHint={{
            displayName: inspectingUser.displayName,
            avatarUrl: inspectingUser.avatarUrl,
            accountType: inspectingUser.accountType,
          }}
          onClose={() => setInspectingUser(null)}
        />
      )}
    </div>
  );
}
