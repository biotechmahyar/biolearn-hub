import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronLeft,
  Flame,
  GraduationCap,
  Loader2,
  Lock,
  Play,
  Sparkles,
  Star,
  Target,
  Trophy,
  Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { faNum } from "@/lib/format";
import { LessonPlayer } from "@/components/genotab/LessonPlayer";
import { ExamPlayer } from "@/components/genotab/ExamPlayer";
import { BadgeStrip, BadgesScreen, LeaderboardPreview, LeaderboardScreen, ProgressChart, ReviewPanel } from "@/components/genotab/GenotabPanels";
import { BottomNav, Confetti, Progress, TopicTile, type GenotabScreen } from "@/components/genotab/ui";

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

/** Per-subject look: emoji, gradient, soft chip, and banner gradient. */
const SUBJECT_STYLE: Record<string, { emoji: string; grad: string; chip: string; banner: string; glow: string }> = {
  cell: { emoji: "🧫", grad: "from-emerald-400 to-emerald-600", chip: "bg-emerald-50 text-emerald-700", banner: "from-[#16B364] via-[#119C55] to-[#0B7A43]", glow: "shadow-emerald-500/30" },
  dna: { emoji: "🧬", grad: "from-sky-400 to-blue-600", chip: "bg-sky-50 text-sky-700", banner: "from-[#38BDF8] via-[#0E8FDB] to-[#0B5FA8]", glow: "shadow-sky-500/30" },
  chromosome: { emoji: "🧬", grad: "from-violet-400 to-purple-600", chip: "bg-violet-50 text-violet-700", banner: "from-[#A78BFA] via-[#7C3AED] to-[#5B21B6]", glow: "shadow-violet-500/30" },
  molecule: { emoji: "⚗️", grad: "from-amber-400 to-orange-500", chip: "bg-amber-50 text-amber-700", banner: "from-[#FBBF24] via-[#F59E0B] to-[#B45309]", glow: "shadow-amber-500/30" },
  microbe: { emoji: "🦠", grad: "from-teal-400 to-teal-600", chip: "bg-teal-50 text-teal-700", banner: "from-[#2DD4BF] via-[#0D9488] to-[#115E59]", glow: "shadow-teal-500/30" },
  shield: { emoji: "🛡️", grad: "from-rose-400 to-rose-600", chip: "bg-rose-50 text-rose-700", banner: "from-[#FB7185] via-[#E11D48] to-[#9F1239]", glow: "shadow-rose-500/30" },
  virus: { emoji: "🦠", grad: "from-fuchsia-400 to-pink-600", chip: "bg-fuchsia-50 text-fuchsia-700", banner: "from-[#E879F9] via-[#C026D3] to-[#86198F]", glow: "shadow-fuchsia-500/30" },
  flask: { emoji: "🧪", grad: "from-lime-400 to-green-600", chip: "bg-lime-50 text-lime-700", banner: "from-[#A3E635] via-[#65A30D] to-[#3F6212]", glow: "shadow-lime-500/30" },
  laptop: { emoji: "💻", grad: "from-indigo-400 to-indigo-600", chip: "bg-indigo-50 text-indigo-700", banner: "from-[#818CF8] via-[#4F46E5] to-[#312E81]", glow: "shadow-indigo-500/30" },
};
const styleOf = (icon: string) => SUBJECT_STYLE[icon] ?? SUBJECT_STYLE.dna;

/** Zigzag offsets (px) that give the path its Duolingo-like S curve. */
const OFFSETS = [0, 46, 66, 40, -6, -46, -66, -40, 6, 44];

