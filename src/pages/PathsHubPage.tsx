import { CosmicPathsShowcase } from "../components/CosmicPathsShowcase";
import { PathsHeroBanner } from "../components/PathsHeroBanner";
import { PathsSpecialtyPicker } from "../components/PathsSpecialtyPicker";

export function PathsHubPage() {
  return (
    <main
      dir="rtl"
      className="mx-auto min-h-screen max-w-md space-y-4 px-4 pb-28 pt-3.5 sm:max-w-xl sm:px-5 md:max-w-2xl"
    >
      {/* Compact Dynamic Greeting Hero (Cutout Robot 1: Greeting) */}
      <PathsHeroBanner variant="paths" />

      {/* Learning Paths Showcase */}
      <section aria-label="المسارات" className="space-y-3">
        <div className="px-0.5">
          <h2 className="font-display text-[17.5px] font-black leading-tight text-foreground">
            المسارات
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            اختر مسارك وتابع تقدّمك خطوة بخطوة
          </p>
        </div>
        <CosmicPathsShowcase />
      </section>

      {/* Bottom Persistent Specialty Selector */}
      <PathsSpecialtyPicker />
    </main>
  );
}
