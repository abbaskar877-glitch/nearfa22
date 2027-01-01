import React, { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AudioLines,
  Bell,
  BellRing,
  CalendarClock,
  Check,
  ChevronLeft,
  Cloud,
  Compass,
  Copy,
  Crown,
  Flag,
  Gift,
  Globe,
  GraduationCap,
  Heart,
  Languages,
  Laptop,
  Layers,
  Link2,
  LoaderCircle,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  Moon,
  Palette,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  Tablet,
  Target,
  Users,
  Vibrate,
  Volume2,
  X,
  Youtube,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AdminBroadcastSheet } from "../components/AdminBroadcastSheet";
import { AdminGiftComposerSheet } from "../components/AdminGiftComposerSheet";
import { AdminLiveUsersSheet } from "../components/AdminLiveUsersSheet";
import { AdminUserInspectorSheet } from "../components/AdminUserInspectorSheet";
import { AiVoicePickerSheet, getVoiceTriggerLabel } from "../components/AiVoicePicker";
import { DevModChatSheet } from "../components/DevModChatSheet";
import { openIosHomeScreenGuide } from "../components/IosHomeScreenGuide";
import { StoryReportsOnlySheet } from "../components/StoryReportsOnlySheet";
import { fetchModChatUnreadCount } from "../lib/modChat";
import { ThemeAppearanceCard } from "../components/ThemeAppearanceCard";
import { lazy, Suspense } from "react";
import type { CustomizeTab } from "../components/CustomizationSheet";

const LazyWardrobeSheet = lazy(() =>
  import("../components/CompanionWardrobeSheet").then((m) => ({
    default: m.CompanionWardrobeSheet,
  })),
);
const LazyCustomizationSheet = lazy(() =>
  import("../components/CustomizationSheet").then((m) => ({
    default: m.CustomizationSheet,
  })),
);
import { DeveloperChatSheet } from "../components/DeveloperChatSheet";
import { Goals } from "../components/Goals";
import { UserAvatar } from "../components/UserAvatar";
import {
  PREVIOUS_WHATS_NEW_UPDATES,
  WhatsNewModal,
  WHATS_NEW_UPDATES,
} from "../components/WhatsNewModal";
import { Button } from "../components/ui/button";
import { canAccessYoutubeVideos, PRIMARY_YOUTUBE_CHANNEL } from "../data/youtubeCoursesData";
import { useChannelSupervisorStatus } from "../lib/youtubeQuizStore";
import { useAchievements } from "../lib/achievements";
import {
  refreshAdminFirestoreStatsNow,
  useAppUserStats,
} from "../lib/analytics";
import { useAuth } from "../lib/auth";
import {
  getCloudSyncState,
  syncCloudProgressNow,
  useCloudSyncState,
} from "../lib/cloudSync";
import {
  FONT_SCALE_MAX,
  FONT_SCALE_MIN,
  HEADING_SCALE_MAX,
  HEADING_SCALE_MIN,
  useCustomization,
} from "../lib/customization";
import {
  isDeveloperAdmin,
  useDevUserPreview,
  isReportsOnlyModerator,
  useNirPassVisibility,
} from "../lib/communityStories";
import {
  DEVELOPER_CHAT_PAUSED_FOR_USERS,
  DEVELOPER_CHAT_PAUSED_MESSAGE,
  getCachedAdminSupportUnreadCount,
  getMySupportUnreadStatus,
} from "../lib/developerChat";
import { useGoals } from "../lib/goals";
import {
  requestUserLocationPermission,
  useUserLocation,
} from "../lib/locationPresence";
import { checkIsModeratorAdmin } from "../lib/moderationAdmin";
import {
  canUseGlassMode,
  getDeviceKindLabelAr,
  getLangInfo,
  getLocalizedLangName,
  isLangAvailable,
  LANGUAGES,
  stopAllSpeech,
  usePrefs,
  type DevicePreference,
} from "../lib/prefs";
import { useTop300PrivacyPrefs } from "../lib/realStudyTracker";
import { recordStudyActivity } from "../lib/studyActivity";
import {
  formatSubscriptionExpiryAr,
  formatSubscriptionPlanAr,
  grantSubscriptionAdmin,
  isSubscriptionActive,
  listSubscriptionsAdmin,
  resolveSubscriptionAccountId,
  revokeSubscriptionAdmin,
  useSubscription,
  type UserSubscription,
} from "../lib/subscriptions";
import {
  applyAppPalette,
  getSavedPaletteState,
  getThemeDisplayName,
  useIphonePreview,
  useOledDarkMode,
  useTheme,
} from "../lib/themes";
import { getUiLangInfo, searchUiLanguages, UI_LANGUAGES } from "../lib/uiLanguages";
import { isUiPackReadySync, loadUiLanguagePack } from "../lib/uiPackLoader";
import { cn } from "../lib/utils";
import {
  previewVoiceSample,
  stopAudio,
  TTS_SPEED_OPTIONS,
  useAudioEngine,
  useTtsSpeed,
} from "../utils/audioEngine";

type SheetKind =
  | "langs"
  | "ui-lang"
  | "customize"
  | "voice"
  | "sync"
  | "subscription"
  | "whats-new"
  | "goals"
  | "developer-chat"
  | "admin-users"
  | "admin-live"
  | "admin-gifts"
  | "admin-broadcasts"
  | "dev-mod-chat"
  | "reports-only"
  | null;

