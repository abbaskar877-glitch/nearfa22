import {
  AURA_PRESETS,
  NA_BODY_ACCESSORIES,
  NA_CLIP_PRESETS,
  NA_HAIR_PRESETS,
  NA_HAT_STYLES,
  NI_BODY_ACCESSORIES,
  NI_HAT_COLORS,
  NI_HAT_STYLES,
  NI_NECKLACE_STYLES,
  OUTFIT_PRESETS,
  readCompanionAppearance,
  unlockCustomRewards,
  VISOR_PRESETS,
  writeCompanionAppearance,
  type CompanionAppearanceConfig,
} from "./companionAppearance";
import { addAccountBonusXp } from "./levelSystem";
import { playNiCheerSfx } from "./niSounds";
import {
  grantNirPassCardCharges,
  NIR_PASS_TIER_SKIP_GEM_COST,
  openStoreMysteryChest,
  skipNirPassTierWithGems,
  type ChestLootOutcome,
  type MysteryChestTier,
} from "./nirPass";
import {
  addBonusNormalKeys,
  addColorVouchers,
  addGems,
  addGoldenKeys,
  COMPENSATION_MAX_KEYS,
  MAX_GOLDEN_KEYS,
  readAndSyncStageKeys,
  spendColorVouchers,
  spendGems,
  type VoucherColor,
} from "./stageKeys";

export const STORE_PRICES = {
  normalKeyPackGems: 2, // 2 gems -> 3 regular keys
  normalKeyPackAmount: 3,
  goldenKeyGems: 2, // 2 gems -> 1 golden key
  goldenKeyAmount: 1,
  nirPassSkipGems: NIR_PASS_TIER_SKIP_GEM_COST, // 10 gems -> skip 1 tier (XP kept!)
  voucherGreenGems: 5, // 5 gems -> 1 green voucher
  voucherRedGems: 10, // 10 gems -> 1 red voucher
  voucherYellowGems: 15, // 15 gems -> 1 yellow voucher
  cosmeticAccessoryGreenCost: 5, // 5 green vouchers -> 1 accessory
  cosmeticHatRedCost: 4, // 4 red vouchers -> 1 hat
  cosmeticHairYellowCost: 3, // 3 yellow vouchers -> 1 hair
  cardRerollGems: 3,
  cardBoostGems: 5,
  cardGoldBoostGems: 9,
  xpPackGems: 4,
  xpPackAmount: 500,
  starterBundleGems: 9, // 10 normal keys + 1 golden key + 1 boost x1.5
  chestStandardGems: 3,
  chestEpicGems: 8,
  chestGoldenGems: 15,
} as const;

export const STORE_HISTORY_KEY = "nearfa-dev-store-history-v1";
const STORE_HISTORY_EVENT = "nearfa-dev-store-history-change";

export interface StoreHistoryEntry {
  id: string;
  labelAr: string;
  costLabelAr: string;
  at: number;
}

export type CosmeticStoreCategory = "accessory" | "hat" | "hair";

export interface StoreCosmeticItem {
  id: string;
  rewardId: string;
  category: CosmeticStoreCategory;
  target: "na" | "ni" | "both";
  labelAr: string;
  swatchHex: string;
  voucherColor: VoucherColor;
  voucherCost: number;
  applyPatch: Partial<CompanionAppearanceConfig>;
  isEquipped: (appearance: CompanionAppearanceConfig) => boolean;
}

export const VOUCHER_META: Record<
  VoucherColor,
  {
    color: VoucherColor;
    labelAr: string;
    shortAr: string;
    gemPrice: number;
    usageAr: string;
    dotClass: string;
    surfaceClass: string;
    borderClass: string;
    textClass: string;
  }
