import { ArrowLeft, Send, Sparkles } from "lucide-react";

const CHANNEL_URL = "https://t.me/study_en04";

export function FatimaChannelBanner() {
  return (
    <a
      href={CHANNEL_URL}
      target="_blank"
      rel="noopener noreferrer"
      dir="rtl"
      aria-label="الانتقال إلى قناة الست فاطمة على تيليجرام"
      className="group relative mb-4 flex items-center justify-between gap-3 overflow-hidden rounded-[20px] border border-[#C99B63]/75 bg-[linear-gradient(135deg,#3A2416_0%,#4D311E_56%,#2E1C10_100%)] px-4 py-3.5 text-[#FAF3E6] shadow-[0_14px_28px_-16px_rgba(38,22,10,0.62),inset_0_1px_0_rgba(255,236,198,0.2)] transition duration-200 hover:-translate-y-0.5 hover:border-[#E5C185] active:scale-[0.99]"
    >
      {/* Subtle warm golden ambient highlight */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -start-10 size-28 rounded-full bg-[#E5B869]/18 blur-2xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-10 -end-6 size-24 rounded-full bg-[#C99B63]/16 blur-2xl"
      />

      <div className="relative z-10 flex min-w-0 items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl border border-[#F0CFA0]/45 bg-[linear-gradient(180deg,#F7E0AE_0%,#D9A249_100%)] text-[#2B170A] shadow-[0_6px_14px_-6px_rgba(0,0,0,0.45)]">
          <Send className="size-4.5 -translate-x-0.5" strokeWidth={2.2} />
        </span>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Sparkles className="size-3.5 shrink-0 text-[#F4D38B]" />
            <span className="truncate font-display text-[12px] font-extrabold text-[#F7DFA8]">
              هدف قناة الست فاطمة · 600 مشترك
            </span>
          </div>
          <p className="mt-0.5 text-[12px] font-bold leading-snug text-[#FFF8EB] sm:text-[13px]">
            إذا وصلت قناة الست فاطمة إلى 600 مشترك، سيتم إعطاؤكم أشكال ني ونا كاملات وليس فقط شكل واحد!
          </p>
        </div>
      </div>

      <span className="relative z-10 grid size-9 shrink-0 place-items-center rounded-full border border-[#F0CFA0]/55 bg-[#FAF3E6]/12 text-[#FBE4AE] transition duration-200 group-hover:-translate-x-1 group-hover:bg-[#F5D692] group-hover:text-[#2B170A]">
        <ArrowLeft className="size-4.5" strokeWidth={2.4} />
      </span>
    </a>
  );
}
