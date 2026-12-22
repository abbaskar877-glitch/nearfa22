import { useState, type FormEvent } from "react";
import { Check, CheckSquare, Plus, Trash2 } from "lucide-react";
import { useUserTasks } from "../lib/userTasks";
import { cn } from "../lib/utils";

export function PersonalTasksCard({ className }: { className?: string }) {
  const { tasks, completedCount, totalCount, addTask, toggleTask, deleteTask, clearCompleted } =
    useUserTasks();
  const [draft, setDraft] = useState("");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const created = addTask(draft);
    if (created) {
      setDraft("");
    }
  };

  return (
    <section
      aria-label="المهام الشخصية"
      className={cn("surface overflow-hidden rounded-2xl p-3.5", className)}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <CheckSquare className="size-4 shrink-0 text-primary" aria-hidden="true" />
          <h2 className="text-sm font-bold leading-tight text-foreground">المهام</h2>
          {totalCount > 0 && (
            <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
              · {completedCount} من {totalCount}
            </span>
          )}
        </div>

        {completedCount > 0 && (
          <button
            type="button"
            onClick={clearCompleted}
            className="min-h-[32px] rounded-lg px-2 text-[11px] font-semibold text-muted-foreground transition hover:bg-muted hover:text-foreground active:scale-95"
          >
            مسح المنجزة
          </button>
        )}
      </div>

      {/* Add Personal Task Input */}
      <form onSubmit={handleSubmit} className="mt-2.5 flex items-center gap-2">
        <label htmlFor="personal-task-input" className="sr-only">
          اكتب مهمة جديدة
        </label>
        <input
          id="personal-task-input"
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          maxLength={160}
          placeholder="اكتب مهمتك بنفسك... (مثلاً: مراجعة 10 كلمات)"
          className="h-10 min-w-0 flex-1 rounded-xl border border-border bg-background/70 px-3 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="إضافة مهمة"
          className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:opacity-95 active:scale-95 disabled:opacity-45"
        >
          <Plus className="size-3.5" aria-hidden="true" />
          <span>إضافة</span>
        </button>
      </form>

      {/* Personal Tasks Checklist */}
      {tasks.length > 0 ? (
        <ul className="mt-3 divide-y divide-border/70 overflow-hidden rounded-xl border border-border/70 bg-background/40">
          {tasks.map((task) => (
            <li key={task.id} className="flex min-h-[44px] items-center gap-2 px-2.5 py-1.5">
              <button
                type="button"
                role="checkbox"
                aria-checked={task.done}
                onClick={() => toggleTask(task.id)}
                className="flex min-h-[36px] min-w-0 flex-1 items-center gap-2.5 text-right transition active:scale-[0.99]"
              >
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
                    task.done
                      ? "border-success bg-success text-white"
                      : "border-border bg-background",
                  )}
                >
                  {task.done && <Check className="size-3.5 stroke-[2.5]" aria-hidden="true" />}
                </span>
                <span
                  className={cn(
                    "min-w-0 flex-1 break-words text-xs font-medium leading-snug",
                    task.done ? "text-muted-foreground line-through" : "text-foreground",
                  )}
                >
                  {task.text}
                </span>
              </button>

              <button
                type="button"
                onClick={() => deleteTask(task.id)}
                aria-label={`حذف مهمة: ${task.text}`}
                className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition hover:bg-muted hover:text-destructive active:scale-95"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 rounded-xl border border-dashed border-border/70 px-3 py-3 text-center text-[11.5px] text-muted-foreground">
          اكتب مهامك الخاصة بالأعلى واضغط عليها لتحديدها بعلامة صح عند الإكمال.
        </p>
      )}
    </section>
  );
}
