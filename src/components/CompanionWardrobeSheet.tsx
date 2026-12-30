import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Crown,
  Eye,
  Lock,
  RotateCcw,
  RotateCw,
  Sparkles,
  Wand2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAchievements, type AchievementBadge } from "../lib/achievements";
import { useAuth } from "../lib/auth";
import {
  AURA_PRESETS,
  NA_BODY_ACCESSORIES,
  NA_CLIP_PRESETS,
  NA_HAIR_PRESETS,
  NA_HAIR_STYLES,
  NA_HAT_STYLES,
  NI_BODY_ACCESSORIES,
  NI_HAIR_PRESETS,
  NI_HAIR_STYLES,
  NI_HAT_COLORS,
  NI_HAT_STYLES,
  NI_NECKLACE_STYLES,
  OUTFIT_PRESETS,
  VISOR_PRESETS,
  isPresetUnlocked,
  refreshCustomCosmeticsFromServer,
  useCompanionAppearance,
  type CompanionAppearanceConfig,
} from "../lib/companionAppearance";
import { isReportsOnlyModerator } from "../lib/communityStories";
import { checkIsModeratorAdmin } from "../lib/moderationAdmin";
import type { NiMood } from "../lib/niCompanion";
import { usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";
import { NiRobot } from "./NiRobot";

type WardrobeTab = "na" | "ni" | "style" | "custom";

const PREVIEW_MOODS: Array<{ id: NiMood; label: string }> = [
  { id: "idle", label: "هادئ" },
  { id: "happy", label: "فرحان" },
  { id: "dance", label: "رقص" },
  { id: "wave", label: "تحية" },
  { id: "celebrate", label: "احتفال" },
];

function findBadgeTitle(badges: AchievementBadge[], badgeId?: string): string {
  if (!badgeId) return "";
  if (badgeId === "nir-pass-s1-t5") {
    return "جائزة مستوى ٥ في نير باس";
  }
  if (badgeId === "nir-pass-s1-t15") {
    return "جائزة مستوى ١٥ في نير باس";
  }
  if (badgeId === "nir-pass-s1-t30" || badgeId === "nir-pass-s1-finale") {
    return "جائزة مستوى ٣٠ في نير باس";
  }
  if (badgeId === "store-black-only") {
    return "حصري من المتجر (المجموعة السوداء)";
  }
  const b = badges.find((item) => item.id === badgeId);
  return b ? `يتطلب وسام: ${b.titleAr} (المستوى ${b.tier})` : "يُفتح من الأوسمة أو الفعاليات";
}

export function CompanionWardrobeSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [prefs] = usePrefs();
  const { user } = useAuth();
  const { badges, unlockedCount, totalCount } = useAchievements(prefs.active);
  const { appearance, customItems, updateAppearance, toggleCustomItem, resetAppearance } =
    useCompanionAppearance();

  const [tab, setTab] = useState<WardrobeTab>("na");
  const [mood, setMood] = useState<NiMood>("happy");
  const [spinBack, setSpinBack] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [previewAsUser, setPreviewAsUser] = useState(false);
  const [previewPatch, setPreviewPatch] = useState<Partial<CompanionAppearanceConfig> | null>(null);
  const effectiveAdmin = isAdmin && !previewAsUser;

  useEffect(() => {
    if (!open) return;
    void refreshCustomCosmeticsFromServer();
    if (isReportsOnlyModerator(user)) {
      setIsAdmin(true);
      return;
    }
    void checkIsModeratorAdmin(user).then(setIsAdmin);
  }, [open, user]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const livePreviewConfig = useMemo<CompanionAppearanceConfig>(
    () => ({
      ...appearance,
      ...(previewPatch ?? {}),
    }),
    [appearance, previewPatch],
  );

  const isItemVisibleToUser = (requiredBadgeId?: string, rewardId?: string): boolean => {
    if (effectiveAdmin) return true;
    if (!requiredBadgeId) return true;
    if (requiredBadgeId.startsWith("nir-pass-s1-t")) return true;
    if (rewardId && appearance.unlockedRewardIds.includes(rewardId)) return true;
    return false;
  };

  if (!open) return null;

  const visibleNaHair = NA_HAIR_PRESETS.filter((hair) => {
    if (effectiveAdmin) return true;
    if (appearance.unlockedRewardIds.includes(hair.id)) return true;
    if (hair.devOnly) return false;
    return isItemVisibleToUser(hair.requiredBadgeId, hair.id);
  });
  const visibleNaHairStyles = NA_HAIR_STYLES.filter(
    (st) => effectiveAdmin || !st.devOnly || appearance.unlockedRewardIds.includes(st.rewardId),
  );
  const visibleNiHairStyles = NI_HAIR_STYLES.filter(
    (st) => effectiveAdmin || !st.devOnly || appearance.unlockedRewardIds.includes(st.rewardId),
  );
  const visibleNiHairPresets = NI_HAIR_PRESETS.filter(
    (hair) => effectiveAdmin || !hair.devOnly || appearance.unlockedRewardIds.includes(hair.id),
  );
  const visibleNaClips = NA_CLIP_PRESETS.filter((clip) =>
    isItemVisibleToUser(clip.requiredBadgeId, clip.rewardId),
  );
  const visibleNaHats = NA_HAT_STYLES.filter((hat) =>
    isItemVisibleToUser(hat.requiredBadgeId, hat.rewardId),
  );
  const visibleNaBodyAcc = NA_BODY_ACCESSORIES.filter((acc) =>
    isItemVisibleToUser(acc.requiredBadgeId, acc.rewardId),
  );
  const visibleNiHats = NI_HAT_STYLES.filter((hat) =>
    isItemVisibleToUser(hat.requiredBadgeId, hat.rewardId),
  );
  const visibleNiHatColors = NI_HAT_COLORS.filter((col) =>
    isItemVisibleToUser(col.requiredBadgeId, col.id),
  );
  const visibleNiNecklaces = NI_NECKLACE_STYLES.filter((neck) =>
    isItemVisibleToUser(neck.requiredBadgeId, neck.rewardId),
  );
  const visibleNiBodyAcc = NI_BODY_ACCESSORIES.filter((acc) =>
    isItemVisibleToUser(acc.requiredBadgeId, acc.rewardId),
  );
  const visibleOutfits = OUTFIT_PRESETS.filter((outfit) =>
    isItemVisibleToUser(outfit.requiredBadgeId, outfit.id),
  );
  const visibleVisors = VISOR_PRESETS.filter((visor) =>
    isItemVisibleToUser(visor.requiredBadgeId, visor.id),
  );
  const visibleAuras = AURA_PRESETS.filter((aura) =>
    isItemVisibleToUser(aura.requiredBadgeId, aura.rewardId),
  );
  const visibleCustomItems = effectiveAdmin
    ? customItems
    : customItems.filter((item) => appearance.unlockedRewardIds.includes(item.id));
  const showStyleTab =
    effectiveAdmin ||
    visibleOutfits.length > 1 ||
    visibleVisors.length > 1 ||
    visibleAuras.length > 1;
  const showCustomTab = effectiveAdmin || visibleCustomItems.length > 0;

  const tryEquip = (
    unlocked: boolean,
    patch: Partial<CompanionAppearanceConfig>,
    label: string,
    lockedReason: string,
  ) => {
    if (unlocked) {
      setPreviewPatch(null);
      updateAppearance(patch);
      toast.success(`تم تطبيق «${label}»`);
    } else {
      setPreviewPatch(patch);
      toast.info(`معاينة مؤقتة فقط · ${lockedReason}`);
    }
  };

  const tabs: Array<{ id: WardrobeTab; label: string }> = [
    { id: "na", label: effectiveAdmin ? "شعر ومشبك نا" : "مظهر نا" },
    { id: "ni", label: effectiveAdmin ? "شعر وقبعات ني" : "مظهر ني" },
    ...(showStyleTab ? [{ id: "style" as WardrobeTab, label: "الأزياء والهالة" }] : []),
    ...(showCustomTab
      ? [
          {
            id: "custom" as WardrobeTab,
            label: effectiveAdmin
              ? `إضافات AI (${visibleCustomItems.length})`
              : `إضافات (${visibleCustomItems.length})`,
          },
        ]
      : []),
  ];

  const activeTab: WardrobeTab =
    (tab === "style" && !showStyleTab) || (tab === "custom" && !showCustomTab) ? "na" : tab;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end bg-background/80 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="خزانة تخصيص نا وني"
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex max-h-[92dvh] w-full max-w-lg animate-rise flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-muted-foreground/35 sm:hidden" />

        {/* Header */}
        <div className="flex shrink-0 items-center justify-between gap-2 px-4 pb-2.5 pt-3">
          <div>
            <h2 className="text-base font-extrabold text-foreground">خزانة تخصيص نا وني</h2>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {!isAdmin
                ? "المظهر الافتراضي ومكافآت موسم نير باس"
                : previewAsUser
                  ? "معاينة المستخدم: عناصر الموسم والافتراضي فقط"
                  : `أوسمتك المفتوحة: ${unlockedCount}/${totalCount} · صلاحية المطوّر مفعّلة`}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setPreviewPatch(null);
                  setPreviewAsUser((v) => !v);
                }}
                aria-label="معاينة كمستخدم"
                className={cn(
                  "inline-flex h-9 items-center gap-1 rounded-xl border px-2.5 text-[11px] font-bold transition active:scale-95",
                  previewAsUser
                    ? "border-amber-500/60 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "border-border bg-muted/60 text-muted-foreground hover:text-foreground",
                )}
              >
                <Eye className="size-3.5" />
                <span>{previewAsUser ? "وضع المطوّر" : "كمستخدم"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setPreviewPatch(null);
                resetAppearance();
                toast.success("تمت استعادة الشكل الافتراضي لـ نا وني");
              }}
              aria-label="استعادة الافتراضي"
              className="grid size-9 place-items-center rounded-xl border border-border bg-muted/60 text-muted-foreground transition hover:text-foreground active:scale-95"
            >
              <RotateCcw className="size-4" />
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

        {/* Live 3D Stage */}
        <div className="relative mx-4 shrink-0 overflow-hidden rounded-2xl border border-border/80 bg-gradient-to-b from-primary/10 via-secondary/50 to-background px-3 py-3">
          <div className="flex items-center justify-around py-1">
            <div className="flex flex-col items-center">
              <NiRobot
                character="na"
                mood={mood}
                size={84}
                turnY={spinBack ? 180 : 18}
                appearanceOverride={livePreviewConfig}
                customItemsOverride={customItems}
              />
              <span className="mt-1 text-[11px] font-bold text-foreground">NA · نا</span>
            </div>
            <div className="flex flex-col items-center">
              <NiRobot
                character="ni"
                mood={mood}
                size={84}
                turnY={spinBack ? 180 : -18}
                appearanceOverride={livePreviewConfig}
                customItemsOverride={customItems}
              />
              <span className="mt-1 text-[11px] font-bold text-foreground">NI · ني</span>
            </div>
          </div>

          {previewPatch && (
            <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
              <span>معاينة مؤقتة لعنصر مقفل</span>
              <button
                type="button"
                onClick={() => setPreviewPatch(null)}
                className="underline"
              >
                إلغاء المعاينة
              </button>
            </div>
          )}

          <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border/60 pt-2">
            <div className="no-scrollbar flex items-center gap-1 overflow-x-auto">
              {PREVIEW_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMood(m.id)}
                  className={cn(
                    "h-7 shrink-0 rounded-lg px-2.5 text-[11px] font-semibold transition",
                    mood === m.id
                      ? "bg-primary text-primary-foreground"
                      : "bg-background/70 text-muted-foreground hover:text-foreground",
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setSpinBack((s) => !s)}
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-border bg-background/80 px-2 text-[11px] font-semibold text-foreground transition active:scale-95"
            >
              <RotateCw className="size-3" />
              <span>{spinBack ? "الأمام" : "الظهر 3D"}</span>
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <nav
          className={cn(
            "mt-3 grid shrink-0 gap-1 px-4",
            tabs.length === 2
              ? "grid-cols-2"
              : tabs.length === 3
                ? "grid-cols-3"
                : "grid-cols-4",
          )}
        >
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={cn(
                "min-h-[36px] rounded-xl px-1.5 text-[11px] font-bold transition whitespace-nowrap",
                activeTab === t.id
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/70 text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </nav>

        {/* Scrollable Wardrobe Grid */}
        <div className="flex-1 overflow-y-auto px-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3">
          {activeTab === "na" && (
            <div className="space-y-4">
              {visibleNaHairStyles.length > 1 && (
                <section>
                  <h3 className="mb-2 text-xs font-bold text-foreground">
                    {effectiveAdmin ? "تسريحة شعر نا (مطوّر)" : "تسريحة شعر نا"}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {visibleNaHairStyles.map((st) => {
                      const active = (appearance.naHairStyle ?? "classic") === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            tryEquip(true, { naHairStyle: st.id }, st.labelAr, "")
                          }
                          className={cn(
                            "flex items-center gap-2 rounded-2xl border p-2 text-right transition active:scale-[0.98]",
                            active
                              ? "border-primary bg-primary/10"
                              : "border-border bg-background/60 hover:bg-muted/40",
                          )}
                        >
                          <span className="pointer-events-none grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary/10">
                            <NiRobot
                              character="na"
                              size={38}
                              mood="happy"
                              disableCssAnimations
                              appearanceOverride={{
                                ...appearance,
                                naHairStyle: st.id,
                                naHatStyle: "none",
                              }}
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-bold text-foreground">
                              {st.labelAr}
                            </span>
                            <span className="block truncate text-[10px] text-muted-foreground">
                              {active ? "مستخدم حالياً" : st.descAr}
                            </span>
                          </span>
                          {active && <Check className="size-4 shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">ألوان شعر نا</h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleNaHair.map((hair) => {
                    const unlocked = isPresetUnlocked(
                      hair.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      hair.id,
                      effectiveAdmin,
                    );
                    const active = appearance.naHairPresetId === hair.id;
                    const reason = findBadgeTitle(badges, hair.requiredBadgeId);
                    return (
                      <button
                        key={hair.id}
                        type="button"
                        onClick={() =>
                          tryEquip(unlocked, { naHairPresetId: hair.id }, hair.labelAr, reason)
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60 hover:bg-muted/40"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span
                          className="size-8 shrink-0 rounded-xl border border-black/15 shadow-inner"
                          style={{
                            background: `linear-gradient(135deg, ${hair.top}, ${hair.mid} 55%, ${hair.deep})`,
                          }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {hair.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم حالياً" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">إكسسوارات ومشبك شعر نا</h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleNaClips.map((clip) => {
                    const unlocked = isPresetUnlocked(
                      clip.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      clip.rewardId,
                      effectiveAdmin,
                    );
                    const active = appearance.naClipStyle === clip.id;
                    const reason = findBadgeTitle(badges, clip.requiredBadgeId);
                    return (
                      <button
                        key={clip.id}
                        type="button"
                        onClick={() =>
                          tryEquip(unlocked, { naClipStyle: clip.id }, clip.labelAr, reason)
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60 hover:bg-muted/40"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span
                          className="grid size-8 shrink-0 place-items-center rounded-xl border border-black/10"
                          style={{ backgroundColor: `${clip.color}28`, color: clip.color }}
                        >
                          <Sparkles className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {clip.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم حالياً" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">
                  {isAdmin ? "قبعة نا (جائزة الموسم ١)" : "قبعة نا"}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleNaHats.map((hat) => {
                    const unlocked = isPresetUnlocked(
                      hat.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      hat.rewardId,
                      effectiveAdmin,
                    );
                    const active = appearance.naHatStyle === hat.id;
                    const reason = findBadgeTitle(badges, hat.requiredBadgeId);
                    return (
                      <button
                        key={hat.id}
                        type="button"
                        onClick={() =>
                          tryEquip(unlocked, { naHatStyle: hat.id }, hat.labelAr, reason)
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60 hover:bg-muted/40"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-600">
                          <Crown className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {hat.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم حالياً" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">
                  {isAdmin ? "إكسسوارات جسم نا (وردي)" : "إكسسوارات جسم نا"}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleNaBodyAcc.map((acc) => {
                    const unlocked = isPresetUnlocked(
                      acc.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      acc.rewardId,
                      effectiveAdmin,
                    );
                    const active = (appearance.naOutfitId || "") === acc.outfitId;
                    const reason = findBadgeTitle(badges, acc.requiredBadgeId);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() =>
                          tryEquip(
                            unlocked,
                            { naOutfitId: acc.outfitId || undefined },
                            acc.labelAr,
                            reason,
                          )
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60 hover:bg-muted/40"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span
                          className="size-8 shrink-0 rounded-xl border border-black/10"
                          style={{ backgroundColor: acc.color }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {acc.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم حالياً" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {activeTab === "ni" && (
            <div className="space-y-4">
              {visibleNiHairStyles.length > 1 && (
                <section>
                  <h3 className="mb-2 text-xs font-bold text-foreground">
                    {effectiveAdmin ? "تسريحة شعر ني (مطوّر)" : "تسريحة شعر ني"}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {visibleNiHairStyles.map((st) => {
                      const active = (appearance.niHairStyle ?? "none") === st.id;
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() =>
                            tryEquip(
                              true,
                              {
                                niHairStyle: st.id,
                                ...(st.id === "movie-curly" && appearance.niHatStyle === "straw"
                                  ? { niHatStyle: "none" }
                                  : {}),
                              },
                              st.labelAr,
                              "",
                            )
                          }
                          className={cn(
                            "flex items-center gap-2 rounded-2xl border p-2 text-right transition active:scale-[0.98]",
                            active
                              ? "border-primary bg-primary/10"
                              : "border-border bg-background/60 hover:bg-muted/40",
                          )}
                        >
                          <span className="pointer-events-none grid size-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-primary/10">
                            <NiRobot
                              character="ni"
                              size={38}
                              mood="happy"
                              disableCssAnimations
                              appearanceOverride={{
                                ...appearance,
                                niHairStyle: st.id,
                                niHatStyle: "none",
                              }}
                            />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-bold text-foreground">
                              {st.labelAr}
                            </span>
                            <span className="block truncate text-[10px] text-muted-foreground">
                              {active ? "مستخدم حالياً" : st.descAr}
                            </span>
                          </span>
                          {active && <Check className="size-4 shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              {visibleNiHairPresets.length > 0 && (
                <section>
                  <h3 className="mb-2 text-xs font-bold text-foreground">
                    {effectiveAdmin ? "ألوان شعر ني (مطوّر)" : "ألوان شعر ني"}
                  </h3>
                  <div className="grid grid-cols-2 gap-2">
                    {visibleNiHairPresets.map((hair) => {
                      const active = (appearance.niHairPresetId ?? "ni-hair-black") === hair.id;
                      return (
                        <button
                          key={hair.id}
                          type="button"
                          onClick={() =>
                            tryEquip(
                              true,
                              {
                                niHairPresetId: hair.id,
                                ...(appearance.niHairStyle !== "movie-curly"
                                  ? {
                                      niHairStyle: "movie-curly",
                                      ...(appearance.niHatStyle === "straw"
                                        ? { niHatStyle: "none" }
                                        : {}),
                                    }
                                  : {}),
                              },
                              hair.labelAr,
                              "",
                            )
                          }
                          className={cn(
                            "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                            active
                              ? "border-primary bg-primary/10"
                              : "border-border bg-background/60 hover:bg-muted/40",
                          )}
                        >
                          <span
                            className="size-8 shrink-0 rounded-xl border border-black/15 shadow-inner"
                            style={{
                              background: `linear-gradient(135deg, ${hair.top}, ${hair.mid} 55%, ${hair.deep})`,
                            }}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-bold text-foreground">
                              {hair.labelAr}
                            </span>
                            <span className="block truncate text-[10px] text-muted-foreground">
                              {active ? "مستخدم حالياً" : effectiveAdmin ? "متاح للمطوّر" : "مفتوح"}
                            </span>
                          </span>
                          {active && <Check className="size-4 shrink-0 text-primary" />}
                        </button>
                      );
                    })}
                  </div>
                </section>
              )}

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">شكل قبعة ني</h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleNiHats.map((hat) => {
                    const unlocked = isPresetUnlocked(
                      hat.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      hat.rewardId,
                      effectiveAdmin,
                    );
                    const active = appearance.niHatStyle === hat.id;
                    const reason = findBadgeTitle(badges, hat.requiredBadgeId);
                    return (
                      <button
                        key={hat.id}
                        type="button"
                        onClick={() =>
                          tryEquip(
                            unlocked,
                            {
                              niHatStyle: hat.id,
                              ...(hat.id === "none" &&
                              effectiveAdmin &&
                              (appearance.niHairStyle ?? "none") === "none"
                                ? { niHairStyle: "movie-curly" }
                                : {}),
                            },
                            hat.labelAr,
                            reason,
                          )
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60 hover:bg-muted/40"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-amber-500/15 text-amber-500">
                          <Crown className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {hat.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم حالياً" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">لون قبعة ني</h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleNiHatColors.map((col) => {
                    const unlocked = isPresetUnlocked(
                      col.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      col.id,
                      effectiveAdmin,
                    );
                    const active = appearance.niHatColorId === col.id;
                    const reason = findBadgeTitle(badges, col.requiredBadgeId);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() =>
                          tryEquip(unlocked, { niHatColorId: col.id }, col.labelAr, reason)
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60 hover:bg-muted/40"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span
                          className="size-8 shrink-0 rounded-xl border border-black/15"
                          style={{
                            background: `linear-gradient(135deg, ${col.crownTop}, ${col.crownMid} 60%, ${col.bandHex})`,
                          }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {col.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم حالياً" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">
                  {isAdmin ? "قلادة عنق ني (جائزة الموسم ١)" : "قلادة عنق ني"}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleNiNecklaces.map((neck) => {
                    const unlocked = isPresetUnlocked(
                      neck.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      neck.rewardId,
                      effectiveAdmin,
                    );
                    const active = appearance.niNecklaceStyle === neck.id;
                    const reason = findBadgeTitle(badges, neck.requiredBadgeId);
                    return (
                      <button
                        key={neck.id}
                        type="button"
                        onClick={() =>
                          tryEquip(unlocked, { niNecklaceStyle: neck.id }, neck.labelAr, reason)
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60 hover:bg-muted/40"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-yellow-400/20 text-yellow-600">
                          <Sparkles className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {neck.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم حالياً" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">
                  {isAdmin ? "إكسسوارات جسم ني (وردي)" : "إكسسوارات جسم ني"}
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleNiBodyAcc.map((acc) => {
                    const unlocked = isPresetUnlocked(
                      acc.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      acc.rewardId,
                      effectiveAdmin,
                    );
                    const active = (appearance.niOutfitId || "") === acc.outfitId;
                    const reason = findBadgeTitle(badges, acc.requiredBadgeId);
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() =>
                          tryEquip(
                            unlocked,
                            { niOutfitId: acc.outfitId || undefined },
                            acc.labelAr,
                            reason,
                          )
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60 hover:bg-muted/40"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span
                          className="size-8 shrink-0 rounded-xl border border-black/10"
                          style={{ backgroundColor: acc.color }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {acc.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم حالياً" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {activeTab === "style" && (
            <div className="space-y-4">
              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">الأزياء والأطقم (للاثنين)</h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleOutfits.map((outfit) => {
                    const unlocked = isPresetUnlocked(
                      outfit.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      outfit.id,
                      effectiveAdmin,
                    );
                    const active = appearance.outfitId === outfit.id;
                    const reason = findBadgeTitle(badges, outfit.requiredBadgeId);
                    return (
                      <button
                        key={outfit.id}
                        type="button"
                        onClick={() =>
                          tryEquip(unlocked, { outfitId: outfit.id }, outfit.labelAr, reason)
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60 hover:bg-muted/40"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span
                          className="size-8 shrink-0 rounded-xl border border-black/10"
                          style={{
                            background: `linear-gradient(135deg, ${outfit.accent}, ${outfit.accentDeep})`,
                          }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {outfit.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم حالياً" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">لون العيون المضيئة</h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleVisors.map((visor) => {
                    const unlocked = isPresetUnlocked(
                      visor.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      visor.id,
                      effectiveAdmin,
                    );
                    const active = appearance.visorId === visor.id;
                    const reason = findBadgeTitle(badges, visor.requiredBadgeId);
                    return (
                      <button
                        key={visor.id}
                        type="button"
                        onClick={() =>
                          tryEquip(unlocked, { visorId: visor.id }, visor.labelAr, reason)
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span
                          className="size-8 shrink-0 rounded-xl border border-black/10"
                          style={{
                            background: `radial-gradient(circle, ${visor.eyeBright}, ${visor.eyeMain})`,
                          }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {visor.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مستخدم" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold text-foreground">الهالة المحيطة</h3>
                <div className="grid grid-cols-2 gap-2">
                  {visibleAuras.map((aura) => {
                    const unlocked = isPresetUnlocked(
                      aura.requiredBadgeId,
                      badges,
                      appearance.unlockedRewardIds,
                      aura.rewardId,
                      effectiveAdmin,
                    );
                    const active = appearance.auraStyle === aura.id;
                    const reason = findBadgeTitle(badges, aura.requiredBadgeId);
                    return (
                      <button
                        key={aura.id}
                        type="button"
                        onClick={() =>
                          tryEquip(unlocked, { auraStyle: aura.id }, aura.labelAr, reason)
                        }
                        className={cn(
                          "flex items-center gap-2.5 rounded-2xl border p-2.5 text-right transition active:scale-[0.98]",
                          active
                            ? "border-primary bg-primary/10"
                            : unlocked
                              ? "border-border bg-background/60"
                              : "border-border/60 bg-muted/30 opacity-80",
                        )}
                      >
                        <span
                          className="size-8 shrink-0 rounded-full border-2"
                          style={{
                            borderColor: aura.color,
                            backgroundColor: `${aura.color}22`,
                          }}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-xs font-bold text-foreground">
                            {aura.labelAr}
                          </span>
                          <span className="block truncate text-[10px] text-muted-foreground">
                            {unlocked ? (active ? "مفعّلة" : "متاح") : reason}
                          </span>
                        </span>
                        {active ? (
                          <Check className="size-4 shrink-0 text-primary" />
                        ) : !unlocked ? (
                          <Lock className="size-3.5 shrink-0 text-muted-foreground" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {activeTab === "custom" && (
            <div className="space-y-2.5">
              {visibleCustomItems.length === 0 ? (
                <div className="rounded-2xl border border-border bg-muted/30 p-6 text-center">
                  <Wand2 className="mx-auto size-7 text-muted-foreground/70" />
                  <p className="mt-2 text-xs font-bold text-foreground">
                    لا توجد إضافات مخصّصة بعد
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    {isAdmin
                      ? "الإكسسوارات والتصاميم الحصرية من الفعاليات واستوديو المطوّر ستظهر هنا فوراً."
                      : "أي إضافات أو هدايا تُرسل لك ستظهر هنا تلقائياً."}
                  </p>
                </div>
              ) : (
                visibleCustomItems.map((item) => {
                  const unlocked =
                    effectiveAdmin ||
                    item.unlockSource === "free" ||
                    appearance.unlockedRewardIds.includes(item.id) ||
                    (item.unlockBadgeId
                      ? badges.some((b) => b.id === item.unlockBadgeId && b.unlocked)
                      : false);
                  const active = appearance.equippedCustomIds.includes(item.id);
                  const targetLabel =
                    item.target === "ni"
                      ? "خاص بـ ني"
                      : item.target === "na"
                        ? "خاص بـ نا"
                        : "لـ ني ونا";
                  return (
                    <div
                      key={item.id}
                      className={cn(
                        "flex items-center justify-between gap-3 rounded-2xl border p-3 transition",
                        active
                          ? "border-primary bg-primary/10"
                          : "border-border bg-background/60",
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-xs font-bold text-foreground">
                            {item.titleAr}
                          </span>
                          <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            {targetLabel}
                          </span>
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-muted-foreground">
                          {item.descriptionAr}
                        </p>
                        {!unlocked && (
                          <p className="mt-1 text-[10px] font-semibold text-amber-600 dark:text-amber-400">
                            {item.unlockSource === "event"
                              ? "جائزة فعالية خاصة · اربحها من صفحة الأحداث"
                              : "تصميم حصري من المطوّر"}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (unlocked) {
                            setPreviewPatch(null);
                            toggleCustomItem(item.id);
                            toast.success(active ? `تمت إزالة «${item.titleAr}»` : `تم ارتداء «${item.titleAr}»`);
                          } else {
                            setPreviewPatch({
                              equippedCustomIds: Array.from(
                                new Set([...appearance.equippedCustomIds, item.id]),
                              ),
                            });
                            toast.info("معاينة مؤقتة · اربح هذا التصميم من صفحة الأحداث والفعاليات");
                          }
                        }}
                        className={cn(
                          "h-9 shrink-0 rounded-xl px-3 text-xs font-bold transition active:scale-95",
                          active
                            ? "bg-primary text-primary-foreground"
                            : unlocked
                              ? "border border-border bg-secondary text-foreground"
                              : "border border-border bg-muted text-muted-foreground",
                        )}
                      >
                        {active ? "مفعّل" : unlocked ? "ارتداء" : "معاينة"}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
