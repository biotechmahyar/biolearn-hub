import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArticleCard } from "@/components/site/ArticleCard";
import { CourseCard } from "@/components/site/CourseCard";
import { InstructorAvatar } from "@/components/site/InstructorAvatar";
import { ProductCard } from "@/components/site/ProductCard";
import { PublicLayout } from "@/components/site/PublicLayout";
import { SectionHeading } from "@/components/site/SectionHeading";
import { TestimonialMarquee } from "@/components/site/TestimonialMarquee";
import { iconFor } from "@/components/site/icons";
import { api } from "@/convex/_generated/api";
import { useQuery } from "convex/react";
import { accent, faNum } from "@/lib/format";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowUpLeft,
  Award,
  Bot,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  Dna,
  FileText,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  HeartHandshake,
  Layers,
  LineChart,
  Microscope,
  PlayCircle,
  Rocket,
  Send,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";
import { Link } from "react-router";
import { SeedBootstrap } from "@/components/site/SeedBootstrap";
import { useMode } from "@/hooks/useMode";
import { useApiQuery } from "@/hooks/useApiQuery";
import { usePageConfig } from "@/hooks/usePageConfig";

function ActionLink({
  to,
  children,
  className,
}: {
  to: string;
  children: ReactNode;
  className?: string;
}) {
  if (to.startsWith("#") || to.startsWith("http") || to.startsWith("mailto:")) {
    return (
      <a href={to} className={className}>
        {children}
      </a>
    );
  }
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}

