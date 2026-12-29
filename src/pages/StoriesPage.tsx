import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Bookmark,
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Feather,
  Flag,
  Heart,
  LayoutGrid,
  List,
  LoaderCircle,
  Lock,
  PenLine,
  Plus,
  Route,
  Search,
  ShieldAlert,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { StoryLibraryMiniIndicators } from "../components/StoryActionBar";
import { STORY_LEVEL_CODES, StoryCover } from "../components/StoryCover";
import { StoryReportsOnlySheet } from "../components/StoryReportsOnlySheet";
import { Button } from "../components/ui/button";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import { useAuth } from "../lib/auth";
import {
  clearLocalStoryDraft,
  countStoryWords,
  isCommunityStoryAuthor,
  isReportsOnlyModerator,
  listCommunityStories,
  loadLocalStoryDraft,
  useDevUserPreview,
  type LocalStoryDraft,
} from "../lib/communityStories";
import {
  addExtraModeratorAdmin,
  banAuthorAndCleanupAdmin,
  type BannedAuthorEntry,
  checkIsModeratorAdmin,
  type ExtraAdminEntry,
  listBannedAuthorsAdmin,
  listExtraModeratorsAdmin,
  removeExtraModeratorAdmin,
  unbanAuthorAdmin,
} from "../lib/moderationAdmin";
import {
  isOxfordStoryDone,
  oxfordStoriesQuery,
  useOxfordProgress,
} from "../lib/oxfordData";
import {
  illustratedStoriesQuery,
  useIllustratedStoryProgress,
} from "../lib/illustratedStories";
import { isUnitStoryDone, usePathProgress } from "../lib/path";
import { getLocalizedLangName, LANGUAGES, usePrefs } from "../lib/prefs";
import { pathStoriesQuery, storiesQuery } from "../lib/queries";
import { useStageKeys } from "../lib/stageKeys";
import { useStoryLibrary } from "../lib/storyLibrary";
import {
  getOxfordStoryLockId,
  getPathStoryLockId,
  isNovelStoryId,
  MAX_UNCOMPLETED_STORIES,
  STORY_PATH_KEY_COST,
  useStoryPathState,
} from "../lib/storyPath";
import { useSpecialFullLearningAccess } from "../lib/userHandle";
import { cn } from "../lib/utils";

type StoriesViewMode = "grid3" | "list";
type StoriesTab = "app" | "path" | "community";
type PathTrackKind = "general" | "oxford";
type CommunityScope = "all" | "mine";
const VIEW_MODE_KEY = "lugha-stories-view-mode";
const STORIES_BATCH_SIZE = 24;

