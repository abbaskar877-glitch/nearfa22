import { PathsHeroBanner } from "../components/PathsHeroBanner";
import { ReadingListeningShowcase } from "../components/ReadingListeningShowcase";

export function ReadingListeningPage() {
  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md space-y-4 px-4 pb-28 pt-3.5 sm:max-w-xl sm:px-5 md:max-w-2xl"
    >
      {/* Compact Dynamic Reading Hero (Cutout Robot 2: Reading Book) */}
      <PathsHeroBanner variant="reading" />

      <section aria-label="قراءة واستماع" className="space-y-3">
        <div className="px-0.5">
          <h2 className="font-display text-[17.5px] font-black leading-tight text-foreground">
            قراءة واستماع
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            المقاطع الكرتونية، القصص واستماع القصة، والبودكاست
          </p>
        </div>
        <ReadingListeningShowcase />
      </section>
    </main>
  );
}
