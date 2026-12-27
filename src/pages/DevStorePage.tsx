import { useMemo, useState } from "react";
import {
  ArrowRight,
  Award,
  Check,
  ChevronLeft,
  Crown,
  FastForward,
  Gem,
  Gift,
  KeyRound,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Shield,
  ShoppingBag,
  Sparkles,
  Ticket,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../lib/auth";
import { useDevUserPreview } from "../lib/communityStories";
import { useCompanionAppearance } from "../lib/companionAppearance";
import {
  buildStoreCosmeticsCatalog,
  buyColorVoucherWithGems,
  buyCosmeticWithVouchers,
  buyGoldenKeysWithGems,
  buyMysteryChestWithGems,
  buyNirPassCardPack,
  buyNirPassTierSkip,
  buyNormalKeysWithGems,
  buyStarterBundleWithGems,
  buyXpPackWithGems,
  equipStoreCosmetic,
  grantDevTestGems,
  readStoreHistory,
  STORE_PRICES,
  VOUCHER_META,
  type CosmeticStoreCategory,
  type StoreCosmeticItem,
  type StoreHistoryEntry,
} from "../lib/devStore";
import {
  claimNirPassTier,
  useNirPass,
  type ChestLootOutcome,
  type MysteryChestTier,
} from "../lib/nirPass";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import {
  COMPENSATION_MAX_KEYS,
  MAX_GOLDEN_KEYS,
  useStageKeys,
  type VoucherColor,
} from "../lib/stageKeys";
import { cn } from "../lib/utils";

type StoreTab = "keys" | "vouchers" | "cosmetics" | "extras";

function QtyStepper({
  value,
  min = 1,
  max = 20,
  onChange,
  presets,
  ariaLabel,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
  presets?: number[];
  ariaLabel: string;
}) {
  const safeMax = Math.max(min, max);
  const clamped = Math.max(min, Math.min(safeMax, value));
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div
        role="group"
        aria-label={ariaLabel}
        className="inline-flex items-center rounded-xl border border-border bg-muted/40 p-0.5"
      >
        <button
          type="button"
          onClick={() => onChange(Math.max(min, clamped - 1))}
          disabled={clamped <= min}
          aria-label="إنقاص الكمية"
          className="grid size-9 place-items-center rounded-lg text-foreground transition hover:bg-card active:scale-95 disabled:opacity-40"
        >
          <Minus className="size-4" />
        </button>
        <span className="min-w-[2.5rem] text-center font-display text-sm font-bold tabular-nums text-foreground">
          {clamped}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(safeMax, clamped + 1))}
          disabled={clamped >= safeMax}
          aria-label="زيادة الكمية"
          className="grid size-9 place-items-center rounded-lg text-foreground transition hover:bg-card active:scale-95 disabled:opacity-40"
        >
          <Plus className="size-4" />
        </button>
      </div>

      {presets && presets.length > 0 && (
        <div className="flex items-center gap-1">
          {presets
            .filter((p) => p >= min && p <= safeMax)
            .map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onChange(p)}
                className={cn(
                  "min-h-[34px] min-w-[34px] rounded-lg px-2 text-xs font-semibold tabular-nums transition active:scale-95 whitespace-nowrap",
                  clamped === p
                    ? "bg-foreground text-background"
                    : "bg-muted/60 text-muted-foreground hover:text-foreground",
                )}
              >
                ×{p}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

function targetLabelAr(target: StoreCosmeticItem["target"]): string {
  if (target === "na") return "نا";
  if (target === "ni") return "ني";
  return "نا وني";
}

function formatShortTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString("ar-IQ", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function DevStorePage() {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const wallet = useStageKeys();
  const nirPass = useNirPass();
  const { appearance } = useCompanionAppearance();

  const [activeTab, setActiveTab] = useState<StoreTab>("keys");
  const [normalKeyPacks, setNormalKeyPacks] = useState(1);
  const [goldenKeyQty, setGoldenKeyQty] = useState(1);
  const [voucherQty, setVoucherQty] = useState<Record<VoucherColor, number>>({
    green: 1,
    red: 1,
    yellow: 1,
  });
  const [cardQty, setCardQty] = useState<Record<"reroll" | "boost" | "goldBoost", number>>({
    reroll: 1,
    boost: 1,
    goldBoost: 1,
  });
  const [xpPackQty, setXpPackQty] = useState(1);
  const [cosmeticFilter, setCosmeticFilter] = useState<"all" | CosmeticStoreCategory>("all");
  const [selectedSkipTier, setSelectedSkipTier] = useState<number | null>(null);
  const [lastLoot, setLastLoot] = useState<ChestLootOutcome | null>(null);
  const [history, setHistory] = useState<StoreHistoryEntry[]>(() => readStoreHistory());

  const cosmeticsCatalog = useMemo(() => buildStoreCosmeticsCatalog(), []);

  const filteredCosmetics = useMemo(() => {
    if (cosmeticFilter === "all") return cosmeticsCatalog;
    return cosmeticsCatalog.filter((it) => it.category === cosmeticFilter);
  }, [cosmeticFilter, cosmeticsCatalog]);

  const lockedTiers = useMemo(
    () => nirPass.tiers.filter((t) => !t.claimed && !t.skipped && nirPass.passPoints < t.requiredPoints),
    [nirPass.tiers, nirPass.passPoints],
  );

  const claimableSkippedTiers = useMemo(
    () => nirPass.tiers.filter((t) => t.skipped && !t.claimed),
    [nirPass.tiers],
  );

  const activeSkipTier = useMemo(() => {
    if (selectedSkipTier !== null) {
      const exact = lockedTiers.find((t) => t.tier === selectedSkipTier);
      if (exact) return exact;
    }
    return lockedTiers[0] ?? null;
  }, [lockedTiers, selectedSkipTier]);

  const refreshHistory = () => setHistory(readStoreHistory());

  const handleFeedback = (res: { ok: boolean; messageAr: string; chestLoot?: ChestLootOutcome }) => {
    if (res.ok) {
      toast.success(res.messageAr);
      if (res.chestLoot) setLastLoot(res.chestLoot);
      refreshHistory();
    } else {
      toast.error(res.messageAr);
    }
  };

  if (!isDev) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-5 text-center text-foreground"
      >
        <div className="grid size-16 place-items-center rounded-2xl border border-border bg-card shadow-sm">
          <Shield className="size-7 text-muted-foreground" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold">المتجر مخصّص للمطوّر حالياً</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          هذا القسم قيد التطوير والإعداد ضمن نسخة المطوّر فقط، وسيتم إتاحته للجميع قريباً.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground transition active:scale-95"
        >
          <ArrowRight className="size-4" />
          <span>العودة للرئيسية</span>
        </Link>
      </main>
    );
  }

  const maxNormalPacks = Math.max(
    1,
    Math.floor((COMPENSATION_MAX_KEYS - wallet.keys) / STORE_PRICES.normalKeyPackAmount),
  );
  const canBuyNormalKeys = wallet.keys + STORE_PRICES.normalKeyPackAmount <= COMPENSATION_MAX_KEYS;
  const maxGoldenQty = Math.max(1, MAX_GOLDEN_KEYS - wallet.goldenKeys);
  const canBuyGoldenKeys = wallet.goldenKeys < MAX_GOLDEN_KEYS;

  const normalTotalGems = normalKeyPacks * STORE_PRICES.normalKeyPackGems;
  const normalTotalKeys = normalKeyPacks * STORE_PRICES.normalKeyPackAmount;
  const goldenTotalGems = goldenKeyQty * STORE_PRICES.goldenKeyGems;

  const tabs: Array<{ id: StoreTab; label: string; icon: typeof KeyRound }> = [
    { id: "keys", label: "المفاتيح والنير باس", icon: KeyRound },
    { id: "vouchers", label: "القسائم", icon: Ticket },
    { id: "cosmetics", label: "الإكسسوارات", icon: Sparkles },
    { id: "extras", label: "الصناديق والإضافات", icon: Package },
  ];

  const cosmeticFilters: Array<{ id: "all" | CosmeticStoreCategory; label: string }> = [
    { id: "all", label: `الكل (${cosmeticsCatalog.length})` },
    { id: "accessory", label: "الإكسسوارات السوداء · 5 خضراء" },
    { id: "hat", label: "القبعات السوداء · 4 حمراء" },
    { id: "hair", label: "الشعر الأسود · 3 صفراء" },
  ];

  const chestDefs: Array<{
    tier: MysteryChestTier;
    titleAr: string;
    descAr: string;
    gemPrice: number;
    priceUnitAr: string;
    imgSrc: string;
    accentClass: string;
  }> = [
    {
      tier: "standard",
      titleAr: "الصندوق العادي",
      descAr: "مفاتيح عادية، خبرة XP، جواهر أو بطاقة تبديل مهام.",
      gemPrice: STORE_PRICES.chestStandardGems,
      priceUnitAr: "جواهر",
      imgSrc: REWARD_ASSETS.chestStandard,
      accentClass: "border-emerald-300/70 bg-emerald-50/70 dark:border-emerald-700/60 dark:bg-emerald-950/30",
    },
    {
      tier: "epic",
      titleAr: "الصندوق الإبيك",
      descAr: "فرصة أكبر لمفتاح ذهبي، نقاط نير باس ومضاعفات.",
      gemPrice: STORE_PRICES.chestEpicGems,
      priceUnitAr: "جواهر",
      imgSrc: REWARD_ASSETS.chestEpic,
      accentClass: "border-indigo-300/70 bg-indigo-50/70 dark:border-indigo-700/60 dark:bg-indigo-950/30",
    },
    {
      tier: "golden",
      titleAr: "الصندوق الأسطوري",
      descAr: "أعلى غنيمة: جواهر، مفاتيح ذهبية وبطاقات ×2.0.",
      gemPrice: STORE_PRICES.chestGoldenGems,
      priceUnitAr: "جوهرة",
      imgSrc: REWARD_ASSETS.chestGolden,
      accentClass: "border-amber-300/80 bg-amber-50/80 dark:border-amber-700/60 dark:bg-amber-950/35",
    },
  ];

  return (
    <main dir="rtl" className="mx-auto min-h-screen max-w-5xl px-4 pb-24 pt-5 sm:px-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            to="/"
            aria-label="العودة للرئيسية"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-border bg-card text-foreground transition hover:bg-muted active:scale-95"
          >
            <ArrowRight className="size-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="truncate font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              متجر نيرفا
            </h1>
            <p className="truncate text-xs text-muted-foreground">
              مخصّص لنسخة المطوّر · جميع الأسعار والمشتريات حقيقية ومحفوظة
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const added = grantDevTestGems(25);
            toast.success(added > 0 ? `تمت إضافة +${added} جوهرة لاختبار المتجر.` : "الرصيد وصل للحد الأقصى.");
          }}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground transition hover:bg-muted active:scale-95 whitespace-nowrap"
          title="إضافة جواهر لاختبار الشراء في نسخة المطوّر"
        >
          <Gem className="size-3.5 text-sky-500" />
          <span>+25 تجربة</span>
        </button>
      </header>

      {/* Live Wallet Strip */}
      <section
        aria-label="رصيد الحساب الحالي"
        className="mt-4 rounded-2xl border border-border bg-card p-3.5 sm:p-4"
      >
        <div className="grid grid-cols-3 gap-x-3 gap-y-3 sm:grid-cols-6">
          <WalletStat icon={<Gem className="size-4 text-sky-500" />} label="الجواهر" value={wallet.gems} />
          <WalletStat icon={<KeyRound className="size-4 text-foreground/80" />} label="عادية" value={wallet.keys} sub={`/${COMPENSATION_MAX_KEYS}`} />
          <WalletStat icon={<Crown className="size-4 text-amber-500" />} label="ذهبية" value={wallet.goldenKeys} sub={`/${MAX_GOLDEN_KEYS}`} />
          <WalletStat icon={<span className="size-2.5 rounded-full bg-emerald-600" />} label="خضراء" value={wallet.vouchersGreen} />
          <WalletStat icon={<span className="size-2.5 rounded-full bg-rose-600" />} label="حمراء" value={wallet.vouchersRed} />
          <WalletStat icon={<span className="size-2.5 rounded-full bg-amber-500" />} label="صفراء" value={wallet.vouchersYellow} />
        </div>
      </section>

      {/* Segmented Store Tabs */}
      <nav
        aria-label="أقسام المتجر"
        className="mt-4 flex gap-1 overflow-x-auto rounded-xl bg-muted/70 p-1 [scrollbar-width:none]"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex min-h-[42px] flex-1 shrink-0 items-center justify-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition active:scale-[0.98] whitespace-nowrap",
                active
                  ? "bg-card text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: Keys & Nir Pass Skip */}
      {activeTab === "keys" && (
        <div className="mt-5 space-y-5">
          {/* Starter Value Bundle */}
          <section className="rounded-2xl border border-amber-300/60 bg-gradient-to-l from-amber-50/90 via-card to-card p-4 dark:border-amber-700/50 dark:from-amber-950/30 sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
                  عرض توفير · اختيار المتجر
                </p>
                <h2 className="mt-1 font-display text-lg font-bold text-foreground">
                  باقة البداية السريعة
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  10 مفاتيح عادية · 1 مفتاح ذهبي · 1 بطاقة مضاعفة ×1.5 في حزمة واحدة.
                </p>
              </div>
              <button
                type="button"
                disabled={wallet.gems < STORE_PRICES.starterBundleGems}
                onClick={() => handleFeedback(buyStarterBundleWithGems())}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-sm font-bold text-background transition hover:opacity-90 active:scale-95 disabled:opacity-45 whitespace-nowrap"
              >
                <Gem className="size-4 text-sky-400" />
                <span className="tabular-nums">{STORE_PRICES.starterBundleGems} جواهر</span>
              </button>
            </div>
          </section>

          {/* Normal & Golden Keys Grid */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Regular Keys */}
            <article className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">حزمة مفاتيح عادية</p>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-foreground">
                      3 مفاتيح عادية
                    </h3>
                  </div>
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-muted/80 p-1.5">
                    <img
                      src={REWARD_ASSETS.keyNormal}
                      alt="مفتاح عادي"
                      className="size-full object-contain"
                    />
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  جوهرتان لكل 3 مفاتيح عادية · الرصيد الحالي{" "}
                  <span className="font-semibold tabular-nums text-foreground">
                    {wallet.keys}/{COMPENSATION_MAX_KEYS}
                  </span>
                </p>
              </div>

              <div className="space-y-3 border-t border-border/70 pt-3.5">
                <QtyStepper
                  value={normalKeyPacks}
                  min={1}
                  max={maxNormalPacks}
                  onChange={setNormalKeyPacks}
                  presets={[1, 3, 5]}
                  ariaLabel="كمية حزم المفاتيح العادية"
                />
                <button
                  type="button"
                  disabled={!canBuyNormalKeys || wallet.gems < normalTotalGems}
                  onClick={() => handleFeedback(buyNormalKeysWithGems(normalKeyPacks))}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground transition hover:opacity-95 active:scale-[0.98] disabled:opacity-45"
                >
                  <ShoppingBag className="size-4" />
                  <span className="tabular-nums">
                    {!canBuyNormalKeys
                      ? "وصلت للحد الأقصى"
                      : `شراء ${normalTotalKeys} مفتاح · ${normalTotalGems} جواهر`}
                  </span>
                </button>
              </div>
            </article>

            {/* Golden Keys */}
            <article className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">مفتاح ذهبي</p>
                    <h3 className="mt-0.5 font-display text-lg font-bold text-foreground">
                      1 مفتاح ذهبي
                    </h3>
                  </div>
                  <div className="grid size-12 shrink-0 place-items-center rounded-xl bg-amber-500/15 p-1.5">
                    <img
                      src={REWARD_ASSETS.keyGolden}
                      alt="مفتاح ذهبي"
                      className="size-full object-contain"
                    />
                  </div>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  جوهرتان لكل مفتاح ذهبي · الرصيد الحالي{" "}
                  <span className="font-semibold tabular-nums text-foreground">
                    {wallet.goldenKeys}/{MAX_GOLDEN_KEYS}
                  </span>
                </p>
              </div>

              <div className="space-y-3 border-t border-border/70 pt-3.5">
                <QtyStepper
                  value={goldenKeyQty}
                  min={1}
                  max={maxGoldenQty}
                  onChange={setGoldenKeyQty}
                  presets={[1, 2, 5]}
                  ariaLabel="كمية المفاتيح الذهبية"
                />
                <button
                  type="button"
                  disabled={!canBuyGoldenKeys || wallet.gems < goldenTotalGems}
                  onClick={() => handleFeedback(buyGoldenKeysWithGems(goldenKeyQty))}
                  className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-amber-700 active:scale-[0.98] disabled:opacity-45"
                >
                  <Crown className="size-4" />
                  <span className="tabular-nums">
                    {!canBuyGoldenKeys
                      ? "وصلت للحد الأقصى"
                      : `شراء ${goldenKeyQty} ذهبي · ${goldenTotalGems} جواهر`}
                  </span>
                </button>
              </div>
            </article>
          </div>

          {/* Nir Pass Tier Skip */}
          <section className="rounded-2xl border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs text-muted-foreground">
                  النير باس · {nirPass.seasonTitle}
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-foreground">
                  تخطي مرحلة من النير باس (مع حفظ نقاط XP)
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  تفتح لك المرحلة فوراً لاستلام جائزتها بدون لعب مهامها، وتبقى نقاط الخبرة{" "}
                  <span className="font-semibold tabular-nums text-foreground">
                    ({nirPass.passPoints.toLocaleString("en-US")} XP)
                  </span>{" "}
                  محفوظة بالكامل.
                </p>
              </div>
              <Link
                to="/nir-pass"
                className="inline-flex min-h-[38px] items-center gap-1 rounded-lg px-2.5 text-xs font-bold text-primary hover:bg-muted whitespace-nowrap"
              >
                <span>فتح النير باس</span>
                <ChevronLeft className="size-3.5" />
              </Link>
            </div>

            {claimableSkippedTiers.length > 0 && (
              <div className="mt-4 space-y-2 rounded-xl border border-emerald-300/70 bg-emerald-50/70 p-3.5 dark:border-emerald-800/60 dark:bg-emerald-950/30">
                <p className="text-xs font-bold text-emerald-800 dark:text-emerald-200">
                  مراحل تم تخطيها وجاهزة للاستلام:
                </p>
                <div className="flex flex-wrap gap-2">
                  {claimableSkippedTiers.map((t) => {
                    const needsChoice = Boolean(t.reward.choiceOptions && t.reward.choiceOptions.length > 0);
                    return needsChoice ? (
                      <Link
                        key={t.tier}
                        to="/nir-pass"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition active:scale-95"
                      >
                        <Gift className="size-3.5" />
                        <span>اختر جائزة مرحلة {t.tier}</span>
                      </Link>
                    ) : (
                      <button
                        key={t.tier}
                        type="button"
                        onClick={() => {
                          const res = claimNirPassTier(t.tier, { isAdmin: true });
                          if (res.ok) toast.success(res.messageAr);
                          else toast.error(res.messageAr);
                        }}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-800 active:scale-95"
                      >
                        <Gift className="size-3.5" />
                        <span>استلام جائزة مرحلة {t.tier}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeSkipTier ? (
              <div className="mt-4 space-y-3 border-t border-border/70 pt-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <label className="flex flex-1 flex-col gap-1.5 text-xs font-semibold text-foreground">
                    <span>اختر المرحلة المطلوب تخطيها:</span>
                    <select
                      value={activeSkipTier.tier}
                      onChange={(e) => setSelectedSkipTier(Number(e.target.value))}
                      className="min-h-[44px] w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {lockedTiers.map((t) => (
                        <option key={t.tier} value={t.tier}>
                          المرحلة {t.tier} · {t.reward.labelAr}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="sm:pt-5">
                    <button
                      type="button"
                      disabled={wallet.gems < STORE_PRICES.nirPassSkipGems}
                      onClick={() => handleFeedback(buyNirPassTierSkip(activeSkipTier.tier))}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-sm font-bold text-background transition hover:opacity-90 active:scale-95 disabled:opacity-45 sm:w-auto whitespace-nowrap"
                    >
                      <FastForward className="size-4" />
                      <span className="tabular-nums">
                        تخطي المرحلة {activeSkipTier.tier} · {STORE_PRICES.nirPassSkipGems} جواهر
                      </span>
                    </button>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  الجائزة: <span className="font-semibold text-foreground">{activeSkipTier.reward.labelAr}</span>
                  {" · "}
                  تتطلب عادةً{" "}
                  <span className="tabular-nums">{activeSkipTier.requiredPoints.toLocaleString("en-US")}</span>{" "}
                  نقطة نير باس.
                </p>
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-muted/50 px-4 py-3 text-xs text-muted-foreground">
                جميع مراحل النير باس (30 مرحلة) مفتوحة لديك بالفعل.
              </p>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: Colored Vouchers */}
      {activeTab === "vouchers" && (
        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {(["green", "red", "yellow"] as VoucherColor[]).map((color) => {
            const meta = VOUCHER_META[color];
            const qty = voucherQty[color];
            const totalGems = qty * meta.gemPrice;
            const balance =
              color === "green"
                ? wallet.vouchersGreen
                : color === "red"
                  ? wallet.vouchersRed
                  : wallet.vouchersYellow;

            return (
              <article
                key={color}
                className={cn(
                  "flex flex-col justify-between gap-4 rounded-2xl border p-5",
                  meta.surfaceClass,
                  meta.borderClass,
                )}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className={cn("text-xs font-semibold tabular-nums", meta.textClass)}>
                        رصيدك: {balance}
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-bold text-foreground">
                        {meta.labelAr}
                      </h2>
                    </div>
                    <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-card/85 shadow-sm">
                      <Ticket className={cn("size-5", meta.textClass)} />
                    </div>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-muted-foreground">
                    {meta.usageAr}
                  </p>
                  <p className="mt-1.5 text-xs font-bold tabular-nums text-foreground">
                    السعر: {meta.gemPrice} جواهر للبطاقة
                  </p>
                </div>

                <div className="space-y-3 border-t border-border/60 pt-3.5">
                  <QtyStepper
                    value={qty}
                    min={1}
                    max={25}
                    onChange={(next) => setVoucherQty((prev) => ({ ...prev, [color]: next }))}
                    presets={[1, 3, 5]}
                    ariaLabel={`كمية ${meta.labelAr}`}
                  />
                  <button
                    type="button"
                    disabled={wallet.gems < totalGems}
                    onClick={() => handleFeedback(buyColorVoucherWithGems(color, qty))}
                    className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-2.5 text-sm font-bold text-background transition hover:opacity-90 active:scale-[0.98] disabled:opacity-45"
                  >
                    <Gem className="size-4 text-sky-400" />
                    <span className="tabular-nums">
                      شراء {qty} · {totalGems} جواهر
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* TAB 3: Na & Ni Black Cosmetics with Colored Vouchers */}
      {activeTab === "cosmetics" && (
        <div className="mt-5 space-y-4">
          <p className="text-xs text-muted-foreground">
            المجموعة المتوفرة في المتجر حالياً:{" "}
            <span className="font-bold text-foreground">
              المجموعة السوداء فقط
            </span>{" "}
            (الشعر الأسود · الإكسسوارات السوداء · القبعات السوداء).
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {cosmeticFilters.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCosmeticFilter(f.id)}
                className={cn(
                  "min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold transition active:scale-95 whitespace-nowrap",
                  cosmeticFilter === f.id
                    ? "bg-foreground text-background"
                    : "border border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCosmetics.map((item) => {
              const meta = VOUCHER_META[item.voucherColor];
              const owned = appearance.unlockedRewardIds.includes(item.rewardId);
              const equipped = item.isEquipped(appearance);
              const balance =
                item.voucherColor === "green"
                  ? wallet.vouchersGreen
                  : item.voucherColor === "red"
                    ? wallet.vouchersRed
                    : wallet.vouchersYellow;
              const canAfford = balance >= item.voucherCost;

              return (
                <article
                  key={item.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-0.5"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="size-12 shrink-0 rounded-xl border border-black/10 shadow-inner"
                      style={{
                        background: `radial-gradient(circle at 30% 30%, #ffffff99, ${item.swatchHex} 65%)`,
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-muted-foreground">
                        {targetLabelAr(item.target)} ·{" "}
                        {item.category === "accessory"
                          ? "إكسسوار"
                          : item.category === "hat"
                            ? "قبعة"
                            : "شعر"}
                      </p>
                      <h3 className="mt-0.5 truncate text-sm font-bold text-foreground">
                        {item.labelAr}
                      </h3>
                      <p className={cn("mt-1 inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums", meta.textClass)}>
                        <span className={cn("size-2 rounded-full", meta.dotClass)} />
                        <span>
                          {item.voucherCost} {meta.shortAr}
                        </span>
                      </p>
                    </div>
                  </div>

                  {owned ? (
                    <button
                      type="button"
                      onClick={() => {
                        equipStoreCosmetic(item);
                        toast.success(`تم تجهيز «${item.labelAr}».`);
                      }}
                      className={cn(
                        "inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition active:scale-[0.98]",
                        equipped
                          ? "border border-emerald-400/70 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-200"
                          : "border border-border bg-muted/60 text-foreground hover:bg-muted",
                      )}
                    >
                      <Check className="size-3.5" />
                      <span>{equipped ? "مملوك ومُجهّز" : "مملوك · تجهيز الآن"}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleFeedback(buyCosmeticWithVouchers(item))}
                      className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition hover:opacity-95 active:scale-[0.98] disabled:opacity-45"
                    >
                      <Ticket className="size-3.5" />
                      <span className="tabular-nums">
                        شراء بـ {item.voucherCost} {meta.shortAr}
                      </span>
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: Extras (Mystery Chests, Boost Cards, XP Packs, History) */}
      {activeTab === "extras" && (
        <div className="mt-5 space-y-5">
          {lastLoot && (
            <section className="rounded-2xl border border-amber-400/70 bg-amber-50/80 p-4 dark:border-amber-700/60 dark:bg-amber-950/35">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-amber-800 dark:text-amber-300">
                    آخر غنيمة صندوق
                  </p>
                  <h3 className="mt-0.5 font-display text-base font-bold text-foreground">
                    {lastLoot.headlineAr}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {lastLoot.items.join(" · ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLastLoot(null)}
                  className="text-xs font-semibold text-muted-foreground hover:text-foreground"
                >
                  إخفاء
                </button>
              </div>
            </section>
          )}

          {/* Mystery Chests */}
          <section className="space-y-3">
            <h2 className="font-display text-base font-bold text-foreground">صناديق الحظ</h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
              {chestDefs.map((chest) => (
                <article
                  key={chest.tier}
                  className={cn("flex flex-col justify-between gap-4 rounded-2xl border p-5", chest.accentClass)}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-foreground">
                        {chest.titleAr}
                      </h3>
                      <img
                        src={chest.imgSrc}
                        alt={chest.titleAr}
                        className="size-12 shrink-0 object-contain drop-shadow-sm"
                      />
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                      {chest.descAr}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={wallet.gems < chest.gemPrice}
                    onClick={() => handleFeedback(buyMysteryChestWithGems(chest.tier))}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-foreground px-4 py-2 text-xs font-bold text-background transition hover:opacity-90 active:scale-[0.98] disabled:opacity-45"
                  >
                    <Gem className="size-3.5 text-sky-400" />
                    <span className="tabular-nums">
                      فتح بـ {chest.gemPrice} {chest.priceUnitAr}
                    </span>
                  </button>
                </article>
              ))}
            </div>
          </section>

          {/* Cards & XP Pack */}
          <section className="space-y-3">
            <h2 className="font-display text-base font-bold text-foreground">بطاقات النير باس والخبرة</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {(
                [
                  {
                    kind: "reroll" as const,
                    title: "تبديل مهام (خضراء)",
                    desc: `رصيدك: ${nirPass.rerollCharges}`,
                    price: STORE_PRICES.cardRerollGems,
                    icon: <RefreshCw className="size-4 text-emerald-600" />,
                  },
                  {
                    kind: "boost" as const,
                    title: "مضاعفة ×1.5 (صفراء)",
                    desc: `رصيدك: ${nirPass.boostCharges}`,
                    price: STORE_PRICES.cardBoostGems,
                    icon: <Zap className="size-4 text-amber-500" />,
                  },
                  {
                    kind: "goldBoost" as const,
                    title: "مضاعفة ×2.0 (ذهبية)",
                    desc: `رصيدك: ${nirPass.goldBoostCharges}`,
                    price: STORE_PRICES.cardGoldBoostGems,
                    icon: <Award className="size-4 text-amber-600" />,
                  },
                ]
              ).map((card) => {
                const qty = cardQty[card.kind];
                const cost = qty * card.price;
                return (
                  <article
                    key={card.kind}
                    className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-foreground">{card.title}</h3>
                        {card.icon}
                      </div>
                      <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                        {card.desc} · {card.price} جواهر/بطاقة
                      </p>
                    </div>
                    <div className="space-y-2.5 border-t border-border/70 pt-3">
                      <QtyStepper
                        value={qty}
                        min={1}
                        max={10}
                        onChange={(next) => setCardQty((prev) => ({ ...prev, [card.kind]: next }))}
                        ariaLabel={`كمية ${card.title}`}
                      />
                      <button
                        type="button"
                        disabled={wallet.gems < cost}
                        onClick={() => handleFeedback(buyNirPassCardPack(card.kind, qty))}
                        className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition active:scale-[0.98] disabled:opacity-45"
                      >
                        <span className="tabular-nums">شراء · {cost} جواهر</span>
                      </button>
                    </div>
                  </article>
                );
              })}

              {/* Instant XP Pack */}
              <article className="flex flex-col justify-between gap-3 rounded-2xl border border-border bg-card p-4">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-foreground">حزمة خبرة XP</h3>
                    <Sparkles className="size-4 text-primary" />
                  </div>
                  <p className="mt-1 text-xs tabular-nums text-muted-foreground">
                    +{STORE_PRICES.xpPackAmount} XP · {STORE_PRICES.xpPackGems} جواهر/حزمة
                  </p>
                </div>
                <div className="space-y-2.5 border-t border-border/70 pt-3">
                  <QtyStepper
                    value={xpPackQty}
                    min={1}
                    max={20}
                    onChange={setXpPackQty}
                    ariaLabel="كمية حزم الخبرة"
                  />
                  <button
                    type="button"
                    disabled={wallet.gems < xpPackQty * STORE_PRICES.xpPackGems}
                    onClick={() => handleFeedback(buyXpPackWithGems(xpPackQty))}
                    className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-bold text-primary-foreground transition active:scale-[0.98] disabled:opacity-45"
                  >
                    <span className="tabular-nums">
                      +{(xpPackQty * STORE_PRICES.xpPackAmount).toLocaleString("en-US")} XP ·{" "}
                      {xpPackQty * STORE_PRICES.xpPackGems} جواهر
                    </span>
                  </button>
                </div>
              </article>
            </div>
          </section>

          {/* Recent Store History */}
          <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <h2 className="font-display text-sm font-bold text-foreground">آخر المشتريات</h2>
            {history.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground">
                لم يتم إجراء أي عملية شراء بعد.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-border/70">
                {history.slice(0, 10).map((entry) => (
                  <li
                    key={entry.id}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs"
                  >
                    <span className="min-w-0 truncate font-medium text-foreground">
                      {entry.labelAr}
                    </span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {entry.costLabelAr} · {formatShortTime(entry.at)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

function WalletStat({
  icon,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  sub?: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-muted/45 px-2.5 py-2">
      <span className="shrink-0">{icon}</span>
      <div className="min-w-0">
        <p className="truncate text-[10.5px] text-muted-foreground">{label}</p>
        <p className="font-display text-sm font-bold leading-tight tabular-nums text-foreground">
          {value.toLocaleString("en-US")}
          {sub && <span className="text-[10.5px] font-normal text-muted-foreground">{sub}</span>}
        </p>
      </div>
    </div>
  );
}
