import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  LoaderCircle,
  Plus,
  RefreshCw,
  Save,
  Shield,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  fetchAdminUsersDirectory,
  type AdminUserDirectoryItem,
} from "../lib/adminUserInspector";
import { useAuth } from "../lib/auth";
import { syncCloudProgressNow } from "../lib/cloudSync";
import { isDeveloperAdmin } from "../lib/communityStories";
import { NIR_PASS_TIERS } from "../lib/nirPass";
import {
  diffDateKeysInclusiveDays,
  type NirPassAccessTier,
  type NirPassCustomMission,
  type NirPassEditableConfig,
  type NirPassEditableMetric,
  type NirPassEditableRewardKind,
  type NirPassTierOverride,
  readCachedNirPassConfig,
  saveNirPassConfigAdmin,
  syncNirPassConfigFromCloud,
} from "../lib/nirPassConfig";
import { cn } from "../lib/utils";

type StudioTab = "season" | "rewards" | "missions" | "publish";

const REWARD_KIND_OPTIONS: Array<{ id: NirPassEditableRewardKind; labelAr: string }> = [
  { id: "xp", labelAr: "نقاط XP" },
  { id: "normal_keys", labelAr: "مفاتيح عادية" },
  { id: "golden_keys", labelAr: "مفاتيح ذهبية" },
  { id: "gems", labelAr: "جواهر" },
  { id: "reroll", labelAr: "بطاقة خضراء" },
  { id: "boost", labelAr: "بطاقة حمراء" },
  { id: "gold_card", labelAr: "بطاقة ذهبية" },
  { id: "chest_standard", labelAr: "صندوق عادي" },
  { id: "chest_epic", labelAr: "صندوق إبك" },
  { id: "chest_golden", labelAr: "صندوق ذهبي" },
];

const METRIC_OPTIONS: Array<{ id: NirPassEditableMetric; labelAr: string; defaultHref: string }> = [
  { id: "stories", labelAr: "قراءة قصص", defaultHref: "/stories" },
  { id: "words", labelAr: "تعلّم مفردات", defaultHref: "/words" },
  { id: "reviews", labelAr: "مراجعة ذكية", defaultHref: "/review" },
  { id: "stages", labelAr: "إكمال مراحل", defaultHref: "/learn" },
  { id: "tasks", labelAr: "إنجاز مهام", defaultHref: "/goals" },
  { id: "xp", labelAr: "جمع XP", defaultHref: "/learn" },
  { id: "streak", labelAr: "أيام متتالية", defaultHref: "/learn" },
];

const ROUTE_OPTIONS = [
  { href: "/learn", labelAr: "المسار الرئيسي" },
  { href: "/stories", labelAr: "القصص" },
  { href: "/stories-path", labelAr: "مسار القصص" },
  { href: "/words", labelAr: "المفردات" },
  { href: "/review", labelAr: "المراجعة" },
  { href: "/goals", labelAr: "المهام اليومية" },
  { href: "/listening", labelAr: "الاستماع" },
  { href: "/podcasts", labelAr: "البودكاست" },
  { href: "/specialties", labelAr: "التخصصات" },
];

function addDays(dateKey: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  const dt = m
    ? new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])))
    : new Date();
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

function makeMissionId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

