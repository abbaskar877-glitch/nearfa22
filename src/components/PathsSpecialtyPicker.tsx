import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  Check,
  ChevronDown,
  GraduationCap,
  Search,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import iconSentencesImg from "../assets/images/icon3d_sentences_1798469798888.jpg";
import iconWordsImg from "../assets/images/icon3d_words_1798469798273.jpg";
import { useActiveSpecialty } from "../lib/activeSpecialty";
import {
  DEFAULT_MEDICAL_SPECIALTIES,
  getLocalizedDomainLabel,
  getLocalizedSpecialtyName,
} from "../lib/medicalIcons";
import { usePrefs } from "../lib/prefs";
import {
  medicalSpecialtiesQuery,
  type MedicalSpecialtyMeta,
  type SpecialtyDomain,
} from "../lib/queries";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";
import { SpecialtyIcon3D } from "./TactileIcon3D";

type DomainFilter = "all" | SpecialtyDomain;

const DOMAIN_FILTERS: DomainFilter[] = [
  "all",
  "medical",
  "engineering",
  "tech",
  "business",
  "sciences",
  "law",
  "arts",
  "hospitality",
  "humanities",
  "trades",
];

function normalizeAr(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .trim();
}

export function PathsSpecialtyPicker({ className }: { className?: string }) {
  const [prefs] = usePrefs();
  const lang = prefs.active || "en";
  const uiLang = prefs.uiLang || "ar";
  const [activeId, setActiveId] = useActiveSpecialty(lang);

  const specsQuery = useQuery({
    ...medicalSpecialtiesQuery("all", lang, uiLang),
    staleTime: 10 * 60 * 1000,
  });

  const specialties = useMemo<
    Array<Pick<MedicalSpecialtyMeta, "id" | "domain" | "nameAr" | "nameEn" | "totalCount">>
  >(() => {
    const remote = specsQuery.data ?? [];
    if (remote.length > 0) return remote;
    return DEFAULT_MEDICAL_SPECIALTIES;
  }, [specsQuery.data]);

  const [pickerOpen, setPickerOpen] = useState(() => !activeId);
  const [domainFilter, setDomainFilter] = useState<DomainFilter>("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(24);

  const activeSpec = useMemo(
    () => (activeId ? specialties.find((s) => s.id === activeId) ?? null : null),
    [activeId, specialties],
  );

  const targetSpecId = activeSpec?.id || specialties[0]?.id || "lab-analysis";

  const availableDomains = useMemo(() => {
    const present = new Set<SpecialtyDomain>();
    for (const s of specialties) present.add(s.domain ?? "medical");
    return DOMAIN_FILTERS.filter((d) => d === "all" || present.has(d));
  }, [specialties]);

  const filtered = useMemo(() => {
    const q = normalizeAr(search);
    return specialties.filter((s) => {
      if (domainFilter !== "all" && s.domain !== domainFilter) return false;
      if (!q) return true;
      const localName = getLocalizedSpecialtyName(s, uiLang);
      return (
        normalizeAr(localName).includes(q) ||
        normalizeAr(s.nameAr).includes(q) ||
        s.nameEn.toLowerCase().includes(q)
      );
    });
  }, [domainFilter, search, specialties, uiLang]);

  const visibleSpecialties = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount],
  );
  const remainingCount = Math.max(0, filtered.length - visibleSpecialties.length);

  const handleChoose = (
    spec: Pick<MedicalSpecialtyMeta, "id" | "domain" | "nameAr" | "nameEn" | "totalCount">,
  ) => {
    setActiveId(spec.id);
    setPickerOpen(false);
    setSearch("");
    toast.success(`تم حفظ تخصصك: ${getLocalizedSpecialtyName(spec, uiLang)}`);
  };

  return (
    <section aria-label="اختيار التخصص" className={cn("space-y-3.5", className)}>
      {/* Main 3D Tactile Specialty Card */}
      <div className="relative overflow-hidden rounded-[26px] border border-[#D4B07A]/65 bg-[linear-gradient(180deg,#FFFDF8_0%,#F6EEDC_100%)] p-4 shadow-[0_6px_0_#E0CBA5,0_18px_32px_-16px_rgba(59,37,24,0.34),inset_0_1px_0_rgba(255,255,255,0.95)]">
        {/* Header */}
        <div className="relative z-10 flex items-center justify-between gap-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="grid size-11 shrink-0 place-items-center rounded-[15px] border border-[#8B6242]/60 bg-[linear-gradient(160deg,#7B5236_0%,#4A2E1B_100%)] text-[#FCEBD0] shadow-[0_4px_0_#2E1B0E,0_10px_18px_-8px_rgba(46,27,14,0.58),inset_0_1px_0_rgba(255,235,205,0.35)]">
              <GraduationCap className="size-5" strokeWidth={2.2} />
            </span>
            <div className="min-w-0">
              <h2 className="truncate font-display text-[16.5px] font-black leading-tight text-[#3B2518]">
                تخصصك الدراسي
              </h2>
              <p className="mt-0.5 truncate text-[11px] font-semibold text-[#755B4A]">
                اختر تخصصك ليُحفَظ لك دائماً ويمكنك تغييره بأي وقت
              </p>
            </div>
          </div>

          <Link
            to="/specialties"
            onMouseEnter={() => prefetchRoute("/specialties")}
            onTouchStart={() => prefetchRoute("/specialties")}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full border border-[#D4A657]/65 bg-[linear-gradient(180deg,#FFFBF2_0%,#F1E2C6_100%)] px-3 text-[10.5px] font-extrabold text-[#4A3222] shadow-[0_3px_0_#D8BE94,inset_0_1px_0_rgba(255,255,255,0.9)] transition hover:brightness-[1.03] active:translate-y-[2px] active:shadow-[0_1px_0_#D8BE94] whitespace-nowrap"
          >
            <span>كل التخصصات</span>
            <ArrowLeft className="size-3" />
          </Link>
        </div>

        {/* Currently Selected 3D Specialty Hero Pill */}
        {activeSpec && (
          <div className="relative z-10 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#D4A657]/70 bg-[linear-gradient(180deg,#FFFDF7_0%,#F3E4C8_100%)] p-3.5 shadow-[0_5px_0_#D7BA89,0_14px_24px_-14px_rgba(59,37,24,0.34),inset_0_1px_0_rgba(255,255,255,0.96)]">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="grid size-14 shrink-0 place-items-center rounded-[18px] border border-white/90 bg-[linear-gradient(145deg,#FFFFFF_0%,#F0E4CE_100%)] shadow-[0_5px_0_#D8C3A0,0_10px_16px_-8px_rgba(59,37,24,0.3),inset_0_1px_1px_#FFFFFF]">
                <SpecialtyIcon3D specialtyId={activeSpec.id} domain={activeSpec.domain} size="md" />
              </span>
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full border border-[#3E7B58]/30 bg-[linear-gradient(180deg,#EDF9F1_0%,#D6EFE0_100%)] px-2.5 py-0.5 text-[9.5px] font-extrabold text-[#205435] shadow-xs">
                  <Check className="size-2.5" strokeWidth={3} />
                  <span>تخصصك المحفوظ</span>
                </span>
                <h3 className="mt-1 truncate font-display text-[15px] font-black text-[#3B2518]">
                  {getLocalizedSpecialtyName(activeSpec, uiLang)}
                </h3>
                <p className="truncate text-[10.5px] font-bold text-[#755B4A]">
                  {getLocalizedDomainLabel(activeSpec.domain ?? "medical", uiLang)}
                </p>
              </div>
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <Link
                to={`/specialties/${encodeURIComponent(activeSpec.id)}`}
                onMouseEnter={() => prefetchRoute("/specialties/detail")}
                onTouchStart={() => prefetchRoute("/specialties/detail")}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-[14px] border border-[#6E4930]/60 bg-[linear-gradient(180deg,#64422C_0%,#3E2617_100%)] px-4 text-[12px] font-extrabold text-[#FFF6E5] shadow-[0_4px_0_#26150B,inset_0_1px_0_rgba(255,235,205,0.28)] transition hover:brightness-110 active:translate-y-[2px] active:shadow-[0_2px_0_#26150B] sm:flex-initial whitespace-nowrap"
              >
                <span>ابدأ المسار</span>
                <ArrowLeft className="size-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                aria-expanded={pickerOpen}
                className="inline-flex h-10 shrink-0 items-center gap-1 rounded-[14px] border border-[#C99B63]/65 bg-[linear-gradient(180deg,#FFFFFF_0%,#F1E5D0_100%)] px-3.5 text-[12px] font-extrabold text-[#4A3222] shadow-[0_4px_0_#D8C09B,inset_0_1px_0_#FFFFFF] transition hover:brightness-[1.02] active:translate-y-[2px] active:shadow-[0_2px_0_#D8C09B] whitespace-nowrap"
              >
                <span>{pickerOpen ? "إخفاء" : "تغيير"}</span>
                <ChevronDown
                  className={cn("size-3.5 transition-transform", pickerOpen && "rotate-180")}
                />
              </button>
            </div>
          </div>
        )}

        {/* 3D Specialty Picker Grid */}
        {(pickerOpen || !activeSpec) && (
          <div className="relative z-10 mt-4 space-y-3">
            {!activeSpec && (
              <div className="flex items-center gap-2 rounded-[14px] border border-[#D4A657]/55 bg-[linear-gradient(180deg,#FFF8E8_0%,#F6E7C8_100%)] px-3 py-2 text-[11px] font-bold text-[#6E4412] shadow-[0_2px_0_#E3C898,inset_0_1px_0_rgba(255,255,255,0.8)]">
                <Sparkles className="size-3.5 shrink-0 text-[#C98A2E]" />
                <span>اضغط على تخصصك أدناه ليُحفَظ مباشرة على جهازك وحسابك.</span>
              </div>
            )}

            {/* 3D Recessed Search */}
            <div className="relative">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-[#8D6E52]" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setVisibleCount(24);
                }}
                placeholder="ابحث عن تخصصك (طب، هندسة، برمجة...)"
                className="h-10 w-full rounded-[14px] border border-[#D7BE96] bg-[#FFFDF8] pe-3 ps-10 text-[12px] font-semibold text-[#3B2518] shadow-[inset_0_2px_5px_rgba(92,62,34,0.12)] placeholder:text-[#9C846B] focus:border-[#C98A2E] focus:outline-none"
              />
            </div>

            {/* 3D Tactile Domain Filter Pills */}
            {availableDomains.length > 2 && (
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1.5 pt-0.5">
                {availableDomains.map((dom) => {
                  const selected = dom === domainFilter;
                  return (
                    <button
                      key={dom}
                      type="button"
                      onClick={() => {
                        setDomainFilter(dom);
                        setVisibleCount(24);
                      }}
                      className={cn(
                        "h-8 shrink-0 rounded-full border px-3.5 text-[11px] font-extrabold transition active:translate-y-[2px] whitespace-nowrap",
                        selected
                          ? "border-[#5D3C25] bg-[linear-gradient(180deg,#61402B_0%,#3D2516_100%)] text-[#FFF6E5] shadow-[0_3px_0_#24140A,inset_0_1px_0_rgba(255,235,205,0.28)]"
                          : "border-[#D8BF98] bg-[linear-gradient(180deg,#FFFFFF_0%,#F2E5CF_100%)] text-[#5E4332] shadow-[0_3px_0_#DAC39E,inset_0_1px_0_#FFFFFF] hover:border-[#C98A2E]",
                      )}
                    >
                      {dom === "all" ? "الكل" : getLocalizedDomainLabel(dom, uiLang)}
                    </button>
                  );
                })}
              </div>
            )}

            {/* 3D Clay Specialty Tiles (paginated to keep mobile scroll crisp) */}
            {filtered.length === 0 ? (
              <p className="rounded-[18px] border border-dashed border-[#D4A657]/60 bg-[#FFFCF6] py-5 text-center text-[12px] font-semibold text-[#755B4A]">
                لا توجد تخصصات مطابقة للبحث.
              </p>
            ) : (
              <div className="space-y-2.5">
                <div className="grid max-h-[360px] grid-cols-2 gap-2.5 overflow-y-auto px-0.5 pb-2 pt-0.5 sm:grid-cols-3">
                  {visibleSpecialties.map((spec) => {
                    const isSelected = spec.id === activeId;
                    return (
                      <button
                        key={spec.id}
                        type="button"
                        onClick={() => handleChoose(spec)}
                        className={cn(
                          "group relative flex flex-col items-center gap-2 rounded-[20px] border p-3 text-center transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-[3px] [content-visibility:auto] [contain-intrinsic-size:120px]",
                          isSelected
                            ? "border-2 border-[#C98A2E] bg-[linear-gradient(180deg,#FFFBF0_0%,#F4E2BE_100%)] shadow-[0_5px_0_#C9964B,0_12px_20px_-10px_rgba(148,96,24,0.42),inset_0_1px_0_rgba(255,255,255,0.96)] active:shadow-[0_2px_0_#C9964B]"
                            : "border-[#DDC8A4] bg-[linear-gradient(180deg,#FFFFFF_0%,#F5E9D4_100%)] shadow-[0_4px_0_#DBC39C,0_10px_18px_-12px_rgba(59,37,24,0.3),inset_0_1px_0_rgba(255,255,255,0.95)] hover:border-[#CFA25E] active:shadow-[0_1px_0_#DBC39C]",
                        )}
                      >
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute start-2 top-2 grid size-5 place-items-center rounded-full border border-white bg-[linear-gradient(180deg,#4D946B_0%,#2E6B48_100%)] text-white shadow-xs"
                          >
                            <Check className="size-3" strokeWidth={3} />
                          </span>
                        )}

                        <span className="grid size-12 place-items-center rounded-[15px] border border-white/95 bg-[linear-gradient(145deg,#FFFFFF_0%,#EFE2CB_100%)] shadow-[0_4px_0_#DCC6A3,0_8px_14px_-8px_rgba(59,37,24,0.28),inset_0_1px_2px_#FFFFFF]">
                          <SpecialtyIcon3D specialtyId={spec.id} domain={spec.domain} size="sm" />
                        </span>

                        <span className="line-clamp-2 text-[11.5px] font-extrabold leading-snug text-[#3B2518]">
                          {getLocalizedSpecialtyName(spec, uiLang)}
                        </span>
                        <span className="rounded-full bg-[#3B2518]/6 px-2 py-0.5 text-[9.5px] font-bold text-[#7A5D44]">
                          {getLocalizedDomainLabel(spec.domain ?? "medical", uiLang)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {remainingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setVisibleCount((n) => n + 36)}
                    className="flex h-9 w-full items-center justify-center rounded-[14px] border border-[#D4B07A]/65 bg-[#FFFBF2] text-[11.5px] font-extrabold text-[#4A3222] shadow-[0_2px_0_#DEC7A1] transition hover:bg-[#F7ECDA] active:translate-y-[1px]"
                  >
                    عرض المزيد من التخصصات ({remainingCount} متبقية)
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Two 3D Quick Tiles Below: كلمات التخصص & جمل التخصص */}
      <div className="grid grid-cols-2 gap-3">
        <Link
          to={`/specialties/${encodeURIComponent(targetSpecId)}?tab=words`}
          onMouseEnter={() => prefetchRoute("/specialties/detail")}
          onTouchStart={() => prefetchRoute("/specialties/detail")}
          className="group flex flex-col justify-between rounded-[22px] border border-[#D4B07A]/70 bg-[linear-gradient(180deg,#FFFDF7_0%,#F2E4C9_100%)] p-3.5 shadow-[0_5px_0_#D8BE94,0_14px_24px_-14px_rgba(59,37,24,0.34),inset_0_1px_0_rgba(255,255,255,0.96)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-[3px] active:shadow-[0_2px_0_#D8BE94]"
        >
          <div className="flex items-center gap-2.5">
            <span className="size-12 shrink-0 overflow-hidden rounded-[16px] border border-white/90 bg-[#F5EBDC] shadow-[0_4px_0_#DBC39C,0_8px_14px_-8px_rgba(59,37,24,0.34),inset_0_1px_0_#FFFFFF] transition-transform duration-200 group-hover:scale-105">
              <img
                src={iconWordsImg}
                alt="كلمات التخصص"
                className="size-full object-cover"
              />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-display text-[13.5px] font-black leading-snug text-[#3A2213]">
                كلمات التخصص
              </h3>
              <p className="mt-0.5 truncate text-[10px] font-semibold text-[#755B4A]">
                {activeSpec ? getLocalizedSpecialtyName(activeSpec, uiLang) : "مصطلحات تخصصك"}
              </p>
            </div>
          </div>
          <span className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1 rounded-[12px] border border-[#C99B63]/55 bg-[linear-gradient(180deg,#FFFFFF_0%,#F5E9D3_100%)] text-[11px] font-extrabold text-[#4A3222] shadow-[0_2px_0_#DEC7A1] transition group-hover:border-[#C98A2E]">
            <span>استعراض الكلمات</span>
            <ArrowLeft className="size-3 transition-transform group-hover:-translate-x-0.5" />
          </span>
        </Link>

        <Link
          to={`/specialties/${encodeURIComponent(targetSpecId)}?tab=sentences`}
          onMouseEnter={() => prefetchRoute("/specialties/detail")}
          onTouchStart={() => prefetchRoute("/specialties/detail")}
          className="group flex flex-col justify-between rounded-[22px] border border-[#D4B07A]/70 bg-[linear-gradient(180deg,#FFFDF7_0%,#F2E4C9_100%)] p-3.5 shadow-[0_5px_0_#D8BE94,0_14px_24px_-14px_rgba(59,37,24,0.34),inset_0_1px_0_rgba(255,255,255,0.96)] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-[3px] active:shadow-[0_2px_0_#D8BE94]"
        >
          <div className="flex items-center gap-2.5">
            <span className="size-12 shrink-0 overflow-hidden rounded-[16px] border border-white/90 bg-[#F5EBDC] shadow-[0_4px_0_#DBC39C,0_8px_14px_-8px_rgba(59,37,24,0.34),inset_0_1px_0_#FFFFFF] transition-transform duration-200 group-hover:scale-105">
              <img
                src={iconSentencesImg}
                alt="جمل التخصص"
                className="size-full object-cover"
              />
            </span>
            <div className="min-w-0">
              <h3 className="truncate font-display text-[13.5px] font-black leading-snug text-[#3A2213]">
                جمل التخصص
              </h3>
              <p className="mt-0.5 truncate text-[10px] font-semibold text-[#755B4A]">
                {activeSpec ? getLocalizedSpecialtyName(activeSpec, uiLang) : "عبارات عملية لتخصصك"}
              </p>
            </div>
          </div>
          <span className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1 rounded-[12px] border border-[#C99B63]/55 bg-[linear-gradient(180deg,#FFFFFF_0%,#F5E9D3_100%)] text-[11px] font-extrabold text-[#4A3222] shadow-[0_2px_0_#DEC7A1] transition group-hover:border-[#C98A2E]">
            <span>استعراض الجمل</span>
            <ArrowLeft className="size-3 transition-transform group-hover:-translate-x-0.5" />
          </span>
        </Link>
      </div>
    </section>
  );
}
