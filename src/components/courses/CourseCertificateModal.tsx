import { Award, Check, Copy, Download, Printer, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { escapeHtml, sanitizeFilename } from "../../lib/coursesSecurity";
import type { IssuedCertificate } from "../../lib/coursesSuperStore";

function formatDateAr(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString("ar-IQ", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  } catch {
    return new Date(ms).toISOString().slice(0, 10);
  }
}

export function CourseCertificateModal({
  certificate,
  onClose,
}: {
  certificate: IssuedCertificate;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopySerial = async () => {
    try {
      await navigator.clipboard.writeText(certificate.serial);
      setCopied(true);
      toast.success("تم نسخ رمز التحقق من الشهادة");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("تعذّر نسخ الرمز");
    }
  };

  const handleDownloadHtml = () => {
    const dateText = escapeHtml(formatDateAr(certificate.issuedAtMs));
    const safeCourseTitle = escapeHtml(certificate.courseTitle);
    const safeStudentName = escapeHtml(certificate.studentName);
    const safeInstructor = escapeHtml(certificate.instructor);
    const safeSerial = escapeHtml(certificate.serial);
    const safeQuizPercent =
      certificate.quizPercent !== undefined
        ? Math.max(0, Math.min(100, Math.round(Number(certificate.quizPercent) || 0)))
        : undefined;
    const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8" />
<title>شهادة إتمام - ${safeCourseTitle}</title>
<style>
  body { margin:0; padding:32px; background:#f6efe6; font-family: system-ui, -apple-system, sans-serif; color:#231914; }
  .sheet { max-width:860px; margin:0 auto; background:#fffdf9; border:8px double #b86a3d; border-radius:20px; padding:52px 48px; text-align:center; box-shadow:0 24px 60px rgba(35,25,20,0.12); }
  .brand { font-size:14px; font-weight:800; color:#b86a3d; letter-spacing:2px; }
  h1 { font-size:36px; margin:16px 0 8px; }
  .name { font-size:30px; font-weight:900; color:#231914; margin:20px 0 12px; border-bottom:2px solid #e5d8c8; display:inline-block; padding:0 28px 8px; }
  .course { font-size:22px; font-weight:800; color:#9e522b; margin:10px 0 24px; }
  .meta { display:flex; justify-content:space-between; margin-top:42px; padding-top:20px; border-top:1px solid #e5d8c8; font-size:13px; color:#6b5546; }
  .serial { font-family: monospace; font-weight:700; color:#231914; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="brand">أكاديمية نيرفا · شهادة إتمام معتمدة</div>
    <h1>شهادة إتمام واجتياز</h1>
    <p>تشهد منصة نيرفا التعليمية بأن المتعلّم</p>
    <div class="name">${safeStudentName}</div>
    <p>قد أتمّ بنجاح جميع متطلبات دورة</p>
    <div class="course">«${safeCourseTitle}»</div>
    ${safeQuizPercent !== undefined ? `<p>بتقدير اختبار: <strong>${safeQuizPercent}%</strong></p>` : ""}
    <div class="meta">
      <div>الأستاذ المشرف: <strong>${safeInstructor}</strong></div>
      <div>تاريخ الإصدار: <strong>${dateText}</strong></div>
      <div>رمز التحقق: <span class="serial">${safeSerial}</span></div>
    </div>
  </div>
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `certificate-${sanitizeFilename(certificate.serial, "nfa")}.html`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("تم تنزيل نسخة الشهادة");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="شهادة إتمام الدورة"
      dir="rtl"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#140E0A]/75 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl overflow-hidden rounded-[28px] border border-[#3E2C21] bg-[#FAF4EC] shadow-2xl dark:bg-[#1C140F]"
      >
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-[#E5D8C8] px-5 py-3.5 dark:border-[#34261E]">
          <div className="flex items-center gap-2 text-[#231914] dark:text-[#FAF4EC]">
            <Award className="size-5 text-[#B86A3D]" />
            <h2 className="font-display text-sm font-extrabold">شهادة إتمام الدورة</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الشهادة"
            className="grid size-9 place-items-center rounded-full text-muted-foreground transition hover:bg-black/5 dark:hover:bg-white/10"
          >
            <X className="size-4.5" />
          </button>
        </div>

        {/* Certificate Sheet */}
        <div className="p-4 sm:p-6">
          <div className="relative overflow-hidden rounded-3xl border-[6px] border-double border-[#B86A3D]/65 bg-[#FFFDF9] px-6 py-8 text-center text-[#231914] shadow-inner sm:px-10 sm:py-10">
            {/* Corner ornaments */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-10 size-32 rounded-full border border-[#B86A3D]/20"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -left-10 size-36 rounded-full border border-[#B86A3D]/20"
            />

            <p className="text-[11px] font-extrabold tracking-widest text-[#B86A3D]">
              أكاديمية نيرفا · شهادة رقمية موثّقة
            </p>

            <h3 className="mt-3 font-display text-2xl font-black text-[#231914] sm:text-3xl">
              شهادة إتمام واجتياز
            </h3>

            <p className="mt-4 text-xs text-[#6B5546] sm:text-sm">
              تشهد المنصة بكل فخر بأن المتعلّم
            </p>

            <div className="mt-2 inline-block border-b-2 border-[#E3D2BF] px-6 pb-1.5 font-display text-xl font-black text-[#1E140F] sm:text-2xl">
              {certificate.studentName}
            </div>

            <p className="mt-4 text-xs text-[#6B5546] sm:text-sm">
              قد أتمّ بنجاح جميع دروس ومتطلبات الدورة التدريبية
            </p>

            <p className="mt-1.5 font-display text-lg font-extrabold text-[#9E522B] sm:text-xl">
              «{certificate.courseTitle}»
            </p>

            {certificate.quizPercent !== undefined && (
              <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-[#3E766F]">
                <ShieldCheck className="size-4" />
                <span>أفضل درجة اختبار: {certificate.quizPercent}%</span>
              </p>
            )}

            {/* Signature & Wax Seal */}
            <div className="mt-8 grid grid-cols-3 items-end gap-3 border-t border-[#E9DCCD] pt-5 text-xs">
              <div className="text-right">
                <p className="text-[10.5px] text-[#7A6353]">الأستاذ المشرف</p>
                <p className="mt-1 font-display font-extrabold text-[#231914]">
                  {certificate.instructor}
                </p>
              </div>

              <div className="flex flex-col items-center justify-center">
                <svg viewBox="0 0 64 64" className="size-14 drop-shadow-sm" aria-hidden="true">
                  <circle cx="32" cy="32" r="27" fill="#B86A3D" />
                  <circle cx="32" cy="32" r="22" fill="none" stroke="#F6E5CE" strokeWidth="1.5" strokeDasharray="3 2" />
                  <path
                    d="M22 33l7 7 14-16"
                    fill="none"
                    stroke="#FFFDF9"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>

              <div className="text-left">
                <p className="text-[10.5px] text-[#7A6353]">تاريخ الإصدار</p>
                <p className="mt-1 font-bold text-[#231914] tabular-nums">
                  {formatDateAr(certificate.issuedAtMs)}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-[#6B5546]">
              <span>رمز التحقق:</span>
              <span dir="ltr" className="font-mono font-bold text-[#231914]">
                {certificate.serial}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex h-11 items-center gap-2 rounded-2xl bg-[#231914] px-5 text-xs font-extrabold text-[#FAF4EC] transition hover:opacity-95 active:scale-95 dark:bg-[#B86A3D] dark:text-white"
            >
              <Download className="size-4" />
              <span>تنزيل الشهادة</span>
            </button>
            <button
              type="button"
              onClick={handleCopySerial}
              className="inline-flex h-11 items-center gap-2 rounded-2xl border border-[#DFCFC0] bg-white px-4 text-xs font-extrabold text-[#231914] transition hover:bg-[#FAF4EC] active:scale-95 dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#FAF4EC]"
            >
              {copied ? <Check className="size-4 text-emerald-600" /> : <Copy className="size-4" />}
              <span>{copied ? "تم النسخ" : "نسخ رمز التحقق"}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-11 items-center gap-2 rounded-2xl border border-[#DFCFC0] bg-white px-4 text-xs font-extrabold text-[#231914] transition hover:bg-[#FAF4EC] active:scale-95 dark:border-[#3A2B22] dark:bg-[#231914] dark:text-[#FAF4EC]"
            >
              <Printer className="size-4" />
              <span>طباعة</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