export function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [prefs, updatePrefs] = usePrefs();
  const [ttsSpeed, setTtsSpeed] = useTtsSpeed();
  const audioEngine = useAudioEngine();
  const [sheet, setSheet] = useState<SheetKind>(() => {
    const open = searchParams.get("open");
    if (open === "langs") return "langs";
    if (open === "ui-lang") return "ui-lang";
    if (open === "goals") return "goals";
    if (open === "customize") return "customize";
    return null;
  });
  const [customizeInitialTab, setCustomizeInitialTab] = useState<CustomizeTab>(() =>
    searchParams.get("open") === "customize" ? "layout" : "colors",
  );
  const [whatsNewStoryStep, setWhatsNewStoryStep] = useState<number | null>(null);
  const [theme] = useTheme();
  const [oledDark] = useOledDarkMode();
  const [iphonePreview, setIphonePreview] = useIphonePreview();
  const { customization, updateFontScale, updateHeadingScale } = useCustomization();
  const [langSearch, setLangSearch] = useState("");
  const [uiLangSearch, setUiLangSearch] = useState("");
  const queryClient = useQueryClient();
  const [resolvingCustomUiLang, setResolvingCustomUiLang] = useState(false);
  const [switchingUiLang, setSwitchingUiLang] = useState<string | null>(null);
  const [restartPrompt, setRestartPrompt] = useState<{ kind: "learning" | "ui"; label: string } | null>(null);
  const activeLangInfo = getLangInfo(prefs.active);
  const uiLangInfo = getUiLangInfo(prefs.uiLang);
  const [top300Privacy, updateTop300Privacy] = useTop300PrivacyPrefs();
  const { profile, user, signOut } = useAuth();
  const goalsSummary = useGoals(prefs.active);
  const syncState = useCloudSyncState();
  const { subscription, isPro, refresh: refreshSubscription } = useSubscription();
  const [isSupportAdmin, setIsSupportAdmin] = useState(false);
  const [adminUnreadCount, setAdminUnreadCount] = useState(0);
  const [userHasUnreadReply, setUserHasUnreadReply] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const userLocation = useUserLocation();
  const [locating, setLocating] = useState(false);
  const { isDev: isPrimaryDev } = useDevUserPreview(user);
  const { isSupervisor: isYoutubeSupervisor } = useChannelSupervisorStatus(
    PRIMARY_YOUTUBE_CHANNEL.id,
    user,
  );
  const canSeeYoutubeVideos =
    canAccessYoutubeVideos(user, isPrimaryDev, profile?.name) || isYoutubeSupervisor;
  const hasGlassAccess = canUseGlassMode(user?.id, isPrimaryDev);
  const reportsOnlyMod = isReportsOnlyModerator(user);
  const { publishedForAll: nirPublishedForAll } = useNirPassVisibility(user);
  const [liveOnlineCount, setLiveOnlineCount] = useState<number | null>(null);
  const [modChatUnread, setModChatUnread] = useState(0);

  const refreshModChatUnread = React.useCallback(async () => {
    if (!isPrimaryDev && !reportsOnlyMod) {
      setModChatUnread(0);
      return;
    }
    const count = await fetchModChatUnreadCount();
    setModChatUnread(count);
  }, [isPrimaryDev, reportsOnlyMod]);

  useEffect(() => {
    void refreshModChatUnread();
  }, [refreshModChatUnread]);

  const refreshSupportIndicators = React.useCallback(async () => {
    const admin = await checkIsModeratorAdmin(user);
    setIsSupportAdmin(admin);
    if (admin) {
      setUserHasUnreadReply(false);
      // 0 Firestore reads: only show cached unread count until developer opens & refreshes inbox
      setAdminUnreadCount(getCachedAdminSupportUnreadCount());
    } else {
      setAdminUnreadCount(0);
      const unread = await getMySupportUnreadStatus(user, false).catch(() => false);
      setUserHasUnreadReply(unread);
    }
  }, [user]);

  useEffect(() => {
    void refreshSupportIndicators();
  }, [refreshSupportIndicators]);

  useEffect(() => {
    const open = searchParams.get("open");
    if (
      open === "langs" ||
      open === "ui-lang" ||
      open === "goals" ||
      open === "customize" ||
      open === "developer-chat"
    ) {
      if (open === "customize") {
        setCustomizeInitialTab("layout");
      }
      if (
        open === "developer-chat" &&
        !isSupportAdmin &&
        !isPrimaryDev &&
        DEVELOPER_CHAT_PAUSED_FOR_USERS
      ) {
        toast(DEVELOPER_CHAT_PAUSED_MESSAGE);
      } else {
        setSheet(open);
      }
      const next = new URLSearchParams(searchParams);
      next.delete("open");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams, isSupportAdmin, isPrimaryDev]);

  const activeLangName = getLocalizedLangName(prefs.active, prefs.uiLang);
  const filteredLangs = LANGUAGES.filter((l) => {
    const q = langSearch.toLowerCase();
    return (
      l.name +
      " " +
      l.native +
      " " +
      getLocalizedLangName(l.code, prefs.uiLang)
    )
      .toLowerCase()
      .includes(q);
  }).sort((a, b) => Number(isLangAvailable(b.code)) - Number(isLangAvailable(a.code)));

  const filteredUiLangs = searchUiLanguages(uiLangSearch);

  const syncSummaryText = syncState.isGoogleCloud
    ? "متزامن عبر Google"
    : syncState.status === "offline"
      ? "غير متصل"
      : syncState.lastSyncedAt
        ? `محفوظ · ${formatSyncTimeLabel(syncState.lastSyncedAt)}`
        : "محفوظ محلياً";

  return (
    <main className="mx-auto min-h-screen max-w-lg px-4 pb-24 pt-4 sm:px-6">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-extrabold tracking-tight">الإعدادات</h1>
      </header>

      {/* Compact Account Banner */}
      <AccountSection />

      {/* Top Priority Section: Contact Developer + Telegram Channel & Developer Account Cards */}
      <section aria-label="التواصل مع المطور" className="mt-4 space-y-2">
        <button
          type="button"
          onClick={() => {
            if (!isSupportAdmin && DEVELOPER_CHAT_PAUSED_FOR_USERS) {
              toast(DEVELOPER_CHAT_PAUSED_MESSAGE);
              return;
            }
            setSheet("developer-chat");
          }}
          className="surface flex min-h-[54px] w-full items-center gap-3 rounded-2xl border border-primary/35 bg-primary/8 px-3.5 py-2.5 text-right transition hover:bg-primary/14 active:scale-[0.99]"
        >
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <MessageCircle className="size-4.5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13.5px] font-extrabold text-foreground">
              {isSupportAdmin ? "رسائل المستخدمين (المطوّر)" : "راسل المطور"}
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              {isSupportAdmin
                ? adminUnreadCount > 0
                  ? `${adminUnreadCount} رسالة جديدة في صندوق الوارد`
                  : "افتح صندوق الوارد للرد على المستخدمين"
                : userHasUnreadReply
                  ? "لديك رد جديد من المطوّر"
                  : "أرسل اقتراحاً أو مشكلة أو صورة مباشرة"}
            </span>
          </span>
          <ChevronLeft className="size-4 shrink-0 text-primary" />
        </button>

        {/* Two Friendly Rectangular Quick-Link Cards Directly Below */}
        <div className="grid grid-cols-2 gap-2">
          <a
            href="https://t.me/langab1"
            target="_blank"
            rel="noopener noreferrer"
            className="surface flex min-h-[52px] items-center gap-2.5 rounded-2xl border border-border px-3 py-2.5 text-right transition hover:border-primary/45 hover:bg-muted/40 active:scale-[0.98]"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-sky-500/15 text-sky-600 dark:text-sky-400">
              <Send className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-extrabold text-foreground">
                قناة التلگرام
              </span>
              <span dir="ltr" className="block truncate text-[10.5px] text-muted-foreground">
                @langab1
              </span>
            </span>
          </a>

          <a
            href="https://t.me/vio4e"
            target="_blank"
            rel="noopener noreferrer"
            className="surface flex min-h-[52px] items-center gap-2.5 rounded-2xl border border-border px-3 py-2.5 text-right transition hover:border-primary/45 hover:bg-muted/40 active:scale-[0.98]"
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary">
              <MessageCircle className="size-4" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-extrabold text-foreground">
                حساب المطور
              </span>
              <span dir="ltr" className="block truncate text-[10.5px] text-muted-foreground">
                @vio4e
              </span>
            </span>
          </a>
        </div>
      </section>

      {/* Developer Command Center — Admin Only */}
      {isSupportAdmin && (
        <SettingsGroup title="لوحة المطوّر (حصرية)">
          <Link
            to="/dev/events"
            className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right transition hover:bg-muted/40 active:bg-muted"
          >
            <IconBox>
              <CalendarClock className="text-amber-500" />
            </IconBox>
            <span className="flex-1 text-[13px] font-medium">إدارة الأحداث والفعاليات</span>
            <span className="max-w-[38%] truncate text-[11px] text-muted-foreground">
              مسودات · معاينة · نشر
            </span>
            <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground" />
          </Link>
          {isPrimaryDev && (
            <>
              <Link
                to="/courses"
                className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right transition hover:bg-muted/40 active:bg-muted"
              >
                <IconBox>
                  <GraduationCap className="text-primary" />
                </IconBox>
                <span className="flex-1 text-[13px] font-medium">منصة الكورسات (للمطوّر فقط)</span>
                <span className="max-w-[40%] truncate text-[11px] text-muted-foreground">
                  فيديو خارجي · محلي
                </span>
                <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
              <Link
                to="/store"
                className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right transition hover:bg-muted/40 active:bg-muted"
              >
                <IconBox>
                  <ShoppingBag className="text-amber-600" />
                </IconBox>
                <span className="flex-1 text-[13px] font-medium">المتجر (للمطوّر فقط)</span>
                <span className="max-w-[40%] truncate text-[11px] text-muted-foreground">
                  مفاتيح · قسائم · نير باس
                </span>
                <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground" />
              </Link>
            </>
          )}
          <SettingsRow
            icon={<Radio className="text-emerald-500" />}
            label="المتصلون الآن وبيانات المواقع"
            value={
              liveOnlineCount !== null
                ? `متصل الآن: ${liveOnlineCount.toLocaleString("en-US")}`
                : "مباشر · البلدان والمدن"
            }
            onClick={() => setSheet("admin-live")}
          />
          <SettingsRow
            icon={<Users className="text-primary" />}
            label="حسابات المتعلّمين (المطوّر)"
            value="التقدّم والإحصائيات"
            onClick={() => setSheet("admin-users")}
          />
          <SettingsRow
            icon={<Crown className="text-amber-500" />}
            label="الاشتراكات (إدارة المطوّر)"
            value="إدارة المشتركين"
            onClick={() => setSheet("subscription")}
          />
          {isPrimaryDev && (
            <SettingsRow
              icon={<Gift className="text-amber-500" />}
              label="إرسال هدية لمستخدم"
              value="نقاط خبرة · اشتراك Pro"
              onClick={() => setSheet("admin-gifts")}
            />
          )}
          {isPrimaryDev && (
            <SettingsRow
              icon={<BellRing className="text-[#9E6E46]" />}
              label="إرسال إشعار وتصويت للمستخدمين"
              value="فوق المسار · ترجمة تلقائية"
              onClick={() => setSheet("admin-broadcasts")}
            />
          )}
          {isPrimaryDev && (
            <SettingsRow
              icon={<MessageCircle className="text-emerald-600" />}
              label="محادثة خاصة مع مشرف البلاغات"
              value={
                modChatUnread > 0
                  ? `${modChatUnread} رسالة جديدة`
                  : "roorozozo966@gmail.com"
              }
              onClick={() => setSheet("dev-mod-chat")}
            />
          )}
          {isPrimaryDev && (
            <Link
              to="/dev/nir-pass"
              className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right transition hover:bg-muted/40 active:bg-muted"
            >
              <IconBox>
                <Sparkles className={nirPublishedForAll ? "text-emerald-500" : "text-amber-500"} />
              </IconBox>
              <span className="flex-1 text-[13px] font-medium">إدارة وتصميم نير باس</span>
              <span className="max-w-[42%] truncate text-[11px] text-muted-foreground">
                {nirPublishedForAll ? "منشور للجميع · تعديل" : "مخفي · قريباً · تعديل"}
              </span>
              <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground" />
            </Link>
          )}
        </SettingsGroup>
      )}

      {/* Strictly Isolated Reports-Only Moderator Section */}
      {reportsOnlyMod && !isSupportAdmin && (
        <SettingsGroup title="صلاحية الإشراف">
          <SettingsRow
            icon={<Flag className="text-amber-500" />}
            label="إبلاغات القصص والروايات"
            value="عرض ومعالجة"
            onClick={() => setSheet("reports-only")}
          />
          <SettingsRow
            icon={<MessageCircle className="text-emerald-600" />}
            label="محادثة خاصة مع المطوّر"
            value={modChatUnread > 0 ? `${modChatUnread} رسالة جديدة` : "قناة مباشرة"}
            onClick={() => setSheet("dev-mod-chat")}
          />
        </SettingsGroup>
      )}

      {/* Standalone YouTube Videos Section — Developer & Exempted Account Only */}
      {canSeeYoutubeVideos && (
        <SettingsGroup title="مقاطع يوتيوب">
          <Link
            to="/youtube-videos"
            className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right transition hover:bg-muted/40 active:bg-muted"
          >
            <IconBox>
              <Youtube className="text-[#CC2929]" />
            </IconBox>
            <span className="flex-1 text-[13px] font-medium">مقاطع يوتيوب</span>
            <span className="max-w-[42%] truncate text-[11px] text-muted-foreground">
              قناة @study_en04 · خاص
            </span>
            <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground" />
          </Link>
        </SettingsGroup>
      )}

      {/* Group 1: Language & Daily Goals */}
      <SettingsGroup title="اللغة والأهداف">
        <SettingsRow
          icon={<Languages />}
          label="لغة التطبيق"
          value={`${uiLangInfo.flag} ${uiLangInfo.native}`}
          onClick={() => setSheet("ui-lang")}
        />
        <SettingsRow
          icon={<Globe />}
          label="اللغة النشطة"
          value={`${activeLangInfo.flag} ${activeLangName}`}
          onClick={() => setSheet("langs")}
        />
        <SettingsRow
          icon={<Target />}
          label="الأهداف اليومية"
          value={`${goalsSummary.config.levelCode} · ${goalsSummary.activeXpTarget} XP`}
          onClick={() => setSheet("goals")}
        />
        <Link
          to="/events"
          className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right transition hover:bg-muted/40 active:bg-muted"
        >
          <IconBox>
            <CalendarClock className="text-primary" />
          </IconBox>
          <span className="flex-1 text-[13px] font-medium">الأحداث والفعاليات والجوائز</span>
          <span className="max-w-[38%] truncate text-[11px] text-muted-foreground">
            {isPrimaryDev ? "إدارة ومعاينة" : "تحديات وجوائز"}
          </span>
          <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground" />
        </Link>
      </SettingsGroup>

      {/* Group 2: Display & Audio */}
      <SettingsGroup title="المظهر والصوت">
        <SettingsRow
          icon={<Palette className="text-primary" />}
          label="خزانة تخصيص نا وني"
          value="المظهر، القبعات، الهدايا"
          onClick={() => setWardrobeOpen(true)}
        />
        <ThemeAppearanceCard isDev={isPrimaryDev} />
        <div className="flex min-h-[48px] w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-right">
          <div className="flex min-w-0 items-center gap-2.5">
            <IconBox>
              <Moon className={oledDark ? "text-primary" : undefined} />
            </IconBox>
            <div className="min-w-0">
              <span className="block truncate text-[13px] font-medium">الوضع الليلي الأسود (OLED)</span>
              <span className="block truncate text-[10.5px] text-muted-foreground">
                {oledDark ? "أسود ليلي مريح للعين مفعّل" : "الوضع الأبيض الفاتح مفعّل"}
              </span>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={oledDark}
            aria-label="تبديل الوضع الليلي الأسود"
            onClick={() => {
              if (!oledDark) {
                applyAppPalette("oled-black", true);
              } else {
                const current = getSavedPaletteState();
                applyAppPalette(current.paletteId === "oled-black" ? "brown-cream" : current.paletteId, false);
              }
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
              oledDark ? "bg-primary" : "bg-muted-foreground/25"
            }`}
          >
            <span
              className={`inline-block size-5 transform rounded-full bg-background shadow transition-transform ${
                oledDark ? "-translate-x-5" : "-translate-x-0.5"
              }`}
            />
          </button>
        </div>
        <div className="flex min-h-[48px] w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-right">
          <div className="flex min-w-0 items-center gap-2.5">
            <IconBox>
              <Layers className={hasGlassAccess && prefs.glassMode ? "text-primary" : undefined} />
            </IconBox>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="block truncate text-[13px] font-medium">وضع الخلفيات الزجاجية</span>
                {!hasGlassAccess && <Lock className="size-3 shrink-0 text-muted-foreground" />}
              </div>
              <span className="block truncate text-[10.5px] text-muted-foreground">
                {!hasGlassAccess
                  ? "مقفل حالياً للمستخدمين"
                  : prefs.glassMode
                    ? `مفعّل · شفافية ${prefs.glassClarity}% · لمعان ${prefs.glassShine}%`
                    : "اختياري · تحويل البطاقات والمسارات والشاشات لزجاج كريستالي"}
              </span>
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={hasGlassAccess ? prefs.glassMode : false}
            aria-disabled={!hasGlassAccess}
            aria-label="تبديل وضع الخلفيات الزجاجية"
            onClick={() => {
              if (!hasGlassAccess) {
                toast.info("وضع الخلفيات الزجاجية مقفل حالياً");
                return;
              }
              updatePrefs({ glassMode: !prefs.glassMode });
            }}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
              !hasGlassAccess
                ? "cursor-not-allowed bg-muted-foreground/20 opacity-55"
                : prefs.glassMode
                  ? "cursor-pointer bg-primary"
                  : "cursor-pointer bg-muted-foreground/25"
            }`}
          >
            <span
              className={`inline-block size-5 transform rounded-full bg-background shadow transition-transform ${
                hasGlassAccess && prefs.glassMode ? "-translate-x-5" : "-translate-x-0.5"
              }`}
            />
          </button>
        </div>
        {hasGlassAccess && prefs.glassMode && (
          <div className="space-y-3 border-t border-border/40 px-3.5 py-3 text-right">
            {/* Live Glass Preview */}
            <div className="glass-live-preview">
              <div className="glass-panel flex items-center justify-between gap-2 rounded-xl border p-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-extrabold text-foreground">
                    معاينة الزجاج واللمعان
                  </p>
                  <p className="truncate text-[10px] font-medium text-foreground/75">
                    دقة {prefs.glassClarity}% · لمعان {prefs.glassShine}%
                  </p>
                </div>
                <span className="glass-dark-btn inline-flex h-7 shrink-0 items-center rounded-full px-3 text-[10.5px] font-bold text-white">
                  زر زجاجي
                </span>
              </div>
            </div>

            {/* Glass Clarity / Precision */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="font-semibold text-foreground">دقة وشفافية الزجاج</span>
                <span className="font-mono font-bold text-primary tabular-nums">
                  {prefs.glassClarity}%
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { value: 25, label: "ربع", sub: "25%" },
                  { value: 50, label: "نصف", sub: "50%" },
                  { value: 70, label: "قوي", sub: "70%" },
                  { value: 100, label: "كامل", sub: "100%" },
                ].map((opt) => {
                  const active = prefs.glassClarity === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updatePrefs({ glassClarity: opt.value })}
                      className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 text-center transition active:scale-95 ${
                        active
                          ? "glass-dark-btn border-primary bg-primary text-primary-foreground"
                          : "glass-pill border-border/60 bg-background/60 text-foreground hover:border-primary/50"
                      }`}
                    >
                      <span className="text-[11px] font-extrabold leading-tight">{opt.label}</span>
                      <span className="font-mono text-[9.5px] opacity-80 tabular-nums">{opt.sub}</span>
                    </button>
                  );
                })}
              </div>
              <input
                type="range"
                min={15}
                max={100}
                step={5}
                value={prefs.glassClarity}
                aria-label="دقة وشفافية الزجاج"
                onChange={(e) => updatePrefs({ glassClarity: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer accent-primary"
              />
            </div>

            {/* Specular Shine / Gloss */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11.5px]">
                <span className="flex items-center gap-1 font-semibold text-foreground">
                  <Sparkles className="size-3.5 text-primary" />
                  <span>شدة اللمعان والانعكاس</span>
                </span>
                <span className="font-mono font-bold text-primary tabular-nums">
                  {prefs.glassShine}%
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { value: 35, label: "ناعم", sub: "35%" },
                  { value: 70, label: "قوي", sub: "70%" },
                  { value: 100, label: "كريستال", sub: "100%" },
                ].map((opt) => {
                  const active = prefs.glassShine === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updatePrefs({ glassShine: opt.value })}
                      className={`flex flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 text-center transition active:scale-95 ${
                        active
                          ? "glass-dark-btn border-primary bg-primary text-primary-foreground"
                          : "glass-pill border-border/60 bg-background/60 text-foreground hover:border-primary/50"
                      }`}
                    >
                      <span className="text-[11px] font-extrabold leading-tight">{opt.label}</span>
                      <span className="font-mono text-[9.5px] opacity-80 tabular-nums">{opt.sub}</span>
                    </button>
                  );
                })}
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={prefs.glassShine}
                aria-label="شدة اللمعان والانعكاس"
                onChange={(e) => updatePrefs({ glassShine: Number(e.target.value) })}
                className="h-1.5 w-full cursor-pointer accent-primary"
              />
            </div>
          </div>
        )}
        {isPrimaryDev && (
          <div className="flex min-h-[48px] w-full items-center justify-between gap-2.5 px-3.5 py-2.5 text-right">
            <div className="flex min-w-0 items-center gap-2.5">
              <IconBox>
                <Smartphone className={iphonePreview ? "text-primary" : undefined} />
              </IconBox>
              <div className="min-w-0">
                <span className="block truncate text-[13px] font-medium">
                  معاينة تجربة الآيفون (iPhone 16 Pro)
                </span>
                <span className="block truncate text-[10.5px] text-muted-foreground">
                  {iphonePreview
                    ? "مفعّلة · إطار آيفون و Dynamic Island (للمطوّر فقط)"
                    : "جرّب شكل وتجربة التطبيق على الآيفون"}
                </span>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={iphonePreview}
              aria-label="تبديل معاينة تجربة الآيفون"
              onClick={() => {
                const next = !iphonePreview;
                setIphonePreview(next);
                toast.success(
                  next ? "تم تفعيل معاينة تجربة الآيفون" : "تم إيقاف معاينة تجربة الآيفون",
                );
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                iphonePreview ? "bg-primary" : "bg-muted-foreground/25"
              }`}
            >
              <span
                className={`inline-block size-5 transform rounded-full bg-background shadow transition-transform ${
                  iphonePreview ? "-translate-x-5" : "-translate-x-0.5"
                }`}
              />
            </button>
          </div>
        )}
        {/* Dual Font Size Controls — available to ALL users */}
        <div className="space-y-3 px-3.5 py-3 text-start">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-bold">حجم العناوين والخطوط الكبيرة</span>
              <span dir="ltr" className="text-[11px] font-extrabold text-primary tabular-nums">
                {Math.round(customization.headingScale * 100)}%
              </span>
            </div>
            <input
              type="range"
              aria-label="حجم العناوين والخطوط الكبيرة"
              min={HEADING_SCALE_MIN}
              max={HEADING_SCALE_MAX}
              step={0.02}
              value={customization.headingScale}
              onChange={(e) => updateHeadingScale(Number(e.target.value))}
              className="w-full accent-primary"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-bold">حجم خطوط التطبيق والقصص</span>
              <span dir="ltr" className="text-[11px] font-extrabold text-primary tabular-nums">
                {Math.round(customization.fontScale * 100)}%
              </span>
            </div>
            <input
              type="range"
              aria-label="حجم خطوط التطبيق والقصص"
              min={FONT_SCALE_MIN}
              max={FONT_SCALE_MAX}
              step={0.02}
              value={customization.fontScale}
              onChange={(e) => updateFontScale(Number(e.target.value))}
              className="w-full accent-primary"
            />
          </div>

          {(Math.abs(customization.fontScale - 1) > 0.01 ||
            Math.abs(customization.headingScale - 1) > 0.01) && (
            <button
              type="button"
              onClick={() => {
                updateHeadingScale(1.0);
                updateFontScale(1.0);
              }}
              className="text-[11px] font-bold text-primary hover:underline"
            >
              إعادة الخطوط للحجم الطبيعي (100%)
            </button>
          )}
        </div>
        {isPrimaryDev && (
          <SettingsRow
            icon={<SlidersHorizontal />}
            label="المظهر والخط والواجهة"
            value={`${getThemeDisplayName(theme)} · ${Math.round(customization.fontScale * 100)}%`}
            onClick={() => {
              setCustomizeInitialTab("colors");
              setSheet("customize");
            }}
          />
        )}
        <SettingsRow
          icon={<AudioLines />}
          label="صوت النطق الواضح"
          value={getVoiceTriggerLabel(prefs.ttsVoice)}
          onClick={() => setSheet("voice")}
        />
        <div className="w-full px-3.5 py-2.5 text-right">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <IconBox>
                <Volume2 className="text-primary" />
              </IconBox>
              <div className="min-w-0">
                <span className="block truncate text-[13px] font-medium">
                  {(prefs.uiLang || "ar").split("-")[0] === "ar"
                    ? "سرعة الصوت والمعاينة"
                    : "Voice speed & preview"}
                </span>
                <span className="block truncate text-[10.5px] text-muted-foreground">
                  {(prefs.uiLang || "ar").split("-")[0] === "ar"
                    ? `بث بشري واضح · ${activeLangName}`
                    : `Clear online voice · ${activeLangName}`}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const isPreviewing =
                  Boolean(audioEngine.activeKey?.startsWith("voice-preview-")) &&
                  (audioEngine.isPlaying || audioEngine.isBuffering);
                if (isPreviewing) {
                  stopAudio();
                } else {
                  previewVoiceSample(prefs.active, prefs.ttsVoice);
                }
              }}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-primary px-3 text-[11.5px] font-bold text-primary-foreground shadow-xs transition hover:opacity-95 active:scale-[0.97]"
            >
              {audioEngine.isBuffering && audioEngine.activeKey?.startsWith("voice-preview-") ? (
                <LoaderCircle className="size-3.5 animate-spin" />
              ) : (
                <Volume2 className="size-3.5" />
              )}
              <span>
                {audioEngine.isPlaying && audioEngine.activeKey?.startsWith("voice-preview-")
                  ? (prefs.uiLang || "ar").split("-")[0] === "ar"
                    ? "إيقاف"
                    : "Stop"
                  : (prefs.uiLang || "ar").split("-")[0] === "ar"
                    ? "معاينة الصوت"
                    : "Preview"}
              </span>
            </button>
          </div>
          <div
            role="group"
            aria-label={(prefs.uiLang || "ar").split("-")[0] === "ar" ? "سرعة الصوت" : "Voice speed"}
            className="mt-2 grid grid-cols-3 gap-1.5 rounded-xl border border-border bg-muted/60 p-1"
          >
            {TTS_SPEED_OPTIONS.map((opt) => {
              const active = ttsSpeed === opt;
              const label = opt === 1.0 ? "1.0x" : `${opt}x`;
              return (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTtsSpeed(opt)}
                  className={cn(
                    "inline-flex h-8 items-center justify-center rounded-lg text-[12px] font-bold tabular-nums transition active:scale-[0.98]",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="w-full px-3.5 py-2.5 text-right">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <IconBox>
                {prefs.deviceKind === "laptop" ? (
                  <Laptop />
                ) : prefs.deviceKind === "tablet" || prefs.deviceKind === "ipad" ? (
                  <Tablet />
                ) : (
                  <Smartphone />
                )}
              </IconBox>
              <div className="min-w-0">
                <span className="block truncate text-[13px] font-medium">نوع الجهاز وحجم الشاشة</span>
                <span className="block truncate text-[10.5px] text-muted-foreground">
                  {(prefs.uiLang || "ar").split("-")[0] === "ar"
                    ? prefs.devicePreference === "auto"
                      ? `تلقائي · ${getDeviceKindLabelAr(prefs.deviceKind)}`
                      : `يدوي · ${getDeviceKindLabelAr(prefs.deviceKind)}`
                    : `${prefs.devicePreference === "auto" ? "Auto" : "Manual"} · ${
                        prefs.deviceKind === "laptop"
                          ? "Laptop"
                          : prefs.deviceKind === "ipad"
                            ? "iPad"
                            : prefs.deviceKind === "tablet"
                              ? "Tablet"
                              : "Phone"
                      }`}
                </span>
              </div>
            </div>
          </div>
          <div
            role="group"
            aria-label="اختيار نوع الجهاز"
            className="mt-2 grid grid-cols-5 gap-1 rounded-xl border border-border bg-muted/60 p-1"
          >
            {(
              [
                { id: "auto", label: "تلقائي" },
                { id: "phone", label: "تلفون" },
                { id: "ipad", label: "آيباد" },
                { id: "tablet", label: "تابلت" },
                { id: "laptop", label: "لابتوب" },
              ] as Array<{ id: DevicePreference; label: string }>
            ).map((opt) => {
              const active = prefs.devicePreference === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    updatePrefs({ devicePreference: opt.id });
                    if (opt.id === "auto") {
                      toast.success("تم تفعيل التحديد التلقائي للجهاز");
                    } else {
                      toast.success(`تم التبديل إلى وضع ${opt.label}`);
                    }
                  }}
                  className={cn(
                    "inline-flex h-8 items-center justify-center rounded-lg px-1 text-[11px] font-semibold transition whitespace-nowrap",
                    active
                      ? "bg-primary text-primary-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
        <SettingsRow
          icon={<Smartphone className="text-primary" />}
          label="إضافة التطبيق للشاشة الرئيسية"
          value="خاص للآيفون"
          onClick={() => openIosHomeScreenGuide()}
        />
        <ToggleRow
          icon={<Volume2 />}
          label="المؤثرات الصوتية"
          on={prefs.sound}
          set={(val) => updatePrefs({ sound: val })}
        />
        <ToggleRow
          icon={<Vibrate />}
          label="الاهتزاز"
          on={prefs.haptics}
          set={(val) => updatePrefs({ haptics: val })}
        />
        <ToggleRow
          icon={<Bell />}
          label="التذكير اليومي"
          on={prefs.reminders}
          set={(val) => updatePrefs({ reminders: val })}
        />
      </SettingsGroup>

      {/* Group 3: Account & App */}
      <SettingsGroup title="الحساب والبيانات">
        <ToggleRow
          icon={<ShieldCheck />}
          label="الظهور في التوب ٣٠٠"
          on={top300Privacy.showInTop300}
          set={(val) => {
            updateTop300Privacy({ showInTop300: val });
            toast.success(
              val ? "تم تفعيل ظهورك في التوب ٣٠٠" : "تم إخفاء ظهورك من قائمة التوب ٣٠٠",
            );
          }}
        />
        <Link
          to="/guide"
          className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right transition hover:bg-muted/40 active:bg-muted"
        >
          <IconBox>
            <Compass className="text-primary" />
          </IconBox>
          <span className="flex-1 text-[13px] font-medium">دلّيني · دليل التائهين</span>
          <span className="max-w-[42%] truncate text-[11px] text-muted-foreground">
            {(prefs.uiLang || "ar").split("-")[0] === "ar"
              ? "شرح كل الأقسام"
              : "All sections guide"}
          </span>
          <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground" />
        </Link>
        <SettingsRow
          icon={<Sparkles />}
          label="ما الجديد؟"
          value="الإضافات"
          onClick={() => setSheet("whats-new")}
        />
        <SettingsRow
          icon={<Heart className="text-rose-500" />}
          label="دعم المطور"
          value="قريباً"
          onClick={() => toast.info("ميزة التبرّع لدعم المطور ستتوفر قريباً")}
        />
        {user && (
          <button
            type="button"
            disabled={signingOut}
            onClick={async () => {
              if (signingOut) return;
              setSigningOut(true);
              try {
                await signOut();
                toast.success("تم تسجيل الخروج بنجاح");
              } finally {
                setSigningOut(false);
              }
            }}
            className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right text-destructive transition hover:bg-destructive/5 active:bg-destructive/10 disabled:opacity-60"
          >
            <IconBox>
              {signingOut ? <LoaderCircle className="animate-spin" /> : <LogOut />}
            </IconBox>
            <span className="flex-1 text-[13px] font-medium">
              {user.id === "guest"
                ? "تسجيل الدخول / إنشاء حساب"
                : signingOut
                  ? "جارٍ تسجيل الخروج..."
                  : "تسجيل الخروج"}
            </span>
          </button>
        )}
      </SettingsGroup>

      {/* Compact Live App Stats — Strictly Developer Only */}
      {isSupportAdmin && (
        <AppStatsSection
          isAdmin={isSupportAdmin}
          liveOnlineCount={liveOnlineCount}
          onOpenLiveRadar={() => setSheet("admin-live")}
          onOpenUsersDirectory={() => setSheet("admin-users")}
        />
      )}

      <footer className="mt-5 text-center text-[11px] leading-relaxed text-muted-foreground">
        <p>
          {(prefs.uiLang || "ar").split("-")[0] === "ar"
            ? "nearfa · الإصدار 1.0 · تصميم عباس كريم "
            : "nearfa · Version 1.0 · Designed by Abbas Kareem "}
          <a
            href="https://t.me/vio4e"
            target="_blank"
            rel="noopener noreferrer"
            dir="ltr"
            className="font-medium text-primary underline underline-offset-2"
          >
            @vio4e
          </a>
          {" · "}
          <a
            href="https://t.me/langab1"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-primary underline underline-offset-2"
          >
            {(prefs.uiLang || "ar").split("-")[0] === "ar"
              ? "قناة التلگرام"
              : "Telegram Channel"}
          </a>
        </p>
      </footer>

      {/* Languages Sheet */}
      {sheet === "langs" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="قائمة اللغات"
          className="fixed inset-0 z-50 flex items-stretch justify-center bg-background/80 backdrop-blur-sm sm:p-4"
          onClick={() => setSheet(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface mx-auto flex h-[100dvh] w-full max-w-md animate-rise flex-col overflow-hidden sm:h-[calc(100dvh-2rem)] sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-5 pb-3.5 pt-[calc(1rem+env(safe-area-inset-top))]">
              <div>
                <h2 className="text-lg font-bold">اللغات</h2>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {LANGUAGES.filter((l) => isLangAvailable(l.code)).length} مفعّلة · {LANGUAGES.length} لغة
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheet(null)}
                aria-label="إغلاق"
                className="grid size-11 place-items-center rounded-full bg-muted transition active:scale-95"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mx-4 my-3 flex shrink-0 items-center gap-2 rounded-xl bg-muted px-3">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={langSearch}
                onChange={(e) => setLangSearch(e.target.value)}
                placeholder="ابحث عن لغة"
                className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {langSearch && (
                <button
                  type="button"
                  onClick={() => setLangSearch("")}
                  aria-label="مسح البحث"
                  className="grid size-8 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <ul className="flex-1 overflow-y-auto px-2.5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              {filteredLangs.map((lang) => {
                const available = isLangAvailable(lang.code);
                const isSelected = prefs.active === lang.code;
                const localizedName = getLocalizedLangName(lang.code, prefs.uiLang);
                return (
                  <li key={lang.code}>
                    {available ? (
                      <button
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          stopAllSpeech();
                          const changed = prefs.active !== lang.code;
                          updatePrefs({ active: lang.code });
                          recordStudyActivity(lang.code);
                          setSheet(null);
                          if (changed) {
                            queryClient.clear();
                            setRestartPrompt({ kind: "learning", label: `${lang.flag} ${localizedName}` });
                          } else {
                            toast.success(`${lang.flag} ${localizedName}`);
                          }
                        }}
                        className={cn(
                          "flex min-h-[60px] w-full items-center gap-3 rounded-xl px-3 py-3 text-start transition active:scale-[0.99]",
                          isSelected ? "bg-primary/10 ring-1 ring-primary/35" : "hover:bg-muted/60",
                        )}
                      >
                        <span className="text-2xl">{lang.flag}</span>
                        <span className="flex-1">
                          <span className="block text-sm font-semibold">{localizedName}</span>
                          <span className="block text-xs text-muted-foreground">
                            <span data-no-ui-translate="true">{lang.native}</span> · {lang.speakers} متحدث
                          </span>
                        </span>
                        {isSelected ? (
                          <span className="flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">
                            <Check className="size-3" /> مفعّلة
                          </span>
                        ) : (
                          <span className="rounded-full border border-primary/40 px-2.5 py-1 text-[11px] font-medium text-primary">
                            اختر
                          </span>
                        )}
                      </button>
                    ) : (
                      <div
                        aria-disabled="true"
                        className="flex min-h-[60px] w-full items-center gap-3 rounded-xl px-3 py-3 opacity-55"
                      >
                        <span className="text-2xl grayscale">{lang.flag}</span>
                        <span className="flex-1">
                          <span className="block text-sm font-medium">{localizedName}</span>
                          <span className="block text-xs text-muted-foreground">
                            <span data-no-ui-translate="true">{lang.native}</span> · {lang.speakers} متحدث
                          </span>
                        </span>
                        <span className="rounded-full border border-border px-2.5 py-1 text-[11px] text-muted-foreground">
                          قريباً
                        </span>
                      </div>
                    )}
                  </li>
                );
              })}
              {filteredLangs.length === 0 && (
                <li className="px-4 py-12 text-center text-sm text-muted-foreground">
                  لا توجد لغة مطابقة لبحثك
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* User Interface Language Sheet */}
      {sheet === "ui-lang" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="لغة التطبيق"
          className="fixed inset-0 z-50 flex items-stretch justify-center bg-background/80 backdrop-blur-sm sm:p-4"
          onClick={() => setSheet(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface mx-auto flex h-[100dvh] w-full max-w-md animate-rise flex-col overflow-hidden sm:h-[calc(100dvh-2rem)] sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border/60 px-5 pb-3.5 pt-[calc(1rem+env(safe-area-inset-top))]">
              <div>
                <h2 className="text-lg font-bold">لغة التطبيق</h2>
                <p className="text-xs text-muted-foreground tabular-nums">
                  {UI_LANGUAGES.length} لغة عالمية · اختر لغتك من أي بلد
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheet(null)}
                aria-label="إغلاق"
                className="grid size-11 place-items-center rounded-full bg-muted transition active:scale-95"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mx-4 my-3 flex shrink-0 items-center gap-2 rounded-xl bg-muted px-3">
              <Search className="size-4 text-muted-foreground" />
              <input
                value={uiLangSearch}
                onChange={(e) => setUiLangSearch(e.target.value)}
                placeholder="ابحث بلغتك أو بلدك... (مثال: ألمانيا، اليابان، Deutsch)"
                className="h-11 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {uiLangSearch && (
                <button
                  type="button"
                  onClick={() => setUiLangSearch("")}
                  aria-label="مسح البحث"
                  className="grid size-8 place-items-center rounded-full text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>

            <ul className="flex-1 overflow-y-auto px-2.5 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
              {filteredUiLangs.map((item) => {
                const isSelected = (prefs.uiLang || "ar") === item.code;
                const isSwitching = switchingUiLang === item.code;
                return (
                  <li key={item.code}>
                    <button
                      type="button"
                      disabled={Boolean(switchingUiLang)}
                      aria-pressed={isSelected}
                      onPointerEnter={() => {
                        if (item.code !== "ar") void loadUiLanguagePack(item.code);
                      }}
                      onClick={async () => {
                        const changed = (prefs.uiLang || "ar") !== item.code;
                        if (item.code === "ar" || isUiPackReadySync(item.code)) {
                          updatePrefs({ uiLang: item.code });
                          setSheet(null);
                          if (changed) {
                            queryClient.clear();
                            setRestartPrompt({ kind: "ui", label: `${item.flag} ${item.native}` });
                          } else {
                            toast.success(`${item.flag} ${item.native}`);
                          }
                          return;
                        }
                        setSwitchingUiLang(item.code);
                        try {
                          await loadUiLanguagePack(item.code);
                        } finally {
                          setSwitchingUiLang(null);
                          updatePrefs({ uiLang: item.code });
                          setSheet(null);
                          if (changed) {
                            queryClient.clear();
                            setRestartPrompt({ kind: "ui", label: `${item.flag} ${item.native}` });
                          } else {
                            toast.success(`${item.flag} ${item.native}`);
                          }
                        }
                      }}
                      className={cn(
                        "flex min-h-[60px] w-full items-center gap-3 rounded-xl px-3 py-3 text-start transition active:scale-[0.99]",
                        isSelected ? "bg-primary/10 ring-1 ring-primary/35" : "hover:bg-muted/60",
                      )}
                    >
                      <span className="text-2xl">{item.flag}</span>
                      <span className="min-w-0 flex-1">
                        <span
                          data-no-ui-translate="true"
                          className="block truncate text-sm font-semibold"
                        >
                          {item.native}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {item.nameAr} · {item.countries.slice(0, 3).join("، ")}
                        </span>
                      </span>
                      {isSwitching ? (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary">
                          <LoaderCircle className="size-3 animate-spin" />
                        </span>
                      ) : isSelected ? (
                        <span className="flex shrink-0 items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold text-primary-foreground">
                          <Check className="size-3" /> مفعّلة
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-full border border-primary/40 px-2.5 py-1 text-[11px] font-medium text-primary">
                          اختر
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
              {filteredUiLangs.length === 0 && (
                <li className="px-4 py-10 text-center text-sm text-muted-foreground">
                  <p>لا توجد لغة مطابقة في القائمة الأساسية</p>
                  {uiLangSearch.trim().length >= 2 && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={resolvingCustomUiLang}
                      className="mt-3 rounded-xl"
                      onClick={async () => {
                        const q = uiLangSearch.trim();
                        setResolvingCustomUiLang(true);
                        try {
                          const res = await fetch("/api/ui-translate/resolve", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ query: q }),
                          });
                          if (!res.ok) {
                            toast.error("أدخل اسم لغة صحيح أو رمزها (مثل: mn, is, lt)");
                            return;
                          }
                          const data = (await res.json()) as {
                            code: string;
                            native: string;
                          };
                          const changed = (prefs.uiLang || "ar") !== data.code;
                          updatePrefs({ uiLang: data.code });
                          setSheet(null);
                          if (changed) {
                            queryClient.clear();
                            setRestartPrompt({ kind: "ui", label: `🌐 ${data.native}` });
                          } else {
                            toast.success(`🌐 ${data.native}`);
                          }
                        } catch {
                          toast.error("تعذّر تحديد اللغة حالياً");
                        } finally {
                          setResolvingCustomUiLang(false);
                        }
                      }}
                    >
                      {resolvingCustomUiLang && <LoaderCircle className="size-3.5 animate-spin" />}
                      <span>تفعيل لغة «{uiLangSearch.trim()}»</span>
                    </Button>
                  )}
                </li>
              )}
            </ul>
          </div>
        </div>
      )}

      {/* Cloud Backup & Sync Modal Sheet */}
      {sheet === "sync" && <CloudSyncModalSheet onClose={() => setSheet(null)} />}

      {/* Cloud Subscription & Admin Manager Sheet */}
      {sheet === "subscription" && (
        <SubscriptionModalSheet
          isAdmin={isSupportAdmin}
          subscription={subscription}
          isPro={isPro}
          onRefresh={() => {
            void refreshSubscription();
          }}
          onOpenDeveloperChat={() => {
            if (!isSupportAdmin && DEVELOPER_CHAT_PAUSED_FOR_USERS) {
              toast(DEVELOPER_CHAT_PAUSED_MESSAGE);
              return;
            }
            setSheet("developer-chat");
          }}
          onClose={() => setSheet(null)}
        />
      )}

      {/* What's New Sheet (kept inside Settings only) */}
      {sheet === "whats-new" && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm"
          onClick={() => setSheet(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="ما الجديد اليوم؟"
            onClick={(e) => e.stopPropagation()}
            className="surface mx-auto flex max-h-[85vh] w-full max-w-md animate-rise flex-col rounded-t-3xl"
          >
            <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-muted-foreground/40" />
            <div className="flex items-center justify-between px-5 py-4">
              <div>
                <h2 className="text-lg font-semibold">ما الجديد؟</h2>
                <p className="text-xs text-muted-foreground">آخر الإضافات والتحديثات</p>
              </div>
              <button
                type="button"
                onClick={() => setSheet(null)}
                aria-label="إغلاق"
                className="grid size-10 place-items-center rounded-full bg-muted"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="overflow-y-auto px-4 pb-4">
              <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border/70 bg-background/60">
                {WHATS_NEW_UPDATES.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSheet(null);
                        setWhatsNewStoryStep(item.slideIndex);
                      }}
                      className="flex min-h-[58px] w-full items-center gap-3 px-3.5 py-3 text-right transition hover:bg-muted/40 active:opacity-75"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/12 text-primary">
                        {item.id === "tablet-mode" ? (
                          <Tablet className="size-5" />
                        ) : (
                          <Sparkles className="size-5" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">{item.title}</span>
                        <span className="mt-0.5 block text-xs text-muted-foreground line-clamp-2">
                          {item.subtitle}
                        </span>
                      </span>
                      <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                    </button>
                  </li>
                ))}
              </ul>

              <details className="mt-3.5 rounded-2xl border border-border/70 bg-background/40">
                <summary className="cursor-pointer select-none px-3.5 py-3 text-xs font-semibold text-muted-foreground">
                  التحديثات السابقة
                </summary>
                <div className="border-t border-border/60 px-3.5 py-2.5">
                  <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border/60 bg-background/60">
                    {PREVIOUS_WHATS_NEW_UPDATES.map((item) => (
                      <li key={item.id} className="flex items-center gap-3 px-3 py-2 text-right">
                        <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-gradient-to-br from-[#F6F1E2] to-[#E6DEC4] text-base">
                          <span aria-hidden="true">{item.flag ?? "✨"}</span>
                          <img
                            src={item.image}
                            alt={item.imageAlt}
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                            className="absolute inset-0 size-full object-cover"
                          />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-semibold">{item.title}</p>
                          <p className="mt-0.5 text-[11px] text-muted-foreground line-clamp-2">
                            {item.subtitle}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            </div>

            <div className="border-t border-border/70 px-5 py-3.5">
              <Button
                type="button"
                className="h-11 w-full rounded-2xl text-sm font-semibold"
                onClick={() => {
                  setSheet(null);
                  setWhatsNewStoryStep(0);
                }}
              >
                <Sparkles className="size-4" />
                <span>عرض القصص التفاعلية</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Goals & Today's Lessons Sheet */}
      {sheet === "goals" && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm sm:items-center sm:justify-center sm:p-4"
          onClick={() => setSheet(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="أهداف الدراسة ودروس اليوم"
            onClick={(e) => e.stopPropagation()}
            className="surface mx-auto max-h-[90dvh] w-full max-w-lg animate-rise overflow-y-auto rounded-t-3xl pb-6 pt-3 sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
          >
            <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-muted-foreground/40 sm:hidden" />
            <div className="flex items-center justify-between px-4 pb-2">
              <span className="text-xs font-semibold text-muted-foreground">تخصيص الخطة والأهداف</span>
              <button
                type="button"
                onClick={() => setSheet(null)}
                aria-label="إغلاق"
                className="grid size-9 place-items-center rounded-full bg-muted transition active:scale-95"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="px-2">
              <Goals initialMode="settings" className="border-0 bg-transparent shadow-none" />
            </div>
          </div>
        </div>
      )}

      {isPrimaryDev && sheet === "customize" && (
        <Suspense fallback={null}>
          <LazyCustomizationSheet
            open={true}
            initialTab={customizeInitialTab}
            onClose={() => setSheet(null)}
          />
        </Suspense>
      )}
      <AiVoicePickerSheet open={sheet === "voice"} onClose={() => setSheet(null)} />
      <WhatsNewModal
        open={whatsNewStoryStep !== null}
        initialStep={whatsNewStoryStep ?? 0}
        onClose={() => setWhatsNewStoryStep(null)}
      />
      {sheet === "developer-chat" && (
        <DeveloperChatSheet
          onClose={() => {
            setSheet(null);
            void refreshSupportIndicators();
          }}
          onStatusSync={() => {
            void refreshSupportIndicators();
          }}
        />
      )}
      {sheet === "admin-users" && isSupportAdmin && (
        <AdminUserInspectorSheet onClose={() => setSheet(null)} />
      )}
      {sheet === "admin-live" && isSupportAdmin && (
        <AdminLiveUsersSheet
          onClose={() => {
            setSheet(null);
          }}
        />
      )}
      {sheet === "admin-gifts" && isPrimaryDev && (
        <AdminGiftComposerSheet onClose={() => setSheet(null)} />
      )}
      {sheet === "admin-broadcasts" && isPrimaryDev && (
        <AdminBroadcastSheet onClose={() => setSheet(null)} />
      )}
      {sheet === "dev-mod-chat" && (isPrimaryDev || reportsOnlyMod) && (
        <DevModChatSheet
          myRole={isPrimaryDev ? "dev" : "mod"}
          onClose={() => {
            setSheet(null);
            void refreshModChatUnread();
          }}
          onReadSync={() => {
            void refreshModChatUnread();
          }}
        />
      )}
      {sheet === "reports-only" && reportsOnlyMod && (
        <StoryReportsOnlySheet onClose={() => setSheet(null)} />
      )}
      {wardrobeOpen && (
        <Suspense fallback={null}>
          <LazyWardrobeSheet open={wardrobeOpen} onClose={() => setWardrobeOpen(false)} />
        </Suspense>
      )}
      {restartPrompt && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="إعادة تشغيل التطبيق"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setRestartPrompt(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface w-full max-w-sm animate-rise rounded-3xl border border-border p-5 text-center shadow-2xl"
          >
            <div className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-primary/12 text-primary">
              <RefreshCw className="size-6" />
            </div>
            <h2 className="text-base font-extrabold text-foreground">أعد تشغيل التطبيق</h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {restartPrompt.kind === "learning"
                ? `تم تغيير لغة التعلّم إلى ${restartPrompt.label}. أعد تشغيل التطبيق لتحديث القصص والمحتوى بالكامل.`
                : `تم تغيير لغة التطبيق إلى ${restartPrompt.label}. أعد تشغيل التطبيق لتطبيق اللغة الجديدة بالكامل.`}
            </p>
            <div className="mt-4 flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setRestartPrompt(null)}
                className="h-10 flex-1 rounded-xl text-xs font-bold"
              >
                لاحقاً
              </Button>
              <Button
                type="button"
                onClick={() => {
                  queryClient.clear();
                  window.location.reload();
                }}
                className="h-10 flex-1 gap-1.5 rounded-xl text-xs font-bold"
              >
                <RefreshCw className="size-3.5" />
                <span>موافق</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

/* ---------- Classic Account Section ---------- */

function AccountSection() {
  const { user, profile, ready, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);

  if (!ready) {
    return <div className="surface mt-4 h-26 animate-pulse rounded-2xl" />;
  }

  if (!user) {
    return (
      <section className="surface mt-4 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <UserAvatar name="متعلّم" className="size-12 shrink-0" />
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold">حسابك السحابي</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              سجّل بحساب Google لينحفظ تقدّمك وتسترجعه تلقائياً من أي جهاز
            </p>
          </div>
          <Link
            to="/profile"
            className="inline-flex h-9 shrink-0 items-center rounded-xl border border-border bg-secondary px-3 text-xs font-bold text-foreground transition hover:bg-secondary/80 whitespace-nowrap"
          >
            البروفايل
          </Link>
        </div>

        <div className="mt-3.5">
          <GoogleButton
            busy={busy}
            label="دخول واسترجاع التقدّم عبر Google"
            onClick={async () => {
              setBusy(true);
              const err = await signInWithGoogle();
              setBusy(false);
              if (err) toast.error(err);
              else toast.success("تم ربط Google وحفظ تقدّمك تلقائياً");
            }}
          />
        </div>
      </section>
    );
  }

  const isQuickLocalAccount = Boolean(user?.id?.startsWith("u_"));

  return (
    <section className="surface mt-3 overflow-hidden rounded-2xl">
      <Link
        to="/profile"
        className="group relative flex min-h-[82px] items-center justify-between gap-3 overflow-hidden px-3.5 py-3 transition active:scale-[0.995]"
      >
        {profile?.coverSrc ? (
          <img
            src={profile.coverSrc}
            alt="غلاف الحساب"
            className="absolute inset-0 size-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            referrerPolicy="no-referrer"
          />
        ) : (
          <div
            aria-hidden="true"
            className="hero-stripes absolute inset-0 bg-gradient-to-br from-primary/25 via-secondary to-accent/30"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-black/75 via-black/45 to-black/35"
        />

        <div className="relative z-10 flex min-w-0 items-center gap-2.5">
          <UserAvatar
            src={profile?.avatarSrc}
            name={profile?.name}
            className="size-12 shrink-0 ring-2 ring-white/85 shadow-md"
          />
          <p className="truncate text-[15px] font-extrabold text-white drop-shadow-xs">
            {profile?.name || "المتعلّم"}
          </p>
        </div>

        <span className="relative z-10 inline-flex h-8 shrink-0 items-center gap-1 rounded-xl bg-white/95 px-3 text-xs font-bold text-slate-900 shadow-sm transition group-hover:bg-white whitespace-nowrap">
          <span>البروفايل</span>
          <ChevronLeft className="size-3.5" />
        </span>
      </Link>
      {isQuickLocalAccount && (
        <div className="border-t border-border bg-secondary/40 p-2.5">
          <GoogleButton
            busy={busy}
            label="ربط بحساب Google الآن (لحفظ التقدّم نهائياً)"
            onClick={async () => {
              setBusy(true);
              const err = await signInWithGoogle();
              setBusy(false);
              if (err) toast.error(err);
              else toast.success("تم ربط حساب Google ونقل تقدّمك بنجاح");
            }}
          />
        </div>
      )}
    </section>
  );
}

/* ---------- Compact Live Stats Strip ---------- */

function formatUsageDuration(seconds: number | null, loading: boolean, error: boolean): string {
  if (seconds === null) {
    if (error) return "—";
    if (loading) return "…";
    return "0 س · 0 د";
  }
  const safeSec = Math.max(0, Math.floor(seconds));
  const totalMinutes = Math.floor(safeSec / 60);
  if (safeSec > 0 && totalMinutes === 0) return "أقل من دقيقة";
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${hours.toLocaleString("en-US")} س · ${mins} د`;
}

function AppStatsSection({
  isAdmin,
  liveOnlineCount,
  onOpenLiveRadar,
  onOpenUsersDirectory,
}: {
  isAdmin: boolean;
  liveOnlineCount: number | null;
  onOpenLiveRadar: () => void;
  onOpenUsersDirectory: () => void;
}) {
  const {
    dailyUsers,
    totalUsers,
    registeredUsersCount,
    dailyUsageSeconds,
    totalUsageSeconds,
    loading,
    error,
  } = useAppUserStats();
  const [refreshingStats, setRefreshingStats] = useState(false);
  const displayTotalUsers = Math.max(
    totalUsers ?? 0,
    dailyUsers ?? 0,
  );

  const handleRefreshStats = async () => {
    if (!isAdmin || refreshingStats) return;
    setRefreshingStats(true);
    try {
      await refreshAdminFirestoreStatsNow();
    } finally {
      setRefreshingStats(false);
    }
  };

  const formatStat = (value: number | null) => {
    if (loading && value === null) return "…";
    if (error && value === null) return "—";
    return (value ?? 0).toLocaleString("en-US");
  };

  return (
    <section aria-label="إحصائيات المستخدمين المباشرة" className="mt-4">
      <div className="mb-1 flex items-center justify-between px-1">
        <h2 className="text-[11px] font-semibold text-muted-foreground">
          إحصائيات التطبيق (للمطوّر فقط)
        </h2>
        {isAdmin && (
          <button
            type="button"
            disabled={refreshingStats}
            onClick={() => void handleRefreshStats()}
            className="inline-flex items-center gap-1 rounded-lg bg-muted px-2 py-0.5 text-[10px] font-bold text-foreground transition hover:bg-muted/80 active:scale-95 disabled:opacity-60"
          >
            <RefreshCw className={cn("size-3", refreshingStats && "animate-spin")} />
            <span>تحديث الإحصائيات</span>
          </button>
        )}
      </div>
      <div className="surface overflow-hidden rounded-2xl">
        <div className="grid grid-cols-2">
          {isAdmin ? (
            <button
              type="button"
              onClick={onOpenLiveRadar}
              className="border-b border-e border-border px-3 py-2.5 text-center transition hover:bg-muted/45 active:bg-muted"
            >
              <p className="text-[11px] text-muted-foreground">مستخدمو اليوم</p>
              <p className="font-display mt-0.5 text-base font-bold tabular-nums text-foreground">
                {formatStat(dailyUsers)}
              </p>
              <p className="mt-0.5 text-[10px] font-bold text-emerald-500">
                {liveOnlineCount !== null
                  ? `متصل الآن: ${liveOnlineCount.toLocaleString("en-US")} · البلدان ›`
                  : "عرض المتصلين والبلدان ›"}
              </p>
            </button>
          ) : (
            <div className="border-b border-e border-border px-3 py-2.5 text-center">
              <p className="text-[11px] text-muted-foreground">مستخدمو اليوم</p>
              <p className="font-display mt-0.5 text-base font-bold tabular-nums text-foreground">
                {formatStat(dailyUsers)}
              </p>
            </div>
          )}
          {isAdmin ? (
            <button
              type="button"
              onClick={onOpenUsersDirectory}
              className="border-b border-border px-3 py-2.5 text-center transition hover:bg-muted/45 active:bg-muted"
            >
              <p className="text-[11px] text-muted-foreground">إجمالي المستخدمين</p>
              <p className="font-display mt-0.5 text-base font-bold tabular-nums text-foreground">
                {formatStat(displayTotalUsers)}
              </p>
              <p className="mt-0.5 text-[10px] font-bold text-primary tabular-nums">
                {registeredUsersCount !== null
                  ? `حسابات مسجّلة: ${registeredUsersCount.toLocaleString("en-US")} · تصفّح ›`
                  : "عرض كل الحسابات ›"}
              </p>
            </button>
          ) : (
            <div className="border-b border-border px-3 py-2.5 text-center">
              <p className="text-[11px] text-muted-foreground">إجمالي المستخدمين</p>
              <p className="font-display mt-0.5 text-base font-bold tabular-nums text-foreground">
                {formatStat(displayTotalUsers)}
              </p>
            </div>
          )}
          <div className="border-e border-border px-3 py-2.5 text-center">
            <p className="text-[11px] text-muted-foreground">استخدام اليوم</p>
            <p className="font-display mt-0.5 text-[13px] font-bold tabular-nums text-foreground">
              {formatUsageDuration(dailyUsageSeconds, loading, error)}
            </p>
          </div>
          <div className="px-3 py-2.5 text-center">
            <p className="text-[11px] text-muted-foreground">إجمالي الاستخدام</p>
            <p className="font-display mt-0.5 text-[13px] font-bold tabular-nums text-foreground">
              {formatUsageDuration(totalUsageSeconds, loading, error)}
            </p>
          </div>
        </div>

        {/* Strictly Developer-Only Live Data Access Row inside 'مستخدمو اليوم' section */}
        {isAdmin && (
          <button
            type="button"
            onClick={onOpenLiveRadar}
            className="flex w-full items-center justify-between gap-2 border-t border-border bg-emerald-500/8 px-3.5 py-2.5 text-right transition hover:bg-emerald-500/14 active:bg-emerald-500/20"
          >
            <span className="flex min-w-0 items-center gap-2">
              <Radio className="size-3.5 shrink-0 text-emerald-500" />
              <span className="truncate text-xs font-bold text-foreground">
                قائمة داتا المتصلين الآن والبلدان (للمطوّر فقط)
              </span>
            </span>
            <ChevronLeft className="size-3.5 shrink-0 text-emerald-500" />
          </button>
        )}
      </div>
    </section>
  );
}

/* ---------- Clean Reusable UI Primitives ---------- */

function SettingsGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-4">
      <h2 className="mb-1 px-1 text-[11px] font-semibold text-muted-foreground">{title}</h2>
      <div className="surface divide-y divide-border overflow-hidden rounded-2xl">
        {children}
      </div>
    </section>
  );
}

function IconBox({ children }: { children: React.ReactNode }) {
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-muted/80 [&>svg]:size-3.5">
      {children}
    </span>
  );
}

function SettingsRow({
  icon,
  label,
  value,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right transition hover:bg-muted/40 active:bg-muted"
    >
      <IconBox>{icon}</IconBox>
      <span className="flex-1 text-[13px] font-medium">{label}</span>
      <span className="max-w-[42%] truncate text-[11px] text-muted-foreground">{value}</span>
      <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground" />
    </button>
  );
}

function ToggleRow({
  icon,
  label,
  on,
  set,
}: {
  icon: React.ReactNode;
  label: string;
  on: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => set(!on)}
      className="flex min-h-[44px] w-full items-center gap-2.5 px-3.5 py-2.5 text-right transition hover:bg-muted/40"
    >
      <IconBox>{icon}</IconBox>
      <span className="flex-1 text-[13px] font-medium">{label}</span>
      <span
        className={cn(
          "relative h-6 w-10 shrink-0 rounded-full transition",
          on ? "bg-primary" : "bg-muted",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 size-5 rounded-full transition-all",
            on ? "right-0.5 bg-primary-foreground" : "right-[18px] bg-muted-foreground",
          )}
        />
      </span>
    </button>
  );
}

function GoogleButton({
  onClick,
  busy,
  className,
  label = "ربط سريع عبر Google",
}: {
  onClick: () => void;
  busy: boolean;
  className?: string;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      className={cn(
        "flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-google-border bg-google px-3 text-sm font-medium text-google-foreground transition active:scale-[0.98] disabled:opacity-70",
        className,
      )}
    >
      {busy ? (
        <LoaderCircle className="size-[18px] animate-spin" aria-hidden="true" />
      ) : (
        <svg aria-hidden="true" width="18" height="18" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
          <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
          <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
          <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
          <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
        </svg>
      )}
      {label}
    </button>
  );
}

function formatSyncTimeLabel(ts: number | null): string {
  if (!ts) return "لم تتم المزامنة بعد";
  try {
    return new Date(ts).toLocaleTimeString("ar-IQ", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "تم الحفظ";
  }
}

/* ---------- Cloud Sync Modal Sheet (Automatic & Zero-File) ---------- */

function CloudSyncModalSheet({ onClose }: { onClose: () => void }) {
  const [prefs] = usePrefs();
  const { signInWithGoogle } = useAuth();
  const syncState = useCloudSyncState();
  const { summary } = useAchievements(prefs.active);

  const [busyGoogle, setBusyGoogle] = useState(false);

  const handleLinkGoogle = async () => {
    setBusyGoogle(true);
    try {
      const err = await signInWithGoogle();
      if (err) {
        toast.error(err);
      } else {
        const ok = await syncCloudProgressNow("google-upgrade");
        if (ok) {
          toast.success("تم ربط Google وحفظ تقدمك في السحابة بنجاح");
        } else {
          toast.error(
            getCloudSyncState().errorMessage || "تم تسجيل الدخول، لكن تعذّر الحفظ السحابي حالياً",
          );
        }
      }
    } finally {
      setBusyGoogle(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="الحفظ والمزامنة السحابية"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto max-h-[90vh] w-full max-w-md animate-rise overflow-y-auto rounded-t-3xl px-5 pb-8 pt-3"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/40" />
        <div className="mt-3 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold">الحفظ والمزامنة السحابية</h2>
            <p className="text-xs text-muted-foreground">
              {syncState.isGoogleCloud
                ? "حسابك مربوط بالسحابة الدائمة — كل شيء محفوظ تلقائياً"
                : syncState.ownerKey.startsWith("u_p_")
                  ? "محفوظ تلقائياً عبر البريد والرمز السري"
                  : "سجّل الدخول لينحفظ تقدّمك واشتراكك تلقائياً"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 place-items-center rounded-full bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2 rounded-xl border border-border/70 bg-background/60 p-2.5 text-center">
          <div>
            <p className="text-[10px] text-muted-foreground">المراحل</p>
            <p className="font-display text-sm font-bold tabular-nums">{summary.completedStages}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">النجوم</p>
            <p className="font-display text-sm font-bold tabular-nums">{summary.totalStars}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">XP</p>
            <p className="font-display text-sm font-bold tabular-nums">{summary.xp}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">المراجعات</p>
            <p className="font-display text-sm font-bold tabular-nums">{summary.reviewsDone}</p>
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {!syncState.isGoogleCloud && (
            <GoogleButton
              busy={busyGoogle}
              onClick={handleLinkGoogle}
              label="ربط Google لحفظ واسترجاع التقدّم تلقائياً"
            />
          )}

          <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/8 p-3.5">
            <p className="text-xs font-bold text-foreground">
              {syncState.isGoogleCloud
                ? "مزامنة تلقائية ذكية · بدون أي أزرار يدوية"
                : syncState.ownerKey.startsWith("u_p_")
                  ? "مربوط بحساب البريد والرمز السري"
                  : "حفظ تلقائي بدون تعقيد"}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
              {syncState.isGoogleCloud
                ? "كل مراحل المسار، النجوم، المفردات، القصص، صورتك، ثيمك، واشتراكك تُحفظ فوراً على جهازك وتُزامَن تلقائياً مع السحابة عند إغلاق التطبيق أو كل ساعة دون الحاجة لأي خطوة يدوية."
                : syncState.ownerKey.startsWith("u_p_")
                  ? "تقدّمك واشتراكك محفوظان في السحابة الدائمة — فقط أدخل نفس البريد الإلكتروني والرمز السري من أي جهاز أو نسخة جديدة ليعود كل شيء فوراً."
                  : "سجّل بحساب Google أو بالبريد والرمز السري من أعلى صفحة الإعدادات، وسيُحفظ تقدّمك واشتراكك وقصصك تلقائياً دون أي ملفات أو خطوات يدوية."}
            </p>
            {syncState.lastSyncedAt && (
              <p className="mt-2 text-[10.5px] font-medium text-emerald-700 dark:text-emerald-300">
                آخر حفظ سحابي تلقائي: {formatSyncTimeLabel(syncState.lastSyncedAt)}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- Cloud Subscription & Admin Manager Modal Sheet ---------- */

function SubscriptionModalSheet({
  isAdmin,
  subscription,
  isPro,
  onRefresh,
  onOpenDeveloperChat,
  onClose,
}: {
  isAdmin: boolean;
  subscription: UserSubscription | null;
  isPro: boolean;
  onRefresh: () => void;
  onOpenDeveloperChat: () => void;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const { userId } = resolveSubscriptionAccountId(user);
  const [copiedId, setCopiedId] = useState(false);

  // Admin state
  const [allSubs, setAllSubs] = useState<UserSubscription[]>([]);
  const [loadingSubs, setLoadingSubs] = useState(false);
  const [targetUserId, setTargetUserId] = useState("");
  const [targetName, setTargetName] = useState("");
  const [targetPlan, setTargetPlan] = useState<"monthly" | "yearly" | "lifetime">("monthly");
  const [targetNote, setTargetNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadAdminList = React.useCallback(async () => {
    if (!isAdmin) return;
    setLoadingSubs(true);
    try {
      const list = await listSubscriptionsAdmin();
      setAllSubs(list);
    } catch {
      // ignore
    } finally {
      setLoadingSubs(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadAdminList();
  }, [loadAdminList]);

  const handleCopyUserId = async () => {
    try {
      await navigator.clipboard.writeText(userId);
      setCopiedId(true);
      toast.success("تم نسخ معرّف حسابك");
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast.error("تعذّر النسخ التلقائي");
    }
  };

  const handleAdminGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId.trim() || submitting) return;
    setSubmitting(true);
    try {
      await grantSubscriptionAdmin({
        userId: targetUserId.trim(),
        plan: targetPlan,
        userName: targetName.trim() || undefined,
        note: targetNote.trim() || undefined,
      });
      setTargetUserId("");
      setTargetName("");
      setTargetNote("");
      await loadAdminList();
      onRefresh();
      toast.success("تم تفعيل اشتراك Pro وحفظه في السحابة الدائمة");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر تفعيل الاشتراك");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminRevoke = async (uid: string) => {
    setSubmitting(true);
    try {
      await revokeSubscriptionAdmin(uid);
      await loadAdminList();
      onRefresh();
      toast.success("تم إيقاف الاشتراك");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إيقاف الاشتراك");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-background/70 backdrop-blur-sm sm:items-center sm:justify-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isAdmin ? "إدارة الاشتراكات" : "الاشتراك"}
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto max-h-[90dvh] w-full max-w-md animate-rise overflow-y-auto rounded-t-3xl px-5 pb-8 pt-3 sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
      >
        <div className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/40 sm:hidden" />
        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="grid size-9 place-items-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Crown className="size-4.5" />
            </span>
            <div>
              <h2 className="text-base font-bold">
                {isAdmin ? "إدارة اشتراكات Pro" : "حالة الاشتراك"}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                محفوظ بالسحابة الدائمة ولا يضيع مع أي تحديث
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-9 place-items-center rounded-full bg-muted"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Current Account Subscription Status */}
        <div
          className={cn(
            "mt-4 rounded-2xl border p-3.5",
            isPro
              ? "border-amber-500/35 bg-amber-500/10"
              : "border-border/70 bg-muted/35",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-muted-foreground">الباقة الحالية</span>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[11px] font-bold",
                isPro
                  ? "bg-amber-500 text-white"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {isPro && subscription ? formatSubscriptionPlanAr(subscription.plan) : "مجاني"}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-foreground">
            {isPro
              ? `اشتراكك نشط (${formatSubscriptionExpiryAr(subscription)}) ومرتبط بحسابك السحابي دائماً.`
              : "اشتراكك يرتبط بحسابك مباشرة في الخادم الدائم، فيبقى مفعّلاً حتى لو بدّلت جهازك أو نزّلت أي نسخة مستقبلية."}
          </p>
        </div>

        {/* Account ID Copy Card */}
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/60 px-3 py-2.5">
          <div className="min-w-0">
            <p className="text-[10px] text-muted-foreground">معرّف حسابك (للتفعيل)</p>
            <p className="truncate font-mono text-xs font-semibold" dir="ltr">
              {userId}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyUserId}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-muted px-2.5 text-xs font-semibold text-primary"
          >
            {copiedId ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            <span>{copiedId ? "تم النسخ" : "نسخ"}</span>
          </button>
        </div>

        {!isAdmin && (
          <Button
            type="button"
            className="mt-3.5 h-11 w-full rounded-xl text-sm font-semibold"
            onClick={() => {
              onClose();
              onOpenDeveloperChat();
            }}
          >
            <MessageCircle className="size-4" />
            <span>تكلّم مع المطور لتفعيل الاشتراك</span>
          </Button>
        )}

        {/* Admin Subscription Management */}
        {isAdmin && (
          <div className="mt-4 space-y-3 border-t border-border/70 pt-4">
            <form onSubmit={handleAdminGrant} className="space-y-2.5">
              <p className="text-xs font-bold">تفعيل اشتراك لمستخدم</p>
              <input
                type="text"
                dir="ltr"
                value={targetUserId}
                onChange={(e) => setTargetUserId(e.target.value)}
                placeholder="معرّف المستخدم (UID أو u_...)"
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={targetName}
                  maxLength={40}
                  onChange={(e) => setTargetName(e.target.value)}
                  placeholder="الاسم (اختياري)"
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={targetNote}
                  maxLength={120}
                  onChange={(e) => setTargetNote(e.target.value)}
                  placeholder="ملاحظة (اختياري)"
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "monthly", label: "شهري 30 يوم" },
                    { id: "yearly", label: "سنوي 365 يوم" },
                    { id: "lifetime", label: "مدى الحياة" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTargetPlan(opt.id)}
                    className={cn(
                      "h-9 rounded-xl text-[11px] font-semibold transition",
                      targetPlan === opt.id
                        ? "bg-primary text-primary-foreground shadow-xs"
                        : "border border-border bg-muted/50 text-foreground",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <Button
                type="submit"
                disabled={submitting || !targetUserId.trim()}
                className="h-10 w-full rounded-xl text-xs font-semibold"
              >
                {submitting ? (
                  <LoaderCircle className="size-4 animate-spin" />
                ) : (
                  <>
                    <Crown className="size-3.5" />
                    <span>تفعيل الاشتراك في السحابة</span>
                  </>
                )}
              </Button>
            </form>

            <div className="border-t border-border/60 pt-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-bold">
                  المشتركون المسجّلون ({allSubs.length})
                </p>
                <button
                  type="button"
                  onClick={() => void loadAdminList()}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary"
                >
                  <RefreshCw className={cn("size-3", loadingSubs && "animate-spin")} />
                  <span>تحديث</span>
                </button>
              </div>
              {loadingSubs ? (
                <div className="grid h-20 place-items-center">
                  <LoaderCircle className="size-5 animate-spin text-primary" />
                </div>
              ) : allSubs.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  لا يوجد مشتركون مفعّلون بعد
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {allSubs.map((sub) => {
                    const active = isSubscriptionActive(sub);
                    return (
                      <li
                        key={sub.userId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border/60 bg-background/60 px-3 py-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate text-xs font-bold">
                              {sub.userName || "مستخدم"}
                            </span>
                            <span
                              className={cn(
                                "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                                active
                                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                                  : "bg-muted text-muted-foreground",
                              )}
                            >
                              {active ? formatSubscriptionPlanAr(sub.plan) : "منتهي/موقوف"}
                            </span>
                          </div>
                          <p className="truncate font-mono text-[10px] text-muted-foreground" dir="ltr">
                            {sub.userId}
                          </p>
                        </div>
                        {active && (
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => void handleAdminRevoke(sub.userId)}
                            className="shrink-0 rounded-lg bg-destructive/10 px-2 py-1 text-[10px] font-semibold text-destructive hover:bg-destructive/20"
                          >
                            إيقاف
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
