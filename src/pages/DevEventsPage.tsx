import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Copy,
  Eye,
  FileEdit,
  Gift,
  LoaderCircle,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Save,
  Send,
  Shield,
  Sparkles,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import { useAuth } from "../lib/auth";
import { isDeveloperAdmin } from "../lib/communityStories";
import {
  refreshCustomCosmeticsFromServer,
  type CustomCompanionItem,
} from "../lib/companionAppearance";
import {
  deleteAdminEventApi,
  fetchEventsFeed,
  saveAdminEventApi,
  type AppEventMetric,
  type AppEventStatus,
  type AppEventType,
  type ClientAppEvent,
} from "../lib/eventsClient";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { cn } from "../lib/utils";

const TYPE_OPTIONS: Array<{ id: AppEventType; label: string; accentClass: string }> = [
  { id: "daily", label: "يومي", accentClass: "text-sky-500 border-sky-500/30 bg-sky-500/10" },
  { id: "weekly", label: "أسبوعي", accentClass: "text-emerald-500 border-emerald-500/30 bg-emerald-500/10" },
  { id: "monthly", label: "شهري", accentClass: "text-indigo-500 border-indigo-500/30 bg-indigo-500/10" },
  { id: "public", label: "عام", accentClass: "text-violet-500 border-violet-500/30 bg-violet-500/10" },
  { id: "coop", label: "تعاوني", accentClass: "text-amber-500 border-amber-500/30 bg-amber-500/10" },
  { id: "goal", label: "هدف", accentClass: "text-teal-500 border-teal-500/30 bg-teal-500/10" },
  { id: "personal", label: "شخصي", accentClass: "text-rose-500 border-rose-500/30 bg-rose-500/10" },
];

const METRIC_OPTIONS: Array<{ id: AppEventMetric; label: string; unit: string }> = [
  { id: "tasks", label: "مهام مكتملة", unit: "مهمة" },
  { id: "xp", label: "نقاط XP", unit: "XP" },
  { id: "words", label: "كلمات متعلّمة", unit: "كلمة" },
  { id: "reviews", label: "مراجعات ذكية", unit: "مراجعة" },
  { id: "stories", label: "قصص ومشاهد", unit: "قصة" },
  { id: "streak", label: "أيام سلسلة", unit: "يوم" },
  { id: "checkin", label: "تسجيل مشاركة", unit: "مشاركة" },
];

