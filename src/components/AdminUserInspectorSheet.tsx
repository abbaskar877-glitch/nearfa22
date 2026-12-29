import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Ban,
  BarChart3,
  BookOpen,
  ChevronRight,
  Clock,
  Copy,
  Crown,
  Flame,
  Gift,
  Globe,
  LoaderCircle,
  Lock,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trophy,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchAdminTotalUsersCount,
  fetchAdminUsersDirectory,
  inspectUserAccountAdmin,
  saveUserOverrideAdmin,
  type AdminInspectedUser,
  type AdminUserDirectoryItem,
} from "../lib/adminUserInspector";
import { useAuth } from "../lib/auth";
import { syncCloudProgressNow } from "../lib/cloudSync";
import { isDeveloperAdmin } from "../lib/communityStories";
import { sendDirectMessageToUserAdmin } from "../lib/developerChat";
import {
  GIFTABLE_COSMETICS,
  sendDeveloperGiftAdmin,
  type GiftCosmeticGroup,
  type GiftProPlan,
} from "../lib/developerGifts";
import { FEATURE_UNLOCK_RULES } from "../lib/levelUnlocks";
import { banAuthorAndCleanupAdmin, unbanAuthorAdmin } from "../lib/moderationAdmin";
import { getLangInfo } from "../lib/prefs";
import { computeDeterministicHandle } from "../lib/userHandle";
import {
  formatLeaderboardHours,
  STUDY_CATEGORY_LABELS,
  type StudyCategoryKey,
} from "../lib/realStudyTracker";
import {
  formatSubscriptionExpiryAr,
  formatSubscriptionPlanAr,
  grantSubscriptionAdmin,
  isSubscriptionActive,
  revokeSubscriptionAdmin,
} from "../lib/subscriptions";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";
import { UserAvatar } from "./UserAvatar";

