/**
 * BotApp — the bot-only app (ژن‌آموز + GENOVA LAB) opened from the Beta
 * Telegram bot.
 *
 * This is intentionally NOT a copy of the Genova website:
 *   • no site home, no site address, no registration screen
 *   • the user is signed in with the Telegram initData signed by the Beta bot
 *     (`beta_miniapp` provider) and gets an app-only profile automatically
 *   • a compact header switches between ژن‌آموز and GENOVA LAB; each app keeps
 *     its own bottom dock for moving between its screens
 */
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { Dna, FlaskConical, GraduationCap, Loader2, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import { getMiniAppInitData, getPlatform } from "@/lib/miniApp/platform";
import GenotabPage from "@/pages/Genotab";
import { GenovaLabGame } from "@/components/genova-lab/GenovaLabGame";

type BotTab = "genotab" | "lab";

function initialTab(): BotTab {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "lab") return "lab";
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    if (hash.get("tab") === "lab") return "lab";
  } catch {
    /* ignore */
  }
  return "genotab";
}

export default function BotApp() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { signIn } = useAuthActions();
  const [tab, setTab] = useState<BotTab>(initialTab);
  const [hasInitData, setHasInitData] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const triedRef = useRef(false);

  useEffect(() => {
    getPlatform().ready();
    setHasInitData(Boolean(getMiniAppInitData()));
  }, []);

  // Sign in with the Beta bot initData (creates the bot-only profile on first launch).
  useEffect(() => {
    if (hasInitData === null || !hasInitData || triedRef.current) return;
    const initData = getMiniAppInitData();
    if (!initData || !initData.includes("hash=")) {
      setHasInitData(false);
      return;
    }
    triedRef.current = true;
    signIn("beta_miniapp", { initData } as never).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "ورود از طریق ربات ناموفق بود.");
    });
  }, [hasInitData, signIn]);

  // Native back button: closing the app is handled by the messenger.
  useEffect(() => {
    const platform = getPlatform();
    platform.showBackButton(false);
  }, []);

  if (error) {
    return (
      <Shell>
        <div className="mx-auto flex max-w-sm flex-col items-center gap-3 rounded-[28px] border border-white/10 bg-white/[0.045] p-6 text-center">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-rose-400/15 text-rose-300">
            <ShieldAlert className="size-7" />
          </span>
          <p className="text-sm font-black text-white">ورود انجام نشد</p>
          <p className="text-xs leading-6 text-white/55">{error}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-1 rounded-full border border-amber-200/50 bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 px-5 py-2 text-xs font-black text-[#241503]"
          >
            تلاش دوباره
          </button>
        </div>
      </Shell>
    );
  }

  if (!isAuthenticated || isLoading) {
    if (hasInitData === false) {
      return (
        <Shell>
          <div className="mx-auto flex max-w-sm flex-col items-center gap-3 rounded-[28px] border border-white/10 bg-white/[0.045] p-6 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 via-teal-500 to-emerald-700 text-[#03211b]">
              <Dna className="size-7" />
            </span>
            <p className="text-sm font-black text-white">ویژهٔ ربات ژنوا</p>
            <p className="text-xs leading-6 text-white/55">
              ژن‌آموز و بازی آزمایشگاه از داخل ربات تلگرام ژنوا باز می‌شوند. دکمهٔ «ژن‌آموز» یا «آزمایشگاه» را در ربات بزن.
            </p>
          </div>
        </Shell>
      );
    }
    return (
      <Shell>
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="relative flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-300 via-teal-500 to-emerald-700 text-[#04201a] shadow-[0_18px_45px_-12px_rgba(45,212,191,0.65)]">
            <Dna className="size-8 animate-pulse" />
            <span className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/30" />
          </span>
          <p className="text-sm font-black text-white">در حال ورود با حساب تلگرام…</p>
          <Loader2 className="size-5 animate-spin text-amber-300" />
        </div>
      </Shell>
    );
  }

  const name = (user?.name ?? "").trim() || "دانشجوی ژنوا";

  return (
    <div
      className="gl-app dark relative isolate flex h-screen flex-col overflow-hidden bg-[#06110f] text-white"
      style={{ height: "100dvh" }}
      dir="rtl"
    >
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#071612] via-[#06110f] to-[#040c0a]" />
        <div className="absolute -top-40 right-1/4 size-[520px] rounded-full bg-emerald-500/20 blur-[150px]" />
        <div className="absolute -bottom-44 -left-24 size-[460px] rounded-full bg-amber-500/[0.12] blur-[150px]" />
      </div>

      {/* Compact header with the app switcher (no site link, no site home). */}
      <header className="relative z-30 flex shrink-0 items-center gap-2 border-b border-white/[0.07] bg-[#061310]/85 px-3 py-2.5 backdrop-blur-xl">
        <span className="relative flex size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 via-teal-500 to-emerald-700 text-[#03211b] shadow-[0_8px_22px_-6px_rgba(45,212,191,0.7)]">
          <Dna className="size-4" />
          <span className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/30" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[12.5px] font-black leading-4">ژنوا</p>
          <p className="truncate text-[9.5px] leading-4 text-white/45">{name}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1" role="tablist" aria-label="جابه‌جایی بین ژن‌آموز و آزمایشگاه">
          {(
            [
              { id: "genotab", label: "ژن‌آموز", icon: GraduationCap },
              { id: "lab", label: "آزمایشگاه", icon: FlaskConical },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[10.5px] font-extrabold transition-all",
                  active
                    ? "bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 text-[#241503] shadow-[0_10px_24px_-8px_rgba(251,191,36,0.75)]"
                    : "text-white/60 hover:text-white",
                )}
              >
                <Icon className="size-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* App content — each app keeps its own bottom dock. */}
      <div className="relative z-10 flex min-h-0 flex-1 flex-col overflow-hidden">
        {tab === "genotab" ? (
          <GenotabPage key="genotab" embedded />
        ) : (
          <GenovaLabGame key="lab" embedded fill />
        )}
      </div>
    </div>
  );
}

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="gl-app dark relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-[#06110f] px-4 text-white" dir="rtl">
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-[#071612] via-[#06110f] to-[#040c0a]" />
        <div className="absolute -top-40 right-1/4 size-[520px] rounded-full bg-emerald-500/20 blur-[150px]" />
        <div className="absolute -bottom-44 -left-24 size-[460px] rounded-full bg-amber-500/[0.12] blur-[150px]" />
      </div>
      <div className="relative z-10 w-full">{children}</div>
    </div>
  );
}
