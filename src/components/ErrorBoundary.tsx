import React from "react";
import { RotateCcw, ShieldAlert } from "lucide-react";
import { tryAutoReloadOnModuleError } from "../lib/lazyRetry";

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: "" };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || "حدث خطأ غير متوقع في التطبيق",
    };
  }

  componentDidCatch(error: Error) {
    console.error("App ErrorBoundary:", error);
    tryAutoReloadOnModuleError(error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="flex min-h-screen items-center justify-center bg-background px-5 text-center text-foreground"
        >
          <div className="surface w-full max-w-sm rounded-3xl p-6">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-destructive/15 text-destructive">
              <ShieldAlert className="size-6" />
            </div>
            <h1 className="mt-4 text-lg font-bold">تعذّر عرض هذه الصفحة</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              حصل خطأ تقني مؤقت. يمكنك إعادة تحميل الصفحة للمتابعة بأمان.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition active:scale-[0.98]"
            >
              <RotateCcw className="size-4" />
              <span>إعادة التحميل</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
