import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Crown,
  Gift,
  LoaderCircle,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { assetUrl } from "../lib/assetUrl";
import { REWARD_ASSETS } from "../lib/rewardAssets";
import {
  formatGiftProLabelAr,
  GIFTABLE_COSMETICS,
  listDeveloperGiftsAdmin,
  pushGiftsSyncNow,
  searchUsersForGiftAdmin,
  sendDeveloperGiftAdmin,
  type DeveloperGiftRecord,
  type GiftCosmeticGroup,
  type GiftProPlan,
  type GiftSearchCandidate,
} from "../lib/developerGifts";
import { getLangInfo } from "../lib/prefs";
import { computeDeterministicHandle } from "../lib/userHandle";
import { cn } from "../lib/utils";
import { DEFAULT_COMPANION_APPEARANCE } from "../lib/companionAppearance";
import { NiRobot } from "./NiRobot";
import { Button } from "./ui/button";

function parseTargetInput(raw: string): {
  targetUserId?: string;
  targetEmail?: string;
  targetName?: string;
} {
  const clean = raw.trim();
  if (!clean) return {};
  if (clean.includes("@")) {
    return { targetEmail: clean.toLowerCase() };
  }
  // Firebase UIDs or Quick UIDs (`u_...`) are ASCII alphanumeric/_/- with no spaces and length >= 10
  if (/^(u_[a-zA-Z0-9_-]{8,78}|[a-zA-Z0-9_-]{20,128})$/.test(clean)) {
    return { targetUserId: clean };
  }
  return { targetName: clean };
}

