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
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { NiRobot } from "../components/NiRobot";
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

type StoreTab = "chests_keys" | "vouchers" | "cosmetics" | "extras";

const VOUCHER_ASSET: Record<VoucherColor, string> = {
  green: REWARD_ASSETS.cardGreen,
  red: REWARD_ASSETS.cardRed,
  yellow: REWARD_ASSETS.cardGold,
};

function getVoucherCount(
  sk: { vouchersGreen: number; vouchersRed: number; vouchersYellow: number },
  color: VoucherColor,
): number {
  if (color === "green") return sk.vouchersGreen;
  if (color === "red") return sk.vouchersRed;
  return sk.vouchersYellow;
}

const CHEST_CONFIG: Array<{
  tier: MysteryChestTier;
  titleAr: string;
  subtitleAr: string;
  oddsAr: string;
  cost: number;
  image: string;
  accentColor: string;
  glowBg: string;
  borderClass: string;
  badgeClass: string;
  tierLabel: string;
}> = [
  {
    tier: "standard",
    titleAr: "الصندوق العادي",
    subtitleAr: "مفاتيح، نقاط XP، أو قسيمة خضراء",
    oddsAr: "مكافآت يومية مضمونة",
    cost: STORE_PRICES.chestStandardGems,
    image: REWARD_ASSETS.chestStandard,
    accentColor: "#9A6B4C",
    glowBg: "radial-gradient(circle, rgba(184,106,61,0.34) 0%, rgba(184,106,61,0) 72%)",
    borderClass: "border-[#B86A3D]/35 hover:border-[#B86A3D]/70",
    badgeClass: "bg-[#B86A3D]/15 text-[#9E522B] dark:text-[#E5B885]",
    tierLabel: "عادي",
  },
  {
    tier: "epic",
    titleAr: "الصندوق الإبيك",
    subtitleAr: "مفاتيح ذهبية وقسائم حمراء أو مضاعفات",
    oddsAr: "فرصة عالية للقطع النادرة",
    cost: STORE_PRICES.chestEpicGems,
    image: REWARD_ASSETS.chestEpic,
    accentColor: "#7C3AED",
    glowBg: "radial-gradient(circle, rgba(124,58,237,0.36) 0%, rgba(124,58,237,0) 72%)",
    borderClass: "border-violet-500/40 hover:border-violet-500/80",
    badgeClass: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
    tierLabel: "إبيك",
  },
  {
    tier: "golden",
    titleAr: "الصندوق الأسطوري",
    subtitleAr: "أندر القسائم الصفراء، ذهبية، ومضاعف ×2",
    oddsAr: "أقوى جوائز الموسم",
    cost: STORE_PRICES.chestGoldenGems,
    image: REWARD_ASSETS.chestGolden,
    accentColor: "#D97706",
    glowBg: "radial-gradient(circle, rgba(245,158,11,0.44) 0%, rgba(245,158,11,0) 72%)",
    borderClass: "border-amber-500/50 hover:border-amber-400",
    badgeClass: "bg-amber-500/18 text-amber-800 dark:text-amber-300",
    tierLabel: "أسطوري",
  },
];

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
        className="inline-flex items-center rounded-xl border border-border bg-muted/45 p-0.5"
      >
        <button
          type="button"
          onClick={() => onChange(Math.max(min, clamped - 1))}
          disabled={clamped <= min}
          aria-label="إنقاص الكمية"
          className="grid size-8 place-items-center rounded-lg text-foreground transition hover:bg-card active:scale-95 disabled:opacity-40"
        >
          <Minus className="size-3.5" />
        </button>
        <span className="min-w-[2.25rem] text-center font-display text-sm font-extrabold tabular-nums text-foreground">
          {clamped}
        </span>
        <button
          type="button"
          onClick={() => onChange(Math.min(safeMax, clamped + 1))}
          disabled={clamped >= safeMax}
          aria-label="زيادة الكمية"
          className="grid size-8 place-items-center rounded-lg text-foreground transition hover:bg-card active:scale-95 disabled:opacity-40"
        >
          <Plus className="size-3.5" />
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
                  "h-8 min-w-[2rem] rounded-lg border px-2 font-display text-[11px] font-bold tabular-nums transition active:scale-95",
                  clamped === p
                    ? "border-[#231914] bg-[#231914] text-[#FAF4EC] dark:border-[#B86A3D] dark:bg-[#B86A3D] dark:text-white"
                    : "border-border bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {p}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

