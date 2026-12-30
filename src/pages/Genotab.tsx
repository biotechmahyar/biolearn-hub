import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  Dna,
  Flame,
  GraduationCap,
  Loader2,
  Lock,
  Palette,
  Play,
  Sparkles,
  Star,
  Target,
  Trophy,
  X,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { faNum } from "@/lib/format";
import { LessonPlayer } from "@/components/genotab/LessonPlayer";
import { ExamPlayer } from "@/components/genotab/ExamPlayer";
import { BadgeStrip, BadgesScreen, LeaderboardPreview, LeaderboardScreen, ProgressChart, ReviewPanel } from "@/components/genotab/GenotabPanels";
import { BottomNav, Confetti, Progress, TopicTile, type GenotabScreen } from "@/components/genotab/ui";
import { GENOTAB_THEMES, useGenotabTheme } from "@/lib/genotabTheme";

type Route =
  | { kind: "screen"; screen: GenotabScreen }
  | { kind: "lesson"; id: string }
  | { kind: "exam"; examKind: "chapter" | "course"; chapterId?: string; courseSlug: string };

const LEVEL_LABELS: Record<string, string> = {
  beginner: "مقدماتی",
  intermediate: "میانی",
  advanced: "پیشرفته",
  mixed: "مقدماتی تا پیشرفته",
};

const CHAPTER_ICONS = ["🔬", "🧫", "🧬", "🌀"];
const CHAPTER_TINTS = ["emerald", "sky", "violet", "teal"] as const;

/** Per-subject look: emoji, gradient tile, and course banner gradient. */
const SUBJECT_STYLE: Record<string, { emoji: string; grad: string; banner: string; glow: string }> = {
  cell: { emoji: "🧫", grad: "from-emerald-400 to-emerald-600", banner: "from-[#16B364] via-[#119C55] to-[#0B7A43]", glow: "shadow-emerald-500/30" },
  dna: { emoji: "🧬", grad: "from-sky-400 to-blue-600", banner: "from-[#38BDF8] via-[#0E8FDB] to-[#0B5FA8]", glow: "shadow-sky-500/30" },
  chromosome: { emoji: "🧬", grad: "from-violet-400 to-purple-600", banner: "from-[#A78BFA] via-[#7C3AED] to-[#5B21B6]", glow: "shadow-violet-500/30" },
  molecule: { emoji: "⚗️", grad: "from-amber-400 to-orange-500", banner: "from-[#FBBF24] via-[#F59E0B] to-[#B45309]", glow: "shadow-amber-500/30" },
  microbe: { emoji: "🦠", grad: "from-teal-400 to-teal-600", banner: "from-[#2DD4BF] via-[#0D9488] to-[#115E59]", glow: "shadow-teal-500/30" },
  shield: { emoji: "🛡️", grad: "from-rose-400 to-rose-600", banner: "from-[#FB7185] via-[#E11D48] to-[#9F1239]", glow: "shadow-rose-500/30" },
  virus: { emoji: "🦠", grad: "from-fuchsia-400 to-pink-600", banner: "from-[#E879F9] via-[#C026D3] to-[#86198F]", glow: "shadow-fuchsia-500/30" },
  flask: { emoji: "🧪", grad: "from-lime-400 to-green-600", banner: "from-[#A3E635] via-[#65A30D] to-[#3F6212]", glow: "shadow-lime-500/30" },
  laptop: { emoji: "💻", grad: "from-indigo-400 to-indigo-600", banner: "from-[#818CF8] via-[#4F46E5] to-[#312E81]", glow: "shadow-indigo-500/30" },
};
const styleOf = (icon: string) => SUBJECT_STYLE[icon] ?? SUBJECT_STYLE.dna;

/** Zigzag offsets (px) that give the path its S curve. Scaled down on phones in CSS. */
const OFFSETS = [0, 46, 66, 40, -6, -46, -66, -40, 6, 44];

function GlowBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <div
        className="absolute inset-0"
        style={{ background: "linear-gradient(to bottom, var(--gt-bg), var(--gt-bg2))" }}
      />
      <div
        className="absolute -top-40 right-1/4 size-[540px] rounded-full blur-[150px]"
        style={{ backgroundColor: "var(--gt-glow1)" }}
      />
      <div
        className="absolute -bottom-44 -left-24 size-[480px] rounded-full blur-[150px]"
        style={{ backgroundColor: "var(--gt-glow2)" }}
      />
      <div
        className="absolute left-1/2 top-1/3 size-[420px] -translate-x-1/2 rounded-full blur-[150px]"
        style={{ backgroundColor: "var(--gt-glow3)" }}
      />
      <div
        className="absolute inset-0 opacity-[0.055]"
        style={{
          backgroundImage: "radial-gradient(rgba(255,255,255,0.85) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
        }}
      />
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-l from-transparent via-white/25 to-transparent" />
    </div>
  );
}

