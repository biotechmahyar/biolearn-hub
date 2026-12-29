import type { RoomId } from "@/lib/virtual-lab-3d/lab-store";

export type SampleShape = "bottle" | "vial" | "dish" | "flask" | "tube";

export interface LabSample {
  id: string;
  room: RoomId;
  name: string;
  kind: string;
  storage: string;
  quantity: string;
  receivedAt: string;
  description: string;
  note: string;
  color: string;
  shape: SampleShape;
  /** Base position on the bench (y = 1.0 is the bench surface). */
  position: [number, number, number];
  /** Player-space anchor used for proximity detection. */
  anchor: [number, number];
}

/** Registered samples placed in every room. They can be inspected in 3D or
 *  opened from the sample catalogue, and their full record is shown in the UI. */
export const LAB_SAMPLES: LabSample[] = [
  // ── اتاق شیمی و محلول‌ها ─────────────────────────────────────────────────
  {
    id: "chem-buffer-7",
    room: "chemistry",
    name: "سرم استاندارد بافر ۷٫۰۰",
    kind: "سرم کالیبراسیون pH",
    storage: "یخچال ۴ درجهٔ سلسیوس",
    quantity: "۵۰ میلی‌لیتر",
    receivedAt: "۱۴۰۵/۰۹/۱۲",
    description:
      "بافر استاندارد با pH دقیق ۷٫۰۰ برای کالیبراسیون نقطهٔ دوم pH متر. رنگ محلول آبی است و روی برچسب بطری تاریخ باز شدن ثبت شده است.",
    note: "پس از هر بار مصرف درب بطری را ببند و به یخچال ۴ درجه برگردان. از تماس با نمونهٔ مجهول جلوگیری کن.",
    color: "#38bdf8",
    shape: "bottle",
    position: [-3.95, 1.0, -4.66],
    anchor: [-3.95, -4.2],
  },
  {
    id: "chem-saline",
    room: "chemistry",
    name: "سالین نرمال ۰٫۹٪",
    kind: "محلول نمکی استریل",
    storage: "قفسهٔ مواد، دمای اتاق",
    quantity: "۲۵۰ میلی‌لیتر",
    receivedAt: "۱۴۰۵/۰۹/۱۸",
    description:
      "محلول کلرید سدیم ۰٫۹٪ وزنی-حجمی که با ترازوی دقیق توزین و در اتوکلاو ۱۲۱ درجه استریل شده است.",
    note: "برچسب نام، غلظت و تاریخ روی بطری الزامی است. پس از استریل شدن تا زمان مصرف درب آن باز نشود.",
    color: "#22d3ee",
    shape: "bottle",
    position: [2.25, 1.0, -4.66],
    anchor: [2.25, -4.2],
  },
  {
    id: "chem-bsa",
    room: "chemistry",
    name: "استاندارد BSA ۱ میلی‌گرم بر میلی‌لیتر",
    kind: "پروتئین استاندارد",
    storage: "فریزر ۲۰- درجهٔ سلسیوس",
    quantity: "۱۰ ویال ۱ میلی‌لیتری",
    receivedAt: "۱۴۰۵/۰۹/۲۰",
    description:
      "آلبومین سرم گاوی خالص برای ساخت سری استاندارد در سنجش برادفورد و BCA. هر ویال یک بار مصرف است.",
    note: "پس از ذوب کامل، ویال را مخلوط کن ولی به‌شدت ورتکس نکن. باقی‌ماندهٔ ذوب‌شده را دوباره فریز نکن.",
    color: "#fbbf24",
    shape: "vial",
    position: [5.72, 1.0, -4.66],
    anchor: [5.72, -4.2],
  },
  {
    id: "chem-unknown",
    room: "chemistry",
    name: "نمونهٔ آب مجهول شمارهٔ ۳",
    kind: "نمونهٔ زیست‌محیطی",
    storage: "یخچال ۴ درجهٔ سلسیوس",
    quantity: "۱۰۰ میلی‌لیتر",
    receivedAt: "۱۴۰۵/۰۹/۲۵",
    description:
      "نمونهٔ آب چاه برای سنجش pH و سختی. pH مورد انتظار در محدودهٔ ۷ تا ۸٫۵ است و باید با بافرهای ۷ و ۱۰ بررسی شود.",
    note: "قبل از اندازه‌گیری، نمونه را به دمای اتاق برسان و الکترود را با آب مقطر بشویید.",
    color: "#34d399",
    shape: "flask",
    position: [0.68, 1.0, 0.72],
    anchor: [0.68, 2.05],
  },

  // ── اتاق زیست‌شناسی مولکولی ──────────────────────────────────────────────
  {
    id: "mol-dna-template",
    room: "molecular",
    name: "DNA الگو، ژنوم باکتری",
    kind: "اسیدنوکلئیک خالص",
    storage: "فریزر ۲۰- درجهٔ سلسیوس",
    quantity: "۵۰ میکرولیتر، غلظت ۵۰ نانوگرم بر میکرولیتر",
    receivedAt: "۱۴۰۵/۰۹/۱۵",
    description:
      "DNA ژنومی استخراج‌شده از کشت باکتری که به‌عنوان الگو در واکنش PCR ژن هدف استفاده می‌شود.",
    note: "در یخ نگه دار و از فریز-ذوب مکرر پرهیز کن. برای واکنش ۲۰ میکرولیتری حدود ۱ میکرولیتر کافی است.",
    color: "#a855f7",
    shape: "tube",
    position: [-3.95, 1.0, -4.66],
    anchor: [-3.95, -4.2],
  },
  {
    id: "mol-mastermix",
    room: "molecular",
    name: "مستر میکس PCR دو برابر",
    kind: "مخلوط واکنش آماده",
    storage: "فریزر ۲۰- درجهٔ سلسیوس",
    quantity: "۱ میلی‌لیتر، ۱۰ واکنش",
    receivedAt: "۱۴۰۵/۰۹/۲۲",
    description:
      "حاوی آنزیم DNA پلیمراز مقاوم به گرما، نوکلئوتیدها، بافر و منیزیم کلرید. فقط پرایمر و الگو باید اضافه شود.",
    note: "روی یخ ذوب کن و آرام مخلوط کن. آنزیم به گرما حساس است و نباید در دمای اتاق بماند.",
    color: "#38bdf8",
    shape: "vial",
    position: [1.35, 1.0, -4.66],
    anchor: [1.35, -4.2],
  },
  {
    id: "mol-ladder",
    room: "molecular",
    name: "لدر پروتئینی با وزن مولکولی معلوم",
    kind: "مارکر استاندارد",
    storage: "فریزر ۲۰- درجهٔ سلسیوس",
    quantity: "۲۵۰ میکرولیتر",
    receivedAt: "۱۴۰۵/۰۹/۲۴",
    description:
      "مخلوط پروتئین‌های استاندارد با بازهٔ ۱۰ تا ۱۸۰ کیلودالتون برای تخمین وزن باندها در SDS-PAGE و وسترن بلات.",
    note: "قبل از بارگذاری ۵ دقیقه در ۹۵ درجه حرارت بده و سپس روی یخ بگذار.",
    color: "#f472b6",
    shape: "vial",
    position: [4.95, 1.0, -4.62],
    anchor: [4.95, -4.2],
  },
  {
    id: "mol-pvdf",
    room: "molecular",
    name: "غشای PVDF آمادهٔ انتقال",
    kind: "غشای پروتئینی",
    storage: "جعبهٔ خشک، دمای اتاق",
    quantity: "۶ قطعه ۷ در ۹ سانتی‌متر",
    receivedAt: "۱۴۰۵/۰۹/۲۶",
    description:
      "غشای پلی‌وینیلیدین دی‌فلوراید که پس از فعال‌سازی با متانول برای انتقال پروتئین از ژل SDS-PAGE استفاده می‌شود.",
    note: "دست‌ها را با دستکش لمس کن و غشا را از لبه با پنس بگیر. نگذار خشک شود.",
    color: "#e2e8f0",
    shape: "dish",
    position: [-0.95, 1.03, 0.7],
    anchor: [-0.95, 2.05],
  },

  // ── اتاق میکروبیولوژی و کشت ──────────────────────────────────────────────
  {
    id: "mic-ecoli",
    room: "microbiology",
    name: "کشت شبانهٔ اشرشیاکلی",
    kind: "کشت مایع باکتری",
    storage: "انکوباتور ۳۷ درجهٔ سلسیوس",
    quantity: "۵۰ میلی‌لیتر محیط LB",
    receivedAt: "۱۴۰۵/۰۹/۲۷",
    description:
      "کشت تازهٔ باکتری گرم‌منفی در محیط لوریا-برتانی با کدورت حدود ۰٫۸ در طول موج ۶۰۰ نانومتر.",
    note: "در محیط بیوسفت کار کن و ظرف را بعد از استفاده در سطل بیوخطر بینداز. از تماس با پوست جلوگیری کن.",
    color: "#f59e0b",
    shape: "flask",
    position: [-0.05, 1.0, -4.66],
    anchor: [-0.05, -4.2],
  },
  {
    id: "mic-yeast",
    room: "microbiology",
    name: "سوسپانسیون مخمر نانوایی",
    kind: "کشت قارچی",
    storage: "یخچال ۴ درجهٔ سلسیوس",
    quantity: "۲۰ میلی‌لیتر",
    receivedAt: "۱۴۰۵/۰۹/۲۱",
    description:
      "سلول‌های مخمر زنده در محیط مالت برای شمارش سلولی با هموسیتومتر و رنگ‌آمیزی تریپان بلو.",
    note: "قبل از شمارش، سوسپانسیون را آرام هم بزن تا سلول‌ها یکنواخت شوند.",
    color: "#34d399",
    shape: "flask",
    position: [0.55, 1.0, -4.64],
    anchor: [0.55, -4.2],
  },
  {
    id: "mic-plate-unknown",
    room: "microbiology",
    name: "پلیت آگار مجهول، رقت ۱۰ به توان ۵",
    kind: "کشت جامد برای شمارش کلنی",
    storage: "انکوباتور ۳۷ درجهٔ سلسیوس",
    quantity: "یک پلیت ۹۰ میلی‌متری",
    receivedAt: "۱۴۰۵/۰۹/۲۸",
    description:
      "پلیت آگار نوترینت پس از کشت ۲۴ ساعته. کلنی‌ها باید در بازهٔ ۳۰ تا ۳۰۰ شمارش شوند تا نتیجه قابل اعتماد باشد.",
    note: "درب پلیت را فقط در محیط بیوسفت بردار. پلیت را برعکس نگه دار تا قطره‌های آب روی کلنی‌ها نریزد.",
    color: "#fb7185",
    shape: "dish",
    position: [0.95, 1.0, 0.7],
    anchor: [0.95, 2.05],
  },
  {
    id: "mic-antibiotic-plate",
    room: "microbiology",
    name: "پلیت آنتی‌بیوگرام با دیسک آنتی‌بیوتیک",
    kind: "آزمون حساسیت آنتی‌بیوتیکی",
    storage: "یخچال ۴ درجهٔ سلسیوس",
    quantity: "یک پلیت مولر-هینتون",
    receivedAt: "۱۴۰۵/۰۹/۲۹",
    description:
      "کشت چمنی باکتری با دیسک‌های آنتی‌بیوتیک برای سنجش قطر هالهٔ مهار رشد و تشخیص مقاومت آنتی‌بیوتیکی.",
    note: "پس از بیرون آوردن از یخچال، تا رسیدن به دمای اتاق حدود ۳۰ دقیقه صبر کن و سپس هاله‌ها را اندازه بگیر.",
    color: "#60a5fa",
    shape: "dish",
    position: [5.42, 1.0, -4.62],
    anchor: [5.42, -4.2],
  },
];

export const SAMPLE_BY_ID = Object.fromEntries(LAB_SAMPLES.map((s) => [s.id, s])) as Record<string, LabSample>;

export const SAMPLES_BY_ROOM = LAB_SAMPLES.reduce(
  (acc, sample) => {
    (acc[sample.room] ??= []).push(sample);
    return acc;
  },
  {} as Record<RoomId, LabSample[]>,
);
