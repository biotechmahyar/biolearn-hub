import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import {
  ArrowLeft,
  CheckCircle2,
  Coins,
  Flame,
  Play,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  XCircle,
  Zap,
} from "lucide-react";
import { api } from "@/convex/_generated/api";
import { Button } from "@/components/ui/button";
import { spriteUrl } from "@/lib/genova-lab/sprites";
import { faNum } from "@/lib/format";
import { cn } from "@/lib/utils";
import { playUiSound } from "@/lib/genova-lab/sound";
import type { AnswerChallengeResult, StartChallengeResult } from "@/lib/genova-lab/types";

type Phase = "idle" | "playing" | "done";
type FinalResult = Extract<AnswerChallengeResult, { done: true }>;

type Feedback = {
  chosen: string;
  correct: boolean;
  correctOptionId: string;
  explanation: string;
  combo: number;
  final: boolean;
};

function makeRequestId() {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch {
    // fall through
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function ShiftGame({
  soundOn,
  onLevelUp,
  onExit,
}: {
  soundOn: boolean;
  onLevelUp: (info: { level: number; title: string }) => void;
  onExit?: () => void;
}) {
  const startChallenge = useMutation(api.genovaLab.startChallenge);
  const answerChallenge = useMutation(api.genovaLab.answerChallenge);

  const [phase, setPhase] = useState<Phase>("idle");
  const [session, setSession] = useState<StartChallengeResult | null>(null);
  const [qIndex, setQIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);
  const [result, setResult] = useState<FinalResult | null>(null);
  const [starting, setStarting] = useState(false);
  const [limiting, setLimiting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [lastAttemptUsed, setLastAttemptUsed] = useState(0);

  const busyRef = useRef(false);
  const deadlineRef = useRef(0);
  const advanceRef = useRef<number | null>(null);
  const phaseRef = useRef<Phase>("idle");
  phaseRef.current = phase;

  const clearAdvance = () => {
    if (advanceRef.current) {
      window.clearTimeout(advanceRef.current);
      advanceRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearAdvance();
    };
  }, []);

  const begin = useCallback(async () => {
    if (starting) return;
    setStarting(true);
    setStartError(null);
    setResult(null);
    setFeedback(null);
    setChosen(null);
    try {
      const res = (await startChallenge({})) as StartChallengeResult;
      setSession(res);
      setQIndex(res.index);
      setLastAttemptUsed(res.usedToday);
      setLimiting(res.usedToday >= res.dailyLimit);
      setPhase("playing");
      playUiSound("click", soundOn);
      if (res.resumed) toast("شیفت نیمه‌کارهٔ قبلی ادامه پیدا کرد.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "شروع شیفت سریع انجام نشد.";
      setStartError(message);
      if (message.includes("سهمیه")) setLimiting(true);
      playUiSound("error", soundOn);
      toast.error(message);
    } finally {
      setStarting(false);
    }
  }, [startChallenge, soundOn, starting]);

  const submit = useCallback(
    async (optionId: string) => {
      if (!session || busyRef.current || feedback) return;
      const question = session.questions[qIndex];
      if (!question) return;
      busyRef.current = true;
      setChosen(optionId);
      try {
        const res = (await answerChallenge({
          challengeId: session.challengeId as never,
          questionId: question.id,
          optionId,
          requestId: makeRequestId(),
        })) as AnswerChallengeResult;
        const fb: Feedback = {
          chosen: optionId,
          correct: res.correct,
          correctOptionId: res.correctOptionId,
          explanation: res.explanation,
          combo: res.combo,
          final: res.done,
        };
        setFeedback(fb);
        playUiSound(res.correct ? "success" : "error", soundOn);
        if (res.done) {
          playUiSound("reward", soundOn);
          setResult(res);
          advanceRef.current = window.setTimeout(() => {
            setPhase("done");
            setFeedback(null);
            busyRef.current = false;
            if (res.rewards.levelUp) {
              playUiSound("levelup", soundOn);
              onLevelUp({ level: res.rewards.newLevel, title: res.rewards.newTitle });
            }
          }, 1700);
        } else {
          advanceRef.current = window.setTimeout(() => {
            setQIndex(res.index);
            setFeedback(null);
            setChosen(null);
            busyRef.current = false;
          }, 1600);
        }
      } catch (error) {
        busyRef.current = false;
        setChosen(null);
        playUiSound("error", soundOn);
        toast.error(error instanceof Error ? error.message : "ثبت پاسخ انجام نشد.");
      }
    },
    [answerChallenge, feedback, onLevelUp, qIndex, session, soundOn],
  );

  // Per-question countdown. Only runs while a question is active.
  useEffect(() => {
    if (phase !== "playing" || !session || feedback) return;
    const total = session.secondsPerQuestion * 1000;
    deadlineRef.current = Date.now() + total;
    setTimeLeft(total);
    const tick = window.setInterval(() => {
      const remaining = Math.max(0, deadlineRef.current - Date.now());
      setTimeLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(tick);
        void submit("timeout");
      }
    }, 100);
    return () => window.clearInterval(tick);
  }, [phase, session, feedback, qIndex, submit]);

  if (phase === "idle") {
    return (
      <div className="space-y-3">
        <div className="relative overflow-hidden rounded-[30px] border border-amber-300/25 bg-gradient-to-br from-[#12241f] via-[#0a1a17] to-[#241804] p-5 text-white shadow-[0_30px_70px_-34px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.08)]">
          <div className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(circle_at_85%_0%,rgba(251,191,36,0.28),transparent_45%),radial-gradient(circle_at_5%_95%,rgba(45,212,191,0.24),transparent_45%)]" />
          {(() => {
            const gear = ["microscope", "pcr_thermocycler", "erlenmeyer_flask"]
              .map((d) => ({ d, src: spriteUrl(d) }))
              .filter((g) => g.src);
            return gear.length ? (
              <div className="pointer-events-none absolute left-3 top-4 hidden items-end gap-1 opacity-90 sm:flex">
                {gear.map((g, i) => (
                  <img
                    key={g.d}
                    src={g.src}
                    alt=""
                    className={cn(
                      "object-contain drop-shadow-[0_14px_18px_rgba(0,0,0,0.55)]",
                      i === 0 ? "size-24 -rotate-3" : i === 1 ? "size-20 translate-y-1 rotate-2" : "size-[68px] translate-y-2",
                    )}
                  />
                ))}
              </div>
            ) : null;
          })()}
          <div className="relative sm:pr-0">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/15 px-3 py-1 text-[10px] font-bold text-amber-200">
              <Zap className="size-3.5" /> حالت سریع بازی
            </span>
            <h2 className="mt-3 text-2xl font-black leading-tight sm:max-w-[55%]">
              شیفت سریع <span className="text-amber-300">آزمایشگاه</span>
            </h2>
            <p className="mt-2 text-[12px] leading-6 text-white/70 sm:max-w-[60%]">
              شش سؤال علمی، هر کدام فقط ۱۲ ثانیه. سریع‌تر و درست‌تر جواب بده تا کمبو بسازی و پاداش بیشتری بگیری.
              آخر شیفت، همهٔ پاداش‌ها یک‌جا به حسابت اضافه می‌شود.
            </p>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center">
              {[
                { icon: Timer, value: `${faNum(12)} ثانیه`, label: "برای هر سؤال" },
                { icon: Flame, value: "کمبو", label: "پاسخ درست پشت‌سرهم" },
                { icon: Trophy, value: `${faNum(3)} شیفت`, label: "در هر روز" },
              ].map((s) => (
                <div key={s.label} className="rounded-2xl border border-white/10 bg-white/8 px-2 py-3 backdrop-blur">
                  <s.icon className="mx-auto size-4 text-amber-300" />
                  <p className="mt-1.5 text-sm font-black">{s.value}</p>
                  <p className="mt-0.5 text-[9px] leading-3 text-teal-100/70">{s.label}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-2 text-[10px] text-teal-100/80">
              <span className="rounded-full bg-white/10 px-2.5 py-1">+{faNum(6)} XP برای هر پاسخ درست</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1">+{faNum(2)} سکه برای هر پاسخ درست</span>
              <span className="rounded-full bg-white/10 px-2.5 py-1">جایزهٔ کمبو و شیفت بی‌نقص</span>
            </div>
            <Button
              size="lg"
              className="mt-5 h-12 w-full rounded-full bg-gradient-to-l from-amber-400 to-orange-400 text-slate-950 shadow-lg shadow-amber-900/30 hover:from-amber-300 hover:to-orange-300"
              disabled={starting || limiting}
              onClick={begin}
            >
              <Play className="ml-2 size-4" />
              {starting ? "در حال آماده‌سازی…" : limiting ? "سهمیهٔ امروز تمام شد" : "شروع شیفت سریع"}
            </Button>
            {startError && (
              <p className="mt-2 text-center text-[11px] text-amber-200">{startError}</p>
            )}
            {limiting && !startError && (
              <p className="mt-2 text-center text-[10px] text-teal-100/70">فردا دوباره سه شیفت تازه در دسترس است.</p>
            )}
          </div>
        </div>
        <div className="rounded-[24px] border border-white/[0.08] bg-white/[0.04] p-3.5">
          <p className="text-[11px] leading-6 text-muted-foreground">
            سؤال‌های شیفت سریع از میکروبیولوژی، زیست‌شناسی مولکولی، ژنتیک، زیست‌شناسی سلولی، بیوشیمی و
            تکنیک‌های آزمایشگاهی انتخاب می‌شوند. پاسخ هر سؤال سمت سرور بررسی می‌شود و توضیح کوتاه آن را
            بلافاصله می‌بینی؛ پس حتی اگر اشتباه جواب بدهی، یک نکتهٔ تازه یاد می‌گیری.
          </p>
        </div>
      </div>
    );
  }

  if (phase === "done" && result) {
    const { rewards } = result;
    const remaining = Math.max(0, (session?.dailyLimit ?? 3) - lastAttemptUsed);
    return (
      <div className="space-y-3">
        <div className="relative overflow-hidden rounded-[30px] border border-amber-300/30 bg-gradient-to-br from-[#241a06] via-[#0a1c18] to-[#06120f] p-5 text-center text-white shadow-[0_30px_70px_-34px_rgba(0,0,0,0.95)]">
          <div className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(circle_at_50%_0%,rgba(251,191,36,0.32),transparent_60%)]" />
          <div className="relative">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg">
              {rewards.allCorrect ? <Trophy className="size-7" /> : <Sparkles className="size-7" />}
            </span>
            <p className="mt-3 text-xs font-bold text-amber-300">
              {rewards.allCorrect ? "شیفت بی‌نقص!" : "شیفت سریع کامل شد"}
            </p>
            <p className="mt-1 text-4xl font-black">
              {faNum(rewards.correctCount)}
              <span className="text-lg font-bold text-muted-foreground"> / {faNum(rewards.totalQuestions)}</span>
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">پاسخ درست · بهترین کمبو: {faNum(rewards.bestCombo)}</p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-2xl border border-teal-400/25 bg-teal-400/10 px-3 py-2.5">
                <p className="text-[10px] text-teal-200/70">تجربه</p>
                <p className="text-lg font-black text-teal-200">+{faNum(rewards.xp)} XP</p>
              </div>
              <div className="rounded-2xl border border-amber-400/25 bg-amber-400/10 px-3 py-2.5">
                <p className="text-[10px] text-amber-200/70">سکهٔ آزمایشگاه</p>
                <p className="text-lg font-black text-amber-200">+{faNum(rewards.coins)}</p>
              </div>
            </div>
            {rewards.levelUp && (
              <p className="mt-3 rounded-2xl bg-primary/10 px-3 py-2 text-[11px] font-bold text-primary">
                سطح جدید: {faNum(rewards.newLevel)} — {rewards.newTitle}
              </p>
            )}
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <Button
                className="h-11 flex-1 rounded-full border border-amber-200/40 bg-gradient-to-l from-amber-300 via-amber-400 to-orange-400 text-[#241503] hover:from-amber-200 hover:to-orange-300"
                disabled={starting || remaining <= 0}
                onClick={begin}
              >
                <RotateCcw className="ml-1.5 size-4" />
                {remaining <= 0 ? "سهمیهٔ امروز تمام شد" : starting ? "در حال آماده‌سازی…" : `شیفت جدید (${faNum(remaining)} باقی‌مانده)`}
              </Button>
              <Button
                variant="outline"
                className="h-11 flex-1 rounded-full border-white/15 bg-white/[0.05] text-white hover:bg-white/10 hover:text-white"
                onClick={() => {
                  setPhase("idle");
                  setSession(null);
                  setResult(null);
                  setFeedback(null);
                  setChosen(null);
                  onExit?.();
                }}
              >
                بازگشت به آزمایشگاه
                <ArrowLeft className="mr-1.5 size-4" />
              </Button>
            </div>
            {startError && <p className="mt-2 text-[11px] text-rose-300">{startError}</p>}
          </div>
        </div>
      </div>
    );
  }

  const question = session?.questions[qIndex];
  if (!session || !question) {
    return (
      <div className="rounded-2xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
        در حال آماده‌سازی سؤال‌ها…
      </div>
    );
  }

  const totalMs = session.secondsPerQuestion * 1000;
  const timePercent = Math.max(0, Math.min(100, (timeLeft / totalMs) * 100));
  const seconds = Math.ceil(timeLeft / 1000);
  const timerTone = timePercent > 55 ? "bg-emerald-500" : timePercent > 25 ? "bg-amber-500" : "bg-rose-500";
  const answered = !!feedback;

  const optionClass = (id: string) => {
    if (!answered) {
      return chosen === id
        ? "border-amber-300/60 bg-amber-400/15 text-white"
        : "border-white/10 bg-white/[0.05] text-white/90 hover:border-amber-300/50 hover:bg-amber-400/10";
    }
    if (id === feedback!.correctOptionId) {
      return "border-emerald-400 bg-emerald-500/15 text-emerald-100";
    }
    if (id === feedback!.chosen) {
      return "border-rose-400 bg-rose-500/15 text-rose-100";
    }
    return "border-white/[0.06] bg-white/[0.02] text-white/35";
  };

  return (
    <div className="space-y-3">
      <div className="relative overflow-hidden rounded-[30px] border border-teal-300/20 bg-gradient-to-br from-[#11241f] via-[#0a1a17] to-[#1d1505] p-4 text-white shadow-[0_30px_70px_-34px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.08)]">
        <div className="pointer-events-none absolute inset-0 opacity-70 [background-image:radial-gradient(circle_at_85%_0%,rgba(251,191,36,0.22),transparent_45%),radial-gradient(circle_at_5%_100%,rgba(45,212,191,0.2),transparent_45%)]" />
        <div className="relative">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {session.questions.map((_, i) => (
                <span
                  key={i}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    i < qIndex ? "w-3 bg-emerald-400" : i === qIndex ? "w-7 bg-amber-300" : "w-3 bg-white/20",
                  )}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              {feedback && feedback.combo > 1 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-400/20 px-2.5 py-1 text-[10px] font-black text-orange-200">
                  <Flame className="size-3.5" /> کمبو ×{faNum(feedback.combo)}
                </span>
              )}
              <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-teal-100">
                سؤال {faNum(qIndex + 1)} از {faNum(session.questions.length)}
              </span>
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Timer className={cn("size-4", seconds <= 3 ? "text-rose-300" : "text-amber-300")} />
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/15">
              <div
                className={cn("h-full rounded-full transition-[width] duration-100 ease-linear", timerTone)}
                style={{ width: `${answered ? 0 : timePercent}%` }}
              />
            </div>
            <span className={cn("w-6 text-left text-xs font-black tabular-nums", seconds <= 3 ? "text-rose-300" : "text-white")}>
              {faNum(answered ? 0 : seconds)}
            </span>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="rounded-full bg-teal-400/15 px-2.5 py-1 text-[10px] font-semibold text-teal-100">{question.skillName}</span>
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] text-teal-100/80">{question.difficulty}</span>
          </div>
          <h3 className="mt-2.5 text-base font-extrabold leading-8 sm:text-lg">{question.prompt}</h3>
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {question.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            disabled={answered}
            onClick={() => submit(opt.id)}
            className={cn(
              "flex items-center gap-2.5 rounded-2xl border px-3.5 py-3 text-right text-[12px] font-semibold leading-6 transition-all active:scale-[0.99] disabled:cursor-default",
              optionClass(opt.id),
            )}
          >
            <span
              className={cn(
                "flex size-6 shrink-0 items-center justify-center rounded-lg border text-[10px] font-black",
                answered && opt.id === feedback!.correctOptionId
                  ? "border-emerald-500 bg-emerald-500 text-white"
                  : answered && opt.id === feedback!.chosen
                    ? "border-rose-500 bg-rose-500 text-white"
                    : "border-current/20 bg-background/60",
              )}
            >
              {answered && opt.id === feedback!.correctOptionId ? (
                <CheckCircle2 className="size-3.5" />
              ) : answered && opt.id === feedback!.chosen ? (
                <XCircle className="size-3.5" />
              ) : (
                opt.id.toUpperCase()
              )}
            </span>
            <span className="flex-1">{opt.label}</span>
          </button>
        ))}
      </div>

      {feedback && (
        <div
          className={cn(
            "rounded-[24px] border p-3.5 text-[12px] leading-6",
            feedback.correct
              ? "border-emerald-400/30 bg-emerald-500/10 text-emerald-100"
              : "border-rose-400/30 bg-rose-500/10 text-rose-100",
          )}
        >
          <p className="flex items-center gap-1.5 text-sm font-extrabold">
            {feedback.correct ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
            {feedback.correct
              ? feedback.combo > 1
                ? `درست بود! کمبو ×${faNum(feedback.combo)}`
                : "درست بود!"
              : feedback.chosen === "timeout"
                ? "زمان تمام شد!"
                : "پاسخ درست نبود"}
          </p>
          <p className="mt-1.5 text-white/80">{feedback.explanation}</p>
          <p className="mt-2 text-[10px] text-white/40">
            {feedback.final ? "در حال محاسبهٔ پاداش شیفت…" : "سؤال بعدی به‌زودی…"}
          </p>
        </div>
      )}
    </div>
  );
}
