import { Link } from "react-router";
import { Construction, ArrowLeft, FlaskConical, Gamepad2, Pickaxe } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Shown when a game is disabled from the admin panel (siteSettings key:
 * game.enabled). Used by both the blockchain game and GENOVA LAB.
 * Route: /game/disabled (and rendered inline by gated game pages).
 */
export default function GameDisabled({
  variant = "compute",
  embedded = false,
  onBack,
}: {
  variant?: "compute" | "lab";
  embedded?: boolean;
  onBack?: () => void;
}) {
  const isLab = variant === "lab";
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-[#060b18] px-4 text-white",
        embedded
          ? "flex min-h-[420px] items-center justify-center rounded-3xl border border-teal-400/20"
          : "flex min-h-screen items-center justify-center",
      )}
    >
      {/* Ambient background */}
      <div className="pointer-events-none absolute inset-0">
        <div
          className={cn(
            "absolute inset-0",
            isLab
              ? "bg-[radial-gradient(circle_at_20%_20%,rgba(45,212,191,0.18),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(16,185,129,0.14),transparent_50%)]"
              : "bg-[radial-gradient(circle_at_20%_20%,rgba(56,189,248,0.14),transparent_45%),radial-gradient(circle_at_80%_70%,rgba(99,102,241,0.12),transparent_50%)]",
          )}
        />
        <div className="absolute inset-0 opacity-[0.05] [background-image:linear-gradient(rgba(255,255,255,0.6)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.6)_1px,transparent_1px)] [background-size:44px_44px]" />
      </div>

      <div className="relative w-full max-w-lg text-center">
        <div
          className={cn(
            "mx-auto mb-6 flex size-20 items-center justify-center rounded-3xl border shadow-lg",
            isLab
              ? "border-teal-400/30 bg-gradient-to-br from-teal-500/20 to-emerald-600/20 shadow-teal-900/30"
              : "border-sky-400/30 bg-gradient-to-br from-sky-500/20 to-indigo-600/20 shadow-sky-900/30",
          )}
        >
          <Construction className={cn("size-9", isLab ? "text-teal-300" : "text-sky-300")} />
        </div>

        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold",
            isLab
              ? "border-teal-400/30 bg-teal-500/10 text-teal-300"
              : "border-sky-400/30 bg-sky-500/10 text-sky-300",
          )}
        >
          {isLab ? <Gamepad2 className="size-3.5" /> : <Pickaxe className="size-3.5" />}
          {isLab ? "GENOVA LAB • بازی علوم زیستی" : "Genova Compute Game"}
        </span>

        <h1 className="mt-4 text-2xl font-black text-white sm:text-3xl">محیط در حال توسعه است</h1>
        <p className="mt-3 text-sm leading-7 text-slate-300/90">
          {isLab
            ? "محیط GENOVA LAB هنوز آماده نیست و به‌زودی در دسترس قرار می‌گیرد. تا آن زمان می‌توانید از آزمایشگاه مجازی ژنوا استفاده کنید."
            : "پروژه بازی بلاکچین ژنوا هم‌اکنون در دست توسعه است و به‌زودی در دسترس قرار می‌گیرد. می‌توانید تا آن زمان از آزمایشگاه مجازی ژنوا استفاده کنید."}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {embedded && onBack ? (
            <Button
              onClick={onBack}
              className="gap-2 rounded-full bg-gradient-to-l from-teal-500 to-emerald-600 text-white shadow-lg shadow-teal-900/40 hover:from-teal-400 hover:to-emerald-500"
            >
              بازگشت
              <ArrowLeft className="size-4" />
            </Button>
          ) : (
            <Button
              asChild
              className={cn(
                "gap-2 rounded-full text-white shadow-lg",
                isLab
                  ? "bg-gradient-to-l from-teal-500 to-emerald-600 shadow-teal-900/40 hover:from-teal-400 hover:to-emerald-500"
                  : "bg-gradient-to-l from-sky-500 to-blue-600 shadow-sky-900/40 hover:from-sky-400 hover:to-blue-500",
              )}
            >
              <Link to="/">
                بازگشت به صفحه اصلی
                <ArrowLeft className="size-4" />
              </Link>
            </Button>
          )}
          <Button
            asChild
            variant="outline"
            className="gap-2 rounded-full border-white/15 bg-white/5 text-white hover:bg-white/10 hover:text-white"
          >
            <Link to="/lab">
              <FlaskConical className="size-4" />
              آزمایشگاه مجازی ژنوا
            </Link>
          </Button>
        </div>

        <div className="mt-8 flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <FlaskConical className={cn("size-3.5", isLab ? "text-teal-400" : "text-violet-400")} />
          <span>{isLab ? "آزمایشگاهت را بساز، علم را کشف کن — به‌زودی" : "محاسبه کن، ماین کن، معامله کن — به‌زودی"}</span>
          {isLab ? <Gamepad2 className="size-3.5 text-emerald-400" /> : <Pickaxe className="size-3.5 text-sky-400" />}
        </div>
      </div>
    </div>
  );
}