export default function GenotabPage() {
  const [route, setRoute] = useState<Route>({ kind: "screen", screen: "home" });
  const [courseSlug, setCourseSlug] = useState<string>(() => {
    try {
      return localStorage.getItem("genotab-course") || "cell-biology-intro";
    } catch {
      return "cell-biology-intro";
    }
  });
  const home = useQuery(api.genotabLearning.home);
  const path = useQuery(api.genotabLearning.coursePath, { courseSlug });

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
    return <LessonPlayer key={route.id} lessonId={route.id} onExit={() => go("path")} onOpenLesson={openLesson} />;
  }
  if (route.kind === "exam") {
    return <ExamPlayer kind={route.examKind} chapterId={route.chapterId} courseSlug={route.courseSlug} onExit={() => go("path")} />;
  }

  if (home === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F2F7F3]">
        <div className="text-center">
          <span className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-gradient-to-b from-[#18B865] to-[#0E8F52] text-3xl shadow-lg shadow-emerald-600/25">🧬</span>
          <Loader2 className="mx-auto mt-4 size-6 animate-spin text-emerald-600" />
          <p className="mt-2 text-[11px] font-bold text-slate-500">در حال بارگذاری ژن‌آموز…</p>
        </div>
      </div>
    );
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

  const resume = () => {
    if (nextLessonId) openLesson(nextLessonId);
    else toast.info("این دوره کامل شده است؛ می‌توانی درس‌ها را مرور کنی یا موضوع دیگری را شروع کنی.");
  };

  return (
    <div className="min-h-screen bg-[#F2F7F3] text-slate-800" dir="rtl">
      <div className="mx-auto w-full max-w-xl pb-28">
        {/* ── App bar ───────────────────────────────────────────────────── */}
        <header className="sticky top-0 z-30 border-b border-emerald-900/5 bg-[#F2F7F3]/90 backdrop-blur-xl">
          <div className="flex items-center gap-2 px-4 py-2.5">
            {screen === "home" ? (
              <Link
                to="/dashboard?tab=academyPath"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-900/5"
                title="بازگشت به مسیر آکادمی"
              >
                <ArrowRight className="size-4" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => go("home")}
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-900/5"
              >
                <ArrowRight className="size-4" />
              </button>
            )}
            <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-full bg-white px-2.5 py-1.5 shadow-sm ring-1 ring-emerald-900/5">
              <span className={cn("flex size-6 items-center justify-center rounded-full bg-gradient-to-b text-[12px]", currentStyle.grad)}>{currentStyle.emoji}</span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-extrabold text-slate-800">ژن‌آموز</p>
                <p className="truncate text-[8px] font-semibold text-slate-400">{currentCourse.titleFa} · {currentCourse.titleEn}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1.5 text-[9.5px] font-extrabold text-slate-700 shadow-sm ring-1 ring-emerald-900/5">
                <Zap className="size-3.5 fill-amber-400 text-amber-400" />
                {faNum(stats.totalXp)}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-1.5 text-[9.5px] font-extrabold text-slate-700 shadow-sm ring-1 ring-emerald-900/5">
                <Flame className="size-3.5 fill-orange-400 text-orange-400" />
                {faNum(stats.streak)}
              </span>
            </div>
          </div>
        </header>

        <main className="px-4 pt-3">
          {screen === "home" ? (
            <div className="space-y-4">
              {/* Hero / resume */}
              <section className={cn("relative overflow-hidden rounded-[28px] bg-gradient-to-l p-4 text-white", currentStyle.banner)}>
                <div className="pointer-events-none absolute -left-8 -top-10 size-36 rounded-full bg-white/10 blur-2xl" />
                <div className="pointer-events-none absolute -bottom-12 left-16 size-32 rounded-full bg-white/10 blur-2xl" />
                <Confetti />
                <span className="genotab-float pointer-events-none absolute left-4 top-4 text-4xl opacity-90">{currentStyle.emoji}</span>
                <div className="relative">
                  <p className="text-[9.5px] font-bold text-white/75">
                    {nextLessonId ? `${currentCourse.titleFa} · قدم بعدی تو` : currentCourse.titleFa}
                  </p>
                  <h1 className="mt-0.5 pl-16 text-[16px] font-black leading-7">{heroTitle}</h1>
                  <p className="mt-0.5 text-[10px] font-semibold text-white/80">
                    {faNum(currentCourse.done)} از {faNum(currentCourse.total)} درس این موضوع · {faNum(totalDone)} از {faNum(totalLessons)} درس کل ژن‌آموز
                  </p>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={resume}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0B1512] px-4 py-2 text-[11.5px] font-extrabold text-white shadow-lg shadow-black/20 transition-transform hover:scale-[1.02] active:scale-95"
                    >
                      <Play className="size-3.5 fill-white" />
                      {currentCourse.done === 0 ? "شروع یادگیری" : "ادامه"}
                    </button>
                    <button
                      type="button"
                      onClick={() => go("path")}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-white/20 px-2.5 py-1.5 text-[9.5px] font-extrabold text-white/95 backdrop-blur-sm hover:bg-white/30"
                    >
                      <Trophy className="size-3" /> {faNum(currentCourse.percent)}٪ مسیر
                    </button>
                  </div>

                  <Progress value={currentCourse.percent} tone="white" className="mt-3 h-1.5" />
                </div>
              </section>

              {/* Subject hub */}
              <section>
                <div className="mb-2 flex items-end justify-between px-0.5">
                  <div>
                    <h2 className="text-[13px] font-extrabold text-slate-900">موضوع‌های ژن‌آموز</h2>
                    <p className="text-[9.5px] font-semibold text-slate-400">۹ موضوع · هر موضوع ۲۰ درس با تصویر، تمرین و آزمون</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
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
                          "genotab-pop group relative flex cursor-pointer flex-col overflow-hidden rounded-[22px] border-2 bg-white p-3 text-right shadow-[0_14px_28px_-24px_rgba(6,60,40,0.7)] transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_30px_-22px_rgba(6,60,40,0.6)]",
                          active ? "border-emerald-400 ring-2 ring-emerald-200" : "border-white",
                          index === 0 && "col-span-2",
                        )}
                        style={{ animationDelay: `${index * 40}ms` }}
                      >
                        <div className={cn("pointer-events-none absolute -left-6 -top-8 size-24 rounded-full bg-gradient-to-b opacity-15 blur-xl", style.grad)} />
                        <div className={cn("relative flex items-center gap-2", index === 0 && "flex-row")}>
                          <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b text-[22px] text-white shadow-lg", style.grad, style.glow)}>
                            {style.emoji}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[12px] font-extrabold text-slate-900">{course.titleFa}</p>
                            <p className="truncate text-[8.5px] font-semibold uppercase tracking-wide text-slate-400">{course.titleEn}</p>
                          </div>
                        </div>
                        <p className="relative mt-2 line-clamp-2 text-[9px] font-semibold leading-4 text-slate-500">{course.description}</p>
                        <div className="relative mt-2 flex items-center gap-2">
                          <Progress value={course.percent} className="h-1.5 flex-1" />
                          <span className={cn("rounded-full px-1.5 py-0.5 text-[8.5px] font-extrabold", style.chip)}>
                            {faNum(course.done)}/{faNum(course.total)}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Daily goal */}
              <section className="flex items-center gap-2.5 rounded-[22px] border border-white bg-white/80 p-3 shadow-[0_10px_24px_-22px_rgba(6,60,40,0.6)]">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-2xl bg-amber-50">
                  <Target className="size-4 text-amber-500" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-extrabold text-slate-800">چالش امروز</p>
                  <p className="text-[9.5px] font-semibold text-slate-400">
                    {faNum(stats.todayXp)} از {faNum(stats.dailyGoal)} XP — با یک درس کامل می‌شود
                  </p>
                  <Progress value={goalPercent} tone={goalPercent >= 100 ? "green" : "amber"} className="mt-1.5 h-1.5" />
                </div>
                <span className={cn("rounded-full px-2 py-1 text-[9px] font-extrabold", goalPercent >= 100 ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500")}>
                  {goalPercent >= 100 ? "کامل ✓" : `${faNum(goalPercent)}٪`}
                </span>
              </section>

              {/* Selected course chapters */}
              <section>
                <div className="mb-1.5 flex items-end justify-between px-0.5">
                  <h2 className="text-[13px] font-extrabold text-slate-900">فصل‌های {currentCourse.titleFa}</h2>
                  <button type="button" onClick={() => go("path")} className="flex cursor-pointer items-center gap-0.5 text-[9.5px] font-extrabold text-emerald-700">
                    مسیر کامل <ChevronLeft className="size-3" />
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-2">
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

              <ProgressChart
                weekly={home.weekly}
                dailyGoal={stats.dailyGoal}
                percentile={home.percentile}
                weeklyTotal={home.weeklyTotal}
              />

              <LeaderboardPreview onOpen={() => go("leaderboard")} />
              <BadgeStrip achievements={home.achievements} onOpen={() => go("badges")} />

              <p className="px-1 pb-2 text-[9px] leading-5 text-slate-400">
                محتوا بر پایهٔ OpenStax، Alberts Molecular Biology of the Cell، Janeway Immunobiology و منابع باز علمی نوشته شده و ترجمهٔ مستقیم کتاب نیست. هر درس
                بخش «منابع» دارد و نمودارها اختصاصی ژن‌آموزند.
              </p>
            </div>
          ) : null}

          {screen === "path" ? (
            <div className="space-y-3">
              {/* Course switcher chips */}
              <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                {courses.map((course) => {
                  const style = styleOf(course.icon);
                  const active = course.slug === currentCourse.slug;
                  return (
                    <button
                      key={course.slug}
                      type="button"
                      onClick={() => selectCourse(course.slug)}
                      className={cn(
                        "flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1.5 text-[9.5px] font-extrabold transition-all",
                        active ? cn("bg-gradient-to-b text-white shadow-md", style.grad) : "bg-white text-slate-500 shadow-sm hover:text-slate-700",
                      )}
                    >
                      <span className="text-[12px]">{style.emoji}</span>
                      {course.titleFa}
                    </button>
                  );
                })}
              </div>

              {/* Course banner */}
              <section className={cn("genotab-banner relative overflow-hidden rounded-[28px] bg-gradient-to-l p-4 text-white shadow-[0_20px_40px_-26px_rgba(11,122,67,0.9)]", currentStyle.banner)}>
                <span className="genotab-float pointer-events-none absolute -left-2 top-2 text-6xl opacity-20">{currentStyle.emoji}</span>
                <div className="relative">
                  <p className="text-[9px] font-bold text-white/75">{currentCourse.titleEn}</p>
                  <h1 className="mt-0.5 text-[17px] font-black">{currentCourse.titleFa}</h1>
                  <p className="mt-1 max-w-[85%] text-[9.5px] font-semibold leading-5 text-white/85">{currentCourse.description}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <div className="flex-1">
                      <div className="mb-1 flex items-center justify-between text-[8.5px] font-bold text-white/80">
                        <span>{faNum(currentCourse.done)} از {faNum(currentCourse.total)} درس</span>
                        <span>{faNum(currentCourse.percent)}٪</span>
                      </div>
                      <Progress value={currentCourse.percent} tone="white" className="h-2" />
                    </div>
                    <span className="rounded-full bg-white/20 px-2 py-1 text-[9px] font-extrabold">{LEVEL_LABELS[currentCourse.level] ?? currentCourse.level}</span>
                    <span className="rounded-full bg-white/20 px-2 py-1 text-[9px] font-extrabold">{faNum(currentCourse.hours)} ساعت</span>
                  </div>
                </div>
              </section>

              {path === undefined ? (
                <div className="flex justify-center py-10"><Loader2 className="size-5 animate-spin text-emerald-600" /></div>
              ) : path === null ? (
                <p className="py-6 text-center text-[11px] text-slate-400">مسیر دوره در دسترس نیست.</p>
              ) : (
                <div className="space-y-5">
                  {path.chapters.map((chapter, chapterIndex) => {
                    const chapterDone = chapter.lessons.filter((lesson) => lesson.completed).length;
                    const chapterPercent = Math.round((chapterDone / Math.max(1, chapter.lessons.length)) * 100);
                    return (
                      <section key={chapter.id} className="relative">
                        {/* Chapter banner */}
                        <div className={cn("genotab-banner sticky top-[52px] z-20 mb-1 flex items-center gap-2 rounded-[20px] bg-gradient-to-l px-3.5 py-2.5 text-white shadow-[0_12px_24px_-18px_rgba(6,60,40,0.9)]", currentStyle.banner)}>
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-2xl bg-white/20 text-[13px] font-black backdrop-blur-sm">
                            {faNum(chapterIndex + 1)}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[11.5px] font-extrabold">{chapter.titleFa}</p>
                            <p className="truncate text-[8.5px] font-semibold text-white/75">{chapter.description}</p>
                          </div>
                          <div className="w-14 shrink-0">
                            <Progress value={chapterPercent} tone="white" className="h-1.5" />
                            <p className="mt-0.5 text-left text-[8px] font-extrabold text-white/85">{faNum(chapterDone)}/{faNum(chapter.lessons.length)}</p>
                          </div>
                        </div>

                        <div className="relative flex flex-col items-center gap-6 px-2 pb-3 pt-5">
                          {/* soft glow behind the path */}
                          <span className="pointer-events-none absolute inset-x-16 top-8 bottom-8 rounded-full bg-emerald-200/25 blur-2xl" aria-hidden />

                          {chapter.lessons.map((lesson, lessonIndex) => {
                            const dx = OFFSETS[lessonIndex % OFFSETS.length];
                            const prevDx = lessonIndex === 0 ? 0 : OFFSETS[(lessonIndex - 1) % OFFSETS.length];
                            const angle = -Math.atan2(dx - prevDx, 68) * (180 / Math.PI);
                            const isCurrent = lesson.unlocked && !lesson.completed;
                            const isPerfect = lesson.total != null && lesson.score === lesson.total;
                            return (
                              <div key={lesson.id} className="relative z-10 flex flex-col items-center" style={{ transform: `translateX(${dx}px)` }}>
                                {lessonIndex > 0 ? (
                                  <span
                                    className={cn(
                                      "absolute -top-[26px] left-1/2 h-[26px] w-0 -translate-x-1/2 border-l-[3px] border-dashed",
                                      lesson.unlocked ? "border-emerald-300" : "border-slate-200",
                                    )}
                                    style={{ transform: `translateX(-50%) rotate(${angle}deg)` }}
                                    aria-hidden
                                  />
                                ) : null}

                                <div className="relative">
                                  {isCurrent ? (
                                    <>
                                      <span className="genotab-ring absolute inset-0 rounded-full border-4 border-emerald-400/70" aria-hidden />
                                      <span className="absolute -top-7 right-1/2 translate-x-1/2 whitespace-nowrap rounded-full bg-[#0B1512] px-2.5 py-1 text-[8.5px] font-extrabold text-white shadow-lg">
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
                                          ? "border-amber-600 bg-gradient-to-b from-amber-300 to-amber-500 text-white"
                                          : "border-emerald-800 bg-gradient-to-b from-[#22C55E] to-[#0E9F55] text-white"
                                        : lesson.unlocked
                                          ? cn("genotab-bob border-emerald-800 bg-gradient-to-b from-[#2EE07E] to-[#12B76A] text-white")
                                          : "cursor-not-allowed border-slate-300 bg-gradient-to-b from-slate-100 to-slate-200 text-slate-400 shadow-none",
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
                                    <span className="absolute -bottom-1 -left-1 flex size-5 items-center justify-center rounded-full bg-white text-[10px] shadow-md ring-1 ring-amber-200">
                                      <Star className="size-3 fill-amber-400 text-amber-400" />
                                    </span>
                                  ) : null}
                                </div>
                                <span className={cn("mt-1.5 max-w-[124px] truncate text-center text-[10px] font-extrabold", lesson.unlocked ? "text-slate-700" : "text-slate-400")}>
                                  {lesson.titleFa}
                                </span>
                                {lesson.total ? (
                                  <span
                                    className={cn(
                                      "mt-0.5 inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[8.5px] font-extrabold",
                                      isPerfect ? "bg-amber-50 text-amber-700" : "bg-white text-slate-400 ring-1 ring-slate-100",
                                    )}
                                  >
                                    {isPerfect ? <Sparkles className="size-2.5" /> : null}
                                    {faNum(lesson.score ?? 0)}/{faNum(lesson.total)}
                                  </span>
                                ) : (
                                  <span className="mt-0.5 text-[8px] font-bold text-slate-400">{faNum(lesson.minutes)} دقیقه</span>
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
                                  ? "border-amber-600 bg-gradient-to-b from-amber-300 to-amber-500 text-white"
                                  : chapter.examUnlocked
                                    ? "cursor-pointer border-violet-800 bg-gradient-to-b from-violet-400 to-violet-600 text-white"
                                    : "cursor-not-allowed border-slate-300 bg-gradient-to-b from-slate-100 to-slate-200 text-slate-400 shadow-none",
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
                      "flex w-full items-center justify-center gap-2 rounded-[22px] px-4 py-3.5 text-[12px] font-extrabold transition-all",
                      path.examPassed
                        ? "bg-gradient-to-l from-amber-200 to-amber-50 text-amber-900 ring-1 ring-amber-300"
                        : path.examUnlocked
                          ? "cursor-pointer border-b-4 border-black/30 bg-[#0B1512] text-white hover:-translate-y-0.5"
                          : "cursor-not-allowed bg-slate-100 text-slate-400",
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
              <div>
                <h1 className="text-[15px] font-black text-slate-900">مرور اشتباهات</h1>
                <p className="text-[9.5px] font-semibold text-slate-400">هر پاسخ غلط با پاسخ درست و توضیح علمی، تا وقتی «مرور شد» بزنی</p>
              </div>
              <ReviewPanel />
            </div>
          ) : null}
        </main>
      </div>

      <BottomNav active={screen} onNavigate={go} onResume={resume} resumeDisabled={!nextLessonId} />
    </div>
  );
}