function toDatetimeLocal(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function formatCountdownPreview(startsAt: number, endsAt: number): string {
  const diff = endsAt - Math.max(Date.now(), startsAt);
  if (diff <= 0) return "انتهى الوقت";
  const mins = Math.floor(diff / 60_000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) return `متبقي ${days}ي ${hours % 24}س`;
  if (hours > 0) return `متبقي ${hours}س ${mins % 60}د`;
  return `متبقي ${Math.max(1, mins)} دقيقة`;
}

function formatSavedTime(ts: number): string {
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

function getStatus(ev: ClientAppEvent): AppEventStatus {
  if (ev.status === "draft" || ev.status === "published" || ev.status === "paused") {
    return ev.status;
  }
  return ev.active ? "published" : "paused";
}

interface EventFormState {
  id?: string;
  sourceStatus: AppEventStatus;
  hasPendingDraft: boolean;
  titleAr: string;
  descriptionAr: string;
  eventType: AppEventType;
  metric: AppEventMetric;
  targetCount: number;
  startsAtInput: string;
  endsAtInput: string;
  coopGoal: string;
  targetUserId: string;
  rewardXp: number;
  rewardNormalKeys: number;
  rewardGoldenKeys: number;
  rewardCosmeticId: string;
  rewardBadgeTitleAr: string;
  devNotesAr: string;
  lastSavedAt?: number;
}

function emptyForm(): EventFormState {
  const now = Date.now();
  return {
    sourceStatus: "draft",
    hasPendingDraft: false,
    titleAr: "",
    descriptionAr: "",
    eventType: "weekly",
    metric: "tasks",
    targetCount: 5,
    startsAtInput: toDatetimeLocal(now),
    endsAtInput: toDatetimeLocal(now + 7 * 24 * 60 * 60 * 1000),
    coopGoal: "",
    targetUserId: "",
    rewardXp: 300,
    rewardNormalKeys: 2,
    rewardGoldenKeys: 0,
    rewardCosmeticId: "",
    rewardBadgeTitleAr: "",
    devNotesAr: "",
  };
}

function formFromEvent(ev: ClientAppEvent, preferPendingDraft = true): EventFormState {
  const status = getStatus(ev);
  const src = preferPendingDraft && ev.pendingDraft ? ev.pendingDraft : ev;
  return {
    id: ev.id,
    sourceStatus: status,
    hasPendingDraft: Boolean(ev.pendingDraft),
    titleAr: src.titleAr,
    descriptionAr: src.descriptionAr,
    eventType: src.eventType,
    metric: src.metric,
    targetCount: src.targetCount,
    startsAtInput: toDatetimeLocal(src.startsAt),
    endsAtInput: toDatetimeLocal(src.endsAt),
    coopGoal: src.coopGoal ? String(src.coopGoal) : "",
    targetUserId: src.targetUserId ?? "",
    rewardXp: src.reward.xp ?? 0,
    rewardNormalKeys: src.reward.normalKeys ?? 0,
    rewardGoldenKeys: src.reward.goldenKeys ?? 0,
    rewardCosmeticId: src.reward.cosmeticId ?? "",
    rewardBadgeTitleAr: src.reward.badgeTitleAr ?? "",
    devNotesAr: src.devNotesAr ?? "",
    lastSavedAt: ev.pendingDraft?.savedAt ?? ev.updatedAt,
  };
}

interface PreviewCardData {
  titleAr: string;
  descriptionAr: string;
  eventType: AppEventType;
  metric: AppEventMetric;
  targetCount: number;
  startsAt: number;
  endsAt: number;
  coopGoal?: number;
  reward: {
    xp?: number;
    normalKeys?: number;
    goldenKeys?: number;
    cosmeticId?: string;
    badgeTitleAr?: string;
  };
  statusLabel: string;
}

function EventUserPreviewCard({
  data,
  cosmetics,
}: {
  data: PreviewCardData;
  cosmetics: CustomCompanionItem[];
}) {
  const [simPct, setSimPct] = useState(40);
  const [simClaimed, setSimClaimed] = useState(false);

  const typeMeta = TYPE_OPTIONS.find((t) => t.id === data.eventType) ?? TYPE_OPTIONS[3];
  const metricMeta = METRIC_OPTIONS.find((m) => m.id === data.metric) ?? METRIC_OPTIONS[0];
  const target =
    data.eventType === "coop" && data.coopGoal ? Math.max(5, data.coopGoal) : Math.max(1, data.targetCount);
  const simVal = Math.round((simPct / 100) * target);
  const reached = simVal >= target;
  const canCheckin = data.metric === "checkin" || data.eventType === "coop";
  const cosmeticName = data.reward.cosmeticId
    ? cosmetics.find((c) => c.id === data.reward.cosmeticId)?.titleAr
    : undefined;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-bold text-amber-700 dark:text-amber-300">
        <span className="inline-flex items-center gap-1.5">
          <Eye className="size-3.5" />
          <span>{data.statusLabel}</span>
        </span>
        <span className="opacity-80">كما سيظهر للمستخدم تماماً</span>
      </div>

      {/* Exact User-Facing Event Card */}
      <article className="surface rounded-2xl p-4 shadow-sm">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  "rounded-lg border px-2 py-0.5 text-[10px] font-extrabold",
                  typeMeta.accentClass,
                )}
              >
                {typeMeta.label}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted-foreground tabular-nums">
                <Clock className="size-3" />
                {formatCountdownPreview(data.startsAt, data.endsAt)}
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
                <Users className="size-3" />
                12
              </span>
            </div>
            <h2 className="mt-1.5 text-sm font-extrabold text-foreground sm:text-base">
              {data.titleAr.trim() || "عنوان الفعالية يظهر هنا"}
            </h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
              {data.descriptionAr.trim() || "وصف الفعالية وتفاصيل التحدي تظهر هنا للمستخدم..."}
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
            <span className="text-muted-foreground">
              {Math.min(simVal, target).toLocaleString("en")} / {target.toLocaleString("en")}{" "}
              {metricMeta.unit}
            </span>
            <span className="text-primary tabular-nums">{simPct}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-all",
                reached ? "bg-emerald-500" : "bg-primary",
              )}
              style={{ width: `${simPct}%` }}
            />
          </div>
        </div>

        {/* Rewards + Simulated Actions */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
            {data.reward.xp ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-1 text-primary">
                <img src={REWARD_ASSETS.xpBadge} alt="" className="size-3.5 object-contain" />+{data.reward.xp} XP
              </span>
            ) : null}
            {data.reward.normalKeys ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 text-amber-600 dark:text-amber-300">
                <img src={REWARD_ASSETS.keyNormal} alt="" className="size-3.5 object-contain" />+{data.reward.normalKeys} مفتاح
              </span>
            ) : null}
            {data.reward.goldenKeys ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-yellow-500/15 px-2 py-1 text-yellow-600 dark:text-yellow-300">
                <img src={REWARD_ASSETS.keyGolden} alt="" className="size-3.5 object-contain" />+{data.reward.goldenKeys} ذهبي
              </span>
            ) : null}
            {data.reward.badgeTitleAr ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-foreground">
                <Award className="size-3 text-primary" />
                {data.reward.badgeTitleAr}
              </span>
            ) : null}
            {cosmeticName ? (
              <span className="inline-flex items-center gap-1 rounded-lg bg-violet-500/10 px-2 py-1 text-violet-600 dark:text-violet-300">
                <Sparkles className="size-3" />
                {cosmeticName}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            {canCheckin && !simClaimed && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setSimPct((p) => Math.min(100, p + 25))}
                className="h-8 rounded-xl px-3 text-xs font-bold"
              >
                سجّل مشاركتك
              </Button>
            )}
            {simClaimed ? (
              <button
                type="button"
                onClick={() => setSimClaimed(false)}
                className="inline-flex h-8 items-center gap-1 rounded-xl bg-emerald-500/15 px-3 text-xs font-extrabold text-emerald-600 dark:text-emerald-300"
              >
                <Check className="size-3.5" />
                تم الاستلام
              </button>
            ) : (
              <Button
                type="button"
                size="sm"
                disabled={!reached}
                onClick={() => setSimClaimed(true)}
                className="h-8 rounded-xl px-3.5 text-xs font-extrabold"
              >
                <Gift className="size-3.5" />
                <span>{reached ? "استلام الجائزة" : "أكمل الهدف"}</span>
              </Button>
            )}
          </div>
        </div>
      </article>

      {/* Interactive Progress Simulator */}
      <div className="surface rounded-xl p-3">
        <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-muted-foreground">
          <span>جرّب تقدّم المستخدم في المعاينة:</span>
          <span className="text-foreground tabular-nums">{simPct}%</span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={simPct}
          onChange={(e) => {
            setSimPct(Number(e.target.value));
            if (Number(e.target.value) < 100) setSimClaimed(false);
          }}
          className="w-full accent-primary"
        />
      </div>
    </div>
  );
}