function LoadingShell({ embedded, label }: { embedded?: boolean; label: string }) {
  return (
    <div
      className={cn(
        "gt-app dark relative isolate flex flex-col items-center justify-center gap-3 overflow-hidden bg-[var(--gt-bg)] px-4 text-center text-white",
        embedded ? "h-full min-h-[320px] rounded-3xl border border-white/10" : "min-h-dvh",
      )}
    >
      <GlowBackdrop />
      <span className="relative z-10 flex size-16 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-300 via-teal-500 to-emerald-700 text-[#04201a] shadow-[0_18px_45px_-12px_rgba(45,212,191,0.65)]">
        <Dna className="size-8 animate-pulse" />
        <span className="absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/30" />
      </span>
      <p className="relative z-10 text-sm font-black">{label}</p>
      <p className="relative z-10 text-xs text-white/45">در حال آماده‌سازی ژن‌آموز…</p>
    </div>
  );
}

export default function GenotabPage({ embedded = false, onExit }: { embedded?: boolean; onExit?: () => void } = {}) {
  const [route, setRoute] = useState<Route>({ kind: "screen", screen: "home" });
  const theme = useGenotabTheme((s) => s.theme);
  const setTheme = useGenotabTheme((s) => s.setTheme);
  const [themeOpen, setThemeOpen] = useState(false);
  const [courseSlug, setCourseSlug] = useState<string>(() => {
    try {
      return localStorage.getItem("genotab-course") || "cell-biology-intro";
    } catch {
      return "cell-biology-intro";
    }
  });
  const home = useQuery(api.genotabLearning.home);
  const path = useQuery(api.genotabLearning.coursePath, { courseSlug });
  const mainRef = useRef<HTMLElement | null>(null);

  // Every screen starts at its top (the content area keeps its own scroll).
  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [route]);

  const go = (screen: GenotabScreen) => setRoute({ kind: "screen", screen });
  const openLesson = (id: string) => setRoute({ kind: "lesson", id });
  const selectCourse = (slug: string) => {
    setCourseSlug(slug);
    try {
      localStorage.setItem("genotab-course", slug);
    } catch {
      /* storage may be blocked */
    }
  };

  if (route.kind === "lesson") {
    return <LessonPlayer key={route.id} lessonId={route.id} embedded={embedded} onExit={() => go("path")} onOpenLesson={openLesson} />;
  }
  if (route.kind === "exam") {
    return <ExamPlayer kind={route.examKind} chapterId={route.chapterId} courseSlug={route.courseSlug} embedded={embedded} onExit={() => go("path")} />;
  }

  if (home === undefined) {
    return <LoadingShell embedded={embedded} label="ژن‌آموز" />;
  }

  const stats = home.stats;
  const screen = route.screen;
  const courses = home.courses;
  const currentCourse = courses.find((c) => c.slug === courseSlug) ?? courses[0];
  const currentStyle = styleOf(currentCourse.icon);
  const nextLessonId = currentCourse.nextLessonId;
  const heroTitle = nextLessonId ? (currentCourse.nextLessonTitle ?? "قدم بعدی تو") : "همهٔ ۲۰ درس این موضوع کامل شد!";
  const goalPercent = Math.min(100, Math.round((stats.todayXp / Math.max(1, stats.dailyGoal)) * 100));
  const totalDone = courses.reduce((sum, c) => sum + c.done, 0);
  const totalLessons = courses.reduce((sum, c) => sum + c.total, 0);
  const displayName = (home.userName ?? "").trim();

  const resume = () => {
    if (nextLessonId) openLesson(nextLessonId);
    else toast.info("این دوره کامل شده است؛ می‌توانی درس‌ها را مرور کنی یا موضوع دیگری را شروع کنی.");
  };

  return (
    <div
      className={cn(
        "gt-app dark relative isolate flex flex-col overflow-hidden bg-[var(--gt-bg)] text-white",
        embedded ? "absolute inset-0" : "h-screen",
      )}
      style={embedded ? { height: "auto" } : { height: "100dvh" }}
      dir="rtl"
    >
      <GlowBackdrop />

      {/* ── Top bar ─────────────────────────────────────────────────────── */}
      <header className="relative z-30 flex shrink-0 items-center gap-2 border-b border-white/[0.07] bg-[var(--gt-header)] px-3 py-2.5 backdrop-blur-xl sm:px-5">
        {screen !== "home" ? (
          <button
            type="button"
            onClick={() => go("home")}
            className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-white/75 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="بازگشت به خانهٔ ژن‌آموز"
          >
            <ArrowRight className="size-4" />
          </button>
        ) : embedded ? (
          onExit ? (
            <button
              type="button"
              onClick={onExit}
              className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-white/75 transition-colors hover:bg-white/10 hover:text-white"
              aria-label="بازگشت"
            >
              <ArrowRight className="size-4" />
            </button>
          ) : (
            <span className="relative flex size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 via-teal-500 to-emerald-700 text-[#03211b] shadow-[0_8px_22px_-6px_rgba(45,212,191,0.7)]">
              <Dna className="size-4" />
              <span className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/30" />
            </span>
          )
        ) : (
          <Link
            to="/dashboard?tab=academyPath"
            className="flex size-9 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] text-white/70 transition-colors hover:bg-white/10 hover:text-amber-200"
            title="بازگشت به مسیر آکادمی"
            aria-label="بازگشت به مسیر آکادمی"
          >
            <ArrowRight className="size-4" />
          </Link>
        )}

        <span className="relative hidden size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-300 via-teal-500 to-emerald-700 text-[#03211b] shadow-[0_8px_22px_-6px_rgba(45,212,191,0.7)] sm:flex">
          <Dna className="size-4" />
          <span className="absolute inset-0 rounded-2xl ring-1 ring-inset ring-white/30" />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-black leading-4">ژن‌آموز</p>
          <p className="truncate text-[10px] leading-4 text-white/45">
            {currentStyle.emoji} {currentCourse.titleFa} · {currentCourse.titleEn}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setThemeOpen(true)}
            title="تنظیمات تم"
            aria-label="تنظیمات تم"
            className="inline-flex size-8 items-center justify-center rounded-full border border-white/10 bg-white/[0.05] text-white/70 transition-colors hover:bg-white/10 hover:text-amber-200"
          >
            <Palette className="size-3.5" />
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-1.5 text-[11px] font-black text-amber-200">
            <Zap className="size-3.5 fill-amber-300 text-amber-300" />
            {faNum(stats.totalXp)}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-300/20 bg-orange-400/10 px-2.5 py-1.5 text-[11px] font-black text-orange-200">
            <Flame className="size-3.5 fill-orange-400 text-orange-400" />
            {faNum(stats.streak)}
          </span>
        </div>
      </header>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      <main
        ref={mainRef}
        className="gt-scroll relative z-10 min-h-0 flex-1 touch-pan-y overflow-y-auto overflow-x-hidden overscroll-contain"
        style={{ WebkitOverflowScrolling: "touch", touchAction: "pan-y", overflowY: "auto", minHeight: 0 }}
      >
        <div className="mx-auto w-full max-w-5xl px-4 pb-36 pt-4 sm:px-6">
          {screen === "home" ? (
            <div className="space-y-5">
              {/* Greeting */}
              <div className="flex items-end justify-between gap-3 px-0.5">
                <div>
                  <p className="text-[10px] font-bold tracking-wide text-amber-300/80">مسیر یادگیری تعاملی زیست‌شناسی</p>
                  <h1 className="mt-0.5 text-[18px] font-black leading-8 sm:text-[21px]">
                    {displayName ? `سلام ${displayName} 👋` : "به ژن‌آموز خوش آمدی 👋"}
                  </h1>
                  <p className="mt-0.5 text-[11px] text-white/50">هر روز یک قدم کوچک؛ زیست‌شناسی را بازی‌وار یاد بگیر.</p>
                </div>
              </div>

              {/* Hero / resume */}
              <section
                className="relative overflow-hidden rounded-[30px] border border-white/10 p-4 shadow-[0_30px_60px_-32px_rgba(0,0,0,0.95)] sm:p-5"
                style={{ background: "linear-gradient(135deg, rgba(18,183,106,0.30) 0%, rgba(8,30,25,0.92) 48%, rgba(251,191,36,0.16) 100%)" }}
              >
                <span className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-l from-transparent via-white/40 to-transparent" />
                <Confetti className="opacity-50" />
                <span className="genotab-float pointer-events-none absolute -left-2 bottom-2 text-7xl opacity-[0.13] sm:text-8xl">{currentStyle.emoji}</span>
                <div className="relative grid gap-5 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/20 px-2.5 py-1 text-[10px] font-extrabold text-white/90 backdrop-blur">
                        <span className="text-[12px]">{currentStyle.emoji}</span>
                        {currentCourse.titleFa}
                      </span>
                      <span className="rounded-full border border-amber-300/25 bg-amber-400/10 px-2.5 py-1 text-[10px] font-extrabold text-amber-200">
                        {nextLessonId ? "قدم بعدی تو" : "دوره کامل شد"}
                      </span>
                    </div>
                    <h2 className="mt-2.5 text-[18px] font-black leading-8 text-white sm:text-[22px]">{heroTitle}</h2>
                    <p className="mt-1 text-[11px] font-semibold text-white/60">
                      {faNum(currentCourse.done)} از {faNum(currentCourse.total)} درس این موضوع · {faNum(totalDone)} از {faNum(totalLessons)} درس کل ژن‌آموز
                    </p>

                    <div className="mt-3">
                      <div className="mb-1.5 flex items-center justify-between text-[10px] font-bold text-white/70">
                        <span>پیشرفت دوره</span>
                        <span className="text-amber-200">{faNum(currentCourse.percent)}٪</span>
                      </div>
                      <Progress value={currentCourse.percent} tone="white" className="h-2" />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={resume}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-200/50 bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 px-5 py-2.5 text-[12px] font-black text-[#241503] shadow-[0_16px_36px_-12px_rgba(251,191,36,0.8)] transition-transform hover:-translate-y-0.5 active:scale-95"
                      >
                        <Play className="size-4 fill-[#241503]" />
                        {currentCourse.done === 0 ? "شروع یادگیری" : "ادامه"}
                      </button>
                      <button
                        type="button"
                        onClick={() => go("path")}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 py-2.5 text-[11px] font-extrabold text-white/90 backdrop-blur transition-colors hover:border-emerald-300/40 hover:bg-emerald-400/10"
                      >
                        <Trophy className="size-3.5 text-emerald-300" />
                        مسیر کامل
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 lg:grid-cols-1">
                    {[
                      { label: "امتیاز کل", value: `${faNum(stats.totalXp)} XP`, icon: Zap, tone: "text-amber-300" },
                      { label: "روزهای پیوسته", value: `${faNum(stats.streak)} روز`, icon: Flame, tone: "text-orange-300" },
                      { label: "هدف امروز", value: `${faNum(goalPercent)}٪`, icon: Target, tone: "text-emerald-300" },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="flex flex-col items-start gap-2 rounded-2xl border border-white/10 bg-[#05130f]/60 px-3 py-3 backdrop-blur lg:flex-row lg:items-center"
                      >
                        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/[0.06]">
                          <item.icon className={cn("size-4", item.tone)} />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-black leading-5 text-white">{item.value}</p>
                          <p className="truncate text-[9.5px] text-white/45">{item.label}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>

              {/* Subject hub */}
              <section>
                <div className="mb-2.5 flex items-end justify-between px-0.5">
                  <div>
                    <h2 className="text-[14px] font-black text-white">موضوع‌های ژن‌آموز</h2>
                    <p className="mt-0.5 text-[10px] font-semibold text-white/45">۹ موضوع · هر موضوع ۲۰ درس با تصویر، تمرین و آزمون</p>
                  </div>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {courses.map((course, index) => {
                    const style = styleOf(course.icon);
                    const active = course.slug === currentCourse.slug;
                    return (
                      <button
                        key={course.slug}
                        type="button"
                        onClick={() => {
                          selectCourse(course.slug);
                          go("path");
                        }}
                        className={cn(
                          "genotab-pop group relative flex cursor-pointer flex-col overflow-hidden rounded-[24px] border p-3.5 text-right transition-all hover:-translate-y-0.5",
                          active
                            ? "border-amber-300/35 bg-white/[0.075] shadow-[0_18px_40px_-26px_rgba(251,191,36,0.55)]"
                            : "border-white/[0.08] bg-white/[0.04] hover:border-white/20 hover:bg-white/[0.06]",
                        )}
                        style={{ animationDelay: `${index * 40}ms` }}
                      >
                        <div className={cn("pointer-events-none absolute -left-8 -top-10 size-28 rounded-full bg-gradient-to-b opacity-20 blur-2xl", style.grad)} />
                        <div className="relative flex items-start gap-2.5">
                          <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-[22px] text-white shadow-lg", style.grad, style.glow)}>
                            {style.emoji}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12.5px] font-extrabold text-white">{course.titleFa}</p>
                            <p className="truncate text-[8.5px] font-semibold uppercase tracking-wide text-white/40">{course.titleEn}</p>
                          </div>
                          {active ? (
                            <span className="shrink-0 rounded-full border border-amber-300/30 bg-amber-400/10 px-2 py-0.5 text-[8.5px] font-extrabold text-amber-200">
                              در حال یادگیری
                            </span>
                          ) : null}
                        </div>
                        <p className="relative mt-2 line-clamp-2 min-h-8 text-[10px] font-semibold leading-4 text-white/50">{course.description}</p>
                        <div className="relative mt-2.5 flex items-center gap-2">
                          <Progress value={course.percent} className="h-1.5 flex-1" />
                          <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[9px] font-extrabold text-white/70">
                            {faNum(course.done)}/{faNum(course.total)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Daily goal */}
              <section className="flex items-center gap-3 rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-3.5 backdrop-blur">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-amber-400/15 text-amber-300">
                  <Target className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[12px] font-extrabold text-white">چالش امروز</p>
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[9.5px] font-extrabold",
                        goalPercent >= 100 ? "bg-emerald-400/15 text-emerald-300" : "bg-white/[0.06] text-white/55",
                      )}
                    >
                      {goalPercent >= 100 ? "کامل ✓" : `${faNum(goalPercent)}٪`}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10px] font-semibold text-white/45">
                    {faNum(stats.todayXp)} از {faNum(stats.dailyGoal)} XP — با یک درس کامل می‌شود
                  </p>
                  <Progress value={goalPercent} tone={goalPercent >= 100 ? "green" : "amber"} className="mt-2 h-1.5" />
                </div>
              </section>

              {/* Selected course chapters */}
              <section>
                <div className="mb-2 flex items-end justify-between px-0.5">
                  <h2 className="text-[14px] font-black text-white">فصل‌های {currentCourse.titleFa}</h2>
                  <button type="button" onClick={() => go("path")} className="flex cursor-pointer items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-extrabold text-amber-200 transition-colors hover:bg-white/[0.08]">
                    مسیر کامل <ChevronLeft className="size-3" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {currentCourse.chapters.map((chapter, index) => (
                    <TopicTile
                      key={chapter.id}
                      title={chapter.titleFa}
                      caption={`${faNum(chapter.done)}/${faNum(chapter.total)} درس`}
                      icon={chapter.examPassed ? "✅" : CHAPTER_ICONS[index % CHAPTER_ICONS.length]}
                      tint={CHAPTER_TINTS[index % CHAPTER_TINTS.length]}
                      onClick={() => {
                        const target = path?.chapters.find((row) => row.id === chapter.id)?.lessons.find((lesson) => lesson.unlocked && !lesson.completed);
                        if (target) openLesson(target.id);
                        else go("path");
                      }}
                    />
                  ))}
                  <TopicTile
                    title="آزمون جامع"
                    caption="۳۰ سؤال"
                    icon="🏆"
                    tint="amber"
                    locked={!path?.examUnlocked}
                    onClick={() => {
                      if (!path?.examUnlocked) {
                        toast.info("برای آزمون جامع، اول همهٔ فصل‌ها را با آزمون ببند.");
                        return;
                      }
                      setRoute({ kind: "exam", examKind: "course", courseSlug: currentCourse.slug });
                    }}
                  />
                  <TopicTile
                    title="مرور اشتباهات"
                    caption={home.reviewCount > 0 ? `${faNum(home.reviewCount)} سؤال` : "خالی"}
                    icon="🔁"
                    tint="rose"
                    onClick={() => go("review")}
                  />
                  <TopicTile
                    title="نشان‌ها"
                    caption={`${faNum(home.achievements.filter((a) => a.earned).length)}/${faNum(home.achievements.length)}`}
                    icon="🏅"
                    tint="violet"
                    onClick={() => go("badges")}
                  />
                </div>
              </section>

              <div className="grid gap-3 lg:grid-cols-2">
                <ProgressChart
                  weekly={home.weekly}
                  dailyGoal={stats.dailyGoal}
                  percentile={home.percentile}
                  weeklyTotal={home.weeklyTotal}
                />
                <LeaderboardPreview onOpen={() => go("leaderboard")} />
              </div>
              <BadgeStrip achievements={home.achievements} onOpen={() => go("badges")} />

              <p className="px-1 pb-2 text-[9px] leading-5 text-white/30">
                محتوا بر پایهٔ OpenStax، Alberts Molecular Biology of the Cell، Janeway Immunobiology و منابع باز علمی نوشته شده و ترجمهٔ مستقیم کتاب نیست. هر درس بخش «منابع» دارد و نمودارها اختصاصی ژن‌آموزند.
              </p>
            </div>
          ) : null}

          {screen === "path" ? (
            <div className="space-y-4">
              {/* Course switcher chips */}
              <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0">
                {courses.map((course) => {
                  const style = styleOf(course.icon);
                  const active = course.slug === currentCourse.slug;
                  return (
                    <button
                      key={course.slug}
                      type="button"
                      onClick={() => selectCourse(course.slug)}
                      className={cn(
                        "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-[10px] font-extrabold transition-all",
                        active
                          ? cn("border border-white/20 bg-gradient-to-l text-white shadow-lg", style.banner)
                          : "border border-white/[0.08] bg-white/[0.04] text-white/55 hover:border-white/20 hover:text-white/85",
                      )}
                    >
                      <span className="text-[13px]">{style.emoji}</span>
                      {course.titleFa}
                    </button>
                  );
                })}
              </div>

              {/* Course banner */}
              <section className={cn("genotab-banner relative overflow-hidden rounded-[28px] bg-gradient-to-l p-4 text-white shadow-[0_26px_50px_-28px_rgba(0,0,0,0.95)] sm:p-5", currentStyle.banner)}>
                <span className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-l from-transparent via-white/40 to-transparent" />
                <span className="genotab-float pointer-events-none absolute -left-2 top-1 text-7xl opacity-20">{currentStyle.emoji}</span>
                <div className="relative">
                  <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-white/70">{currentCourse.titleEn}</p>
                  <h1 className="mt-0.5 text-[19px] font-black sm:text-[23px]">{currentCourse.titleFa}</h1>
                  <p className="mt-1 max-w-[90%] text-[10.5px] font-semibold leading-5 text-white/85 sm:text-[12px] sm:leading-6">{currentCourse.description}</p>
                  <div className="mt-3.5 flex flex-wrap items-center gap-2">
                    <div className="min-w-[180px] flex-1">
                      <div className="mb-1 flex items-center justify-between text-[9px] font-bold text-white/80">
                        <span>{faNum(currentCourse.done)} از {faNum(currentCourse.total)} درس</span>
                        <span>{faNum(currentCourse.percent)}٪</span>
                      </div>
                      <Progress value={currentCourse.percent} tone="white" className="h-2" />
                    </div>
                    <span className="rounded-full border border-white/20 bg-black/15 px-2.5 py-1 text-[9.5px] font-extrabold backdrop-blur">
                      {LEVEL_LABELS[currentCourse.level] ?? currentCourse.level}
                    </span>
                    <span className="rounded-full border border-white/20 bg-black/15 px-2.5 py-1 text-[9.5px] font-extrabold backdrop-blur">
                      {faNum(currentCourse.hours)} ساعت
                    </span>
                  </div>
                </div>
              </section>

              {path === undefined ? (
                <div className="flex justify-center py-12"><Loader2 className="size-6 animate-spin text-emerald-300" /></div>
              ) : path === null ? (
                <p className="py-8 text-center text-[12px] text-white/45">مسیر دوره در دسترس نیست.</p>
              ) : (
                <div className="space-y-5">
                  {path.chapters.map((chapter, chapterIndex) => {
                    const chapterDone = chapter.lessons.filter((lesson) => lesson.completed).length;
                    const chapterPercent = Math.round((chapterDone / Math.max(1, chapter.lessons.length)) * 100);
                    return (
                      <section key={chapter.id} className="relative">
                        {/* Chapter banner */}
                        <div className="sticky top-2 z-20 mb-1 flex items-center gap-2.5 rounded-[20px] border border-white/10 bg-[#081a15]/95 px-3.5 py-2.5 shadow-[0_16px_34px_-20px_rgba(0,0,0,0.95)] backdrop-blur-xl">
                          <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-[13px] font-black text-[#241503] shadow-lg", "from-amber-200 via-amber-400 to-orange-500")}>
                            {faNum(chapterIndex + 1)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-extrabold text-white">{chapter.titleFa}</p>
                            <p className="truncate text-[9px] font-semibold text-white/45">{chapter.description}</p>
                          </div>
                          <div className="w-16 shrink-0">
                            <Progress value={chapterPercent} className="h-1.5" />
                            <p className="mt-1 text-left text-[8.5px] font-extrabold text-white/60">{faNum(chapterDone)}/{faNum(chapter.lessons.length)}</p>
                          </div>
                        </div>

                        <div className="relative flex flex-col items-center gap-7 px-2 pb-4 pt-8">
                          <span className="pointer-events-none absolute inset-x-12 bottom-8 top-10 rounded-full bg-emerald-400/[0.08] blur-3xl" aria-hidden />

                          {chapter.lessons.map((lesson, lessonIndex) => {
                            const dx = OFFSETS[lessonIndex % OFFSETS.length];
                            const prevDx = lessonIndex === 0 ? 0 : OFFSETS[(lessonIndex - 1) % OFFSETS.length];
                            const angle = -Math.atan2(dx - prevDx, 74) * (180 / Math.PI);
                            const isCurrent = lesson.unlocked && !lesson.completed;
                            const isPerfect = lesson.total != null && lesson.score === lesson.total;
                            return (
                              <div
                                key={lesson.id}
                                className="gt-path-node relative z-10 flex flex-col items-center"
                                style={{ "--dx": dx } as CSSProperties}
                              >
                                {lessonIndex > 0 ? (
                                  <span
                                    className={cn(
                                      "absolute -top-[30px] left-1/2 h-[30px] w-0 -translate-x-1/2 border-l-2 border-dashed",
                                      lesson.unlocked ? "border-emerald-300/50" : "border-white/15",
                                    )}
                                    style={{ transform: `translateX(-50%) rotate(${angle}deg)` }}
                                    aria-hidden
                                  />
                                ) : null}

                                <div className="relative">
                                  {isCurrent ? (
                                    <>
                                      <span className="genotab-ring absolute inset-0 rounded-full border-4 border-emerald-300/60" aria-hidden />
                                      <span className="absolute -top-8 right-1/2 translate-x-1/2 whitespace-nowrap rounded-full border border-amber-300/40 bg-[#241a05] px-2.5 py-1 text-[9px] font-extrabold text-amber-200 shadow-lg">
                                        شروع کن!
                                      </span>
                                    </>
                                  ) : null}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (!lesson.unlocked) {
                                        toast.info("ابتدا درس قبلی را کامل کن.");
                                        return;
                                      }
                                      openLesson(lesson.id);
                                    }}
                                    className={cn(
                                      "genotab-node relative flex size-[68px] cursor-pointer flex-col items-center justify-center rounded-full border-b-[6px] text-center",
                                      lesson.completed
                                        ? isPerfect
                                          ? "border-amber-600 bg-gradient-to-b from-amber-300 to-amber-500 text-[#241503]"
                                          : "border-emerald-700 bg-gradient-to-b from-emerald-400 to-emerald-600 text-white"
                                        : lesson.unlocked
                                          ? "genotab-bob border-emerald-700 bg-gradient-to-b from-[#2EE07E] to-[#0E9F55] text-white"
                                          : "cursor-not-allowed border-white/10 bg-white/[0.06] text-white/35 shadow-none",
                                    )}
                                    title={`${lesson.titleFa} — ${LEVEL_LABELS[lesson.level] ?? lesson.level}`}
                                  >
                                    {lesson.completed ? (
                                      isPerfect ? <Trophy className="size-5" /> : <Check className="size-6 stroke-[3]" />
                                    ) : lesson.unlocked ? (
                                      <Play className="size-6 fill-white" />
                                    ) : (
                                      <Lock className="size-5" />
                                    )}
                                    <span className="mt-0.5 text-[9px] font-black leading-none">{faNum(lesson.order)}</span>
                                  </button>
                                  {lesson.completed ? (
                                    <span className="absolute -bottom-1 -left-1 flex size-5 items-center justify-center rounded-full border border-amber-200/40 bg-[#1a1505] text-[10px] shadow-md">
                                      <Star className="size-3 fill-amber-400 text-amber-400" />
                                    </span>
                                  ) : null}
                                </div>
                                <span className={cn("mt-2 max-w-[128px] truncate rounded-full px-2 py-0.5 text-center text-[10px] font-extrabold", lesson.unlocked ? "bg-black/25 text-white/90" : "text-white/35")}>
                                  {lesson.titleFa}
                                </span>
                                {lesson.total ? (
                                  <span
                                    className={cn(
                                      "mt-1 inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[8.5px] font-extrabold",
                                      isPerfect
                                        ? "border-amber-300/35 bg-amber-400/10 text-amber-200"
                                        : "border-white/10 bg-white/[0.04] text-white/55",
                                    )}
                                  >
                                    {isPerfect ? <Sparkles className="size-2.5" /> : null}
                                    {faNum(lesson.score ?? 0)}/{faNum(lesson.total)}
                                  </span>
                                ) : (
                                  <span className="mt-1 text-[8px] font-bold text-white/40">{faNum(lesson.minutes)} دقیقه</span>
                                )}
                              </div>
                            );
                          })}

                          {/* Chapter exam node */}
                          <div className="relative z-10 mt-1 flex flex-col items-center">
                            <button
                              type="button"
                              disabled={!chapter.examUnlocked}
                              onClick={() => setRoute({ kind: "exam", examKind: "chapter", chapterId: chapter.id, courseSlug: currentCourse.slug })}
                              className={cn(
                                "genotab-node inline-flex items-center gap-1.5 rounded-full border-b-[5px] px-4 py-2.5 text-[10.5px] font-extrabold",
                                chapter.examPassed
                                  ? "border-amber-600 bg-gradient-to-b from-amber-300 to-amber-500 text-[#241503]"
                                  : chapter.examUnlocked
                                    ? "cursor-pointer border-violet-700 bg-gradient-to-b from-violet-400 to-violet-600 text-white"
                                    : "cursor-not-allowed border-white/10 bg-white/[0.06] text-white/35 shadow-none",
                              )}
                            >
                              {chapter.examPassed ? <Trophy className="size-4" /> : chapter.examUnlocked ? <BookOpen className="size-4" /> : <Lock className="size-3.5" />}
                              آزمون فصل
                              {chapter.examBestPercent > 0 ? <span className="font-mono text-[9px] opacity-90">({faNum(chapter.examBestPercent)}٪)</span> : null}
                            </button>
                          </div>
                        </div>
                      </section>
                    );
                  })}

                  <button
                    type="button"
                    disabled={!path.examUnlocked}
                    onClick={() => setRoute({ kind: "exam", examKind: "course", courseSlug: currentCourse.slug })}
                    className={cn(
                      "flex w-full items-center justify-center gap-2 rounded-[22px] px-4 py-4 text-[12.5px] font-black transition-all",
                      path.examPassed
                        ? "border border-amber-300/40 bg-amber-400/10 text-amber-200"
                        : path.examUnlocked
                          ? "cursor-pointer border border-amber-200/50 bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 text-[#241503] shadow-[0_18px_40px_-16px_rgba(251,191,36,0.8)] hover:-translate-y-0.5"
                          : "cursor-not-allowed border border-white/[0.08] bg-white/[0.04] text-white/35",
                    )}
                  >
                    {path.examPassed ? <Trophy className="size-4" /> : <GraduationCap className="size-4" />}
                    آزمون جامع {currentCourse.titleFa} (۳۰ سؤال)
                    <ChevronLeft className="size-4" />
                  </button>
                </div>
              )}
            </div>
          ) : null}

          {screen === "leaderboard" ? <LeaderboardScreen userName={home.userName} /> : null}
          {screen === "badges" ? <BadgesScreen achievements={home.achievements} /> : null}
          {screen === "review" ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div>
                  <h1 className="text-[16px] font-black text-white">مرور اشتباهات</h1>
                  <p className="mt-0.5 text-[10px] font-semibold text-white/45">هر پاسخ غلط با پاسخ درست و توضیح علمی، تا وقتی «مرور شد» بزنی</p>
                </div>
              </div>
              <ReviewPanel />
            </div>
          ) : null}
        </div>
      </main>

      <BottomNav active={screen} onNavigate={go} onResume={resume} resumeDisabled={!nextLessonId} />

      {themeOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-black/60 p-3 backdrop-blur-sm sm:items-center"
          onClick={() => setThemeOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-[28px] border border-white/10 bg-[var(--gt-panel)] p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="flex items-center gap-2 text-[13px] font-black">
                <Palette className="size-4 text-amber-300" />
                تنظیمات تم ژن‌آموز
              </p>
              <button
                type="button"
                onClick={() => setThemeOpen(false)}
                aria-label="بستن"
                className="rounded-full p-1 text-white/60 hover:bg-white/10 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-5 text-white/50">
              رنگ محیط ژن‌آموز را انتخاب کن. این انتخاب ذخیره می‌شود و روی درس‌ها و آزمون‌ها هم اعمال می‌شود.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {GENOTAB_THEMES.map((t) => {
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTheme(t.id)}
                    className={cn(
                      "flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-right transition-all",
                      active
                        ? "border-amber-300/70 bg-white/10 shadow-[0_10px_24px_-12px_rgba(251,191,36,0.6)]"
                        : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.07]",
                    )}
                  >
                    <span
                      className="size-8 shrink-0 rounded-full ring-2 ring-white/20"
                      style={{ background: `radial-gradient(circle at 30% 30%, ${t.swatch}, ${t.bg} 72%)` }}
                    />
                    <span className="min-w-0 flex-1 truncate text-[11.5px] font-extrabold">{t.label}</span>
                    {active ? <Check className="size-4 text-amber-300" /> : null}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