> = {
  green: {
    color: "green",
    labelAr: "قسيمة خضراء",
    shortAr: "خضراء",
    gemPrice: STORE_PRICES.voucherGreenGems,
    usageAr: "شراء إكسسوارات نا وني (5 قسائم للقطعة)",
    dotClass: "bg-emerald-600",
    surfaceClass: "bg-emerald-50/90 dark:bg-emerald-950/35",
    borderClass: "border-emerald-300/70 dark:border-emerald-700/60",
    textClass: "text-emerald-800 dark:text-emerald-200",
  },
  red: {
    color: "red",
    labelAr: "قسيمة حمراء",
    shortAr: "حمراء",
    gemPrice: STORE_PRICES.voucherRedGems,
    usageAr: "شراء قبعات نا وني (4 قسائم للقبعة)",
    dotClass: "bg-rose-600",
    surfaceClass: "bg-rose-50/90 dark:bg-rose-950/35",
    borderClass: "border-rose-300/70 dark:border-rose-700/60",
    textClass: "text-rose-800 dark:text-rose-200",
  },
  yellow: {
    color: "yellow",
    labelAr: "قسيمة صفراء",
    shortAr: "صفراء",
    gemPrice: STORE_PRICES.voucherYellowGems,
    usageAr: "شراء تسريحات وألوان شعر نا (3 قسائم للشعر)",
    dotClass: "bg-amber-500",
    surfaceClass: "bg-amber-50/90 dark:bg-amber-950/35",
    borderClass: "border-amber-300/70 dark:border-amber-700/60",
    textClass: "text-amber-800 dark:text-amber-200",
  },
};

const BLACK_COSMETIC_IDS = new Set<string>([
  // Black Accessories (5 green vouchers)
  "na-clip-black-bow",
  "na-accessories-black",
  "ni-accessories-black",
  "ni-necklace-black",
  "outfit-obsidian",
  // Black Hats (4 red vouchers)
  "na-hat-black",
  "obsidian-royal",
  // Black Hair (3 yellow vouchers)
  "na-hair-black",
]);

