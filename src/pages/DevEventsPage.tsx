import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BellRing,
  CalendarClock,
  Copy,
  Eye,
  EyeOff,
  FileEdit,
  Globe2,
  ImagePlus,
  LoaderCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  Save,
  Send,
  Shield,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import {
  AdminBroadcastSheet,
  type AdminBroadcastDraft,
} from "../components/AdminBroadcastSheet";
import { EventBannerFrame } from "../components/EventBannerArt";
import { EventDetailView } from "../components/EventDetailView";
import { useAchievements } from "../lib/achievements";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin } from "../lib/communityStories";
import {
  buildModestStarterEvent,
  compressEventBannerImage,
  deleteAppEvent,
  EVENT_BANNER_STYLE_OPTIONS,
  EVENT_CATEGORY_META,
  EVENT_COVER_ASSET_OPTIONS,
  EVENT_METRIC_OPTIONS,
  EVENT_REWARD_OPTIONS,
  EVENT_ROUTE_OPTIONS,
  EVENT_THEME_PALETTES,
  formatEventCountdownAr,
  generateEventId,
  getEventRewardAssetSrc,
  listAppEvents,
  normalizeEventConfig,
  saveAppEvent,
  type AppEventConfig,
  type EventBannerStyle,
  type EventCategory,
  type EventCoverAssetId,
  type EventDailyDaySchedule,
  type EventMilestoneConfig,
  type EventMilestoneMetric,
  type EventMissionConfig,
  type EventMissionMetric,
  type EventRecurrenceMode,
  type EventRewardKind,
  type EventThemeId,
  type EventVisibility,
} from "../lib/eventsStore";
import { usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

function toDatetimeLocal(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function emptyDraftEvent(createdBy: string): AppEventConfig {
  const now = Date.now();
  return normalizeEventConfig({
    id: generateEventId("evt"),
    title: "",
    subtitle: "",
    eventType: "weekly",
    status: "draft",
    visibility: "dev_only",
    featured: false,
    sortOrder: 10,
    startsAt: now,
    endsAt: now + 7 * 86_400_000,
    theme: "terracotta",
    decor: {
      clouds: true,
      lanterns: true,
      shimmer: true,
      mascot: false,
      stars: false,
      ribbon: false,
      bannerStyle: "classic",
      customFrom: "",
      customTo: "",
      customAccent: "",
      badgeText: "حدث خاص",
      coverAsset: "cardGreen",
    },
    missions: [
      {
        id: generateEventId("m"),
        title: "اقرأ قصة قصيرة",
        metric: "stories",
        target: 1,
        points: 25,
        bonusReward: { kind: "cardGreen", amount: 1 },
        href: "/stories",
      },
    ],
    milestones: [
      {
        id: generateEventId("ms"),
        pointsRequired: 25,
        label: "مفتاح عادي",
        reward: { kind: "normalKey", amount: 1 },
      },
      {
        id: generateEventId("ms"),
        pointsRequired: 50,
        label: "صندوق عادي",
        reward: { kind: "chestStandard", amount: 1 },
      },
      {
        id: generateEventId("ms"),
        pointsRequired: 80,
        label: "صندوق إبك",
        reward: { kind: "chestEpic", amount: 1 },
      },
    ],
    devNotes: "",
    createdBy,
    createdAtMs: now,
    updatedAtMs: now,
  });
}

/**
 * Full Developer Event Builder & Controller (strictly dev-only).
 * Lets the developer design, style, schedule, preview, launch, pause, unpublish, or remove real events.
 */
export function DevEventsPage() {
  const { user } = useAuth();
  const [prefs] = usePrefs();
  const { summary } = useAchievements(prefs.active);
  const isDev = isDeveloperAdmin(user);

  const [tab, setTab] = useState<"drafts" | "published" | "editor">("drafts");
  const [editorMode, setEditorMode] = useState<"edit" | "preview">("edit");
  const [previewSimPct, setPreviewSimPct] = useState(55);
  const [events, setEvents] = useState<AppEventConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sourceInfo, setSourceInfo] = useState<"cloud" | "local">("cloud");
  const [draft, setDraft] = useState<AppEventConfig>(() =>
    emptyDraftEvent(user?.id || "dev"),
  );
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [broadcastDraft, setBroadcastDraft] = useState<AdminBroadcastDraft | null>(null);
  const [activeDayTab, setActiveDayTab] = useState<number>(1);

  const loadAll = useCallback(async () => {
    if (!isDev) return;
    setLoading(true);
    try {
      const { events: list, source } = await listAppEvents(user, true, true);
      setEvents(list);
      setSourceInfo(source);
    } finally {
      setLoading(false);
    }
  }, [isDev, user]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const draftList = useMemo(
    () => events.filter((e) => e.status === "draft"),
    [events],
  );
  const publishedList = useMemo(
    () => events.filter((e) => e.status !== "draft"),
    [events],
  );

  if (!isDev) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-5 text-center">
        <Shield className="size-10 text-muted-foreground/40" />
        <p className="mt-3 text-sm font-bold">هذه الصفحة حصرية لمطوّر التطبيق.</p>
        <Link
          to="/"
          className="mt-4 inline-flex h-10 items-center rounded-full bg-primary px-5 text-xs font-extrabold text-primary-foreground"
        >
          العودة للرئيسية
        </Link>
      </main>
    );
  }

  const openNewBuilder = () => {
    setDraft(emptyDraftEvent(user?.id || "dev"));
    setEditorMode("edit");
    setTab("editor");
  };

  const openStarterTemplate = () => {
    setDraft(buildModestStarterEvent(user?.id || "dev"));
    setEditorMode("edit");
    setTab("editor");
    toast.info("تم تجهيز قالب متوازن — عدّل ما تريد ثم احفظه كمسودة أو أطلقه.");
  };

  const openEdit = (ev: AppEventConfig) => {
    setDraft(normalizeEventConfig(ev));
    setEditorMode("edit");
    setTab("editor");
  };

  const duplicateEvent = (ev: AppEventConfig) => {
    setDraft(
      normalizeEventConfig({
        ...ev,
        id: generateEventId("evt"),
        title: `${ev.title} (نسخة)`,
        status: "draft",
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      }),
    );
    setEditorMode("edit");
    setTab("editor");
    toast.info("تم إنشاء نسخة مسودة جديدة.");
  };

  const handleSave = async (nextStatus?: AppEventConfig["status"]) => {
    if (draft.title.trim().length < 2) {
      toast.error("اكتب عنواناً للحدث أولاً.");
      return;
    }
    setSaving(true);
    try {
      const payload = normalizeEventConfig({
        ...draft,
        status: nextStatus ?? draft.status,
      });
      const { event: saved, source, errorMessage } = await saveAppEvent(user, payload);
      setDraft(saved);
      setSourceInfo(source);
      await loadAll();
      if (source === "cloud") {
        toast.success(
          saved.status === "published"
            ? "تم نشر الحدث ومزامنته سحابياً!"
            : "تم حفظ المسودة سحابياً.",
        );
      } else {
        toast.warning(errorMessage || "تم الحفظ محلياً (سيتزامن عند توفر الاتصال).");
      }
      if (nextStatus === "published") setTab("published");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حفظ الحدث.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (
    ev: AppEventConfig,
    status: AppEventConfig["status"],
  ) => {
    const res = await saveAppEvent(user, { ...ev, status });
    setSourceInfo(res.source);
    await loadAll();
    if (res.source !== "cloud") {
      toast.warning(res.errorMessage || "تم التحديث محلياً فقط.");
      return;
    }
    toast.success(
      status === "published"
        ? "تم تشغيل الحدث سحابياً."
        : status === "paused"
          ? "تم إيقاف الحدث مؤقتاً."
          : "تم إخفاء الحدث وإرجاعه للمسودات.",
    );
  };

  const handleDelete = async (ev: AppEventConfig) => {
    await deleteAppEvent(user, ev.id);
    await loadAll();
    toast.success("تم حذف الحدث.");
  };

  const applySchedulePreset = (offsetHours: number, durationHours: number) => {
    const start = Date.now() + offsetHours * 3_600_000;
    const end = start + durationHours * 3_600_000;
    setDraft((prev) => ({ ...prev, startsAt: start, endsAt: end }));
  };

  const updateMission = (idx: number, patch: Partial<EventMissionConfig>) => {
    setDraft((prev) => ({
      ...prev,
      missions: prev.missions.map((m, i) => (i === idx ? { ...m, ...patch } : m)),
    }));
  };

  const addMission = () => {
    if (draft.missions.length >= 10) return;
    setDraft((prev) => ({
      ...prev,
      missions: [
        ...prev.missions,
        {
          id: generateEventId("m"),
          title: "تعلّم 5 كلمات جديدة",
          metric: "words",
          target: 5,
          points: 20,
          bonusReward: { kind: "none", amount: 0 },
          href: "/words",
        },
      ],
    }));
  };

  const removeMission = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      missions: prev.missions.filter((_, i) => i !== idx),
    }));
  };

  const updateMilestone = (idx: number, patch: Partial<EventMilestoneConfig>) => {
    setDraft((prev) => ({
      ...prev,
      milestones: prev.milestones.map((ms, i) =>
        i === idx ? { ...ms, ...patch } : ms,
      ),
    }));
  };

  const addMilestone = () => {
    if (draft.milestones.length >= 5) return;
    setDraft((prev) => ({
      ...prev,
      milestones: [
        ...prev.milestones,
        {
          id: generateEventId("ms"),
          metric: "points",
          pointsRequired:
            (prev.milestones[prev.milestones.length - 1]?.pointsRequired || 0) + 25,
          label: "مفتاح عادي",
          reward: { kind: "normalKey", amount: 1 },
        },
      ],
    }));
  };

  const removeMilestone = (idx: number) => {
    setDraft((prev) => ({
      ...prev,
      milestones: prev.milestones.filter((_, i) => i !== idx),
    }));
  };

  const mockPreviewProgress = {
    eventId: draft.id,
    userId: "preview",
    joinedAt: Date.now(),
    checkins: 1,
    claimedMissionIds: [],
    claimedMilestoneIds: [],
    earnedEventPoints: 0,
    updatedAtMs: Date.now(),
  };

  return (
    <main className="keep-cream-ink mx-auto min-h-screen max-w-2xl bg-[#FAF6EE] px-4 pb-40 pt-5 text-[#3B2518] sm:px-5">
      {/* Header */}
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            to="/events"
            aria-label="رجوع للأحداث"
            className="grid size-10 shrink-0 place-items-center rounded-xl border border-[#C9A27C]/50 bg-[#F7F1E3] text-[#3B2518] transition hover:border-[#4A3222]"
          >
            <ArrowRight className="size-4" />
          </Link>
          <div>
            <h1 className="font-display text-lg font-black text-[#3B2518]">
              مصمّم الأحداث
            </h1>
            <p className="text-[11px] font-semibold text-[#755B4A]">
              تحكم كامل بالشكل والموعد والمهام والجوائز
              {sourceInfo === "local" ? " · محفوظ محلياً" : ""}
            </p>
          </div>
        </div>

        <Link
          to="/events"
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C9A27C]/60 bg-[#F7F1E3] px-3 text-xs font-extrabold text-[#4A3222] hover:border-[#4A3222] whitespace-nowrap"
        >
          <Eye className="size-3.5" />
          <span>عرض الأحداث</span>
        </Link>
      </header>

      {/* 3-Tab Switcher */}
      <div className="mb-4 grid grid-cols-3 gap-1 rounded-2xl border border-[#C9A27C]/45 bg-[#EAE0CE] p-1">
        <button
          type="button"
          onClick={() => setTab("drafts")}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-extrabold transition whitespace-nowrap",
            tab === "drafts" ? "bg-[#4A3222] text-[#FAF6EE]" : "text-[#6E5442]",
          )}
        >
          <FileEdit className="size-3.5" />
          <span>المسودات ({draftList.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("published")}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-extrabold transition whitespace-nowrap",
            tab === "published" ? "bg-[#4A3222] text-[#FAF6EE]" : "text-[#6E5442]",
          )}
        >
          <Send className="size-3.5" />
          <span>المنشورة ({publishedList.length})</span>
        </button>
        <button
          type="button"
          onClick={openNewBuilder}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-extrabold transition whitespace-nowrap",
            tab === "editor" ? "bg-[#4A3222] text-[#FAF6EE]" : "text-[#6E5442]",
          )}
        >
          <Plus className="size-3.5" />
          <span>تصميم حدث</span>
        </button>
      </div>

      {/* TAB 1: DRAFTS */}
      {tab === "drafts" && (
        loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#C9A27C]/45 bg-[#F7F1E3] p-10 text-sm font-bold text-[#6E5442]">
            <LoaderCircle className="size-5 animate-spin text-[#8D4325]" />
            <span>جارٍ التحميل...</span>
          </div>
        ) : draftList.length === 0 ? (
          <div className="rounded-[24px] border border-dashed border-[#C99B63]/70 bg-[#F7F1E3] p-8 text-center">
            <Sparkles className="mx-auto size-9 text-[#B07A3F]" />
            <p className="mt-2 font-display text-sm font-black text-[#3B2518]">
              لا توجد مسودات حالياً
            </p>
            <p className="mt-1 text-xs font-medium text-[#755B4A]">
              يمكنك بدء حدث فارغ أو استخدام قالب متوازن بجوائز خفيفة وتعديله كما تحب.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={openStarterTemplate}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#4A3222] px-4 text-xs font-extrabold text-[#FAF6EE] transition hover:bg-[#3B2518] active:scale-95"
              >
                <Sparkles className="size-3.5" />
                <span>إنشاء قالب متوازن</span>
              </button>
              <button
                type="button"
                onClick={openNewBuilder}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#C9A27C]/70 bg-[#FAF6EE] px-4 text-xs font-extrabold text-[#4A3222]"
              >
                <Plus className="size-3.5" />
                <span>حدث فارغ</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {draftList.map((ev) => (
              <div
                key={ev.id}
                className="space-y-3 rounded-[22px] border border-[#C9A27C]/50 bg-[#F7F1E3] p-4"
              >
                <EventBannerFrame theme={ev.theme} decor={ev.decor} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <span className="rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-bold">
                        مسودة · {ev.visibility === "all" ? "جاهز للجميع" : "للمطوّر فقط"}
                      </span>
                      <h2 className="mt-1 truncate font-display text-base font-black">
                        {ev.title}
                      </h2>
                    </div>
                    <img
                      src={getEventRewardAssetSrc(ev.decor.coverAsset)}
                      alt=""
                      className="size-10 shrink-0 object-contain"
                    />
                  </div>
                </EventBannerFrame>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(ev)}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#4A3222] px-3 text-[11px] font-extrabold text-[#FAF6EE]"
                  >
                    <Pencil className="size-3" />
                    <span>تعديل</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQuickStatus(ev, "published")}
                    className="inline-flex h-8 items-center gap-1 rounded-full border border-[#3E7B58]/40 bg-[#E6F3E8] px-3 text-[11px] font-extrabold text-[#2F6445]"
                  >
                    <Play className="size-3" />
                    <span>إطلاق</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateEvent(ev)}
                    className="grid size-8 place-items-center rounded-full border border-[#C9A27C]/60 bg-[#FAF6EE] text-[#4A3222]"
                    title="نسخ"
                  >
                    <Copy className="size-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(ev)}
                    className="ms-auto grid size-8 place-items-center rounded-full border border-red-300 bg-red-50 text-red-700"
                    title="حذف"
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* TAB 2: PUBLISHED & SCHEDULED */}
      {tab === "published" && (
        publishedList.length === 0 ? (
          <div className="rounded-[24px] border border-[#C9A27C]/45 bg-[#F7F1E3] p-8 text-center">
            <CalendarClock className="mx-auto size-9 text-[#B07A3F]" />
            <p className="mt-2 font-display text-sm font-black">لا توجد أحداث منشورة حالياً</p>
            <button
              type="button"
              onClick={openStarterTemplate}
              className="mt-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-[#4A3222] px-4 text-xs font-extrabold text-[#FAF6EE]"
            >
              <Sparkles className="size-3.5" />
              <span>إنشاء قالب متوازن</span>
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {publishedList.map((ev) => {
              const cd = formatEventCountdownAr(ev.startsAt, ev.endsAt);
              const isPaused = ev.status === "paused";
              return (
                <div
                  key={ev.id}
                  className="space-y-3 rounded-[22px] border border-[#C9A27C]/50 bg-[#F7F1E3] p-4"
                >
                  <EventBannerFrame theme={ev.theme} decor={ev.decor} className="px-4 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-full bg-black/35 px-2 py-0.5 text-[10px] font-bold">
                            {isPaused
                              ? "موقوف مؤقتاً"
                              : cd.state === "upcoming"
                                ? "مجدول"
                                : "نشط"}
                          </span>
                          <span className="rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
                            {ev.visibility === "all" ? "مرئي للجميع" : "للمطوّر فقط"}
                          </span>
                        </div>
                        <h2 className="mt-1 truncate font-display text-base font-black">
                          {ev.title}
                        </h2>
                        <p className="text-[11px] font-semibold opacity-90">{cd.text}</p>
                      </div>
                      <img
                        src={getEventRewardAssetSrc(ev.decor.coverAsset)}
                        alt=""
                        className="size-11 shrink-0 object-contain"
                      />
                    </div>
                  </EventBannerFrame>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEdit(ev)}
                      className="inline-flex h-8 items-center gap-1 rounded-full bg-[#4A3222] px-3 text-[11px] font-extrabold text-[#FAF6EE]"
                    >
                      <Pencil className="size-3" />
                      <span>تعديل</span>
                    </button>
                    <Link
                      to={`/events/${encodeURIComponent(ev.id)}`}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#C9A27C]/60 bg-[#FAF6EE] px-3 text-[11px] font-extrabold text-[#4A3222]"
                    >
                      <Eye className="size-3" />
                      <span>فتح</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        void handleQuickStatus(ev, isPaused ? "published" : "paused")
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#C9A27C]/60 bg-[#FAF6EE] px-3 text-[11px] font-extrabold text-[#4A3222]"
                    >
                      {isPaused ? <Play className="size-3" /> : <Pause className="size-3" />}
                      <span>{isPaused ? "تشغيل" : "إيقاف"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setBroadcastDraft({
                          title: ev.title,
                          body: ev.subtitle || `انضم الآن إلى حدث «${ev.title}» وشارك مع الجميع!`,
                          imageDataUrl: ev.decor.bannerImageUrl || "",
                          actionLabel: "الذهاب للحدث",
                          actionUrl: `/events/${ev.id}`,
                        })
                      }
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-[#9E6E46]/55 bg-[#FDF5E3] px-3 text-[11px] font-extrabold text-[#4A3222]"
                      title="نشر إشعار للحدث"
                    >
                      <BellRing className="size-3" />
                      <span>إشعار</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleQuickStatus(ev, "draft")}
                      className="inline-flex h-8 items-center gap-1 rounded-full border border-amber-400/60 bg-amber-50 px-3 text-[11px] font-extrabold text-amber-800"
                      title="إخفاء"
                    >
                      <EyeOff className="size-3" />
                      <span>إخفاء</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(ev)}
                      className="ms-auto grid size-8 place-items-center rounded-full border border-red-300 bg-red-50 text-red-700"
                      title="حذف"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* TAB 3: FULL VISUAL EVENT BUILDER */}
      {tab === "editor" && (
        <div className="space-y-4">
          {/* Sub-switcher: Edit | Live Preview + Starter Template Button */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full border border-[#C9A27C]/45 bg-[#EAE0CE] p-1">
              <button
                type="button"
                onClick={() => setEditorMode("edit")}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-xs font-extrabold transition",
                  editorMode === "edit" ? "bg-[#4A3222] text-[#FAF6EE]" : "text-[#6E5442]",
                )}
              >
                التصميم والإعدادات
              </button>
              <button
                type="button"
                onClick={() => setEditorMode("preview")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition",
                  editorMode === "preview" ? "bg-[#4A3222] text-[#FAF6EE]" : "text-[#6E5442]",
                )}
              >
                <Eye className="size-3.5" />
                <span>معاينة حية</span>
              </button>
            </div>

            <button
              type="button"
              onClick={openStarterTemplate}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[#C99B63]/60 bg-[#FDF1D4] px-3 text-[11px] font-extrabold text-[#6B462B]"
            >
              <Sparkles className="size-3" />
              <span>قالب متوازن</span>
            </button>
          </div>

          {editorMode === "preview" ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#C99B63]/45 bg-[#F5EDE0] p-3">
                <div className="mb-1 flex items-center justify-between text-[11px] font-extrabold text-[#5E3B22]">
                  <span>جرّب تقدّم المستخدم داخل الحدث:</span>
                  <span dir="ltr" className="tabular-nums">{previewSimPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={previewSimPct}
                  onChange={(e) => setPreviewSimPct(Number(e.target.value))}
                  className="w-full accent-[#8D4325]"
                />
              </div>

              <EventDetailView
                event={draft}
                progress={mockPreviewProgress}
                summary={summary}
                previewMode
                previewSimPct={previewSimPct}
              />
            </div>
          ) : (
            <div className="space-y-4">
              {/* 1. Basic Info */}
              <section className="space-y-3 rounded-[22px] border border-[#C9A27C]/45 bg-[#F7F1E3] p-4">
                <h2 className="font-display text-sm font-black">1. الهوية والوصف</h2>
                <input
                  type="text"
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="اسم الحدث (مثال: أسبوع القراءة السريعة)"
                  className="h-10 w-full rounded-xl border border-[#C9A27C]/55 bg-[#FAF6EE] px-3 text-sm font-bold text-[#3B2518] outline-none focus:border-[#4A3222]"
                />
                <textarea
                  rows={2}
                  value={draft.subtitle}
                  onChange={(e) => setDraft({ ...draft, subtitle: e.target.value })}
                  placeholder="وصف مختصر يوضح فكرة الحدث..."
                  className="w-full rounded-xl border border-[#C9A27C]/55 bg-[#FAF6EE] p-3 text-xs font-semibold text-[#3B2518] outline-none focus:border-[#4A3222]"
                />
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#755B4A]">النوع</label>
                    <select
                      value={draft.eventType}
                      onChange={(e) =>
                        setDraft({ ...draft, eventType: e.target.value as EventCategory })
                      }
                      className="h-10 w-full rounded-xl border border-[#C9A27C]/55 bg-[#FAF6EE] px-2.5 text-xs font-bold text-[#3B2518]"
                    >
                      {(Object.keys(EVENT_CATEGORY_META) as EventCategory[]).map((k) => (
                        <option key={k} value={k}>
                          {EVENT_CATEGORY_META[k].labelAr}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#755B4A]">
                      شارة صغيرة أعلى البانر
                    </label>
                    <input
                      type="text"
                      value={draft.decor.badgeText}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          decor: { ...draft.decor, badgeText: e.target.value },
                        })
                      }
                      placeholder="تحدّي خاص"
                      className="h-10 w-full rounded-xl border border-[#C9A27C]/55 bg-[#FAF6EE] px-3 text-xs font-bold text-[#3B2518]"
                    />
                  </div>
                </div>

                <div className="space-y-2 rounded-2xl border border-[#C9A27C]/45 bg-[#FAF6EE] p-3">
                  <label className="block text-[11px] font-extrabold text-[#4A3222]">
                    من يشاهد هذا الحدث عند النشر؟
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "dev_only", label: "للمطوّر فقط" },
                        { id: "all", label: "عام للجميع" },
                        { id: "single_user", label: "مستخدم واحد" },
                      ] as Array<{ id: EventVisibility; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, visibility: opt.id })}
                        className={cn(
                          "h-9 rounded-xl border text-[11px] font-extrabold transition",
                          draft.visibility === opt.id
                            ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                            : "border-[#C9A27C]/45 bg-white text-[#5E3B22]",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {draft.visibility === "single_user" && (
                    <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={draft.targetEmail || ""}
                        onChange={(e) =>
                          setDraft({ ...draft, targetEmail: e.target.value.trim().toLowerCase() })
                        }
                        placeholder="بريد المستخدم (مثال: user@gmail.com)"
                        className="h-9 rounded-xl border border-[#C9A27C]/55 bg-white px-2.5 text-[11px] font-bold outline-none focus:border-[#4A3222]"
                      />
                      <input
                        type="text"
                        dir="ltr"
                        value={draft.targetUserId || ""}
                        onChange={(e) =>
                          setDraft({ ...draft, targetUserId: e.target.value.trim() })
                        }
                        placeholder="أو معرّف المستخدم (UID)"
                        className="h-9 rounded-xl border border-[#C9A27C]/55 bg-white px-2.5 text-[11px] font-bold outline-none focus:border-[#4A3222]"
                      />
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={draft.featured}
                      onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                      className="accent-[#4A3222]"
                    />
                    <span>تمييزه كحدث رئيسي في الأعلى</span>
                  </label>
                </div>
                <p className="rounded-xl border border-[#C9A27C]/35 bg-[#FAF6EE] px-3 py-2 text-[10.5px] font-semibold text-[#755B4A]">
                  تظهر في الشاشة الرئيسية أقصى حد 3 أحداث نشطة فقط، وتُعرض جميع الأحداث وتخصيصاتها داخل صفحة الأحداث.
                </p>
              </section>

              {/* 2. Appearance & Decorative Touches */}
              <section className="space-y-3 rounded-[22px] border border-[#C9A27C]/45 bg-[#F7F1E3] p-4">
                <h2 className="font-display text-sm font-black">2. الشكل واللمسات البصرية</h2>

                {/* Live Mini Banner Preview */}
                <EventBannerFrame theme={draft.theme} decor={draft.decor} className="p-3.5 text-center">
                  <p className="font-display text-base font-black">
                    {draft.title || "معاينة شكل الحدث"}
                  </p>
                </EventBannerFrame>

                {/* Banner Layout Style Picker (6 Distinct Looks) */}
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#755B4A]">
                    نمط تصميم البطاقة
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                    {EVENT_BANNER_STYLE_OPTIONS.map((opt) => {
                      const activeStyle = (draft.decor.bannerStyle || "classic") === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              decor: {
                                ...draft.decor,
                                bannerStyle: opt.id as EventBannerStyle,
                              },
                            })
                          }
                          className={cn(
                            "rounded-xl border px-2 py-2 text-center text-[10.5px] font-extrabold transition",
                            activeStyle
                              ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                              : "border-[#C9A27C]/45 bg-[#FAF6EE] text-[#5E3B22] hover:border-[#4A3222]",
                          )}
                        >
                          {opt.labelAr}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Theme Swatches */}
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#755B4A]">
                    لوحة الألوان الأساسية
                  </label>
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                    {(Object.keys(EVENT_THEME_PALETTES) as EventThemeId[]).map((tid) => {
                      const p = EVENT_THEME_PALETTES[tid];
                      const selected = draft.theme === tid && !draft.decor.customFrom;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() =>
                            setDraft({
                              ...draft,
                              theme: tid,
                              decor: {
                                ...draft.decor,
                                customFrom: "",
                                customTo: "",
                                customAccent: "",
                              },
                            })
                          }
                          className={cn(
                            "flex flex-col items-center gap-1 rounded-xl border p-1.5 transition",
                            selected
                              ? "border-[#4A3222] bg-[#EFE3CC] ring-2 ring-[#4A3222]/30"
                              : "border-[#C9A27C]/40 bg-[#FAF6EE]",
                          )}
                        >
                          <span
                            className="h-6 w-full rounded-lg"
                            style={{
                              backgroundImage: `linear-gradient(135deg, ${p.from}, ${p.via}, ${p.to})`,
                            }}
                          />
                          <span className="truncate text-[9.5px] font-bold text-[#4A3222]">
                            {p.labelAr}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom Gradient Color Pickers */}
                <div className="rounded-xl border border-[#C9A27C]/40 bg-[#FAF6EE] p-2.5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#5E3B22]">
                      ألوان مخصّصة (اختياري)
                    </span>
                    {(draft.decor.customFrom ||
                      draft.decor.customTo ||
                      draft.decor.customAccent) && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            decor: {
                              ...draft.decor,
                              customFrom: "",
                              customTo: "",
                              customAccent: "",
                            },
                          })
                        }
                        className="text-[10px] font-extrabold text-[#8D4325] hover:underline"
                      >
                        إعادة للون الثيم
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {(
                      [
                        {
                          key: "customFrom",
                          label: "بداية التدرّج",
                          fallback: EVENT_THEME_PALETTES[draft.theme].from,
                        },
                        {
                          key: "customTo",
                          label: "نهاية التدرّج",
                          fallback: EVENT_THEME_PALETTES[draft.theme].to,
                        },
                        {
                          key: "customAccent",
                          label: "لون التمييز",
                          fallback: EVENT_THEME_PALETTES[draft.theme].accent,
                        },
                      ] as const
                    ).map((cp) => (
                      <label
                        key={cp.key}
                        className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#C9A27C]/40 bg-white px-2 py-1.5"
                      >
                        <input
                          type="color"
                          value={draft.decor[cp.key] || cp.fallback}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              decor: { ...draft.decor, [cp.key]: e.target.value },
                            })
                          }
                          className="h-5 w-6 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                        />
                        <span className="truncate text-[9.5px] font-bold text-[#4A3222]">
                          {cp.label}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>

                {/* Decor Toggles */}
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { key: "clouds", label: "غيوم دافئة" },
                      { key: "lanterns", label: "فوانيس" },
                      { key: "stars", label: "نجوم لامعة" },
                      { key: "ribbon", label: "إطار زخرفي" },
                      { key: "shimmer", label: "لمعان هادئ" },
                    ] as const
                  ).map((item) => {
                    const on = Boolean(draft.decor[item.key]);
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            decor: { ...draft.decor, [item.key]: !on },
                          })
                        }
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-[11px] font-extrabold transition",
                          on
                            ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                            : "border-[#C9A27C]/50 bg-[#FAF6EE] text-[#6E5442]",
                        )}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Banner Photo from Phone (free size, keeps shimmer!) */}
                <div className="space-y-2 rounded-2xl border border-[#C9A27C]/45 bg-[#FAF6EE] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11.5px] font-extrabold text-[#3B2518]">
                        صورة خلفية الحدث من الهاتف
                      </p>
                      <p className="text-[10px] font-medium text-[#755B4A]">
                        أي حجم أو نسبة صورة — وتبقى اللمعة شغّالة عليها
                      </p>
                    </div>
                    <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#4A3222] px-3.5 text-[11px] font-extrabold text-[#FAF6EE] active:scale-95">
                      {uploadingBanner ? (
                        <LoaderCircle className="size-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="size-3.5" />
                      )}
                      <span>{draft.decor.bannerImageUrl ? "تغيير الصورة" : "رفع صورة"}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (!file) return;
                          setUploadingBanner(true);
                          void compressEventBannerImage(file, 960, 240_000)
                            .then((url) => {
                              setDraft((prev) => ({
                                ...prev,
                                decor: { ...prev.decor, bannerImageUrl: url },
                              }));
                              toast.success("تم رفع صورة الحدث بنجاح");
                            })
                            .catch((err) => {
                              toast.error(err instanceof Error ? err.message : "تعذّر رفع الصورة");
                            })
                            .finally(() => setUploadingBanner(false));
                        }}
                      />
                    </label>
                  </div>
                  {draft.decor.bannerImageUrl && (
                    <div className="relative overflow-hidden rounded-xl border border-[#C99B63]/50">
                      <img
                        src={draft.decor.bannerImageUrl}
                        alt="معاينة صورة الحدث"
                        className="max-h-40 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            decor: { ...prev.decor, bannerImageUrl: "" },
                          }))
                        }
                        aria-label="إزالة صورة الحدث"
                        className="absolute end-2 top-2 grid size-7 place-items-center rounded-full bg-black/65 text-white"
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Cover Asset Picker */}
                <div>
                  <label className="mb-1.5 block text-[11px] font-bold text-[#755B4A]">
                    أيقونة الحدث (تظهر بالبطاقة والوصف)
                  </label>
                  <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                    {EVENT_COVER_ASSET_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        title={opt.labelAr}
                        onClick={() =>
                          setDraft({
                            ...draft,
                            decor: {
                              ...draft.decor,
                              coverAsset: opt.id as EventCoverAssetId,
                            },
                          })
                        }
                        className={cn(
                          "grid aspect-square place-items-center rounded-xl border p-1 transition",
                          draft.decor.coverAsset === opt.id
                            ? "border-[#4A3222] bg-[#EFE3CC] ring-2 ring-[#4A3222]/30"
                            : "border-[#C9A27C]/40 bg-[#FAF6EE]",
                        )}
                      >
                        <img
                          src={getEventRewardAssetSrc(opt.id)}
                          alt={opt.labelAr}
                          className="size-7 object-contain"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </section>

              {/* 3. Schedule */}
              <section className="space-y-3 rounded-[22px] border border-[#C9A27C]/45 bg-[#F7F1E3] p-4">
                <h2 className="font-display text-sm font-black">3. موعد الإطلاق والمدة</h2>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { l: "الآن · يوم", off: 0, dur: 24 },
                    { l: "الآن · 3 أيام", off: 0, dur: 72 },
                    { l: "الآن · أسبوع", off: 0, dur: 168 },
                    { l: "غداً · أسبوع", off: 24, dur: 168 },
                    { l: "الآن · شهر", off: 0, dur: 720 },
                  ].map((p) => (
                    <button
                      key={p.l}
                      type="button"
                      onClick={() => applySchedulePreset(p.off, p.dur)}
                      className="rounded-full border border-[#C9A27C]/60 bg-[#FAF6EE] px-3 py-1.5 text-[11px] font-bold text-[#4A3222] hover:border-[#4A3222]"
                    >
                      {p.l}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#755B4A]">
                      وقت البدء
                    </label>
                    <input
                      type="datetime-local"
                      dir="ltr"
                      value={toDatetimeLocal(draft.startsAt)}
                      onChange={(e) => {
                        const ms = new Date(e.target.value).getTime();
                        if (Number.isFinite(ms)) setDraft({ ...draft, startsAt: ms });
                      }}
                      className="h-10 w-full rounded-xl border border-[#C9A27C]/55 bg-[#FAF6EE] px-2.5 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold text-[#755B4A]">
                      وقت الانتهاء
                    </label>
                    <input
                      type="datetime-local"
                      dir="ltr"
                      value={toDatetimeLocal(draft.endsAt)}
                      onChange={(e) => {
                        const ms = new Date(e.target.value).getTime();
                        if (Number.isFinite(ms)) setDraft({ ...draft, endsAt: ms });
                      }}
                      className="h-10 w-full rounded-xl border border-[#C9A27C]/55 bg-[#FAF6EE] px-2.5 text-xs font-bold"
                    />
                  </div>
                </div>
                <div className="space-y-2 rounded-2xl border border-[#C9A27C]/45 bg-[#FAF6EE] p-3">
                  <label className="block text-[11px] font-extrabold text-[#4A3222]">
                    نمط التكرار وتغيير المهام
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: "once", label: "مرة واحدة" },
                        { id: "daily", label: "يتكرر يومياً" },
                        { id: "weekly_rotating", label: "أسبوعي متجدّد يومياً" },
                      ] as Array<{ id: EventRecurrenceMode; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, recurrence: opt.id })}
                        className={cn(
                          "min-h-[38px] rounded-xl border px-1.5 text-[10.5px] font-extrabold leading-tight transition",
                          (draft.recurrence || "once") === opt.id
                            ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                            : "border-[#C9A27C]/45 bg-white text-[#5E3B22]",
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {(draft.recurrence || "once") === "daily" && (
                    <p className="text-[10px] font-semibold text-[#755B4A]">
                      تُعاد مهام هذا الحدث تلقائياً كل يوم طوال فترة التشغيل.
                    </p>
                  )}
                  {(draft.recurrence || "once") === "weekly_rotating" && (
                    <p className="text-[10px] font-semibold text-[#755B4A]">
                      تتبدّل المهام والجوائز تلقائياً كل يوم (من اليوم 1 حتى اليوم 7). خصّصها بالأسفل!
                    </p>
                  )}
                </div>

                {(draft.recurrence || "once") === "weekly_rotating" && (() => {
                  const schedules: EventDailyDaySchedule[] = Array.from({ length: 7 }, (_, i) => {
                    const dayNum = i + 1;
                    return (
                      draft.dailySchedules?.find((d) => d.dayNumber === dayNum) || {
                        dayNumber: dayNum,
                        title: `مهام اليوم ${dayNum}`,
                        missions: [],
                        bonusReward: { kind: "none", amount: 0 },
                      }
                    );
                  });
                  const currentDay = schedules[Math.max(0, Math.min(6, activeDayTab - 1))];
                  const setDayPatch = (patch: Partial<EventDailyDaySchedule>) => {
                    const next = schedules.map((s) =>
                      s.dayNumber === currentDay.dayNumber ? { ...s, ...patch } : s,
                    );
                    setDraft({ ...draft, dailySchedules: next });
                  };
                  return (
                    <div className="space-y-2.5 rounded-2xl border border-[#D8A559]/60 bg-[#FDF7EA] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-extrabold text-[#5C2D12]">
                          جدول الأيام (1 – 7)
                        </span>
                        <div className="flex flex-wrap gap-1">
                          {[1, 2, 3, 4, 5, 6, 7].map((dNum) => (
                            <button
                              key={dNum}
                              type="button"
                              onClick={() => setActiveDayTab(dNum)}
                              className={cn(
                                "h-7 min-w-[30px] rounded-full border px-2 text-[10.5px] font-extrabold",
                                activeDayTab === dNum
                                  ? "border-[#4A3222] bg-[#4A3222] text-[#FAF6EE]"
                                  : "border-[#C9A27C]/50 bg-white text-[#5E3B22]",
                              )}
                            >
                              {dNum}
                            </button>
                          ))}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={currentDay.title || ""}
                        onChange={(e) => setDayPatch({ title: e.target.value })}
                        placeholder={`عنوان اليوم ${currentDay.dayNumber} (اختياري)`}
                        className="h-9 w-full rounded-xl border border-[#C9A27C]/50 bg-white px-2.5 text-xs font-bold"
                      />
                      <div className="space-y-2">
                        {currentDay.missions.map((dm, dIdx) => (
                          <div
                            key={dm.id}
                            className="grid grid-cols-12 items-center gap-1.5 rounded-xl border border-[#C9A27C]/40 bg-white p-2"
                          >
                            <input
                              type="text"
                              value={dm.title}
                              onChange={(e) => {
                                const nextM = currentDay.missions.map((x, j) =>
                                  j === dIdx ? { ...x, title: e.target.value } : x,
                                );
                                setDayPatch({ missions: nextM });
                              }}
                              placeholder="المهمة"
                              className="col-span-5 h-8 rounded-lg border border-[#C9A27C]/40 px-2 text-[10.5px] font-bold"
                            />
                            <select
                              value={dm.metric}
                              onChange={(e) => {
                                const metric = e.target.value as EventMissionMetric;
                                const opt = EVENT_METRIC_OPTIONS.find((o) => o.id === metric);
                                const nextM = currentDay.missions.map((x, j) =>
                                  j === dIdx
                                    ? { ...x, metric, href: opt?.defaultHref || x.href }
                                    : x,
                                );
                                setDayPatch({ missions: nextM });
                              }}
                              className="col-span-3 h-8 rounded-lg border border-[#C9A27C]/40 px-1 text-[10px] font-bold"
                            >
                              {EVENT_METRIC_OPTIONS.map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.labelAr}
                                </option>
                              ))}
                            </select>
                            <input
                              type="number"
                              min={1}
                              value={dm.target}
                              onChange={(e) => {
                                const nextM = currentDay.missions.map((x, j) =>
                                  j === dIdx
                                    ? { ...x, target: Math.max(1, Number(e.target.value) || 1) }
                                    : x,
                                );
                                setDayPatch({ missions: nextM });
                              }}
                              className="col-span-2 h-8 rounded-lg border border-[#C9A27C]/40 text-center text-[10.5px] font-bold tabular-nums"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setDayPatch({
                                  missions: currentDay.missions.filter((_, j) => j !== dIdx),
                                })
                              }
                              className="col-span-2 grid h-8 place-items-center rounded-lg border border-red-200 bg-red-50 text-red-700"
                            >
                              <Trash2 className="size-3" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            setDayPatch({
                              missions: [
                                ...currentDay.missions,
                                {
                                  id: generateEventId(`d${currentDay.dayNumber}m`),
                                  title: `مهمة اليوم ${currentDay.dayNumber}`,
                                  metric: "words",
                                  target: 5,
                                  points: 20,
                                  bonusReward: { kind: "xp", amount: 25 },
                                  href: "/words",
                                },
                              ],
                            })
                          }
                          className="inline-flex h-8 items-center gap-1 rounded-full border border-[#4A3222]/40 bg-white px-3 text-[10.5px] font-extrabold text-[#4A3222]"
                        >
                          <Plus className="size-3" />
                          <span>إضافة مهمة لليوم {currentDay.dayNumber}</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </section>

              {/* 4. Missions Builder */}
              <section className="space-y-3 rounded-[22px] border border-[#C9A27C]/45 bg-[#F7F1E3] p-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-sm font-black">
                    4. المهام داخل الحدث ({draft.missions.length})
                  </h2>
                  <button
                    type="button"
                    onClick={addMission}
                    className="inline-flex h-8 items-center gap-1 rounded-full bg-[#4A3222] px-3 text-[11px] font-extrabold text-[#FAF6EE]"
                  >
                    <Plus className="size-3.5" />
                    <span>إضافة مهمة</span>
                  </button>
                </div>

                <div className="space-y-2.5">
                  {draft.missions.map((m, idx) => (
                    <div
                      key={m.id}
                      className="space-y-2.5 overflow-hidden rounded-2xl border border-[#C9A27C]/50 bg-[#FAF6EE] p-3"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <input
                          type="text"
                          value={m.title}
                          onChange={(e) => updateMission(idx, { title: e.target.value })}
                          placeholder="عنوان المهمة"
                          className="h-9 min-w-0 flex-1 rounded-xl border border-[#C9A27C]/45 bg-white px-2.5 text-xs font-bold outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => removeMission(idx)}
                          className="grid size-9 shrink-0 place-items-center rounded-xl border border-red-200 bg-red-50 text-red-700 active:scale-95"
                          aria-label="حذف المهمة"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-12 gap-2">
                        <label className="col-span-6 space-y-1">
                          <span className="block text-[10px] font-bold text-[#755B4A]">نوع المهمة</span>
                          <select
                            value={m.metric}
                            onChange={(e) => {
                              const metric = e.target.value as EventMissionMetric;
                              const opt = EVENT_METRIC_OPTIONS.find((o) => o.id === metric);
                              updateMission(idx, {
                                metric,
                                href: opt?.defaultHref || m.href,
                              });
                            }}
                            className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-[11px] font-bold"
                          >
                            {EVENT_METRIC_OPTIONS.map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.labelAr}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="col-span-3 space-y-1">
                          <span className="block text-[10px] font-bold text-[#755B4A]">العدد</span>
                          <input
                            type="number"
                            min={1}
                            value={m.target}
                            onChange={(e) =>
                              updateMission(idx, {
                                target:
                                  e.target.value === ""
                                    ? 1
                                    : Math.max(1, Math.floor(Number(e.target.value) || 1)),
                              })
                            }
                            title="الهدف المطلوب"
                            className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-1.5 text-center text-xs font-bold tabular-nums"
                          />
                        </label>
                        <label className="col-span-3 space-y-1">
                          <span className="block text-[10px] font-bold text-[#755B4A]">النقاط</span>
                          <input
                            type="number"
                            min={0}
                            value={m.points}
                            onChange={(e) =>
                              updateMission(idx, {
                                points:
                                  e.target.value === ""
                                    ? 0
                                    : Math.max(0, Math.floor(Number(e.target.value) || 0)),
                              })
                            }
                            title="نقاط الحدث"
                            placeholder="XP"
                            className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-1.5 text-center text-xs font-bold tabular-nums"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-12 gap-2">
                        <label className="col-span-7 space-y-1">
                          <span className="block text-[10px] font-bold text-[#755B4A]">مكافأة إضافية</span>
                          <select
                            value={m.bonusReward.kind}
                            onChange={(e) => {
                              const kind = e.target.value as EventRewardKind;
                              updateMission(idx, {
                                bonusReward: {
                                  kind,
                                  amount: kind === "none" ? 0 : Math.max(1, m.bonusReward.amount || 1),
                                },
                              });
                            }}
                            className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-[11px] font-bold"
                          >
                            {EVENT_REWARD_OPTIONS.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.labelAr}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="col-span-5 space-y-1">
                          <span className="block text-[10px] font-bold text-[#755B4A]">المسار</span>
                          <select
                            value={m.href}
                            onChange={(e) => updateMission(idx, { href: e.target.value })}
                            className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-[11px] font-bold"
                          >
                            {EVENT_ROUTE_OPTIONS.map((rt) => (
                              <option key={rt.href} value={rt.href}>
                                {rt.labelAr}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* 5. Flexible Milestone Track Editor */}
              <section className="space-y-3 rounded-[22px] border border-[#C9A27C]/45 bg-[#F7F1E3] p-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-sm font-black">
                      5. جوائز مسار التقدم ({draft.milestones.length})
                    </h2>
                    <p className="text-[10.5px] font-medium text-[#755B4A]">
                      حدّد الشرط (نقاط، كلمات، قصص، مراحل، أو مسار) والمكافأة لكل مرحلة
                    </p>
                  </div>
                  {draft.milestones.length < 5 && (
                    <button
                      type="button"
                      onClick={addMilestone}
                      className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-[#4A3222] px-3 text-[11px] font-extrabold text-[#FAF6EE]"
                    >
                      <Plus className="size-3.5" />
                      <span>إضافة</span>
                    </button>
                  )}
                </div>

                <div className="space-y-2.5">
                  {draft.milestones.map((ms, idx) => {
                    const activeMetric: EventMilestoneMetric = ms.metric || "points";
                    const prevRewardOpt = EVENT_REWARD_OPTIONS.find((r) => r.id === ms.reward.kind);
                    return (
                      <div
                        key={ms.id}
                        className="space-y-2.5 overflow-hidden rounded-2xl border border-[#C9A27C]/50 bg-[#FAF6EE] p-3"
                      >
                        <div className="flex min-w-0 items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <img
                              src={getEventRewardAssetSrc(ms.reward.kind)}
                              alt=""
                              className="size-8 shrink-0 object-contain"
                            />
                            <span className="text-xs font-black text-[#3B2518]">
                              المرحلة {idx + 1}
                            </span>
                          </div>
                          {draft.milestones.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removeMilestone(idx)}
                              aria-label="حذف المرحلة"
                              className="grid size-8 shrink-0 place-items-center rounded-xl border border-red-200 bg-red-50 text-red-700 active:scale-95"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </div>

                        <div className="grid grid-cols-12 gap-2">
                          <label className="col-span-7 space-y-1">
                            <span className="block text-[10px] font-bold text-[#755B4A]">
                              نوع الشرط المطلوب
                            </span>
                            <select
                              value={activeMetric}
                              onChange={(e) =>
                                updateMilestone(idx, {
                                  metric: e.target.value as EventMilestoneMetric,
                                })
                              }
                              className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-[11px] font-bold"
                            >
                              <option value="points">نقاط الحدث (XP)</option>
                              {EVENT_METRIC_OPTIONS.map((o) => (
                                <option key={o.id} value={o.id}>
                                  {o.labelAr}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="col-span-5 space-y-1">
                            <span className="block text-[10px] font-bold text-[#755B4A]">
                              العدد المطلوب
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={10000}
                              value={ms.pointsRequired}
                              onChange={(e) =>
                                updateMilestone(idx, {
                                  pointsRequired:
                                    e.target.value === ""
                                      ? 1
                                      : Math.max(1, Math.min(10000, Math.floor(Number(e.target.value) || 1))),
                                })
                              }
                              className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-center text-xs font-bold tabular-nums"
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-12 gap-2">
                          <label className="col-span-8 space-y-1">
                            <span className="block text-[10px] font-bold text-[#755B4A]">
                              الجائزة
                            </span>
                            <select
                              value={ms.reward.kind}
                              onChange={(e) => {
                                const kind = e.target.value as EventRewardKind;
                                const nextOpt = EVENT_REWARD_OPTIONS.find((r) => r.id === kind);
                                const shouldSyncLabel =
                                  !ms.label.trim() ||
                                  ms.label === prevRewardOpt?.shortAr ||
                                  ms.label === prevRewardOpt?.labelAr ||
                                  /^مرحلة\s+\d+$/.test(ms.label.trim());
                                updateMilestone(idx, {
                                  ...(shouldSyncLabel && nextOpt ? { label: nextOpt.shortAr } : {}),
                                  reward: {
                                    kind,
                                    amount: kind === "none" ? 0 : Math.max(1, ms.reward.amount || 1),
                                  },
                                });
                              }}
                              className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-[11px] font-bold"
                            >
                              {EVENT_REWARD_OPTIONS.map((r) => (
                                <option key={r.id} value={r.id}>
                                  {r.labelAr}
                                </option>
                              ))}
                            </select>
                          </label>
                          <label className="col-span-4 space-y-1">
                            <span className="block text-[10px] font-bold text-[#755B4A]">
                              الكمية
                            </span>
                            <input
                              type="number"
                              min={1}
                              max={2000}
                              disabled={ms.reward.kind === "none"}
                              value={ms.reward.amount}
                              onChange={(e) =>
                                updateMilestone(idx, {
                                  reward: {
                                    ...ms.reward,
                                    amount:
                                      e.target.value === ""
                                        ? 1
                                        : Math.max(1, Math.min(2000, Math.floor(Number(e.target.value) || 1))),
                                  },
                                })
                              }
                              className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-center text-xs font-bold tabular-nums disabled:opacity-50"
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-12 gap-2">
                          <label className="col-span-6 space-y-1">
                            <span className="block text-[10px] font-bold text-[#755B4A]">
                              اسم ظاهر للجائزة
                            </span>
                            <input
                              type="text"
                              value={ms.label}
                              onChange={(e) => updateMilestone(idx, { label: e.target.value })}
                              placeholder="مثلاً: مفتاح عادي"
                              className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-2.5 text-[11px] font-bold"
                            />
                          </label>
                          <label className="col-span-6 space-y-1">
                            <span className="block text-[10px] font-bold text-[#755B4A]">
                              مسار مخصّص (اختياري)
                            </span>
                            <select
                              value={ms.targetPath || ""}
                              onChange={(e) => updateMilestone(idx, { targetPath: e.target.value })}
                              className="h-9 w-full min-w-0 rounded-xl border border-[#C9A27C]/45 bg-white px-2 text-[11px] font-bold"
                            >
                              <option value="">بدون تحديد مسار</option>
                              {EVENT_ROUTE_OPTIONS.map((rt) => (
                                <option key={rt.href} value={rt.href}>
                                  {rt.labelAr}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 6. Collective Global Community Challenge (Optional) */}
              {(() => {
                const col = draft.collective ?? {
                  enabled: false,
                  metric: "stories" as EventMissionMetric,
                  globalTarget: 200,
                  minUserContribution: 2,
                  reward: { kind: "chestEpic" as EventRewardKind, amount: 1 },
                };
                const setCol = (patch: Partial<typeof col>) =>
                  setDraft((prev) => ({
                    ...prev,
                    collective: { ...col, ...patch },
                  }));
                return (
                  <section className="space-y-3 rounded-[22px] border border-[#C99B63]/55 bg-[#FDF5E3] p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="grid size-8 place-items-center rounded-xl bg-[#4A3222] text-[#F3C37A]">
                          <Globe2 className="size-4" />
                        </span>
                        <div>
                          <h2 className="font-display text-sm font-black text-[#3B2518]">
                            هدف جماعي عالمي (اختياري)
                          </h2>
                          <p className="text-[10.5px] font-medium text-[#755B4A]">
                            مجموع إنجازات جميع المستخدمين مع حد أدنى للمشاركة
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setCol({ enabled: !col.enabled })}
                        className={cn(
                          "rounded-full px-3 py-1 text-[11px] font-extrabold transition",
                          col.enabled
                            ? "bg-[#3E7B58] text-white"
                            : "border border-[#C9A27C]/60 bg-white text-[#6E5442]",
                        )}
                      >
                        {col.enabled ? "مفعّل ✓" : "تفعيل"}
                      </button>
                    </div>

                    {col.enabled && (
                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        <label className="space-y-1">
                          <span className="block text-[10.5px] font-bold text-[#6E5442]">
                            نوع الهدف
                          </span>
                          <select
                            value={col.metric}
                            onChange={(e) =>
                              setCol({ metric: e.target.value as EventMissionMetric })
                            }
                            className="h-9 w-full rounded-lg border border-[#C9A27C]/50 bg-white px-2 text-[11px] font-bold"
                          >
                            {EVENT_METRIC_OPTIONS.map((opt) => (
                              <option key={opt.id} value={opt.id}>
                                {opt.labelAr}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-1">
                          <span className="block text-[10.5px] font-bold text-[#6E5442]">
                            الهدف العالمي الكلّي
                          </span>
                          <input
                            type="number"
                            min={1}
                            max={1000000}
                            value={col.globalTarget}
                            onChange={(e) =>
                              setCol({
                                globalTarget: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="h-9 w-full rounded-lg border border-[#C9A27C]/50 bg-white px-2 text-center text-xs font-bold tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="block text-[10.5px] font-bold text-[#6E5442]">
                            الحد الأدنى للمستخدم
                          </span>
                          <input
                            type="number"
                            min={0}
                            max={100000}
                            value={col.minUserContribution}
                            onChange={(e) =>
                              setCol({
                                minUserContribution: Math.max(0, Number(e.target.value) || 0),
                              })
                            }
                            className="h-9 w-full rounded-lg border border-[#C9A27C]/50 bg-white px-2 text-center text-xs font-bold tabular-nums"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="block text-[10.5px] font-bold text-[#6E5442]">
                            جائزة الهدف
                          </span>
                          <select
                            value={col.reward.kind}
                            onChange={(e) => {
                              const kind = e.target.value as EventRewardKind;
                              setCol({
                                reward: {
                                  kind,
                                  amount: kind === "none" ? 0 : Math.max(1, col.reward.amount || 1),
                                },
                              });
                            }}
                            className="h-9 w-full rounded-lg border border-[#C9A27C]/50 bg-white px-2 text-[11px] font-bold"
                          >
                            {EVENT_REWARD_OPTIONS.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.labelAr}
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>
                    )}
                  </section>
                );
              })()}
            </div>
          )}

          {/* Bottom Save / Publish Actions */}
          <div className="sticky bottom-20 z-20 flex flex-wrap gap-2 rounded-2xl border border-[#C99B63]/55 bg-[#FAF6EE]/95 p-2.5 shadow-lg backdrop-blur-xs">
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave("draft")}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#9E6E46]/50 bg-[#EFE3CC] px-4 text-xs font-extrabold text-[#3B2518] active:scale-95"
            >
              <Save className="size-4" />
              <span>حفظ كمسودة</span>
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave("published")}
              className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4A3222] px-4 text-xs font-extrabold text-[#FAF6EE] active:scale-95"
            >
              {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
              <span>{draft.visibility === "all" ? "نشر للجميع" : "تشغيل (للمطوّر فقط)"}</span>
            </button>
          </div>
        </div>
      )}

      {broadcastDraft && (
        <AdminBroadcastSheet
          initialDraft={broadcastDraft}
          onClose={() => setBroadcastDraft(null)}
        />
      )}
    </main>
  );
}
