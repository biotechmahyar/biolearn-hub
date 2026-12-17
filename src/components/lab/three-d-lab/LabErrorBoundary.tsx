import { Component, type ErrorInfo, type ReactNode } from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";

interface Props {
  children: ReactNode;
  compact?: boolean;
}

interface State {
  error: Error | null;
}

/**
 * Keeps a DOM / WebGL failure inside the 3D lab from crashing the whole page.
 * "try again" remounts the scene; "reload" does a full refresh as a last resort.
 */
export class LabErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[Lab3D] runtime error:", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div
        dir="rtl"
        className={
          this.props.compact
            ? "flex h-full w-full flex-col items-center justify-center gap-3 bg-slate-950 p-6 text-center text-white"
            : "flex min-h-[420px] w-full flex-col items-center justify-center gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center"
        }
      >
        <AlertTriangle className={this.props.compact ? "size-8 text-amber-400" : "size-8 text-amber-500"} />
        <p className={this.props.compact ? "text-[14px] font-extrabold" : "text-[14px] font-extrabold text-slate-800"}>
          محیط سه‌بعدی موقتاً متوقف شد
        </p>
        <p className={this.props.compact ? "max-w-md text-[11.5px] leading-6 text-white/65" : "max-w-md text-[11.5px] leading-6 text-slate-600"}>
          یکی از عناصر صفحه تغییر کرده بود و صحنه بسته شد. با دکمهٔ زیر دوباره باز می‌شود و پیشرفت آزمایش‌هایت پاک نمی‌شود.
        </p>
        <div className="mt-1 flex items-center gap-2">
          <button
            type="button"
            onClick={() => this.setState({ error: null })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-[12px] font-bold text-white transition-colors hover:bg-emerald-700"
          >
            <RotateCcw className="size-3.5" />
            تلاش دوباره
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className={
              this.props.compact
                ? "rounded-xl border border-white/20 bg-white/10 px-3.5 py-2 text-[12px] font-bold text-white hover:bg-white/20"
                : "rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-[12px] font-bold text-slate-600 hover:bg-slate-50"
            }
          >
            بارگذاری مجدد صفحه
          </button>
        </div>
      </div>
    );
  }
}