export function buildStoreCosmeticsCatalog(): StoreCosmeticItem[] {
  const items: StoreCosmeticItem[] = [];

  // ── Black Accessories (5 Green Vouchers each) ──
  for (const clip of NA_CLIP_PRESETS) {
    if (!BLACK_COSMETIC_IDS.has(clip.rewardId)) continue;
    items.push({
      id: `acc-${clip.rewardId}`,
      rewardId: clip.rewardId,
      category: "accessory",
      target: "na",
      labelAr: `مشبك نا · ${clip.labelAr}`,
      swatchHex: clip.color,
      voucherColor: "green",
      voucherCost: STORE_PRICES.cosmeticAccessoryGreenCost,
      applyPatch: { naClipStyle: clip.id },
      isEquipped: (a) => a.naClipStyle === clip.id,
    });
  }

  for (const neck of NI_NECKLACE_STYLES) {
    if (!BLACK_COSMETIC_IDS.has(neck.rewardId)) continue;
    items.push({
      id: `acc-${neck.rewardId}`,
      rewardId: neck.rewardId,
      category: "accessory",
      target: "ni",
      labelAr: neck.labelAr,
      swatchHex: "#111827",
      voucherColor: "green",
      voucherCost: STORE_PRICES.cosmeticAccessoryGreenCost,
      applyPatch: { niNecklaceStyle: neck.id },
      isEquipped: (a) => a.niNecklaceStyle === neck.id,
    });
  }

  for (const body of NA_BODY_ACCESSORIES) {
    if (!BLACK_COSMETIC_IDS.has(body.rewardId)) continue;
    items.push({
      id: `acc-${body.rewardId}`,
      rewardId: body.rewardId,
      category: "accessory",
      target: "na",
      labelAr: body.labelAr,
      swatchHex: body.color,
      voucherColor: "green",
      voucherCost: STORE_PRICES.cosmeticAccessoryGreenCost,
      applyPatch: { naOutfitId: body.outfitId },
      isEquipped: (a) => a.naOutfitId === body.outfitId,
    });
  }

  for (const body of NI_BODY_ACCESSORIES) {
    if (!BLACK_COSMETIC_IDS.has(body.rewardId)) continue;
    items.push({
      id: `acc-${body.rewardId}`,
      rewardId: body.rewardId,
      category: "accessory",
      target: "ni",
      labelAr: body.labelAr,
      swatchHex: body.color,
      voucherColor: "green",
      voucherCost: STORE_PRICES.cosmeticAccessoryGreenCost,
      applyPatch: { niOutfitId: body.outfitId },
      isEquipped: (a) => a.niOutfitId === body.outfitId,
    });
  }

  for (const outfit of OUTFIT_PRESETS) {
    if (!BLACK_COSMETIC_IDS.has(outfit.id)) continue;
    items.push({
      id: `acc-${outfit.id}`,
      rewardId: outfit.id,
      category: "accessory",
      target: "both",
      labelAr: outfit.labelAr,
      swatchHex: outfit.accent,
      voucherColor: "green",
      voucherCost: STORE_PRICES.cosmeticAccessoryGreenCost,
      applyPatch: { outfitId: outfit.id },
      isEquipped: (a) => a.outfitId === outfit.id,
    });
  }

  // Keep reference imports used cleanly without altering unused presets
  void VISOR_PRESETS;
  void AURA_PRESETS;

  // ── Black Hats (4 Red Vouchers each) ──
  for (const hat of NA_HAT_STYLES) {
    if (!BLACK_COSMETIC_IDS.has(hat.rewardId)) continue;
    items.push({
      id: `hat-${hat.rewardId}`,
      rewardId: hat.rewardId,
      category: "hat",
      target: "na",
      labelAr: hat.labelAr,
      swatchHex: "#111827",
      voucherColor: "red",
      voucherCost: STORE_PRICES.cosmeticHatRedCost,
      applyPatch: { naHatStyle: hat.id },
      isEquipped: (a) => a.naHatStyle === hat.id,
    });
  }

  for (const hat of NI_HAT_STYLES) {
    if (!BLACK_COSMETIC_IDS.has(hat.rewardId)) continue;
    items.push({
      id: `hat-${hat.rewardId}`,
      rewardId: hat.rewardId,
      category: "hat",
      target: "ni",
      labelAr: `قبعة ني · ${hat.labelAr}`,
      swatchHex: "#111827",
      voucherColor: "red",
      voucherCost: STORE_PRICES.cosmeticHatRedCost,
      applyPatch: { niHatStyle: hat.id },
      isEquipped: (a) => a.niHatStyle === hat.id,
    });
  }

  for (const hc of NI_HAT_COLORS) {
    if (!BLACK_COSMETIC_IDS.has(hc.id)) continue;
    items.push({
      id: `hat-color-${hc.id}`,
      rewardId: hc.id,
      category: "hat",
      target: "ni",
      labelAr: `قبعة ني · ${hc.labelAr}`,
      swatchHex: hc.crownMid,
      voucherColor: "red",
      voucherCost: STORE_PRICES.cosmeticHatRedCost,
      applyPatch: { niHatColorId: hc.id },
      isEquipped: (a) => a.niHatColorId === hc.id,
    });
  }

  // ── Black Hair (3 Yellow Vouchers each) ──
  for (const hair of NA_HAIR_PRESETS) {
    if (!BLACK_COSMETIC_IDS.has(hair.id)) continue;
    items.push({
      id: `hair-${hair.id}`,
      rewardId: hair.id,
      category: "hair",
      target: "na",
      labelAr: hair.labelAr,
      swatchHex: hair.mid,
      voucherColor: "yellow",
      voucherCost: STORE_PRICES.cosmeticHairYellowCost,
      applyPatch: { naHairPresetId: hair.id },
      isEquipped: (a) => a.naHairPresetId === hair.id,
    });
  }

  return items;
}

export function readStoreHistory(): StoreHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORE_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, 20) : [];
  } catch {
    return [];
  }
}

