import React from "react";
import { RotateCcw, ShieldAlert } from "lucide-react";
import { sanitizeUserFacingErrorAr } from "../lib/firebase";
import { clearAppCachesSafely, tryAutoReloadOnModuleError } from "../lib/lazyRetry";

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
      message: sanitizeUserFacingErrorAr(
        error,
        "حدث خطأ تقني مؤقت أثناء عرض الصفحة، ويمكنك المتابعة بأمان.",
      ),
    };
  }

  componentDidMount() {
    if (typeof window !== "undefined") {
      window.addEventListener("hashchange", this.handleRouteReset);
      window.addEventListener("popstate", this.handleRouteReset);
    }
  }

  componentWillUnmount() {
    if (typeof window !== "undefined") {
      window.removeEventListener("hashchange", this.handleRouteReset);
      window.removeEventListener("popstate", this.handleRouteReset);
    }
  }

  handleRouteReset = () => {
    if (this.state.hasError) {
      this.setState({ hasError: false, message: "" });
    }
  };

  componentDidCatch(error: Error) {
    console.error("App ErrorBoundary:", error);
    tryAutoReloadOnModuleError(error);
  }

  handleHardReload = () => {
    void clearAppCachesSafely().finally(() => {
      window.location.reload();
    });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="flex min-h-[100dvh] items-center justify-center bg-[#FAF6EE] px-5 text-center text-[#3B2518] dark:bg-black dark:text-[#F5F5F7]"
        >
          <div className="surface w-full max-w-sm rounded-3xl border border-[#9E6E46]/35 bg-[#F7F1E3] p-6 shadow-sm dark:border-white/10 dark:bg-[#111214]">
            <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#B43B3B]/15 text-[#B43B3B]">
              <ShieldAlert className="size-6" />
            </div>
            <h1 className="mt-4 text-lg font-bold">تعذّر عرض هذه الصفحة</h1>
            <p className="mt-1.5 text-xs leading-relaxed opacity-75">
              حصل خطأ تقني مؤقت. يمكنك إعادة تحميل الصفحة للمتابعة بأمان.
            </p>
            {this.state.message && (
              <pre
                dir="ltr"
                className="mt-3 max-h-28 overflow-auto rounded-xl bg-black/5 px-3 py-2 text-left text-[11px] leading-snug opacity-80 whitespace-pre-wrap break-words dark:bg-white/10"
              >
                {this.state.message}
              </pre>
            )}
            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={this.handleHardReload}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#4A3222] px-4 text-sm font-semibold text-[#FAF6EE] transition active:scale-[0.98] dark:bg-white dark:text-black"
              >
                <RotateCcw className="size-4" />
                <span>إعادة التحميل</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  window.location.hash = "#/";
                  this.setState({ hasError: false, message: "" });
                }}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-[#9E6E46]/35 px-4 text-sm font-semibold transition active:scale-[0.98]"
              >
                الرئيسية
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
