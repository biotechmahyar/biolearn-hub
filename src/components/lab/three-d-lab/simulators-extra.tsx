import { useState } from "react";
import { CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import type { StationId } from "@/lib/virtual-lab-3d/lab-store";
import { cn } from "@/lib/utils";

type Option = { label: string; ok: boolean; why: string };
type QuizStep = { title: string; prompt: string; options: Option[] };

const FA_DIGITS = "۰۱۲۳۴۵۶۷۸۹";
function fa(n: number | string) {
  return String(n).replace(/\d/g, (d) => FA_DIGITS[Number(d)]);
}

const QUIZZES: Partial<Record<StationId, QuizStep[]>> = {
  "protein-assay": [
    {
      title: "طول موج سنجش BCA",
      prompt: "برای خواندن جذب کمپلکس مس با معرف BCA از کدام طول موج استفاده می‌شود؟",
      options: [
        { label: "۵۹۵ نانومتر", ok: false, why: "۵۹۵ نانومتر مربوط به معرف برادفورد است، نه BCA." },
        { label: "۵۶۲ نانومتر", ok: true, why: "درست است؛ کمپلکس BCA بیشترین جذب را در ۵۶۲ نانومتر دارد." },
        { label: "۲۸۰ نانومتر", ok: false, why: "۲۸۰ نانومتر جذب اسیدهای آمینه آروماتیک است و برای BCA اختصاصی نیست." },
      ],
    },
    {
      title: "محاسبه از منحنی استاندارد",
      prompt: "معادلهٔ خط استاندارد y = ۰٫۰۰۱۸x + ۰٫۰۵ است و جذب نمونه ۰٫۴۱ می‌باشد. غلظت نمونه چند میکروگرم بر میلی‌لیتر است؟",
      options: [
        { label: "۲۰۰ میکروگرم بر میلی‌لیتر", ok: true, why: "x = (0.41 − 0.05) ÷ 0.0018 = 200." },
        { label: "۲۵۰ میکروگرم بر میلی‌لیتر", ok: false, why: "عرض از مبدأ را کم نکردی؛ (۰٫۴۱ ÷ ۰٫۰۰۱۸ ≈ ۲۲۸)." },
        { label: "۱۵۰ میکروگرم بر میلی‌لیتر", ok: false, why: "دوباره فرمول y = mx + b را حساب کن." },
      ],
    },
    {
      title: "اعمال ضریب رقیق‌سازی",
      prompt: "نمونه ۵ برابر رقیق شده بود. غلظت پروتئین در نمونهٔ اصلی چند میکروگرم بر میلی‌لیتر است؟",
      options: [
        { label: "۱۰۰۰ میکروگرم بر میلی‌لیتر", ok: true, why: "۲۰۰ × ۵ = ۱۰۰۰." },
        { label: "۲۰۰ میکروگرم بر میلی‌لیتر", ok: false, why: "این غلظت خود چاهک است؛ باید در ضریب رقیق‌سازی ضرب شود." },
        { label: "۴۰ میکروگرم بر میلی‌لیتر", ok: false, why: "ضریب رقیق‌سازی را تقسیم نکن؛ باید ضرب شود." },
      ],
    },
  ],
  "sds-page": [
    {
      title: "انتخاب درصد ژل",
      prompt: "برای جداسازی پروتئین‌های ۱۵ تا ۱۰۰ کیلودالتون کدام درصد ژل پلی‌آکریل‌آمید مناسب‌تر است؟",
      options: [
        { label: "۱۲٪", ok: true, why: "ژل ۱۲٪ برای محدودهٔ ۱۵ تا ۱۰۰ کیلودالتون مناسب است." },
        { label: "۵٪", ok: false, why: "ژل ۵٪ برای پروتئین‌های بسیار بزرگ‌تر (بیش از ۲۰۰ کیلودالتون) است." },
        { label: "۲۰٪", ok: false, why: "ژل ۲۰٪ برای پپتیدهای کوچک است و پروتئین هدف را به‌درستی جدا نمی‌کند." },
      ],
    },
    {
      title: "دناتوره‌سازی نمونه",
      prompt: "برای دناتوره کردن کامل پروتئین‌ها قبل از بارگذاری چه کاری درست است؟",
      options: [
        { label: "مخلوط با بافر لدر و SDS، حرارت ۹۵ درجه به مدت ۵ دقیقه", ok: true, why: "SDS بار منفی یکنواخت می‌دهد و حرارت ساختار را باز می‌کند؛ بتامرکاپتواتانول پیوندهای دی‌سولفیدی را می‌شکند." },
        { label: "فقط افزودن SDS در دمای اتاق", ok: false, why: "بدون حرارت و عامل احیاکننده، دناتوره‌سازی کامل نمی‌شود." },
        { label: "فقط حرارت دادن نمونه بدون بافر", ok: false, why: "بدون SDS بار یکنواخت ایجاد نمی‌شود و جداسازی بر اساس وزن مولکولی ممکن نیست." },
      ],
    },
    {
      title: "جهت مهاجرت باندها",
      prompt: "در ژل عمودی SDS-PAGE، پروتئین‌های سبک‌تر در کجای ژل قرار می‌گیرند؟",
      options: [
        { label: "پایین ژل، دورتر از چاهک", ok: true, why: "پروتئین‌های کوچک‌تر در شبکهٔ ژل سریع‌تر حرکت می‌کنند و پایین‌تر می‌روند." },
        { label: "بالای ژل، نزدیک چاهک", ok: false, why: "پروتئین‌های سنگین‌تر نزدیک چاهک باقی می‌مانند." },
        { label: "اصلاً وارد ژل نمی‌شوند", ok: false, why: "پروتئین‌های کوچک‌تر راحت‌تر وارد شبکهٔ ژل می‌شوند." },
      ],
    },
  ],
  "western-blot": [
    {
      title: "جهت انتقال",
      prompt: "در انتقال مرطوب، پروتئین‌ها از کدام سمت به کدام سمت حرکت می‌کنند؟",
      options: [
        { label: "از ژل به سمت غشا (سمت آند)", ok: true, why: "پروتئین‌های دارای بار منفی از کاتد (سمت ژل) به سمت آند (سمت غشا) حرکت می‌کنند." },
        { label: "از غشا به سمت ژل", ok: false, why: "این جهت برعکس است و پروتئین از غشا دور می‌شود." },
        { label: "جهت حرکت اهمیتی ندارد", ok: false, why: "اگر ساندویچ برعکس باشد، پروتئین به سمت بافر حرکت می‌کند و روی غشا نمی‌نشیند." },
      ],
    },
    {
      title: "بلوک کردن غشا",
      prompt: "برای جلوگیری از اتصال غیراختصاصی آنتی‌بادی به غشا از چه استفاده می‌شود؟",
      options: [
        { label: "شیر خشک ۵٪ یا BSA در بافر شست‌وشو", ok: true, why: "این پروتئین‌ها تمام جایگاه‌های خالی غشا را می‌پوشانند." },
        { label: "SDS غلیظ", ok: false, why: "SDS آنتی‌بادی و پروتئین‌های متصل را دناتوره می‌کند و اتصال را از بین می‌برد." },
        { label: "محلول لوگول", ok: false, why: "لوگول برای بلوک کردن غشای وسترن استفاده نمی‌شود." },
      ],
    },
    {
      title: "تشخیص با ECL",
      prompt: "نقش آنتی‌بادی ثانویهٔ متصل به HRP چیست؟",
      options: [
        { label: "تبدیل سوبسترای ECL به نور و ایجاد سیگنال قابل مشاهده", ok: true, why: "HRP روی آنتی‌بادی ثانویه سوبسترا را اکسید می‌کند و نور تولید می‌شود." },
        { label: "تشخیص مستقیم آنتی‌ژن بدون آنتی‌بادی اولیه", ok: false, why: "آنتی‌بادی ثانویه به بخش ثابت آنتی‌بادی اولیه متصل می‌شود، نه به آنتی‌ژن." },
        { label: "جدا کردن پروتئین از ژل", ok: false, why: "جداسازی کار ژل SDS-PAGE است، نه آنتی‌بادی." },
      ],
    },
  ],
  "colony-count": [
    {
      title: "پلیت قابل شمارش",
      prompt: "کدام محدودهٔ تعداد کلنی برای شمارش استاندارد روی پلیت قابل اعتماد است؟",
      options: [
        { label: "۳۰ تا ۳۰۰ کلنی", ok: true, why: "در این بازه خطای آماری و رقابت کلنی‌ها به حداقل می‌رسد." },
        { label: "کمتر از ۱۰ کلنی", ok: false, why: "تعداد کم، خطای نمونه‌برداری را زیاد می‌کند و قابل اعتماد نیست." },
        { label: "بیش از ۵۰۰ کلنی", ok: false, why: "در تعداد زیاد، کلنی‌ها روی هم می‌افتند و شمارش و رشد رقابتی می‌شود." },
      ],
    },
    {
      title: "محاسبهٔ CFU/ml",
      prompt: "پلیت رقت ۱۰ به توان ۵، ۴۵ کلنی دارد و ۰٫۱ میلی‌لیتر کشت داده شده است. CFU/ml چند است؟",
      options: [
        { label: "۴٫۵ × ۱۰ به توان ۷", ok: true, why: "45 ÷ (0.1 × 10⁻⁵) = 4.5 × 10⁷." },
        { label: "۴٫۵ × ۱۰ به توان ۶", ok: false, why: "حجم ۰٫۱ میلی‌لیتر را در حساب لحاظ کن." },
        { label: "۴٫۵ × ۱۰ به توان ۸", ok: false, why: "یک ده برابر زیاد محاسبه کردی؛ فرمول 45 ÷ (0.1 × 10⁻⁵) است." },
      ],
    },
    {
      title: "پلیت با کلنی زیاد",
      prompt: "اگر پلیت رقت پایین بیش از ۳۰۰ کلنی داشت، چه می‌کنی؟",
      options: [
        { label: "رقت بالاتر (بیش از حد رقیق‌شده) را شمارش می‌کنم", ok: true, why: "باید پلیتی با ۳۰ تا ۳۰۰ کلنی پیدا و از آن محاسبه کرد." },
        { label: "همان پلیت را با تخمین دقیق می‌شمارم", ok: false, why: "شمارش پلیت شلوغ نتیجهٔ غیرقابل استناد می‌دهد." },
        { label: "نتیجه را صفر گزارش می‌کنم", ok: false, why: "صفر فقط وقتی است که هیچ رشدی نباشد، نه وقتی کلنی زیاد است." },
      ],
    },
  ],
  fermentation: [
    {
      title: "دمای رشد",
      prompt: "برای کشت اشریشیا کلی در بیوراکتور معمولاً چه دمایی تنظیم می‌شود؟",
      options: [
        { label: "۳۷ درجهٔ سانتی‌گراد", ok: true, why: "دمای بهینهٔ رشد E. coli حدود ۳۷ درجه است." },
        { label: "۵۵ درجهٔ سانتی‌گراد", ok: false, why: "دمای بالا برای باکتری گرم منفی مثل E. coli کشنده است." },
        { label: "۴ درجهٔ سانتی‌گراد", ok: false, why: "دمای پایین رشد را متوقف می‌کند و برای نگهداری استفاده می‌شود." },
      ],
    },
    {
      title: "کنترل pH",
      prompt: "برای جلوگیری از افت رشد در اثر اسیدی شدن محیط، pH را حدوداً روی چه عددی نگه می‌داریم؟",
      options: [
        { label: "حدود ۷ با کنترل خودکار اسید و باز", ok: true, why: "E. coli در pH خنثی بهترین رشد را دارد و محیط با متابولیسم اسیدی می‌شود." },
        { label: "حدود ۴ بدون کنترل", ok: false, why: "pH اسیدی رشد را متوقف می‌کند." },
        { label: "حدود ۱۰", ok: false, why: "pH بازی شدید برای بیشتر باکتری‌ها سمی است." },
      ],
    },
    {
      title: "زمان برداشت محصول",
      prompt: "در فرمانتاسیون ناپیوسته، بهترین زمان برداشت محصول معمولاً کدام است؟",
      options: [
        { label: "پایان فاز لگاریتمی یا اوایل فاز سکون", ok: true, why: "در این زمان بیشترین زیست‌توده و محصول به دست می‌آید." },
        { label: "اوایل فاز تأخیری", ok: false, why: "در فاز تأخیری تعداد سلول‌ها هنوز بسیار کم است." },
        { label: "چند روز پس از مرگ کامل سلول‌ها", ok: false, why: "پس از مرگ سلول‌ها محصول تخریب می‌شود." },
      ],
    },
  ],
};

function QuizSim({
  stationId,
  done,
  onComplete,
}: {
  stationId: StationId;
  done: boolean;
  onComplete: (score: number) => void;
}) {
  const steps = QUIZZES[stationId] ?? [];
  const [idx, setIdx] = useState(0);
  const [mistakes, setMistakes] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [finished, setFinished] = useState(false);
  const [finalScore, setFinalScore] = useState(0);

  if (steps.length === 0) return null;

  if (finished) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
        <CheckCircle2 className="mx-auto size-8 text-emerald-600" />
        <p className="mt-2 text-[14px] font-extrabold text-emerald-900">تمرین این تکنیک کامل شد</p>
        <p className="mt-1 text-[12px] text-emerald-700">
          امتیاز شما: <span className="font-bold">{fa(finalScore)}</span> از ۱۰۰
        </p>
        <button
          type="button"
          onClick={() => {
            setIdx(0);
            setMistakes(0);
            setFeedback(null);
            setFinished(false);
          }}
          className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 text-[11.5px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-100"
        >
          <RotateCcw className="size-3.5" />
          تکرار تمرین
        </button>
      </div>
    );
  }

  const step = steps[idx];

  const choose = (opt: Option) => {
    if (opt.ok) {
      setFeedback({ ok: true, text: opt.why });
      const nextMistakes = mistakes;
      if (idx === steps.length - 1) {
        const score = Math.max(40, 100 - nextMistakes * 15);
        setFinalScore(score);
        setFinished(true);
        if (!done) onComplete(score);
      } else {
        setTimeout(() => {
          setIdx(idx + 1);
          setFeedback(null);
        }, 650);
      }
    } else {
      setMistakes((m) => m + 1);
      setFeedback({ ok: false, text: opt.why });
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-extrabold text-slate-800">
          تمرین گام‌به‌گام: {step.title}
        </p>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">
          گام {fa(idx + 1)} از {fa(steps.length)}
        </span>
      </div>
      <p className="mt-2 text-[12px] leading-6 text-slate-700">{step.prompt}</p>
      <div className="mt-2.5 space-y-2">
        {step.options.map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => choose(opt)}
            className={cn(
              "flex w-full items-start gap-2 rounded-xl border px-3 py-2.5 text-right text-[12px] font-semibold transition-all",
              feedback && feedback.ok && opt.ok
                ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50",
            )}
          >
            <span className="mt-0.5 size-2 shrink-0 rounded-full bg-emerald-500" />
            <span>{opt.label}</span>
          </button>
        ))}
      </div>
      {feedback && (
        <div
          className={cn(
            "mt-2.5 flex items-start gap-2 rounded-xl border px-3 py-2 text-[11.5px] leading-6",
            feedback.ok
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-amber-200 bg-amber-50 text-amber-800",
          )}
        >
          {feedback.ok ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
          ) : (
            <XCircle className="mt-0.5 size-4 shrink-0 text-amber-600" />
          )}
          <div>
            {feedback.text}
            {!feedback.ok && (
              <button
                type="button"
                onClick={() => setFeedback(null)}
                className="mr-2 underline decoration-amber-400 underline-offset-2"
              >
                دوباره تلاش کن
              </button>
            )}
          </div>
        </div>
      )}
      {done && (
        <p className="mt-2 text-center text-[11px] font-semibold text-emerald-600">
          این آزمایش را قبلاً کامل کرده‌اید؛ می‌توانید دوباره تمرین کنید.
        </p>
      )}
    </div>
  );
}

export function ExtraStationSimulator({
  id,
  done,
  onComplete,
}: {
  id: StationId;
  done: boolean;
  onComplete: (score: number) => void;
}) {
  if (!QUIZZES[id]) return null;
  return <QuizSim stationId={id} done={done} onComplete={onComplete} />;
}
