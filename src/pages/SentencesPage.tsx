import { useState } from "react";
import { Brain, ChevronRight, Stethoscope } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import { SentencesPanel } from "../components/SentencesPanel";
import { Button } from "../components/ui/button";
import { getLocalizedLangName, usePrefs } from "../lib/prefs";
import { useReviewStore } from "../lib/reviewStore";

export function SentencesPage() {
  const [prefs] = usePrefs();
  const { dueCount, totalCount } = useReviewStore(prefs.active);
  const [searchParams] = useSearchParams();
  const [level, setLevel] = useState(() => {
    const raw = searchParams.get("level");
    if (raw === null) return -1;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n <= 5 ? n : -1;
  });
  const [search, setSearch] = useState(() => searchParams.get("q") ?? "");
  const [sentenceCount, setSentenceCount] = useState(15000);

  const activeLangName = getLocalizedLangName(prefs.active, prefs.uiLang);

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-14 pt-6 md:max-w-3xl lg:max-w-4xl">
      <header className="flex items-center gap-2.5">
        <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
          <Link to="/" aria-label="رجوع">
            <ChevronRight />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold leading-tight">الجمل</h1>
          <p className="text-xs text-muted-foreground">
            {sentenceCount.toLocaleString("en")} جملة · {activeLangName}
          </p>
        </div>
        <Link
          to="/specialties"
          aria-label="جمل التخصصات"
          title="جمل التخصصات"
          className="surface grid size-10 shrink-0 place-items-center rounded-full transition hover:bg-secondary/60"
        >
          <Stethoscope className="size-4 text-primary" />
        </Link>
        <Link
          to="/review"
          className="surface inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition hover:bg-secondary/60"
        >
          <Brain className="size-3.5 text-primary" />
          <span>المراجعة</span>
          {(dueCount > 0 || totalCount > 0) && (
            <span className="font-display text-[11px] font-bold text-primary tabular-nums">
              ({dueCount > 0 ? dueCount : totalCount})
            </span>
          )}
        </Link>
      </header>

      <SentencesPanel
        search={search}
        onSearchChange={setSearch}
        level={level}
        onLevelChange={setLevel}
        showAttribution
        showSavedToggle
        onTotalCountChange={setSentenceCount}
      />
    </main>
  );
}
