import { ChevronRight, Globe } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "./ui/button";
import { getLangInfo, getLocalizedLangName, stopAllSpeech, usePrefs } from "../lib/prefs";

export function isEnglishLanguageCode(lang: string): boolean {
  return lang === "en" || lang === "en-gb";
}

export function EnglishOnlyNotice({
  title,
  description,
  backTo = "/",
  backLabel = "رجوع للرئيسية",
}: {
  title: string;
  description: string;
  backTo?: string;
  backLabel?: string;
}) {
  const [prefs, updatePrefs] = usePrefs();
  const langInfo = getLangInfo(prefs.active);
  const localizedLangName = getLocalizedLangName(prefs.active, prefs.uiLang);

  return (
    <main className="mx-auto min-h-screen max-w-md px-5 pb-20 pt-5">
      <header className="flex items-center gap-3">
        <Button asChild variant="secondary" size="icon" className="shrink-0">
          <Link to={backTo} aria-label={backLabel}>
            <ChevronRight />
          </Link>
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-bold">{title}</h1>
          <p className="text-[11px] text-muted-foreground">
            {langInfo.flag} {localizedLangName}
          </p>
        </div>
      </header>

      <section className="surface mt-8 rounded-3xl border border-border/70 p-6 text-center">
        <span className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
          قريباً
        </span>
        <h2 className="mt-4 text-lg font-bold text-foreground">
          متوفر حالياً باللغة الإنجليزية فقط
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{description}</p>

        <div className="mt-5 space-y-2.5">
          <Button
            type="button"
            className="h-11 w-full rounded-xl text-sm font-semibold"
            onClick={() => {
              stopAllSpeech();
              updatePrefs({ active: "en" });
              toast.success("تم التبديل إلى اللغة الإنجليزية");
            }}
          >
            <Globe className="size-4" />
            <span>التبديل إلى الإنجليزية الآن</span>
          </Button>
          <Button
            asChild
            variant="secondary"
            className="h-11 w-full rounded-xl text-sm font-semibold"
          >
            <Link to={backTo}>{backLabel}</Link>
          </Button>
        </div>
      </section>
    </main>
  );
}
