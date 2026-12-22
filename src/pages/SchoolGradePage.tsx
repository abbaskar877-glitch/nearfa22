import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Brain,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
} from "lucide-react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import type { SchoolGrade, SchoolGradeResources } from "../../server/schoolData";
import {
  ActivityBookViewer,
  CheckProgressControls,
  EssayReaderCard,
  PassageStoryCard,
} from "../components/SchoolResourceCards";
import { Button } from "../components/ui/button";
import { getLangInfo, usePrefs } from "../lib/prefs";
import { useReviewStore } from "../lib/reviewStore";
import { computeCheckStats, useSchoolProgress } from "../lib/schoolProgress";
import { cn } from "../lib/utils";

type GradeSectionTab = "units" | "essays" | "passages" | "activity";

export function SchoolGradePage() {
  return <SchoolGradePageInner />;
}

function SchoolGradePageInner() {
  const { gradeId = "" } = useParams();
  const [prefs] = usePrefs();
  const lang = prefs.active;
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab") as GradeSectionTab | null;

  const [activeTab, setActiveTab] = useState<GradeSectionTab>(() =>
    tabParam && ["units", "essays", "passages", "activity"].includes(tabParam)
      ? tabParam
      : "units",
  );
  const [topicQuery, setTopicQuery] = useState("");
  const [termFilter, setTermFilter] = useState<"all" | "term1" | "term2">("all");
  const [passageKindFilter, setPassageKindFilter] = useState<
    "all" | "passage" | "story" | "literature"
  >("all");
  const [expandedUnits, setExpandedUnits] = useState<Set<number>>(() => new Set([1]));

  const { masteredIds, bestScores, readIds, understoodIds } = useSchoolProgress(lang);
  const { dueCount } = useReviewStore(lang);
  const masteredSet = new Set(masteredIds);
  const readSet = new Set(readIds);
  const understoodSet = new Set(understoodIds);

  useEffect(() => {
    setExpandedUnits(new Set([1]));
    setTopicQuery("");
    setTermFilter("all");
    setPassageKindFilter("all");
  }, [gradeId]);

  useEffect(() => {
    if (tabParam && ["units", "essays", "passages", "activity"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const selectTab = (tab: GradeSectionTab) => {
    setActiveTab(tab);
    setTopicQuery("");
    if (tab === "units") {
      searchParams.delete("tab");
    } else {
      searchParams.set("tab", tab);
    }
    setSearchParams(searchParams, { replace: true });
  };

  const gradeQuery = useQuery({
    queryKey: ["school-grade", lang, gradeId],
    queryFn: async () => {
      const res = await fetch(
        `/api/school/grade/${encodeURIComponent(gradeId)}?lang=${encodeURIComponent(lang)}`,
      );
      if (!res.ok) return null;
      return res.json() as Promise<SchoolGrade>;
    },
    staleTime: Infinity,
  });

  const resourcesQuery = useQuery({
    queryKey: ["school-grade-resources", lang, gradeId],
    queryFn: async () => {
      const res = await fetch(
        `/api/school/grade/${encodeURIComponent(gradeId)}/resources?lang=${encodeURIComponent(lang)}`,
      );
      if (!res.ok) return null;
      return res.json() as Promise<SchoolGradeResources>;
    },
    staleTime: Infinity,
  });

  const grade = gradeQuery.data;
  const resources = resourcesQuery.data;
  const hasResources = Boolean(
    resources &&
      (resources.essays.length > 0 ||
        resources.passagesAndStories.length > 0 ||
        resources.activityUnits.length > 0),
  );

  const allLessons = grade ? grade.units.flatMap((u) => u.lessons) : [];
  const masteredCount = allLessons.filter((l) => masteredSet.has(l.id)).length;
  const allCheckableIds = [
    ...allLessons.map((l) => l.id),
    ...(resources?.essays.map((e) => e.id) ?? []),
    ...(resources?.passagesAndStories.map((p) => p.id) ?? []),
    ...(resources?.activityUnits.map((a) => a.id) ?? []),
  ];
  const checkStats = computeCheckStats(allCheckableIds, readSet, understoodSet);

  const hasTerms = (grade?.units.length ?? 0) >= 6;
  const q = topicQuery.trim().toLowerCase();

  const filteredUnits = grade
    ? grade.units
        .filter((unit) => {
          if (!hasTerms || termFilter === "all") return true;
          if (termFilter === "term1") return unit.unitNumber <= 4;
          return unit.unitNumber >= 5;
        })
        .map((unit) => {
          const unitMatches =
            !q ||
            unit.titleAr.toLowerCase().includes(q) ||
            unit.titleEn.toLowerCase().includes(q);
          const lessons = unitMatches
            ? unit.lessons
            : unit.lessons.filter(
                (l) =>
                  l.titleAr.toLowerCase().includes(q) ||
                  (l.titleEn?.toLowerCase().includes(q) ?? false),
              );
          return { ...unit, lessons };
        })
        .filter((unit) => unit.lessons.length > 0)
    : [];

  const filteredEssays = (resources?.essays ?? []).filter((e) => {
    if (!q) return true;
    return (
      e.titleAr.toLowerCase().includes(q) ||
      e.titleEn.toLowerCase().includes(q) ||
      e.paragraphs.some((p) => p.en.toLowerCase().includes(q) || p.ar.toLowerCase().includes(q))
    );
  });

  const filteredPassages = (resources?.passagesAndStories ?? []).filter((ps) => {
    if (passageKindFilter !== "all" && ps.kind !== passageKindFilter) return false;
    if (!q) return true;
    return (
      ps.titleAr.toLowerCase().includes(q) ||
      ps.titleEn.toLowerCase().includes(q) ||
      ps.paragraphs.some((p) => p.en.toLowerCase().includes(q) || p.ar.toLowerCase().includes(q))
    );
  });

  const allExpanded =
    filteredUnits.length > 0 && filteredUnits.every((u) => expandedUnits.has(u.unitNumber));

  const toggleUnit = (unitNumber: number) => {
    setExpandedUnits((prev) => {
      const next = new Set(prev);
      if (next.has(unitNumber)) next.delete(unitNumber);
      else next.add(unitNumber);
      return next;
    });
  };

  const toggleAllUnits = () => {
    if (!grade) return;
    if (allExpanded) setExpandedUnits(new Set());
    else setExpandedUnits(new Set(grade.units.map((u) => u.unitNumber)));
  };

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-5 sm:px-5">
      <header className="flex items-center gap-3 no-print">
        <Button asChild variant="secondary" size="icon" className="shrink-0">
          <Link to="/school" aria-label="رجوع">
            <ChevronRight />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold truncate">{grade?.nameAr ?? "جارِ التحميل…"}</h1>
          {grade && (
            <p className="text-[11px] text-muted-foreground tabular-nums truncate">
              {getLangInfo(lang).flag} {getLangInfo(lang).name} · نسبة الصح: {checkStats.understoodPct}% ({checkStats.understoodCount}/
              {checkStats.total}) · الإتقان: {masteredCount}/{allLessons.length}
            </p>
          )}
        </div>
        <Link
          to="/review"
          className="surface inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition hover:bg-secondary/60"
        >
          <Brain className="size-3.5 text-primary" />
          <span>مراجعة</span>
          {dueCount > 0 && (
            <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] leading-none text-primary-foreground tabular-nums">
              {dueCount}
            </span>
          )}
        </Link>
      </header>

      {gradeQuery.isPending ? (
        <p className="py-16 text-center text-xs text-muted-foreground no-print">جارِ التحميل…</p>
      ) : !grade ? (
        <div className="py-16 text-center space-y-3 no-print">
          <p className="text-sm font-medium">الصف غير موجود</p>
          <Button asChild size="sm">
            <Link to="/school">العودة</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          {/* Clean Section Tabs */}
          {hasResources && resources && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5 no-print">
              <button
                type="button"
                onClick={() => selectTab("units")}
                className={cn(
                  "shrink-0 h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition",
                  activeTab === "units"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                الوحدات ({allLessons.length})
              </button>

              {resources.essays.length > 0 && (
                <button
                  type="button"
                  onClick={() => selectTab("essays")}
                  className={cn(
                    "shrink-0 h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition",
                    activeTab === "essays"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  الإنشاءات ({resources.essays.length})
                </button>
              )}

              {resources.passagesAndStories.length > 0 && (
                <button
                  type="button"
                  onClick={() => selectTab("passages")}
                  className={cn(
                    "shrink-0 h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition",
                    activeTab === "passages"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  {resources.passagesAndStories.some((x) => x.kind === "literature")
                    ? `القطع والأدب (${resources.passagesAndStories.length})`
                    : `القطع والقصص (${resources.passagesAndStories.length})`}
                </button>
              )}

              {resources.activityUnits.length > 0 && (
                <button
                  type="button"
                  onClick={() => selectTab("activity")}
                  className={cn(
                    "shrink-0 h-8 rounded-lg px-3 text-xs font-medium whitespace-nowrap transition",
                    activeTab === "activity"
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground",
                  )}
                >
                  النشاطات المحلولة
                </button>
              )}
            </div>
          )}

          {/* TAB 1: UNITS & LESSONS */}
          {activeTab === "units" && (
            <div className="space-y-3 no-print">
              <div className="flex items-center gap-2">
                <label className="flex flex-1 items-center gap-2 rounded-xl bg-muted px-3">
                  <Search className="size-3.5 text-muted-foreground shrink-0" />
                  <input
                    type="text"
                    value={topicQuery}
                    onChange={(e) => setTopicQuery(e.target.value)}
                    placeholder="ابحث عن درس..."
                    className="h-9 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                  />
                </label>
                {grade.units.length > 1 && !q && (
                  <button
                    type="button"
                    onClick={toggleAllUnits}
                    className="h-9 shrink-0 rounded-xl bg-muted px-3 text-[11px] font-medium text-muted-foreground hover:text-foreground whitespace-nowrap"
                  >
                    {allExpanded ? "طي الكل" : "فتح الكل"}
                  </button>
                )}
              </div>

              {hasTerms && (
                <div className="flex gap-1.5">
                  {[
                    { id: "all" as const, label: "كل الوحدات" },
                    { id: "term1" as const, label: "الفصل الأول" },
                    { id: "term2" as const, label: "الفصل الثاني" },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTermFilter(t.id)}
                      className={cn(
                        "h-7 rounded-lg px-2.5 text-[11px] font-medium transition",
                        termFilter === t.id
                          ? "bg-primary/15 text-primary"
                          : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              )}

              {filteredUnits.length === 0 ? (
                <p className="py-12 text-center text-xs text-muted-foreground">لا توجد دروس مطابقة.</p>
              ) : (
                <div className="divide-y divide-border rounded-2xl border border-border bg-muted/25 overflow-hidden">
                  {filteredUnits.map((unit) => {
                    const isExpanded = Boolean(q) || expandedUnits.has(unit.unitNumber);
                    const unitUnderstood = unit.lessons.filter((l) =>
                      understoodSet.has(l.id),
                    ).length;

                    return (
                      <section key={unit.unitNumber}>
                        <button
                          type="button"
                          onClick={() => toggleUnit(unit.unitNumber)}
                          aria-expanded={isExpanded}
                          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-right hover:bg-muted/50 transition"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="grid size-6 shrink-0 place-items-center rounded-md bg-primary/15 text-primary text-[11px] font-bold tabular-nums">
                              {unit.unitNumber}
                            </span>
                            <span className="text-sm font-semibold text-foreground truncate">
                              {unit.titleAr}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0 text-[11px] text-muted-foreground tabular-nums">
                            <span>
                              {unitUnderstood}/{unit.lessons.length}
                            </span>
                            <ChevronDown
                              className={cn(
                                "size-4 transition-transform",
                                isExpanded && "rotate-180 text-primary",
                              )}
                            />
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="divide-y divide-border/60 border-t border-border/60 bg-background/60">
                            {unit.lessons.map((lesson) => {
                              const isMastered = masteredSet.has(lesson.id);
                              const best = bestScores[lesson.id];

                              return (
                                <div
                                  key={lesson.id}
                                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-2.5"
                                >
                                  <Link
                                    to={`/school/lesson/${lesson.id}`}
                                    className="group flex items-center gap-2 min-w-0 flex-1"
                                  >
                                    {isMastered && (
                                      <CheckCircle2 className="size-3.5 shrink-0 text-primary" />
                                    )}
                                    <div className="min-w-0 flex-1">
                                      <span className="block truncate text-[13px] font-medium text-foreground group-hover:text-primary transition-colors">
                                        {lesson.titleAr}
                                      </span>
                                      <span className="text-[11px] text-muted-foreground tabular-nums">
                                        {lesson.questions.length} سؤال
                                        {best !== undefined ? ` · الدرجة ${best}%` : ""}
                                      </span>
                                    </div>
                                    <ChevronLeft className="size-3.5 shrink-0 text-muted-foreground sm:hidden" />
                                  </Link>

                                  <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                                    <CheckProgressControls itemId={lesson.id} compact />
                                    <Link
                                      to={`/school/lesson/${lesson.id}`}
                                      aria-label="فتح"
                                      className="hidden sm:grid size-7 place-items-center text-muted-foreground hover:text-primary"
                                    >
                                      <ChevronLeft className="size-3.5" />
                                    </Link>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </section>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ESSAYS */}
          {activeTab === "essays" && resources && (
            <div className="space-y-3 no-print">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>الإنشاءات الوزارية (مع ترجمة صغيرة قابلة للإخفاء)</span>
                {(() => {
                  const st = computeCheckStats(
                    resources.essays.map((e) => e.id),
                    readSet,
                    understoodSet,
                  );
                  return (
                    <span className="font-semibold text-primary tabular-nums">
                      الفهم {st.understoodPct}% ({st.understoodCount}/{st.total})
                    </span>
                  );
                })()}
              </div>

              {filteredEssays.map((essay, idx) => (
                <EssayReaderCard
                  key={essay.id}
                  essay={essay}
                  defaultExpanded={idx === 0 || Boolean(q)}
                />
              ))}
            </div>
          )}

          {/* TAB 3: PASSAGES & STORIES */}
          {activeTab === "passages" && resources && (
            <div className="space-y-3 no-print">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label className="flex flex-1 items-center gap-2 rounded-xl bg-muted px-3">
                  <Search className="size-3.5 text-muted-foreground shrink-0" />
                  <input
                    type="text"
                    value={topicQuery}
                    onChange={(e) => setTopicQuery(e.target.value)}
                    placeholder="ابحث عن قطعة أو قصة..."
                    className="h-9 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground"
                  />
                </label>
                <div className="flex flex-wrap gap-1">
                  {[
                    { id: "all" as const, label: "الكل", count: resources.passagesAndStories.length },
                    {
                      id: "passage" as const,
                      label: "القطع",
                      count: resources.passagesAndStories.filter((x) => x.kind === "passage").length,
                    },
                    {
                      id: "story" as const,
                      label: "القصص",
                      count: resources.passagesAndStories.filter((x) => x.kind === "story").length,
                    },
                    {
                      id: "literature" as const,
                      label: "الأدب",
                      count: resources.passagesAndStories.filter((x) => x.kind === "literature").length,
                    },
                  ]
                    .filter((f) => f.id === "all" || f.count > 0)
                    .map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setPassageKindFilter(f.id)}
                        className={cn(
                          "h-9 rounded-lg px-2.5 text-[11px] font-medium transition tabular-nums",
                          passageKindFilter === f.id
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {f.label} ({f.count})
                      </button>
                    ))}
                </div>
              </div>

              {filteredPassages.length === 0 ? (
                <p className="py-10 text-center text-xs text-muted-foreground">لا توجد نتائج.</p>
              ) : (
                <div className="space-y-3">
                  {filteredPassages.map((item, idx) => (
                    <PassageStoryCard
                      key={item.id}
                      item={item}
                      defaultExpanded={idx === 0 || Boolean(q)}
                      defaultQAsExpanded={idx === 0}
                    />
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ACTIVITY BOOK */}
          {activeTab === "activity" && resources && (
            <ActivityBookViewer
              gradeId={grade.id}
              gradeNameAr={grade.nameAr}
              gradeNameEn={grade.nameEn}
              activityUnits={resources.activityUnits}
            />
          )}
        </div>
      )}
    </main>
  );
}