export default function Landing() {
  const { isIran } = useMode();
  // Convex queries (used in global mode)
  const categoriesConvex = useQuery(api.content.listCategories);
  const popularCoursesConvex = useQuery(api.content.listCourses, { popularOnly: true, limit: 4 });
  const featuredCoursesConvex = useQuery(api.content.listCourses, { featuredOnly: true, limit: 4 });
  const productsConvex = useQuery(api.content.listProducts, { featuredOnly: true });
  const articlesConvex = useQuery(api.content.listArticles, { limit: 3 });
  const instructorsConvex = useQuery(api.content.listInstructors);
  const testimonialsConvex = useQuery(api.content.listTestimonials);
  const dailyQuizConvex = useQuery(api.tests.getDailyQuiz);
  const examsConvex = useQuery(api.tests.listExams, { featuredOnly: true, freeOnly: true });
  // Iran server queries (used in iran mode)
  const { data: categoriesIran } = useApiQuery<any[]>("/api/content/categories");
  const { data: coursesIran } = useApiQuery<any[]>("/api/content/courses");
  const { data: productsIran } = useApiQuery<any[]>("/api/content/products");
  const { data: articlesIran } = useApiQuery<any[]>("/api/content/articles");
  const { data: instructorsIran } = useApiQuery<any[]>("/api/content/instructors");
  // Dual-mode resolution: prefer Iran data when in iran mode, Convex otherwise
  const categories = isIran ? categoriesIran : categoriesConvex;
  const popularCourses = isIran ? (coursesIran?.slice(0, 4) ?? null) : popularCoursesConvex;
  const featuredCourses = isIran ? (coursesIran?.slice(0, 4) ?? null) : featuredCoursesConvex;
  const products = isIran ? productsIran : productsConvex;
  const articles = isIran ? (articlesIran?.slice(0, 3) ?? null) : articlesConvex;
  const instructors = isIran ? instructorsIran : instructorsConvex;
  const testimonials = isIran ? null : testimonialsConvex;
  const dailyQuiz = isIran ? null : dailyQuizConvex;
  const exams = isIran ? null : examsConvex;

  const heroCourses = popularCourses ?? featuredCourses ?? [];

  // ── Page config (editable from Site Studio) ──────────────────────────
  const { getSection, isSectionVisible } = usePageConfig("home");
  const hero = getSection("hero");
  const aboutGenova = getSection("aboutGenova");
  const ecosystem = getSection("ecosystem");
  const catSec = getSection("categories");
  const popSec = getSection("popularCourses");
  const diag = getSection("diagnosticTest");
  const quiz = getSection("dailyQuiz");
  const insSec = getSection("instructors");
  const prodSec = getSection("products");
  const freeSec = getSection("freeContent");
  const advSec = getSection("advantages");
  const testSec = getSection("testimonials");
  const collab = getSection("collaborate");
  const cta = getSection("cta");

  const aboutParagraphs = String(aboutGenova.description ?? "")
    .split("\n\n")
    .map((p) => p.trim())
    .filter(Boolean);
  const collabParagraphs = String(collab.description ?? "")
    .split("\n\n")
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <PublicLayout>
      <SeedBootstrap />

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-lab-grid [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]" />
        <div className="absolute -top-32 left-1/2 h-96 w-[42rem] -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

        {/* ── ATCG code rain behind hero text ── */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          {['A','T','C','G','A','T','C','G','A','T','C'].map((base, col) => (
            <div
              key={col}
              className="absolute top-0 select-none font-mono text-sm font-bold"
              style={{
                left: `${5 + col * 8.5}%`,
                color: 'var(--primary)',
                opacity: 0.06 + (col % 3) * 0.015,
                animation: `hero-code-fall ${5 + (col % 4) * 1.5}s linear infinite`,
                animationDelay: `${col * 0.6}s`,
              }}
            >
              {[...Array(28)].map((_, row) => (
                <div
                  key={row}
                  style={{ opacity: 0.3 + ((row + col) % 5) * 0.14 }}
                >
                  {['A','T','C','G'][((row * 3 + col * 7) % 4)]}
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* ── Rotating DNA double helix (left side) ── */}
        <div className="pointer-events-none absolute -left-6 top-1/2 -translate-y-1/2 opacity-[0.12] lg:left-8" aria-hidden>
          <svg viewBox="0 0 80 500" className="h-[420px] w-16 animate-[spin_18s_linear_infinite]">
            {[...Array(20)].map((_, i) => {
              const y = 10 + i * 24;
              const offset = Math.sin(i * 0.65) * 22;
              return (
                <g key={i}>
                  <circle cx={40 + offset} cy={y} r={4} fill="var(--primary)" opacity={0.5 + Math.sin(i) * 0.25}>
                    <animate attributeName="r" values="3;5.5;3" dur={`${2 + (i % 4) * 0.4}s`} repeatCount="indefinite" />
                  </circle>
                  <line x1={40 + offset} y1={y} x2={40 - offset} y2={y} stroke="var(--primary)" strokeWidth={1.5} opacity={0.35} />
                  <circle cx={40 - offset} cy={y} r={3.5} fill="oklch(0.62 0.13 165)" opacity={0.4}>
                    <animate attributeName="r" values="4.5;2.5;4.5" dur={`${2 + (i % 4) * 0.4}s`} repeatCount="indefinite" />
                  </circle>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="relative mx-auto grid max-w-7xl gap-12 px-4 pb-20 pt-8 sm:px-6 lg:grid-cols-2 lg:items-center lg:pt-12">
          <div>
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              <Badge variant="outline" className="mb-5 rounded-full px-3 py-1.5 text-[12px] font-semibold">
                <span className="ml-1.5 inline-flex size-2 rounded-full bg-emerald-500" />
                {hero.badge as string}
              </Badge>
            </motion.div>
            <motion.h1
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.05 }}
              className="text-4xl font-black leading-[1.25] tracking-tight sm:text-5xl lg:text-[3.2rem] text-balance"
            >
              {hero.title as string}
              <span className="mt-1 block bg-gradient-to-l from-primary to-emerald-600 bg-clip-text text-transparent">
                {hero.titleGradient as string}
              </span>
            </motion.h1>
            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.12 }}
              className="mt-5 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg"
            >
              {hero.subtitle as string}
            </motion.p>

            {/* سه محور اصلی ژنوا */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.18 }}
              className="mt-7 grid max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-3"
            >
              {[
                { icon: GraduationCap, title: "آموزش تخصصی", desc: "دوره‌ها و منابع علوم زیستی" },
                { icon: Microscope, title: "پژوهش و نوآوری", desc: "آزمایشگاه، مقالات و پروژه" },
                { icon: Rocket, title: "توسعه فناوری", desc: "از ایده تا دستاورد علمی" },
              ].map((f) => (
                <div
                  key={f.title}
                  className="rounded-2xl border border-border/70 bg-card/70 px-3 py-3 backdrop-blur"
                >
                  <f.icon className="size-5 text-primary" />
                  <p className="mt-2 text-[13px] font-extrabold">{f.title}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">{f.desc}</p>
                </div>
              ))}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.24 }}
              className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-start"
            >
              <div>
                <Button asChild size="lg" className="h-12 w-full rounded-full px-7 text-[15px] sm:w-auto">
                  <ActionLink to={(hero.buttonLink as string) || "/courses"}>
                    {hero.buttonText as string}
                    <ArrowLeft className="mr-2 size-4" />
                  </ActionLink>
                </Button>
                <p className="mt-2 text-[11px] text-muted-foreground">دسترسی به آکادمی و منابع آموزشی</p>
              </div>
              <div>
                <Button asChild size="lg" variant="outline" className="h-12 w-full rounded-full px-7 text-[15px] sm:w-auto">
                  <ActionLink to={(hero.secondaryButtonLink as string) || "#collaborate"}>
                    <HeartHandshake className="ml-2 size-4" />
                    {hero.secondaryButtonText as string}
                  </ActionLink>
                </Button>
                <p className="mt-2 text-[11px] text-muted-foreground">برای دانشجویان، اساتید و پژوهشگران</p>
              </div>
            </motion.div>
          </div>

          {/* Hero visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="relative hidden lg:block"
          >
            <div className="relative mx-auto aspect-square max-w-md">
              <div className="absolute inset-0 rounded-[2.5rem] border border-border/60 bg-card/60 shadow-xl shadow-primary/5 backdrop-blur" />
              <div className="absolute inset-6 rounded-[2rem] bg-gradient-to-br from-primary/10 via-transparent to-emerald-500/10" />

              {/* DNA helix */}
              <svg viewBox="0 0 200 200" className="absolute inset-0 m-auto h-56 w-56" fill="none">
                <path d="M70 30c0 40 60 100 60 140" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />
                <path d="M130 30c0 40-60 100-60 140" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" opacity="0.35" />
                <path d="M70 55h60M66 90h68M64 125h72M70 160h60" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" opacity="0.8" />
                <circle cx="70" cy="30" r="5" fill="var(--primary)" />
                <circle cx="130" cy="170" r="5" fill="var(--primary)" />
                <circle cx="130" cy="30" r="4" fill="oklch(0.62 0.13 165)" />
                <circle cx="70" cy="170" r="4" fill="oklch(0.62 0.13 165)" />
              </svg>

              {/* Floating chips */}
              <motion.div
                animate={{ y: [0, -8, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -right-4 top-10 flex items-center gap-2 rounded-2xl border border-border/70 bg-card px-4 py-3 shadow-lg"
              >
                <span className="flex size-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
                  <ClipboardList className="size-4.5" />
                </span>
                <div>
                  <p className="text-xs font-bold">مسیر یادگیری</p>
                  <p className="text-[11px] text-muted-foreground">دوره، آزمون و مقالات</p>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, 8, 0] }}
                transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -left-6 top-1/3 flex items-center gap-2 rounded-2xl border border-border/70 bg-card px-4 py-3 shadow-lg"
              >
                <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
                  <Microscope className="size-4.5" />
                </span>
                <div>
                  <p className="text-xs font-bold">پژوهش و آزمایشگاه</p>
                  <p className="text-[11px] text-muted-foreground">تجربهٔ علمی تعاملی</p>
                </div>
              </motion.div>

              <motion.div
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
                className="absolute -bottom-4 right-8 flex items-center gap-2 rounded-2xl border border-border/70 bg-card px-4 py-3 shadow-lg"
              >
                <span className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-500">
                  <Gamepad2 className="size-4.5" />
                </span>
                <div>
                  <p className="text-xs font-bold">GENOVA LAB</p>
                  <p className="text-[11px] text-muted-foreground">آزمایشگاهت را بساز</p>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ── Learning ecosystem flow ─────────────────────────────────────── */}
      {isSectionVisible("ecosystem") && (
      <section className="border-y border-border/60 bg-card/50 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            kicker={ecosystem.kicker as string}
            title={ecosystem.title as string}
            description={ecosystem.description as string}
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {[
              ["مقالات", BookOpenCheck],
              ["آشنایی با برند", Sparkles],
              ["عضویت", Users],
              ["آزمون تعیین سطح", ClipboardList],
              ["پیشنهاد مسیر", Target],
              ["دوره و آزمون", GraduationCap],
              ["پیشرفت و مسیر بعدی", TrendingUp],
            ].map(([label, Icon], i) => (
              <motion.div
                key={label as string}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.05 }}
                className="relative flex flex-col items-center gap-2 rounded-2xl border border-border/60 bg-background px-3 py-5 text-center"
              >
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {(() => {
                    const I = Icon as typeof Users;
                    return <I className="size-5" />;
                  })()}
                </span>
                <span className="text-xs font-semibold leading-4">{label as string}</span>
                {i < 6 && (
                  <ChevronLeft className="absolute -left-3 top-1/2 hidden size-4 -translate-y-1/2 text-muted-foreground/50 lg:block" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* ── About Genova ────────────────────────────────────────────────── */}
      {isSectionVisible("aboutGenova") && (
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-emerald-500/10 p-8"
          >
            <div className="absolute -left-10 -top-10 size-40 rounded-full bg-primary/10 blur-2xl" />
            <div className="relative">
              <Badge variant="secondary" className="rounded-full">آکادمی علوم زیستی ژنوا</Badge>
              <div className="mt-6 grid grid-cols-2 gap-3">
                {[
                  { icon: Users, title: "تیم و همکاری", desc: "دانشجویان، متخصصان و فعالان علوم زیستی" },
                  { icon: Microscope, title: "دانش و پژوهش", desc: "یادگیری، پژوهش و تولید محتوای علمی" },
                  { icon: Sparkles, title: "نوآوری", desc: "ایده‌های علمی تا دستاورد واقعی" },
                  { icon: HeartHandshake, title: "مشارکت", desc: "رشد ژنوا با همراهی افراد توانمند" },
                ].map((item) => (
                  <div key={item.title} className="rounded-2xl border border-border/60 bg-background/70 p-4 backdrop-blur">
                    <item.icon className="size-5 text-primary" />
                    <p className="mt-2 text-sm font-bold">{item.title}</p>
                    <p className="mt-1 text-[11px] leading-5 text-muted-foreground">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>

          <div>
            <p className="mb-2 text-sm font-semibold text-primary">{aboutGenova.kicker as string}</p>
            <h2 className="text-2xl font-extrabold leading-9 tracking-tight sm:text-3xl text-balance">
              {aboutGenova.title as string}
            </h2>
            <div className="mt-4 space-y-3 text-sm leading-7 text-muted-foreground sm:text-[15px]">
              {aboutParagraphs.map((p) => (
                <p key={p}>{p}</p>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild className="rounded-full px-6">
                <ActionLink to={(aboutGenova.primaryButtonLink as string) || "/about"}>
                  {aboutGenova.primaryButtonText as string}
                  <ArrowLeft className="mr-2 size-4" />
                </ActionLink>
              </Button>
              <Button asChild variant="outline" className="rounded-full px-6">
                <ActionLink to={(aboutGenova.secondaryButtonLink as string) || "#collaborate"}>
                  <HeartHandshake className="ml-2 size-4" />
                  {aboutGenova.secondaryButtonText as string}
                </ActionLink>
              </Button>
            </div>
          </div>
        </div>
      </section>
      )}

      {/* ── Categories ──────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading
          kicker={catSec.kicker as string}
          title={catSec.title as string}
          actionLabel="همه دوره‌ها"
          actionTo="/courses"
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {(categories ?? []).map((cat) => {
            const a = accent(cat.accent);
            const Icon = iconFor(cat.icon);
            return (
              <Link
                key={cat._id}
                to={`/courses?category=${cat.slug}`}
                className={cn(
                  "group flex items-start gap-3 rounded-2xl border border-border/70 bg-card/70 p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/5",
                )}
              >
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white", a.grad)}>
                  <Icon className="size-5" />
                </span>
                <span>
                  <span className="block text-sm font-bold">{cat.name}</span>
                  <span className="mt-1 line-clamp-2 block text-xs leading-4 text-muted-foreground">
                    {cat.description}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ── Popular courses ─────────────────────────────────────────────── */}
      <section className="border-y border-border/60 bg-card/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            kicker={popSec.kicker as string}
            title={popSec.title as string}
            actionLabel="همه دوره‌ها"
            actionTo="/courses"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(heroCourses ?? []).map((course) => (
              <CourseCard key={course._id} course={course as any} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Diagnostic test CTA ─────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-primary to-emerald-700 p-8 text-white sm:p-12">
          <div className="absolute inset-0 bg-lab-grid opacity-20" />
          <div className="absolute -left-10 -top-10 size-48 rounded-full bg-white/10 blur-2xl" />
          <div className="relative grid gap-8 lg:grid-cols-2 lg:items-center">
            <div>
              <Badge className="mb-4 border-0 bg-white/15 text-white backdrop-blur">
                {diag.badge as string}
              </Badge>
              <h2 className="text-2xl font-extrabold leading-9 sm:text-3xl text-balance">
                {diag.title as string}
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-6 text-white/80 sm:text-[15px]">
                {diag.description as string}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button asChild size="lg" className="h-11 rounded-full bg-white px-6 text-primary hover:bg-white/90">
                  <Link to="/tests">
                    <Microscope className="ml-2 size-4" />
                    {diag.buttonText as string}
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  variant="ghost"
                  className="h-11 rounded-full px-6 text-white hover:bg-white/10 hover:text-white"
                >
                  <Link to="/daily-quiz">
                    <Zap className="ml-2 size-4" />
                    کوئیز امروز
                  </Link>
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-1">
              {(exams ?? []).slice(0, 3).map((exam) => (
                <Link
                  key={exam._id}
                  to={`/tests/${exam.slug}`}
                  className="group flex items-center justify-between rounded-2xl bg-white/10 px-5 py-4 backdrop-blur transition-colors hover:bg-white/15"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-white/15">
                      <ClipboardList className="size-4.5" />
                    </span>
                    <span>
                      <span className="block text-sm font-bold">{exam.title}</span>
                      <span className="block text-xs text-white/70">
                        {faNum(exam.questionCount)} سؤال · {faNum(exam.durationMinutes)} دقیقه
                      </span>
                    </span>
                  </span>
                  <PlayCircle className="size-5 text-white/70 transition-transform group-hover:scale-110" />
                </Link>
              ))}
              {exams && exams.length === 0 && (
                <div className="rounded-2xl bg-white/10 px-5 py-4 text-sm text-white/80">
                  به‌زودی آزمون‌های بیشتری اضافه می‌شود.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ── Daily quiz ──────────────────────────────────────────────────── */}
      {dailyQuiz && (
        <section className="border-y border-border/60 bg-card/40 py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <SectionHeading
              kicker={quiz.kicker as string}
              title={quiz.title as string}
              description={quiz.description as string}
              actionLabel="حل کوئیز امروز"
              actionTo="/daily-quiz"
            />
            <Card className="mx-auto max-w-3xl overflow-hidden border-border/70 shadow-sm">
              <CardContent className="p-6 sm:p-8">
                <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className={cn("rounded-full ring-1", accent(dailyQuiz.question.topic?.accent).chip)}>
                        {dailyQuiz.question.topic?.name}
                      </Badge>
                      <Badge variant="outline" className="rounded-full">
                        {faNum(dailyQuiz.points)} امتیاز
                      </Badge>
                    </div>
                    <p className="mt-3 text-base font-bold leading-7 sm:text-lg">
                      {dailyQuiz.question.text}
                    </p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {dailyQuiz.question.options.slice(0, 2).map((opt, i) => (
                        <span key={i} className="rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground">
                          {opt}
                        </span>
                      ))}
                      <span className="rounded-lg bg-muted px-3 py-1.5 text-xs text-muted-foreground">...</span>
                    </div>
                  </div>
                  <div className="shrink-0 text-center sm:text-left">
                    <Button asChild className="rounded-full px-6">
                      <Link to="/daily-quiz">
                        {dailyQuiz.myAnswer ? "مشاهده نتیجهٔ امروز" : "پاسخ بده"}
                        <ArrowLeft className="mr-2 size-4" />
                      </Link>
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      )}

      {/* ── Instructors ─────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading
          kicker={insSec.kicker as string}
          title={insSec.title as string}
          description={insSec.description as string}
          actionLabel="همه مدرس‌ها"
          actionTo="/instructors"
        />
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {(instructors ?? []).slice(0, 5).map((ins) => (
            <Link
              key={ins._id}
              to={`/instructors/${ins.slug}`}
              className="group rounded-2xl border border-border/70 bg-card/70 p-5 text-center transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/5"
            >
              <InstructorAvatar name={ins.name} accent={ins.accent} photoUrl={ins.photoUrl} className="mx-auto size-14 text-sm" />
              <p className="mt-3 text-sm font-bold leading-5 transition-colors group-hover:text-primary">
                {ins.name}
              </p>
              <p className="mt-1 line-clamp-2 text-xs leading-4 text-muted-foreground">{ins.title}</p>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Products ────────────────────────────────────────────────────── */}
      <section className="border-y border-border/60 bg-card/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            kicker={prodSec.kicker as string}
            title={prodSec.title as string}
            description={prodSec.description as string}
            actionLabel="همه محصولات"
            actionTo="/products"
          />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {(products ?? []).map((product) => (
              <ProductCard key={product._id} product={product as any} />
            ))}
          </div>
        </div>
      </section>

      {/* ── Articles (formerly Free content) ────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionHeading
          kicker={freeSec.kicker as string}
          title={freeSec.title as string}
          description={freeSec.description as string}
          actionLabel="همه مقالات"
          actionTo="/free-content"
        />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(articles ?? []).map((article) => (
            <ArticleCard key={article._id} article={article as any} />
          ))}
        </div>
      </section>

      {/* ── Promo banners: Virtual Lab (purple) + GENOVA LAB (teal) ──────── */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Virtual Lab */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45 }}
          >
            <Link
              to="/lab"
              className="group relative block overflow-hidden rounded-3xl border border-violet-400/30 bg-gradient-to-br from-violet-600 via-violet-700 to-fuchsia-700 p-6 shadow-lg shadow-violet-900/20 transition-transform hover:-translate-y-1"
            >
              <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_85%_15%,rgba(255,255,255,0.35),transparent_45%)]" />
              <span className="pointer-events-none absolute -left-6 -top-8 size-32 rounded-full bg-white/10 blur-2xl" />
              <div className="relative">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                    <FlaskConical className="size-3.5" />
                    Virtual Lab
                  </span>
                  <ArrowUpLeft className="size-5 text-white/80 transition-transform group-hover:-translate-x-1" />
                </div>
                <h3 className="mt-3 text-lg font-black text-white sm:text-xl">آزمایشگاه مجازی ژنوا</h3>
                <p className="mt-2 max-w-md text-[12px] leading-6 text-violet-50/90">
                  همه کارهای آزمایشگاهی را آنلاین انجام بده: پروتکل‌های گام‌به‌گام با تصحیح خودکار،
                  ماشین‌حساب رقت و مولاریته، شبیه‌ساز ژل الکتروفورز و میکروسکوپ، و دفتر آزمایشگاه.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["پروتکل تصحیح‌شده", "شبیه‌ساز ژل و میکروسکوپ", "دفتر آزمایشگاه"].map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-white/25 px-2.5 py-1 text-[10px] text-white/90"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-2 text-[10px] text-white/80">
                  <FlaskConical className="size-4" />
                  <Dna className="size-4" />
                  <span>تجزیه کن، آنالیز کن، کشف کن</span>
                </div>
              </div>
            </Link>
          </motion.div>

          {/* GENOVA LAB */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.08 }}
          >
            <Link
              to="/genova-lab"
              className="group relative block overflow-hidden rounded-3xl border border-teal-300/30 bg-gradient-to-br from-teal-600 via-emerald-700 to-slate-900 p-6 shadow-lg shadow-teal-900/20 transition-transform hover:-translate-y-1"
            >
              <div className="pointer-events-none absolute inset-0 opacity-40 [background-image:radial-gradient(circle_at_85%_15%,rgba(255,255,255,0.35),transparent_45%)]" />
              <span className="pointer-events-none absolute -left-6 -top-8 size-32 rounded-full bg-white/10 blur-2xl" />
              <div className="relative">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold text-white backdrop-blur">
                    <Gamepad2 className="size-3.5" />
                    GENOVA LAB • بازی رسمی ژنوا
                  </span>
                  <ArrowUpLeft className="size-5 text-white/80 transition-transform group-hover:-translate-x-1" />
                </div>
                <h3 className="mt-3 text-lg font-black text-white sm:text-xl">GENOVA LAB — آزمایشگاهت را بساز</h3>
                <p className="mt-2 max-w-md text-[12px] leading-6 text-teal-50/90">
                  وارد آزمایشگاه ایزومتریک خودت شو؛ تجهیزات را بچین و جابه‌جا کن، مأموریت‌های علمی را حل کن،
                  نمونه‌ها را کشف کن، مهارت‌هایت را ارتقا بده و آزمایشگاهت را گام‌به‌گام توسعه بده.
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {["آزمایشگاه تعاملی", "مأموریت علمی", "کشف و مجموعه", "ارتقای تجهیزات"].map((chip) => (
                    <span
                      key={chip}
                      className="rounded-full border border-white/25 px-2.5 py-1 text-[10px] text-white/90"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
                <div className="mt-3 flex items-center gap-2 text-[10px] text-white/80">
                  <Dna className="size-4" />
                  <span>Build Your Lab. Discover Science.</span>
                </div>
              </div>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* ── Advantages ──────────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <SectionHeading
          kicker={advSec.kicker as string}
          title={advSec.title as string}
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Target, title: "آزمون و تحلیل عملکرد", desc: "بعد از هر آزمون، درصد موضوعی (میکروب‌شناسی، ژنتیک، بیوشیمی...) و نقاط ضعف را می‌بینی." },
            { icon: Layers, title: "پکیج کامل، نه فقط ویدیو", desc: "هر دوره شامل جزوه، تست، فلش‌کارت، آزمون و جلسهٔ رفع اشکال است." },
            { icon: HeartHandshake, title: "همراهی واقعی", desc: "تیم ژنوا خودش دانشجوی همین رشته‌هاست؛ پشتیبانی و راهنمایی از جنس تجربهٔ مستقیم." },
            { icon: LineChart, title: "پیشرفت قابل اندازه‌گیری", desc: "پروفایل یادگیری شخصی تو ساخته می‌شود و مسیر بعدی بر اساس نقاط قوت و ضعف پیشنهاد می‌شود." },
          ].map((f) => (
            <Card key={f.title} className="border-border/70 bg-card/70 shadow-sm">
              <CardContent className="p-6">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  <f.icon className="size-5" />
                </span>
                <h3 className="mt-4 text-[15px] font-bold">{f.title}</h3>
                <p className="mt-2 text-[13px] leading-6 text-muted-foreground">{f.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* ── Active features ──────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-3">
          {[
            { icon: Bot, title: "AI Tutor تخصصی", desc: "پاسخ به سؤالات علوم زیستی در سطح دلخواه، مبتنی بر محتوای تأییدشدهٔ آکادمی ژنوا — همین الان فعاله.", to: "/ai-chat" },
            { icon: Send, title: "ربات تلگرام", desc: "کوئیز روزانه، یادآوری کلاس، اطلاع‌رسانی و دیکشنری در تلگرام — ما رو دنبال کنید.", href: "https://t.me/genova_iaut" },
            { icon: Sparkles, title: "مسیر یادگیری شخصی", desc: "پیشنهاد خودکار ویدیو، فلش‌کارت و آزمون بر اساس پروفایل یادگیری تو — فعال و آماده استفاده.", to: "/dashboard" },
          ].map((f) => (
            <Link
              key={f.title}
              to={(f as any).to || "/"}
              target={(f as any).href ? "_blank" : undefined}
              rel={(f as any).href ? "noopener noreferrer" : undefined}
              className="group flex items-start gap-4 rounded-2xl border border-border bg-card p-6 transition-all hover:border-primary/50 hover:shadow-md"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <f.icon className="size-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold">{f.title}</h3>
                <p className="mt-1.5 text-[13px] leading-6 text-muted-foreground">{f.desc}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ── Testimonials ────────────────────────────────────────────────── */}
      <section className="border-y border-border/60 bg-card/40 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <SectionHeading
            kicker={testSec.kicker as string}
            title={testSec.title as string}
          />
          <TestimonialMarquee items={testimonials ?? []} />
        </div>
      </section>

      {/* ── Collaboration ───────────────────────────────────────────────── */}
      {isSectionVisible("collaborate") && (
      <section id="collaborate" className="mx-auto max-w-7xl scroll-mt-24 px-4 py-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-primary/20 bg-gradient-to-l from-primary via-teal-700 to-emerald-800 p-8 text-white sm:p-12">
          <div className="absolute inset-0 bg-lab-grid opacity-20" />
          <div className="absolute -right-16 -top-16 size-56 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-20 -left-10 size-56 rounded-full bg-emerald-300/10 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div>
              <Badge className="mb-4 border-0 bg-white/15 text-white backdrop-blur">
                <HeartHandshake className="ml-1.5 size-3.5" />
                {collab.kicker as string}
              </Badge>
              <h2 className="text-2xl font-extrabold leading-9 sm:text-3xl text-balance">
                {collab.title as string}
              </h2>
              <div className="mt-4 space-y-3 text-sm leading-7 text-white/85 sm:text-[15px]">
                {collabParagraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
              <div className="mt-6">
                <Button asChild size="lg" className="h-12 rounded-full bg-white px-7 text-primary hover:bg-white/90">
                  <ActionLink to={(collab.buttonLink as string) || "/about"}>
                    {collab.buttonText as string}
                    <ArrowLeft className="mr-2 size-4" />
                  </ActionLink>
                </Button>
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
              {[
                { icon: Users, title: "ارتباطات علمی", desc: "گفت‌وگو و هم‌افزایی با دانشجویان، پژوهشگران و مدرسان" },
                { icon: FlaskConical, title: "پروژه‌های مشترک", desc: "اجرای پروژه‌های علمی و فناورانه در حوزه علوم زیستی" },
                { icon: GraduationCap, title: "دوره‌ها و کارگاه‌ها", desc: "برگزاری دوره‌ها و کارگاه‌های تخصصی مشترک" },
                { icon: Award, title: "رشد و نوآوری", desc: "ایجاد فرصت‌های تازه برای یادگیری و خلق ارزش" },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
                    <item.icon className="size-4.5" />
                  </span>
                  <div>
                    <p className="text-sm font-bold">{item.title}</p>
                    <p className="mt-0.5 text-[11px] leading-5 text-white/75">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      )}

      {/* ── Community CTA ───────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-2 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-border/70 bg-gradient-to-br from-card to-muted/60 p-8 text-center sm:p-14">
          <div className="absolute inset-0 bg-lab-grid opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent)]" />
          <div className="relative">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Dna className="size-7" />
            </span>
            <h2 className="mx-auto mt-5 max-w-2xl text-2xl font-extrabold leading-9 sm:text-3xl text-balance">
              {cta.title as string}
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-muted-foreground sm:text-[15px]">
              {cta.description as string}
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg" className="h-12 rounded-full px-8 text-[15px]">
                <ActionLink to={(cta.buttonLink as string) || "/auth?returnTo=%2Fdashboard"}>
                  {cta.buttonText as string}
                  <ArrowUpLeft className="mr-2 size-4" />
                </ActionLink>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-12 rounded-full px-8 text-[15px]">
                <ActionLink to={(cta.secondaryButtonLink as string) || "/about"}>
                  <Users className="ml-2 size-4" />
                  {cta.secondaryButtonText as string}
                </ActionLink>
              </Button>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-500" /> عضویت رایگان
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-500" /> دسترسی فوری به منابع
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-500" /> همراهی واقعی تیم ژنوا
              </span>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}
