import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Camera,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import { Link } from "react-router-dom";
import { usePrefs } from "../lib/prefs";
import { prefetchRoute } from "../lib/routePrefetch";
import { cn, runWithViewTransition } from "../lib/utils";

interface SpotlightSlide {
  id: string;
  to: string;
  kicker: string;
  title: string;
  desc: string;
  cta: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}

const SPOTLIGHT_SLIDES: SpotlightSlide[] = [
  {
    id: "grammar-guide",
    to: "/grammar",
    kicker: "تعلّم القواعد ببساطة",
    title: "القواعد الشاملة والأزمنة",
    desc: "شرح مبسّط مع أمثلة صوتية وتطبيقات عملية من المستوى A1 حتى C2.",
    cta: "ابدأ القواعد",
    icon: Sparkles,
  },
  {
    id: "arab-school",
    to: "/school",
    kicker: "22 دولة عربية · جميع الصفوف",
    title: "المناهج الدراسية العربية",
    desc: "منهج بلدك وصفّك الدراسي مرتّب بالدروس والمفردات والتمارين.",
    cta: "اختر منهجك",
    icon: GraduationCap,
  },
  {
    id: "specialties-250",
    to: "/specialties",
    kicker: "أكثر من 250 تخصصاً",
    title: "التخصصات المهنية والأكاديمية",
    desc: "مصطلحات الطب، الهندسة، التقنية، والأعمال بدروس مركّزة لكل مجال.",
    cta: "تصفّح التخصصات",
    icon: Stethoscope,
  },
  {
    id: "vision-vocab",
    to: "/vision-vocab",
    kicker: "ذكاء بصري فوري",
    title: "عدسة الكاميرا والمفردات",
    desc: "صوّر أي غرض أمامك واستخرج كلماته وجمله ونطقه الصحيح بثوانٍ.",
    cta: "جرّب العدسة",
    icon: Camera,
  },
];

export function FeaturedSpotlightCard({ className }: { className?: string }) {
  const [prefs] = usePrefs();
  const isEnglish = prefs.active === "en" || prefs.active === "en-gb";
  const slides = isEnglish
    ? SPOTLIGHT_SLIDES
    : SPOTLIGHT_SLIDES.filter((s) => s.id !== "arab-school");

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartXRef = useRef<number | null>(null);

  const count = slides.length;
  const safeIndex = index % count;
  const active = slides[safeIndex];
  const Icon = active.icon;

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 5200);
    return () => window.clearInterval(id);
  }, [paused, count]);

  const goNext = () => runWithViewTransition(() => setIndex((prev) => (prev + 1) % count));
  const goPrev = () => runWithViewTransition(() => setIndex((prev) => (prev - 1 + count) % count));

  return (
    <section
      aria-label="أقوى مميزات التطبيق"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        setPaused(true);
        touchStartXRef.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const startX = touchStartXRef.current;
        const endX = e.changedTouches[0]?.clientX ?? null;
        if (startX !== null && endX !== null) {
          const diff = endX - startX;
          if (Math.abs(diff) > 36) {
            if (diff > 0) goPrev();
            else goNext();
          }
        }
        touchStartXRef.current = null;
        window.setTimeout(() => setPaused(false), 2500);
      }}
      className={cn("mt-5", className)}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 px-0.5">
        <div className="flex items-baseline gap-2">
          <h2 className="font-display text-[16px] font-extrabold tracking-tight text-foreground">
            أقوى مميزات التطبيق
          </h2>
          <span className="font-mono text-[10.5px] font-bold text-muted-foreground tabular-nums">
            0{safeIndex + 1}/0{count}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={goPrev}
            aria-label="الميزة السابقة"
            className="grid size-8 place-items-center rounded-full border-[1.5px] border-foreground bg-card text-foreground transition hover:bg-accent active:scale-95"
          >
            <ChevronRight className="size-3.5" strokeWidth={2.2} />
          </button>
          <button
            type="button"
            onClick={goNext}
            aria-label="الميزة التالية"
            className="grid size-8 place-items-center rounded-full border-[1.5px] border-foreground bg-card text-foreground transition hover:bg-accent active:scale-95"
          >
            <ChevronLeft className="size-3.5" strokeWidth={2.2} />
          </button>
        </div>
      </div>

      {/* Main Blobs-Framed Spotlight Card */}
      <div className="surface surface-interactive relative overflow-hidden rounded-[26px] transition-all duration-300">
        <Link
          key={active.id}
          to={active.to}
          onMouseEnter={() => prefetchRoute(active.to)}
          onTouchStart={() => prefetchRoute(active.to)}
          className="group flex items-center justify-between gap-3.5 p-4 text-right animate-rise sm:p-5"
        >
          {/* Copy Column */}
          <div className="min-w-0 flex-1">
            <span className="inline-block max-w-full truncate rounded-full border border-foreground bg-secondary px-2.5 py-0.5 text-[10.5px] font-extrabold text-foreground">
              {active.kicker}
            </span>
            <h3 className="font-display mt-2 truncate text-[17px] font-extrabold leading-snug text-foreground sm:text-[18.5px]">
              {active.title}
            </h3>
            <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">
              {active.desc}
            </p>

            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border-[1.5px] border-foreground bg-primary px-3.5 py-1.5 text-[12px] font-extrabold text-primary-foreground transition-transform duration-150 group-hover:-translate-x-0.5">
              <span>{active.cta}</span>
              <ArrowLeft className="size-3.5" strokeWidth={2.2} />
            </span>
          </div>

          {/* Right Visual Anchor */}
          <div className="grid size-[74px] shrink-0 place-items-center rounded-[20px] border-[1.5px] border-foreground bg-accent text-foreground transition-transform duration-200 group-hover:scale-[1.04]">
            <Icon className="size-8" strokeWidth={1.85} />
          </div>
        </Link>

        {/* Crisp Capsule Progress Bars */}
        <div
          role="tablist"
          aria-label="التبديل بين أقوى مميزات التطبيق"
          className="flex items-center gap-1.5 border-t border-foreground/12 px-4 py-2.5"
        >
          {slides.map((s, idx) => {
            const isCurr = idx === safeIndex;
            return (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={isCurr}
                aria-label={s.title}
                onClick={() => runWithViewTransition(() => setIndex(idx))}
                className="group flex h-4 flex-1 items-center"
              >
                <span
                  className={cn(
                    "block h-[4px] w-full rounded-full transition-all duration-300",
                    isCurr ? "bg-foreground" : "bg-foreground/15 group-hover:bg-foreground/35",
                  )}
                />
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
