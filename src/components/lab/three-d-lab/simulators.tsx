import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Minus, Plus, RotateCcw, XCircle } from "lucide-react";
import type { StationId } from "@/lib/virtual-lab-3d/lab-store";
import { ExtraStationSimulator } from "./simulators-extra";
import { cn } from "@/lib/utils";

type SimProps = {
  done: boolean;
  onComplete: (score: number) => void;
};

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
function fa(n: number | string) {
  return String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

function Banner({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-xl border px-3 py-2.5 text-[12px] leading-6",
        ok
          ? "border-emerald-200 bg-emerald-50 text-emerald-800"
          : "border-amber-200 bg-amber-50 text-amber-800",
      )}
    >
      {ok ? (
        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
      ) : (
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600" />
      )}
      <div>{children}</div>
    </div>
  );
}

function DoneBanner({ score, onRestart }: { score: number; onRestart: () => void }) {
  return (
    <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
      <CheckCircle2 className="mx-auto size-8 text-emerald-600" />
      <p className="mt-2 text-[14px] font-extrabold text-emerald-900">آزمایش با موفقیت انجام شد</p>
      <p className="mt-1 text-[12px] text-emerald-700">
        امتیاز شما: <span className="font-bold">{fa(score)}</span> از ۱۰۰
      </p>
      <button
        type="button"
        onClick={onRestart}
        className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
      >
        <RotateCcw className="size-3.5" />
        تکرار آزمایش
      </button>
    </div>
  );
}

function Choice({
  active,
  disabled,
  onClick,
  children,
}: {
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-xl border px-3 py-2 text-right text-[12px] font-semibold transition-all disabled:opacity-50",
        active
          ? "border-emerald-500 bg-emerald-600 text-white shadow-sm"
          : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50",
      )}
    >
      {children}
    </button>
  );
}

