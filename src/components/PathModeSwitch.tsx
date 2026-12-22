import { Link } from "react-router-dom";
import { cn } from "../lib/utils";

export function PathModeSwitch({ active }: { active: "general" | "oxford" }) {
  return (
    <nav
      aria-label="اختيار المسار"
      className="inline-flex min-w-0 shrink items-center rounded-xl border border-border/70 bg-muted/90 p-0.5"
    >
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
    </nav>
  );
}
