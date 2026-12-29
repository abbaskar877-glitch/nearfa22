import { memo, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, Bone, ChevronRight, Search } from "lucide-react";
import { Link } from "react-router-dom";
import { SpecialtyIcon3D } from "../components/TactileIcon3D";
import { Button } from "../components/ui/button";
import { getLocalizedDomainLabel, getLocalizedSpecialtyName } from "../lib/medicalIcons";
import { getLangInfo, getLocalizedLangName, usePrefs } from "../lib/prefs";
import {
  medicalSpecialtiesQuery,
  type MedicalSpecialtyMeta,
  type SpecialtyDomain,
} from "../lib/queries";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn } from "../lib/utils";

const INITIAL_VISIBLE_CARDS = 36;
const VISIBLE_BATCH_STEP = 36;

const DOMAIN_ORDER: Array<"all" | SpecialtyDomain> = [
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

function normalizeAr(text: string) {
  return text
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

export function MedicalHubPage() {
  const [prefs] = usePrefs();
  const isTablet = prefs.deviceMode === "tablet";
  const langInfo = getLangInfo(prefs.active);
  const activeLangName = getLocalizedLangName(prefs.active, prefs.uiLang);
  const query = useQuery(medicalSpecialtiesQuery("all", prefs.active, prefs.uiLang));
  const [domainFilter, setDomainFilter] = useState<"all" | SpecialtyDomain>("all");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_CARDS);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const list = query.data ?? [];

  const domainCounts = useMemo(() => {
    const counts: Record<"all" | SpecialtyDomain, number> = {
      all: list.length,
      medical: 0,
      engineering: 0,
      tech: 0,
      business: 0,
      sciences: 0,
      law: 0,
      arts: 0,
      hospitality: 0,
      humanities: 0,
      trades: 0,
    };
    for (const s of list) {
      const d = s.domain ?? "medical";
      if (d in counts) counts[d] += 1;
    }
    return counts;
  }, [list]);

  const filtered = useMemo(() => {
    const domainList =
      domainFilter === "all"
        ? list
        : list.filter((s) => (s.domain ?? "medical") === domainFilter);
    const q = normalizeAr(search.trim());
    if (!q) return domainList;
    return domainList.filter(
      (s) =>
        normalizeAr(s.nameAr).includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        normalizeAr(s.taglineAr).includes(q) ||
        s.categories.some((c) => normalizeAr(c).includes(q)),
    );
  }, [list, domainFilter, search]);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_CARDS);
  }, [search, domainFilter]);

  const hasMore = visibleCount < filtered.length;

  useEffect(() => {
    if (!hasMore) return;
    const node = loadMoreRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(filtered.length, prev + VISIBLE_BATCH_STEP));
        }
      },
      { rootMargin: "320px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, filtered.length]);

  const visibleSpecialties = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount],
  );

  const totalItems = useMemo(
    () => filtered.reduce((sum, s) => sum + s.totalCount, 0),
    [filtered],
  );

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-14 pt-6 md:max-w-3xl lg:max-w-5xl">
      <header className="flex items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
          <Link to="/" aria-label="رجوع">
            <ChevronRight />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold">التخصصات المهنية والأكاديمية</h1>
          <p className="text-[11px] text-muted-foreground tabular-nums">
            {langInfo.flag} {activeLangName} ·{" "}
            {list.length
              ? `${filtered.length} تخصصاً · ${totalItems.toLocaleString("en")} مادة`
              : "جارِ التحميل…"}
          </p>
        </div>
      </header>

      {/* Domain Filter Tabs (All 300 across 10 diverse domains) */}
      <nav
        aria-label="تصنيف التخصصات"
        className="no-scrollbar mt-3.5 flex gap-1.5 overflow-x-auto pb-0.5"
      >
        {DOMAIN_ORDER.map((dom) => {
          const active = domainFilter === dom;
          const label =
            dom === "all" ? "الكل" : getLocalizedDomainLabel(dom, prefs.uiLang);
          const count = domainCounts[dom];
          return (
            <button
              key={dom}
              type="button"
              aria-pressed={active}
              onClick={() => setDomainFilter(dom)}
              className={cn(
                "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition",
                active
                  ? "border-primary bg-primary text-primary-foreground shadow-xs"
                  : "border-border bg-card text-muted-foreground hover:text-foreground",
              )}
            >
              <span>{label}</span>
              {list.length > 0 && (
                <span
                  className={cn(
                    "font-display text-[10.5px] tabular-nums",
                    active ? "opacity-90" : "opacity-70",
                  )}
                >
                  ({count})
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Direct 3D Anatomy Atlas Launch Card — Medical ONLY */}
      {(domainFilter === "all" || domainFilter === "medical") && (
        <Link
          to="/anatomy"
          onMouseEnter={() => prefetchRoute("/anatomy")}
          onPointerDown={() => prefetchRoute("/anatomy")}
          className="mt-3.5 block rounded-2xl border border-[#9E6E46]/45 bg-[#F7F1E3] p-3.5 text-[#3B2518] shadow-[0_8px_18px_-14px_rgba(59,37,24,0.3)] transition hover:border-[#4A3222] hover:bg-[#FAF6EE] active:scale-[0.99]"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#4A3222] text-[#FAF6EE]">
                <Bone className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-extrabold text-[#3B2518]">
                  أطلس التشريح الطبي ثلاثي الأبعاد (3D)
                </p>
                <p className="truncate text-[11px] text-[#755B4A]">
                  خاص بالتخصصات الطبية: العظام، العضلات، الأعصاب، وأجهزة الجسم
                </p>
              </div>
            </div>
            <ArrowUpRight className="size-4 shrink-0 text-[#9E6E46]" />
          </div>
          <p className="mt-2.5 rounded-xl border border-[#9E6E46]/30 bg-[#FAF6EE] px-2.5 py-1.5 text-[10.5px] font-semibold leading-relaxed text-[#755B4A]">
            هذه الفكرة مجرد توضيحية لكيفية الدراسة للطب ولا تكفي للمعلومات الطبية
          </p>
        </Link>
      )}

      <label className="mt-3 flex items-center gap-2 rounded-xl bg-muted px-3">
        <Search className="size-3.5 shrink-0 text-muted-foreground" />
        <input
          aria-label="ابحث في التخصصات"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="ابحث في 300 تخصص (طب، هندسة، قانون، فنون، طهي، حرف، رياضة…)"
          className="h-10 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
        />
      </label>

      {query.isError ? (
        <div role="alert" className="py-10 text-center text-xs">
          تعذر تحميل التخصصات.{" "}
          <Button variant="link" size="sm" onClick={() => query.refetch()}>
            إعادة المحاولة
          </Button>
        </div>
      ) : (
        <>
          <ul
            className={
              isTablet
                ? "mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5"
                : "mt-4 grid grid-cols-3 gap-2.5 sm:grid-cols-4"
            }
            aria-label="قائمة التخصصات"
          >
            {visibleSpecialties.map((spec) => (
              <SpecialtyCard key={spec.id} spec={spec} uiLang={prefs.uiLang} />
            ))}
          </ul>

          {hasMore && (
            <div ref={loadMoreRef} className="mt-5 flex justify-center">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl text-xs"
                onClick={() =>
                  setVisibleCount((prev) => Math.min(filtered.length, prev + VISIBLE_BATCH_STEP))
                }
              >
                عرض المزيد ({filtered.length - visibleCount} متبقٍ)
              </Button>
            </div>
          )}
        </>
      )}

      {!query.isPending && filtered.length === 0 && (
        <p className="mt-10 text-center text-xs text-muted-foreground">
          لا توجد نتائج مطابقة للبحث
        </p>
      )}
    </main>
  );
}

const SpecialtyCard = memo(function SpecialtyCard({
  spec,
  uiLang,
}: {
  spec: MedicalSpecialtyMeta;
  uiLang: string;
}) {
  const domain = spec.domain ?? "medical";
  const domainLabel = getLocalizedDomainLabel(domain, uiLang);
  const specTitle = getLocalizedSpecialtyName(spec, uiLang);

  return (
    <li className="[content-visibility:auto] [contain-intrinsic-size:132px]">
      <Link
        to={`/specialties/${spec.id}`}
        onMouseEnter={() => prefetchRoute("/specialties/detail")}
        onPointerDown={() => prefetchRoute("/specialties/detail")}
        className="group surface flex min-h-[132px] flex-col items-center justify-between rounded-2xl p-2.5 text-center transition duration-200 hover:-translate-y-0.5 active:scale-[0.97]"
      >
        <span className="text-[9.5px] font-medium text-muted-foreground">
          {domainLabel}
        </span>

        <div className="my-1.5">
          <SpecialtyIcon3D specialtyId={spec.id} domain={domain} size="md" />
        </div>

        <span className="w-full">
          <span className="line-clamp-2 block text-[11px] font-bold leading-snug text-foreground">
            {specTitle}
          </span>
          <span className="mt-0.5 block text-[9.5px] text-muted-foreground tabular-nums">
            {spec.totalCount.toLocaleString("en")} مادة
          </span>
        </span>
      </Link>
    </li>
  );
});
