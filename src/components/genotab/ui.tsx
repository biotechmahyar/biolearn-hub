import { Award, House, Map, Play, Trophy, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { faNum } from "@/lib/format";

export type GenotabScreen = "home" | "path" | "leaderboard" | "badges" | "review";

/** Soft confetti used behind the hero / result surfaces. */
export function Confetti({ className }: { className?: string }) {
  const dots = [
    { x: 8, y: 18, c: "#FCD34D", r: 18, s: 6 },
    { x: 20, y: 64, c: "#6EE7B7", r: 45, s: 5 },
    { x: 31, y: 12, c: "#FFFFFF", r: 10, s: 4 },
    { x: 44, y: 78, c: "#7DD3FC", r: 70, s: 5 },
    { x: 57, y: 22, c: "#FDE68A", r: 30, s: 4 },
    { x: 68, y: 66, c: "#FFFFFF", r: 55, s: 6 },
    { x: 79, y: 16, c: "#A7F3D0", r: 25, s: 5 },
    { x: 90, y: 52, c: "#FBBF24", r: 60, s: 4 },
    { x: 12, y: 86, c: "#FFFFFF", r: 35, s: 3 },
    { x: 62, y: 90, c: "#6EE7B7", r: 15, s: 4 },
  ];
  return (
    <div className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)} aria-hidden>
      {dots.map((dot, index) => (
        <span
          key={index}
          className="absolute block rounded-[2px] opacity-60"
          style={{
            left: `${dot.x}%`,
            top: `${dot.y}%`,
            width: dot.s,
            height: dot.s * 1.6,
            background: dot.c,
            transform: `rotate(${dot.r}deg)`,
          }}
        />
      ))}
    </div>
  );
}

/** Lightning + number, used for every XP figure. */
export function XpAmount({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 font-extrabold tabular-nums", className)}>
      <Zap className="size-3.5 fill-amber-400 text-amber-400" />
      {faNum(value)} XP
    </span>
  );
}

export function Progress({
  value,
  className,
  tone = "green",
}: {
  value: number;
  className?: string;
  tone?: "green" | "white" | "amber";
}) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cn(
        "h-2 w-full overflow-hidden rounded-full",
        tone === "white" ? "bg-white/20" : "bg-white/10",
        className,
      )}
    >
      <div
        className={cn(
          "h-full rounded-full transition-all duration-500",
          tone === "white"
            ? "bg-white"
            : tone === "amber"
              ? "bg-gradient-to-l from-amber-300 to-orange-400"
              : "bg-gradient-to-l from-emerald-300 to-teal-400",
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

const NAV_ITEMS: { id: GenotabScreen | "resume"; label: string; icon: typeof House }[] = [
  { id: "home", label: "خانه", icon: House },
  { id: "path", label: "مسیر", icon: Map },
  { id: "resume", label: "ادامه", icon: Play },
  { id: "leaderboard", label: "جدول", icon: Trophy },
  { id: "badges", label: "نشان‌ها", icon: Award },
];

/** Floating dark dock with an elevated gold active tab, matching GENOVA LAB. */
export function BottomNav({
  active,
  onNavigate,
  onResume,
  resumeDisabled,
}: {
  active: GenotabScreen;
  onNavigate: (screen: GenotabScreen) => void;
  onResume: () => void;
  resumeDisabled?: boolean;
}) {
  return (
    <nav
      className="absolute bottom-0 left-1/2 z-40 w-full max-w-[520px] -translate-x-1/2 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      aria-label="منوی ژن‌آموز"
    >
      <div className="relative rounded-[30px] border border-white/10 bg-[var(--gt-panel)] px-1.5 pb-2 pt-2 shadow-[0_28px_60px_-14px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.10)] backdrop-blur-2xl">
        <span className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-l from-transparent via-amber-300/60 to-transparent" />
        <div className="flex items-end justify-between gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            if (item.id === "resume") {
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={onResume}
                  disabled={resumeDisabled}
                  className="group flex min-w-0 flex-1 flex-col items-center gap-1 pb-0.5 disabled:cursor-not-allowed disabled:opacity-50"
                  title={item.label}
                >
                  <span className="relative -mt-7 flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 text-[#241503] shadow-[0_16px_34px_-8px_rgba(251,191,36,0.85)] ring-4 ring-[#081714] transition-transform group-hover:scale-105 group-active:scale-95">
                    <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-amber-100/70" />
                    <Play className="size-6 fill-[#241503]" />
                  </span>
                  <span className="text-[9px] font-black text-amber-200/90">{item.label}</span>
                </button>
              );
            }
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id as GenotabScreen)}
                className="group relative flex min-w-0 flex-1 flex-col items-center gap-1 rounded-2xl pb-0.5 pt-1"
                aria-current={isActive ? "page" : undefined}
              >
                {isActive && (
                  <span className="pointer-events-none absolute -top-5 size-16 rounded-full bg-amber-400/25 blur-2xl" />
                )}
                <span
                  className={cn(
                    "relative flex size-10 items-center justify-center rounded-2xl transition-all duration-300",
                    isActive
                      ? "-translate-y-3 border border-amber-100/60 bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 text-[#241503] shadow-[0_12px_28px_-8px_rgba(251,191,36,0.8)]"
                      : "bg-white/[0.045] text-white/55 group-hover:bg-white/[0.09] group-hover:text-white/85",
                  )}
                >
                  <Icon className={isActive ? "size-[20px]" : "size-[18px]"} strokeWidth={isActive ? 2.6 : 2.1} />
                </span>
                <span
                  className={cn(
                    "text-[9px] font-bold transition-colors",
                    isActive ? "text-amber-100" : "text-white/45 group-hover:text-white/70",
                  )}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

/** Dark glass topic tile. */
export function TopicTile({
  title,
  caption,
  icon,
  tint,
  locked,
  onClick,
}: {
  title: string;
  caption: string;
  icon: string;
  tint: "emerald" | "sky" | "violet" | "amber" | "rose" | "teal";
  locked?: boolean;
  onClick: () => void;
}) {
  const tints: Record<string, string> = {
    emerald: "bg-emerald-400/15 text-emerald-300",
    sky: "bg-sky-400/15 text-sky-300",
    violet: "bg-violet-400/15 text-violet-300",
    amber: "bg-amber-400/15 text-amber-300",
    rose: "bg-rose-400/15 text-rose-300",
    teal: "bg-teal-400/15 text-teal-300",
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group flex cursor-pointer flex-col items-start gap-1.5 rounded-2xl border border-white/[0.08] bg-white/[0.04] p-3 text-right backdrop-blur transition-all hover:-translate-y-0.5 hover:border-amber-300/25 hover:bg-white/[0.07]",
        locked && "opacity-55",
      )}
    >
      <span className={cn("flex size-9 items-center justify-center rounded-xl text-base", tints[tint])}>{icon}</span>
      <span className="text-[11.5px] font-extrabold leading-5 text-white/90">{title}</span>
      <span className="text-[9.5px] font-semibold text-white/40">{caption}</span>
    </button>
  );
}
