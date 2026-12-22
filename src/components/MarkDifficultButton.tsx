import { useEffect, useMemo, useState } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { emitNiEvent } from "../lib/niCompanion";
import {
  isItemMarkedDifficult,
  loadReviewItems,
  makeReviewKey,
  toggleDifficultItem,
  type ReviewItemDraft,
} from "../lib/reviewStore";
import { cn } from "../lib/utils";

interface MarkDifficultButtonProps {
  item: ReviewItemDraft;
  variant?: "icon" | "pill" | "chip";
  size?: "xs" | "sm" | "md";
  className?: string;
}

export function MarkDifficultButton({
  item,
  variant = "icon",
  size = "sm",
  className,
}: MarkDifficultButtonProps) {
  const key = useMemo(() => makeReviewKey(item), [item.id, item.kind, item.target, item.lang]);
  const [marked, setMarked] = useState<boolean>(() =>
    isItemMarkedDifficult(loadReviewItems(), item),
  );

  useEffect(() => {
    const sync = () => {
      const next = loadReviewItems().some((r) => r.id === key);
      setMarked((prev) => (prev === next ? prev : next));
    };
    sync();
    window.addEventListener("lugha-review-sync", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("lugha-review-sync", sync);
      window.removeEventListener("storage", sync);
    };
  }, [key]);

  const handleToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const res = toggleDifficultItem(item);
    setMarked(res.added);
    if (res.added) {
      toast.success("أُضيفت إلى صفحة المراجعة لاحقاً");
      emitNiEvent("progress_step", "حفظتها لك بالمراجعة ⭐");
    } else {
      toast("تمت الإزالة من قائمة المراجعة");
    }
  };

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={marked}
        aria-label={marked ? "في المراجعة — اضغط للإزالة" : "صعبة — أضفها للمراجعة لاحقاً"}
        title={marked ? "في قائمة المراجعة لاحقاً (اضغط للإزالة)" : "تحديد ككلمة صعبة للمراجعة لاحقاً"}
        className={cn(
          "inline-flex items-center gap-1 rounded-lg border font-medium transition whitespace-nowrap active:scale-95",
          size === "xs"
            ? "h-7 px-2 text-[10.5px]"
            : size === "md"
              ? "h-9 px-3 text-xs"
              : "h-8 px-2.5 text-[11px]",
          marked
            ? "border-reward/60 bg-reward/15 text-reward"
            : "border-border bg-background/70 text-muted-foreground hover:text-foreground",
          className,
        )}
      >
        <Flag className={cn(size === "xs" ? "size-3" : "size-3.5", marked && "fill-current")} />
        <span>{marked ? "في المراجعة" : "صعبة"}</span>
      </button>
    );
  }

  if (variant === "chip") {
    return (
      <button
        type="button"
        onClick={handleToggle}
        aria-pressed={marked}
        aria-label={marked ? "في المراجعة — اضغط للإزالة" : "صعبة — راجعها لاحقاً"}
        title={marked ? "في قائمة المراجعة لاحقاً" : "صعبة — راجعها لاحقاً"}
        className={cn(
          "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-medium transition active:scale-95",
          marked
            ? "bg-reward/20 text-reward"
            : "text-muted-foreground hover:bg-background hover:text-foreground",
          className,
        )}
      >
        <Flag className={cn("size-3", marked && "fill-current")} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={marked}
      aria-label={marked ? "في المراجعة — اضغط للإزالة" : "صعبة — أضفها للمراجعة لاحقاً"}
      title={marked ? "محددة كصعبة للمراجعة لاحقاً (اضغط للإزالة)" : "تحديد كصعبة للمراجعة لاحقاً"}
      className={cn(
        "grid shrink-0 place-items-center rounded-full border transition active:scale-90",
        size === "xs" ? "size-7" : size === "md" ? "size-9" : "size-8",
        marked
          ? "border-reward/60 bg-reward/15 text-reward"
          : "border-border bg-background/70 text-muted-foreground hover:text-foreground",
        className,
      )}
    >
      <Flag className={cn(size === "xs" ? "size-3" : "size-3.5", marked && "fill-current")} />
    </button>
  );
}
