import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Search,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import {
  getLangInfo,
  getLocalizedLangName,
  usePrefs,
} from "../lib/prefs";
import {
  getPlaceIcon,
  loadAllPlaceProgressForLang,
  type PlacesIndexPayload,
} from "../lib/placesStore";

async function fetchPlacesIndex(): Promise<PlacesIndexPayload> {
  const res = await fetch("/api/places");
  if (!res.ok) throw new Error("تعذّر تحميل قائمة الأماكن");
  return res.json();
}

export function PlacesHubPage() {
  const [prefs] = usePrefs();
  const activeLang = prefs.active || "en";
  const activeLangInfo = getLangInfo(activeLang);
  const activeLangName = getLocalizedLangName(activeLang, "ar");
  const queryClient = useQueryClient();

  const [query, setQuery] = useState("");

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["places-index"],
    queryFn: fetchPlacesIndex,
    staleTime: 1000 * 60 * 30,
  });

  const progressByPlace = useMemo(
    () => loadAllPlaceProgressForLang(activeLang),
    [activeLang],
  );

  const totalMastered = useMemo(() => {
    let words = 0;
    let sentences = 0;
    for (const v of Object.values(progressByPlace)) {
      words += v.words;
      sentences += v.sentences;
    }
    return { words, sentences };
  }, [progressByPlace]);

  const filteredPlaces = useMemo(() => {
    const places = data?.places || [];
    const q = query.trim().toLowerCase();
    if (!q) return places.map((p) => ({ place: p, matchedZoneId: "" }));

    const results: { place: (typeof places)[number]; matchedZoneId: string }[] = [];
    for (const p of places) {
      const zoneHit = p.zones.find((z) => z.labelAr.toLowerCase().includes(q));
      const placeHit =
        p.nameAr.toLowerCase().includes(q) ||
        p.shortAr.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q);
      if (placeHit || zoneHit) {
        results.push({ place: p, matchedZoneId: zoneHit ? zoneHit.id : "" });
      }
    }
    return results;
  }, [data?.places, query]);

  const prefetchPlace = (placeId: string) => {
    void queryClient.prefetchQuery({
      queryKey: ["place-detail", placeId, activeLang, "words", "all", "", 0],
      queryFn: async () => {
        const res = await fetch(
          `/api/places/${encodeURIComponent(placeId)}?lang=${encodeURIComponent(activeLang)}&tab=words&zone=all&page=0&pageSize=30`,
        );
        if (!res.ok) throw new Error("failed");
        return res.json();
      },
      staleTime: 1000 * 60 * 10,
    });
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-24 pt-4" dir="rtl">
      {/* Compact Header */}
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <Link
            to="/"
            className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl border border-border bg-card px-3 text-sm font-semibold text-foreground transition hover:bg-muted"
          >
            <ChevronRight className="size-4" />
            <span>رجوع</span>
          </Link>
          <div className="min-w-0">
            <h1 className="flex items-center gap-1.5 truncate text-lg font-bold tracking-tight">
              <MapPin className="size-5 shrink-0 text-primary" />
              <span className="truncate">مفردات الأماكن</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              {data
                ? `${data.totalWords.toLocaleString("en-US")} مفردة · ${data.totalSentences.toLocaleString("en-US")} جملة · ${activeLangInfo.flag} ${activeLangName}`
                : `${activeLangInfo.flag} ${activeLangName}`}
            </p>
          </div>
        </div>

        {(totalMastered.words > 0 || totalMastered.sentences > 0) && (
          <div className="shrink-0 text-left text-xs text-muted-foreground">
            <span className="font-bold text-primary">{totalMastered.words}</span> مفردة
            {totalMastered.sentences > 0 && (
              <>
                {" · "}
                <span className="font-bold text-primary">{totalMastered.sentences}</span> جملة
              </>
            )}
          </div>
        )}
      </div>

      {/* Instant Place & Sub-zone Search */}
      <div className="relative mb-4">
        <Search className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن مكان أو قسم (مثل: المنزل، الأفرشة، المطبخ، المطار...)"
          className="h-11 w-full rounded-xl border border-border bg-card pr-10 pl-10 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus:border-primary"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="مسح البحث"
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-muted-foreground transition hover:bg-muted hover:text-foreground"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* States */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="mb-2 size-6 animate-spin text-primary" />
          <p className="text-sm">جاري تحميل الأماكن...</p>
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-center">
          <p className="mb-3 text-sm text-muted-foreground">تعذّر تحميل قائمة الأماكن.</p>
          <button
            type="button"
            onClick={() => void refetch()}
            className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            إعادة المحاولة
          </button>
        </div>
      ) : filteredPlaces.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-8 text-center">
          <p className="text-sm font-medium text-foreground">لا يوجد مكان يطابق «{query}»</p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="mt-2 text-xs font-semibold text-primary hover:underline"
          >
            عرض جميع الأماكن
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {filteredPlaces.map(({ place, matchedZoneId }) => {
            const Icon = getPlaceIcon(place.icon);
            const prog = progressByPlace[place.id];
            const masteredW = prog?.words || 0;
            const pct =
              place.wordCount > 0 ? Math.min(100, Math.round((masteredW / place.wordCount) * 100)) : 0;
            const href = matchedZoneId
              ? `/places/${place.id}?zone=${encodeURIComponent(matchedZoneId)}`
              : `/places/${place.id}`;

            return (
              <Link
                key={place.id}
                to={href}
                onMouseEnter={() => prefetchPlace(place.id)}
                onFocus={() => prefetchPlace(place.id)}
                className="group flex flex-col justify-between rounded-2xl border border-border bg-card p-3.5 transition hover:border-primary/40 hover:bg-muted/30"
              >
                <div className="flex items-start gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary transition group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="size-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="truncate text-sm font-bold text-foreground">
                        {place.nameAr}
                      </h2>
                      <ChevronLeft className="size-4 shrink-0 text-muted-foreground transition group-hover:-translate-x-0.5 group-hover:text-primary" />
                    </div>
                    <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                      {place.shortAr}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px] text-muted-foreground">
                  <span>
                    <strong className="font-semibold text-foreground">{place.wordCount}</strong> مفردة ·{" "}
                    <strong className="font-semibold text-foreground">{place.sentenceCount}</strong> جملة
                  </span>
                  <span>{place.zones.length} أقسام</span>
                </div>

                {masteredW > 0 && (
                  <div className="mt-2">
                    <div className="h-1 w-full overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
