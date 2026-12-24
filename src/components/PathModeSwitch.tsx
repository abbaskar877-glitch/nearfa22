import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { useActiveSpecialty } from "../lib/activeSpecialty";
import { usePrefs } from "../lib/prefs";
import { medicalSpecialtiesQuery } from "../lib/queries";
import { cn } from "../lib/utils";

export function PathModeSwitch({ active }: { active: "general" | "oxford" | "specialty" }) {
  const [prefs] = usePrefs();
  const [activeSpecId] = useActiveSpecialty(prefs.active);
  const specQ = useQuery({
    ...medicalSpecialtiesQuery("all", prefs.active, prefs.uiLang),
    enabled: Boolean(activeSpecId),
  });
  const activeSpec = activeSpecId
    ? (specQ.data ?? []).find((s) => s.id === activeSpecId)
    : undefined;
  const specialtyLabel = activeSpec ? `مسار ${activeSpec.nameAr}` : "مسار التخصص";
  const specialtyTo = activeSpecId ? `/medical/${encodeURIComponent(activeSpecId)}` : "/medical";

  return (
    <nav
      aria-label="اختيار المسار"
      className="inline-flex min-w-0 max-w-full shrink items-center overflow-x-auto rounded-xl border border-border/70 bg-muted/90 p-0.5 no-scrollbar"
    >
      <Link
        to="/oxford-path"
        aria-current={active === "oxford" ? "page" : undefined}
        className={cn(
          "inline-flex h-7 items-center justify-center rounded-[9px] px-2 text-[10.5px] font-bold transition whitespace-nowrap sm:px-2.5 sm:text-[11px]",
          active === "oxford"
            ? "bg-primary text-primary-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        مسار أوكسفورد
      </Link>
      <Link
        to="/learn"
        aria-current={active === "general" ? "page" : undefined}
        className={cn(
          "inline-flex h-7 items-center justify-center rounded-[9px] px-2 text-[10.5px] font-bold transition whitespace-nowrap sm:px-2.5 sm:text-[11px]",
          active === "general"
            ? "bg-primary text-primary-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        مسار التعلّم
      </Link>
      <Link
        to={specialtyTo}
        aria-current={active === "specialty" ? "page" : undefined}
        className={cn(
          "inline-flex h-7 max-w-[140px] items-center justify-center truncate rounded-[9px] px-2 text-[10.5px] font-bold transition whitespace-nowrap sm:px-2.5 sm:text-[11px]",
          active === "specialty"
            ? "bg-primary text-primary-foreground shadow-xs"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <span className="truncate">{specialtyLabel}</span>
      </Link>
    </nav>
  );
}