function CosmeticPreviewCard({
  item,
  owned,
  equipped,
  voucherBalance,
  onBuy,
  onEquip,
}: {
  item: StoreCosmeticItem;
  owned: boolean;
  equipped: boolean;
  voucherBalance: number;
  onBuy: () => void;
  onEquip: () => void;
}) {
  const [previewChar, setPreviewChar] = useState<"na" | "ni">(
    item.target === "ni" ? "ni" : "na",
  );
  const vMeta = VOUCHER_META[item.voucherColor];
  const vImg = VOUCHER_ASSET[item.voucherColor];
  const canAfford = voucherBalance >= item.voucherCost;

  const activePersona: "na" | "ni" =
    item.target === "both" ? previewChar : item.target === "ni" ? "ni" : "na";

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-3xl border bg-card transition hover:shadow-lg",
        equipped
          ? "border-[#B86A3D] ring-1 ring-[#B86A3D]/40"
          : owned
            ? "border-emerald-500/45"
            : "border-border/80",
      )}
    >
      {/* Live Character Preview Stage */}
      <div className="relative flex aspect-[4/3.6] flex-col items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_40%,#F8EFE4_0%,#EFE2D3_65%,#E5D2BC_100%)] p-3 dark:bg-[radial-gradient(circle_at_50%_40%,#33241C_0%,#241914_70%,#1B130F_100%)]">
        {/* Subtle dark pedestal shadow */}
        <div
          aria-hidden="true"
          className="absolute bottom-3.5 h-3.5 w-24 rounded-full bg-black/15 blur-md dark:bg-black/45"
        />

        {/* Character Badge Top Right */}
        <span className="absolute right-2.5 top-2.5 rounded-full border border-black/10 bg-white/85 px-2 py-0.5 text-[10px] font-extrabold text-[#231914] backdrop-blur-xs dark:border-white/15 dark:bg-[#231914]/85 dark:text-[#FAF4EC]">
          {item.target === "both" ? "نا و ني" : item.target === "na" ? "مظهر نا" : "مظهر ني"}
        </span>

        {/* Owned / Equipped Badge Top Left */}
        {equipped ? (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#231914] px-2 py-0.5 text-[10px] font-extrabold text-[#E5B885]">
            <Check className="size-3" />
            <span>مرتدى</span>
          </span>
        ) : owned ? (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-extrabold text-white">
            مملوك
          </span>
        ) : null}

        {/* Actual Na / Ni Live Preview wearing the exact black item! */}
        <div className="relative z-10 -mt-1 transition-transform duration-300 group-hover:scale-105">
          <NiRobot
            character={activePersona}
            mood={equipped ? "celebrate" : "happy"}
            size={108}
            appearanceOverride={item.applyPatch}
          />
        </div>

        {/* Toggle between Na & Ni for dual-character cosmetics */}
        {item.target === "both" && (
          <div className="absolute bottom-2 left-1/2 z-20 inline-flex -translate-x-1/2 rounded-full border border-black/10 bg-white/90 p-0.5 shadow-xs backdrop-blur-xs dark:border-white/15 dark:bg-[#231914]/90">
            <button
              type="button"
              onClick={() => setPreviewChar("na")}
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition",
                previewChar === "na"
                  ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]"
                  : "text-[#6D5546] dark:text-[#D5C0AA]",
              )}
            >
              نا
            </button>
            <button
              type="button"
              onClick={() => setPreviewChar("ni")}
              className={cn(
                "rounded-full px-2.5 py-0.5 text-[10px] font-extrabold transition",
                previewChar === "ni"
                  ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D]"
                  : "text-[#6D5546] dark:text-[#D5C0AA]",
              )}
            >
              ني
            </button>
          </div>
        )}
      </div>

      {/* Info & Action Footer */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
        <div>
          <div className="flex items-center gap-1.5">
            <span
              className="size-2.5 shrink-0 rounded-full ring-2 ring-black/10 dark:ring-white/20"
              style={{ backgroundColor: item.swatchHex }}
            />
            <span className="text-[10.5px] font-bold text-muted-foreground">
              {item.category === "accessory"
                ? "إكسسوار أسود"
                : item.category === "hat"
                  ? "قبعة سوداء"
                  : "شعر أسود"}
            </span>
          </div>
          <h3 className="mt-1 line-clamp-2 text-[13px] font-extrabold leading-snug text-foreground">
            {item.labelAr}
          </h3>
        </div>

        {owned ? (
          <button
            type="button"
            disabled={equipped}
            onClick={onEquip}
            className={cn(
              "flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl text-xs font-extrabold transition active:scale-[0.98]",
              equipped
                ? "bg-muted text-muted-foreground"
                : "bg-[#231914] text-[#FAF4EC] hover:bg-[#35261E] dark:bg-[#B86A3D] dark:text-white",
            )}
          >
            {equipped ? (
              <>
                <Check className="size-3.5" />
                <span>مطبّق الآن</span>
              </>
            ) : (
              <span>ارتداء على {item.target === "both" ? "نا وني" : item.target === "na" ? "نا" : "ني"}</span>
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={onBuy}
            disabled={!canAfford}
            className={cn(
              "flex h-10 w-full items-center justify-center gap-2 rounded-2xl border px-3 text-xs font-extrabold transition active:scale-[0.98]",
              canAfford
                ? "border-[#231914] bg-[#231914] text-[#FAF4EC] hover:opacity-95 dark:border-[#B86A3D] dark:bg-[#B86A3D] dark:text-white"
                : "border-border bg-muted/60 text-muted-foreground",
            )}
          >
            <img
              src={vImg}
              alt={vMeta.shortAr}
              className="h-5 w-4 shrink-0 rounded-[2px] object-contain drop-shadow-xs"
            />
            <span className="tabular-nums">
              {item.voucherCost} {vMeta.shortAr}
            </span>
          </button>
        )}
      </div>
    </article>
  );
}

export function DevStorePage() {
  const { user } = useAuth();
  const { isDev } = useDevUserPreview(user);
  const stageKeys = useStageKeys();
  const nirPass = useNirPass();
  const { appearance } = useCompanionAppearance();

  const [tab, setTab] = useState<StoreTab>("chests_keys");
  const [cosmeticCategory, setCosmeticCategory] = useState<CosmeticStoreCategory>("accessory");
  const [normalKeyPacks, setNormalKeyPacks] = useState(1);
  const [goldenKeyQty, setGoldenKeyQty] = useState(1);
  const [voucherQty, setVoucherQty] = useState<Record<VoucherColor, number>>({
    green: 1,
    red: 1,
    yellow: 1,
  });
  const [xpQty, setXpQty] = useState(1);
  const [cardQty, setCardQty] = useState<Record<"reroll" | "boost" | "goldBoost", number>>({
    reroll: 1,
    boost: 1,
    goldBoost: 1,
  });
  const [history, setHistory] = useState<StoreHistoryEntry[]>(() => readStoreHistory());

  // Dramatic Centered Chest Reveal Modal State
  const [chestModal, setChestModal] = useState<{
    tier: MysteryChestTier;
    phase: "ready" | "opening" | "revealed";
    loot: ChestLootOutcome | null;
  } | null>(null);

  const cosmeticsCatalog = useMemo(() => buildStoreCosmeticsCatalog(), []);
  const filteredCosmetics = useMemo(
    () => cosmeticsCatalog.filter((item) => item.category === cosmeticCategory),
    [cosmeticsCatalog, cosmeticCategory],
  );

  const nextLockedTier = useMemo(
    () => nirPass.tiers.find((t) => !t.unlocked) ?? null,
    [nirPass.tiers],
  );

  const refreshHistory = () => setHistory(readStoreHistory());

  if (!isDev) {
    return (
      <main
        dir="rtl"
        className="mx-auto flex min-h-[75dvh] max-w-md flex-col items-center justify-center px-5 text-center text-foreground"
      >
        <div className="grid size-14 place-items-center rounded-2xl border border-border bg-card text-muted-foreground">
          <Shield className="size-7" />
        </div>
        <h1 className="mt-4 font-display text-lg font-extrabold">المتجر متاح للمطوّر فقط</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
          هذا المتجر قيد التجربة الداخلية في نسخة المطوّر فقط ولا يظهر للمتعلّمين حالياً.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
        >
          العودة للرئيسية
        </Link>
      </main>
    );
  }

  const normalMaxPacks = Math.max(
    1,
    Math.floor((COMPENSATION_MAX_KEYS - stageKeys.keys) / STORE_PRICES.normalKeyPackAmount),
  );
  const goldenMaxQty = Math.max(1, MAX_GOLDEN_KEYS - stageKeys.goldenKeys);

  const handleOpenChestModal = (tier: MysteryChestTier) => {
    setChestModal({ tier, phase: "ready", loot: null });
  };

  const handleConfirmOpenChest = () => {
    if (!chestModal || chestModal.phase !== "ready") return;
    const cfg = CHEST_CONFIG.find((c) => c.tier === chestModal.tier)!;
    if (stageKeys.gems < cfg.cost) {
      toast.error(`رصيد الجواهر غير كافٍ. تحتاج ${cfg.cost} جوهرة.`);
      return;
    }
    setChestModal({ tier: chestModal.tier, phase: "opening", loot: null });
    window.setTimeout(() => {
      const res = buyMysteryChestWithGems(chestModal.tier);
      if (res.ok && res.chestLoot) {
        setChestModal({ tier: chestModal.tier, phase: "revealed", loot: res.chestLoot });
        refreshHistory();
      } else {
        setChestModal(null);
        toast.error(res.messageAr);
      }
    }, 850);
  };

  const activeChestCfg = chestModal
    ? CHEST_CONFIG.find((c) => c.tier === chestModal.tier) ?? CHEST_CONFIG[0]
    : null;

  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen w-full max-w-4xl px-4 pb-28 pt-4 text-foreground sm:px-6 sm:pt-6"
    >
      {/* Clean Top Bar */}
      <header className="mb-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            to="/"
            aria-label="العودة إلى الرئيسية"
            className="grid size-10 shrink-0 place-items-center rounded-2xl border border-border bg-card text-foreground transition hover:bg-muted active:scale-95"
          >
            <ArrowRight className="size-4.5" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-display text-xl font-extrabold tracking-tight sm:text-2xl">
                متجر نيرفا
              </h1>
              <span className="shrink-0 rounded-full bg-[#B86A3D]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#9E522B] dark:text-[#E5B885]">
                للمطوّر
              </span>
            </div>
            <p className="truncate text-[11px] font-medium text-muted-foreground">
              الصناديق والمفاتيح، القسائم الملونة، والمجموعة السوداء لـ نا وني
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            const added = grantDevTestGems(25);
            toast.success(`تم شحن +${added} جوهرة للاختبار`);
          }}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-2xl border border-border bg-card px-3 text-[11px] font-extrabold text-foreground transition hover:bg-muted active:scale-95"
        >
          <Gem className="size-3.5 text-sky-500" />
          <span>+25 جوهرة</span>
        </button>
      </header>

      {/* Dark Espresso Wallet Hero */}
      <section className="relative overflow-hidden rounded-[28px] border border-[#3E2B21] bg-[#231914] p-5 text-[#FAF4EC] shadow-[0_22px_50px_-28px_rgba(35,25,20,0.68)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-20 size-56 rounded-full bg-[#B86A3D]/25 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-12 size-48 rounded-full bg-amber-500/12 blur-3xl"
        />

        <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold text-[#E5B885]">رصيد محفظتك الحالية</p>
            <div className="mt-1.5 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <span className="grid size-10 place-items-center rounded-2xl bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/30">
                  <Gem className="size-5" />
                </span>
                <div>
                  <p className="font-display text-2xl font-extrabold leading-none tabular-nums">
                    {stageKeys.gems}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-[#E8D8C6]/75">جوهرة</p>
                </div>
              </div>

              <div className="h-8 w-px bg-white/12" aria-hidden="true" />

              <div className="flex items-center gap-2">
                <img
                  src={REWARD_ASSETS.keyNormal}
                  alt="مفاتيح عادية"
                  className="size-8 object-contain drop-shadow"
                />
                <div>
                  <p className="font-display text-lg font-extrabold leading-none tabular-nums">
                    {stageKeys.keys}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#E8D8C6]/70">عادي</p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <img
                  src={REWARD_ASSETS.keyGolden}
                  alt="مفاتيح ذهبية"
                  className="size-8 object-contain drop-shadow"
                />
                <div>
                  <p className="font-display text-lg font-extrabold leading-none tabular-nums">
                    {stageKeys.goldenKeys}
                  </p>
                  <p className="mt-0.5 text-[10px] text-[#E8D8C6]/70">ذهبي</p>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Mini Voucher Balance Chips */}
          <div className="grid grid-cols-3 gap-2 sm:w-auto">
            {(["green", "red", "yellow"] as VoucherColor[]).map((color) => {
              const meta = VOUCHER_META[color];
              const count = getVoucherCount(stageKeys, color);
              return (
                <button
                  key={color}
                  type="button"
                  onClick={() => setTab("vouchers")}
                  className="flex min-w-[78px] items-center justify-center gap-2 rounded-2xl border border-white/12 bg-white/8 px-3 py-2 backdrop-blur-xs transition hover:bg-white/14 active:scale-95"
                >
                  <img
                    src={VOUCHER_ASSET[color]}
                    alt={meta.shortAr}
                    className="h-7 w-5 shrink-0 object-contain drop-shadow"
                  />
                  <div className="text-right leading-tight">
                    <p className="font-display text-sm font-extrabold tabular-nums">{count}</p>
                    <p className="text-[9.5px] text-[#E8D8C6]/75">{meta.shortAr}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Clean Segmented Tabs */}
      <nav
        role="tablist"
        aria-label="أقسام المتجر"
        className="mt-4 grid grid-cols-4 gap-1 rounded-2xl border border-border bg-muted/60 p-1"
      >
        {(
          [
            { id: "chests_keys", label: "الصناديق والمفاتيح", icon: Gift },
            { id: "vouchers", label: "القسائم", icon: Sparkles },
            { id: "cosmetics", label: "نا وني الأسود", icon: Crown },
            { id: "extras", label: "النير باس", icon: Zap },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={cn(
                "flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-xl px-1.5 text-[10.5px] font-extrabold transition sm:flex-row sm:gap-1.5 sm:text-xs",
                active
                  ? "bg-[#231914] text-[#FAF4EC] shadow-xs dark:bg-[#B86A3D] dark:text-white"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-3.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* ============================================================
       * TAB 1: الصناديق والمفاتيح (Keep the beloved Chest & Key artwork!)
       * ============================================================ */}
      {tab === "chests_keys" && (
        <div className="mt-5 space-y-6">
          {/* Mystery Chests Grid */}
          <section>
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-extrabold text-foreground">
                  صناديق الكنز
                </h2>
                <p className="text-[11.5px] text-muted-foreground">
                  اضغط على أي صندوق لعرضه في وسط الشاشة وفتحه بنفسك
                </p>
              </div>
            </div>

            <div className="grid gap-3.5 sm:grid-cols-3">
              {CHEST_CONFIG.map((chest) => {
                const canAfford = stageKeys.gems >= chest.cost;
                return (
                  <button
                    key={chest.tier}
                    type="button"
                    onClick={() => handleOpenChestModal(chest.tier)}
                    className={cn(
                      "group relative flex flex-col items-center overflow-hidden rounded-3xl border bg-card p-5 text-center transition hover:-translate-y-0.5 hover:shadow-xl active:scale-[0.98]",
                      chest.borderClass,
                    )}
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute top-2 size-40 rounded-full opacity-80 transition duration-300 group-hover:scale-110"
                      style={{ background: chest.glowBg }}
                    />

                    <span
                      className={cn(
                        "relative z-10 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold",
                        chest.badgeClass,
                      )}
                    >
                      {chest.tierLabel}
                    </span>

                    <img
                      src={chest.image}
                      alt={chest.titleAr}
                      className="relative z-10 my-2 size-28 object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.22)] transition duration-300 group-hover:scale-110"
                    />

                    <h3 className="relative z-10 font-display text-base font-extrabold text-foreground">
                      {chest.titleAr}
                    </h3>
                    <p className="relative z-10 mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      {chest.subtitleAr}
                    </p>

                    <div
                      className={cn(
                        "relative z-10 mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl text-xs font-extrabold transition",
                        canAfford
                          ? "bg-[#231914] text-[#FAF4EC] dark:bg-[#B86A3D] dark:text-white"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      <Gem className="size-3.5 text-sky-400" />
                      <span className="tabular-nums">{chest.cost} جوهرة · فتح</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Keys Cards */}
          <section>
            <h2 className="mb-3 font-display text-base font-extrabold text-foreground">
              المفاتيح
            </h2>
            <div className="grid gap-3.5 sm:grid-cols-2">
              {/* Normal Keys */}
              <article className="flex flex-col justify-between gap-4 rounded-3xl border border-border bg-card p-5 shadow-xs">
                <div className="flex items-center gap-4">
                  <div className="grid size-20 shrink-0 place-items-center rounded-2xl bg-[radial-gradient(circle,#F6ECE0_0%,#EADAC6_100%)] p-2 dark:bg-[radial-gradient(circle,#362820_0%,#251B15_100%)]">
                    <img
                      src={REWARD_ASSETS.keyNormal}
                      alt="مفتاح عادي"
                      className="size-16 object-contain drop-shadow"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-extrabold">
                      حزمة {STORE_PRICES.normalKeyPackAmount} مفاتيح عادية
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      كل حزمة تمنحك {STORE_PRICES.normalKeyPackAmount} مفاتيح مقابل{" "}
                      {STORE_PRICES.normalKeyPackGems} جوهرة فقط.
                    </p>
                  </div>
                </div>

                <QtyStepper
                  value={normalKeyPacks}
                  min={1}
                  max={normalMaxPacks}
                  onChange={setNormalKeyPacks}
                  presets={[1, 2, 5]}
                  ariaLabel="عدد حزم المفاتيح العادية"
                />

                <button
                  type="button"
                  onClick={() => {
                    const res = buyNormalKeysWithGems(normalKeyPacks);
                    if (res.ok) {
                      toast.success(res.messageAr);
                      refreshHistory();
                    } else {
                      toast.error(res.messageAr);
                    }
                  }}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-[#231914] text-xs font-extrabold text-[#FAF4EC] transition hover:opacity-95 active:scale-[0.98] dark:bg-[#B86A3D] dark:text-white"
                >
                  <KeyRound className="size-4" />
                  <span className="tabular-nums">
                    شراء {normalKeyPacks * STORE_PRICES.normalKeyPackAmount} مفتاح ·{" "}
                    {normalKeyPacks * STORE_PRICES.normalKeyPackGems} جوهرة
                  </span>
                </button>
              </article>

              {/* Golden Keys */}
              <article className="flex flex-col justify-between gap-4 rounded-3xl border border-amber-500/40 bg-card p-5 shadow-xs">
                <div className="flex items-center gap-4">
                  <div className="grid size-20 shrink-0 place-items-center rounded-2xl bg-[radial-gradient(circle,#FEF3C7_0%,#FDE68A_100%)] p-2 dark:bg-[radial-gradient(circle,#4B3510_0%,#2E210C_100%)]">
                    <img
                      src={REWARD_ASSETS.keyGolden}
                      alt="مفتاح ذهبي"
                      className="size-16 object-contain drop-shadow"
                    />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-base font-extrabold">المفاتيح الذهبية</h3>
                    <p className="mt-1 text-xs text-muted-foreground">
                      لفتح المراحل والكنوز الذهبية · {STORE_PRICES.goldenKeyGems} جوهرة لكل مفتاح.
                    </p>
                  </div>
                </div>

                <QtyStepper
                  value={goldenKeyQty}
                  min={1}
                  max={goldenMaxQty}
                  onChange={setGoldenKeyQty}
                  presets={[1, 2, 3]}
                  ariaLabel="عدد المفاتيح الذهبية"
                />

                <button
                  type="button"
                  onClick={() => {
                    const res = buyGoldenKeysWithGems(goldenKeyQty);
                    if (res.ok) {
                      toast.success(res.messageAr);
                      refreshHistory();
                    } else {
                      toast.error(res.messageAr);
                    }
                  }}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-2xl bg-amber-600 text-xs font-extrabold text-white transition hover:bg-amber-700 active:scale-[0.98]"
                >
                  <Sparkles className="size-4" />
                  <span className="tabular-nums">
                    شراء {goldenKeyQty} ذهبي · {goldenKeyQty * STORE_PRICES.goldenKeyGems} جوهرة
                  </span>
                </button>
              </article>
            </div>
          </section>
        </div>
      )}

      {/* ============================================================
       * TAB 2: القسائم (Real Visual Ticket Art!)
       * ============================================================ */}
      {tab === "vouchers" && (
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {(["green", "red", "yellow"] as VoucherColor[]).map((color) => {
            const meta = VOUCHER_META[color];
            const imgSrc = VOUCHER_ASSET[color];
            const qty = voucherQty[color];
            const balance = getVoucherCount(stageKeys, color);
            const totalGems = qty * meta.gemPrice;
            const canAfford = stageKeys.gems >= totalGems;

            const theme =
              color === "green"
                ? {
                    bg: "from-emerald-950/90 via-emerald-900/85 to-[#162B22]",
                    glow: "bg-emerald-400/25",
                    ring: "border-emerald-400/40",
                    btn: "bg-emerald-600 hover:bg-emerald-700 text-white",
                    chip: "bg-emerald-500/20 text-emerald-200",
                  }
                : color === "red"
                  ? {
                      bg: "from-rose-950/90 via-rose-900/85 to-[#2D1418]",
                      glow: "bg-rose-400/25",
                      ring: "border-rose-400/40",
                      btn: "bg-rose-600 hover:bg-rose-700 text-white",
                      chip: "bg-rose-500/20 text-rose-200",
                    }
                  : {
                      bg: "from-amber-950/90 via-amber-900/85 to-[#2E210A]",
                      glow: "bg-amber-300/30",
                      ring: "border-amber-400/45",
                      btn: "bg-amber-500 hover:bg-amber-600 text-[#231914]",
                      chip: "bg-amber-400/20 text-amber-200",
                    };

            return (
              <article
                key={color}
                className={cn(
                  "flex flex-col overflow-hidden rounded-[28px] border bg-card shadow-sm",
                  theme.ring,
                )}
              >
                {/* Ticket Artwork Top Stage */}
                <div
                  className={cn(
                    "relative flex flex-col items-center justify-center overflow-hidden bg-gradient-to-br px-4 pb-6 pt-5 text-white",
                    theme.bg,
                  )}
                >
                  <div
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute top-4 size-28 rounded-full blur-2xl",
                      theme.glow,
                    )}
                  />
                  {/* Ticket Side Notches */}
                  <span
                    aria-hidden="true"
                    className="absolute -right-2.5 bottom-0 size-5 rounded-full bg-card"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -left-2.5 bottom-0 size-5 rounded-full bg-card"
                  />

                  <div className="mb-2 flex w-full items-center justify-between">
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-extrabold", theme.chip)}>
                      بطاقة رسمية
                    </span>
                    <span className="text-[11px] font-bold text-white/80 tabular-nums">
                      معك: {balance}
                    </span>
                  </div>

                  <img
                    src={imgSrc}
                    alt={meta.labelAr}
                    className="relative z-10 h-32 w-24 object-contain drop-shadow-[0_14px_20px_rgba(0,0,0,0.45)] transition duration-300 hover:scale-105"
                  />
                </div>

                {/* Perforated Divider */}
                <div className="border-t border-dashed border-border" />

                <div className="flex flex-1 flex-col justify-between gap-3.5 p-4">
                  <div className="text-center">
                    <h3 className="font-display text-base font-extrabold text-foreground">
                      {meta.labelAr}
                    </h3>
                    <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                      {meta.usageAr}
                    </p>
                  </div>

                  <QtyStepper
                    value={qty}
                    min={1}
                    max={20}
                    onChange={(v) => setVoucherQty((prev) => ({ ...prev, [color]: v }))}
                    presets={[1, 3, 5]}
                    ariaLabel={`كمية ${meta.labelAr}`}
                  />

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => {
                      const res = buyColorVoucherWithGems(color, qty);
                      if (res.ok) {
                        toast.success(res.messageAr);
                        refreshHistory();
                      } else {
                        toast.error(res.messageAr);
                      }
                    }}
                    className={cn(
                      "flex h-11 w-full items-center justify-center gap-1.5 rounded-2xl text-xs font-extrabold transition active:scale-[0.98] disabled:opacity-45",
                      theme.btn,
                    )}
                  >
                    <Gem className="size-3.5" />
                    <span className="tabular-nums">
                      شراء {qty} · {totalGems} جوهرة
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ============================================================
       * TAB 3: نا وني الأسود (Live Avatar Previews Wearing Every Item!)
       * ============================================================ */}
      {tab === "cosmetics" && (
        <div className="mt-5 space-y-4">
          {/* Category Sub-Tabs with Visual Ticket Badges */}
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                {
                  id: "accessory",
                  label: "إكسسوارات سوداء",
                  cost: `${STORE_PRICES.cosmeticAccessoryGreenCost} خضراء`,
                  img: REWARD_ASSETS.cardGreen,
                },
                {
                  id: "hat",
                  label: "قبعات سوداء",
                  cost: `${STORE_PRICES.cosmeticHatRedCost} حمراء`,
                  img: REWARD_ASSETS.cardRed,
                },
                {
                  id: "hair",
                  label: "شعر أسود",
                  cost: `${STORE_PRICES.cosmeticHairYellowCost} صفراء`,
                  img: REWARD_ASSETS.cardGold,
                },
              ] as const
            ).map((cat) => {
              const active = cosmeticCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCosmeticCategory(cat.id)}
                  className={cn(
                    "flex items-center justify-center gap-2 rounded-2xl border px-2.5 py-2.5 transition active:scale-[0.98]",
                    active
                      ? "border-[#231914] bg-[#231914] text-[#FAF4EC] dark:border-[#B86A3D] dark:bg-[#B86A3D] dark:text-white"
                      : "border-border bg-card text-foreground hover:bg-muted",
                  )}
                >
                  <img
                    src={cat.img}
                    alt={cat.label}
                    className="h-7 w-5 shrink-0 object-contain drop-shadow-xs"
                  />
                  <div className="min-w-0 text-right">
                    <p className="truncate text-[11px] font-extrabold">{cat.label}</p>
                    <p className="text-[9.5px] opacity-75 tabular-nums">{cat.cost}</p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            {filteredCosmetics.map((item) => {
              const owned = appearance.unlockedRewardIds.includes(item.rewardId);
              const equipped = item.isEquipped(appearance);
              const vBal = getVoucherCount(stageKeys, item.voucherColor);
              return (
                <CosmeticPreviewCard
                  key={item.id}
                  item={item}
                  owned={owned}
                  equipped={equipped}
                  voucherBalance={vBal}
                  onBuy={() => {
                    const res = buyCosmeticWithVouchers(item);
                    if (res.ok) {
                      toast.success(res.messageAr);
                      refreshHistory();
                    } else {
                      toast.error(res.messageAr);
                    }
                  }}
                  onEquip={() => {
                    equipStoreCosmetic(item);
                    toast.success(`تم تطبيق «${item.labelAr}»`);
                  }}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================
       * TAB 4: النير باس والإضافات
       * ============================================================ */}
      {tab === "extras" && (
        <div className="mt-5 space-y-4">
          {/* Starter Bundle Highlight */}
          <article className="flex flex-col justify-between gap-4 rounded-3xl border border-[#B86A3D]/40 bg-[linear-gradient(135deg,#231914_0%,#3B281E_100%)] p-5 text-[#FAF4EC] shadow-md sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
              <div className="flex shrink-0 -space-x-4 space-x-reverse">
                <img src={REWARD_ASSETS.keyNormal} alt="" className="size-12 object-contain drop-shadow" />
                <img src={REWARD_ASSETS.keyGolden} alt="" className="size-14 object-contain drop-shadow" />
              </div>
              <div>
                <span className="rounded-full bg-[#B86A3D]/30 px-2.5 py-0.5 text-[10px] font-extrabold text-[#F5C59D]">
                  أفضل قيمة
                </span>
                <h3 className="mt-1 font-display text-base font-extrabold">
                  باقة البداية السريعة
                </h3>
                <p className="mt-0.5 text-xs text-[#E8D8C6]/80">
                  10 مفاتيح عادية + مفتاح ذهبي + بطاقة مضاعفة ×1.5
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const res = buyStarterBundleWithGems();
                if (res.ok) {
                  toast.success(res.messageAr);
                  refreshHistory();
                } else {
                  toast.error(res.messageAr);
                }
              }}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-[#B86A3D] px-5 text-xs font-extrabold text-white transition hover:bg-[#C97C4B] active:scale-[0.98]"
            >
              <Gem className="size-4" />
              <span className="tabular-nums">{STORE_PRICES.starterBundleGems} جوهرة</span>
            </button>
          </article>

          {/* Nir Pass Skip Card */}
          <article className="flex flex-col justify-between gap-4 rounded-3xl border border-amber-500/35 bg-card p-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <FastForward className="size-6" />
              </span>
              <div>
                <h3 className="font-display text-base font-extrabold">
                  تخطي مرحلة في النير باس
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {nextLockedTier
                    ? `افتح المرحلة رقم ${nextLockedTier.tier} فوراً واحصل على جائزتها مع الاحتفاظ الكامل بنقاط XP.`
                    : "جميع مراحل النير باس مفتوحة بالفعل!"}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={!nextLockedTier}
              onClick={() => {
                if (!nextLockedTier) return;
                const res = buyNirPassTierSkip(nextLockedTier.tier);
                if (res.ok) {
                  claimNirPassTier(nextLockedTier.tier);
                  toast.success(res.messageAr);
                  refreshHistory();
                } else {
                  toast.error(res.messageAr);
                }
              }}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-2xl bg-amber-600 px-5 text-xs font-extrabold text-white transition hover:bg-amber-700 active:scale-[0.98] disabled:opacity-45"
            >
              <Gem className="size-4" />
              <span className="tabular-nums">
                {nextLockedTier ? `تخطي م.${nextLockedTier.tier} · ${STORE_PRICES.nirPassSkipGems} جوهرة` : "مكتمل"}
              </span>
            </button>
          </article>

          {/* Cards & XP Packs */}
          <div className="grid gap-3.5 sm:grid-cols-2">
            {(
              [
                {
                  kind: "reroll" as const,
                  title: "بطاقة تبديل مهام",
                  desc: "تستبدل مهمة اليومية بمهمة جديدة فوراً",
                  price: STORE_PRICES.cardRerollGems,
                  img: REWARD_ASSETS.cardGreen,
                },
                {
                  kind: "boost" as const,
                  title: "بطاقة مضاعفة ×1.5",
                  desc: "ترفع نقاط XP المكتسبة بنسبة 50%",
                  price: STORE_PRICES.cardBoostGems,
                  img: REWARD_ASSETS.cardRed,
                },
                {
                  kind: "goldBoost" as const,
                  title: "بطاقة مضاعفة ×2.0",
                  desc: "تضاعف نقاط XP بالكامل طوال التفعيل",
                  price: STORE_PRICES.cardGoldBoostGems,
                  img: REWARD_ASSETS.cardGold,
                },
              ]
            ).map((card) => (
              <article
                key={card.kind}
                className="flex flex-col justify-between gap-3.5 rounded-3xl border border-border bg-card p-4"
              >
                <div className="flex items-center gap-3.5">
                  <img src={card.img} alt={card.title} className="h-16 w-12 shrink-0 object-contain drop-shadow" />
                  <div>
                    <h3 className="text-sm font-extrabold text-foreground">{card.title}</h3>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{card.desc}</p>
                  </div>
                </div>
                <QtyStepper
                  value={cardQty[card.kind]}
                  min={1}
                  max={10}
                  onChange={(v) => setCardQty((p) => ({ ...p, [card.kind]: v }))}
                  ariaLabel={card.title}
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = buyNirPassCardPack(card.kind, cardQty[card.kind]);
                    if (res.ok) {
                      toast.success(res.messageAr);
                      refreshHistory();
                    } else {
                      toast.error(res.messageAr);
                    }
                  }}
                  className="flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#231914] text-xs font-extrabold text-[#FAF4EC] transition hover:opacity-95 active:scale-[0.98] dark:bg-[#B86A3D] dark:text-white"
                >
                  <Gem className="size-3.5 text-sky-400" />
                  <span className="tabular-nums">
                    شراء {cardQty[card.kind]} · {cardQty[card.kind] * card.price} جوهرة
                  </span>
                </button>
              </article>
            ))}

            {/* XP Pack */}
            <article className="flex flex-col justify-between gap-3.5 rounded-3xl border border-border bg-card p-4">
              <div className="flex items-center gap-3.5">
                <img src={REWARD_ASSETS.xpBadge} alt="نقاط خبرة" className="size-14 shrink-0 object-contain drop-shadow" />
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">
                    حزمة +{STORE_PRICES.xpPackAmount} XP
                  </h3>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    تُضاف مباشرة لرصيد حسابك وترفع مستواك
                  </p>
                </div>
              </div>
              <QtyStepper
                value={xpQty}
                min={1}
                max={20}
                onChange={setXpQty}
                presets={[1, 3, 5]}
                ariaLabel="عدد حزم الخبرة"
              />
              <button
                type="button"
                onClick={() => {
                  const res = buyXpPackWithGems(xpQty);
                  if (res.ok) {
                    toast.success(res.messageAr);
                    refreshHistory();
                  } else {
                    toast.error(res.messageAr);
                  }
                }}
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-2xl bg-[#231914] text-xs font-extrabold text-[#FAF4EC] transition hover:opacity-95 active:scale-[0.98] dark:bg-[#B86A3D] dark:text-white"
              >
                <Award className="size-3.5 text-amber-400" />
                <span className="tabular-nums">
                  شراء +{xpQty * STORE_PRICES.xpPackAmount} XP · {xpQty * STORE_PRICES.xpPackGems} جوهرة
                </span>
              </button>
            </article>
          </div>
        </div>
      )}

      {/* Compact Recent Purchases Log */}
      {history.length > 0 && (
        <section className="mt-7 rounded-3xl border border-border bg-card/70 p-4">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-xs font-extrabold text-foreground">آخر المشتريات</h2>
            <span className="text-[10.5px] text-muted-foreground tabular-nums">
              {history.length} عملية
            </span>
          </div>
          <div className="divide-y divide-border/60">
            {history.slice(0, 5).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 py-2 text-xs"
              >
                <span className="truncate font-semibold text-foreground">{entry.labelAr}</span>
                <span className="shrink-0 font-bold text-[#9E522B] dark:text-[#E5B885] tabular-nums">
                  {entry.costLabelAr}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ============================================================
       * DRAMATIC CENTERED CHEST OPENING MODAL
       * (Chest sits centered on screen -> tap "افتح الصندوق" -> shake & reveal!)
       * ============================================================ */}
      {chestModal && activeChestCfg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeChestCfg.titleAr}
          dir="rtl"
          onClick={() => {
            if (chestModal.phase !== "opening") setChestModal(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex w-full max-w-sm flex-col items-center overflow-hidden rounded-[32px] border border-[#E5B885]/30 bg-[radial-gradient(circle_at_50%_30%,#38271E_0%,#211712_70%,#150E0B_100%)] p-6 text-center text-[#FAF4EC] shadow-[0_30px_80px_rgba(0,0,0,0.65)] animate-rise"
          >
            {chestModal.phase !== "opening" && (
              <button
                type="button"
                onClick={() => setChestModal(null)}
                aria-label="إغلاق"
                className="absolute left-4 top-4 grid size-9 place-items-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20"
              >
                <X className="size-4" />
              </button>
            )}

            <span
              className="rounded-full px-3 py-1 text-[11px] font-extrabold"
              style={{
                backgroundColor: "rgba(229,184,133,0.16)",
                color: "#F3C99F",
              }}
            >
              {activeChestCfg.titleAr}
            </span>

            {/* Centered Pedestal Chest */}
            <div className="relative my-5 flex size-48 items-center justify-center">
              <div
                aria-hidden="true"
                className={cn(
                  "absolute inset-0 rounded-full transition-all duration-500",
                  chestModal.phase === "opening"
                    ? "scale-125 opacity-100 blur-md"
                    : chestModal.phase === "revealed"
                      ? "scale-110 opacity-95 blur-lg"
                      : "scale-95 opacity-80",
                )}
                style={{ background: activeChestCfg.glowBg }}
              />
              <img
                src={activeChestCfg.image}
                alt={activeChestCfg.titleAr}
                className={cn(
                  "relative z-10 size-40 object-contain drop-shadow-[0_22px_32px_rgba(0,0,0,0.55)] transition-transform duration-300",
                  chestModal.phase === "opening" && "animate-bounce scale-110",
                  chestModal.phase === "revealed" && "scale-95 opacity-95",
                )}
              />
            </div>

            {chestModal.phase === "ready" && (
              <>
                <h2 className="font-display text-xl font-extrabold">
                  جاهز لفتح الصندوق؟
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-[#E8D8C6]/80">
                  {activeChestCfg.subtitleAr}
                </p>
                <button
                  type="button"
                  onClick={handleConfirmOpenChest}
                  className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-[#B86A3D] text-sm font-extrabold text-white shadow-lg transition hover:bg-[#C97C4B] active:scale-95"
                >
                  <Sparkles className="size-4" />
                  <span className="tabular-nums">افتح الصندوق ({activeChestCfg.cost} جوهرة)</span>
                </button>
                <p className="mt-2.5 text-[10.5px] text-[#E8D8C6]/55 tabular-nums">
                  رصيدك الحالي: {stageKeys.gems} جوهرة
                </p>
              </>
            )}

            {chestModal.phase === "opening" && (
              <div className="py-2">
                <p className="flex items-center justify-center gap-2 font-display text-base font-extrabold text-[#F5C59D]">
                  <RefreshCw className="size-4 animate-spin" />
                  <span>جارٍ فتح الصندوق...</span>
                </p>
              </div>
            )}

            {chestModal.phase === "revealed" && chestModal.loot && (
              <div className="w-full">
                <h2 className="font-display text-lg font-extrabold text-[#F5C59D]">
                  {chestModal.loot.headlineAr}
                </h2>
                <ul className="mt-3.5 space-y-2">
                  {chestModal.loot.items.map((rewardText, idx) => (
                    <li
                      key={`${rewardText}-${idx}`}
                      className="flex items-center justify-center gap-2 rounded-2xl border border-[#E5B885]/25 bg-white/10 px-4 py-2.5 text-xs font-extrabold text-white"
                    >
                      <Gift className="size-4 shrink-0 text-amber-300" />
                      <span>{rewardText}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setChestModal({ tier: chestModal.tier, phase: "ready", loot: null })}
                    className="flex h-11 flex-1 items-center justify-center gap-1 rounded-2xl border border-white/20 bg-white/10 text-xs font-extrabold text-white transition hover:bg-white/15 active:scale-95"
                  >
                    <ChevronLeft className="size-3.5" />
                    <span>فتح واحد آخر</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setChestModal(null)}
                    className="flex h-11 flex-1 items-center justify-center rounded-2xl bg-[#B86A3D] text-xs font-extrabold text-white transition hover:bg-[#C97C4B] active:scale-95"
                  >
                    تم الاستلام
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
