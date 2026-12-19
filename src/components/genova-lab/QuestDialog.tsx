import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Coins,
  Dna,
  FlaskConical,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Trophy,
  XCircle,
} from "lucide-react";
import { OptionArt, QuestVisual } from "./QuestVisual";
import type { LabQuest, SubmitResult } from "@/lib/genova-lab/types";
import { faNum } from "@/lib/format";
import { cn } from "@/lib/utils";

type Props = {
  quest: LabQuest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (quest: LabQuest, stepIndex: number, answer: string) => Promise<SubmitResult>;
};

export function QuestDialog({ quest, open, onOpenChange, onSubmit }: Props) {
  const [stepIndex, setStepIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<SubmitResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!quest) return;
    setStepIndex(Math.min(quest.progress.step, Math.max(0, quest.steps.length - 1)));
    setSelected(null);
    setOrder([]);
    setFeedback(null);
    setSubmitting(false);
  }, [quest?.id, open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!quest) return null;

  const step = quest.steps[Math.min(stepIndex, quest.steps.length - 1)];
  const isSequence = step?.kind === "sequence";
  const answer = isSequence ? order.join(",") : (selected ?? "");
  const waitingNext = !!feedback && feedback.correct && !feedback.done;

  const resetInput = () => {
    setSelected(null);
    setOrder([]);
  };

  const handleOption = (id: string) => {
    if (submitting || waitingNext || (feedback && feedback.correct)) return;
    if (isSequence) {
      if (order.includes(id)) return;
      setOrder((prev) => [...prev, id]);
    } else {
      setSelected(id);
    }
  };

  const handleSubmit = async () => {
    if (!answer || submitting) return;
    setSubmitting(true);
    try {
      const result = await onSubmit(quest, stepIndex, answer);
      setFeedback(result);
    } catch {
      // The parent shows a toast with the server message.
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (feedback && feedback.correct && !feedback.done) {
      setStepIndex(feedback.step);
      setFeedback(null);
      resetInput();
    }
  };

  const handleRetry = () => {
    setFeedback(null);
    resetInput();
  };

  const progressValue = feedback?.done || quest.completed
    ? 100
    : Math.round(((stepIndex + (feedback?.correct ? 1 : 0)) / Math.max(1, quest.stepCount)) * 100);

  return (
    <Dialog open={open} onOpenChange={(next) => { if (!submitting) onOpenChange(next); }}>
      <DialogContent className="max-h-[92vh] w-[calc(100vw-1.25rem)] max-w-2xl overflow-y-auto rounded-3xl border-border/70 p-0 sm:w-full">
        <div className="relative overflow-hidden bg-gradient-to-l from-teal-600 via-emerald-700 to-slate-900 px-5 pb-5 pt-6 text-white sm:px-7">
          <div className="pointer-events-none absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_15%_20%,rgba(255,255,255,0.45),transparent_40%)]" />
          <DialogHeader className="relative text-right">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="border-0 bg-white/15 text-white backdrop-blur">{quest.category}</Badge>
              <Badge className="border-0 bg-white/10 text-teal-50 backdrop-blur">{quest.difficulty}</Badge>
              {quest.period === "daily" && <Badge className="border-0 bg-amber-400/20 text-amber-100">ریست روزانه</Badge>}
              {quest.period === "weekly" && <Badge className="border-0 bg-sky-400/20 text-sky-100">ریست هفتگی</Badge>}
            </div>
            <DialogTitle className="mt-3 text-xl font-black sm:text-2xl">{quest.title}</DialogTitle>
            <DialogDescription className="mt-1 text-[13px] leading-6 text-teal-50/85">
              {quest.description}
            </DialogDescription>
          </DialogHeader>
          <div className="relative mt-4 flex flex-wrap items-center gap-3 text-[11px] font-semibold">
            <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1"><Sparkles className="size-3.5" /> +{faNum(quest.xp)} XP</span>
            <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1"><Coins className="size-3.5" /> +{faNum(quest.coins)} سکه</span>
            {quest.rewardItem && (
              <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1"><FlaskConical className="size-3.5" /> تجهیز جدید</span>
            )}
            {quest.rewardSpecimens.length > 0 && (
              <span className="flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1"><Dna className="size-3.5" /> نمونهٔ جدید</span>
            )}
          </div>
        </div>

        <div className="space-y-4 px-5 py-5 sm:px-7">
          {feedback?.done ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-500/15 to-teal-500/10 p-5 text-center">
                <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
                  <Trophy className="size-7" />
                </span>
                <h3 className="mt-3 text-lg font-black">مأموریت کامل شد!</h3>
                <p className="mt-1 text-xs text-muted-foreground">{feedback.explanation}</p>
                {feedback.rewards.levelUp && (
                  <div className="mt-4 rounded-2xl border border-amber-400/40 bg-amber-400/15 p-3">
                    <p className="flex items-center justify-center gap-1.5 text-sm font-extrabold text-amber-700 dark:text-amber-300">
                      <Sparkles className="size-4" /> سطح جدید: {faNum(feedback.rewards.newLevel)} — {feedback.rewards.newTitle}
                    </p>
                  </div>
                )}
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <div className="rounded-xl bg-background/70 px-3 py-2">
                    <p className="text-lg font-black text-primary">+{faNum(feedback.rewards.xp)}</p>
                    <p className="text-[10px] text-muted-foreground">امتیاز تجربه (XP)</p>
                  </div>
                  <div className="rounded-xl bg-background/70 px-3 py-2">
                    <p className="text-lg font-black text-amber-600 dark:text-amber-400">+{faNum(feedback.rewards.coins)}</p>
                    <p className="text-[10px] text-muted-foreground">سکهٔ آزمایشگاه</p>
                  </div>
                  <div className="rounded-xl bg-background/70 px-3 py-2">
                    <p className="text-lg font-black text-emerald-600 dark:text-emerald-400">{faNum(feedback.rewards.newLevel)}</p>
                    <p className="text-[10px] text-muted-foreground">سطح فعلی</p>
                  </div>
                </div>
              </div>

              {feedback.rewards.item && (
                <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><FlaskConical className="size-5" /></span>
                  <div>
                    <p className="text-xs font-bold">تجهیز جدید: {feedback.rewards.item.name}</p>
                    <p className="text-[11px] text-muted-foreground">در کوله‌پشتی قرار گرفت؛ می‌توانی آن را در آزمایشگاه بچینی.</p>
                  </div>
                </div>
              )}

              {feedback.rewards.newSpecimens.length > 0 && (
                <div className="rounded-2xl border border-sky-500/25 bg-sky-500/5 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-sky-700 dark:text-sky-300"><Dna className="size-4" /> نمونه‌های تازه کشف‌شده</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {feedback.rewards.newSpecimens.map((s) => (
                      <span key={s.id} className="rounded-full border border-sky-500/25 bg-background/70 px-3 py-1 text-[11px]">
                        {s.name}{s.scientificName ? <span className="text-muted-foreground" dir="ltr"> · {s.scientificName}</span> : null}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {feedback.rewards.leveledSkills.length > 0 && (
                <div className="rounded-2xl border border-violet-500/25 bg-violet-500/5 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-violet-700 dark:text-violet-300"><Award className="size-4" /> مهارت‌های ارتقایافته</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {feedback.rewards.leveledSkills.map((s) => (
                      <span key={s.skillId} className="rounded-full border border-violet-500/25 bg-background/70 px-3 py-1 text-[11px]">
                        {s.name} — سطح {faNum(s.level)}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {feedback.rewards.newAchievements.length > 0 && (
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/5 p-4">
                  <p className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300"><Trophy className="size-4" /> دستاورد جدید</p>
                  <div className="mt-2 space-y-1">
                    {feedback.rewards.newAchievements.map((a) => (
                      <p key={a.id} className="text-[11px]"><b>{a.title}</b> — {a.description}</p>
                    ))}
                  </div>
                </div>
              )}

              <Button className="h-11 w-full rounded-full" onClick={() => onOpenChange(false)}>
                پایان و بازگشت به آزمایشگاه
              </Button>
            </div>
          ) : quest.completed ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 text-center">
              <CheckCircle2 className="mx-auto size-10 text-emerald-500" />
              <p className="mt-2 text-base font-extrabold">این مأموریت کامل شده است</p>
              <p className="mt-1 text-xs leading-6 text-muted-foreground">
                {quest.period === "daily"
                  ? "این مأموریت هر روز از نو فعال می‌شود؛ فردا دوباره برگرد."
                  : quest.period === "weekly"
                    ? "این مأموریت هفتهٔ آینده دوباره فعال می‌شود."
                    : "پاداش این مأموریت قبلاً به حساب آزمایشگاه اضافه شده است."}
              </p>
              <Button className="mt-4 rounded-full" onClick={() => onOpenChange(false)}>بستن</Button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs font-bold">
                  <span className="flex size-6 items-center justify-center rounded-lg bg-primary/10 text-primary">{faNum(stepIndex + 1)}</span>
                  <span>مرحلهٔ {faNum(stepIndex + 1)} از {faNum(quest.stepCount)}</span>
                </div>
                <Badge variant="outline" className="rounded-full text-[10px]">
                  {step.kind === "equipment" ? "شناسایی تجهیز" : step.kind === "identify" ? "شناسایی" : step.kind === "sequence" ? "مرتب‌سازی مراحل" : step.kind === "image" ? "تحلیل تصویر" : "پرسش علمی"}
                </Badge>
              </div>
              <Progress value={progressValue} className="h-1.5" />

              {step.context && (
                <div className="flex items-start gap-2 rounded-2xl border border-teal-500/20 bg-teal-500/5 p-3 text-xs leading-6 text-foreground/90">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-teal-600 dark:text-teal-400" />
                  <p>{step.context}</p>
                </div>
              )}

              <QuestVisual visual={step.visual} />

              <p className="text-sm font-bold leading-7 sm:text-[15px]">{step.prompt}</p>

              {isSequence && (
                <div className="rounded-2xl border border-dashed border-border bg-muted/30 p-3">
                  <p className="text-[11px] text-muted-foreground">ترتیب انتخابی تو:</p>
                  {order.length === 0 ? (
                    <p className="mt-1 text-xs text-muted-foreground">گزینه‌ها را به ترتیب از بالا به پایین انتخاب کن.</p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {order.map((id, i) => {
                        const opt = step.options.find((o) => o.id === id);
                        return (
                          <span key={id} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                            {faNum(i + 1)}. {opt?.label ?? id}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  {order.length > 0 && !feedback && (
                    <button
                      type="button"
                      onClick={() => setOrder([])}
                      className="mt-2 text-[11px] font-semibold text-rose-500 hover:underline"
                    >
                      پاک‌کردن ترتیب
                    </button>
                  )}
                </div>
              )}

              <div className={cn("grid gap-2", step.kind === "identify" || step.kind === "equipment" ? "sm:grid-cols-2" : "grid-cols-1")}>
                {step.options.map((opt) => {
                  const isSelected = isSequence ? order.includes(opt.id) : selected === opt.id;
                  const disabled = submitting || waitingNext || (!!feedback && feedback.correct);
                  const showArt = step.kind === "identify" || step.kind === "equipment";
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleOption(opt.id)}
                      className={cn(
                        "flex items-start gap-3 rounded-2xl border p-3 text-right text-[13px] leading-6 transition-all",
                        isSelected
                          ? "border-primary bg-primary/10 font-semibold shadow-sm"
                          : "border-border/70 bg-card hover:border-primary/50 hover:bg-primary/5",
                        disabled && "cursor-default opacity-90",
                      )}
                    >
                      {showArt && <OptionArt art={opt.art} />}
                      <span className="flex-1">{opt.label}</span>
                      {isSequence && isSelected && (
                        <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                          {faNum(order.indexOf(opt.id) + 1)}
                        </span>
                      )}
                      {!isSequence && isSelected && <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />}
                    </button>
                  );
                })}
              </div>

              {feedback && !feedback.done && (
                <div
                  className={cn(
                    "rounded-2xl border p-4 text-xs leading-6",
                    feedback.correct
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                      : "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200",
                  )}
                >
                  <p className="flex items-center gap-1.5 text-sm font-extrabold">
                    {feedback.correct ? <CheckCircle2 className="size-4" /> : <XCircle className="size-4" />}
                    {feedback.correct ? "درست بود!" : "پاسخ درست نبود"}
                  </p>
                  <p className="mt-1.5 text-foreground/85">{feedback.explanation}</p>
                  {!feedback.correct && (
                    <p className="mt-1.5 text-[11px] text-muted-foreground">تلاش‌های باقی‌مانده در این مأموریت: {faNum(feedback.attemptsLeft)}</p>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!feedback && (
                  <Button
                    className="h-11 flex-1 rounded-full"
                    disabled={!answer || submitting}
                    onClick={handleSubmit}
                  >
                    {submitting ? "در حال بررسی پاسخ…" : "ثبت پاسخ"}
                    <ArrowLeft className="mr-2 size-4" />
                  </Button>
                )}
                {feedback && feedback.correct && !feedback.done && (
                  <Button className="h-11 flex-1 rounded-full" onClick={handleNext}>
                    مرحلهٔ بعد
                    <ArrowLeft className="mr-2 size-4" />
                  </Button>
                )}
                {feedback && !feedback.correct && (
                  <Button variant="outline" className="h-11 flex-1 rounded-full" onClick={handleRetry}>
                    <RefreshCw className="ml-2 size-4" />
                    تلاش دوباره
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
