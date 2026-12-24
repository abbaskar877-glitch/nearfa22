import React, { useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  FlipHorizontal2,
  Plus,
  Search,
  Trash2,
  Volume2,
} from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Button } from "../components/ui/button";
import {
  removeNotebookEntry,
  saveWordToNotebook,
  toggleNotebookMastered,
  updateNotebookNote,
  useNotebookEntries,
  type NotebookEntry,
} from "../lib/notebookStore";
import { playAudio, usePrefs } from "../lib/prefs";
import { cn } from "../lib/utils";

type NotebookFilter = "all" | "learning" | "mastered" | "stories";

export function NotebookPage() {
  const [prefs] = usePrefs();
  const entries = useNotebookEntries(prefs.active);

  const [filter, setFilter] = useState<NotebookFilter>("all");
  const [search, setSearch] = useState("");
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);

  const [showAddForm, setShowAddForm] = useState(false);
  const [newWord, setNewWord] = useState("");
  const [newMeaning, setNewMeaning] = useState("");
  const [newNote, setNewNote] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteDraft, setEditingNoteDraft] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((item) => {
      if (filter === "learning" && item.mastered) return false;
      if (filter === "mastered" && !item.mastered) return false;
      if (
        filter === "stories" &&
        !item.sourceUrl?.includes("/story") &&
        !item.sourceUrl?.includes("/illustrated-stories") &&
        !item.sourceUrl?.includes("/path-story")
      ) {
        return false;
      }
      if (!q) return true;
      return (
        item.word.toLowerCase().includes(q) ||
        item.meaningAr.toLowerCase().includes(q) ||
        (item.noteAr ?? "").toLowerCase().includes(q)
      );
    });
  }, [entries, filter, search]);

  const masteredCount = useMemo(() => entries.filter((e) => e.mastered).length, [entries]);

  const handleAddWord = (e: React.FormEvent) => {
    e.preventDefault();
    const w = newWord.trim();
    const m = newMeaning.trim();
    if (!w || !m) {
      toast.error("اكتب الكلمة ومعناها لحفظها في الدفتر");
      return;
    }
    saveWordToNotebook({
      word: w,
      meaningAr: m,
      noteAr: newNote.trim() || undefined,
      lang: prefs.active,
      sourceLabel: "إضافة شخصية",
    });
    setNewWord("");
    setNewMeaning("");
    setNewNote("");
    setShowAddForm(false);
    toast.success("تم حفظ الكلمة في دفترك");
  };

  const handleExportTxt = () => {
    if (entries.length === 0) {
      toast.error("دفتر الكلمات فارغ حالياً");
      return;
    }
    const lines = entries.map((e, i) => {
      const status = e.mastered ? "[متقنة]" : "[للمراجعة]";
      const note = e.noteAr ? ` — ملاحظة: ${e.noteAr}` : "";
      return `${i + 1}. ${e.word} = ${e.meaningAr} ${status}${note}`;
    });
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nearfa-notebook-${prefs.active}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    toast.success("تم تنزيل دفتر كلماتك");
  };

  const safeCardIdx = filtered.length > 0 ? Math.min(cardIdx, filtered.length - 1) : 0;
  const currentCard: NotebookEntry | undefined = filtered[safeCardIdx];

  return (
    <main className="mx-auto min-h-screen max-w-3xl px-4 pb-24 pt-5 sm:px-6">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="secondary" size="icon" className="size-10 shrink-0 rounded-full">
            <Link to="/" aria-label="رجوع للرئيسية">
              <ChevronRight className="size-4" />
            </Link>
          </Button>
          <div>
            <h1 className="text-lg font-bold leading-tight sm:text-xl">دفتر كلماتي المحفوظة</h1>
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
              {entries.length} كلمة محفوظة · {masteredCount} متقنة
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleExportTxt}
            className="h-9 gap-1.5 text-xs whitespace-nowrap"
          >
            <Download className="size-3.5" />
            <span className="hidden sm:inline">تصدير</span>
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => setShowAddForm((v) => !v)}
            className="h-9 gap-1.5 text-xs whitespace-nowrap"
          >
            <Plus className="size-3.5" />
            <span>أضف كلمة</span>
          </Button>
        </div>
      </header>

      {/* Add Word Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddWord}
          className="mt-4 space-y-3 rounded-2xl border border-primary/30 bg-card p-4"
        >
          <p className="text-sm font-bold text-foreground">إضافة كلمة أو عبارة جديدة لدفترك</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              dir="ltr"
              value={newWord}
              onChange={(e) => setNewWord(e.target.value)}
              placeholder="الكلمة بالإنجليزية (مثال: lantern)"
              maxLength={80}
              className="h-10 rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary"
            />
            <input
              type="text"
              value={newMeaning}
              onChange={(e) => setNewMeaning(e.target.value)}
              placeholder="المعنى بالعربية (مثال: فانوس)"
              maxLength={120}
              className="h-10 rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary"
            />
          </div>
          <input
            type="text"
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            placeholder="ملاحظة شخصية أو جملة تذكيرية (اختياري)..."
            maxLength={180}
            className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm outline-none focus:border-primary"
          />
          <div className="flex items-center justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setShowAddForm(false)}>
              إلغاء
            </Button>
            <Button type="submit" size="sm">
              حفظ في الدفتر
            </Button>
          </div>
        </form>
      )}

      {/* Search & Filter + Flashcard Mode Switch */}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-border bg-card px-3">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحث في كلماتك المحفوظة..."
            className="h-full min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </label>

        <Button
          type="button"
          variant={flashcardMode ? "default" : "outline"}
          size="sm"
          disabled={filtered.length === 0}
          onClick={() => {
            setFlashcardMode((v) => !v);
            setCardFlipped(false);
            setCardIdx(0);
          }}
          className="h-10 gap-1.5 text-xs whitespace-nowrap"
        >
          <FlipHorizontal2 className="size-3.5" />
          <span>{flashcardMode ? "عرض القائمة" : "تدريب بالبطاقات"}</span>
        </Button>
      </div>

      <div
        role="tablist"
        aria-label="تصفية دفتر الكلمات"
        className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto rounded-xl border border-border bg-muted/60 p-1"
      >
        {(
          [
            { id: "all", label: "الكل" },
            { id: "learning", label: "قيد الحفظ" },
            { id: "mastered", label: "متقنة" },
            { id: "stories", label: "من القصص" },
          ] as Array<{ id: NotebookFilter; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={filter === tab.id}
            onClick={() => {
              setFilter(tab.id);
              setCardIdx(0);
              setCardFlipped(false);
            }}
            className={cn(
              "min-h-[34px] flex-1 whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold transition-colors",
              filter === tab.id
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-3xl border border-border bg-card px-6 py-12 text-center">
          <BookOpen className="mx-auto size-9 text-muted-foreground" />
          <h2 className="mt-3 text-base font-bold text-foreground">
            {entries.length === 0 ? "دفتر كلماتك فارغ بعد" : "لا توجد نتائج مطابقة"}
          </h2>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {entries.length === 0
              ? "اضغط على أي كلمة أثناء قراءة القصص واختر (حفظ في دفتري)، أو أضف كلمة بنفسك من الأعلى."
              : "جرّب البحث بكلمة أخرى أو عرض كل الكلمات."}
          </p>
          {entries.length === 0 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Button asChild size="sm" className="rounded-xl">
                <Link to="/stories">تصفح القصص</Link>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowAddForm(true)}
                className="rounded-xl"
              >
                أضف أول كلمة
              </Button>
            </div>
          )}
        </div>
      ) : flashcardMode && currentCard ? (
        /* Interactive Flip Flashcard Deck */
        <section className="mt-5 rounded-3xl border border-border bg-card p-6">
          <div className="flex items-center justify-between text-xs text-muted-foreground tabular-nums">
            <span>
              بطاقة {safeCardIdx + 1} من {filtered.length}
            </span>
            <span>{currentCard.mastered ? "متقنة ✓" : "اضغط لقلب البطاقة"}</span>
          </div>

          <button
            type="button"
            onClick={() => setCardFlipped((f) => !f)}
            className="mt-4 flex min-h-[190px] w-full flex-col items-center justify-center rounded-2xl border border-border/80 bg-muted/40 p-6 text-center transition hover:border-primary/40 active:scale-[0.99]"
          >
            {!cardFlipped ? (
              <>
                <p dir="ltr" className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                  {currentCard.word}
                </p>
                {currentCard.pron && (
                  <p className="mt-2 text-sm text-muted-foreground">{currentCard.pron}</p>
                )}
                <p className="mt-4 text-xs text-primary">اضغط لإظهار المعنى</p>
              </>
            ) : (
              <>
                <p className="text-xl font-bold text-foreground sm:text-2xl">
                  {currentCard.meaningAr}
                </p>
                {currentCard.noteAr && (
                  <p className="mt-2 text-sm text-muted-foreground">{currentCard.noteAr}</p>
                )}
                {currentCard.exampleEn && (
                  <p dir="ltr" className="mt-2 text-xs text-muted-foreground/90">
                    “{currentCard.exampleEn}”
                  </p>
                )}
              </>
            )}
          </button>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  playAudio(currentCard.word, {
                    lang: prefs.active,
                    key: `nb-card-${currentCard.id}`,
                  })
                }
                className="gap-1.5"
              >
                <Volume2 className="size-3.5" />
                <span>استمع</span>
              </Button>
              <Button
                type="button"
                variant={currentCard.mastered ? "default" : "outline"}
                size="sm"
                onClick={() => toggleNotebookMastered(currentCard.id)}
                className="gap-1.5"
              >
                <CheckCircle2 className="size-3.5" />
                <span>{currentCard.mastered ? "متقنة ✓" : "أتقنتها"}</span>
              </Button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={safeCardIdx === 0}
                onClick={() => {
                  setCardFlipped(false);
                  setCardIdx((i) => Math.max(0, i - 1));
                }}
              >
                <ChevronRight className="size-4" />
                <span>السابق</span>
              </Button>
              <Button
                type="button"
                variant="default"
                size="sm"
                disabled={safeCardIdx >= filtered.length - 1}
                onClick={() => {
                  setCardFlipped(false);
                  setCardIdx((i) => Math.min(filtered.length - 1, i + 1));
                }}
              >
                <span>التالي</span>
                <ChevronLeft className="size-4" />
              </Button>
            </div>
          </div>
        </section>
      ) : (
        /* Notebook List */
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {filtered.map((item) => {
            const isEditing = editingNoteId === item.id;
            return (
              <li key={item.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span dir="ltr" className="text-base font-bold text-foreground">
                        {item.word}
                      </span>
                      {item.pron && (
                        <span className="text-xs text-muted-foreground">({item.pron})</span>
                      )}
                      {item.sourceLabel && (
                        <span className="text-[11px] text-muted-foreground/80">
                          · {item.sourceLabel}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm font-medium text-foreground/90">{item.meaningAr}</p>
                    {item.exampleEn && (
                      <p dir="ltr" className="mt-1 text-xs text-muted-foreground">
                        {item.exampleEn}
                      </p>
                    )}

                    {isEditing ? (
                      <div className="mt-2 flex items-center gap-2">
                        <input
                          type="text"
                          value={editingNoteDraft}
                          onChange={(e) => setEditingNoteDraft(e.target.value)}
                          placeholder="اكتب ملاحظتك هنا..."
                          className="h-8 flex-1 rounded-lg border border-input bg-background px-2.5 text-xs outline-none focus:border-primary"
                        />
                        <Button
                          type="button"
                          size="sm"
                          className="h-8 text-xs"
                          onClick={() => {
                            updateNotebookNote(item.id, editingNoteDraft);
                            setEditingNoteId(null);
                            toast.success("تم حفظ الملاحظة");
                          }}
                        >
                          حفظ
                        </Button>
                      </div>
                    ) : item.noteAr ? (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(item.id);
                          setEditingNoteDraft(item.noteAr ?? "");
                        }}
                        className="mt-1.5 text-start text-xs text-primary/90 hover:underline"
                      >
                        ملاحظة: {item.noteAr}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingNoteId(item.id);
                          setEditingNoteDraft("");
                        }}
                        className="mt-1 text-[11px] text-muted-foreground hover:text-foreground"
                      >
                        + أضف ملاحظة
                      </button>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`استمع لكلمة ${item.word}`}
                      onClick={() =>
                        playAudio(item.word, {
                          lang: prefs.active,
                          key: `nb-item-${item.id}`,
                        })
                      }
                      className="size-8 rounded-full"
                    >
                      <Volume2 className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant={item.mastered ? "secondary" : "ghost"}
                      size="icon"
                      aria-label={item.mastered ? "إلغاء الإتقان" : "تحديد كمتقنة"}
                      onClick={() => toggleNotebookMastered(item.id)}
                      className={cn("size-8 rounded-full", item.mastered && "text-success")}
                    >
                      <CheckCircle2 className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`حذف ${item.word}`}
                      onClick={() => {
                        removeNotebookEntry(item.id);
                        toast("تمت إزالة الكلمة من الدفتر");
                      }}
                      className="size-8 rounded-full text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