function formatRelativeDate(ts: number): string {
  if (!ts || ts <= 0) return "غير متوفر";
  try {
    return new Date(ts).toLocaleString("ar-IQ", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "غير متوفر";
  }
}

export function AdminUserInspectorSheet({
  initialUserId,
  initialHint,
  onClose,
}: {
  initialUserId?: string | null;
  initialHint?: { displayName?: string; avatarUrl?: string; accountType?: "google" | "quick" };
  onClose: () => void;
}) {
  const [directory, setDirectory] = useState<AdminUserDirectoryItem[]>([]);
  const [totalRegisteredCount, setTotalRegisteredCount] = useState<number | null>(null);
  const [loadingDir, setLoadingDir] = useState(!initialUserId);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterMode, setFilterMode] = useState<"all" | "pro" | "active">("all");

  const [selectedUserId, setSelectedUserId] = useState<string | null>(initialUserId ?? null);
  const [selectedHint, setSelectedHint] = useState(initialHint);
  const [inspected, setInspected] = useState<AdminInspectedUser | null>(null);
  const [loadingInspect, setLoadingInspect] = useState(Boolean(initialUserId));
  const [inspectError, setInspectError] = useState<string | null>(null);

  const { user } = useAuth();
  const isPrimaryDev = isDeveloperAdmin(user);

  const [actionPanel, setActionPanel] = useState<"pro" | "ban" | "gift" | "access" | "message" | null>(null);
  const [proPlan, setProPlan] = useState<"monthly" | "yearly" | "lifetime">("monthly");
  const [banReason, setBanReason] = useState("مخالفة معايير التطبيق أو إساءة الاستخدام.");
  const [giftXp, setGiftXp] = useState("250");
  const [giftProPlan, setGiftProPlan] = useState<GiftProPlan>("none");
  const [giftCosmeticIds, setGiftCosmeticIds] = useState<string[]>([]);
  const [giftCosmeticTab, setGiftCosmeticTab] = useState<GiftCosmeticGroup>("hats");
  const [giftTitle, setGiftTitle] = useState("هدية خاصة من المطوّر");
  const [giftMessage, setGiftMessage] = useState("");
  const [directMsgText, setDirectMsgText] = useState("");
  const [lightboxImage, setLightboxImage] = useState<{ src: string; title: string } | null>(null);
  const [overrideLevelInput, setOverrideLevelInput] = useState("");
  const [unlockAllInput, setUnlockAllInput] = useState(false);
  const [unlockedFeaturesInput, setUnlockedFeaturesInput] = useState<string[]>([]);
  const [actionBusy, setActionBusy] = useState(false);

  const [syncingNow, setSyncingNow] = useState(false);

  const loadDirectory = useCallback(async (forceRefresh = false) => {
    setLoadingDir(true);
    try {
      const [items, totalCount] = await Promise.allSettled([
        fetchAdminUsersDirectory(forceRefresh),
        fetchAdminTotalUsersCount(),
      ]);
      if (items.status === "fulfilled") {
        setDirectory(items.value);
        const total = totalCount.status === "fulfilled" ? totalCount.value : null;
        setTotalRegisteredCount(Math.max(total ?? 0, items.value.length));
      } else {
        toast.error(
          items.reason instanceof Error ? items.reason.message : "تعذّر تحميل قائمة الحسابات",
        );
      }
    } finally {
      setLoadingDir(false);
    }
  }, []);

  const handleDeveloperManualSync = async () => {
    if (syncingNow) return;
    setSyncingNow(true);
    try {
      await syncCloudProgressNow("manual");
      if (selectedUserId) {
        await loadInspectedUser(selectedUserId, selectedHint, true);
      } else {
        await loadDirectory(true);
      }
      toast.success("تمت مزامنة أرقام المهام والحسابات بنجاح.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّرت المزامنة الآن.");
    } finally {
      setSyncingNow(false);
    }
  };

  const loadInspectedUser = useCallback(
    async (
      uid: string,
      hint?: { displayName?: string; avatarUrl?: string; accountType?: "google" | "quick" },
      forceRefresh = false,
    ) => {
      setLoadingInspect(true);
      setInspectError(null);
      try {
        const data = await inspectUserAccountAdmin(uid, hint, forceRefresh);
        setInspected(data);
        setOverrideLevelInput(data.overrideLevel ? String(data.overrideLevel) : "");
        setUnlockAllInput(Boolean(data.unlockAllFeatures));
        setUnlockedFeaturesInput(Array.isArray(data.unlockedFeatures) ? data.unlockedFeatures : []);
      } catch (err) {
        setInspectError(
          err instanceof Error ? err.message : "تعذّر تحميل إحصائيات هذا الحساب حالياً",
        );
      } finally {
        setLoadingInspect(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!initialUserId) {
      void loadDirectory();
    }
  }, [initialUserId, loadDirectory]);

  useEffect(() => {
    setActionPanel(null);
    setGiftXp("250");
    setGiftProPlan("none");
    setGiftTitle("هدية خاصة من المطوّر");
    setGiftMessage("");
    setDirectMsgText("");
    setLightboxImage(null);
    if (selectedUserId) {
      void loadInspectedUser(selectedUserId, selectedHint);
    } else {
      setInspected(null);
    }
  }, [selectedUserId, selectedHint, loadInspectedUser]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const qNoAt = q.startsWith("@") ? q.slice(1) : q;
    return directory.filter((u) => {
      if (filterMode === "pro" && !u.isPro) return false;
      if (filterMode === "active" && u.todayStudySeconds <= 0) return false;
      if (!q) return true;
      const handle = (u.handle || "").toLowerCase();
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.userId.toLowerCase().includes(q) ||
        u.activeLang.toLowerCase().includes(q) ||
        handle.includes(q) ||
        (qNoAt.length >= 2 && handle.includes(qNoAt))
      );
    });
  }, [directory, searchQuery, filterMode]);

  const canDirectLookup = useMemo(() => {
    const q = searchQuery.trim();
    return /^[a-zA-Z0-9_-]{8,128}$/.test(q) && !directory.some((u) => u.userId === q);
  }, [searchQuery, directory]);

  const handleGrantPro = async () => {
    if (!inspected || actionBusy) return;
    setActionBusy(true);
    try {
      await grantSubscriptionAdmin({
        userId: inspected.userId,
        plan: proPlan,
        userName: inspected.displayName,
        note: "تفعيل من فحص الحساب",
      });
      setActionPanel(null);
      toast.success(`تم تفعيل اشتراك Pro لحساب «${inspected.displayName}»`);
      await loadInspectedUser(inspected.userId, selectedHint);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تفعيل الاشتراك");
    } finally {
      setActionBusy(false);
    }
  };

  const handleRevokePro = async () => {
    if (!inspected || actionBusy) return;
    setActionBusy(true);
    try {
      await revokeSubscriptionAdmin(inspected.userId);
      toast.success("تم إلغاء اشتراك Pro لهذا الحساب");
      await loadInspectedUser(inspected.userId, selectedHint);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إلغاء الاشتراك");
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleBan = async () => {
    if (!inspected || actionBusy) return;
    setActionBusy(true);
    try {
      if (inspected.isBanned) {
        await unbanAuthorAdmin(inspected.userId);
        toast.success(`تم فك الحظر عن «${inspected.displayName}»`);
      } else {
        await banAuthorAndCleanupAdmin({
          authorId: inspected.userId,
          authorName: inspected.displayName,
          reason: banReason,
          removeStories: false,
        });
        toast.success(`تم حظر «${inspected.displayName}» من النشر والمراسلة`);
      }
      setActionPanel(null);
      await loadInspectedUser(inspected.userId, selectedHint);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تحديث حالة الحظر");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSendGift = async () => {
    if (!inspected || actionBusy || !isPrimaryDev) return;
    const parsedXp = Math.max(0, Math.min(50000, Math.floor(Number(giftXp) || 0)));
    if (parsedXp <= 0 && giftProPlan === "none" && giftCosmeticIds.length === 0) {
      toast.error("أدخل نقاط XP أو اختر اشتراك Pro أو شكلاً للهدية.");
      return;
    }
    setActionBusy(true);
    try {
      await sendDeveloperGiftAdmin({
        targetUserId: inspected.userId,
        targetName: inspected.displayName,
        targetDisplayLabel: inspected.displayName,
        bonusXp: parsedXp,
        proPlan: giftProPlan,
        cosmeticIds: giftCosmeticIds,
        title: giftTitle.trim() || "هدية خاصة من المطوّر",
        message: giftMessage.trim(),
      });
      setActionPanel(null);
      setGiftMessage("");
      setGiftCosmeticIds([]);
      toast.success(`تم إرسال الهدية إلى «${inspected.displayName}»`);
      if (giftProPlan !== "none") {
        await loadInspectedUser(inspected.userId, selectedHint);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إرسال الهدية حالياً.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSendDirectMessage = async () => {
    if (!inspected || actionBusy || !isPrimaryDev) return;
    const clean = directMsgText.trim();
    if (!clean) {
      toast.error("اكتب نص الرسالة أولاً.");
      return;
    }
    setActionBusy(true);
    try {
      await sendDirectMessageToUserAdmin({
        targetUserId: inspected.userId,
        targetName: inspected.displayName,
        targetAvatar: inspected.avatarUrl,
        targetLang: inspected.activeLang,
        accountType: inspected.accountType,
        text: clean,
      });
      setDirectMsgText("");
      setActionPanel(null);
      toast.success(`تم إرسال رسالتك إلى «${inspected.displayName}»`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إرسال الرسالة حالياً.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleSaveOverrides = async () => {
    if (!inspected || actionBusy || !isPrimaryDev) return;
    const trimmed = overrideLevelInput.trim();
    let parsedLevel: number | null = null;
    if (trimmed !== "") {
      const n = Math.floor(Number(trimmed));
      if (!Number.isFinite(n) || n < 1 || n > 50) {
        toast.error("أدخل مستوى صحيح بين 1 و 50، أو اتركه فارغاً للمستوى الحقيقي.");
        return;
      }
      parsedLevel = n;
    }
    setActionBusy(true);
    try {
      await saveUserOverrideAdmin({
        userId: inspected.userId,
        overrideLevel: parsedLevel,
        unlockAllFeatures: unlockAllInput,
        unlockedFeatures: unlockedFeaturesInput,
      });
      toast.success(`تم تحديث مستوى ومميزات «${inspected.displayName}» بنجاح`);
      setActionPanel(null);
      await loadInspectedUser(inspected.userId, selectedHint);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر حفظ الصلاحيات حالياً.");
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetOverrides = async () => {
    if (!inspected || actionBusy || !isPrimaryDev) return;
    setActionBusy(true);
    try {
      await saveUserOverrideAdmin({
        userId: inspected.userId,
        overrideLevel: null,
        unlockAllFeatures: false,
        unlockedFeatures: [],
      });
      setOverrideLevelInput("");
      setUnlockAllInput(false);
      setUnlockedFeaturesInput([]);
      toast.success("تمت إعادة صلاحيات ومستوى الحساب للوضع الطبيعي");
      setActionPanel(null);
      await loadInspectedUser(inspected.userId, selectedHint);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إعادة الضبط.");
    } finally {
      setActionBusy(false);
    }
  };

  const isProNow = isSubscriptionActive(inspected?.subscription ?? null);
  const activeLangInfo = getLangInfo(inspected?.activeLang || "en");

  const breakdownItems: Array<{ key: StudyCategoryKey; seconds: number }> = inspected
    ? (["lessons", "stories", "vocab", "specialties", "appUsage"] as StudyCategoryKey[])
        .map((key) => ({ key, seconds: inspected.todayBreakdown[key] || 0 }))
        .filter((x) => x.seconds > 0)
        .sort((a, b) => b.seconds - a.seconds)
    : [];
  const maxBreakdownSec = Math.max(1, ...breakdownItems.map((b) => b.seconds));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="فحص حسابات وتقدّم المتعلمين"
      className="fixed inset-0 z-[55] flex items-stretch justify-center bg-background/80 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex h-[100dvh] w-full max-w-md animate-rise flex-col overflow-hidden sm:h-[calc(100dvh-2rem)] sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
      >
        {!selectedUserId ? (
          <>
            {/* Directory Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-primary/12 text-primary">
                  <Users className="size-5" />
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-base font-bold">حسابات المتعلّمين</h2>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-bold text-primary">
                      <ShieldCheck className="size-3" /> المطوّر
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground tabular-nums">
                    {totalRegisteredCount !== null
                      ? `الإجمالي الكلي: ${totalRegisteredCount.toLocaleString("en-US")} · المعروض: ${directory.length.toLocaleString("en-US")}`
                      : `${directory.length} حساب · عرض التقدّم والإحصائيات بدون البريد`}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={loadingDir || syncingNow}
                  onClick={() => void handleDeveloperManualSync()}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-primary px-2.5 text-[11px] font-bold text-primary-foreground transition active:scale-95 disabled:opacity-60"
                >
                  <RefreshCw className={cn("size-3.5", (loadingDir || syncingNow) && "animate-spin")} />
                  <span>مزامنة الآن</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق"
                  className="grid size-9 place-items-center rounded-full bg-muted transition active:scale-95"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Privacy Notice */}
            <div className="mx-4 mt-3 flex shrink-0 items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
              <Lock className="size-3.5 shrink-0" />
              <span>الخصوصية محمية: يظهر التقدّم والإحصائيات فقط، والبريد الإلكتروني مخفي تماماً.</span>
            </div>

            {/* Search & Filters */}
            <div className="shrink-0 space-y-2 border-b border-border/50 px-4 py-3">
              <div className="flex items-center gap-2 rounded-xl bg-muted px-3">
                <Search className="size-4 text-muted-foreground" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث بالاسم أو المعرّف (@handle) أو UID..."
                  className="h-10 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="مسح البحث"
                    className="grid size-7 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                  >
                    <X className="size-3.5" />
                  </button>
                )}
              </div>

              {canDirectLookup && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setSelectedHint(undefined);
                    setSelectedUserId(searchQuery.trim());
                  }}
                  className="h-9 w-full rounded-xl text-xs"
                >
                  <BarChart3 className="ml-1.5 size-3.5" />
                  فحص الحساب ذي المعرّف: {searchQuery.trim().slice(0, 22)}
                </Button>
              )}

              <div className="flex gap-1.5">
                {(
                  [
                    { id: "all", label: `الكل (${directory.length})` },
                    { id: "active", label: "نشط اليوم" },
                    { id: "pro", label: "مشتركو Pro" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterMode(tab.id)}
                    className={cn(
                      "h-7.5 rounded-lg px-2.5 text-[11px] font-semibold transition",
                      filterMode === tab.id
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "bg-muted/70 text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Users List */}
            <div className="flex-1 overflow-y-auto px-3 py-2.5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              {loadingDir ? (
                <div className="grid h-48 place-items-center text-muted-foreground">
                  <LoaderCircle className="size-6 animate-spin text-primary" />
                </div>
              ) : filteredUsers.length === 0 ? (
                <div className="py-14 text-center text-xs text-muted-foreground">
                  لا توجد حسابات مطابقة حالياً. يمكنك لصق معرّف أي حساب في خانة البحث لفحصه مباشرة.
                </div>
              ) : (
                <ul className="space-y-1.5">
                  {filteredUsers.map((u) => {
                    const langInfo = getLangInfo(u.activeLang);
                    return (
                      <li key={u.userId}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedHint({
                              displayName: u.displayName,
                              avatarUrl: u.avatarUrl,
                              accountType: u.accountType,
                            });
                            setSelectedUserId(u.userId);
                          }}
                          className="flex w-full items-center gap-3 rounded-2xl border border-border/60 bg-background/60 px-3 py-2.5 text-right transition hover:bg-muted/50 active:scale-[0.99]"
                        >
                          <UserAvatar
                            src={u.avatarUrl}
                            name={u.displayName}
                            className="size-10 shrink-0"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-1.5">
                                <span className="truncate text-sm font-bold">{u.displayName}</span>
                                <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                                  {u.accountType === "google" ? "Google" : "سريع"}
                                </span>
                                {u.isPro && (
                                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                                    <Crown className="size-2.5" /> Pro
                                  </span>
                                )}
                                {u.isBanned && (
                                  <span className="shrink-0 rounded-md bg-destructive/15 px-1.5 py-0.5 text-[10px] font-bold text-destructive">
                                    محظور
                                  </span>
                                )}
                              </div>
                              <span className="shrink-0 text-xs">{langInfo.flag}</span>
                            </div>
                            {u.handle && (
                              <p dir="ltr" className="truncate text-left font-mono text-[10.5px] text-primary/85">
                                {u.handle}
                              </p>
                            )}
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground tabular-nums">
                              <span className="font-semibold text-foreground">
                                Lv {u.overrideLevel ? Math.max(u.level, u.overrideLevel) : u.level}
                              </span>
                              <span>·</span>
                              <span>{u.xp.toLocaleString("en-US")} XP</span>
                              <span>·</span>
                              <span>{u.completedStages} مرحلة</span>
                              {u.dailyCheckInStreak > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="font-medium text-amber-600 dark:text-amber-400">
                                    دخول يومي: {u.dailyCheckInStreak}
                                  </span>
                                </>
                              )}
                              {u.unlockAllFeatures && (
                                <>
                                  <span>·</span>
                                  <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                    مفتوح الكل
                                  </span>
                                </>
                              )}
                              {u.todayStudySeconds > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="font-medium text-primary">
                                    اليوم: {formatLeaderboardHours(u.todayStudySeconds)}
                                  </span>
                                </>
                              )}
                              {u.nirPassPoints > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="font-semibold text-amber-700 dark:text-amber-300">
                                    باس {u.nirPassTier}/30 ({u.nirPassPoints.toLocaleString("en-US")})
                                  </span>
                                </>
                              )}
                              {u.goalsTodayXp > 0 && (
                                <>
                                  <span>·</span>
                                  <span className="font-medium text-emerald-700 dark:text-emerald-400">
                                    مهام اليوم: {u.goalsTodayXp} XP
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>
        ) : (
          <>
            {/* Inspected User Detail Header */}
            <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-3 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
              <div className="flex min-w-0 items-center gap-2">
                {!initialUserId && (
                  <button
                    type="button"
                    onClick={() => setSelectedUserId(null)}
                    aria-label="الرجوع لقائمة الحسابات"
                    className="grid size-9 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95"
                  >
                    <ChevronRight className="size-4" />
                  </button>
                )}
                <UserAvatar
                  src={inspected?.avatarUrl ?? selectedHint?.avatarUrl}
                  name={inspected?.displayName ?? selectedHint?.displayName ?? "متعلّم"}
                  className="size-10 shrink-0"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="truncate text-sm font-bold">
                      {inspected?.displayName ?? selectedHint?.displayName ?? "متعلّم nearfa"}
                    </h2>
                    {isProNow && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                        <Crown className="size-2.5" /> Pro
                      </span>
                    )}
                  </div>
                  <p dir="ltr" className="truncate text-left font-mono text-[10px] text-primary/85">
                    {computeDeterministicHandle(
                      selectedUserId,
                      inspected?.displayName ?? selectedHint?.displayName,
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(selectedUserId);
                      toast.success("تم نسخ معرّف الحساب");
                    }}
                    className="inline-flex max-w-full items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground"
                    dir="ltr"
                  >
                    <span className="truncate">{selectedUserId}</span>
                    <Copy className="size-2.5 shrink-0" />
                  </button>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={loadingInspect || syncingNow}
                  onClick={() => void handleDeveloperManualSync()}
                  className="inline-flex h-9 items-center gap-1 rounded-full bg-primary px-2.5 text-[11px] font-bold text-primary-foreground transition active:scale-95 disabled:opacity-60"
                >
                  <RefreshCw className={cn("size-3.5", (loadingInspect || syncingNow) && "animate-spin")} />
                  <span>مزامنة</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="إغلاق"
                  className="grid size-9 place-items-center rounded-full bg-muted transition active:scale-95"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Inspected Body */}
            <div className="flex-1 overflow-y-auto px-4 py-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              {/* Privacy Shield Banner */}
              <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-[11px] text-emerald-700 dark:text-emerald-300">
                <span className="flex items-center gap-1.5 font-medium">
                  <Lock className="size-3.5 shrink-0" />
                  <span>البريد الإلكتروني محمي ومخفي تماماً</span>
                </span>
                <span className="shrink-0 rounded-md bg-background/70 px-1.5 py-0.5 text-[10px] font-semibold text-foreground">
                  {(inspected?.accountType ?? selectedHint?.accountType) === "google"
                    ? "حساب Google"
                    : "حساب سريع"}
                </span>
              </div>

              {loadingInspect && !inspected ? (
                <div className="grid h-56 place-items-center text-muted-foreground">
                  <LoaderCircle className="size-6 animate-spin text-primary" />
                </div>
              ) : inspectError ? (
                <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 text-center text-xs text-destructive">
                  {inspectError}
                </div>
              ) : inspected ? (
                <div className="space-y-3.5">
                  {/* Profile-style Hero: Large Cover Banner + Large Circular Avatar */}
                  <div className="overflow-hidden rounded-2xl border border-border/70 bg-background/80 shadow-xs">
                    <button
                      type="button"
                      disabled={!inspected.coverSrc}
                      onClick={() =>
                        inspected.coverSrc &&
                        setLightboxImage({
                          src: inspected.coverSrc,
                          title: `غلاف ${inspected.displayName}`,
                        })
                      }
                      className={cn(
                        "relative block h-32 w-full overflow-hidden sm:h-36",
                        inspected.coverSrc
                          ? "cursor-zoom-in bg-muted"
                          : "cursor-default bg-gradient-to-br from-[#4A3222] via-[#6E4930] to-[#9E6E46]",
                      )}
                    >
                      {inspected.coverSrc ? (
                        <img
                          src={inspected.coverSrc}
                          alt={`غلاف ${inspected.displayName}`}
                          className="size-full object-cover"
                        />
                      ) : (
                        <div className="flex size-full items-center justify-center text-[11px] font-medium text-[#FAF6EE]/75">
                          لا يوجد غلاف مخصّص
                        </div>
                      )}
                      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/45 to-transparent" />
                    </button>

                    <div className="relative px-3.5 pb-3.5">
                      <div className="-mt-11 flex items-end justify-between gap-3">
                        <button
                          type="button"
                          disabled={!inspected.avatarUrl}
                          onClick={() =>
                            inspected.avatarUrl &&
                            setLightboxImage({
                              src: inspected.avatarUrl,
                              title: `صورة ${inspected.displayName}`,
                            })
                          }
                          aria-label="عرض صورة الحساب بالحجم الكامل"
                          className={cn(
                            "relative size-22 shrink-0 overflow-hidden rounded-full border-4 border-background bg-muted shadow-md sm:size-24",
                            inspected.avatarUrl && "cursor-zoom-in transition hover:scale-[1.02]",
                          )}
                        >
                          <UserAvatar
                            src={inspected.avatarUrl}
                            name={inspected.displayName}
                            className="size-full"
                          />
                        </button>

                        {isPrimaryDev && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setActionPanel("message")}
                            className="mb-1 h-9 rounded-xl bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-xs"
                          >
                            <MessageCircle className="ml-1.5 size-3.5" />
                            مراسلة المستخدم
                          </Button>
                        )}
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <h3 className="text-base font-extrabold text-foreground">
                          {inspected.displayName}
                        </h3>
                        {isProNow && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                            <Crown className="size-2.5" /> Pro
                          </span>
                        )}
                        {inspected.isBanned && (
                          <span className="rounded-md bg-destructive/15 px-1.5 py-0.5 text-[10px] font-bold text-destructive">
                            محظور
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {activeLangInfo.flag} يتعلّم {activeLangInfo.name} ·{" "}
                        {inspected.accountType === "google" ? "حساب Google" : "حساب سريع"}
                      </p>

                      {actionPanel === "message" && isPrimaryDev && (
                        <div className="mt-3 space-y-2 rounded-xl border border-primary/35 bg-primary/8 p-2.5">
                          <p className="text-[11px] font-bold text-foreground">
                            إرسال رسالة مباشرة إلى «{inspected.displayName}»
                          </p>
                          <p className="text-[10.5px] text-muted-foreground">
                            ستظهر له علامة حمراء على جرس الإشعارات بعنوان «أرسل لك المطور رسالة» مع زر فتح.
                          </p>
                          <textarea
                            rows={3}
                            autoFocus
                            value={directMsgText}
                            maxLength={2000}
                            onChange={(e) => setDirectMsgText(e.target.value)}
                            placeholder="اكتب رسالتك لهذا المستخدم..."
                            className="w-full resize-none rounded-lg border border-input bg-background p-2.5 text-xs outline-none focus:border-primary"
                          />
                          <div className="flex justify-end gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setActionPanel(null)}
                              className="h-7.5 rounded-lg text-[11px]"
                            >
                              إلغاء
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={actionBusy || !directMsgText.trim()}
                              onClick={handleSendDirectMessage}
                              className="h-7.5 rounded-lg bg-primary text-[11px] text-primary-foreground"
                            >
                              {actionBusy ? (
                                <LoaderCircle className="size-3.5 animate-spin" />
                              ) : (
                                <>
                                  <Send className="ml-1 size-3" />
                                  إرسال الرسالة
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Top KPI Cards */}
                  <div className="grid grid-cols-2 gap-2">
                    <StatTile
                      icon={<ShieldCheck className="size-4 text-primary" />}
                      label="المستوى الحالي"
                      value={`Lv ${inspected.overrideLevel ? Math.max(inspected.level, inspected.overrideLevel) : inspected.level}${inspected.overrideLevel ? ` (معدّل)` : ""}`}
                    />
                    <StatTile
                      icon={<Sparkles className="size-4 text-amber-500" />}
                      label="نقاط الخبرة"
                      value={`${inspected.xp.toLocaleString("en-US")} XP`}
                    />
                    <StatTile
                      icon={<Trophy className="size-4 text-primary" />}
                      label="المراحل المكتملة"
                      value={inspected.completedStages.toLocaleString("en-US")}
                    />
                    <StatTile
                      icon={<Flame className="size-4 text-orange-500" />}
                      label="ستريك التسجيل اليومي"
                      value={`${inspected.dailyCheckInStreak} يوم`}
                    />
                  </div>

                  {/* Daily Check-In Summary */}
                  <div className="rounded-2xl border border-border/60 bg-muted/25 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-foreground">التسجيل اليومي للمستخدم</span>
                      <span className="text-[11px] font-semibold text-primary tabular-nums">
                        {inspected.dailyCheckInTotal} تسجيل إجمالي
                      </span>
                    </div>
                    <div className="mt-1.5 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                      <span>الستريك الحالي: <b className="text-foreground tabular-nums">{inspected.dailyCheckInStreak}</b></span>
                      <span>آخر تسجيل: <b className="text-foreground tabular-nums">{inspected.dailyCheckInLastDate ?? "لم يسجّل بعد"}</b></span>
                    </div>
                  </div>

                  {/* Missions & Nir Pass Live Progress */}
                  <div className="rounded-2xl border border-amber-500/25 bg-amber-500/8 p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-bold text-foreground">
                        <Crown className="size-3.5 text-amber-600 dark:text-amber-400" />
                        تقدّم المهام ونير باس
                      </span>
                      <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-bold text-amber-700 dark:text-amber-300 tabular-nums">
                        المحطة {inspected.nirPassTier}/30
                      </span>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                      <span>نقاط نير باس: <b className="text-foreground tabular-nums">{inspected.nirPassPoints.toLocaleString("en-US")}</b></span>
                      <span>مهام باس مُسلَّمة: <b className="text-foreground tabular-nums">{inspected.nirPassClaimedMissions.toLocaleString("en-US")}</b></span>
                      <span>XP المهام اليوم: <b className="text-foreground tabular-nums">{inspected.goalsTodayXp.toLocaleString("en-US")}</b></span>
                      <span>مراحل اليوم: <b className="text-foreground tabular-nums">{inspected.goalsTodayStages}</b></span>
                      <span>كلمات وجمل اليوم: <b className="text-foreground tabular-nums">{inspected.goalsTodayWordsSentences}</b></span>
                      <span>قصص وبودكاست اليوم: <b className="text-foreground tabular-nums">{inspected.goalsTodayStoriesPodcasts}</b></span>
                      <span>مراجعات اليوم: <b className="text-foreground tabular-nums">{inspected.goalsTodayReviews}</b></span>
                      <span>أيام المهام النشطة: <b className="text-foreground tabular-nums">{inspected.goalsActiveDays}</b></span>
                    </div>
                  </div>

                  {/* Secondary Metrics Grid */}
                  <div className="rounded-2xl border border-border/60 bg-muted/25 p-3">
                    <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-foreground">
                      <BarChart3 className="size-3.5 text-primary" />
                      ملخّص النشاط والتعلّم
                    </h3>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs">
                      <MetricRow
                        icon={<Globe className="size-3.5 text-primary" />}
                        label="اللغة النشطة"
                        value={`${activeLangInfo.flag} ${activeLangInfo.name}`}
                      />
                      <MetricRow
                        icon={<Star className="size-3.5 text-amber-500" />}
                        label="إجمالي النجوم"
                        value={inspected.totalStars.toLocaleString("en-US")}
                      />
                      <MetricRow
                        icon={<BookOpen className="size-3.5 text-indigo-500" />}
                        label="القصص المقروءة"
                        value={String(inspected.storiesReadCount)}
                      />
                      <MetricRow
                        icon={<BookOpen className="size-3.5 text-emerald-500" />}
                        label="القصص المنشورة"
                        value={String(inspected.publishedStoriesCount)}
                      />
                      <MetricRow
                        icon={<Sparkles className="size-3.5 text-sky-500" />}
                        label="بطاقات المراجعة"
                        value={inspected.reviewCount.toLocaleString("en-US")}
                      />
                      <MetricRow
                        icon={<Clock className="size-3.5 text-teal-500" />}
                        label="دراسة آخر 7 أيام"
                        value={formatLeaderboardHours(inspected.recent7DaysStudySeconds)}
                      />
                    </div>
                  </div>

                  {/* Today's Study Breakdown */}
                  {breakdownItems.length > 0 && (
                    <div className="rounded-2xl border border-border/60 bg-muted/25 p-3">
                      <h3 className="mb-2.5 text-xs font-bold text-foreground">
                        توزيع وقت الدراسة اليوم
                      </h3>
                      <div className="space-y-2">
                        {breakdownItems.map((b) => (
                          <div key={b.key} className="space-y-1">
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="font-medium text-foreground">
                                {STUDY_CATEGORY_LABELS[b.key]}
                              </span>
                              <span className="text-muted-foreground tabular-nums">
                                {formatLeaderboardHours(b.seconds)}
                              </span>
                            </div>
                            <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                              <div
                                className="h-full rounded-full bg-primary transition-all"
                                style={{
                                  width: `${Math.max(8, Math.round((b.seconds / maxBreakdownSec) * 100))}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Per-Language Progress */}
                  {inspected.languagesDetail.length > 0 && (
                    <div className="rounded-2xl border border-border/60 bg-muted/25 p-3">
                      <h3 className="mb-2.5 text-xs font-bold text-foreground">
                        التقدّم حسب اللغة ({inspected.languagesDetail.length})
                      </h3>
                      <ul className="space-y-1.5">
                        {inspected.languagesDetail.map((item) => {
                          const info = getLangInfo(item.lang);
                          return (
                            <li
                              key={item.lang}
                              className="flex items-center justify-between gap-2 rounded-xl border border-border/50 bg-background/70 px-3 py-2 text-xs"
                            >
                              <div className="flex min-w-0 items-center gap-2">
                                <span className="text-base">{info.flag}</span>
                                <div className="min-w-0">
                                  <p className="truncate font-semibold">{info.name}</p>
                                  <p className="text-[10px] text-muted-foreground tabular-nums">
                                    {item.activeDays} يوم نشاط
                                    {item.placementLevel ? ` · المستوى ${item.placementLevel}` : ""}
                                  </p>
                                </div>
                              </div>
                              <div className="shrink-0 text-left tabular-nums">
                                <p className="font-bold text-primary">
                                  {item.completedStages} مرحلة
                                </p>
                                <p className="text-[10px] text-amber-600 dark:text-amber-400">
                                  ★ {item.totalStars}
                                </p>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}

                  {/* Subscription & Moderation Actions */}
                  <div className="rounded-2xl border border-border/60 bg-muted/25 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-foreground">حالة الاشتراك والحساب</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">
                          {isProNow && inspected.subscription
                            ? `${formatSubscriptionPlanAr(inspected.subscription.plan)} · ${formatSubscriptionExpiryAr(inspected.subscription)}`
                            : "مجاني (غير مشترك)"}
                        </p>
                      </div>
                      {inspected.isBanned && (
                        <span className="rounded-lg bg-destructive/15 px-2 py-1 text-[10px] font-bold text-destructive">
                          محظور
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={actionPanel === "pro" ? "default" : "outline"}
                        onClick={() => setActionPanel(actionPanel === "pro" ? null : "pro")}
                        className="h-8 rounded-xl text-[11px]"
                      >
                        <Crown className="ml-1 size-3.5 text-amber-500" />
                        {isProNow ? "تعديل الاشتراك" : "تفعيل Pro"}
                      </Button>
                      {isProNow && (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={actionBusy}
                          onClick={handleRevokePro}
                          className="h-8 rounded-xl text-[11px] text-destructive hover:bg-destructive/10"
                        >
                          إلغاء الاشتراك
                        </Button>
                      )}
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={actionBusy}
                        onClick={() =>
                          inspected.isBanned
                            ? void handleToggleBan()
                            : setActionPanel(actionPanel === "ban" ? null : "ban")
                        }
                        className="h-8 rounded-xl text-[11px] text-amber-700 dark:text-amber-300"
                      >
                        <Ban className="ml-1 size-3.5" />
                        {inspected.isBanned ? "فك الحظر" : "حظر الحساب"}
                      </Button>
                      {isPrimaryDev && (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            variant={actionPanel === "access" ? "default" : "outline"}
                            disabled={actionBusy}
                            onClick={() => setActionPanel(actionPanel === "access" ? null : "access")}
                            className={cn(
                              "h-8 rounded-xl text-[11px]",
                              actionPanel === "access" ? "text-primary-foreground" : "text-primary",
                            )}
                          >
                            <ShieldCheck
                              className={cn(
                                "ml-1 size-3.5",
                                actionPanel === "access" ? "text-primary-foreground" : "text-primary",
                              )}
                            />
                            المستوى والمميزات
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={actionPanel === "gift" ? "default" : "outline"}
                            disabled={actionBusy}
                            onClick={() => setActionPanel(actionPanel === "gift" ? null : "gift")}
                            className={cn(
                              "h-8 rounded-xl text-[11px]",
                              actionPanel === "gift" ? "text-primary-foreground" : "text-primary",
                            )}
                          >
                            <Gift
                              className={cn(
                                "ml-1 size-3.5",
                                actionPanel === "gift" ? "text-primary-foreground" : "text-amber-500",
                              )}
                            />
                            إرسال هدية
                          </Button>
                        </>
                      )}
                    </div>

                    {actionPanel === "pro" && (
                      <div className="mt-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/8 p-2.5">
                        <div className="grid grid-cols-3 gap-1.5">
                          {(
                            [
                              { id: "monthly", label: "شهري" },
                              { id: "yearly", label: "سنوي" },
                              { id: "lifetime", label: "مدى الحياة" },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setProPlan(opt.id)}
                              className={cn(
                                "h-8 rounded-lg text-[11px] font-semibold transition",
                                proPlan === opt.id
                                  ? "bg-emerald-600 text-white"
                                  : "border border-border bg-background text-foreground",
                              )}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                        <div className="mt-2 flex justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setActionPanel(null)}
                            className="h-7.5 rounded-lg text-[11px]"
                          >
                            إلغاء
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={actionBusy}
                            onClick={handleGrantPro}
                            className="h-7.5 rounded-lg bg-emerald-600 text-[11px] text-white hover:bg-emerald-700"
                          >
                            {actionBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : "تفعيل"}
                          </Button>
                        </div>
                      </div>
                    )}

                    {actionPanel === "ban" && !inspected.isBanned && (
                      <div className="mt-2.5 rounded-xl border border-destructive/30 bg-destructive/8 p-2.5">
                        <input
                          type="text"
                          value={banReason}
                          maxLength={300}
                          onChange={(e) => setBanReason(e.target.value)}
                          placeholder="سبب الحظر"
                          className="h-8.5 w-full rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:border-primary"
                        />
                        <div className="mt-2 flex justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setActionPanel(null)}
                            className="h-7.5 rounded-lg text-[11px]"
                          >
                            إلغاء
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={actionBusy}
                            onClick={handleToggleBan}
                            className="h-7.5 rounded-lg bg-destructive text-[11px] text-destructive-foreground"
                          >
                            {actionBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : "تأكيد الحظر"}
                          </Button>
                        </div>
                      </div>
                    )}

                    {actionPanel === "gift" && isPrimaryDev && (
                      <div className="mt-2.5 space-y-2 rounded-xl border border-amber-500/35 bg-amber-500/8 p-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-muted-foreground">
                              نقاط الخبرة (XP)
                            </label>
                            <input
                              type="number"
                              min={0}
                              max={50000}
                              value={giftXp}
                              onChange={(e) => setGiftXp(e.target.value)}
                              className="h-8.5 w-full rounded-lg border border-input bg-background px-2.5 text-xs tabular-nums outline-none focus:border-primary"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-[10px] font-bold text-muted-foreground">
                              اشتراك Pro
                            </label>
                            <select
                              value={giftProPlan}
                              onChange={(e) => setGiftProPlan(e.target.value as GiftProPlan)}
                              className="h-8.5 w-full rounded-lg border border-input bg-background px-2 text-xs outline-none focus:border-primary"
                            >
                              <option value="none">بدون اشتراك</option>
                              <option value="monthly">Pro شهري</option>
                              <option value="yearly">Pro سنوي</option>
                              <option value="lifetime">مدى الحياة</option>
                            </select>
                          </div>
                        </div>

                        {/* Compact Cosmetic Gift Picker */}
                        <div className="space-y-1.5 rounded-lg border border-border/60 bg-background/70 p-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-bold text-foreground">
                              أشكال نا وني (اختياري)
                            </span>
                            {giftCosmeticIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setGiftCosmeticIds([])}
                                className="text-[10px] font-bold text-rose-600 dark:text-rose-400"
                              >
                                مسح ({giftCosmeticIds.length})
                              </button>
                            )}
                          </div>
                          <div className="flex gap-1 overflow-x-auto [scrollbar-width:none]">
                            {(
                              [
                                { id: "hats", label: "قبعات" },
                                { id: "hair", label: "شعر" },
                                { id: "accessories", label: "إكسسوارات" },
                                { id: "outfits", label: "أطقم" },
                                { id: "style", label: "هالات" },
                              ] as const
                            ).map((g) => (
                              <button
                                key={g.id}
                                type="button"
                                onClick={() => setGiftCosmeticTab(g.id)}
                                className={cn(
                                  "shrink-0 rounded-md px-2 py-0.5 text-[10px] font-bold transition",
                                  giftCosmeticTab === g.id
                                    ? "bg-primary text-primary-foreground"
                                    : "bg-muted text-muted-foreground",
                                )}
                              >
                                {g.label}
                              </button>
                            ))}
                          </div>
                          <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto">
                            {GIFTABLE_COSMETICS.filter((c) => c.group === giftCosmeticTab).map(
                              (item) => {
                                const active = giftCosmeticIds.includes(item.id);
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() =>
                                      setGiftCosmeticIds((prev) =>
                                        prev.includes(item.id)
                                          ? prev.filter((x) => x !== item.id)
                                          : prev.length >= 12
                                            ? prev
                                            : [...prev, item.id],
                                      )
                                    }
                                    className={cn(
                                      "rounded-lg border px-2 py-0.5 text-[10px] font-bold transition",
                                      active
                                        ? "border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300"
                                        : "border-border bg-background text-foreground",
                                    )}
                                  >
                                    {active ? "✓ " : ""}
                                    {item.labelAr}
                                  </button>
                                );
                              },
                            )}
                          </div>
                        </div>

                        <input
                          type="text"
                          value={giftTitle}
                          maxLength={80}
                          onChange={(e) => setGiftTitle(e.target.value)}
                          placeholder="عنوان الهدية"
                          className="h-8.5 w-full rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:border-primary"
                        />
                        <textarea
                          rows={2}
                          value={giftMessage}
                          maxLength={280}
                          onChange={(e) => setGiftMessage(e.target.value)}
                          placeholder="رسالة قصيرة مرفقة (اختياري)..."
                          className="w-full resize-none rounded-lg border border-input bg-background p-2 text-xs outline-none focus:border-primary"
                        />
                        <div className="flex justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setActionPanel(null)}
                            className="h-7.5 rounded-lg text-[11px]"
                          >
                            إلغاء
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={actionBusy}
                            onClick={handleSendGift}
                            className="h-7.5 rounded-lg bg-amber-600 text-[11px] text-white hover:bg-amber-700"
                          >
                            {actionBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : "إرسال الهدية"}
                          </Button>
                        </div>
                      </div>
                    )}

                    {actionPanel === "access" && isPrimaryDev && (
                      <div className="mt-2.5 space-y-2.5 rounded-xl border border-primary/30 bg-primary/5 p-3">
                        <div className="space-y-1">
                          <label className="block text-[11px] font-bold text-foreground">
                            رفع / تعيين المستوى (1 إلى 50)
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={overrideLevelInput}
                            onChange={(e) => setOverrideLevelInput(e.target.value)}
                            placeholder={`المستوى الحقيقي الحالي: ${inspected.level}`}
                            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-xs tabular-nums outline-none focus:border-primary"
                          />
                        </div>

                        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background px-3 py-2 text-xs">
                          <span className="font-bold text-foreground">فتح جميع المميزات (حتى لو لفل 1)</span>
                          <input
                            type="checkbox"
                            checked={unlockAllInput}
                            onChange={(e) => setUnlockAllInput(e.target.checked)}
                            className="size-4 accent-primary"
                          />
                        </label>

                        {!unlockAllInput && (
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-semibold text-muted-foreground">
                              أو اختر مميزات محددة لفتحها لهذا الحساب:
                            </p>
                            <div className="grid grid-cols-1 gap-1">
                              {FEATURE_UNLOCK_RULES.map((rule) => {
                                const checked = unlockedFeaturesInput.includes(rule.id);
                                return (
                                  <label
                                    key={rule.id}
                                    className="flex cursor-pointer items-center justify-between rounded-lg border border-border/60 bg-background px-2.5 py-1.5 text-[11px]"
                                  >
                                    <span className="truncate font-medium text-foreground">
                                      {rule.titleAr}{" "}
                                      <span className="text-muted-foreground">(Lv {rule.requiredLevel})</span>
                                    </span>
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={(e) => {
                                        setUnlockedFeaturesInput((prev) =>
                                          e.target.checked
                                            ? Array.from(new Set([...prev, rule.id]))
                                            : prev.filter((id) => id !== rule.id),
                                        );
                                      }}
                                      className="size-3.5 accent-primary"
                                    />
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={actionBusy}
                            onClick={handleResetOverrides}
                            className="h-7.5 rounded-lg text-[11px] text-muted-foreground hover:text-destructive"
                          >
                            إعادة للوضع الطبيعي
                          </Button>
                          <div className="flex gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setActionPanel(null)}
                              className="h-7.5 rounded-lg text-[11px]"
                            >
                              إلغاء
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              disabled={actionBusy}
                              onClick={handleSaveOverrides}
                              className="h-7.5 rounded-lg bg-primary text-[11px] text-primary-foreground"
                            >
                              {actionBusy ? <LoaderCircle className="size-3.5 animate-spin" /> : "حفظ التغييرات"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Timestamps Footer */}
                  <div className="rounded-xl bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground">
                    <div className="flex items-center justify-between">
                      <span>آخر مزامنة للتقدّم</span>
                      <span className="tabular-nums">{formatRelativeDate(inspected.lastProgressSyncAt)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between">
                      <span>آخر نشاط دراسي</span>
                      <span className="tabular-nums">{formatRelativeDate(inspected.lastStudyAt)}</span>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          </>
        )}
      </div>

      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxImage.title}
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxImage(null);
          }}
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="إغلاق المعاينة"
            className="absolute right-4 top-[calc(1rem+env(safe-area-inset-top))] grid size-11 place-items-center rounded-full bg-white/15 text-white backdrop-blur-xs transition hover:bg-white/25"
          >
            <X className="size-5" />
          </button>
          <img
            src={lightboxImage.src}
            alt={lightboxImage.title}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[86dvh] max-w-full rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}

function StatTile({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-border/60 bg-background/70 p-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-muted-foreground">{label}</span>
        {icon}
      </div>
      <p className="mt-1.5 truncate text-base font-extrabold tabular-nums text-foreground">
        {value}
      </p>
    </div>
  );
}

function MetricRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-1.5 rounded-xl bg-background/60 px-2.5 py-1.5">
      <span className="flex min-w-0 items-center gap-1.5 text-muted-foreground">
        <span className="shrink-0">{icon}</span>
        <span className="truncate text-[11px]">{label}</span>
      </span>
      <span className="shrink-0 font-bold tabular-nums text-foreground">{value}</span>
    </div>
  );
}