function PrimaryButton({
  onClick,
  disabled,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-[12.5px] font-bold text-white shadow-sm shadow-emerald-600/20 transition-colors hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function Formula({ children }: { children: ReactNode }) {
  return (
    <div
      dir="ltr"
      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center font-mono text-[12px] text-slate-700"
    >
      {children}
    </div>
  );
}

function StepTitle({ n, children }: { n: number; children: ReactNode }) {
  return (
    <p className="flex items-center gap-2 text-[12.5px] font-bold text-slate-800">
      <span className="flex size-5 items-center justify-center rounded-full bg-emerald-100 text-[10.5px] font-extrabold text-emerald-700">
        {fa(n)}
      </span>
      {children}
    </p>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  1) pH METER CALIBRATION
// ═══════════════════════════════════════════════════════════════════════════

const BUFFERS = [
  { id: "4.01", label: "بافر ۴٫۰۱", reading: "۴٫۰۲" },
  { id: "7.00", label: "بافر ۷٫۰۰", reading: "۶٫۹۹" },
  { id: "10.01", label: "بافر ۱۰٫۰۱", reading: "۱۰٫۰۳" },
];

function PhCalibrationSim({ done, onComplete }: SimProps) {
  const [stage, setStage] = useState<"calibrate" | "measure" | "quiz" | "done">("calibrate");
  const [calibrated, setCalibrated] = useState<string[]>([]);
  const [selected, setSelected] = useState("7.00");
  const [measuring, setMeasuring] = useState(false);
  const [reading, setReading] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const reset = () => {
    setStage("calibrate");
    setCalibrated([]);
    setSelected("7.00");
    setMeasuring(false);
    setReading(null);
    setMistakes(0);
    setFeedback(null);
  };

  const score = Math.max(60, 100 - mistakes * 15);
  const slopeReady = calibrated.length === 3;

  const calibrate = () => {
    if (calibrated.includes(selected)) {
      setMistakes((m) => m + 1);
      setFeedback({ ok: false, text: "این بافر قبلاً ثبت شده است. بافر دیگری را انتخاب کنید." });
      return;
    }
    const buf = BUFFERS.find((b) => b.id === selected)!;
    const next = [...calibrated, selected];
    setCalibrated(next);
    setFeedback({ ok: true, text: `${buf.label}: قرائت ${buf.reading} — مقدار پایدار شد و ثبت گردید.` });
    if (next.length === 3) {
      setStage("measure");
    }
  };

  const measure = () => {
    setMeasuring(true);
    setFeedback(null);
    timer.current = window.setTimeout(() => {
      setMeasuring(false);
      setReading(7.42);
      setStage("quiz");
    }, 900);
  };

  if (stage === "done") {
    return (
      <div className="space-y-3">
        <DoneBanner score={score} onRestart={reset} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* device visual */}
      <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-emerald-50/60 p-4">
        <div className="flex size-24 shrink-0 flex-col items-center justify-center rounded-xl bg-slate-800 p-2 shadow-inner">
          <span className="text-[9px] font-semibold text-emerald-300">pH METER</span>
          <span dir="ltr" className="mt-1 font-mono text-[20px] font-extrabold text-emerald-300">
            {reading !== null ? "7.42" : stage === "measure" ? (measuring ? "..." : "---") : "7.00"}
          </span>
          <span className="mt-1 text-[8.5px] text-slate-400">
            {calibrated.length === 3 ? "CAL OK" : `CAL ${calibrated.length}/3`}
          </span>
        </div>
        <div className="min-w-0 flex-1 space-y-1.5 text-[11.5px] leading-5 text-slate-600">
          <p className="font-bold text-slate-800">میز کالیبراسیون pH</p>
          <p>سه بافر استاندارد روی میز است. هر بافر را یک بار کالیبره کنید.</p>
          <div className="flex flex-wrap gap-1.5">
            {BUFFERS.map((b) => (
              <span
                key={b.id}
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10.5px] font-semibold",
                  calibrated.includes(b.id)
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-slate-100 text-slate-500",
                )}
              >
                {b.label} {calibrated.includes(b.id) ? "✓" : ""}
              </span>
            ))}
          </div>
        </div>
      </div>

      {stage === "calibrate" && (
        <div className="space-y-3">
          <StepTitle n={1}>کالیبراسیون سه‌نقطه‌ای</StepTitle>
          <div className="grid grid-cols-3 gap-2">
            {BUFFERS.map((b) => (
              <Choice key={b.id} active={selected === b.id} onClick={() => setSelected(b.id)}>
                {b.label}
              </Choice>
            ))}
          </div>
          <PrimaryButton onClick={calibrate} disabled={slopeReady}>
            فرو بردن الکترود و ثبت کالیبراسیون
          </PrimaryButton>
          <p className="text-[11px] text-slate-500">
            الکترود را قبل از هر بافر با آب مقطر بشویید. ترتیب پیشنهادی: ۷ ← ۴ ← ۱۰.
          </p>
        </div>
      )}

      {feedback && <Banner ok={feedback.ok}>{feedback.text}</Banner>}

      {stage === "measure" && (
        <div className="space-y-3">
          <Banner ok>شیب کالیبراسیون: ۹۹٪ — دستگاه آمادهٔ اندازه‌گیری است.</Banner>
          <StepTitle n={2}>اندازه‌گیری نمونهٔ مجهول</StepTitle>
          <p className="text-[12px] leading-6 text-slate-600">
            الکترود را از بافر بیرون بیاورید، با آب مقطر بشویید و در بشر نمونهٔ مجهول قرار دهید.
          </p>
          <PrimaryButton onClick={measure} disabled={measuring}>
            {measuring ? "در حال پایدار شدن قرائت…" : "فرو بردن الکترود و خواندن pH"}
          </PrimaryButton>
        </div>
      )}

      {stage === "quiz" && reading !== null && (
        <div className="space-y-3">
          <Banner ok>قرائت پایدار شد: pH = ۷٫۴۲</Banner>
          <StepTitle n={3}>تفسیر نتیجه</StepTitle>
          <p className="text-[12px] text-slate-600">نمونهٔ مجهول را چگونه ارزیابی می‌کنید؟</p>
          <div className="grid gap-2">
            {[
              { label: "اسیدی (pH کمتر از ۷)", correct: false },
              { label: "خنثی (pH برابر ۷)", correct: false },
              { label: "بازی (pH بیشتر از ۷)", correct: true },
            ].map((opt) => (
              <Choice
                key={opt.label}
                onClick={() => {
                  if (opt.correct) {
                    setStage("done");
                    onComplete(score);
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: "دوباره به عدد pH نگاه کنید: ۷٫۴۲ از ۷ بیشتر است." });
                  }
                }}
              >
                {opt.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {done && (
        <p className="text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  2) SALINE 0.9% PREP
// ═══════════════════════════════════════════════════════════════════════════

function SalinePrepSim({ done, onComplete }: SimProps) {
  const [stage, setStage] = useState<"volume" | "mass" | "sterilize" | "done">("volume");
  const [volume, setVolume] = useState<number | null>(null);
  const [mass, setMass] = useState("");
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const expected = volume ? volume * 0.009 : 0;
  const score = Math.max(60, 100 - mistakes * 15);

  const reset = () => {
    setStage("volume");
    setVolume(null);
    setMass("");
    setMistakes(0);
    setFeedback(null);
  };

  const weigh = () => {
    const value = Number(mass.replace(/[٫,]/g, "."));
    if (!Number.isFinite(value) || mass.trim() === "") {
      setFeedback({ ok: false, text: "جرم را به گرم وارد کنید. مثلاً ۰٫۹" });
      return;
    }
    if (Math.abs(value - expected) > expected * 0.03) {
      setMistakes((m) => m + 1);
      setFeedback({
        ok: false,
        text: "جرم دقیق نیست. برای محلول ۰٫۹٪ به ازای هر ۱۰۰ میلی‌لیتر، ۰٫۹ گرم NaCl لازم است.",
      });
      return;
    }
    setFeedback({ ok: true, text: `ترازو: ${fa(value)} گرم NaCl — توزین دقیق است.` });
    setStage("sterilize");
  };

  if (stage === "done") {
    return <DoneBanner score={score} onRestart={reset} />;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-sky-50 to-emerald-50/60 p-4">
        <div className="flex items-end justify-center gap-4">
          <div className="relative flex h-28 w-20 items-end justify-center overflow-hidden rounded-b-2xl rounded-t-md border-2 border-slate-300 bg-white/70">
            <div
              className="w-full bg-sky-400/70 transition-all duration-500"
              style={{ height: `${stage === "volume" ? 20 : stage === "mass" ? 55 : 82}%` }}
            />
            <span className="absolute inset-x-0 top-1/2 border-t border-dashed border-slate-300" />
          </div>
          <div className="mb-2 text-center">
            <div className="rounded-xl bg-slate-800 px-3 py-2 font-mono text-[13px] font-bold text-emerald-300">
              {stage === "sterilize"
                ? `${fa(expected.toFixed(2))} g`
                : stage === "mass"
                  ? "? g"
                  : "---"}
            </div>
            <p className="mt-1 text-[10px] text-slate-500">ترازوی دقیق</p>
          </div>
        </div>
      </div>

      {stage === "volume" && (
        <div className="space-y-3">
          <StepTitle n={1}>حجم نهایی محلول را انتخاب کنید</StepTitle>
          <div className="grid grid-cols-3 gap-2">
            {[100, 250, 500].map((v) => (
              <Choice
                key={v}
                active={volume === v}
                onClick={() => {
                  setVolume(v);
                  setFeedback(null);
                }}
              >
                {fa(v)} میلی‌لیتر
              </Choice>
            ))}
          </div>
          <PrimaryButton
            disabled={volume === null}
            onClick={() => {
              setStage("mass");
              setFeedback(null);
            }}
          >
            ادامه — محاسبهٔ جرم نمک
          </PrimaryButton>
          <p className="text-[11px] text-slate-500">
            فرمول سالین نرمال: ۰٫۹ گرم NaCl در هر ۱۰۰ میلی‌لیتر آب مقطر.
          </p>
        </div>
      )}

      {stage === "mass" && (
        <div className="space-y-3">
          <StepTitle n={2}>توزین NaCl برای {fa(volume ?? 0)} میلی‌لیتر</StepTitle>
          <Formula>0.9% w/v → {fa(volume ?? 0)} mL × 0.009 g/mL = ? g</Formula>
          <div className="flex gap-2">
            <input
              dir="ltr"
              inputMode="decimal"
              value={mass}
              onChange={(e) => setMass(e.target.value)}
              placeholder="e.g. 0.9"
              className="h-9 flex-1 rounded-xl border border-slate-200 bg-white px-3 font-mono text-[12.5px] text-slate-800 outline-none focus:border-emerald-400"
            />
            <PrimaryButton onClick={weigh}>توزین روی ترازو</PrimaryButton>
          </div>
        </div>
      )}

      {stage === "sterilize" && (
        <div className="space-y-3">
          <StepTitle n={3}>استریل‌سازی محلول</StepTitle>
          <p className="text-[12px] text-slate-600">کدام روش برای استریل محلول سالین درست است؟</p>
          <div className="grid gap-2">
            {[
              { label: "اتوکلاو ۱۲۱ درجه، ۱۵ دقیقه", correct: true },
              { label: "جوشاندن ۵ دقیقه روی شعله", correct: false },
              { label: "نگهداری در فریزر ۲۰- به مدت ۱ ساعت", correct: false },
            ].map((opt) => (
              <Choice
                key={opt.label}
                onClick={() => {
                  if (opt.correct) {
                    setFeedback({ ok: true, text: "اتوکلاو با بخار مرطوب ۱۲۱ درجه، میکروب‌ها و اسپورها را از بین می‌برد." });
                    setStage("done");
                    onComplete(score);
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: "این روش استریل مطمئن نیست. روش استاندارد آزمایشگاه را انتخاب کنید." });
                  }
                }}
              >
                {opt.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {feedback && <Banner ok={feedback.ok}>{feedback.text}</Banner>}
      {done && (
        <p className="text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  3) CENTRIFUGE
// ═══════════════════════════════════════════════════════════════════════════

function CentrifugeSim({ done, onComplete }: SimProps) {
  const [stage, setStage] = useState<"balance" | "settings" | "run" | "done">("balance");
  const [buckets, setBuckets] = useState([0, 0, 0, 0]);
  const [rpm, setRpm] = useState<number | null>(null);
  const [time, setTime] = useState<number | null>(null);
  const [spinning, setSpinning] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const score = Math.max(60, 100 - mistakes * 15);
  const total = buckets.reduce((a, b) => a + b, 0);

  const reset = () => {
    setStage("balance");
    setBuckets([0, 0, 0, 0]);
    setRpm(null);
    setTime(null);
    setSpinning(false);
    setMistakes(0);
    setFeedback(null);
  };

  const change = (i: number, delta: number) => {
    setBuckets((prev) => prev.map((v, idx) => (idx === i ? Math.min(2, Math.max(0, Math.round((v + delta) * 10) / 10)) : v)));
  };

  const checkBalance = () => {
    if (total === 0) {
      setFeedback({ ok: false, text: "ابتدا لوله‌ها را در خانه‌ها قرار دهید (حداقل دو لولهٔ روبه‌روی هم)." });
      return;
    }
    const balanced = buckets[0] === buckets[2] && buckets[1] === buckets[3];
    if (!balanced) {
      setMistakes((m) => m + 1);
      setFeedback({ ok: false, text: "روتور نامتعادل است. خانه‌های روبه‌روی هم (۱ و ۳، ۲ و ۴) باید جرم برابر داشته باشند." });
      return;
    }
    setFeedback({ ok: true, text: "روتور متعادل است. حالا دور و زمان را تنظیم کنید." });
    setStage("settings");
  };

  const checkSettings = () => {
    if (rpm === null || time === null) {
      setFeedback({ ok: false, text: "دور و زمان را انتخاب کنید." });
      return;
    }
    if (rpm > 12000) {
      setMistakes((m) => m + 1);
      setFeedback({ ok: false, text: "دور انتخابی از حداکثر مجاز روتور (۱۲۰۰۰ دور در دقیقه) بیشتر است." });
      return;
    }
    if (time > 15) {
      setMistakes((m) => m + 1);
      setFeedback({ ok: false, text: "زمان برای رسوب‌دهی سلولی زیاد است؛ ۵ دقیقه کافی است." });
      return;
    }
    setFeedback({ ok: true, text: "تنظیمات ایمن است. درب را ببندید و شروع کنید." });
    setStage("run");
  };

  const startSpin = () => {
    setSpinning(true);
    setFeedback(null);
    timer.current = window.setTimeout(() => {
      setSpinning(false);
      setFeedback({ ok: true, text: "سانتریفیوژ تمام شد. رسوب در ته لوله‌ها تشکیل شد." });
      setStage("done");
      onComplete(score);
    }, 1400);
  };

  if (stage === "done" && !spinning) {
    return (
      <div className="space-y-3">
        <Banner ok>سانتریفیوژ با موفقیت انجام شد؛ رسوب سلولی در ته لوله‌ها تشکیل شد.</Banner>
        <DoneBanner score={score} onRestart={reset} />
      </div>
    );
  }

  const pos = [
    "top-1 left-1/2 -translate-x-1/2",
    "right-1 top-1/2 -translate-y-1/2",
    "bottom-1 left-1/2 -translate-x-1/2",
    "left-1 top-1/2 -translate-y-1/2",
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-sky-50/60 p-4">
        <div
          className={cn(
            "relative flex size-40 items-center justify-center rounded-full border-[6px] border-slate-300 bg-slate-800 shadow-inner",
            spinning && "animate-spin",
          )}
          style={spinning ? { animationDuration: "0.35s" } : undefined}
        >
          <div className="size-14 rounded-full bg-slate-700 ring-4 ring-slate-600" />
          {buckets.map((v, i) => (
            <div
              key={i}
              className={cn(
                "absolute flex flex-col items-center gap-0.5", pos[i],
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-md border text-[9px] font-extrabold",
                  v > 0 ? "border-sky-300 bg-sky-400 text-slate-900" : "border-slate-500 bg-slate-700 text-slate-400",
                )}
              >
                {i + 1}
              </span>
              <span className="font-mono text-[9px] font-bold text-emerald-300">{v > 0 ? `${v}` : "0"}</span>
            </div>
          ))}
        </div>
      </div>

      {stage === "balance" && (
        <div className="space-y-3">
          <StepTitle n={1}>تعادل جرمی روتور</StepTitle>
          <p className="text-[12px] leading-6 text-slate-600">
            حجم هر لوله را تنظیم کنید (میلی‌لیتر). خانه‌های ۱ و ۳ و همچنین ۲ و ۴ روبه‌روی هم هستند.
          </p>
          <div className="grid grid-cols-2 gap-2">
            {buckets.map((v, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2">
                <span className="text-[11.5px] font-semibold text-slate-700">خانهٔ {fa(i + 1)}</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => change(i, -0.5)}
                    className="flex size-6 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    aria-label="کم کردن"
                  >
                    <Minus className="size-3" />
                  </button>
                  <span dir="ltr" className="w-9 text-center font-mono text-[12px] font-bold text-slate-800">
                    {v.toFixed(1)}
                  </span>
                  <button
                    type="button"
                    onClick={() => change(i, 0.5)}
                    className="flex size-6 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                    aria-label="زیاد کردن"
                  >
                    <Plus className="size-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <PrimaryButton onClick={checkBalance}>بررسی تعادل روتور</PrimaryButton>
        </div>
      )}

      {stage === "settings" && (
        <div className="space-y-3">
          <StepTitle n={2}>تنظیم دور و زمان</StepTitle>
          <p className="text-[12px] text-slate-600">حداکثر دور مجاز این روتور ۱۲۰۰۰ دور در دقیقه است.</p>
          <div className="grid grid-cols-2 gap-2">
            {[8000, 12000, 16000].map((r) => (
              <Choice key={r} active={rpm === r} onClick={() => setRpm(r)}>
                {fa(r)} دور در دقیقه
              </Choice>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[5, 15, 60].map((t) => (
              <Choice key={t} active={time === t} onClick={() => setTime(t)}>
                {fa(t)} دقیقه
              </Choice>
            ))}
          </div>
          <PrimaryButton onClick={checkSettings}>بررسی تنظیمات</PrimaryButton>
        </div>
      )}

      {stage === "run" && (
        <div className="space-y-3">
          <Banner ok>روتور متعادل است؛ {fa(rpm ?? 0)} دور در دقیقه به مدت {fa(time ?? 0)} دقیقه.</Banner>
          <PrimaryButton onClick={startSpin} disabled={spinning}>
            {spinning ? "در حال چرخش…" : "بستن درب و شروع سانتریفیوژ"}
          </PrimaryButton>
        </div>
      )}

      {feedback && <Banner ok={feedback.ok}>{feedback.text}</Banner>}
      {done && (
        <p className="text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  4) CELL COUNTING (HEMOCYTOMETER)
// ═══════════════════════════════════════════════════════════════════════════

const LIVE_INDEXES = new Set([0, 2, 3, 5, 7, 9, 11, 12, 14, 16, 19, 22]);
const DEAD_INDEXES = new Set([4, 13, 17, 21]);

function CellCountSim({ done, onComplete }: SimProps) {
  const [stage, setStage] = useState<"count" | "dilution" | "concentration" | "viability" | "done">("count");
  const [liveInput, setLiveInput] = useState("");
  const [deadInput, setDeadInput] = useState("");
  const [dilution, setDilution] = useState<number | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const score = Math.max(60, 100 - mistakes * 12);

  const reset = () => {
    setStage("count");
    setLiveInput("");
    setDeadInput("");
    setDilution(null);
    setMistakes(0);
    setFeedback(null);
  };

  const checkCount = () => {
    const live = Number(liveInput.replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d))));
    const dead = Number(deadInput.replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d))));
    if (live === 12 && dead === 4) {
      setFeedback({ ok: true, text: "شمارش درست است: ۱۲ سلول زنده و ۴ سلول مرده." });
      setStage("dilution");
      return;
    }
    setMistakes((m) => m + 1);
    setFeedback({ ok: false, text: "شمارش دقیق نیست. سلول‌های سبز زنده و سلول‌های آبی (رنگ‌گرفته با تریپان بلو) مرده هستند." });
  };

  if (stage === "done") {
    return <DoneBanner score={score} onRestart={reset} />;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50/60 p-4">
        <div className="mx-auto grid w-fit grid-cols-5 gap-1.5 rounded-2xl border-2 border-slate-300 bg-white p-2">
          {Array.from({ length: 25 }, (_, i) => {
            const live = LIVE_INDEXES.has(i);
            const dead = DEAD_INDEXES.has(i);
            return (
              <div
                key={i}
                className="flex size-8 items-center justify-center rounded-md border border-slate-200 bg-slate-50"
              >
                {live && <span className="size-5 rounded-full bg-emerald-400 shadow-[0_0_0_2px_rgba(52,211,153,0.35)]" />}
                {dead && <span className="size-5 rounded-full bg-sky-500/80 shadow-[0_0_0_2px_rgba(14,165,233,0.3)]" />}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-center gap-4 text-[10.5px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-emerald-400" /> سلول زنده
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full bg-sky-500/80" /> سلول مرده (تریپان بلو)
          </span>
        </div>
      </div>

      {stage === "count" && (
        <div className="space-y-3">
          <StepTitle n={1}>شمارش سلول‌ها در چهار خانهٔ بزرگ</StepTitle>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-slate-600">سلول‌های زنده</span>
              <input
                dir="ltr"
                inputMode="numeric"
                value={liveInput}
                onChange={(e) => setLiveInput(e.target.value)}
                placeholder="0"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-[12.5px] outline-none focus:border-emerald-400"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-slate-600">سلول‌های مرده</span>
              <input
                dir="ltr"
                inputMode="numeric"
                value={deadInput}
                onChange={(e) => setDeadInput(e.target.value)}
                placeholder="0"
                className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-[12.5px] outline-none focus:border-emerald-400"
              />
            </label>
          </div>
          <PrimaryButton onClick={checkCount}>ثبت شمارش</PrimaryButton>
        </div>
      )}

      {stage === "dilution" && (
        <div className="space-y-3">
          <StepTitle n={2}>ضریب رقیق‌سازی</StepTitle>
          <p className="text-[12px] leading-6 text-slate-600">
            سوسپانسیون سلولی قبل از بارگذاری با حجم برابر تریپان بلو مخلوط شده است. ضریب رقیق‌سازی چقدر است؟
          </p>
          <div className="grid gap-2">
            {[
              { label: "بدون رقیق‌سازی (ضریب ۱)", value: 1 },
              { label: "رقیق‌شده ۱:۱ با تریپان بلو (ضریب ۲)", value: 2 },
            ].map((opt) => (
              <Choice
                key={opt.value}
                active={dilution === opt.value}
                onClick={() => {
                  setDilution(opt.value);
                  if (opt.value === 2) {
                    setFeedback({ ok: true, text: "درست است؛ مخلوط برابر با تریپان بلو یعنی رقت ۱:۲ و ضریب ۲." });
                    setStage("concentration");
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: "حجم برابر تریپان بلو، نمونه را دو برابر رقیق می‌کند." });
                  }
                }}
              >
                {opt.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {stage === "concentration" && (
        <div className="space-y-3">
          <StepTitle n={3}>محاسبهٔ غلظت سلولی</StepTitle>
          <Formula>(12 ÷ 4) × 2 × 10⁴ = ? cell/mL</Formula>
          <div className="grid gap-2">
            {[
              { label: "۶ × ۱۰⁴ سلول در میلی‌لیتر", correct: true },
              { label: "۳ × ۱۰⁴ سلول در میلی‌لیتر", correct: false },
              { label: "۶ × ۱۰⁵ سلول در میلی‌لیتر", correct: false },
            ].map((opt) => (
              <Choice
                key={opt.label}
                onClick={() => {
                  if (opt.correct) {
                    setFeedback({ ok: true, text: "درست است: ۳ × ۲ × ۱۰⁴ = ۶ × ۱۰⁴ سلول در میلی‌لیتر." });
                    setStage("viability");
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: "ابتدا تعداد زنده را بر ۴ تقسیم کنید، بعد در ضریب ۲ و ۱۰⁴ ضرب کنید." });
                  }
                }}
              >
                {opt.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {stage === "viability" && (
        <div className="space-y-3">
          <StepTitle n={4}>درصد زنده‌مانی</StepTitle>
          <Formula>(12 ÷ (12 + 4)) × 100 = ? %</Formula>
          <div className="grid gap-2">
            {[
              { label: "۶۰٪", correct: false },
              { label: "۷۵٪", correct: true },
              { label: "۸۰٪", correct: false },
            ].map((opt) => (
              <Choice
                key={opt.label}
                onClick={() => {
                  if (opt.correct) {
                    setFeedback({ ok: true, text: "درست است: ۱۲ از ۱۶ سلول زنده است، یعنی ۷۵٪ زنده‌مانی." });
                    setStage("done");
                    onComplete(score);
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: "نسبت سلول‌های زنده به کل سلول‌ها را حساب کنید." });
                  }
                }}
              >
                {opt.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {feedback && <Banner ok={feedback.ok}>{feedback.text}</Banner>}
      {done && (
        <p className="text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  5) BRADFORD PROTEIN ASSAY
// ═══════════════════════════════════════════════════════════════════════════

const STANDARDS = [
  { c: 0, a: 0.032 },
  { c: 125, a: 0.11 },
  { c: 250, a: 0.187 },
  { c: 500, a: 0.342 },
  { c: 750, a: 0.497 },
  { c: 1000, a: 0.652 },
];

function BradfordSim({ done, onComplete }: SimProps) {
  const [conc, setConc] = useState("");
  const [finalConc, setFinalConc] = useState("");
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [finished, setFinished] = useState(false);

  const score = Math.max(60, 100 - mistakes * 15);
  const UNKNOWN_A = 0.435;
  const DILUTION = 5;

  const reset = () => {
    setConc("");
    setFinalConc("");
    setMistakes(0);
    setFeedback(null);
    setFinished(false);
  };

  const check = () => {
    const c = Number(conc.replace(/[٫,]/g, "."));
    const f = Number(finalConc.replace(/[٫,]/g, "."));
    if (!Number.isFinite(c) || !Number.isFinite(f) || conc.trim() === "" || finalConc.trim() === "") {
      setFeedback({ ok: false, text: "هر دو مقدار را وارد کنید." });
      return;
    }
    const okC = Math.abs(c - 650) <= 650 * 0.05;
    const okF = Math.abs(f - 3250) <= 3250 * 0.05;
    if (okC && okF) {
      setFeedback({ ok: true, text: "درست است: ۶۵۰ میکروگرم در میلی‌لیتر از منحنی و ۳۲۵۰ میکروگرم در میلی‌لیتر پس از رقیق‌سازی." });
      setFinished(true);
      onComplete(score);
    } else {
      setMistakes((m) => m + 1);
      setFeedback({
        ok: false,
        text: !okC
          ? "غلظت از منحنی درست نیست. مقدار جذب را در معادله بگذارید: x = (0.435 − 0.032) ÷ 0.00062"
          : "غلظت نهایی را در ضریب رقیق‌سازی (۵) ضرب کنید.",
      });
    }
  };

  if (finished) {
    return (
      <div className="space-y-3">
        <Banner ok>غلظت نمونه {fa("۳۲۵۰")} میکروگرم در میلی‌لیتر است (با احتساب رقیق‌سازی ۱:۵).</Banner>
        <DoneBanner score={score} onRestart={reset} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-violet-50/60 to-slate-50 p-4">
        <p className="mb-2 text-[11.5px] font-bold text-slate-700">سری استاندارد BSA — جذب در ۵۹۵ نانومتر</p>
        <div className="mb-3 flex items-end justify-center gap-3">
          {STANDARDS.map((s) => (
            <div key={s.c} className="text-center">
              <div
                className="mx-auto h-14 w-6 rounded-b-md rounded-t-sm border border-slate-200 bg-violet-600"
                style={{ opacity: 0.15 + (s.a / 0.652) * 0.8 }}
              />
              <p className="mt-1 font-mono text-[9px] text-slate-500">{s.c}</p>
            </div>
          ))}
          <div className="text-center">
            <div className="mx-auto h-14 w-6 rounded-b-md rounded-t-sm border-2 border-emerald-400 bg-violet-600" style={{ opacity: 0.15 + (UNKNOWN_A / 0.652) * 0.8 }} />
            <p className="mt-1 font-mono text-[9px] font-bold text-emerald-600">?</p>
          </div>
        </div>
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white text-[11px]">
          <table className="w-full text-center">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                <th className="px-2 py-1.5 font-semibold">غلظت (µg/mL)</th>
                {STANDARDS.map((s) => (
                  <th key={s.c} className="px-2 py-1.5 font-mono font-semibold">{fa(s.c)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-slate-100">
                <td className="px-2 py-1.5 font-semibold text-slate-600">جذب A595</td>
                {STANDARDS.map((s) => (
                  <td key={s.c} className="px-2 py-1.5 font-mono">{s.a.toFixed(3)}</td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-2">
        <Formula>y = 0.00062x + 0.032</Formula>
        <p className="text-[11.5px] leading-6 text-slate-600">
          نمونهٔ مجهول جذب <span className="font-mono font-bold">A595 = 0.435</span> دارد و قبل از سنجش{" "}
          <span className="font-bold">۱:۵</span> رقیق شده است.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold text-slate-600">غلظت از منحنی (µg/mL)</span>
          <input
            dir="ltr"
            inputMode="decimal"
            value={conc}
            onChange={(e) => setConc(e.target.value)}
            placeholder="650"
            className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-[12.5px] outline-none focus:border-emerald-400"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[11px] font-semibold text-slate-600">غلظت نهایی نمونه (µg/mL)</span>
          <input
            dir="ltr"
            inputMode="decimal"
            value={finalConc}
            onChange={(e) => setFinalConc(e.target.value)}
            placeholder="3250"
            className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-[12.5px] outline-none focus:border-emerald-400"
          />
        </label>
      </div>
      <PrimaryButton onClick={check}>محاسبه و بررسی</PrimaryButton>

      {feedback && <Banner ok={feedback.ok}>{feedback.text}</Banner>}
      {done && !finished && (
        <p className="text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  6) MICROSCOPE FOCUS
// ═══════════════════════════════════════════════════════════════════════════

const OBJECTIVES = [
  { mag: 4, target: 55 },
  { mag: 10, target: 62 },
  { mag: 40, target: 70 },
  { mag: 100, target: 78 },
];

function MicroscopeSim({ done, onComplete }: SimProps) {
  const [stage, setStage] = useState<"focus" | "quiz" | "done">("focus");
  const [mag, setMag] = useState(10);
  const [coarse, setCoarse] = useState(20);
  const [fine, setFine] = useState(0);
  const [light, setLight] = useState(60);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const objective = useMemo(() => OBJECTIVES.find((o) => o.mag === mag)!, [mag]);
  const diff = Math.abs(coarse + fine * 0.6 - objective.target);
  const blur = Math.min(12, diff * 0.45 + (light < 40 ? 3 : 0));
  const score = Math.max(60, 100 - mistakes * 12);

  const reset = () => {
    setStage("focus");
    setMag(10);
    setCoarse(20);
    setFine(0);
    setLight(60);
    setMistakes(0);
    setFeedback(null);
  };

  const checkFocus = () => {
    if (light < 50) {
      setMistakes((m) => m + 1);
      setFeedback({ ok: false, text: "میدان دید تاریک است. نور را بیشتر کنید." });
      return;
    }
    if (diff > 5) {
      setMistakes((m) => m + 1);
      setFeedback({ ok: false, text: "تصویر هنوز تار است. با پیچ تنظیم درشت نزدیک شوید و با پیچ ریز واضح کنید." });
      return;
    }
    setFeedback({ ok: true, text: "تصویر واضح است! حالا بزرگنمایی کل را حساب کنید." });
    setStage("quiz");
  };

  if (stage === "done") {
    return <DoneBanner score={score} onRestart={reset} />;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-900 to-slate-800 p-4">
        <div
          className="relative mx-auto flex size-44 items-center justify-center overflow-hidden rounded-full border-4 border-slate-600 bg-[radial-gradient(circle_at_50%_45%,#f8fafc,#e2e8f0)]"
          style={{ filter: `brightness(${0.35 + light / 150})` }}
        >
          <div
            className="grid grid-cols-3 gap-1.5 transition-[filter] duration-200"
            style={{ filter: `blur(${blur}px)` }}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <div
                key={i}
                className="relative size-10 rounded-lg border border-emerald-700/40 bg-emerald-200/70"
              >
                <span className="absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-700/70" />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-[10.5px] text-slate-300">
          <span>عدسی شیئی: {fa(mag)}×</span>
          <span>بزرگنمایی کل: {fa(10 * mag)}×</span>
          <span className={blur < 1.5 ? "font-bold text-emerald-400" : "text-slate-400"}>
            {blur < 1.5 ? "تصویر واضح" : "تصویر تار"}
          </span>
        </div>
      </div>

      {stage === "focus" && (
        <div className="space-y-3">
          <StepTitle n={1}>تنظیم عدسی و فوکوس</StepTitle>
          <div className="grid grid-cols-4 gap-2">
            {OBJECTIVES.map((o) => (
              <Choice
                key={o.mag}
                active={mag === o.mag}
                onClick={() => {
                  setMag(o.mag);
                  setCoarse(20);
                  setFine(0);
                  setFeedback(null);
                }}
              >
                {fa(o.mag)}×
              </Choice>
            ))}
          </div>
          <label className="block">
            <span className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
              <span>پیچ تنظیم درشت</span>
              <span dir="ltr" className="font-mono">{fa(coarse)}</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={coarse}
              onChange={(e) => { setCoarse(Number(e.target.value)); setFeedback(null); }}
              className="w-full accent-emerald-600"
            />
          </label>
          <label className="block">
            <span className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
              <span>پیچ تنظیم ریز</span>
              <span dir="ltr" className="font-mono">{fa(fine)}</span>
            </span>
            <input
              type="range"
              min={-8}
              max={8}
              value={fine}
              onChange={(e) => { setFine(Number(e.target.value)); setFeedback(null); }}
              className="w-full accent-emerald-600"
            />
          </label>
          <label className="block">
            <span className="mb-1 flex justify-between text-[11px] font-semibold text-slate-600">
              <span>شدت نور</span>
              <span dir="ltr" className="font-mono">{fa(light)}٪</span>
            </span>
            <input
              type="range"
              min={0}
              max={100}
              value={light}
              onChange={(e) => { setLight(Number(e.target.value)); setFeedback(null); }}
              className="w-full accent-emerald-600"
            />
          </label>
          <PrimaryButton onClick={checkFocus}>بررسی وضوح تصویر</PrimaryButton>
        </div>
      )}

      {stage === "quiz" && (
        <div className="space-y-3">
          <Banner ok>تصویر واضح است. عدسی چشمی ۱۰× و عدسی شیئی {fa(mag)}× است.</Banner>
          <StepTitle n={2}>محاسبهٔ بزرگنمایی کل</StepTitle>
          <p className="text-[12px] text-slate-600">بزرگنمایی کل میکروسکوپ در این حالت چقدر است؟</p>
          <div className="grid grid-cols-3 gap-2">
            {[50, 400, 4000].map((v) => (
              <Choice
                key={v}
                onClick={() => {
                  if (v === 400) {
                    setFeedback({ ok: true, text: "درست است: ۱۰ × ۴۰ = ۴۰۰ برابر." });
                    setStage("done");
                    onComplete(score);
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: "بزرگنمایی کل برابر حاصل‌ضرب عدسی چشمی در عدسی شیئی است." });
                  }
                }}
              >
                {fa(v)}×
              </Choice>
            ))}
          </div>
        </div>
      )}

      {feedback && <Banner ok={feedback.ok}>{feedback.text}</Banner>}
      {done && (
        <p className="text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  7) PCR REACTION SETUP
// ═══════════════════════════════════════════════════════════════════════════

function PcrSim({ done, onComplete }: SimProps) {
  const [stage, setStage] = useState<"mix" | "program" | "run" | "done">("mix");
  const [mix, setMix] = useState("");
  const [primers, setPrimers] = useState("");
  const [template, setTemplate] = useState("");
  const [anneal, setAnneal] = useState<number | null>(null);
  const [cycles, setCycles] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const score = Math.max(60, 100 - mistakes * 15);

  const reset = () => {
    setStage("mix");
    setMix("");
    setPrimers("");
    setTemplate("");
    setAnneal(null);
    setCycles(null);
    setRunning(false);
    setMistakes(0);
    setFeedback(null);
  };

  const num = (s: string) => Number(s.replace(/[٫,]/g, ".").replace(/[۰-۹]/g, (d) => String(FA_DIGITS.indexOf(d))));

  const checkMix = () => {
    const m = num(mix);
    const p = num(primers);
    const t = num(template);
    if (![m, p, t].every((x) => Number.isFinite(x))) {
      setFeedback({ ok: false, text: "حجم هر سه جزء را به میکرولیتر وارد کنید." });
      return;
    }
    if (m + p + t > 20) {
      setMistakes((x) => x + 1);
      setFeedback({ ok: false, text: "مجموع اجزا از ۲۰ میکرولیتر بیشتر شد؛ حجم آب مقطر منفی می‌شود." });
      return;
    }
    const ok = Math.abs(m - 10) <= 0.5 && Math.abs(p - 2) <= 0.5 && Math.abs(t - 2) <= 0.5;
    if (!ok) {
      setMistakes((x) => x + 1);
      setFeedback({ ok: false, text: "ترکیب درست برای واکنش ۲۰ میکرولیتری: ۱۰ مستر میکس + ۲ پرایمر + ۲ الگو + ۶ آب مقطر." });
      return;
    }
    setFeedback({ ok: true, text: `ترکیب درست است: ${fa(20 - (m + p + t))} میکرولیتر آب مقطر اضافه کنید.` });
    setStage("program");
  };

  const checkProgram = () => {
    if (anneal === null || cycles === null) {
      setFeedback({ ok: false, text: "دمای اتصال پرایمر و تعداد چرخه‌ها را انتخاب کنید." });
      return;
    }
    if (anneal !== 58) {
      setMistakes((x) => x + 1);
      setFeedback({ ok: false, text: "دمای اتصال باید حدود ۵ درجه کمتر از Tm پرایمر (۶۰ درجه) باشد؛ ۵۸ درجه مناسب است." });
      return;
    }
    if (cycles !== 30) {
      setMistakes((x) => x + 1);
      setFeedback({ ok: false, text: "برای مقدار معمول DNA و PCR معمولی، ۳۰ چرخه کافی است." });
      return;
    }
    setFeedback({ ok: true, text: "برنامه آماده است: ۹۵ درجه واسرشت، ۵۸ درجه اتصال، ۷۲ درجه گسترش." });
    setStage("run");
  };

  const run = () => {
    setRunning(true);
    setFeedback(null);
    timer.current = window.setTimeout(() => {
      setRunning(false);
      setStage("done");
      onComplete(score);
    }, 1400);
  };

  if (stage === "done" && !running) {
    return (
      <div className="space-y-3">
        <Banner ok>واکنش PCR کامل شد؛ میلیون‌ها نسخه از قطعهٔ هدف ساخته شد.</Banner>
        <DoneBanner score={score} onRestart={reset} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-teal-50/60 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-end gap-1.5">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="flex h-16 w-5 flex-col justify-end overflow-hidden rounded-b-full rounded-t-sm border border-slate-300 bg-white/70">
                <div className={cn("w-full", stage === "run" || running ? "animate-pulse bg-emerald-400" : "bg-teal-400/70")} style={{ height: `${stage === "mix" ? 30 : stage === "program" ? 55 : 75}%` }} />
              </div>
            ))}
          </div>
          <div className="rounded-xl bg-slate-800 px-3 py-2 text-center">
            <p className="font-mono text-[15px] font-extrabold text-emerald-300">{running ? "95°C → 58°C → 72°C" : stage === "mix" ? "20 µL" : "30 cycles"}</p>
            <p className="mt-1 text-[9.5px] text-slate-400">ترموسایکلر</p>
          </div>
        </div>
      </div>

      {stage === "mix" && (
        <div className="space-y-3">
          <StepTitle n={1}>چیدن اجزای واکنش روی یخ</StepTitle>
          <Formula>10 + 2 + 2 + 6 µL = 20 µL</Formula>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "مستر میکس", value: mix, set: setMix, ph: "10" },
              { label: "پرایمر (جفت)", value: primers, set: setPrimers, ph: "2" },
              { label: "DNA الگو", value: template, set: setTemplate, ph: "2" },
            ].map((f) => (
              <label key={f.label} className="block">
                <span className="mb-1 block text-[10.5px] font-semibold text-slate-600">{f.label} (µL)</span>
                <input
                  dir="ltr"
                  inputMode="decimal"
                  value={f.value}
                  onChange={(e) => f.set(e.target.value)}
                  placeholder={f.ph}
                  className="h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 font-mono text-[12.5px] outline-none focus:border-emerald-400"
                />
              </label>
            ))}
          </div>
          <PrimaryButton onClick={checkMix}>بررسی ترکیب واکنش</PrimaryButton>
          <p className="text-[11px] text-slate-500">باقی حجم را آب مقطر بدون RNase پر می‌کند.</p>
        </div>
      )}

      {stage === "program" && (
        <div className="space-y-3">
          <StepTitle n={2}>برنامه‌ریزی ترموسایکلر</StepTitle>
          <p className="text-[11.5px] text-slate-600">دمای اتصال پرایمر:</p>
          <div className="grid grid-cols-3 gap-2">
            {[48, 58, 68].map((t) => (
              <Choice key={t} active={anneal === t} onClick={() => setAnneal(t)}>
                {fa(t)}°C
              </Choice>
            ))}
          </div>
          <p className="text-[11.5px] text-slate-600">تعداد چرخه:</p>
          <div className="grid grid-cols-3 gap-2">
            {[15, 30, 45].map((c) => (
              <Choice key={c} active={cycles === c} onClick={() => setCycles(c)}>
                {fa(c)} چرخه
              </Choice>
            ))}
          </div>
          <PrimaryButton onClick={checkProgram}>ثبت برنامه</PrimaryButton>
        </div>
      )}

      {stage === "run" && (
        <div className="space-y-3">
          <Banner ok>واکنش آمادهٔ اجراست: ۹۵°C، ۵۸°C و ۷۲°C به مدت ۳۰ چرخه.</Banner>
          <PrimaryButton onClick={run} disabled={running}>
            {running ? "در حال اجرای چرخه‌ها…" : "شروع PCR"}
          </PrimaryButton>
        </div>
      )}

      {feedback && <Banner ok={feedback.ok}>{feedback.text}</Banner>}
      {done && (
        <p className="text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  8) AGAROSE GEL ELECTROPHORESIS
// ═══════════════════════════════════════════════════════════════════════════

function GelSim({ done, onComplete }: SimProps) {
  const [stage, setStage] = useState<"agar" | "load" | "run" | "read" | "done">("agar");
  const [running, setRunning] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const score = Math.max(60, 100 - mistakes * 15);

  const reset = () => {
    setStage("agar");
    setRunning(false);
    setMistakes(0);
    setFeedback(null);
  };

  const startRun = () => {
    setRunning(true);
    setFeedback(null);
    timer.current = window.setTimeout(() => {
      setRunning(false);
      setStage("read");
    }, 1400);
  };

  if (stage === "done") {
    return (
      <div className="space-y-3">
        <Banner ok>الکتروفورز کامل شد؛ باند ۵۰۰ جفت‌بازی دورتر از چاهک حرکت کرده است.</Banner>
        <DoneBanner score={score} onRestart={reset} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-cyan-50/60 p-4">
        <div className="relative mx-auto h-32 w-full max-w-xs overflow-hidden rounded-xl border-2 border-slate-300 bg-cyan-100/70">
          {Array.from({ length: 5 }, (_, i) => (
            <span key={i} className="absolute top-2 h-2 w-6 rounded-sm bg-teal-800/70" style={{ left: `${8 + i * 19}%` }} />
          ))}
          {Array.from({ length: 5 }, (_, i) => {
            const y = stage === "agar" || stage === "load" ? 0 : 18 + [12, 30, 46, 62, 38][i];
            return (
              <span
                key={`b-${i}`}
                className="absolute rounded-sm bg-violet-700/80 transition-all duration-700"
                style={{ left: `${6 + i * 19}%`, top: `${y}px`, width: i === 0 ? "5%" : "7%", height: i === 0 ? 3 : 5, opacity: stage === "agar" || stage === "load" ? 0 : 1 }}
              />
            );
          })}
        </div>
        <p className="mt-2 text-center text-[10.5px] text-slate-500">
          {stage === "agar" ? "انتخاب درصد ژل" : stage === "load" ? "بارگذاری نمونه‌ها" : running ? "در حال حرکت باندها…" : "باندهای جدا شده"}
        </p>
      </div>

      {stage === "agar" && (
        <div className="space-y-3">
          <StepTitle n={1}>درصد ژل آگارز برای قطعات ۵۰۰ تا ۳۰۰۰ جفت‌بازی</StepTitle>
          <div className="grid grid-cols-3 gap-2">
            {[
              { v: 0.8, ok: false },
              { v: 1, ok: true },
              { v: 2, ok: false },
            ].map((o) => (
              <Choice
                key={o.v}
                onClick={() => {
                  if (o.ok) {
                    setFeedback({ ok: true, text: "ژل ۱٪ برای قطعات ۵۰۰ تا ۳۰۰۰ جفت‌بازی مناسب است." });
                    setStage("load");
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: o.v < 1 ? "ژل رقیق‌تر برای قطعات بزرگ است و باندهای کوچک جدا نمی‌شوند." : "ژل غلیظ‌تر برای قطعات کوچک است و حرکت باندها کند می‌شود." });
                  }
                }}
              >
                {fa(o.v)}٪ آگارز
              </Choice>
            ))}
          </div>
        </div>
      )}

      {stage === "load" && (
        <div className="space-y-3">
          <StepTitle n={2}>ترتیب بارگذاری چاهک‌ها</StepTitle>
          <p className="text-[11.5px] text-slate-600">کدام ترتیب برای خواندن اندازهٔ نمونه‌ها درست است؟</p>
          <div className="grid gap-2">
            {[
              { label: "مارکر DNA در چاهک اول، نمونه‌ها در چاهک‌های بعدی", ok: true },
              { label: "نمونه‌ها اول و مارکر در آخرین چاهک", ok: false },
              { label: "همهٔ نمونه‌ها در یک چاهک", ok: false },
            ].map((o) => (
              <Choice
                key={o.label}
                onClick={() => {
                  if (o.ok) {
                    setFeedback({ ok: true, text: "درست است؛ مارکر کنار نمونه‌ها اندازهٔ قطعات را مشخص می‌کند." });
                    setStage("run");
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: "برای مقایسهٔ اندازه‌ها به مارکر نیاز دارید و هر نمونه چاهک خودش را دارد." });
                  }
                }}
              >
                {o.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {stage === "run" && (
        <div className="space-y-3">
          <StepTitle n={3}>تنظیم ولتاژ و زمان</StepTitle>
          <div className="grid gap-2">
            {[
              { label: "۱۰۰ ولت به مدت ۳۵ دقیقه", ok: true },
              { label: "۲۰۰ ولت به مدت ۲۰ دقیقه (سریع)", ok: false },
              { label: "۲۰ ولت به مدت ۱۰ دقیقه", ok: false },
            ].map((o) => (
              <Choice
                key={o.label}
                disabled={running}
                onClick={() => {
                  if (o.ok) {
                    setFeedback({ ok: true, text: "ولتاژ ۱۰۰ ولت و ۳۵ دقیقه برای ژل ۱٪ مناسب است." });
                    startRun();
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: o.label.startsWith("۲۰۰") ? "ولتاژ زیاد ژل را داغ می‌کند و باندها پهن و خراب می‌شوند." : "ولتاژ و زمان کم است؛ باندها از چاهک بیرون نمی‌آیند." });
                  }
                }}
              >
                {o.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {stage === "read" && (
        <div className="space-y-3">
          <Banner ok>باند قطعهٔ ناشناس دورتر از باند ۱۵۰۰ جفت‌بازی مارکر حرکت کرده است.</Banner>
          <StepTitle n={4}>تخمین اندازهٔ قطعه</StepTitle>
          <p className="text-[11.5px] text-slate-600">قطعهٔ کوچک‌تر کدام است؟</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "۳۰۰۰ جفت‌بازی", ok: false },
              { label: "۵۰۰ جفت‌بازی", ok: true },
              { label: "۱۵۰۰ جفت‌بازی", ok: false },
            ].map((o) => (
              <Choice
                key={o.label}
                onClick={() => {
                  if (o.ok) {
                    setFeedback({ ok: true, text: "درست است؛ قطعات کوچک‌تر سریع‌تر در ژل حرکت می‌کنند و دورتر می‌روند." });
                    setStage("done");
                    onComplete(score);
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: "هرچه قطعه کوچک‌تر باشد، سریع‌تر حرکت می‌کند و به چاهک نزدیک‌تر است؟ نه، دورتر می‌رود." });
                  }
                }}
              >
                {o.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {feedback && <Banner ok={feedback.ok}>{feedback.text}</Banner>}
      {done && (
        <p className="text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  9) MICROPIPETTE
// ═══════════════════════════════════════════════════════════════════════════

function PipetteSim({ done, onComplete }: SimProps) {
  const [stage, setStage] = useState<"select" | "set" | "aspirate" | "done">("select");
  const [volume, setVolume] = useState(100);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const score = Math.max(60, 100 - mistakes * 15);
  const TARGET = 250;

  const reset = () => {
    setStage("select");
    setVolume(100);
    setMistakes(0);
    setFeedback(null);
  };

  if (stage === "done") {
    return <DoneBanner score={score} onRestart={reset} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-5 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-emerald-50/60 p-4">
        <div className="flex flex-col items-center">
          <div className="h-6 w-8 rounded-t-lg bg-sky-500" />
          <div className="relative h-24 w-5 rounded-md border border-slate-300 bg-white">
            <span className="absolute inset-x-0 top-1/2 h-px bg-slate-300" />
            <span className="absolute inset-x-0 top-1/4 h-px bg-slate-200" />
            <span className="absolute inset-x-0 top-3/4 h-px bg-slate-200" />
          </div>
          <div className="h-7 w-2.5 bg-slate-300" />
          <div className="h-0 w-0 border-x-[6px] border-t-[16px] border-x-transparent border-t-amber-400" />
        </div>
        <div className="text-center">
          <div className="rounded-xl bg-slate-800 px-3 py-2 font-mono text-[15px] font-extrabold text-emerald-300">{fa(volume)} µL</div>
          <p className="mt-1 text-[10px] text-slate-500">حجم تنظیم‌شده روی پیپت</p>
        </div>
      </div>

      {stage === "select" && (
        <div className="space-y-3">
          <StepTitle n={1}>برداشتن ۲۵۰ میکرولیتر — کدام پیپت؟</StepTitle>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: "P20", range: "۲ تا ۲۰ µL", ok: false },
              { label: "P200", range: "۲۰ تا ۲۰۰ µL", ok: false },
              { label: "P1000", range: "۱۰۰ تا ۱۰۰۰ µL", ok: true },
            ].map((o) => (
              <Choice
                key={o.label}
                onClick={() => {
                  if (o.ok) {
                    setFeedback({ ok: true, text: "P1000 برای ۲۵۰ میکرولیتر مناسب است." });
                    setStage("set");
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: `${o.label} فقط ${o.range} را دقیق می‌گیرد؛ ۲۵۰ میکرولیتر از محدودهٔ آن بیرون است.` });
                  }
                }}
              >
                <span className="block">{o.label}</span>
                <span className="mt-0.5 block text-[10px] opacity-70">{o.range}</span>
              </Choice>
            ))}
          </div>
        </div>
      )}

      {stage === "set" && (
        <div className="space-y-3">
          <StepTitle n={2}>تنظیم دقیق حجم روی ۲۵۰ میکرولیتر</StepTitle>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => { setVolume((v) => Math.max(100, v - 10)); setFeedback(null); }}
              className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              aria-label="کم کردن"
            >
              <Minus className="size-4" />
            </button>
            <span dir="ltr" className="w-20 text-center font-mono text-[15px] font-extrabold text-slate-800">{fa(volume)} µL</span>
            <button
              type="button"
              onClick={() => { setVolume((v) => Math.min(1000, v + 10)); setFeedback(null); }}
              className="flex size-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              aria-label="زیاد کردن"
            >
              <Plus className="size-4" />
            </button>
          </div>
          <PrimaryButton
            onClick={() => {
              if (Math.abs(volume - TARGET) <= 5) {
                setFeedback({ ok: true, text: "حجم دقیق تنظیم شد؛ سرسمپلر را محکم ببندید." });
                setStage("aspirate");
              } else {
                setMistakes((m) => m + 1);
                setFeedback({ ok: false, text: "حجم هنوز با ۲۵۰ میکرولیتر فاصله دارد." });
              }
            }}
          >
            ثبت حجم
          </PrimaryButton>
        </div>
      )}

      {stage === "aspirate" && (
        <div className="space-y-3">
          <StepTitle n={3}>روش درست برداشتن مایع</StepTitle>
          <div className="grid gap-2">
            {[
              { label: "پیستون تا توقف اول، فرو بردن نوک، رها کردن آرام", ok: true },
              { label: "پیستون تا توقف دوم، رها کردن سریع در هوا", ok: false },
              { label: "فشردن پیستون بعد از بیرون آوردن نوک از مایع", ok: false },
            ].map((o) => (
              <Choice
                key={o.label}
                onClick={() => {
                  if (o.ok) {
                    setStage("done");
                    onComplete(score);
                  } else {
                    setMistakes((m) => m + 1);
                    setFeedback({ ok: false, text: "برای برداشتن دقیق، پیستون تا توقف اول کافی است و باید نوک را در مایع نگه دارید." });
                  }
                }}
              >
                {o.label}
              </Choice>
            ))}
          </div>
        </div>
      )}

      {feedback && <Banner ok={feedback.ok}>{feedback.text}</Banner>}
      {done && (
        <p className="text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
//  DISPATCHER
// ═══════════════════════════════════════════════════════════════════════════

export function StationSimulator({ id, done, onComplete }: { id: StationId } & SimProps) {
  switch (id) {
    case "ph":
      return <PhCalibrationSim done={done} onComplete={onComplete} />;
    case "saline":
      return <SalinePrepSim done={done} onComplete={onComplete} />;
    case "pcr":
      return <PcrSim done={done} onComplete={onComplete} />;
    case "centrifuge":
      return <CentrifugeSim done={done} onComplete={onComplete} />;
    case "cellcount":
      return <CellCountSim done={done} onComplete={onComplete} />;
    case "bradford":
      return <BradfordSim done={done} onComplete={onComplete} />;
    case "microscope":
      return <MicroscopeSim done={done} onComplete={onComplete} />;
    case "pipette":
      return <PipetteSim done={done} onComplete={onComplete} />;
    case "gel":
      return <GelSim done={done} onComplete={onComplete} />;
    default:
      return <ExtraStationSimulator id={id} done={done} onComplete={onComplete} />;
  }
}