export function DevNirPassPage() {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);

  const [tab, setTab] = useState<StudioTab>("season");
  const [config, setConfig] = useState<NirPassEditableConfig>(() => readCachedNirPassConfig());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [directoryStats, setDirectoryStats] = useState<AdminUserDirectoryItem[]>([]);
  const [syncingStats, setSyncingStats] = useState(false);
  const [lastStatsSyncAt, setLastStatsSyncAt] = useState<number>(0);

  const refreshUsersMissionStats = async (manual = false) => {
    setSyncingStats(true);
    try {
      if (manual) {
        await Promise.all([
          syncCloudProgressNow("manual"),
          syncNirPassConfigFromCloud(true).then((fresh) => setConfig(fresh)),
        ]);
      }
      const items = await fetchAdminUsersDirectory();
      setDirectoryStats(items);
      setLastStatsSyncAt(Date.now());
      if (manual) {
        toast.success("تمت مزامنة أرقام المهام ونير باس لجميع المتعلمين.");
      }
    } catch (err) {
      if (manual) {
        toast.error(err instanceof Error ? err.message : "تعذّرت مزامنة أرقام المستخدمين الآن.");
      }
    } finally {
      setSyncingStats(false);
    }
  };

  useEffect(() => {
    if (!isDev) {
      setLoading(false);
      return;
    }
    let active = true;
    void Promise.all([
      syncNirPassConfigFromCloud(true).then((fresh) => {
        if (active) setConfig(fresh);
      }),
      fetchAdminUsersDirectory()
        .then((items) => {
          if (active) {
            setDirectoryStats(items);
            setLastStatsSyncAt(Date.now());
          }
        })
        .catch(() => {}),
    ]).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [isDev]);

  const totalDays = useMemo(
    () => diffDateKeysInclusiveDays(config.startDateKey, config.endDateKey),
    [config.startDateKey, config.endDateKey],
  );

  if (!isDev) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-6 text-center">
        <Shield className="size-10 text-muted-foreground/45" />
        <p className="mt-3 text-sm font-bold">هذه الصفحة مخصّصة لحساب المطوّر فقط.</p>
        <Link
          to="/"
          className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-xs font-extrabold text-primary-foreground"
        >
          العودة للرئيسية
        </Link>
      </main>
    );
  }

  const persist = async (next: NirPassEditableConfig, message: string) => {
    setSaving(true);
    try {
      const { config: saved, source } = await saveNirPassConfigAdmin(user, next);
      setConfig(saved);
      toast.success(
        source === "cloud" ? message : `${message} (حُفظ محلياً مؤقتاً)`,
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حفظ إعدادات نير باس.");
    } finally {
      setSaving(false);
    }
  };

  const setTierOverride = (tier: number, patch: Partial<NirPassTierOverride>) => {
    setConfig((prev) => ({
      ...prev,
      tierOverrides: {
        ...prev.tierOverrides,
        [tier]: {
          ...(prev.tierOverrides[tier] || {}),
          ...patch,
        },
      },
    }));
  };

  const renderMissionGroupEditor = (
    title: string,
    description: string,
    field: "customDailyMissions" | "customWeeklyMissions" | "customSpecialMissions",
    prefix: string,
    defaultPoints: number,
  ) => {
    const list = config[field];
    const updateList = (next: NirPassCustomMission[]) =>
      setConfig((prev) => ({ ...prev, [field]: next }));

    return (
      <section className="space-y-2.5 rounded-[22px] border border-[#C9A27C]/50 bg-[#F7F1E3] p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-black text-[#3B2518]">
              {title} ({list.length})
            </h3>
            <p className="text-[10.5px] font-medium text-[#755B4A]">{description}</p>
          </div>
          <button
            type="button"
            onClick={() =>
              updateList([
                ...list,
                {
                  id: makeMissionId(prefix),
                  titleAr: "",
                  descriptionAr: "",
                  metric: "words",
                  target: 10,
                  points: defaultPoints,
                  href: "/words",
                },
              ])
            }
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#4A3222] px-3 text-[11px] font-extrabold text-[#FAF6EE]"
          >
            <Plus className="size-3.5" />
            <span>إضافة</span>
          </button>
        </div>

        {list.length === 0 ? (
          <p className="rounded-xl border border-dashed border-[#C9A27C]/60 bg-[#FAF6EE] px-3 py-3 text-center text-[11px] font-semibold text-[#755B4A]">
            تُستخدم المهام الافتراضية حالياً — أضف مهمة مخصّصة لتظهر معها أو بدلاً منها.
          </p>
        ) : (
          <div className="space-y-2">
            {list.map((m, idx) => (
              <div
                key={m.id}
                className="space-y-2 rounded-2xl border border-[#C9A27C]/45 bg-[#FAF6EE] p-3"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={m.titleAr}
                    onChange={(e) => {
                      const next = list.map((x, j) =>
                        j === idx ? { ...x, titleAr: e.target.value } : x,
                      );
                      updateList(next);
                    }}
                    placeholder="عنوان المهمة"
                    className="h-9 flex-1 rounded-xl border border-[#C9A27C]/45 bg-white px-2.5 text-xs font-bold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateList(list.filter((_, j) => j !== idx))}
                    className="grid size-9 shrink-0 place-items-center rounded-xl border border-red-200 bg-red-50 text-red-700"
                    aria-label="حذف المهمة"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={m.metric}
                    onChange={(e) => {
                      const metric = e.target.value as NirPassEditableMetric;
                      const opt = METRIC_OPTIONS.find((o) => o.id === metric);
                      const next = list.map((x, j) =>
                        j === idx
                          ? { ...x, metric, href: opt?.defaultHref || x.href }
                          : x,
                      );
                      updateList(next);
                    }}
                    className="h-9 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-[10.5px] font-bold"
                  >
                    {METRIC_OPTIONS.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.labelAr}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={m.target}
                    onChange={(e) => {
                      const next = list.map((x, j) =>
                        j === idx
                          ? { ...x, target: Math.max(1, Number(e.target.value) || 1) }
                          : x,
                      );
                      updateList(next);
                    }}
                    title="الهدف"
                    className="h-9 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-center text-xs font-bold tabular-nums"
                  />
                  <input
                    type="number"
                    min={5}
                    value={m.points}
                    onChange={(e) => {
                      const next = list.map((x, j) =>
                        j === idx
                          ? { ...x, points: Math.max(5, Number(e.target.value) || 5) }
                          : x,
                      );
                      updateList(next);
                    }}
                    title="نقاط الباس"
                    className="h-9 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-center text-xs font-bold tabular-nums"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={m.descriptionAr}
                    onChange={(e) => {
                      const next = list.map((x, j) =>
                        j === idx ? { ...x, descriptionAr: e.target.value } : x,
                      );
                      updateList(next);
                    }}
                    placeholder="وصف مختصر (اختياري)"
                    className="h-9 rounded-xl border border-[#C9A27C]/45 bg-white px-2.5 text-[11px] font-semibold"
                  />
                  <select
                    value={m.href}
                    onChange={(e) => {
                      const next = list.map((x, j) =>
                        j === idx ? { ...x, href: e.target.value } : x,
                      );
                      updateList(next);
                    }}
                    className="h-9 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-[10.5px] font-bold"
                  >
                    {ROUTE_OPTIONS.map((rt) => (
                      <option key={rt.href} value={rt.href}>
                        {rt.labelAr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  };

  return (
    <main className="keep-cream-ink mx-auto min-h-screen max-w-2xl bg-[#FAF6EE] px-4 pb-28 pt-5 text-[#3B2518] sm:px-5">
      {/* Header */}
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            to="/settings"
            aria-label="رجوع"
            className="grid size-9 shrink-0 place-items-center rounded-xl border border-[#C9A27C]/50 bg-[#F7F1E3] text-[#3B2518]"
          >
            <ArrowRight className="size-4" />
          </Link>
          <div>
            <h1 className="font-display text-lg font-black leading-tight">
              استوديو نير باس (المطوّر)
            </h1>
            <p className="text-[11px] font-semibold text-[#755B4A]">
              {config.publishedForAll
                ? "منشور لجميع المستخدمين حالياً"
                : "مخفي · يظهر للمستخدمين «قريباً»"}
            </p>
          </div>
        </div>
        <Link
          to="/nir-pass"
          className="inline-flex h-9 items-center gap-1 rounded-full border border-[#C9A27C]/60 bg-[#F7F1E3] px-3 text-[11px] font-extrabold text-[#4A3222]"
        >
          <Eye className="size-3.5" />
          <span>معاينة</span>
        </Link>
      </header>

      {/* Tabs */}
      <div className="mb-4 grid grid-cols-4 gap-1 rounded-2xl border border-[#C9A27C]/45 bg-[#EAE0CE] p-1">
        {(
          [
            { id: "season", label: "الموسم" },
            { id: "rewards", label: "الجوائز" },
            { id: "missions", label: "المهام" },
            { id: "publish", label: "النشر" },
          ] as Array<{ id: StudioTab; label: string }>
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={cn(
              "h-9 rounded-xl text-[11.5px] font-extrabold transition",
              tab === t.id ? "bg-[#4A3222] text-[#FAF6EE]" : "text-[#6E5442]",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#C9A27C]/45 bg-[#F7F1E3] p-10 text-xs font-bold">
          <LoaderCircle className="size-5 animate-spin text-[#8D4325]" />
          <span>جارٍ تحميل إعدادات الموسم...</span>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Developer Real-Time Mission & Nir Pass Sync Summary */}
          <section className="rounded-[22px] border border-[#C9A27C]/55 bg-[#F7F1E3] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-[#8D4325]" />
                <div>
                  <h2 className="font-display text-xs font-black text-[#3B2518]">
                    أرقام تقدّم المستخدمين بالمهام
                  </h2>
                  <p className="text-[10.5px] font-medium text-[#755B4A]">
                    يتزامن تلقائياً كل 30 دقيقة أو فوراً للمطوّر
                    {lastStatsSyncAt > 0
                      ? ` · آخر مزامنة: ${new Date(lastStatsSyncAt).toLocaleTimeString("ar-IQ", { hour: "2-digit", minute: "2-digit" })}`
                      : ""}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={syncingStats}
                onClick={() => void refreshUsersMissionStats(true)}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#4A3222] px-3 text-[11px] font-extrabold text-[#FAF6EE] transition active:scale-95 disabled:opacity-60"
              >
                <RefreshCw className={cn("size-3.5", syncingStats && "animate-spin")} />
                <span>مزامنة الآن</span>
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-center">
              <div className="rounded-xl border border-[#C9A27C]/35 bg-[#FAF6EE] px-1.5 py-2">
                <p className="text-[10px] font-semibold text-[#755B4A]">متعلمو الباس</p>
                <p className="mt-0.5 text-xs font-black text-[#3B2518] tabular-nums">
                  {directoryStats.filter((u) => u.nirPassPoints > 0).length}
                </p>
              </div>
              <div className="rounded-xl border border-[#C9A27C]/35 bg-[#FAF6EE] px-1.5 py-2">
                <p className="text-[10px] font-semibold text-[#755B4A]">مجموع النقاط</p>
                <p className="mt-0.5 text-xs font-black text-[#8D4325] tabular-nums">
                  {directoryStats.reduce((s, u) => s + u.nirPassPoints, 0).toLocaleString("en-US")}
                </p>
              </div>
              <div className="rounded-xl border border-[#C9A27C]/35 bg-[#FAF6EE] px-1.5 py-2">
                <p className="text-[10px] font-semibold text-[#755B4A]">أعلى محطة</p>
                <p className="mt-0.5 text-xs font-black text-[#3B2518] tabular-nums">
                  {directoryStats.reduce((m, u) => Math.max(m, u.nirPassTier), 0)}/30
                </p>
              </div>
              <div className="rounded-xl border border-[#C9A27C]/35 bg-[#FAF6EE] px-1.5 py-2">
                <p className="text-[10px] font-semibold text-[#755B4A]">XP مهام اليوم</p>
                <p className="mt-0.5 text-xs font-black text-emerald-700 tabular-nums">
                  {directoryStats.reduce((s, u) => s + u.goalsTodayXp, 0).toLocaleString("en-US")}
                </p>
              </div>
            </div>
          </section>

          {tab === "season" && (
            <section className="space-y-3 rounded-[22px] border border-[#C9A27C]/50 bg-[#F7F1E3] p-4">
              <div className="flex items-center gap-2">
                <Crown className="size-4 text-[#9E6E46]" />
                <h2 className="font-display text-sm font-black">بيانات الموسم والتواريخ</h2>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#755B4A]">
                  عنوان الموسم
                </label>
                <input
                  type="text"
                  value={config.seasonTitle}
                  onChange={(e) => setConfig({ ...config, seasonTitle: e.target.value })}
                  className="h-10 w-full rounded-xl border border-[#C9A27C]/55 bg-[#FAF6EE] px-3 text-sm font-bold outline-none focus:border-[#4A3222]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#755B4A]">
                  وصف مختصر يظهر في البطاقة
                </label>
                <input
                  type="text"
                  value={config.seasonSubtitle}
                  onChange={(e) => setConfig({ ...config, seasonSubtitle: e.target.value })}
                  className="h-10 w-full rounded-xl border border-[#C9A27C]/55 bg-[#FAF6EE] px-3 text-xs font-bold outline-none focus:border-[#4A3222]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-bold text-[#755B4A]">
                  ملاحظات الموسم (داخلية أو تعريفية)
                </label>
                <textarea
                  rows={2}
                  value={config.seasonNotes}
                  onChange={(e) => setConfig({ ...config, seasonNotes: e.target.value })}
                  placeholder="مثال: تحديث جوائز الشهر الجديد..."
                  className="w-full rounded-xl border border-[#C9A27C]/55 bg-[#FAF6EE] p-2.5 text-xs font-semibold outline-none focus:border-[#4A3222]"
                />
              </div>

              <div className="space-y-2 rounded-2xl border border-[#C9A27C]/40 bg-[#FAF6EE] p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-extrabold text-[#3B2518]">
                    <CalendarClock className="size-3.5 text-[#9E6E46]" />
                    <span>فترة الموسم</span>
                  </span>
                  <span className="rounded-full bg-[#EFE3CC] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#5E3B22] tabular-nums">
                    {totalDays} يوم
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { l: "موسم الإطلاق (39 يوماً)", d: 38 },
                    { l: "28 يوماً", d: 27 },
                    { l: "شهر (30 يوماً)", d: 29 },
                    { l: "شهرين (60 يوماً)", d: 59 },
                  ].map((p) => (
                    <button
                      key={p.l}
                      type="button"
                      onClick={() =>
                        setConfig((prev) => ({
                          ...prev,
                          endDateKey: addDays(prev.startDateKey, p.d),
                        }))
                      }
                      className="rounded-full border border-[#C9A27C]/60 bg-white px-2.5 py-1 text-[10.5px] font-bold text-[#4A3222]"
                    >
                      {p.l}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <div>
                    <label className="mb-1 block text-[10.5px] font-bold text-[#755B4A]">
                      تاريخ البدء
                    </label>
                    <input
                      type="date"
                      dir="ltr"
                      value={config.startDateKey}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        setConfig((prev) => ({
                          ...prev,
                          startDateKey: e.target.value,
                          endDateKey:
                            prev.endDateKey < e.target.value
                              ? addDays(e.target.value, 27)
                              : prev.endDateKey,
                        }));
                      }}
                      className="h-10 w-full rounded-xl border border-[#C9A27C]/55 bg-white px-2.5 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[10.5px] font-bold text-[#755B4A]">
                      تاريخ الانتهاء
                    </label>
                    <input
                      type="date"
                      dir="ltr"
                      value={config.endDateKey}
                      min={config.startDateKey}
                      onChange={(e) => {
                        if (!e.target.value) return;
                        setConfig((prev) => ({ ...prev, endDateKey: e.target.value }));
                      }}
                      className="h-10 w-full rounded-xl border border-[#C9A27C]/55 bg-white px-2.5 text-xs font-bold"
                    />
                  </div>
                </div>
              </div>
            </section>
          )}

          {tab === "rewards" && (
            <section className="space-y-2.5">
              <div className="rounded-2xl border border-[#C9A27C]/45 bg-[#FDF5E3] px-3.5 py-2.5 text-[11px] font-semibold text-[#6B462B]">
                عدّل أي محطة من 1 إلى 30 (الاسم، النقاط المطلوبة، نوع الجائزة، الكمية، ومجاني/Pro). المحطات غير المعدّلة تحتفظ بجوائزها الأصلية تلقائياً.
              </div>
              {NIR_PASS_TIERS.map((tier) => {
                const ov = config.tierOverrides[tier.tier] || {};
                const accessTier: NirPassAccessTier = ov.accessTier || "free";
                return (
                  <div
                    key={tier.tier}
                    className="space-y-2 rounded-[18px] border border-[#C9A27C]/45 bg-[#F7F1E3] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="grid size-7 place-items-center rounded-full bg-[#4A3222] font-mono text-[11px] font-black text-[#FAF6EE] tabular-nums">
                          {tier.tier}
                        </span>
                        <span className="text-xs font-extrabold text-[#3B2518]">
                          {ov.titleAr || tier.titleAr}
                        </span>
                      </div>
                      <select
                        value={accessTier}
                        onChange={(e) =>
                          setTierOverride(tier.tier, {
                            accessTier: e.target.value as NirPassAccessTier,
                          })
                        }
                        className="h-7 rounded-full border border-[#C9A27C]/55 bg-white px-2 text-[10px] font-extrabold text-[#4A3222]"
                      >
                        <option value="free">مجاني</option>
                        <option value="pro">Pro</option>
                        <option value="both">مجاني + Pro</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={ov.titleAr ?? ""}
                        onChange={(e) =>
                          setTierOverride(tier.tier, { titleAr: e.target.value })
                        }
                        placeholder={tier.titleAr}
                        className="h-8 rounded-lg border border-[#C9A27C]/45 bg-white px-2.5 text-[11px] font-bold"
                      />
                      <input
                        type="number"
                        min={10}
                        value={ov.requiredPoints ?? tier.requiredPoints}
                        onChange={(e) =>
                          setTierOverride(tier.tier, {
                            requiredPoints: Math.max(10, Number(e.target.value) || tier.requiredPoints),
                          })
                        }
                        title="النقاط المطلوبة"
                        className="h-8 rounded-lg border border-[#C9A27C]/45 bg-white px-2 text-center text-[11px] font-bold tabular-nums"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={ov.rewardKind ?? ""}
                        onChange={(e) => {
                          const val = e.target.value as NirPassEditableRewardKind | "";
                          setTierOverride(tier.tier, {
                            rewardKind: val || undefined,
                          });
                        }}
                        className="col-span-2 h-8 rounded-lg border border-[#C9A27C]/45 bg-white px-2 text-[10.5px] font-bold"
                      >
                        <option value="">الافتراضي ({tier.subtitleAr})</option>
                        {REWARD_KIND_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.labelAr}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={ov.amount ?? ""}
                        onChange={(e) =>
                          setTierOverride(tier.tier, {
                            amount: Math.max(1, Number(e.target.value) || 1),
                          })
                        }
                        placeholder="الكمية"
                        className="h-8 rounded-lg border border-[#C9A27C]/45 bg-white px-2 text-center text-[11px] font-bold tabular-nums"
                      />
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {tab === "missions" && (
            <div className="space-y-4">
              {renderMissionGroupEditor(
                "المهام اليومية الإضافية",
                "تتكرر يومياً طوال فترة الموسم",
                "customDailyMissions",
                "cd",
                180,
              )}
              {renderMissionGroupEditor(
                "المهام الأسبوعية الإضافية",
                "تظهر ضمن مهام الأسبوع بنقاط أكبر",
                "customWeeklyMissions",
                "cw",
                1200,
              )}
              {renderMissionGroupEditor(
                "المهام الخاصة والموسمية",
                "تحديات خاصة للموسم الحالي",
                "customSpecialMissions",
                "cs",
                1200,
              )}
            </div>
          )}

          {tab === "publish" && (
            <section className="space-y-3 rounded-[22px] border border-[#C9A27C]/50 bg-[#F7F1E3] p-5 text-center">
              <div
                className={cn(
                  "mx-auto grid size-14 place-items-center rounded-2xl",
                  config.publishedForAll
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700",
                )}
              >
                {config.publishedForAll ? (
                  <CheckCircle2 className="size-7" />
                ) : (
                  <Sparkles className="size-7" />
                )}
              </div>
              <h2 className="font-display text-base font-black">
                {config.publishedForAll
                  ? "نير باس منشور الآن لجميع المستخدمين"
                  : "نير باس مخفي الآن (يظهر «قريباً» للمستخدمين)"}
              </h2>
              <p className="mx-auto max-w-sm text-xs leading-relaxed text-[#755B4A]">
                {config.seasonTitle} · {config.startDateKey} → {config.endDateKey} ({totalDays} يوماً).
                المطوّر يمكنه فتحه وتجربته دائماً حتى وهو غير منشور.
              </p>

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void persist(
                      { ...config, publishedForAll: true },
                      "تم نشر نير باس لجميع المستخدمين بنجاح!",
                    )
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-emerald-700 px-6 text-xs font-extrabold text-white transition hover:bg-emerald-800 disabled:opacity-60"
                >
                  <Eye className="size-4" />
                  <span>نشر للجميع الآن</span>
                </button>

                <button
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void persist(
                      { ...config, publishedForAll: false },
                      "تم إخفاء نير باس عن المستخدمين (سيظهر لهم «قريباً»).",
                    )
                  }
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full border border-amber-500/60 bg-amber-50 px-6 text-xs font-extrabold text-amber-900 disabled:opacity-60"
                >
                  <EyeOff className="size-4" />
                  <span>إخفاء / قريباً</span>
                </button>
              </div>
            </section>
          )}
        </div>
      )}

      {/* Sticky Save Bar */}
      <div className="fixed inset-x-0 bottom-[74px] z-30 mx-auto max-w-2xl px-4">
        <div className="flex items-center gap-2 rounded-2xl border border-[#C99B63]/60 bg-[#FAF6EE]/95 p-2.5 shadow-lg">
          <button
            type="button"
            disabled={saving}
            onClick={() => void persist(config, "تم حفظ تعديلات نير باس!")}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4A3222] text-xs font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] disabled:opacity-60"
          >
            {saving ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : (
              <Save className="size-4" />
            )}
            <span>حفظ التعديلات</span>
          </button>
          <Link
            to="/nir-pass"
            className="inline-flex h-10 items-center justify-center gap-1 rounded-xl border border-[#C9A27C]/60 bg-[#F7F1E3] px-4 text-xs font-extrabold text-[#3B2518]"
          >
            <Eye className="size-3.5" />
            <span>معاينة</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
