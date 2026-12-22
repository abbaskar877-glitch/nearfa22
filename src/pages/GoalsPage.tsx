import { ChevronRight, Target } from "lucide-react";
import { Link } from "react-router-dom";
import { Goals } from "../components/Goals";
import { Button } from "../components/ui/button";

export function GoalsPage() {
  return (
    <main className="mx-auto min-h-screen max-w-2xl px-4 pb-24 pt-4 sm:px-6">
      <header className="mb-4 flex items-center gap-2.5">
        <Button
          asChild
          variant="secondary"
          size="icon"
          className="size-10 shrink-0 rounded-xl border border-[#9E6E46]/35 bg-[#F7F1E3] text-[#3B2518] hover:bg-white"
        >
          <Link to="/" aria-label="رجوع">
            <ChevronRight className="size-4" />
          </Link>
        </Button>
        <div className="min-w-0 flex-1">
          <h1 className="flex items-center gap-2 truncate font-display text-base font-extrabold text-[#3B2518] sm:text-lg">
            <Target className="size-5 shrink-0 text-[#9E6E46]" strokeWidth={2.2} />
            <span>الهدف اليومي والخطة</span>
          </h1>
          <p className="truncate text-[11px] text-[#755B4A]">
            عدّل هدفك اليومي والأسبوعي ومهامك المخصّصة بسهولة
          </p>
        </div>
      </header>

      <Goals initialMode="settings" />
    </main>
  );
}
