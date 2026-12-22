import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowUp,
  BookPlus,
  Check,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  ImagePlus,
  LoaderCircle,
  Palette,
  Plus,
  Save,
  ShieldAlert,
  Trash2,
  UserCheck,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { STORY_LEVEL_CODES, StoryCover } from "../components/StoryCover";
import { Button } from "../components/ui/button";
import { useAuth } from "../lib/auth";
import {
  checkAuthorBanStatus,
  clearLocalStoryDraft,
  COMMUNITY_COVER_PALETTES,
  COMMUNITY_GENRES,
  COMMUNITY_STORY_LIMITS,
  type CommunityStoryStorage,
  compressCoverImageToDataUrl,
  countStoryWords,
  deleteCommunityStory,
  getCommunityStoryDetail,
  hasMeaningfulLocalDraft,
  isCommunityStoryAuthor,
  loadLocalStoryDraft,
  type LocalStoryDraft,
  saveCommunityStory,
  saveLocalStoryDraft,
} from "../lib/communityStories";
import { LANGUAGES, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

interface DraftChapter {
  title: string;
  content: string;
}

function makeDefaultChapters(): DraftChapter[] {
  return [{ title: "الفصل ١", content: "" }];
}

export function UserStoryComposerPage() {
  const { storyId } = useParams<{ storyId?: string }>();
  const isEditing = Boolean(storyId);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [prefs] = usePrefs();
  const { user, profile, ready, signInWithGoogle, signInQuick } = useAuth();

  const coverInputRef = useRef<HTMLInputElement | null>(null);

  // Quick sign-in state when guest opens composer
  const [quickName, setQuickName] = useState("");
  const [authBusy, setAuthBusy] = useState(false);

  // Existing story metadata
  const [loadingStory, setLoadingStory] = useState(isEditing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [existingStorage, setExistingStorage] = useState<CommunityStoryStorage | undefined>(undefined);

  // Composer form fields
  const [title, setTitle] = useState("");
  const [arabicTitle, setArabicTitle] = useState("");
  const [synopsis, setSynopsis] = useState("");
  const [lang, setLang] = useState(() => prefs.active || "en");
  const [level, setLevel] = useState<number>(1);
  const [genre, setGenre] = useState<string>(COMMUNITY_GENRES[0]);
  const [coverType, setCoverType] = useState<"preset" | "image">("preset");
  const [coverPreset, setCoverPreset] = useState("emerald");
  const [coverImage, setCoverImage] = useState<string | undefined>(undefined);
  const [coverShowTitle, setCoverShowTitle] = useState(true);
  const [coverGlyph, setCoverGlyph] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [chapters, setChapters] = useState<DraftChapter[]>(makeDefaultChapters);
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [extrasOpen, setExtrasOpen] = useState(false);

  // Auto-save tracking
  const [lastAutoSavedAt, setLastAutoSavedAt] = useState<number | null>(null);
  const [restoredFromDraft, setRestoredFromDraft] = useState(false);
  const draftHydratedRef = useRef(false);
  const draftClearedRef = useRef(false);
  const latestDraftRef = useRef<LocalStoryDraft | null>(null);

  // Action states
  const [compressingCover, setCompressingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [banInfo, setBanInfo] = useState<{ banned: boolean; reason?: string }>({ banned: false });
  const [moderationError, setModerationError] = useState<string | null>(null);

  const isSignedIn = Boolean(user && user.id !== "guest");

  useEffect(() => {
    if (!ready || !user || user.id === "guest") {
      setBanInfo({ banned: false });
      return;
    }
    let cancelled = false;
    void checkAuthorBanStatus(user).then((status) => {
      if (!cancelled) setBanInfo(status);
    });
    return () => {
      cancelled = true;
    };
  }, [ready, user]);

  // Restore auto-draft when creating a brand new story
  useEffect(() => {
    if (isEditing) return;
    const parsed = loadLocalStoryDraft();
    if (parsed) {
      setTitle(parsed.title);
      setArabicTitle(parsed.arabicTitle);
      setSynopsis(parsed.synopsis);
      setLang(parsed.lang);
      setLevel(parsed.level);
      setGenre(parsed.genre);
      setCoverType(parsed.coverType);
      setCoverPreset(parsed.coverPreset);
      setCoverImage(parsed.coverImage);
      setCoverShowTitle(parsed.coverShowTitle);
      setCoverGlyph(parsed.coverGlyph);
      setIsPublished(parsed.isPublished);
      setChapters(parsed.chapters);
      setLastAutoSavedAt(parsed.savedAt);
      setRestoredFromDraft(true);
      if (parsed.arabicTitle.trim() || parsed.synopsis.trim()) {
        setExtrasOpen(true);
      }
    }
    draftHydratedRef.current = true;
  }, [isEditing]);

  // Keep latest draft snapshot in ref + debounced auto-save
  useEffect(() => {
    if (isEditing || !draftHydratedRef.current) return;
    const snapshot: LocalStoryDraft = {
      title,
      arabicTitle,
      synopsis,
      lang,
      level,
      genre,
      coverType,
      coverPreset,
      coverImage,
      coverShowTitle,
      coverGlyph,
      isPublished,
      chapters,
      savedAt: Date.now(),
    };
    latestDraftRef.current = snapshot;

    if (!hasMeaningfulLocalDraft(snapshot)) {
      return;
    }

    draftClearedRef.current = false;
    const timer = window.setTimeout(() => {
      const now = Date.now();
      saveLocalStoryDraft({ ...snapshot, savedAt: now });
      setLastAutoSavedAt(now);
    }, 250);

    return () => window.clearTimeout(timer);
  }, [
    isEditing,
    title,
    arabicTitle,
    synopsis,
    lang,
    level,
    genre,
    coverType,
    coverPreset,
    coverImage,
    coverShowTitle,
    coverGlyph,
    isPublished,
    chapters,
  ]);

  // Synchronous flush on page hide / tab close / unmount so unsaved writing is NEVER lost
  useEffect(() => {
    if (isEditing) return;
    const flushDraft = () => {
      if (draftClearedRef.current) return;
      const snap = latestDraftRef.current;
      if (snap && hasMeaningfulLocalDraft(snap)) {
        saveLocalStoryDraft({ ...snap, savedAt: Date.now() });
      }
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushDraft();
    };
    window.addEventListener("beforeunload", flushDraft);
    window.addEventListener("pagehide", flushDraft);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("beforeunload", flushDraft);
      window.removeEventListener("pagehide", flushDraft);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      flushDraft();
    };
  }, [isEditing]);

  // Load story for editing
  useEffect(() => {
    if (!isEditing || !storyId || !ready) return;
    let cancelled = false;
    setLoadingStory(true);
    setLoadError(null);
    void getCommunityStoryDetail(storyId, user?.id)
      .then((detail) => {
        if (cancelled) return;
        if (!detail) {
          setLoadError("تعذّر العثور على القصة المطلوبة.");
          return;
        }
        if (!isCommunityStoryAuthor(detail, user)) {
          setLoadError("لا تملك صلاحية تعديل هذه القصة.");
          return;
        }
        setExistingStorage(detail.storage);
        setTitle(detail.title);
        setArabicTitle(detail.arabicTitle ?? "");
        setSynopsis(detail.synopsis ?? "");
        setLang(detail.lang);
        setLevel(detail.level);
        setGenre(detail.genre ?? COMMUNITY_GENRES[0]);
        setCoverType(detail.coverType);
        setCoverPreset(detail.coverPreset);
        setCoverImage(detail.coverImage);
        setCoverShowTitle(detail.coverShowTitle);
        setCoverGlyph(detail.coverGlyph ?? "");
        setIsPublished(detail.isPublished);
        setChapters(
          detail.chapters.length > 0
            ? detail.chapters.map((c) => ({ title: c.title, content: c.content }))
            : makeDefaultChapters(),
        );
        setActiveChapterIdx(0);
        if (detail.arabicTitle || detail.synopsis) {
          setExtrasOpen(true);
        }
      })
      .catch(() => {
        if (!cancelled) setLoadError("حدث خطأ أثناء تحميل القصة للتعديل.");
      })
      .finally(() => {
        if (!cancelled) setLoadingStory(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isEditing, storyId, ready, user]);

  const currentChapter = chapters[activeChapterIdx] ?? chapters[0];
  const totalWords = chapters.reduce((acc, c) => acc + countStoryWords(c.content), 0);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setCompressingCover(true);
    try {
      const dataUrl = await compressCoverImageToDataUrl(file);
      setCoverImage(dataUrl);
      setCoverType("image");
      toast.success("تم تجهيز صورة الغلاف");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر تحميل صورة الغلاف");
    } finally {
      setCompressingCover(false);
    }
  };

  const updateChapterField = (idx: number, patch: Partial<DraftChapter>) => {
    setChapters((prev) => prev.map((ch, i) => (i === idx ? { ...ch, ...patch } : ch)));
  };

  const addChapter = () => {
    if (chapters.length >= COMMUNITY_STORY_LIMITS.MAX_CHAPTERS) {
      toast.error(`الحد الأقصى هو ${COMMUNITY_STORY_LIMITS.MAX_CHAPTERS} فصلاً.`);
      return;
    }
    const nextIdx = chapters.length;
    setChapters((prev) => [...prev, { title: `الفصل ${nextIdx + 1}`, content: "" }]);
    setActiveChapterIdx(nextIdx);
  };

  const removeChapter = (idx: number) => {
    if (chapters.length <= 1) {
      toast.error("يجب أن تحتوي القصة على فصل واحد على الأقل.");
      return;
    }
    setChapters((prev) => prev.filter((_, i) => i !== idx));
    setActiveChapterIdx((cur) => (cur >= idx ? Math.max(0, cur - 1) : cur));
  };

  const moveChapter = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= chapters.length) return;
    setChapters((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
    setActiveChapterIdx(target);
  };

  const handleClearDraft = () => {
    draftClearedRef.current = true;
    latestDraftRef.current = null;
    clearLocalStoryDraft();
    setTitle("");
    setArabicTitle("");
    setSynopsis("");
    setCoverType("preset");
    setCoverPreset("emerald");
    setCoverImage(undefined);
    setCoverShowTitle(true);
    setCoverGlyph("");
    setChapters(makeDefaultChapters());
    setActiveChapterIdx(0);
    setLastAutoSavedAt(null);
    setRestoredFromDraft(false);
    toast.success("تم تفريغ المسودة");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || user.id === "guest") {
      toast.error("سجّل الدخول أولاً قبل النشر.");
      return;
    }
    if (banInfo.banned) {
      toast.error("حسابك محظور من النشر.");
      return;
    }
    setModerationError(null);
    setSaving(true);
    try {
      const saved = await saveCommunityStory({
        user,
        profile,
        existingStorage,
        input: {
          storyId: isEditing ? storyId : undefined,
          title,
          arabicTitle: arabicTitle || undefined,
          synopsis: synopsis || undefined,
          lang,
          level,
          genre,
          coverType,
          coverPreset,
          coverImage: coverType === "image" ? coverImage : undefined,
          coverShowTitle,
          coverGlyph: coverType === "preset" ? coverGlyph : undefined,
          isPublished,
          chapters,
        },
      });
      if (!isEditing) {
        draftClearedRef.current = true;
        latestDraftRef.current = null;
        clearLocalStoryDraft();
      }
      await queryClient.invalidateQueries({ queryKey: ["community-stories"] });
      toast.success(
        saved.isPublished ? "تم نشر قصتك بنجاح" : "تم حفظ القصة كمسودة خاصة",
      );
      navigate(`/stories/community/${saved.storyId}`, { replace: true });
    } catch (err) {
      const rawMsg = err instanceof Error ? err.message : "";
      const friendlyMsg =
        !rawMsg || rawMsg.trim().startsWith("{")
          ? "تعذر حفظ ونشر القصة. تأكد من اتصالك بالإنترنت وحاول مجدداً."
          : rawMsg;
      setModerationError(friendlyMsg);
      toast.error(friendlyMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!isEditing || !storyId || !user || !existingStorage) return;
    setDeleting(true);
    try {
      await deleteCommunityStory({
        story: { storyId, storage: existingStorage },
        user,
      });
      await queryClient.invalidateQueries({ queryKey: ["community-stories"] });
      toast.success("تم حذف القصة");
      navigate("/stories?tab=community", { replace: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذر حذف القصة");
    } finally {
      setDeleting(false);
      setConfirmDeleteOpen(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthBusy(true);
    try {
      const msg = await signInWithGoogle();
      if (msg) toast.error(msg);
      else toast.success("تم تسجيل الدخول بنجاح");
    } finally {
      setAuthBusy(false);
    }
  };

  const handleQuickLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthBusy(true);
    try {
      const msg = await signInQuick({ name: quickName });
      if (msg) toast.error(msg);
      else toast.success("أهلاً بك! يمكنك الآن نشر قصتك للجميع");
    } finally {
      setAuthBusy(false);
    }
  };

  if (!ready || loadingStory) {
    return (
      <main className="mx-auto flex min-h-screen max-w-2xl items-center justify-center px-5">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <LoaderCircle className="size-4 animate-spin" />
          <span>جارِ تجهيز المحرر…</span>
        </div>
      </main>
    );
  }

  if (loadError) {
    return (
      <main className="mx-auto min-h-screen max-w-2xl px-5 py-10">
        <Button asChild variant="secondary" size="sm" className="mb-6 gap-1.5">
          <Link to="/stories?tab=community">
            <ChevronRight className="size-4" />
            <span>العودة لقصص المستخدمين</span>
          </Link>
        </Button>
        <div className="surface rounded-2xl border border-border p-6 text-center">
          <p className="font-bold text-destructive">{loadError}</p>
        </div>
      </main>
    );
  }

  if (!isSignedIn) {
    return (
      <main className="mx-auto min-h-screen max-w-lg px-5 pb-12 pt-6">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0">
            <Link to="/stories?tab=community" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-base font-bold">نشر قصة جديدة</h1>
        </header>

        <section className="surface mt-6 rounded-3xl border border-border p-6">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
            <BookPlus className="size-6" />
          </div>
          <h2 className="mt-4 text-center text-lg font-bold">سجّل دخولك أولاً لتنشر قصتك للجميع</h2>
          <p className="mt-1.5 text-center text-sm leading-relaxed text-muted-foreground">
            يمكن لأي عضو كتابة قصصه أو رواياته ونشرها فوراً لتظهر لكل قرّاء التطبيق.
          </p>

          <Button
            type="button"
            disabled={authBusy}
            onClick={handleGoogleLogin}
            className="mt-5 h-12 w-full gap-2 rounded-2xl text-sm font-bold"
          >
            <UserCheck className="size-4" />
            <span>تسجيل الدخول عبر Google</span>
          </Button>

          <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <span>أو حساب سريع باسمك</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={handleQuickLogin} className="space-y-3">
            <input
              type="text"
              required
              maxLength={40}
              placeholder="اكتب اسمك المستعار أو الحقيقي"
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              className="h-12 w-full rounded-2xl border border-border bg-background px-4 text-sm outline-none focus:border-primary"
            />
            <Button
              type="submit"
              variant="secondary"
              disabled={authBusy || !quickName.trim()}
              className="h-11 w-full rounded-2xl text-sm font-bold"
            >
              متابعة والبدء بالكتابة
            </Button>
          </form>
        </section>
      </main>
    );
  }

  if (banInfo.banned) {
    return (
      <main className="mx-auto min-h-screen max-w-lg px-5 pb-12 pt-6">
        <header className="flex items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0">
            <Link to="/stories?tab=community" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <h1 className="text-base font-bold">النشر غير متاح</h1>
        </header>

        <section className="surface mt-6 rounded-3xl border border-destructive/40 bg-destructive/5 p-6 text-center">
          <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-destructive/15 text-destructive">
            <ShieldAlert className="size-6" />
          </div>
          <h2 className="mt-4 text-base font-bold text-destructive">
            تم حظر حسابك من نشر القصص
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            {banInfo.reason || "بسبب مخالفة معايير المحتوى والأدب العام في التطبيق."}
          </p>
          <Button asChild variant="secondary" className="mt-5 h-11 rounded-2xl px-6 text-xs font-bold">
            <Link to="/stories?tab=community">العودة إلى القصص</Link>
          </Button>
        </section>
      </main>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-16 pt-4 sm:px-6">
      <header className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/stories?tab=community" aria-label="رجوع">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <div className="min-w-0">
            <h1 className="truncate text-base font-bold leading-tight">
              {isEditing ? "تعديل قصتك" : "كتابة قصة"}
            </h1>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground tabular-nums">
              {profile?.name || "كاتب"} · {chapters.length} فصل · {totalWords.toLocaleString("ar")} كلمة
              {!isEditing && lastAutoSavedAt && " · محفوظة تلقائياً"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {!isEditing && lastAutoSavedAt && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleClearDraft}
              className="h-9 rounded-xl px-2.5 text-xs text-muted-foreground hover:text-destructive"
            >
              تفريغ
            </Button>
          )}
          {isEditing && (
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setConfirmDeleteOpen(true)}
              className="h-9 gap-1 rounded-xl px-3 text-xs"
            >
              <Trash2 className="size-3.5" />
              <span>حذف</span>
            </Button>
          )}
        </div>
      </header>

      <form onSubmit={handleSave} className="mt-4 space-y-3.5">
        {restoredFromDraft && !isEditing && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-primary/25 bg-primary/5 px-3.5 py-2 text-xs text-foreground/90">
            <span>تم استرجاع مسودتك المحفوظة تلقائياً.</span>
            <button
              type="button"
              onClick={() => setRestoredFromDraft(false)}
              className="shrink-0 font-semibold text-primary hover:underline"
            >
              حسناً
            </button>
          </div>
        )}

        {moderationError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs leading-relaxed text-destructive"
          >
            <ShieldAlert className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-bold">تعذر النشر</p>
              <p className="mt-0.5">{moderationError}</p>
            </div>
          </div>
        )}

        {/* Compact Story Setup + Cover */}
        <section className="surface rounded-2xl border border-border p-3.5 sm:p-4">
          <div className="flex items-start gap-3.5">
            {/* Compact Live Mini Cover */}
            <div className="w-[74px] shrink-0 sm:w-[84px]">
              <StoryCover
                id={storyId || "preview_story_id"}
                title={title.trim() || "عنوان قصتك"}
                alt={arabicTitle.trim() || title.trim() || "عنوان قصتك"}
                level={level}
                lang={lang}
                wordCount={Math.max(120, totalWords)}
                coverType={coverType}
                coverPreset={coverPreset}
                coverImage={coverType === "image" ? coverImage : undefined}
                coverShowTitle={coverShowTitle}
                coverGlyph={coverType === "preset" ? coverGlyph : undefined}
                authorName={profile?.name || "كاتب"}
                size="sm"
                className="w-full shadow-md"
              />
            </div>

            {/* Core Inputs: Title + Lang + Level */}
            <div className="min-w-0 flex-1 space-y-2.5">
              <input
                type="text"
                required
                minLength={2}
                maxLength={COMMUNITY_STORY_LIMITS.TITLE_MAX}
                aria-label="عنوان القصة"
                placeholder="عنوان القصة *"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                dir="auto"
                className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-semibold outline-none focus:border-primary"
              />

              <div className="grid grid-cols-2 gap-2">
                <select
                  aria-label="لغة نص القصة"
                  value={lang}
                  onChange={(e) => setLang(e.target.value)}
                  className="h-9 w-full rounded-xl border border-border bg-background px-2.5 text-xs font-medium outline-none focus:border-primary"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.flag} {l.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="المستوى"
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value))}
                  className="h-9 w-full rounded-xl border border-border bg-background px-2.5 text-xs font-medium outline-none focus:border-primary"
                >
                  {STORY_LEVEL_CODES.map((code, idx) => (
                    <option key={code} value={idx}>
                      مستوى {code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Compact Cover Style Bar */}
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border/60 pt-3">
            <div className="inline-flex h-9 shrink-0 items-center rounded-xl bg-muted/70 p-0.5">
              <button
                type="button"
                aria-pressed={coverType === "preset"}
                onClick={() => setCoverType("preset")}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition",
                  coverType === "preset"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Palette className="size-3.5" />
                <span>لون</span>
              </button>
              <button
                type="button"
                aria-pressed={coverType === "image"}
                onClick={() => {
                  setCoverType("image");
                  if (!coverImage) coverInputRef.current?.click();
                }}
                className={cn(
                  "inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-semibold transition",
                  coverType === "image"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <ImagePlus className="size-3.5" />
                <span>صورة</span>
              </button>
            </div>

            {coverType === "preset" ? (
              <>
                <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
                  {COMMUNITY_COVER_PALETTES.map((pal) => {
                    const active = coverPreset === pal.id;
                    return (
                      <button
                        key={pal.id}
                        type="button"
                        title={pal.label}
                        aria-label={pal.label}
                        aria-pressed={active}
                        onClick={() => setCoverPreset(pal.id)}
                        style={{ background: pal.bg }}
                        className={cn(
                          "grid size-7 shrink-0 place-items-center rounded-lg border text-white transition",
                          active
                            ? "ring-2 ring-primary ring-offset-1 ring-offset-background"
                            : "border-white/20 opacity-85 hover:opacity-100",
                        )}
                      >
                        {active && <Check className="size-3" />}
                      </button>
                    );
                  })}
                </div>

                {/* Tiny Compact Cover Symbol Field */}
                <label className="flex shrink-0 items-center gap-1.5">
                  <span className="text-[11px] font-medium text-muted-foreground">رمز</span>
                  <input
                    type="text"
                    maxLength={2}
                    aria-label="رمز الغلاف"
                    placeholder="📖"
                    value={coverGlyph}
                    onChange={(e) => setCoverGlyph(e.target.value)}
                    className="h-9 w-12 rounded-xl border border-border bg-background text-center text-base outline-none focus:border-primary"
                  />
                </label>
              </>
            ) : (
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={compressingCover}
                  onClick={() => coverInputRef.current?.click()}
                  className="h-9 gap-1.5 rounded-xl px-3 text-xs font-semibold"
                >
                  {compressingCover ? (
                    <>
                      <LoaderCircle className="size-3.5 animate-spin" />
                      <span>جارِ التجهيز…</span>
                    </>
                  ) : (
                    <>
                      <ImagePlus className="size-3.5" />
                      <span>{coverImage ? "تغيير الصورة" : "اختيار صورة"}</span>
                    </>
                  )}
                </Button>

                <button
                  type="button"
                  aria-pressed={coverShowTitle}
                  onClick={() => setCoverShowTitle((v) => !v)}
                  className={cn(
                    "inline-flex h-9 items-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition",
                    coverShowTitle
                      ? "border-primary/40 bg-primary/10 text-primary"
                      : "border-border bg-background text-muted-foreground",
                  )}
                >
                  {coverShowTitle ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  <span>{coverShowTitle ? "العنوان ظاهر" : "بدون عنوان"}</span>
                </button>
              </div>
            )}
          </div>

          {/* Optional Metadata Collapsible */}
          <div className="mt-2.5 border-t border-border/50 pt-2">
            <button
              type="button"
              aria-expanded={extrasOpen}
              onClick={() => setExtrasOpen((v) => !v)}
              className="flex w-full items-center justify-between py-1 text-xs font-medium text-muted-foreground transition hover:text-foreground"
            >
              <span>خيارات إضافية (عنوان مترجم، التصنيف، نبذة)</span>
              <ChevronDown
                className={cn("size-3.5 transition-transform", extrasOpen && "rotate-180")}
              />
            </button>

            {extrasOpen && (
              <div className="mt-2.5 space-y-2.5">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    maxLength={COMMUNITY_STORY_LIMITS.ARABIC_TITLE_MAX}
                    aria-label="عنوان إضافي أو مترجم"
                    placeholder="عنوان مترجم أو فرعي (اختياري)"
                    value={arabicTitle}
                    onChange={(e) => setArabicTitle(e.target.value)}
                    dir="auto"
                    className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                  />
                  <select
                    aria-label="التصنيف"
                    value={genre}
                    onChange={(e) => setGenre(e.target.value)}
                    className="h-9 w-full rounded-xl border border-border bg-background px-2.5 text-xs outline-none focus:border-primary"
                  >
                    {COMMUNITY_GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <textarea
                  rows={2}
                  maxLength={COMMUNITY_STORY_LIMITS.SYNOPSIS_MAX}
                  aria-label="نبذة مختصرة"
                  placeholder="نبذة مختصرة عن القصة (اختياري)…"
                  value={synopsis}
                  onChange={(e) => setSynopsis(e.target.value)}
                  dir="auto"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs leading-relaxed outline-none focus:border-primary"
                />
              </div>
            )}
          </div>
        </section>

        {/* Writing Canvas */}
        <section className="surface rounded-2xl border border-border p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto">
              {chapters.map((ch, idx) => {
                const active = idx === activeChapterIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveChapterIdx(idx)}
                    className={cn(
                      "h-8 shrink-0 rounded-lg border px-2.5 text-xs font-semibold transition",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {idx + 1}. {ch.title.trim() || `الفصل ${idx + 1}`}
                  </button>
                );
              })}
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={addChapter}
              className="h-8 shrink-0 gap-1 rounded-lg px-2.5 text-xs font-semibold"
            >
              <Plus className="size-3.5" />
              <span>فصل</span>
            </Button>
          </div>

          {currentChapter && (
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  maxLength={COMMUNITY_STORY_LIMITS.CHAPTER_TITLE_MAX}
                  placeholder={`عنوان الفصل ${activeChapterIdx + 1}`}
                  value={currentChapter.title}
                  onChange={(e) =>
                    updateChapterField(activeChapterIdx, { title: e.target.value })
                  }
                  dir="auto"
                  className="h-9 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xs font-bold outline-none focus:border-primary"
                />
                {chapters.length > 1 && (
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label="نقل للأعلى"
                      disabled={activeChapterIdx === 0}
                      onClick={() => moveChapter(activeChapterIdx, -1)}
                      className="grid size-9 place-items-center rounded-lg border border-border text-muted-foreground disabled:opacity-40"
                    >
                      <ArrowUp className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="نقل للأسفل"
                      disabled={activeChapterIdx >= chapters.length - 1}
                      onClick={() => moveChapter(activeChapterIdx, 1)}
                      className="grid size-9 place-items-center rounded-lg border border-border text-muted-foreground disabled:opacity-40"
                    >
                      <ArrowDown className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="حذف الفصل"
                      onClick={() => removeChapter(activeChapterIdx)}
                      className="grid size-9 place-items-center rounded-lg border border-destructive/30 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <textarea
                rows={11}
                required
                maxLength={COMMUNITY_STORY_LIMITS.CHAPTER_CONTENT_MAX}
                placeholder="اكتب قصتك هنا… كل جملة ستصبح قابلة للترجمة والاستماع تلقائياً."
                value={currentChapter.content}
                onChange={(e) =>
                  updateChapterField(activeChapterIdx, { content: e.target.value })
                }
                dir="auto"
                className="w-full rounded-xl border border-border bg-background p-3.5 text-[15px] leading-relaxed outline-none focus:border-primary"
              />

              <div className="flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
                <span>
                  {countStoryWords(currentChapter.content).toLocaleString("ar")} كلمة
                </span>
                <span>
                  {currentChapter.content.length.toLocaleString("ar")} /{" "}
                  {COMMUNITY_STORY_LIMITS.CHAPTER_CONTENT_MAX.toLocaleString("ar")} حرف
                </span>
              </div>
            </div>
          )}
        </section>

        {/* Clean Bottom Action Bar */}
        <div className="flex items-center justify-between gap-2.5 pt-1">
          <div className="inline-flex h-11 shrink-0 items-center rounded-xl bg-muted/70 p-1">
            <button
              type="button"
              aria-pressed={isPublished}
              onClick={() => setIsPublished(true)}
              className={cn(
                "h-9 rounded-lg px-3 text-xs font-bold transition",
                isPublished
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              للجميع
            </button>
            <button
              type="button"
              aria-pressed={!isPublished}
              onClick={() => setIsPublished(false)}
              className={cn(
                "h-9 rounded-lg px-3 text-xs font-bold transition",
                !isPublished
                  ? "bg-card text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              مسودة
            </button>
          </div>

          <Button
            type="submit"
            disabled={saving}
            className="h-11 flex-1 gap-2 rounded-xl px-5 text-sm font-bold shadow-xs sm:flex-none"
          >
            {saving ? (
              <>
                <LoaderCircle className="size-4 animate-spin" />
                <span>جارِ النشر…</span>
              </>
            ) : (
              <>
                <Save className="size-4" />
                <span>
                  {isEditing
                    ? "حفظ التعديلات"
                    : isPublished
                      ? "نشر القصة"
                      : "حفظ كمسودة"}
                </span>
              </>
            )}
          </Button>
        </div>

        <p className="text-center text-[11px] text-muted-foreground">
          تُحفظ مسودتك تلقائياً أثناء الكتابة حتى لو خرجت · يُرجى الالتزام بالأدب العام.
        </p>
      </form>

      {confirmDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تأكيد حذف القصة"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => !deleting && setConfirmDeleteOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="surface w-full max-w-sm rounded-3xl border border-border bg-card p-5 shadow-2xl"
          >
            <h2 className="text-base font-bold">حذف القصة نهائياً؟</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              ستُحذف القصة وكل فصولها ولا يمكن التراجع عن هذا الإجراء.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={deleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="h-10 rounded-xl"
              >
                إلغاء
              </Button>
              <Button
                type="button"
                variant="destructive"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="h-10 gap-1.5 rounded-xl"
              >
                {deleting ? <LoaderCircle className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
                <span>نعم، احذفها</span>
              </Button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