function formatSentTime(ts: number): string {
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

export function AdminGiftComposerSheet({ onClose }: { onClose: () => void }) {
  const [targetInput, setTargetInput] = useState("");
  const [selectedCandidate, setSelectedCandidate] = useState<GiftSearchCandidate | null>(null);
  const [candidates, setCandidates] = useState<GiftSearchCandidate[]>([]);
  const [searching, setSearching] = useState(false);

  const [sendToAll, setSendToAll] = useState(false);
  const [bonusXp, setBonusXp] = useState("1000");
  const [bonusKeys, setBonusKeys] = useState("0");
  const [bonusGoldenKeys, setBonusGoldenKeys] = useState("0");
  const [bonusGems, setBonusGems] = useState("0");
  const [proPlan, setProPlan] = useState<GiftProPlan>("none");
  const [selectedCosmetics, setSelectedCosmetics] = useState<string[]>([]);
  const [cosmeticTab, setCosmeticTab] = useState<GiftCosmeticGroup>("hair");
  const [title, setTitle] = useState("هدية خاصة من مطوّر التطبيق!");
  const [message, setMessage] = useState("شكراً لاستخدامك التطبيق — استمتع بهذه الهدية!");
  const [notifyUsersNow, setNotifyUsersNow] = useState(true);
  const [pushingSync, setPushingSync] = useState(false);
  const [sending, setSending] = useState(false);

  const toggleCosmetic = (id: string) => {
    setSelectedCosmetics((prev) =>
      prev.includes(id)
        ? prev.filter((x) => x !== id)
        : prev.length >= 12
          ? prev
          : [...prev, id],
    );
  };

  const [sentGifts, setSentGifts] = useState<DeveloperGiftRecord[]>([]);
  const [loadingGifts, setLoadingGifts] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoadingGifts(true);
    try {
      const list = await listDeveloperGiftsAdmin();
      setSentGifts(list);
    } catch {
      // ignore initial history load error
    } finally {
      setLoadingGifts(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    const q = targetInput.trim();
    if (selectedCandidate && q === (selectedCandidate.email || selectedCandidate.displayName)) {
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      setSearching(true);
      void searchUsersForGiftAdmin(q)
        .then((res) => {
          if (!cancelled) setCandidates(res);
        })
        .catch(() => {
          if (!cancelled) setCandidates([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [targetInput, selectedCandidate]);

  const handlePickCandidate = (c: GiftSearchCandidate) => {
    setSelectedCandidate(c);
    setTargetInput(c.email || c.displayName);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const xpNum = Math.max(0, Math.floor(Number(bonusXp) || 0));
    const keysNum = Math.max(0, Math.floor(Number(bonusKeys) || 0));
    const goldenNum = Math.max(0, Math.floor(Number(bonusGoldenKeys) || 0));
    const gemsNum = Math.max(0, Math.floor(Number(bonusGems) || 0));
    if (
      xpNum === 0 &&
      keysNum === 0 &&
      goldenNum === 0 &&
      gemsNum === 0 &&
      proPlan === "none" &&
      selectedCosmetics.length === 0
    ) {
      toast.error("أضف XP أو مفاتيح أو جواهر أو باقة Pro أو زينة أولاً.");
      return;
    }

    const parsedManual = parseTargetInput(targetInput);
    if (
      !sendToAll &&
      !selectedCandidate &&
      !parsedManual.targetUserId &&
      !parsedManual.targetEmail &&
      !parsedManual.targetName
    ) {
      toast.error("اكتب اسم المستخدم أو بريده الإلكتروني أو اختر الإرسال للجميع.");
      return;
    }

    const payload = sendToAll
      ? {
          targetAll: true,
          targetDisplayLabel: "جميع المستخدمين",
          bonusXp: xpNum,
          bonusKeys: keysNum,
          bonusGoldenKeys: goldenNum,
          bonusGems: gemsNum,
          proPlan,
          cosmeticIds: selectedCosmetics,
          title: title.trim(),
          message: message.trim(),
          notifyUsers: notifyUsersNow,
        }
      : selectedCandidate
        ? {
            targetUserId: selectedCandidate.userId,
            targetEmail: selectedCandidate.email,
            targetName: selectedCandidate.displayName,
            targetDisplayLabel: `${selectedCandidate.displayName}${selectedCandidate.email ? ` (${selectedCandidate.email})` : ""}`,
            bonusXp: xpNum,
            bonusKeys: keysNum,
            bonusGoldenKeys: goldenNum,
            bonusGems: gemsNum,
            proPlan,
            cosmeticIds: selectedCosmetics,
            title: title.trim(),
            message: message.trim(),
            notifyUsers: notifyUsersNow,
          }
        : {
            ...parsedManual,
            targetDisplayLabel: targetInput.trim(),
            bonusXp: xpNum,
            bonusKeys: keysNum,
            bonusGoldenKeys: goldenNum,
            bonusGems: gemsNum,
            proPlan,
            cosmeticIds: selectedCosmetics,
            title: title.trim(),
            message: message.trim(),
            notifyUsers: notifyUsersNow,
          };

    setSending(true);
    try {
      const created = await sendDeveloperGiftAdmin(payload);
      setSentGifts((prev) => [created, ...prev]);
      toast.success(`تم إرسال الهدية إلى «${created.targetDisplayLabel}» بنجاح!`);
      setSelectedCosmetics([]);
      if (!sendToAll) {
        setSelectedCandidate(null);
        setTargetInput("");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "تعذّر إرسال الهدية.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="إرسال هدية لمستخدم"
      className="fixed inset-0 z-50 flex items-stretch justify-center bg-background/80 backdrop-blur-sm sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="surface mx-auto flex h-[100dvh] w-full max-w-md animate-rise flex-col overflow-hidden sm:h-[calc(100dvh-2rem)] sm:rounded-3xl sm:border sm:border-border/70 sm:shadow-2xl"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border/60 px-4 pb-3 pt-[calc(1rem+env(safe-area-inset-top))]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
              <Gift className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-base font-bold">إرسال هدية لمستخدم</h2>
              <p className="truncate text-[11px] text-muted-foreground">
                ابحث بالاسم أو البريد أو معرّف الحساب وأرسل XP أو Pro
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="grid size-10 shrink-0 place-items-center rounded-full bg-muted transition active:scale-95"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          <form onSubmit={(e) => void handleSend(e)} className="space-y-3">
            {/* Recipient mode: Specific user vs Everyone */}
            <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-muted p-1">
              <button
                type="button"
                onClick={() => setSendToAll(false)}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition",
                  !sendToAll ? "bg-card text-foreground shadow-xs" : "text-muted-foreground",
                )}
              >
                <UserCheck className="size-3.5" />
                <span>شخص محدد</span>
              </button>
              <button
                type="button"
                onClick={() => setSendToAll(true)}
                className={cn(
                  "flex h-9 items-center justify-center gap-1.5 rounded-xl text-xs font-extrabold transition",
                  sendToAll ? "bg-primary text-primary-foreground shadow-xs" : "text-muted-foreground",
                )}
              >
                <Users className="size-3.5" />
                <span>الجميع</span>
              </button>
            </div>

            {sendToAll ? (
              <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2.5 text-xs font-bold text-primary">
                <Users className="size-4 shrink-0" />
                <span>ستصل هذه الهدية لكل مستخدم مسجّل (مرة واحدة لكل حساب)</span>
              </div>
            ) : (
            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                المستلم (الاسم، البريد الإلكتروني، أو UID)
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="text"
                  value={targetInput}
                  onChange={(e) => {
                    setSelectedCandidate(null);
                    setTargetInput(e.target.value);
                  }}
                  placeholder="اكتب اسماً أو معرّفاً (@handle) أو بريداً أو UID..."
                  className="h-10 w-full rounded-xl border border-input bg-background pr-9 pl-3 text-xs outline-none focus:border-primary"
                />
              </div>

              {selectedCandidate && (
                <div className="mt-1.5 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-[11px]">
                  <span className="flex min-w-0 items-center gap-1.5 font-bold text-emerald-700 dark:text-emerald-300">
                    <UserCheck className="size-3.5 shrink-0" />
                    <span className="truncate">
                      محدّد: {selectedCandidate.displayName}
                      {selectedCandidate.email ? ` · ${selectedCandidate.email}` : ""}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCandidate(null);
                      setTargetInput("");
                    }}
                    className="shrink-0 text-[10px] font-bold text-muted-foreground hover:text-foreground"
                  >
                    تغيير
                  </button>
                </div>
              )}

              {!selectedCandidate && (
                <div className="mt-2 max-h-40 overflow-y-auto rounded-xl border border-border/60 bg-muted/30 p-1.5">
                  <div className="flex items-center justify-between gap-2 px-2 py-1 text-[10px] text-muted-foreground">
                    <span>الحسابات المطابقة</span>
                    <div className="flex items-center gap-1.5">
                      {searching && <LoaderCircle className="size-3 animate-spin text-primary" />}
                      <button
                        type="button"
                        disabled={searching}
                        onClick={() => {
                          setSearching(true);
                          void searchUsersForGiftAdmin(targetInput.trim(), true)
                            .then((res) => setCandidates(res))
                            .catch(() => setCandidates([]))
                            .finally(() => setSearching(false));
                        }}
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold text-primary transition hover:bg-primary/10 disabled:opacity-50"
                      >
                        <RefreshCw className={cn("size-2.5", searching && "animate-spin")} />
                        <span>تحديث</span>
                      </button>
                    </div>
                  </div>
                  {candidates.length === 0 ? (
                    <p className="px-2 py-2 text-center text-[11px] text-muted-foreground">
                      {targetInput.trim()
                        ? "سيُرسل مباشرة بالاسم أو البريد الذي أدخلته عند تسجيل دخول المستخدم."
                        : "لا توجد حسابات مطابقة"}
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {candidates.slice(0, 8).map((c) => {
                        const langInfo = getLangInfo(c.activeLang);
                        return (
                          <li key={c.userId}>
                            <button
                              type="button"
                              onClick={() => handlePickCandidate(c)}
                              className="flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-right transition hover:bg-card"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="truncate text-xs font-bold text-foreground">
                                  {c.displayName}
                                </p>
                                <p
                                  dir="ltr"
                                  className="truncate text-[10px] text-muted-foreground"
                                >
                                  {computeDeterministicHandle(c.userId, c.displayName)}
                                  {c.email ? ` · ${c.email}` : ""}
                                </p>
                              </div>
                              <div className="shrink-0 text-left text-[10px] text-muted-foreground tabular-nums">
                                <span>{langInfo.flag}</span>
                                <span className="mr-1 font-bold text-primary">
                                  {c.xp.toLocaleString("en-US")} XP
                                </span>
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}
            </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                نقاط الخبرة (XP)
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={500000}
                  step={50}
                  dir="ltr"
                  value={bonusXp}
                  onChange={(e) => setBonusXp(e.target.value)}
                  className="h-10 w-28 rounded-xl border border-input bg-background px-3 text-center font-display text-sm font-bold outline-none focus:border-primary"
                />
                <div className="flex flex-1 flex-wrap gap-1.5">
                  {[250, 500, 1000, 5000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBonusXp(String(preset))}
                      className={cn(
                        "h-8 rounded-lg border px-2 text-[11px] font-bold tabular-nums transition",
                        Number(bonusXp) === preset
                          ? "border-primary bg-primary/15 text-primary"
                          : "border-border bg-muted/50 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      +{preset.toLocaleString("en-US")}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Keys, Golden Keys, and Gems */}
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl border border-border/70 bg-muted/30 p-2">
                <label className="mb-1 flex items-center gap-1 text-[10.5px] font-bold text-foreground">
                  <img src={REWARD_ASSETS.keyNormal} alt="مفاتيح" className="size-4 object-contain" />
                  <span>مفاتيح</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={500}
                  dir="ltr"
                  value={bonusKeys}
                  onChange={(e) => setBonusKeys(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2 text-center font-display text-xs font-bold outline-none focus:border-primary"
                />
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/30 p-2">
                <label className="mb-1 flex items-center gap-1 text-[10.5px] font-bold text-foreground">
                  <img src={REWARD_ASSETS.keyGolden} alt="ذهبية" className="size-4 object-contain" />
                  <span>ذهبية</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={200}
                  dir="ltr"
                  value={bonusGoldenKeys}
                  onChange={(e) => setBonusGoldenKeys(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2 text-center font-display text-xs font-bold outline-none focus:border-primary"
                />
              </div>
              <div className="rounded-xl border border-border/70 bg-muted/30 p-2">
                <label className="mb-1 flex items-center gap-1 text-[10.5px] font-bold text-foreground">
                  <img
                    src={assetUrl("/assets/aistudio/1798115625759_cd0aa159.webp")}
                    alt="جواهر"
                    className="size-3.5 object-contain"
                  />
                  <span>جواهر</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  dir="ltr"
                  value={bonusGems}
                  onChange={(e) => setBonusGems(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2 text-center font-display text-xs font-bold outline-none focus:border-primary"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-bold text-foreground">
                إضافة اشتراك Pro (اختياري)
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: "none", label: "بدون" },
                    { id: "monthly", label: "شهري" },
                    { id: "yearly", label: "سنوي" },
                    { id: "lifetime", label: "دائم" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setProPlan(opt.id)}
                    className={cn(
                      "h-9 rounded-xl text-[11px] font-bold transition",
                      proPlan === opt.id
                        ? "bg-amber-500 text-white shadow-xs"
                        : "border border-border bg-muted/40 text-foreground",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Na & Ni Cosmetic Gift Picker */}
            <div className="space-y-2 rounded-2xl border border-border/70 bg-muted/25 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-xs font-bold text-foreground">
                  إهداء أشكال نا وني (اختياري)
                </label>
                {selectedCosmetics.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setSelectedCosmetics([])}
                    className="text-[10.5px] font-bold text-rose-600 dark:text-rose-400"
                  >
                    مسح ({selectedCosmetics.length})
                  </button>
                )}
              </div>

              <div className="flex gap-1 overflow-x-auto pb-0.5 [scrollbar-width:none]">
                {(
                  [
                    { id: "hair", label: "شعر نا وني" },
                    { id: "hats", label: "قبعات" },
                    { id: "accessories", label: "إكسسوارات" },
                    { id: "outfits", label: "أطقم" },
                    { id: "style", label: "هالات" },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setCosmeticTab(g.id)}
                    className={cn(
                      "shrink-0 rounded-lg px-2.5 py-1 text-[10.5px] font-bold transition",
                      cosmeticTab === g.id
                        ? "bg-primary text-primary-foreground"
                        : "bg-background text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {g.label}
                  </button>
                ))}
              </div>

              <div className="grid max-h-60 grid-cols-3 gap-1.5 overflow-y-auto pt-1 sm:grid-cols-4">
                {GIFTABLE_COSMETICS.filter((c) => c.group === cosmeticTab).map((item) => {
                  const active = selectedCosmetics.includes(item.id);
                  const previewChar = item.previewCharacter ?? (item.id.startsWith("na-") ? "na" : "ni");
                  const previewAppearance = {
                    ...DEFAULT_COMPANION_APPEARANCE,
                    ...(item.previewPatch ?? {}),
                  };
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => toggleCosmetic(item.id)}
                      className={cn(
                        "relative flex flex-col items-center gap-1 rounded-2xl border p-1.5 text-center transition active:scale-[0.97]",
                        active
                          ? "border-rose-500 bg-rose-500/12 ring-2 ring-rose-500/35"
                          : "border-border/80 bg-background/80 hover:border-primary/50 hover:bg-muted/50",
                      )}
                    >
                      {active && (
                        <span className="absolute right-1 top-1 grid size-4 place-items-center rounded-full bg-rose-500 text-[9px] font-black text-white shadow-xs">
                          ✓
                        </span>
                      )}
                      <div className="pointer-events-none grid h-[54px] w-full place-items-center overflow-hidden rounded-xl bg-gradient-to-b from-primary/10 to-muted/40">
                        <NiRobot
                          character={previewChar}
                          size={48}
                          mood="happy"
                          disableCssAnimations
                          appearanceOverride={previewAppearance}
                        />
                      </div>
                      <span className="line-clamp-2 w-full text-[9.5px] font-bold leading-tight text-foreground">
                        {item.labelAr}
                      </span>
                    </button>
                  );
                })}
              </div>

              {selectedCosmetics.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/5 p-1.5">
                  {selectedCosmetics.map((id) => {
                    const meta = GIFTABLE_COSMETICS.find((c) => c.id === id);
                    if (!meta) return null;
                    const pChar = meta.previewCharacter ?? (meta.id.startsWith("na-") ? "na" : "ni");
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleCosmetic(id)}
                        title="اضغط للإزالة"
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-background/90 py-0.5 pl-2 pr-1 text-[10px] font-bold text-rose-700 dark:text-rose-300"
                      >
                        <NiRobot
                          character={pChar}
                          size={22}
                          mood="happy"
                          disableCssAnimations
                          appearanceOverride={{
                            ...DEFAULT_COMPANION_APPEARANCE,
                            ...(meta.previewPatch ?? {}),
                          }}
                        />
                        <span>{meta.labelAr}</span>
                        <X className="size-2.5 opacity-70" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <input
                type="text"
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="عنوان الهدية"
                className="h-10 w-full rounded-xl border border-input bg-background px-3 text-xs font-semibold outline-none focus:border-primary"
              />
              <textarea
                rows={2}
                maxLength={400}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="رسالة قصيرة تظهر للمستخدم مع الهدية"
                className="w-full resize-none rounded-xl border border-input bg-background px-3 py-2 text-xs outline-none focus:border-primary"
              />
            </div>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-foreground">
                  تحديث الهدايا عند المستخدمين عند الإرسال
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                  لن يتحقق تطبيق المستخدمين من الهدايا إلا عند تفعيل هذا الخيار
                </p>
              </div>
              <input
                type="checkbox"
                checked={notifyUsersNow}
                onChange={(e) => setNotifyUsersNow(e.target.checked)}
                className="size-4 shrink-0 accent-primary"
              />
            </label>

            <Button
              type="submit"
              disabled={sending || (!sendToAll && !targetInput.trim())}
              className="h-11 w-full gap-2 rounded-2xl text-sm font-bold"
            >
              {sending ? (
                <LoaderCircle className="size-4 animate-spin" />
              ) : (
                <Send className="size-4" />
              )}
              <span>إرسال الهدية الآن</span>
            </Button>
          </form>

          <section className="border-t border-border/60 pt-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-foreground">
                سجل الهدايا المُرسلة ({sentGifts.length})
              </h3>
              <button
                type="button"
                disabled={pushingSync}
                onClick={async () => {
                  setPushingSync(true);
                  try {
                    await pushGiftsSyncNow();
                    toast.success("تم إرسال إشارة استلام الهدايا للمستخدمين");
                  } catch {
                    toast.error("تعذّر إرسال إشارة التحديث");
                  } finally {
                    setPushingSync(false);
                  }
                }}
                className="inline-flex h-7 items-center gap-1 rounded-lg bg-primary/12 px-2.5 text-[10.5px] font-bold text-primary transition hover:bg-primary/20 disabled:opacity-60"
              >
                {pushingSync ? <LoaderCircle className="size-3 animate-spin" /> : <Gift className="size-3" />}
                <span>تحديث عند المستخدمين الآن</span>
              </button>
            </div>
            {loadingGifts ? (
              <div className="grid h-16 place-items-center">
                <LoaderCircle className="size-4 animate-spin text-primary" />
              </div>
            ) : sentGifts.length === 0 ? (
              <p className="rounded-xl bg-muted/40 py-4 text-center text-[11px] text-muted-foreground">
                لم تُرسل هدايا بعد
              </p>
            ) : (
              <ul className="space-y-2">
                {sentGifts.slice(0, 20).map((g) => (
                  <li
                    key={g.giftId}
                    className="rounded-xl border border-border/60 bg-muted/25 px-3 py-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-bold text-foreground">
                        {g.targetDisplayLabel}
                      </span>
                      <span
                        className={cn(
                          "inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold",
                          g.status === "claimed"
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                            : "bg-amber-500/15 text-amber-700 dark:text-amber-300",
                        )}
                      >
                        {g.status === "claimed" ? (
                          <>
                            <CheckCircle2 className="size-3" /> تم الاستلام
                          </>
                        ) : (
                          <>
                            <Clock className="size-3" /> قيد الانتظار
                          </>
                        )}
                      </span>
                    </div>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                      {g.bonusXp > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-primary">
                          <Sparkles className="size-3" /> +{g.bonusXp.toLocaleString("en-US")} XP
                        </span>
                      )}
                      {g.bonusKeys > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-700 dark:text-amber-300">
                          <img src={REWARD_ASSETS.keyNormal} alt="مفتاح" className="size-3.5 object-contain" /> +{g.bonusKeys} مفتاح
                        </span>
                      )}
                      {g.bonusGoldenKeys > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-500">
                          <img src={REWARD_ASSETS.keyGolden} alt="ذهبي" className="size-3.5 object-contain" /> +{g.bonusGoldenKeys} ذهبي
                        </span>
                      )}
                      {g.bonusGems > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-sky-600 dark:text-sky-300">
                          <img
                            src={assetUrl("/assets/aistudio/1798115625759_cd0aa159.webp")}
                            alt="جواهر"
                            className="size-3.5 object-contain"
                          />
                          +{g.bonusGems}
                        </span>
                      )}
                      {g.proPlan !== "none" && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-600 dark:text-amber-300">
                          <Crown className="size-3" /> {formatGiftProLabelAr(g.proPlan)}
                        </span>
                      )}
                      {g.cosmeticIds && g.cosmeticIds.length > 0 && (
                        <div className="flex w-full flex-wrap items-center gap-1.5 pt-1">
                          {g.cosmeticIds.map((cid, idx) => {
                            const meta = GIFTABLE_COSMETICS.find((c) => c.id === cid);
                            const label = g.cosmeticLabels?.[idx] ?? meta?.labelAr ?? cid;
                            const pChar = meta?.previewCharacter ?? (cid.startsWith("na-") ? "na" : "ni");
                            return (
                              <span
                                key={`${cid}-${idx}`}
                                className="inline-flex items-center gap-1 rounded-xl border border-rose-500/25 bg-rose-500/8 py-0.5 pl-2 pr-1 text-[10px] font-bold text-rose-700 dark:text-rose-300"
                              >
                                {meta?.previewPatch && (
                                  <NiRobot
                                    character={pChar}
                                    size={24}
                                    mood="happy"
                                    disableCssAnimations
                                    appearanceOverride={{
                                      ...DEFAULT_COMPANION_APPEARANCE,
                                      ...meta.previewPatch,
                                    }}
                                  />
                                )}
                                <span>{label}</span>
                              </span>
                            );
                          })}
                        </div>
                      )}
                      <span className="mr-auto text-[10px] tabular-nums">
                        {formatSentTime(g.createdAt)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