export function recordStoreHistory(labelAr: string, costLabelAr: string): StoreHistoryEntry[] {
  const prev = readStoreHistory();
  const next: StoreHistoryEntry[] = [
    {
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      labelAr,
      costLabelAr,
      at: Date.now(),
    },
    ...prev,
  ].slice(0, 20);
  try {
    localStorage.setItem(STORE_HISTORY_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(STORE_HISTORY_EVENT));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export interface PurchaseResult {
  ok: boolean;
  messageAr: string;
  chestLoot?: ChestLootOutcome;
}

export function buyNormalKeysWithGems(packs: number): PurchaseResult {
  const qty = Math.max(1, Math.min(20, Math.floor(packs)));
  const current = readAndSyncStageKeys();
  const keysToAdd = qty * STORE_PRICES.normalKeyPackAmount;
  const gemCost = qty * STORE_PRICES.normalKeyPackGems;
  if (current.keys + keysToAdd > COMPENSATION_MAX_KEYS) {
    const maxPacks = Math.floor((COMPENSATION_MAX_KEYS - current.keys) / STORE_PRICES.normalKeyPackAmount);
    return {
      ok: false,
      messageAr:
        maxPacks <= 0
          ? `وصلت للحد الأقصى للمفاتيح العادية (${COMPENSATION_MAX_KEYS}).`
          : `الحد الأقصى يتسع حالياً لـ ${maxPacks} حزمة فقط.`,
    };
  }
  const spend = spendGems(gemCost);
  if (!spend.ok) {
    return { ok: false, messageAr: `رصيد الجواهر غير كافٍ. تحتاج ${gemCost} جوهرة.` };
  }
  const { added } = addBonusNormalKeys(keysToAdd);
  playNiCheerSfx(3);
  const label = `+${added} مفتاح عادي`;
  recordStoreHistory(label, `${gemCost} جوهرة`);
  return { ok: true, messageAr: `تم شراء ${added} مفتاح عادي مقابل ${gemCost} جوهرة.` };
}

export function buyGoldenKeysWithGems(qtyInput: number): PurchaseResult {
  const qty = Math.max(1, Math.min(MAX_GOLDEN_KEYS, Math.floor(qtyInput)));
  const current = readAndSyncStageKeys();
  const gemCost = qty * STORE_PRICES.goldenKeyGems;
  if (current.goldenKeys + qty > MAX_GOLDEN_KEYS) {
    const room = MAX_GOLDEN_KEYS - current.goldenKeys;
    return {
      ok: false,
      messageAr:
        room <= 0
          ? `وصلت للحد الأقصى للمفاتيح الذهبية (${MAX_GOLDEN_KEYS}).`
          : `المتاح حالياً لإضافته ${room} مفتاح ذهبي فقط.`,
    };
  }
  const spend = spendGems(gemCost);
  if (!spend.ok) {
    return { ok: false, messageAr: `رصيد الجواهر غير كافٍ. تحتاج ${gemCost} جوهرة.` };
  }
  const { added } = addGoldenKeys(qty);
  playNiCheerSfx(4);
  recordStoreHistory(`+${added} مفتاح ذهبي`, `${gemCost} جوهرة`);
  return { ok: true, messageAr: `تم شراء ${added} مفتاح ذهبي مقابل ${gemCost} جوهرة.` };
}

export function buyColorVoucherWithGems(color: VoucherColor, qtyInput: number): PurchaseResult {
  const qty = Math.max(1, Math.min(50, Math.floor(qtyInput)));
  const meta = VOUCHER_META[color];
  const gemCost = qty * meta.gemPrice;
  const spend = spendGems(gemCost);
  if (!spend.ok) {
    return { ok: false, messageAr: `رصيد الجواهر غير كافٍ. تحتاج ${gemCost} جوهرة.` };
  }
  addColorVouchers(color, qty);
  playNiCheerSfx(3);
  recordStoreHistory(`${qty} ${meta.labelAr}`, `${gemCost} جوهرة`);
  return { ok: true, messageAr: `تم شراء ${qty} ${meta.labelAr} مقابل ${gemCost} جوهرة.` };
}

export function buyCosmeticWithVouchers(item: StoreCosmeticItem): PurchaseResult {
  const appearance = readCompanionAppearance();
  if (appearance.unlockedRewardIds.includes(item.rewardId)) {
    return { ok: false, messageAr: "تملك هذه القطعة مسبقاً." };
  }
  const meta = VOUCHER_META[item.voucherColor];
  const spend = spendColorVouchers(item.voucherColor, item.voucherCost);
  if (!spend.ok) {
    return {
      ok: false,
      messageAr: `تحتاج ${item.voucherCost} من «${meta.labelAr}» لشراء هذه القطعة.`,
    };
  }
  unlockCustomRewards([item.rewardId]);
  playNiCheerSfx(5);
  recordStoreHistory(item.labelAr, `${item.voucherCost} ${meta.shortAr}`);
  return { ok: true, messageAr: `تم فتح «${item.labelAr}» بنجاح!` };
}

export function equipStoreCosmetic(item: StoreCosmeticItem): void {
  writeCompanionAppearance(item.applyPatch);
}

export function buyNirPassTierSkip(tierNumber: number): PurchaseResult {
  const res = skipNirPassTierWithGems(tierNumber);
  if (!res.ok) {
    return { ok: false, messageAr: res.messageAr };
  }
  recordStoreHistory(`تخطي المرحلة ${tierNumber} في النير باس`, `${STORE_PRICES.nirPassSkipGems} جوهرة`);
  return { ok: true, messageAr: res.messageAr };
}

export function buyNirPassCardPack(
  kind: "reroll" | "boost" | "goldBoost",
  qtyInput: number,
): PurchaseResult {
  const qty = Math.max(1, Math.min(10, Math.floor(qtyInput)));
  const unitPrice =
    kind === "reroll"
      ? STORE_PRICES.cardRerollGems
      : kind === "boost"
        ? STORE_PRICES.cardBoostGems
        : STORE_PRICES.cardGoldBoostGems;
  const label =
    kind === "reroll"
      ? "بطاقة تبديل مهام (خضراء)"
      : kind === "boost"
        ? "بطاقة مضاعفة ×1.5"
        : "بطاقة مضاعفة ×2.0";
  const gemCost = qty * unitPrice;
  const spend = spendGems(gemCost);
  if (!spend.ok) {
    return { ok: false, messageAr: `رصيد الجواهر غير كافٍ. تحتاج ${gemCost} جوهرة.` };
  }
  grantNirPassCardCharges({
    reroll: kind === "reroll" ? qty : 0,
    boost: kind === "boost" ? qty : 0,
    goldBoost: kind === "goldBoost" ? qty : 0,
  });
  playNiCheerSfx(3);
  recordStoreHistory(`${qty} × ${label}`, `${gemCost} جوهرة`);
  return { ok: true, messageAr: `تمت إضافة ${qty} × ${label}.` };
}

export function buyXpPackWithGems(qtyInput: number): PurchaseResult {
  const qty = Math.max(1, Math.min(20, Math.floor(qtyInput)));
  const gemCost = qty * STORE_PRICES.xpPackGems;
  const totalXp = qty * STORE_PRICES.xpPackAmount;
  const spend = spendGems(gemCost);
  if (!spend.ok) {
    return { ok: false, messageAr: `رصيد الجواهر غير كافٍ. تحتاج ${gemCost} جوهرة.` };
  }
  addAccountBonusXp(totalXp);
  playNiCheerSfx(4);
  recordStoreHistory(`+${totalXp.toLocaleString("en-US")} XP`, `${gemCost} جوهرة`);
  return { ok: true, messageAr: `تمت إضافة +${totalXp.toLocaleString("en-US")} XP لحسابك!` };
}

export function buyStarterBundleWithGems(): PurchaseResult {
  const gemCost = STORE_PRICES.starterBundleGems;
  const spend = spendGems(gemCost);
  if (!spend.ok) {
    return { ok: false, messageAr: `رصيد الجواهر غير كافٍ. تحتاج ${gemCost} جوهرة.` };
  }
  const { added: normalAdded } = addBonusNormalKeys(10);
  const { added: goldenAdded } = addGoldenKeys(1);
  grantNirPassCardCharges({ boost: 1 });
  playNiCheerSfx(5);
  recordStoreHistory("باقة البداية السريعة", `${gemCost} جوهرة`);
  return {
    ok: true,
    messageAr: `حصلت على +${normalAdded} مفتاح عادي، +${goldenAdded} مفتاح ذهبي، وبطاقة مضاعفة ×1.5!`,
  };
}

export function buyMysteryChestWithGems(tier: MysteryChestTier): PurchaseResult {
  const gemCost =
    tier === "standard"
      ? STORE_PRICES.chestStandardGems
      : tier === "epic"
        ? STORE_PRICES.chestEpicGems
        : STORE_PRICES.chestGoldenGems;
  const label =
    tier === "standard"
      ? "الصندوق العادي"
      : tier === "epic"
        ? "الصندوق الإبيك"
        : "الصندوق الأسطوري";
  const spend = spendGems(gemCost);
  if (!spend.ok) {
    return { ok: false, messageAr: `رصيد الجواهر غير كافٍ. تحتاج ${gemCost} جوهرة.` };
  }
  const loot = openStoreMysteryChest(tier);
  recordStoreHistory(label, `${gemCost} جوهرة`);
  return {
    ok: true,
    chestLoot: loot,
    messageAr: `${loot.headlineAr}: ${loot.items.join(" · ")}`,
  };
}

export function grantDevTestGems(amount = 25): number {
  const { added } = addGems(amount);
  return added;
}