export function StoriesPage() {
  const [prefs] = usePrefs();
  const { user, ready } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const stageKeys = useStageKeys();
  const {
    unlockedSet: storyUnlockedSet,
    progressByStory: storyProgressById,
    uncompletedUnlockedIds,
    canUnlockMore,
    unlock: unlockStoryShared,
  } = useStoryPathState(prefs.active);
  const [unlockModalStory, setUnlockModalStory] = useState<{
    id: string;
    title: string;
    arabicTitle: string;
    to: string;
  } | null>(null);
  const { progress: pathProgress } = usePathProgress(prefs.active);
  const { progress: oxfordProgress } = useOxfordProgress(prefs.active);
  const illustratedDoneSet = useIllustratedStoryProgress(prefs.active);
  const storyLibrary = useStoryLibrary();
  const libraryMap = useMemo(
    () => new Map(storyLibrary.map((item) => [item.key, item])),
    [storyLibrary],
  );
  const isTablet = prefs.deviceMode === "tablet";
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: StoriesTab =
    tabParam === "community" ? "community" : tabParam === "path" ? "path" : "app";
  const trackParam = searchParams.get("track");
  const pathTrack: PathTrackKind = trackParam === "oxford" ? "oxford" : "general";

  const [level, setLevel] = useState(() => {
    const raw = searchParams.get("level");
    if (raw === null) return -1;
    if (raw === "0" || raw === "-2") return -2;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n <= 5 ? n : -1;
  });
  const [search, setSearch] = useState("");
  const [communityScope, setCommunityScope] = useState<CommunityScope>("all");
  const [communityLangFilter, setCommunityLangFilter] = useState("all");
  const [viewMode, setViewMode] = useState<StoriesViewMode>(() => {
    try {
      const saved = localStorage.getItem(VIEW_MODE_KEY);
      if (saved === "list") return "list";
      return "grid3";
    } catch {
      return "grid3";
    }
  });
  const [visibleCount, setVisibleCount] = useState(STORIES_BATCH_SIZE);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  const [isAdmin, setIsAdmin] = useState(false);
  const { isDev: isDevView, isRealDev: isPrimaryDev } = useDevUserPreview(user);
  const hasFullLearningAccess = useSpecialFullLearningAccess(user);
  const canOpenAllStories = isDevView || hasFullLearningAccess;
  const reportsOnlyMod = isReportsOnlyModerator(user);
  const [reportsSheetOpen, setReportsSheetOpen] = useState(false);
  const [moderationOpen, setModerationOpen] = useState(false);
  const [bansLoading, setBansLoading] = useState(false);
  const [bannedList, setBannedList] = useState<BannedAuthorEntry[]>([]);
  const [extraAdmins, setExtraAdmins] = useState<ExtraAdminEntry[]>([]);
  const [manualAuthorId, setManualAuthorId] = useState("");
  const [manualAuthorName, setManualAuthorName] = useState("");
  const [manualBanReason, setManualBanReason] = useState("نشر محتوى مخالف لمعايير المجتمع.");
  const [manualRemoveStories, setManualRemoveStories] = useState(true);
  const [manualBanning, setManualBanning] = useState(false);
  const [unbanningId, setUnbanningId] = useState<string | null>(null);
  const [newModUid, setNewModUid] = useState("");
  const [newModEmail, setNewModEmail] = useState("");
  const [addingMod, setAddingMod] = useState(false);
  const [removingModId, setRemovingModId] = useState<string | null>(null);

  const [localDraft, setLocalDraft] = useState<LocalStoryDraft | null>(() => loadLocalStoryDraft());

  useEffect(() => {
    const syncDraft = () => setLocalDraft(loadLocalStoryDraft());
    syncDraft();
    window.addEventListener("focus", syncDraft);
    window.addEventListener("storage", syncDraft);
    return () => {
      window.removeEventListener("focus", syncDraft);
      window.removeEventListener("storage", syncDraft);
    };
  }, [activeTab]);

  const handleDiscardLocalDraft = () => {
    clearLocalStoryDraft();
    setLocalDraft(null);
    toast.success("تم حذف المسودة التلقائية");
  };

  useEffect(() => {
    if (!ready || activeTab !== "community") return;
    let cancelled = false;
    void checkIsModeratorAdmin(user).then((ok) => {
      if (!cancelled) setIsAdmin(ok);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, user, activeTab]);

  const loadModerationData = useCallback(async () => {
    setBansLoading(true);
    try {
      const [bans, mods] = await Promise.all([
        listBannedAuthorsAdmin(),
        isPrimaryDev ? listExtraModeratorsAdmin() : Promise.resolve([]),
      ]);
      setBannedList(bans);
      setExtraAdmins(mods);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر جلب قائمة المحظورين.");
    } finally {
      setBansLoading(false);
    }
  }, [isPrimaryDev]);

  const openModerationModal = () => {
    setModerationOpen(true);
    void loadModerationData();
  };

  const handleManualBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualAuthorId.trim()) return;
    setManualBanning(true);
    try {
      const res = await banAuthorAndCleanupAdmin({
        authorId: manualAuthorId,
        authorName: manualAuthorName || "مستخدم",
        reason: manualBanReason,
        removeStories: manualRemoveStories,
      });
      toast.success(
        res.removedStoriesCount > 0
          ? `تم حظر الكاتب وحذف ${res.removedStoriesCount} قصة له.`
          : "تم حظر الكاتب بنجاح.",
      );
      setManualAuthorId("");
      setManualAuthorName("");
      void queryClient.invalidateQueries({ queryKey: ["community-stories"] });
      await loadModerationData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر تنفيذ الحظر.");
    } finally {
      setManualBanning(false);
    }
  };

  const handleUnban = async (authorId: string) => {
    setUnbanningId(authorId);
    try {
      await unbanAuthorAdmin(authorId);
      setBannedList((prev) => prev.filter((item) => item.authorId !== authorId));
      toast.success("تم إلغاء حظر المستخدم.");
      void queryClient.invalidateQueries({ queryKey: ["community-stories"] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر إلغاء الحظر.");
    } finally {
      setUnbanningId(null);
    }
  };

  const handleAddModerator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModUid.trim()) return;
    setAddingMod(true);
    try {
      await addExtraModeratorAdmin({ userId: newModUid, email: newModEmail });
      setNewModUid("");
      setNewModEmail("");
      toast.success("تم منح صلاحية الإشراف للحساب المحدد.");
      await loadModerationData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر إضافة المشرف.");
    } finally {
      setAddingMod(false);
    }
  };

  const handleRemoveModerator = async (uid: string) => {
    setRemovingModId(uid);
    try {
      await removeExtraModeratorAdmin(uid);
      setExtraAdmins((prev) => prev.filter((item) => item.userId !== uid));
      toast.success("تمت إزالة صلاحية الإشراف.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر إزالة المشرف.");
    } finally {
      setRemovingModId(null);
    }
  };

  const deferredSearch = useDeferredValue(search);

  const novelQueryLevel = level === -2 ? -1 : level;
  const query = useQuery({
    ...storiesQuery(prefs.active, novelQueryLevel, deferredSearch, prefs.uiLang),
    enabled: activeTab === "app" && level !== -2,
  });

  const gradedLevelFilter: "all" | "0" | "A1" | "A2" =
    level === -2 ? "0" : level === 0 ? "A1" : level === 1 ? "A2" : "all";
  const shouldFetchGraded = activeTab === "app" && (level === -1 || level === -2 || level === 0 || level === 1);
  const gradedStoriesRes = useQuery({
    ...illustratedStoriesQuery(prefs.active, prefs.uiLang, gradedLevelFilter, deferredSearch),
    enabled: shouldFetchGraded,
  });

  const unifiedAppStories = useMemo(() => {
    const novels = level === -2 ? [] : (query.data ?? []);
    const graded = shouldFetchGraded ? (gradedStoriesRes.data?.stories ?? []) : [];

    type UnifiedAppItem = {
      key: string;
      id: string;
      to: string;
      title: string;
      arabicTitle: string;
      level: number;
      levelLabel: string;
      wordCount: number;
      parts: number;
      libraryKey: string;
      done: boolean;
      authorName?: string;
    };

    const gradedMapped: UnifiedAppItem[] = graded.map((g) => {
      const mappedLevel = g.level === "A2" ? 1 : 0;
      return {
        key: `ill:${g.id}`,
        id: g.id,
        to: `/illustrated-stories/${g.id}`,
        title: g.title,
        arabicTitle: g.arabicTitle,
        level: mappedLevel,
        levelLabel: g.level === "0" ? "صفر" : g.level,
        wordCount: g.wordCount,
        parts: g.scenesCount,
        libraryKey: `ill:${g.id}`,
        done: illustratedDoneSet.has(g.id),
        authorName: g.level === "0" ? "مبتدئ · صفر" : `قصة متدرجة · ${g.level}`,
      };
    });

    const novelsMapped: UnifiedAppItem[] = novels.map((n) => ({
      key: `novel:${n.id}`,
      id: n.id,
      to: `/story/${n.id}`,
      title: n.title,
      arabicTitle: n.arabicTitle,
      level: n.level,
      levelLabel: STORY_LEVEL_CODES[n.level] ?? "A1",
      wordCount: n.wordCount,
      parts: n.parts,
      libraryKey: `novel:${n.id}`,
      done: false,
    }));

    return [...novelsMapped, ...gradedMapped].sort((a, b) => {
      if (a.level !== b.level) return a.level - b.level;
      const rank = (item: UnifiedAppItem): number => {
        if (!item.key.startsWith("novel:")) return 4;
        const n = Number(item.id);
        if (Number.isFinite(n) && n >= 9000) return 0; // flagship full-length originals
        if (!Number.isFinite(n) || n < 7000) return 1; // base long library stories (150-860w)
        return 2; // concise original stories (7001-8260)
      };
      return rank(a) - rank(b);
    });
  }, [level, query.data, shouldFetchGraded, gradedStoriesRes.data, illustratedDoneSet]);

  const pathStoriesRes = useQuery({
    ...pathStoriesQuery(prefs.active, novelQueryLevel, deferredSearch, prefs.uiLang),
    enabled: activeTab === "path" && pathTrack === "general",
  });
  const pathStories = pathStoriesRes.data ?? [];

  const oxfordStoriesRes = useQuery({
    ...oxfordStoriesQuery(prefs.active, novelQueryLevel, deferredSearch, prefs.uiLang),
    enabled: activeTab === "path" && pathTrack === "oxford",
  });
  const oxfordStories = oxfordStoriesRes.data ?? [];

  const communityQuery = useQuery({
    queryKey: ["community-stories", user?.id ?? "guest"],
    queryFn: () => listCommunityStories(user?.id),
    enabled: ready && activeTab === "community",
    staleTime: 60_000,
  });

  const publishedCommunityCount = useMemo(
    () => (communityQuery.data ?? []).filter((item) => item.isPublished).length,
    [communityQuery.data],
  );

  const filteredCommunityStories = useMemo(() => {
    const rawList = communityQuery.data ?? [];
    const q = deferredSearch.trim().toLowerCase();
    return rawList.filter((item) => {
      if (communityScope === "mine" && !isCommunityStoryAuthor(item, user)) return false;
      if (communityLangFilter !== "all" && item.lang !== communityLangFilter) return false;
      if (level >= 0 && item.level !== level) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.arabicTitle?.toLowerCase().includes(q) ?? false) ||
        item.authorName.toLowerCase().includes(q) ||
        (item.genre?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [communityQuery.data, communityScope, communityLangFilter, level, deferredSearch, user]);

  const activeTotalCount =
    activeTab === "path"
      ? pathTrack === "oxford"
        ? oxfordStories.length
        : pathStories.length
      : activeTab === "app"
        ? unifiedAppStories.length
        : filteredCommunityStories.length;

  useEffect(() => {
    setVisibleCount(STORIES_BATCH_SIZE);
  }, [activeTab, pathTrack, level, deferredSearch, communityScope, communityLangFilter, prefs.active, prefs.uiLang]);

  const prevLangPairRef = useRef<string>(`${prefs.active}::${prefs.uiLang}`);
  useEffect(() => {
    const nextPair = `${prefs.active}::${prefs.uiLang}`;
    if (prevLangPairRef.current !== nextPair) {
      prevLangPairRef.current = nextPair;
      queryClient.removeQueries({ queryKey: ["stories"] });
      queryClient.removeQueries({ queryKey: ["story"] });
      queryClient.removeQueries({ queryKey: ["illustrated-stories"] });
      queryClient.removeQueries({ queryKey: ["illustrated-story"] });
      queryClient.removeQueries({ queryKey: ["path-stories"] });
      queryClient.removeQueries({ queryKey: ["path-story"] });
      queryClient.removeQueries({ queryKey: ["oxford-stories"] });
      queryClient.removeQueries({ queryKey: ["oxford-story"] });
    }
    void queryClient.invalidateQueries({ queryKey: ["stories"] });
    void queryClient.invalidateQueries({ queryKey: ["illustrated-stories"] });
    void queryClient.invalidateQueries({ queryKey: ["path-stories"] });
    void queryClient.invalidateQueries({ queryKey: ["oxford-stories"] });
    void queryClient.invalidateQueries({ queryKey: ["community-stories"] });
  }, [prefs.active, prefs.uiLang, queryClient]);

  useEffect(() => {
    if (visibleCount >= activeTotalCount) return;
    const el = loadMoreSentinelRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(activeTotalCount, prev + STORIES_BATCH_SIZE));
        }
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visibleCount, activeTotalCount]);

  const visibleOxfordStories = useMemo(
    () => oxfordStories.slice(0, visibleCount),
    [oxfordStories, visibleCount],
  );
  const visiblePathStories = useMemo(
    () => pathStories.slice(0, visibleCount),
    [pathStories, visibleCount],
  );
  const visibleAppStories = useMemo(
    () => unifiedAppStories.slice(0, visibleCount),
    [unifiedAppStories, visibleCount],
  );
  const visibleCommunityStories = useMemo(
    () => filteredCommunityStories.slice(0, visibleCount),
    [filteredCommunityStories, visibleCount],
  );

  const changeTab = (nextTab: StoriesTab) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "app") next.delete("tab");
    else next.set("tab", nextTab);
    if (nextTab !== "path") next.delete("track");
    setSearchParams(next, { replace: true });
  };

  const changePathTrack = (nextTrack: PathTrackKind) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "path");
    if (nextTrack === "general") next.delete("track");
    else next.set("track", "oxford");
    setSearchParams(next, { replace: true });
  };

  const changeViewMode = (mode: StoriesViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem(VIEW_MODE_KEY, mode);
    } catch {
      // ignore
    }
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-5 pb-12 pt-5">
      <header className="flex items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-lg font-bold leading-tight">القصص</h1>
        </div>

        <div className="flex items-center gap-2">
          {reportsOnlyMod && (
            <button
              type="button"
              onClick={() => setReportsSheetOpen(true)}
              aria-label="إبلاغات القصص والروايات"
              title="إبلاغات القصص والروايات"
              className="surface inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3 text-xs font-bold text-rose-600 transition hover:bg-rose-500/18 active:scale-95 dark:text-rose-300"
            >
              <Flag className="size-3.5" />
              <span>البلاغات</span>
            </button>
          )}

          {activeTab === "community" ? (
            <Button asChild size="sm" className="h-10 gap-1.5 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap">
              <Link to="/stories/write">
                <Plus className="size-3.5" />
                <span>نشر قصة</span>
              </Link>
            </Button>
          ) : (
            <Button asChild size="sm" className="h-10 gap-1.5 rounded-xl px-3.5 text-xs font-bold whitespace-nowrap">
              <Link to="/stories-path">
                <Route className="size-3.5" />
                <span>مسار القصص</span>
              </Link>
            </Button>
          )}

          <Link
            to="/profile?tab=read"
            aria-label="قائمتي المحفوظة"
            title="قائمتي"
            className="surface relative grid size-10 shrink-0 place-items-center rounded-xl text-foreground transition hover:bg-muted/60 active:scale-95"
          >
            <Bookmark className="size-4 text-primary" />
            {storyLibrary.length > 0 && (
              <span className="absolute -left-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[9.5px] font-extrabold text-primary-foreground tabular-nums">
                {storyLibrary.length > 99 ? "99+" : storyLibrary.length}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => changeViewMode(viewMode === "grid3" ? "list" : "grid3")}
            aria-label={viewMode === "grid3" ? "التبديل إلى عرض القائمة" : "التبديل إلى العرض الشبكي"}
            title={viewMode === "grid3" ? "عرض القائمة" : "عرض شبكي"}
            className="surface grid size-10 shrink-0 place-items-center rounded-xl text-foreground transition hover:bg-muted/60 active:scale-95"
          >
            {viewMode === "grid3" ? <List className="size-4" /> : <LayoutGrid className="size-4" />}
          </button>
        </div>
      </header>

      {/* Main section underline tabs */}
      <div
        role="tablist"
        aria-label="مصدر القصص"
        className="mt-3 flex items-center gap-5 border-b border-border"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "path"}
          onClick={() => changeTab("path")}
          className={cn(
            "relative min-h-[42px] pb-2 pt-1 text-xs whitespace-nowrap transition",
            activeTab === "path"
              ? "font-bold text-foreground"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <span>قصص المسار</span>
          {activeTab === "path" && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-foreground"
            />
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "app"}
          onClick={() => changeTab("app")}
          className={cn(
            "relative min-h-[42px] pb-2 pt-1 text-xs whitespace-nowrap transition",
            activeTab === "app"
              ? "font-bold text-foreground"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <span>قصص التطبيق</span>
          {activeTab === "app" && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-foreground"
            />
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "community"}
          onClick={() => changeTab("community")}
          className={cn(
            "relative min-h-[42px] pb-2 pt-1 text-xs whitespace-nowrap transition",
            activeTab === "community"
              ? "font-bold text-foreground"
              : "font-medium text-muted-foreground hover:text-foreground",
          )}
        >
          <span>
            قصص المستخدمين{publishedCommunityCount > 0 ? ` (${publishedCommunityCount})` : ""}
          </span>
          {activeTab === "community" && (
            <span
              aria-hidden="true"
              className="absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-foreground"
            />
          )}
        </button>
      </div>

      {/* Unified Search + Level Filter on One Line */}
      <div className="mt-3 flex items-center gap-2">
        <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl bg-muted px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            aria-label="بحث الروايات"
            placeholder={
              activeTab === "community"
                ? "ابحث بالعنوان أو الكاتب"
                : activeTab === "path"
                  ? "رقم الوحدة أو كلمة أو عنوان"
                  : "ابحث بعنوان الرواية"
            }
            value={search}
            maxLength={120}
            onChange={(e) => setSearch(e.target.value)}
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>

        <select
          aria-label="مستوى القصص"
          value={level}
          onChange={(e) => setLevel(Number(e.target.value))}
          className="h-11 shrink-0 rounded-xl border border-border bg-card px-2.5 text-xs font-semibold text-foreground outline-none"
        >
          <option value={-1}>كل المستويات</option>
          {activeTab === "app" && <option value={-2}>المستوى صفر (مبتدئ)</option>}
          {STORY_LEVEL_CODES.map((code, idx) => (
            <option key={code} value={idx}>
              {code}
            </option>
          ))}
        </select>
      </div>

      {activeTab === "path" && (
        <div
          role="group"
          aria-label="نوع المسار"
          className="mt-2.5 flex items-center gap-2"
        >
          <button
            type="button"
            aria-pressed={pathTrack === "general"}
            onClick={() => changePathTrack("general")}
            className={cn(
              "min-h-[36px] rounded-xl px-3.5 text-xs font-semibold transition",
              pathTrack === "general"
                ? "bg-foreground text-background"
                : "border border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            المسار العام
          </button>
          <button
            type="button"
            aria-pressed={pathTrack === "oxford"}
            onClick={() => changePathTrack("oxford")}
            className={cn(
              "min-h-[36px] rounded-xl px-3.5 text-xs font-semibold transition",
              pathTrack === "oxford"
                ? "bg-foreground text-background"
                : "border border-border bg-card text-muted-foreground hover:text-foreground",
            )}
          >
            مسار أوكسفورد
          </button>
        </div>
      )}

      {activeTab === "community" && (
        <div className="mt-2.5 flex items-center justify-between gap-2">
          <div className="inline-flex h-9 items-center rounded-xl bg-muted/70 p-0.5">
            <button
              type="button"
              aria-pressed={communityScope === "all"}
              onClick={() => setCommunityScope("all")}
              className={cn(
                "h-8 rounded-lg px-3.5 text-xs font-semibold transition",
                communityScope === "all"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              الكل
            </button>
            <button
              type="button"
              aria-pressed={communityScope === "mine"}
              onClick={() => setCommunityScope("mine")}
              className={cn(
                "h-8 rounded-lg px-3.5 text-xs font-semibold transition",
                communityScope === "mine"
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              قصصي
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="تصفية حسب اللغة"
              value={communityLangFilter}
              onChange={(e) => setCommunityLangFilter(e.target.value)}
              className="h-9 rounded-xl border border-border bg-card px-2.5 text-xs font-medium outline-none"
            >
              <option value="all">كل اللغات</option>
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.flag} {getLocalizedLangName(l.code, prefs.uiLang)}
                </option>
              ))}
            </select>

            {isAdmin && (
              <button
                type="button"
                onClick={openModerationModal}
                aria-label="إدارة الحظر والمشرفين"
                title="إدارة الحظر والمشرفين"
                className="grid size-9 shrink-0 place-items-center rounded-xl border border-destructive/30 bg-destructive/8 text-destructive transition hover:bg-destructive/15"
              >
                <ShieldAlert className="size-4" />
              </button>
            )}
          </div>
        </div>
      )}

      <div key={`${prefs.active}:${prefs.uiLang}:${activeTab}:${pathTrack}`}>
      {activeTab === "path" ? (
        pathTrack === "oxford" ? (
          oxfordStoriesRes.isPending ? (
            <p className="py-12 text-center">جارِ تحميل قصص مسار أوكسفورد…</p>
          ) : oxfordStoriesRes.isError ? (
            <div role="alert" className="py-10 text-center">
              تعذر تحميل قصص مسار أوكسفورد.{" "}
              <Button variant="link" onClick={() => oxfordStoriesRes.refetch()}>
                إعادة المحاولة
              </Button>
            </div>
          ) : oxfordStories.length === 0 ? (
            <div className="py-14 text-center">
              <BookOpen className="mx-auto size-8 text-muted-foreground" />
              <h2 className="mt-4 font-semibold">لا توجد قصص مطابقة في مسار أوكسفورد</h2>
              <p className="mt-2 text-sm leading-7 text-muted-foreground">
                جرّب تغيير كلمة البحث أو اختيار مستوى آخر.
              </p>
            </div>
          ) : viewMode === "grid3" ? (
            <section className="mt-4">
              <div
                className={
                  isTablet
                    ? "grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5"
                    : "grid grid-cols-3 gap-2.5 sm:gap-3"
                }
              >
                {visibleOxfordStories.map((story) => {
                  const done = isOxfordStoryDone(story.levelId, story.groupIdx, oxfordProgress);
                  const lockId = getOxfordStoryLockId(story.levelId, story.groupIdx);
                  const isUnlocked =
                    canOpenAllStories ||
                    done ||
                    storyUnlockedSet.has(lockId) ||
                    Boolean(storyProgressById[lockId]);
                  const targetTo = `/oxford/story/${story.levelId}/${story.groupIdx}?from=stories`;

                  const cardInner = (
                    <>
                      <StoryCover
                        id={story.id}
                        title={story.title}
                        alt={story.arabicTitle}
                        level={story.level}
                        lang={prefs.active}
                        uiLang={prefs.uiLang}
                        wordCount={story.wordCount}
                        parts={story.parts}
                        coverPreset={story.coverPreset}
                        authorName={`أوكسفورد · ${story.cefrCode} · ${story.unitNumber}`}
                        variant="card"
                        size="sm"
                        className={cn(
                          "w-full transition-transform duration-200 group-hover:scale-[1.015]",
                          !isUnlocked && "brightness-[0.55] saturate-[0.35]",
                        )}
                      />
                      {!isUnlocked && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#4A2E1B]/72 p-2 text-center text-[#FAF6EE] backdrop-blur-[1px]">
                          <span className="grid size-8 place-items-center rounded-full bg-[#FAF6EE]/18 ring-1 ring-[#FAF6EE]/35">
                            <Lock className="size-4" />
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#3A2212]/90 px-2.5 py-0.5 text-[10.5px] font-bold">
                            <img src={REWARD_ASSETS.keyNormal} alt="" className="size-3.5 object-contain" />
                            <span>{STORY_PATH_KEY_COST} مفاتيح</span>
                          </span>
                        </div>
                      )}
                      {done && (
                        <span
                          aria-label="مكتملة"
                          className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-success text-success-foreground shadow-sm"
                        >
                          <Check className="size-3" strokeWidth={3} />
                        </span>
                      )}
                    </>
                  );

                  return isUnlocked ? (
                    <Link
                      key={story.id}
                      to={targetTo}
                      className="story-card-cv group relative block rounded-xl transition hover:opacity-95 active:scale-[0.98]"
                    >
                      {cardInner}
                    </Link>
                  ) : (
                    <button
                      key={story.id}
                      type="button"
                      onClick={() =>
                        setUnlockModalStory({
                          id: lockId,
                          title: story.title,
                          arabicTitle: story.arabicTitle,
                          to: targetTo,
                        })
                      }
                      className="story-card-cv group relative block w-full overflow-hidden rounded-xl text-right transition hover:opacity-95 active:scale-[0.98]"
                    >
                      {cardInner}
                    </button>
                  );
                })}
              </div>
            </section>
          ) : (
            <ul
              className={
                isTablet
                  ? "mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
                  : "mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card"
              }
            >
              {visibleOxfordStories.map((story) => {
                const done = isOxfordStoryDone(story.levelId, story.groupIdx, oxfordProgress);
                const lockId = getOxfordStoryLockId(story.levelId, story.groupIdx);
                const isUnlocked =
                  canOpenAllStories ||
                  done ||
                  storyUnlockedSet.has(lockId) ||
                  Boolean(storyProgressById[lockId]);
                const targetTo = `/oxford/story/${story.levelId}/${story.groupIdx}?from=stories`;
                const rowInner = (
                  <>
                    <div className="relative shrink-0">
                      <StoryCover
                        id={story.id}
                        title={story.title}
                        alt={story.arabicTitle}
                        level={story.level}
                        lang={prefs.active}
                        uiLang={prefs.uiLang}
                        coverPreset={story.coverPreset}
                        variant="compact"
                        className={cn("w-16", !isUnlocked && "brightness-[0.55] saturate-[0.35]")}
                      />
                      {!isUnlocked && (
                        <span className="absolute inset-0 grid place-items-center rounded-lg bg-[#4A2E1B]/65 text-[#FAF6EE]">
                          <Lock className="size-4" />
                        </span>
                      )}
                    </div>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                        <span>
                          Oxford {story.cefrCode} · الوحدة {story.unitNumber} · قرابة {story.wordCount} كلمة
                        </span>
                        {!isUnlocked ? (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-300">
                            · <img src={REWARD_ASSETS.keyNormal} alt="" className="size-3.5 object-contain" /> {STORY_PATH_KEY_COST} مفاتيح
                          </span>
                        ) : done ? (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-success">
                            · مقروءة
                          </span>
                        ) : null}
                      </span>
                      <span
                        dir="auto"
                        className="mt-1 block break-words text-base font-bold text-foreground"
                      >
                        {story.arabicTitle}
                      </span>
                      <span
                        dir="auto"
                        className="mt-0.5 block truncate text-xs font-normal text-muted-foreground"
                      >
                        {story.title}
                      </span>
                      {story.spotlightWords.length > 0 && (
                        <span className="mt-1 block truncate text-[11px] text-muted-foreground/85">
                          من كلماتها:{" "}
                          {story.spotlightWords
                            .slice(0, 4)
                            .map((w) => w.target)
                            .join(" · ")}
                        </span>
                      )}
                    </span>
                    {isUnlocked ? (
                      <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                    ) : (
                      <Lock className="size-4 shrink-0 text-muted-foreground" />
                    )}
                  </>
                );

                return (
                  <li
                    key={story.id}
                    className={
                      isTablet
                        ? "story-row-cv surface rounded-2xl p-3.5"
                        : "story-row-cv px-3.5 py-3.5"
                    }
                  >
                    {isUnlocked ? (
                      <Button
                        asChild
                        variant="ghost"
                        className="h-auto w-full justify-start gap-3.5 whitespace-normal p-0 text-start hover:bg-transparent"
                      >
                        <Link to={targetTo}>{rowInner}</Link>
                      </Button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setUnlockModalStory({
                            id: lockId,
                            title: story.title,
                            arabicTitle: story.arabicTitle,
                            to: targetTo,
                          })
                        }
                        className="flex h-auto w-full items-center justify-start gap-3.5 whitespace-normal p-0 text-start transition active:scale-[0.99]"
                      >
                        {rowInner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )
        ) : pathStoriesRes.isPending ? (
          <p className="py-12 text-center">جارِ تحميل قصص المسار…</p>
        ) : pathStoriesRes.isError ? (
          <div role="alert" className="py-10 text-center">
            تعذر تحميل قصص المسار.{" "}
            <Button variant="link" onClick={() => pathStoriesRes.refetch()}>
              إعادة المحاولة
            </Button>
          </div>
        ) : pathStories.length === 0 ? (
          <div className="py-14 text-center">
            <BookOpen className="mx-auto size-8 text-muted-foreground" />
            <h2 className="mt-4 font-semibold">لا توجد قصص مطابقة في المسار</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              جرّب تغيير كلمة البحث أو اختيار مستوى آخر من المستويات أعلاه.
            </p>
          </div>
        ) : viewMode === "grid3" ? (
          <section className="mt-4">
            <div
              className={
                isTablet
                  ? "grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5"
                  : "grid grid-cols-3 gap-2.5 sm:gap-3"
              }
            >
              {visiblePathStories.map((story) => {
                const done = isUnitStoryDone(story.unitId, pathProgress);
                const lockId = getPathStoryLockId(story.unitId);
                const isUnlocked =
                  canOpenAllStories ||
                  done ||
                  storyUnlockedSet.has(lockId) ||
                  Boolean(storyProgressById[lockId]);
                const targetTo = `/path-story/${story.unitId}?from=stories`;

                const cardInner = (
                  <>
                    <StoryCover
                      id={story.id}
                      title={story.title}
                      alt={story.arabicTitle}
                      level={story.level}
                      lang={prefs.active}
                      uiLang={prefs.uiLang}
                      wordCount={story.wordCount}
                      parts={story.parts}
                      coverPreset={story.coverPreset}
                      authorName={`الوحدة ${story.unitNumber}`}
                      variant="card"
                      size="sm"
                      className={cn(
                        "w-full transition-transform duration-200 group-hover:scale-[1.015]",
                        !isUnlocked && "brightness-[0.55] saturate-[0.35]",
                      )}
                    />
                    {!isUnlocked && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#4A2E1B]/72 p-2 text-center text-[#FAF6EE] backdrop-blur-[1px]">
                        <span className="grid size-8 place-items-center rounded-full bg-[#FAF6EE]/18 ring-1 ring-[#FAF6EE]/35">
                          <Lock className="size-4" />
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#3A2212]/90 px-2.5 py-0.5 text-[10.5px] font-bold">
                          <img src={REWARD_ASSETS.keyNormal} alt="" className="size-3.5 object-contain" />
                          <span>{STORY_PATH_KEY_COST} مفاتيح</span>
                        </span>
                      </div>
                    )}
                    {done && (
                      <span
                        aria-label="مكتملة"
                        className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-success text-success-foreground shadow-sm"
                      >
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                    )}
                  </>
                );

                return isUnlocked ? (
                  <Link
                    key={story.id}
                    to={targetTo}
                    className="story-card-cv group relative block rounded-xl transition hover:opacity-95 active:scale-[0.98]"
                  >
                    {cardInner}
                  </Link>
                ) : (
                  <button
                    key={story.id}
                    type="button"
                    onClick={() =>
                      setUnlockModalStory({
                        id: lockId,
                        title: story.title,
                        arabicTitle: story.arabicTitle,
                        to: targetTo,
                      })
                    }
                    className="story-card-cv group relative block w-full overflow-hidden rounded-xl text-right transition hover:opacity-95 active:scale-[0.98]"
                  >
                    {cardInner}
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <ul
            className={
              isTablet
                ? "mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
                : "mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card"
            }
          >
            {visiblePathStories.map((story) => {
              const done = isUnitStoryDone(story.unitId, pathProgress);
              const lockId = getPathStoryLockId(story.unitId);
              const isUnlocked =
                canOpenAllStories ||
                done ||
                storyUnlockedSet.has(lockId) ||
                Boolean(storyProgressById[lockId]);
              const targetTo = `/path-story/${story.unitId}?from=stories`;
              const rowInner = (
                <>
                  <div className="relative shrink-0">
                    <StoryCover
                      id={story.id}
                      title={story.title}
                      alt={story.arabicTitle}
                      level={story.level}
                      lang={prefs.active}
                      uiLang={prefs.uiLang}
                      coverPreset={story.coverPreset}
                      variant="compact"
                      className={cn("w-16", !isUnlocked && "brightness-[0.55] saturate-[0.35]")}
                    />
                    {!isUnlocked && (
                      <span className="absolute inset-0 grid place-items-center rounded-lg bg-[#4A2E1B]/65 text-[#FAF6EE]">
                        <Lock className="size-4" />
                      </span>
                    )}
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                      <span>
                        {STORY_LEVEL_CODES[story.level] ?? story.cefrCode} · الوحدة {story.unitNumber} · قرابة {story.wordCount} كلمة
                      </span>
                      {!isUnlocked ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-300">
                          · <img src={REWARD_ASSETS.keyNormal} alt="" className="size-3.5 object-contain" /> {STORY_PATH_KEY_COST} مفاتيح
                        </span>
                      ) : done ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-success">
                          · مقروءة
                        </span>
                      ) : null}
                    </span>
                    <span
                      dir="auto"
                      className="mt-1 block break-words text-base font-bold text-foreground"
                    >
                      {story.arabicTitle}
                    </span>
                    <span
                      dir="auto"
                      className="mt-0.5 block truncate text-xs font-normal text-muted-foreground"
                    >
                      {story.title}
                    </span>
                    {story.spotlightWords.length > 0 && (
                      <span className="mt-1 block truncate text-[11px] text-muted-foreground/85">
                        من كلماتها:{" "}
                        {story.spotlightWords
                          .slice(0, 4)
                          .map((w) => w.target)
                          .join(" · ")}
                      </span>
                    )}
                  </span>
                  {isUnlocked ? (
                    <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <Lock className="size-4 shrink-0 text-muted-foreground" />
                  )}
                </>
              );

              return (
                <li
                  key={story.id}
                  className={
                    isTablet
                      ? "story-row-cv surface rounded-2xl p-3.5"
                      : "story-row-cv px-3.5 py-3.5"
                  }
                >
                  {isUnlocked ? (
                    <Button
                      asChild
                      variant="ghost"
                      className="h-auto w-full justify-start gap-3.5 whitespace-normal p-0 text-start hover:bg-transparent"
                    >
                      <Link to={targetTo}>{rowInner}</Link>
                    </Button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setUnlockModalStory({
                          id: lockId,
                          title: story.title,
                          arabicTitle: story.arabicTitle,
                          to: targetTo,
                        })
                      }
                      className="flex h-auto w-full items-center justify-start gap-3.5 whitespace-normal p-0 text-start transition active:scale-[0.99]"
                    >
                      {rowInner}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )
      ) : activeTab === "app" ? (
        (level !== -2 && query.isPending && (!shouldFetchGraded || gradedStoriesRes.isPending)) ||
        (level === -2 && gradedStoriesRes.isPending) ? (
          <p className="py-12 text-center">جارِ تحميل القصص والروايات…</p>
        ) : query.isError && gradedStoriesRes.isError ? (
          <div role="alert" className="py-10">
            تعذر تحميل القصص.{" "}
            <Button
              variant="link"
              onClick={() => {
                void query.refetch();
                void gradedStoriesRes.refetch();
              }}
            >
              إعادة المحاولة
            </Button>
          </div>
        ) : unifiedAppStories.length === 0 ? (
          <div className="py-14 text-center">
            <BookOpen className="mx-auto size-8 text-muted-foreground" />
            <h2 className="mt-4 font-semibold">لا توجد قصص مطابقة حالياً</h2>
            <p className="mt-2 text-sm leading-7 text-muted-foreground">
              جرّب تغيير كلمة البحث أو اختيار مستوى آخر.
            </p>
          </div>
        ) : viewMode === "grid3" ? (
          <section className="mt-5">
            <div
              className={
                isTablet
                  ? "grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5"
                  : "grid grid-cols-3 gap-2.5 sm:gap-3"
              }
            >
              {visibleAppStories.map((story) => {
                const isCompletedInPath = Boolean(storyProgressById[story.id]);
                const isUnlocked =
                  canOpenAllStories || story.done || storyUnlockedSet.has(story.id) || isCompletedInPath;

                const cardInner = (
                  <>
                    <StoryCover
                      id={story.id}
                      title={story.title}
                      level={story.level}
                      alt={story.arabicTitle}
                      lang={prefs.active}
                      uiLang={prefs.uiLang}
                      wordCount={story.wordCount}
                      parts={story.parts}
                      authorName={story.authorName}
                      variant="card"
                      size="sm"
                      className={cn(
                        "w-full transition-transform duration-200 group-hover:scale-[1.015]",
                        !isUnlocked && "brightness-[0.55] saturate-[0.35]",
                      )}
                    />
                    {!isUnlocked && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 rounded-xl bg-[#4A2E1B]/72 p-2 text-center text-[#FAF6EE] backdrop-blur-[1px]">
                        <span className="grid size-8 place-items-center rounded-full bg-[#FAF6EE]/18 ring-1 ring-[#FAF6EE]/35">
                          <Lock className="size-4" />
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#3A2212]/90 px-2.5 py-0.5 text-[10.5px] font-bold">
                          <img src={REWARD_ASSETS.keyNormal} alt="" className="size-3.5 object-contain" />
                          <span>{STORY_PATH_KEY_COST} مفاتيح</span>
                        </span>
                      </div>
                    )}
                    {(story.done || isCompletedInPath) && (
                      <span
                        aria-label="مكتملة"
                        className="absolute left-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-success text-success-foreground shadow-sm"
                      >
                        <Check className="size-3" strokeWidth={3} />
                      </span>
                    )}
                  </>
                );

                return isUnlocked ? (
                  <Link
                    key={story.key}
                    to={story.to}
                    className="story-card-cv group relative block rounded-xl transition hover:opacity-95 active:scale-[0.98]"
                  >
                    {cardInner}
                  </Link>
                ) : (
                  <button
                    key={story.key}
                    type="button"
                    onClick={() =>
                      setUnlockModalStory({
                        id: story.id,
                        title: story.title,
                        arabicTitle: story.arabicTitle,
                        to: story.to,
                      })
                    }
                    className="story-card-cv group relative block w-full overflow-hidden rounded-xl text-right transition hover:opacity-95 active:scale-[0.98]"
                  >
                    {cardInner}
                  </button>
                );
              })}
            </div>
          </section>
        ) : (
          <ul
            className={
              isTablet
                ? "mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2"
                : "mt-5 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card"
            }
          >
            {visibleAppStories.map((story) => {
              const isCompletedInPath = Boolean(storyProgressById[story.id]);
              const isUnlocked =
                canOpenAllStories || story.done || storyUnlockedSet.has(story.id) || isCompletedInPath;
              const rowInner = (
                <>
                  <div className="relative shrink-0">
                    <StoryCover
                      id={story.id}
                      title={story.title}
                      level={story.level}
                      alt={story.arabicTitle}
                      lang={prefs.active}
                      uiLang={prefs.uiLang}
                      variant="compact"
                      className={cn("w-16", !isUnlocked && "brightness-[0.55] saturate-[0.35]")}
                    />
                    {!isUnlocked && (
                      <span className="absolute inset-0 grid place-items-center rounded-lg bg-[#4A2E1B]/65 text-[#FAF6EE]">
                        <Lock className="size-4" />
                      </span>
                    )}
                  </div>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                      <span>
                        {story.levelLabel} · {story.wordCount} كلمة
                      </span>
                      {!isUnlocked ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700 dark:text-amber-300">
                          · <img src={REWARD_ASSETS.keyNormal} alt="" className="size-3.5 object-contain" /> {STORY_PATH_KEY_COST} مفاتيح
                        </span>
                      ) : (story.done || isCompletedInPath) ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-success">
                          · مقروءة
                        </span>
                      ) : null}
                      <StoryLibraryMiniIndicators entry={libraryMap.get(story.libraryKey)} />
                    </span>
                    <span
                      dir="auto"
                      className="mt-1 block break-words text-base font-bold text-foreground"
                    >
                      {story.arabicTitle}
                    </span>
                    <span
                      dir="auto"
                      className="mt-0.5 block truncate text-xs font-normal text-muted-foreground"
                    >
                      {story.title} · {story.parts} مقطعاً
                    </span>
                  </span>
                  {isUnlocked ? (
                    <ChevronLeft className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <Lock className="size-4 shrink-0 text-muted-foreground" />
                  )}
                </>
              );

              return (
                <li
                  key={story.key}
                  className={
                    isTablet
                      ? "story-row-cv surface rounded-2xl p-3.5"
                      : "story-row-cv px-3.5 py-3.5"
                  }
                >
                  {isUnlocked ? (
                    <Button
                      asChild
                      variant="ghost"
                      className="h-auto w-full justify-start gap-3.5 whitespace-normal p-0 text-start hover:bg-transparent"
                    >
                      <Link to={story.to}>{rowInner}</Link>
                    </Button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setUnlockModalStory({
                          id: story.id,
                          title: story.title,
                          arabicTitle: story.arabicTitle,
                          to: story.to,
                        })
                      }
                      className="flex h-auto w-full items-center justify-start gap-3.5 whitespace-normal p-0 text-start transition active:scale-[0.99]"
                    >
                      {rowInner}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )
      ) : (
        <div className="mt-4 space-y-4">
          {localDraft && (
            <div className="surface flex items-center gap-3 rounded-2xl border border-primary/25 p-3">
              <StoryCover
                id="local_auto_draft"
                title={localDraft.title.trim() || "مسودة"}
                alt={localDraft.title.trim() || "مسودة"}
                level={localDraft.level}
                lang={localDraft.lang}
                uiLang={prefs.uiLang}
                coverType={localDraft.coverType}
                coverPreset={localDraft.coverPreset}
                coverImage={localDraft.coverType === "image" ? localDraft.coverImage : undefined}
                coverShowTitle={localDraft.coverShowTitle}
                coverGlyph={localDraft.coverType === "preset" ? localDraft.coverGlyph : undefined}
                variant="compact"
                className="w-11 shrink-0"
              />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold text-primary">مسودة محفوظة تلقائياً</p>
                <p dir="auto" className="mt-0.5 truncate text-sm font-bold text-foreground">
                  {localDraft.title.trim() || "قصة بدون عنوان"}
                </p>
                <p className="mt-0.5 text-[11px] text-muted-foreground tabular-nums">
                  {localDraft.chapters.length} فصل ·{" "}
                  {localDraft.chapters
                    .reduce((acc, c) => acc + countStoryWords(c.content), 0)
                    .toLocaleString("ar")}{" "}
                  كلمة
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <Button asChild size="sm" className="h-9 gap-1 rounded-xl px-3 text-xs font-bold">
                  <Link to="/stories/write">
                    <PenLine className="size-3.5" />
                    <span>إكمال</span>
                  </Link>
                </Button>
                <button
                  type="button"
                  onClick={handleDiscardLocalDraft}
                  aria-label="حذف المسودة التلقائية"
                  title="حذف المسودة"
                  className="grid size-9 place-items-center rounded-xl text-muted-foreground transition hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </div>
            </div>
          )}

          {communityQuery.isPending ? (
            <p className="py-12 text-center text-sm text-muted-foreground">جارِ تحميل قصص المستخدمين…</p>
          ) : communityQuery.isError ? (
            <div role="alert" className="py-10 text-center text-sm">
              تعذر تحميل قصص المستخدمين.{" "}
              <Button variant="link" onClick={() => communityQuery.refetch()}>
                إعادة المحاولة
              </Button>
            </div>
          ) : filteredCommunityStories.length === 0 ? (
            <div className="surface rounded-2xl border border-border px-6 py-12 text-center">
              <Feather className="mx-auto size-7 text-primary" />
              <h2 className="mt-3 text-base font-bold">
                {communityScope === "mine"
                  ? "لا توجد قصص منشورة لك بعد"
                  : "كن أول من يشارك قصته"}
              </h2>
              <p className="mx-auto mt-1.5 max-w-xs text-xs leading-relaxed text-muted-foreground">
                اكتب قصتك واختر غلافها لتظهر لكل قرّاء التطبيق فوراً.
              </p>
              <Button asChild className="mt-4 h-10 gap-1.5 rounded-xl px-5 text-xs font-bold">
                <Link to="/stories/write">
                  <Plus className="size-4" />
                  <span>كتابة قصة جديدة</span>
                </Link>
              </Button>
            </div>
          ) : viewMode === "grid3" ? (
            <section>
              <div
                className={
                  isTablet
                    ? "grid grid-cols-3 gap-x-3.5 gap-y-5 sm:grid-cols-4 md:grid-cols-5"
                    : "grid grid-cols-3 gap-x-3 gap-y-4 sm:gap-x-3.5 sm:gap-y-5"
                }
              >
                {visibleCommunityStories.map((story) => (
                  <Link
                    key={story.storyId}
                    to={`/stories/community/${story.storyId}`}
                    className="story-card-cv group block transition active:scale-[0.98]"
                  >
                    <StoryCover
                      id={story.storyId}
                      title={story.title}
                      alt={story.title}
                      level={story.level}
                      lang={story.lang}
                      uiLang={prefs.uiLang}
                      wordCount={story.wordCount}
                      coverType={story.coverType}
                      coverPreset={story.coverPreset}
                      coverImage={story.coverImage}
                      coverShowTitle={story.coverShowTitle}
                      coverGlyph={story.coverGlyph}
                      authorName={story.authorName}
                      variant="card"
                      size="sm"
                      className="w-full transition-transform duration-200 group-hover:scale-[1.015]"
                    />
                    <div className="mt-1.5 px-0.5">
                      <div className="flex items-center justify-between gap-1">
                        <p dir="auto" className="line-clamp-1 min-w-0 text-xs font-bold text-foreground">
                          {story.title}
                        </p>
                        <StoryLibraryMiniIndicators
                          entry={libraryMap.get(`community:${story.storyId}`)}
                          className="shrink-0"
                        />
                      </div>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-[10.5px] text-muted-foreground tabular-nums">
                        <span className="truncate">{story.authorName}</span>
                        {!story.isPublished ? (
                          <span className="shrink-0 font-semibold text-primary">· مسودة</span>
                        ) : story.likesCount > 0 ? (
                          <span className="inline-flex shrink-0 items-center gap-0.5">
                            · <Heart className="size-2.5" /> {story.likesCount}
                          </span>
                        ) : null}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ) : (
            <ul
              className={
                isTablet
                  ? "grid grid-cols-1 gap-3 sm:grid-cols-2"
                  : "divide-y divide-border/70 overflow-hidden rounded-2xl border border-border bg-card"
              }
            >
              {visibleCommunityStories.map((story) => {
                const mine = isCommunityStoryAuthor(story, user);
                return (
                  <li
                    key={story.storyId}
                    className={
                      isTablet
                        ? "story-row-cv surface flex items-center gap-2 rounded-2xl p-3"
                        : "story-row-cv flex items-center gap-2 px-3.5 py-3 transition hover:bg-muted/30"
                    }
                  >
                    <Link
                      to={`/stories/community/${story.storyId}`}
                      className="flex min-w-0 flex-1 items-center gap-3 text-start"
                    >
                      <StoryCover
                        id={story.storyId}
                        title={story.title}
                        alt={story.title}
                        level={story.level}
                        lang={story.lang}
                        uiLang={prefs.uiLang}
                        coverType={story.coverType}
                        coverPreset={story.coverPreset}
                        coverImage={story.coverImage}
                        coverShowTitle={story.coverShowTitle}
                        coverGlyph={story.coverGlyph}
                        variant="compact"
                        className="w-14 shrink-0"
                      />
                      <span className="min-w-0 flex-1">
                        <span
                          dir="auto"
                          className="block truncate text-sm font-bold text-foreground"
                        >
                          {story.title}
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-muted-foreground tabular-nums">
                          {story.authorName} · {getLocalizedLangName(story.lang, prefs.uiLang)} ·{" "}
                          {STORY_LEVEL_CODES[story.level] ?? "A1"}
                        </span>
                        <span className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground/85 tabular-nums">
                          <span>{story.chaptersCount} فصل</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-0.5">
                            <Heart className="size-3" />
                            {story.likesCount}
                          </span>
                          {!story.isPublished && (
                            <span className="font-semibold text-primary">· مسودة خاصة</span>
                          )}
                          <StoryLibraryMiniIndicators
                            entry={libraryMap.get(`community:${story.storyId}`)}
                            className="mr-auto"
                          />
                        </span>
                      </span>
                    </Link>

                    {mine ? (
                      <Link
                        to={`/stories/write/${story.storyId}`}
                        aria-label={`تعديل ${story.title}`}
                        className="grid size-9 shrink-0 place-items-center rounded-xl text-muted-foreground transition hover:bg-muted hover:text-foreground"
                      >
                        <PenLine className="size-4" />
                      </Link>
                    ) : (
                      <ChevronLeft className="size-4 shrink-0 text-muted-foreground/70" />
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
      </div>

      {visibleCount < activeTotalCount && (
        <div ref={loadMoreSentinelRef} className="mt-5 flex flex-col items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              setVisibleCount((prev) => Math.min(activeTotalCount, prev + STORIES_BATCH_SIZE))
            }
            className="h-9 rounded-xl px-5 text-xs font-bold"
          >
            عرض المزيد ({activeTotalCount - visibleCount})
          </Button>
        </div>
      )}

      {reportsOnlyMod && reportsSheetOpen && (
        <StoryReportsOnlySheet onClose={() => setReportsSheetOpen(false)} />
      )}

      {isAdmin && moderationOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="لوحة إدارة الحظر والمشرفين"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
        >
          <div className="surface max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-border bg-card p-5 shadow-2xl sm:rounded-3xl">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
              <div className="flex items-center gap-2 text-destructive">
                <ShieldAlert className="size-5 shrink-0" />
                <h2 className="text-base font-bold text-foreground">إدارة الحظر والمشرفين</h2>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setModerationOpen(false)}
                className="grid size-8 place-items-center rounded-full bg-muted text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Banned Authors List */}
            <section className="mt-4">
              <h3 className="text-xs font-bold text-muted-foreground">
                الحسابات المحظورة ({bannedList.length})
              </h3>
              {bansLoading ? (
                <div className="flex items-center justify-center gap-2 py-6 text-xs text-muted-foreground">
                  <LoaderCircle className="size-4 animate-spin" />
                  <span>جارِ التحميل…</span>
                </div>
              ) : bannedList.length === 0 ? (
                <p className="mt-2 rounded-2xl bg-muted/50 px-3.5 py-4 text-center text-xs text-muted-foreground">
                  لا توجد حسابات محظورة حالياً.
                </p>
              ) : (
                <ul className="mt-2 space-y-2">
                  {bannedList.map((entry) => (
                    <li
                      key={entry.authorId}
                      className="flex items-start justify-between gap-3 rounded-2xl border border-border bg-background/60 p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-foreground">
                          {entry.authorName}
                        </p>
                        <p
                          dir="ltr"
                          className="truncate font-mono text-[11px] text-muted-foreground"
                        >
                          {entry.authorId}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                          {entry.reason}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={unbanningId === entry.authorId}
                        onClick={() => void handleUnban(entry.authorId)}
                        className="h-8 shrink-0 gap-1 rounded-xl text-xs font-bold"
                      >
                        {unbanningId === entry.authorId ? (
                          <LoaderCircle className="size-3.5 animate-spin" />
                        ) : (
                          <UserCheck className="size-3.5 text-success" />
                        )}
                        <span>إلغاء الحظر</span>
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Manual Ban Form */}
            <section className="mt-5 border-t border-border pt-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                <Ban className="size-3.5 text-destructive" />
                <span>حظر مستخدم بمعرّفه</span>
              </h3>
              <form onSubmit={(e) => void handleManualBan(e)} className="mt-2.5 space-y-2.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    dir="ltr"
                    required
                    placeholder="معرّف الكاتب (authorId)"
                    value={manualAuthorId}
                    onChange={(e) => setManualAuthorId(e.target.value)}
                    className="h-10 rounded-xl border border-border bg-background px-3 font-mono text-xs text-foreground outline-none focus:border-primary"
                  />
                  <input
                    type="text"
                    placeholder="اسم الكاتب (اختياري)"
                    value={manualAuthorName}
                    onChange={(e) => setManualAuthorName(e.target.value)}
                    className="h-10 rounded-xl border border-border bg-background px-3 text-xs text-foreground outline-none focus:border-primary"
                  />
                </div>
                <input
                  type="text"
                  maxLength={300}
                  placeholder="سبب الحظر"
                  value={manualBanReason}
                  onChange={(e) => setManualBanReason(e.target.value)}
                  className="h-10 w-full rounded-xl border border-border bg-background px-3 text-xs text-foreground outline-none focus:border-primary"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={manualRemoveStories}
                      onChange={(e) => setManualRemoveStories(e.target.checked)}
                      className="size-4 accent-destructive"
                    />
                    <span>حذف قصصه الحالية أيضاً</span>
                  </label>
                  <Button
                    type="submit"
                    variant="destructive"
                    size="sm"
                    disabled={manualBanning || !manualAuthorId.trim()}
                    className="h-9 gap-1.5 rounded-xl text-xs font-bold"
                  >
                    {manualBanning && <LoaderCircle className="size-3.5 animate-spin" />}
                    <span>حظر الآن</span>
                  </Button>
                </div>
              </form>
            </section>

            {/* Primary Developer Extra Moderators Section */}
            {isPrimaryDev && (
              <section className="mt-5 border-t border-border pt-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                  <UserPlus className="size-3.5 text-primary" />
                  <span>المشرفون المعتمدون</span>
                </h3>
                {extraAdmins.length > 0 && (
                  <ul className="mt-2 space-y-1.5">
                    {extraAdmins.map((mod) => (
                      <li
                        key={mod.userId}
                        className="flex items-center justify-between gap-2 rounded-xl border border-border bg-background/60 px-3 py-2 text-xs"
                      >
                        <div className="min-w-0">
                          {mod.email && <p className="truncate font-bold">{mod.email}</p>}
                          <p dir="ltr" className="truncate font-mono text-[11px] text-muted-foreground">
                            {mod.userId}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label="إزالة المشرف"
                          disabled={removingModId === mod.userId}
                          onClick={() => void handleRemoveModerator(mod.userId)}
                          className="grid size-8 shrink-0 place-items-center rounded-lg text-destructive hover:bg-destructive/10"
                        >
                          {removingModId === mod.userId ? (
                            <LoaderCircle className="size-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="size-3.5" />
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                <form onSubmit={(e) => void handleAddModerator(e)} className="mt-2.5 flex flex-wrap gap-2">
                  <input
                    type="text"
                    dir="ltr"
                    required
                    placeholder="UID للمشرف الإضافي"
                    value={newModUid}
                    onChange={(e) => setNewModUid(e.target.value)}
                    className="h-9 min-w-[140px] flex-1 rounded-xl border border-border bg-background px-3 font-mono text-xs outline-none focus:border-primary"
                  />
                  <input
                    type="email"
                    dir="ltr"
                    placeholder="البريد (اختياري)"
                    value={newModEmail}
                    onChange={(e) => setNewModEmail(e.target.value)}
                    className="h-9 min-w-[140px] flex-1 rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                  />
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    disabled={addingMod || !newModUid.trim()}
                    className="h-9 gap-1 rounded-xl text-xs font-bold"
                  >
                    {addingMod && <LoaderCircle className="size-3.5 animate-spin" />}
                    <span>إضافة</span>
                  </Button>
                </form>
              </section>
            )}
          </div>
        </div>
      )}

      {unlockModalStory && (() => {
        const modalRequiresQuizCap = isNovelStoryId(unlockModalStory.id);
        const modalBlockedByCap = modalRequiresQuizCap && !canUnlockMore;
        return (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setUnlockModalStory(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="فتح القصة بالمفاتيح"
            onClick={(e) => e.stopPropagation()}
            className="surface w-full max-w-sm space-y-4 rounded-3xl p-5 text-center shadow-2xl"
          >
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#5B3A24] text-[#FAF6EE]">
              <img src={REWARD_ASSETS.keyNormal} alt="مفاتيح" className="size-7 object-contain drop-shadow" />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-foreground">
                فتح «{unlockModalStory.arabicTitle || unlockModalStory.title}»
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {modalRequiresQuizCap ? (
                  <>
                    تُفتح القصة واختبارها الكامل في مسار القصص تلقائياً مقابل{" "}
                    <strong className="text-foreground">{STORY_PATH_KEY_COST} مفاتيح</strong>.
                  </>
                ) : (
                  <>
                    تُفتح هذه القصة لقراءتها والاستماع إليها كاملةً ومراجعة مفرداتها مقابل{" "}
                    <strong className="text-foreground">{STORY_PATH_KEY_COST} مفاتيح</strong>.
                  </>
                )}
                <br />
                رصيدك الحالي: <strong className="text-foreground">{stageKeys.keys} مفاتيح</strong>
              </p>
              {modalBlockedByCap && (
                <p className="mt-2 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] font-semibold text-amber-800 dark:text-amber-200">
                  لديك حالياً {uncompletedUnlockedIds.length} قصص مفتوحة لم تُكمل اختبارها (الحد الأقصى {MAX_UNCOMPLETED_STORIES}). أكمل اختبار إحداها أولاً لفتح قصة جديدة.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Button
                type="button"
                disabled={modalBlockedByCap || stageKeys.keys < STORY_PATH_KEY_COST}
                onClick={() => {
                  const res = unlockStoryShared(unlockModalStory.id);
                  if (!res.ok) {
                    if (res.reason === "max_uncompleted_reached") {
                      toast.error(`أكمل إحدى القصص المفتوحة أولاً (الحد الأقصى ${MAX_UNCOMPLETED_STORIES}).`);
                    } else {
                      toast.error(`تحتاج ${STORY_PATH_KEY_COST} مفاتيح لفتح القصة (لديك ${res.keys}).`);
                    }
                    return;
                  }
                  const targetTo = unlockModalStory.to;
                  toast.success(
                    modalRequiresQuizCap
                      ? "تم فتح القصة ومسارها واختبارها الكامل!"
                      : "تم فتح القصة بالكامل!",
                  );
                  setUnlockModalStory(null);
                  navigate(targetTo);
                }}
                className="h-11 w-full gap-2 rounded-xl font-bold"
              >
                <img src={REWARD_ASSETS.keyNormal} alt="" className="size-4 object-contain" />
                <span>
                  {modalRequiresQuizCap
                    ? `فتح القصة ومسارها (${STORY_PATH_KEY_COST} مفاتيح)`
                    : `فتح القصة (${STORY_PATH_KEY_COST} مفاتيح)`}
                </span>
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setUnlockModalStory(null)}
                className="h-10 w-full rounded-xl text-xs font-semibold"
              >
                إلغاء
              </Button>
            </div>
          </div>
        </div>
        );
      })()}
    </main>
  );
}
