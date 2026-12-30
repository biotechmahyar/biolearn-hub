import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { toast } from "sonner";
import { CheckCircle2, ChevronRight, Loader2, RotateCcw, Sparkles, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { faNum } from "@/lib/format";
import { ExerciseView, type AnswerFeedback, type GenotabExercise } from "./ExerciseView";

interface ExamResult {
  score: number;
  total: number;
  percent: number;
  passCount: number;
  passed: boolean;
  firstPass: boolean;
  xpEarned: number;
}

export function ExamPlayer({
  kind,
  chapterId,
  courseSlug,
  embedded = false,
  onExit,
}: {
  kind: "chapter" | "course";
  chapterId?: string;
  courseSlug?: string;
  embedded?: boolean;
  onExit: () => void;
}) {
  const view = useQuery(api.genotabLearning.examView, { kind, chapterId, courseSlug });
  const gradeOne = useMutation(api.genotabLearning.gradeOne);
  const submitExam = useMutation(api.genotabLearning.submitExam);

  const [started, setStarted] = useState(false);
  const [index, setIndex] = useState(0);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [pending, setPending] = useState(false);
  const [answers, setAnswers] = useState<{ exerciseId: string; response: string }[]>([]);
  const [result, setResult] = useState<ExamResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const lastResponse = useRef("");
  const mainRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
  }, [index, feedback, result, started]);

  if (view === undefined) {
    return (
      <div className={cn("gt-app dark flex items-center justify-center bg-[var(--gt-bg)]", embedded ? "absolute inset-0" : "min-h-screen")}>
        <Loader2 className="size-6 animate-spin text-emerald-300" />
      </div>
    );
  }
  if (view === null) {
    return (
      <div className={cn("gt-app dark flex flex-col items-center justify-center bg-[var(--gt-bg)] p-6 text-center", embedded ? "absolute inset-0" : "min-h-screen")}>
        <p className="text-sm font-bold text-white/70">آزمون در دسترس نیست.</p>
        <button type="button" onClick={onExit} className="mt-3 rounded-full bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 px-5 py-2 text-xs font-black text-[#241503]">
          بازگشت
        </button>
      </div>
    );
  }

  const question = view.questions[index] as GenotabExercise | undefined;

  const submitAnswer = async (exercise: GenotabExercise, response: string) => {
    setPending(true);
    try {
      const row = await gradeOne({ exerciseId: exercise.id, response });
      setFeedback({ correct: row.correct, explain: row.explain, correctAnswer: row.correctAnswer, xp: row.xp, hearts: row.hearts });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ثبت پاسخ ناموفق بود.");
    } finally {
      setPending(false);
    }
  };

  const next = async () => {
    if (!question) return;
    const collected = [...answers, { exerciseId: question.id, response: lastResponse.current }];
    setAnswers(collected);
    setFeedback(null);
    if (index < view.questions.length - 1) {
      setIndex(index + 1);
      return;
    }
    setSubmitting(true);
    try {
      const res = await submitExam({ kind, chapterId, courseSlug, answers: collected });
      setResult(res);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "ثبت آزمون ناموفق بود.");
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    return (
      <div
        className={cn(
          "gt-app dark relative overflow-hidden bg-[var(--gt-bg)] px-4 py-8",
          embedded ? "gt-scroll absolute inset-0 touch-pan-y overflow-y-auto overscroll-contain" : "min-h-screen",
        )}
        dir="rtl"
      >
        <div className="pointer-events-none absolute -top-32 right-1/4 size-[460px] rounded-full bg-emerald-500/15 blur-[140px]" />
        <section className="relative mx-auto w-full max-w-lg rounded-[28px] border border-white/10 bg-white/[0.045] p-6 text-center shadow-[0_28px_60px_-32px_rgba(0,0,0,0.95)] backdrop-blur">
          <span className={cn("mx-auto flex size-16 items-center justify-center rounded-full", result.passed ? "bg-emerald-50" : "bg-rose-50")}>
            {result.passed ? <CheckCircle2 className="size-8 text-emerald-600" /> : <XCircle className="size-8 text-rose-500" />}
          </span>
          <h2 className="mt-2 text-[16px] font-extrabold text-slate-900">{result.passed ? "قبول شدید" : "این بار قبول نشدید"}</h2>
          <p className="mt-1 text-[11.5px] text-slate-500">
            {faNum(result.score)} از {faNum(result.total)} پاسخ درست ({faNum(result.percent)}٪) — حد قبولی {faNum(result.passCount)} پاسخ
          </p>
          {result.xpEarned > 0 ? (
            <span className="mt-3 inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1.5 text-[11px] font-extrabold text-amber-700">
              <Sparkles className="size-3.5" /> +{faNum(result.xpEarned)} XP
            </span>
          ) : null}
          {result.passed && !result.firstPass ? (
            <p className="mt-2 text-[10.5px] text-slate-400">این آزمون قبلاً قبول شده بود؛ XP تکرار تعلق نمی‌گیرد.</p>
          ) : null}
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setAnswers([]);
                setIndex(0);
                setStarted(true);
              }}
              className="flex-1 cursor-pointer rounded-full border-2 border-slate-200 px-4 py-3 text-[12px] font-extrabold text-slate-600 hover:bg-slate-50"
            >
              <RotateCcw className="ml-1 inline size-3.5" /> تلاش دوباره
            </button>
            <button
              type="button"
              onClick={onExit}
              className="flex-1 cursor-pointer rounded-full border-b-4 border-emerald-800 bg-[#12B76A] px-4 py-3 text-[12px] font-extrabold text-white transition-transform hover:-translate-y-0.5"
            >
              بازگشت به مسیر
            </button>
          </div>
        </section>
      </div>
    );
  }

  if (!started) {
    return (
      <div
        className={cn(
          "gt-app dark relative overflow-hidden bg-[var(--gt-bg)] px-4 py-8",
          embedded ? "gt-scroll absolute inset-0 touch-pan-y overflow-y-auto overscroll-contain" : "min-h-screen",
        )}
        dir="rtl"
      >
        <div className="pointer-events-none absolute -top-32 right-1/4 size-[460px] rounded-full bg-emerald-500/15 blur-[140px]" />
        <section className="relative mx-auto w-full max-w-lg rounded-[28px] border border-white/10 bg-white/[0.045] p-6 text-center shadow-[0_28px_60px_-32px_rgba(0,0,0,0.95)] backdrop-blur">
          <span className="mx-auto flex size-16 items-center justify-center rounded-[22px] border border-amber-300/25 bg-amber-400/10 text-3xl">📝</span>
          <h1 className="mt-3 text-[15px] font-extrabold text-slate-900">{view.titleFa}</h1>
          <p className="mt-2 text-[11.5px] leading-6 text-slate-500">
            {faNum(view.count)} سؤال تصادفی از بانک سؤالات این {kind === "chapter" ? "فصل" : "دوره"} — بدون محدودیت تعداد تلاش.
            حد قبولی {faNum(view.passCount)} پاسخ درست است.
          </p>
          <p className="mt-1 text-[10.5px] text-slate-400">
            تلاش‌های قبلی: {faNum(view.attempts)} {view.bestPercent > 0 ? `· بهترین نمره ${faNum(view.bestPercent)}٪` : ""}
          </p>
          <div className="mt-4 flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={onExit}
              className="flex-1 cursor-pointer rounded-full border-2 border-slate-200 px-4 py-3 text-[12px] font-extrabold text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight className="ml-1 inline size-3.5" /> بازگشت
            </button>
            <button
              type="button"
              onClick={() => setStarted(true)}
              className="flex-1 cursor-pointer rounded-full border-b-4 border-emerald-800 bg-[#12B76A] px-4 py-3 text-[12px] font-extrabold text-white transition-transform hover:-translate-y-0.5"
            >
              شروع آزمون
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "gt-app dark relative flex flex-col overflow-hidden bg-[var(--gt-bg)] text-white",
        embedded ? "absolute inset-0" : "min-h-screen",
      )}
      dir="rtl"
    >
      <div className="pointer-events-none absolute -top-40 right-1/4 size-[520px] rounded-full bg-emerald-500/15 blur-[150px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-20 size-[440px] rounded-full bg-amber-500/10 blur-[150px]" />
      <header className="sticky top-0 z-20 shrink-0 border-b border-white/10 bg-[var(--gt-header)] text-white backdrop-blur-xl">
        <div className="mx-auto flex max-w-2xl items-center gap-2 px-4 py-2.5">
          <button
            type="button"
            onClick={onExit}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-2xl border border-white/10 bg-white/[0.06] hover:bg-white/10"
            title="خروج از آزمون"
          >
            <ChevronRight className="size-4" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[11px] font-extrabold text-white">{view.titleFa}</p>
            <p className="text-[9px] font-semibold text-white/70">سؤال {faNum(index + 1)} از {faNum(view.questions.length)}</p>
          </div>
          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/25">
            <div className="h-full rounded-full bg-white" style={{ width: `${Math.round(((index + 1) / view.questions.length) * 100)}%` }} />
          </div>
        </div>
      </header>
      <main
        ref={mainRef}
        className={cn(
          "gt-scroll relative z-10 mx-auto w-full max-w-2xl flex-1 px-4 py-5",
          embedded && "min-h-0 touch-pan-y overflow-y-auto overscroll-contain pb-28",
        )}
        style={embedded ? { WebkitOverflowScrolling: "touch", touchAction: "pan-y", overflowY: "auto", minHeight: 0 } : undefined}
      >

      {question ? (
        <ExerciseView
          key={question.id}
          exercise={question}
          index={index}
          total={view.questions.length}
          feedback={feedback}
          pending={pending}
          onSubmit={(response) => {
            lastResponse.current = response;
            void submitAnswer(question, response);
          }}
          onNext={() => void next()}
          nextLabel={index === view.questions.length - 1 ? "ثبت آزمون" : "سؤال بعدی"}
        />
      ) : null}

      {submitting ? (
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] font-bold text-slate-500">
          <Loader2 className="size-3.5 animate-spin" /> در حال تصحیح آزمون…
        </p>
      ) : null}
      </main>
    </div>
  );
}