export function DevEventsPage() {
  const { user } = useAuth();
  const isDev = isDeveloperAdmin(user);

  const [tab, setTab] = useState<"drafts" | "published" | "editor">("drafts");
  const [editorView, setEditorView] = useState<"edit" | "preview">("edit");
  const [events, setEvents] = useState<ClientAppEvent[]>([]);
  const [cosmetics, setCosmetics] = useState<CustomCompanionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<EventFormState>(() => emptyForm());

  // Safe 2-step publish confirmation state (no accidental publish on 1 tap!)
  const [confirmPublishEditor, setConfirmPublishEditor] = useState(false);
  const [resetTimerOnPublish, setResetTimerOnPublish] = useState(true);
  const [confirmPublishListId, setConfirmPublishListId] = useState<string | null>(null);
  const [previewModalEvent, setPreviewModalEvent] = useState<ClientAppEvent | null>(null);

  const loadAll = useCallback(async () => {
    if (!isDev) return;
    setLoading(true);
    try {
      const [feed, items] = await Promise.all([
        fetchEventsFeed(user, true),
        refreshCustomCosmeticsFromServer(false),
      ]);
      setEvents(feed.events);
      setCosmetics(items);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحميل الأحداث.");
    } finally {
      setLoading(false);
    }
  }, [isDev, user]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const draftEvents = useMemo(
    () => events.filter((ev) => getStatus(ev) === "draft" || Boolean(ev.pendingDraft)),
    [events],
  );

  const publishedEvents = useMemo(
    () => events.filter((ev) => getStatus(ev) !== "draft"),
    [events],
  );

  if (!isDev) {
    return (
      <main className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-5 text-center">
        <Shield className="size-10 text-muted-foreground/40" />
        <p className="mt-3 text-sm font-bold">هذه الصفحة حصرية لمطوّر التطبيق.</p>
        <Button asChild className="mt-4 rounded-xl">
          <Link to="/">العودة</Link>
        </Button>
      </main>
    );
  }

  const applyDuration = (hours: number) => {
    const now = Date.now();
    setForm((prev) => ({
      ...prev,
      startsAtInput: toDatetimeLocal(now),
      endsAtInput: toDatetimeLocal(now + hours * 3_600_000),
    }));
  };

  const openNewDraft = () => {
    setForm(emptyForm());
    setEditorView("edit");
    setConfirmPublishEditor(false);
    setTab("editor");
  };

  const openEditorForEvent = (ev: ClientAppEvent) => {
    setForm(formFromEvent(ev, true));
    setEditorView("edit");
    setConfirmPublishEditor(false);
    setTab("editor");
  };

  const duplicateAsDraft = (ev: ClientAppEvent) => {
    const base = formFromEvent(ev, true);
    setForm({
      ...base,
      id: undefined,
      sourceStatus: "draft",
      hasPendingDraft: false,
      titleAr: `${base.titleAr} (نسخة)`,
      lastSavedAt: undefined,
    });
    setEditorView("edit");
    setConfirmPublishEditor(false);
    setTab("editor");
    toast.info("تم فتح نسخة مسودة جديدة — احفظها متى أردت.");
  };

  const buildPayloadFromForm = (saveMode: "draft" | "publish") => ({
    saveMode,
    resetTimerFromNow: saveMode === "publish" ? resetTimerOnPublish : false,
    titleAr: form.titleAr.trim(),
    descriptionAr: form.descriptionAr.trim() || "أكمل الهدف واستلم الجائزة!",
    eventType: form.eventType,
    metric: form.metric,
    targetCount: Math.max(1, Number(form.targetCount) || 1),
    startsAt: new Date(form.startsAtInput).getTime() || Date.now(),
    endsAt: new Date(form.endsAtInput).getTime() || Date.now() + 86_400_000,
    coopGoal: form.eventType === "coop" ? Math.max(5, Number(form.coopGoal) || 100) : undefined,
    targetUserId: form.eventType === "personal" ? form.targetUserId.trim() || undefined : undefined,
    devNotesAr: form.devNotesAr.trim(),
    reward: {
      xp: form.rewardXp > 0 ? form.rewardXp : undefined,
      normalKeys: form.rewardNormalKeys > 0 ? form.rewardNormalKeys : undefined,
      goldenKeys: form.rewardGoldenKeys > 0 ? form.rewardGoldenKeys : undefined,
      cosmeticId: form.rewardCosmeticId || undefined,
      badgeTitleAr: form.rewardBadgeTitleAr.trim() || undefined,
    },
  });

  const handleSaveDraft = async () => {
    if (form.titleAr.trim().length < 2) {
      toast.error("اكتب عنواناً مبدئياً للحدث قبل الحفظ.");
      return;
    }
    setSaving(true);
    try {
      const saved = await saveAdminEventApi(user, buildPayloadFromForm("draft"), form.id);
      setForm(formFromEvent(saved, true));
      setConfirmPublishEditor(false);
      await loadAll();
      toast.success(
        getStatus(saved) === "draft"
          ? "تم الحفظ كمسودة (مخفية تماماً عن المستخدمين)."
          : "تم حفظ التعديلات كمسودة بدون تعديل النسخة المنشورة للمستخدمين!",
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حفظ المسودة.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublishFromEditor = async () => {
    if (form.titleAr.trim().length < 2) {
      toast.error("اكتب عنوان الفعالية أولاً.");
      return;
    }
    setSaving(true);
    try {
      await saveAdminEventApi(user, buildPayloadFromForm("publish"), form.id);
      setConfirmPublishEditor(false);
      setForm(emptyForm());
      setTab("published");
      await loadAll();
      toast.success("تم نشر الفعالية للمستخدمين بنجاح!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر نشر الفعالية.");
    } finally {
      setSaving(false);
    }
  };

  const handlePublishFromList = async (ev: ClientAppEvent, resetTimer: boolean) => {
    setSaving(true);
    try {
      await saveAdminEventApi(
        user,
        { saveMode: "publish", resetTimerFromNow: resetTimer },
        ev.id,
      );
      setConfirmPublishListId(null);
      await loadAll();
      toast.success("تم نشر الحدث وتحديثه للمستخدمين!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر النشر.");
    } finally {
      setSaving(false);
    }
  };

  const currentEditorPreviewData: PreviewCardData = {
    titleAr: form.titleAr,
    descriptionAr: form.descriptionAr,
    eventType: form.eventType,
    metric: form.metric,
    targetCount: Math.max(1, Number(form.targetCount) || 1),
    startsAt: new Date(form.startsAtInput).getTime() || Date.now(),
    endsAt: new Date(form.endsAtInput).getTime() || Date.now() + 7 * 86_400_000,
    coopGoal: form.eventType === "coop" ? Math.max(5, Number(form.coopGoal) || 100) : undefined,
    reward: {
      xp: form.rewardXp > 0 ? form.rewardXp : undefined,
      normalKeys: form.rewardNormalKeys > 0 ? form.rewardNormalKeys : undefined,
      goldenKeys: form.rewardGoldenKeys > 0 ? form.rewardGoldenKeys : undefined,
      cosmeticId: form.rewardCosmeticId || undefined,
      badgeTitleAr: form.rewardBadgeTitleAr.trim() || undefined,
    },
    statusLabel:
      form.sourceStatus === "draft"
        ? "معاينة مسودة — غير منشور للمستخدمين"
        : "معاينة التعديلات قبل نشرها للمستخدمين",
  };

  return (
    <main className="mx-auto min-h-screen max-w-xl px-4 pb-24 pt-5 sm:px-5">
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <Link
            to="/events"
            aria-label="رجوع لصفحة الأحداث"
            className="surface grid size-10 shrink-0 place-items-center rounded-xl text-foreground transition hover:bg-muted/60"
          >
            <ArrowRight className="size-4" />
          </Link>
          <div>
            <h1 className="text-lg font-extrabold text-foreground">إدارة الأحداث</h1>
            <p className="text-[11px] text-muted-foreground">
              ابنِ براحتك كمسودة · عاين · انشر فقط عندما تجهز
            </p>
          </div>
        </div>
        <Link
          to="/events"
          className="surface inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-primary hover:border-primary/40"
        >
          <Eye className="size-3.5" />
          <span>صفحة المستخدمين</span>
        </Link>
      </header>

      {/* Clean 3-Tab Switcher */}
      <div className="surface mb-4 grid grid-cols-3 gap-1 rounded-2xl p-1">
        <button
          type="button"
          onClick={() => setTab("drafts")}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition",
            tab === "drafts" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
          )}
        >
          <FileEdit className="size-3.5" />
          <span>المسودات ({draftEvents.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab("published")}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition",
            tab === "published" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
          )}
        >
          <Send className="size-3.5" />
          <span>المنشورة ({publishedEvents.length})</span>
        </button>
        <button
          type="button"
          onClick={openNewDraft}
          className={cn(
            "inline-flex h-10 items-center justify-center gap-1 rounded-xl text-xs font-extrabold transition",
            tab === "editor" ? "bg-primary text-primary-foreground" : "text-muted-foreground",
          )}
        >
          <Plus className="size-3.5" />
          <span>{form.id && tab === "editor" ? "تحرير" : "مسودة جديدة"}</span>
        </button>
      </div>

      {/* TAB 1: DRAFTS & STAGED UNPUBLISHED EDITS */}
      {tab === "drafts" && (
        loading ? (
          <div className="surface flex items-center justify-center gap-2 rounded-2xl p-10 text-sm text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin text-primary" />
            <span>جارٍ التحميل...</span>
          </div>
        ) : draftEvents.length === 0 ? (
          <div className="surface rounded-2xl p-8 text-center">
            <FileEdit className="mx-auto size-9 text-muted-foreground/40" />
            <p className="mt-2 text-sm font-extrabold">لا توجد مسودات قيد العمل حالياً</p>
            <p className="mt-1 text-xs text-muted-foreground">
              ابدأ ببناء حدث جديد واحفظه كمسودة لتكمله على راحتك خلال أيام أو أسبوع كامل قبل النشر.
            </p>
            <Button onClick={openNewDraft} className="mt-4 rounded-xl font-extrabold">
              <Plus className="size-4" />
              <span>إنشاء مسودة جديدة</span>
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            {draftEvents.map((ev) => {
              const status = getStatus(ev);
              const isStagedEditOnLive = status !== "draft" && Boolean(ev.pendingDraft);
              const display = ev.pendingDraft ?? ev;
              const isConfirming = confirmPublishListId === ev.id;

              return (
                <div key={ev.id} className="surface rounded-2xl p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[10px] font-extrabold",
                            isStagedEditOnLive
                              ? "bg-sky-500/15 text-sky-600 dark:text-sky-300"
                              : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                          )}
                        >
                          {isStagedEditOnLive
                            ? "تعديلات محفوظة (غير منشورة)"
                            : "مسودة · مخفية عن المستخدمين"}
                        </span>
                        <span className="text-[10px] text-muted-foreground">
                          آخر حفظ: {formatSavedTime(ev.pendingDraft?.savedAt ?? ev.updatedAt)}
                        </span>
                      </div>
                      <h2 className="mt-1.5 truncate text-sm font-extrabold text-foreground">
                        {display.titleAr}
                      </h2>
                      <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                        {display.descriptionAr}
                      </p>
                      {display.devNotesAr && (
                        <p className="mt-1.5 rounded-lg bg-muted/60 px-2.5 py-1.5 text-[11px] text-muted-foreground">
                          ملاحظة لك: {display.devNotesAr}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Action Row */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => openEditorForEvent(ev)}
                      className="h-8 rounded-xl px-3 text-xs font-bold"
                    >
                      <Pencil className="size-3.5" />
                      <span>إكمال العمل</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewModalEvent(ev)}
                      className="h-8 rounded-xl px-3 text-xs font-bold"
                    >
                      <Eye className="size-3.5" />
                      <span>معاينة</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      onClick={() =>
                        setConfirmPublishListId(isConfirming ? null : ev.id)
                      }
                      className="h-8 rounded-xl px-3 text-xs font-extrabold"
                    >
                      <Send className="size-3.5" />
                      <span>{isStagedEditOnLive ? "نشر التعديلات" : "نشر"}</span>
                    </Button>

                    {isStagedEditOnLive ? (
                      <button
                        type="button"
                        title="إلغاء مسودة التعديلات"
                        onClick={async () => {
                          await saveAdminEventApi(user, { saveMode: "discard_draft" }, ev.id);
                          await loadAll();
                          toast.success("تم مسح مسودة التعديلات والإبقاء على النسخة المنشورة.");
                        }}
                        className="mr-auto grid size-8 place-items-center rounded-xl border border-border bg-secondary text-muted-foreground hover:text-foreground"
                      >
                        <RotateCcw className="size-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        aria-label="حذف المسودة"
                        onClick={async () => {
                          await deleteAdminEventApi(user, ev.id);
                          await loadAll();
                          toast.success("تم حذف المسودة.");
                        }}
                        className="mr-auto grid size-8 place-items-center rounded-xl border border-destructive/30 bg-destructive/10 text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Safe 2-Step Inline Publish Confirmation */}
                  {isConfirming && (
                    <div className="rounded-xl border border-primary/30 bg-primary/5 p-3 space-y-2.5">
                      <p className="text-xs font-extrabold text-foreground">
                        هل تريد نشر «{display.titleAr}» الآن ليظهر لجميع المستخدمين؟
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          disabled={saving}
                          onClick={() => void handlePublishFromList(ev, !isStagedEditOnLive)}
                          className="h-8 rounded-xl px-3.5 text-xs font-extrabold"
                        >
                          {saving ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
                          <span>نعم، انشر الآن</span>
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmPublishListId(null)}
                          className="h-8 rounded-xl px-3 text-xs font-bold"
                        >
                          إلغاء
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )
      )}

      {/* TAB 2: PUBLISHED & PAUSED EVENTS */}
      {tab === "published" && (
        loading ? (
          <div className="surface flex items-center justify-center gap-2 rounded-2xl p-10 text-sm text-muted-foreground">
            <LoaderCircle className="size-5 animate-spin text-primary" />
            <span>جارٍ التحميل...</span>
          </div>
        ) : publishedEvents.length === 0 ? (
          <div className="surface rounded-2xl p-8 text-center">
            <p className="text-sm font-bold">لا توجد أحداث منشورة حالياً</p>
            <Button onClick={openNewDraft} className="mt-3 rounded-xl font-bold">
              إنشاء مسودة حدث
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {publishedEvents.map((ev) => {
              const status = getStatus(ev);
              const isLive = status === "published" && ev.active;
              return (
                <div key={ev.id} className="surface rounded-2xl p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="truncate text-sm font-extrabold text-foreground">
                          {ev.titleAr}
                        </span>
                        <span
                          className={cn(
                            "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                            isLive
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300"
                              : "bg-muted text-muted-foreground",
                          )}
                        >
                          {isLive ? "منشور" : "متوقف"}
                        </span>
                        {ev.pendingDraft && (
                          <span className="rounded-md bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold text-sky-600 dark:text-sky-300">
                            لديه تعديل مسودة
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {TYPE_OPTIONS.find((t) => t.id === ev.eventType)?.label} · الهدف:{" "}
                        {ev.targetCount} · {ev.participantsCount} مشارك
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => openEditorForEvent(ev)}
                      className="h-8 rounded-xl px-2.5 text-[11px] font-bold"
                    >
                      <Pencil className="size-3" />
                      <span>تعديل آمن</span>
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setPreviewModalEvent(ev)}
                      className="h-8 rounded-xl px-2.5 text-[11px] font-bold"
                    >
                      <Eye className="size-3" />
                      <span>معاينة</span>
                    </Button>
                    <button
                      type="button"
                      title="نسخ كمسودة جديدة"
                      onClick={() => duplicateAsDraft(ev)}
                      className="grid size-8 place-items-center rounded-xl border border-border bg-secondary text-foreground"
                    >
                      <Copy className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      title={isLive ? "إيقاف مؤقت" : "إعادة التفعيل"}
                      onClick={async () => {
                        await saveAdminEventApi(
                          user,
                          { saveMode: isLive ? "pause" : "resume" },
                          ev.id,
                        );
                        await loadAll();
                        toast.success(isLive ? "تم الإيقاف المؤقت." : "تم التفعيل.");
                      }}
                      className="grid size-8 place-items-center rounded-xl border border-border bg-secondary text-foreground"
                    >
                      {isLive ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                    </button>
                    <button
                      type="button"
                      title="سحب إلى المسودات (إخفاء عن المستخدمين)"
                      onClick={async () => {
                        await saveAdminEventApi(user, { saveMode: "unpublish" }, ev.id);
                        await loadAll();
                        toast.success("تم سحب الحدث إلى المسودات وإخفاؤه عن المستخدمين.");
                      }}
                      className="grid size-8 place-items-center rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    >
                      <FileEdit className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="حذف"
                      onClick={async () => {
                        await deleteAdminEventApi(user, ev.id);
                        await loadAll();
                        toast.success("تم حذف الفعالية.");
                      }}
                      className="mr-auto grid size-8 place-items-center rounded-xl border border-destructive/30 bg-destructive/10 text-destructive"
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

      {/* TAB 3: EVENT BUILDER + LIVE PREVIEW */}
      {tab === "editor" && (
        <div className="space-y-3">
          {/* Edit vs Live Preview Sub-Switcher */}
          <div className="flex items-center justify-between gap-2">
            <div className="surface inline-flex rounded-xl p-1">
              <button
                type="button"
                onClick={() => setEditorView("edit")}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-xs font-extrabold transition",
                  editorView === "edit"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground",
                )}
              >
                تحرير التفاصيل
              </button>
              <button
                type="button"
                onClick={() => setEditorView("preview")}
                className={cn(
                  "inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-extrabold transition",
                  editorView === "preview"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground",
                )}
              >
                <Eye className="size-3.5" />
                <span>معاينة الحدث</span>
              </button>
            </div>

            {form.lastSavedAt && (
              <span className="text-[11px] font-semibold text-muted-foreground">
                محفوظ: {formatSavedTime(form.lastSavedAt)}
              </span>
            )}
          </div>

          {editorView === "preview" ? (
            <div className="space-y-4">
              <EventUserPreviewCard data={currentEditorPreviewData} cosmetics={cosmetics} />

              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setEditorView("edit")}
                  className="h-10 flex-1 rounded-xl text-xs font-extrabold"
                >
                  <Pencil className="size-3.5" />
                  <span>رجوع للتعديل</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => void handleSaveDraft()}
                  className="h-10 flex-1 rounded-xl text-xs font-extrabold"
                >
                  <Save className="size-3.5" />
                  <span>حفظ كمسودة</span>
                </Button>
              </div>
            </div>
          ) : (
            <div className="surface space-y-4 rounded-2xl p-4 sm:p-5">
              {/* Status safety banner */}
              <div className="rounded-xl border border-border bg-muted/40 px-3 py-2 text-[11px] font-semibold text-muted-foreground">
                {form.sourceStatus === "draft"
                  ? "الوضع الآمن: كل حفظ هنا يبقى مسودة خاصة بك فقط ولن يظهر للمستخدمين إلا عند الضغط على «نشر للمستخدمين»."
                  : "تعديل آمن لحدث منشور: الضغط على «حفظ كمسودة» يحفظ تعديلاتك جانباً دون تغيير ما يراه المستخدمون حالياً."}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">عنوان الفعالية</label>
                <input
                  type="text"
                  value={form.titleAr}
                  onChange={(e) => setForm({ ...form, titleAr: e.target.value })}
                  placeholder="مثال: تحدّي نهاية الأسبوع"
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">وصف قصير للمستخدمين</label>
                <textarea
                  rows={2}
                  value={form.descriptionAr}
                  onChange={(e) => setForm({ ...form, descriptionAr: e.target.value })}
                  placeholder="أكمل 5 دروس لتحصل على الجائزة..."
                  className="w-full rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">النوع</label>
                  <select
                    value={form.eventType}
                    onChange={(e) =>
                      setForm({ ...form, eventType: e.target.value as AppEventType })
                    }
                    className="h-10 w-full rounded-xl border border-border bg-background px-2.5 text-xs font-bold outline-none"
                  >
                    {TYPE_OPTIONS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">المهمة المطلوبة</label>
                  <select
                    value={form.metric}
                    onChange={(e) =>
                      setForm({ ...form, metric: e.target.value as AppEventMetric })
                    }
                    className="h-10 w-full rounded-xl border border-border bg-background px-2.5 text-xs font-bold outline-none"
                  >
                    {METRIC_OPTIONS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold">الرقم المطلوب</label>
                  <input
                    type="number"
                    min={1}
                    value={form.targetCount}
                    onChange={(e) => setForm({ ...form, targetCount: Number(e.target.value) })}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">مدة سريعة</label>
                  <div className="flex gap-1">
                    {[
                      { h: 24, l: "يوم" },
                      { h: 72, l: "٣أيام" },
                      { h: 168, l: "أسبوع" },
                      { h: 720, l: "شهر" },
                    ].map((d) => (
                      <button
                        key={d.h}
                        type="button"
                        onClick={() => applyDuration(d.h)}
                        className="h-10 flex-1 rounded-xl border border-border bg-secondary text-[11px] font-bold hover:border-primary/40"
                      >
                        {d.l}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-muted-foreground">
                    تاريخ البدء
                  </label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    value={form.startsAtInput}
                    onChange={(e) => setForm({ ...form, startsAtInput: e.target.value })}
                    className="h-9 w-full rounded-xl border border-border bg-background px-2 text-[11px]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold text-muted-foreground">
                    تاريخ الانتهاء
                  </label>
                  <input
                    type="datetime-local"
                    dir="ltr"
                    value={form.endsAtInput}
                    onChange={(e) => setForm({ ...form, endsAtInput: e.target.value })}
                    className="h-9 w-full rounded-xl border border-border bg-background px-2 text-[11px]"
                  />
                </div>
              </div>

              {form.eventType === "coop" && (
                <div>
                  <label className="mb-1 block text-xs font-bold">هدف المجتمع التعاوني</label>
                  <input
                    type="number"
                    min={5}
                    value={form.coopGoal}
                    onChange={(e) => setForm({ ...form, coopGoal: e.target.value })}
                    placeholder="مثال: 100"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm"
                  />
                </div>
              )}

              {form.eventType === "personal" && (
                <div>
                  <label className="mb-1 block text-xs font-bold">معرّف المستخدم (UID)</label>
                  <input
                    type="text"
                    dir="ltr"
                    value={form.targetUserId}
                    onChange={(e) => setForm({ ...form, targetUserId: e.target.value })}
                    placeholder="uid..."
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs"
                  />
                </div>
              )}

              {/* Rewards */}
              <div className="space-y-2.5 rounded-xl border border-border bg-background/50 p-3">
                <p className="text-xs font-extrabold text-foreground">الجوائز</p>
                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">XP</label>
                    <input
                      type="number"
                      min={0}
                      value={form.rewardXp}
                      onChange={(e) => setForm({ ...form, rewardXp: Number(e.target.value) })}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">مفاتيح</label>
                    <input
                      type="number"
                      min={0}
                      value={form.rewardNormalKeys}
                      onChange={(e) =>
                        setForm({ ...form, rewardNormalKeys: Number(e.target.value) })
                      }
                      className="h-9 w-full rounded-lg border border-border bg-background px-2 text-xs tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-muted-foreground">ذهبية</label>
                    <input
                      type="number"
                      min={0}
                      value={form.rewardGoldenKeys}
                      onChange={(e) =>
                        setForm({ ...form, rewardGoldenKeys: Number(e.target.value) })
                      }
                      className="h-9 w-full rounded-lg border border-border bg-background px-2 text-xs tabular-nums"
                    />
                  </div>
                </div>
                <input
                  type="text"
                  value={form.rewardBadgeTitleAr}
                  onChange={(e) => setForm({ ...form, rewardBadgeTitleAr: e.target.value })}
                  placeholder="اسم وسام/لقب الجائزة (اختياري)"
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
                />
                {cosmetics.length > 0 && (
                  <select
                    value={form.rewardCosmeticId}
                    onChange={(e) => setForm({ ...form, rewardCosmeticId: e.target.value })}
                    className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
                  >
                    <option value="">بدون إكسسوار مخصّص لـ ني/نا</option>
                    {cosmetics.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.titleAr}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Private Developer Notes */}
              <div>
                <label className="mb-1 block text-xs font-bold text-muted-foreground">
                  ملاحظاتك الخاصة أثناء البناء (لا تظهر للمستخدمين أبداً)
                </label>
                <textarea
                  rows={2}
                  value={form.devNotesAr}
                  onChange={(e) => setForm({ ...form, devNotesAr: e.target.value })}
                  placeholder="أفكار، توقيت الإطلاق، تعديلات لاحقة..."
                  className="w-full rounded-xl border border-dashed border-border bg-background/60 p-2.5 text-xs outline-none focus:border-primary"
                />
              </div>

              {/* Safe Save Draft + Preview + Explicit 2-Step Publish */}
              <div className="space-y-2.5 pt-1">
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleSaveDraft()}
                    className="h-11 rounded-xl text-xs font-extrabold"
                  >
                    {saving ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
                    <span>حفظ كمسودة (بدون نشر)</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditorView("preview")}
                    className="h-11 rounded-xl text-xs font-extrabold"
                  >
                    <Eye className="size-4" />
                    <span>معاينة للمستخدم</span>
                  </Button>
                </div>

                {!confirmPublishEditor ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={saving}
                    onClick={() => setConfirmPublishEditor(true)}
                    className="h-10 w-full rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-xs font-extrabold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
                  >
                    <Send className="size-3.5" />
                    <span>
                      {form.sourceStatus === "draft"
                        ? "جاهز؟ نشر الحدث للمستخدمين"
                        : "نشر التعديلات للمستخدمين"}
                    </span>
                  </Button>
                ) : (
                  <div className="space-y-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3">
                    <p className="text-xs font-extrabold text-foreground">
                      تأكيد النشر: سيظهر هذا الحدث مباشرة لجميع المستخدمين في صفحة الأحداث.
                    </p>
                    <label className="flex items-center gap-2 text-[11px] font-bold text-muted-foreground">
                      <input
                        type="checkbox"
                        checked={resetTimerOnPublish}
                        onChange={(e) => setResetTimerOnPublish(e.target.checked)}
                        className="size-4 rounded accent-primary"
                      />
                      <span>بدء عدّاد مدة الحدث من لحظة النشر الآن</span>
                    </label>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        disabled={saving}
                        onClick={() => void handlePublishFromEditor()}
                        className="h-9 flex-1 rounded-xl bg-emerald-600 text-xs font-extrabold text-white hover:bg-emerald-700"
                      >
                        {saving ? <LoaderCircle className="size-3.5 animate-spin" /> : null}
                        <span>تأكيد النشر الآن</span>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={() => setConfirmPublishEditor(false)}
                        className="h-9 rounded-xl px-4 text-xs font-bold"
                      >
                        إلغاء
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Preview Modal from Drafts/Published Lists */}
      {previewModalEvent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          onClick={() => setPreviewModalEvent(null)}
        >
          <div
            className="surface max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl p-4 sm:p-5 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold">معاينة الحدث قبل النشر</h3>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setPreviewModalEvent(null)}
                className="grid size-8 place-items-center rounded-xl bg-muted text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>
            {(() => {
              const src = previewModalEvent.pendingDraft ?? previewModalEvent;
              const status = getStatus(previewModalEvent);
              return (
                <EventUserPreviewCard
                  cosmetics={cosmetics}
                  data={{
                    titleAr: src.titleAr,
                    descriptionAr: src.descriptionAr,
                    eventType: src.eventType,
                    metric: src.metric,
                    targetCount: src.targetCount,
                    startsAt: src.startsAt,
                    endsAt: src.endsAt,
                    coopGoal: src.coopGoal,
                    reward: src.reward,
                    statusLabel:
                      status === "draft"
                        ? "مسودة — مخفية عن المستخدمين"
                        : previewModalEvent.pendingDraft
                          ? "معاينة التعديلات المحفوظة (لم تُنشر بعد)"
                          : "النسخة المنشورة حالياً للمستخدمين",
                  }}
                />
              );
            })()}
            <div className="flex gap-2 pt-1">
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const target = previewModalEvent;
                  setPreviewModalEvent(null);
                  openEditorForEvent(target);
                }}
                className="h-10 flex-1 rounded-xl text-xs font-extrabold"
              >
                <Pencil className="size-3.5" />
                <span>تعديل في المسودة</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setPreviewModalEvent(null)}
                className="h-10 rounded-xl px-5 text-xs font-bold"
              >
                إغلاق
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
