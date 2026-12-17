import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Eye, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { StationId } from "@/lib/virtual-lab-3d/lab-store";
import { STATION_BY_ID } from "./experiments";
import { cn } from "@/lib/utils";

type Param = {
  key: string;
  label: string;
  min: number;
  max: number;
  step: number;
  unit?: string;
  initial: number;
};

type VisualStep = {
  title: string;
  hint: string;
  params: Param[];
};

const CONFIG: Record<StationId, VisualStep[]> = {
  ph: [
    {
      title: "شست‌وشوی الکترود",
      hint: "عمق فرو رفتن الکترود در بشر آب مقطر را تنظیم کن. الکترود باید کامل شسته شود.",
      params: [{ key: "depth", label: "عمق الکترود", min: 0, max: 100, step: 5, unit: "٪", initial: 60 }],
    },
    {
      title: "کالیبراسیون با بافر ۷",
      hint: "pH بافر را تغییر بده و رنگ محلول و عدد دستگاه را ببین.",
      params: [{ key: "buffer", label: "pH بافر", min: 4, max: 10, step: 0.01, initial: 7 }],
    },
    {
      title: "اندازه‌گیری نمونهٔ مجهول",
      hint: "pH نمونه را جابه‌جا کن تا رنگ محلول و قرائت دستگاه عوض شود.",
      params: [{ key: "pH", label: "pH نمونه", min: 0, max: 14, step: 0.1, initial: 7.4 }],
    },
  ],
  saline: [
    {
      title: "انتخاب حجم محلول",
      hint: "حجم نهایی را تنظیم کن؛ سطح مایع در بالن و جرم لازم NaCl را ببین.",
      params: [
        { key: "volume", label: "حجم نهایی", min: 50, max: 1000, step: 50, unit: "میلی‌لیتر", initial: 250 },
      ],
    },
    {
      title: "توزین NaCl",
      hint: "جرم نمک را با ترازو مقایسه کن. خطای مجاز ۳٪ است.",
      params: [
        { key: "mass", label: "جرم NaCl", min: 0, max: 10, step: 0.05, unit: "گرم", initial: 2.25 },
      ],
    },
    {
      title: "استریل با اتوکلاو",
      hint: "دمای اتوکلاو را تنظیم کن؛ بخار مرطوب باید به ۱۲۱ درجه برسد.",
      params: [
        { key: "temp", label: "دمای اتوکلاو", min: 60, max: 135, step: 1, unit: "°C", initial: 121 },
      ],
    },
  ],
  pcr: [
    {
      title: "چیدن واکنش روی یخ",
      hint: "حجم مستر میکس را تنظیم کن؛ مجموع واکنش باید ۲۰ میکرولیتر شود.",
      params: [
        { key: "mix", label: "مستر میکس", min: 0, max: 18, step: 0.5, unit: "µL", initial: 10 },
      ],
    },
    {
      title: "برنامهٔ دمایی",
      hint: "دمای اتصال پرایمر و دمای واسرشت را جابه‌جا کن.",
      params: [
        { key: "denature", label: "دمای واسرشت", min: 80, max: 98, step: 1, unit: "°C", initial: 95 },
        { key: "anneal", label: "دمای اتصال پرایمر", min: 45, max: 72, step: 1, unit: "°C", initial: 58 },
      ],
    },
    {
      title: "اجرای چرخه‌ها",
      hint: "تعداد چرخه‌ها را تنظیم کن؛ هر چرخه یک نسخه به DNA اضافه می‌کند.",
      params: [{ key: "cycles", label: "تعداد چرخه", min: 1, max: 40, step: 1, initial: 30 }],
    },
  ],
  centrifuge: [
    {
      title: "تعادل لوله‌ها",
      hint: "حجم لوله‌های روبه‌روی هم را برابر کن تا روتور بلرزد نگیرد.",
      params: [
        { key: "a", label: "حجم لوله‌های ۱ و ۳", min: 0, max: 2, step: 0.1, unit: "mL", initial: 1 },
        { key: "b", label: "حجم لوله‌های ۲ و ۴", min: 0, max: 2, step: 0.1, unit: "mL", initial: 1 },
      ],
    },
    {
      title: "تنظیم دور و زمان",
      hint: "دور روتور را تغییر بده و سرعت چرخش را ببین. حد مجاز ۱۲۰۰۰ دور است.",
      params: [
        { key: "rpm", label: "دور", min: 0, max: 16000, step: 500, unit: "rpm", initial: 8000 },
        { key: "time", label: "زمان", min: 0, max: 60, step: 1, unit: "دقیقه", initial: 15 },
      ],
    },
  ],
  cellcount: [
    {
      title: "شمارش سلول‌ها",
      hint: "تعداد سلول زنده و مرده را تغییر بده و نتیجهٔ محاسبه را ببین.",
      params: [
        { key: "live", label: "سلول زنده", min: 0, max: 25, step: 1, initial: 12 },
        { key: "dead", label: "سلول مرده", min: 0, max: 8, step: 1, initial: 4 },
      ],
    },
    {
      title: "ضریب رقیق‌سازی",
      hint: "نسبت رقیق‌شدن با تریپان بلو را تغییر بده.",
      params: [{ key: "dil", label: "ضریب رقیق‌سازی", min: 1, max: 4, step: 0.5, initial: 2 }],
    },
  ],
  bradford: [
    {
      title: "جذب نمونه در ۵۹۵ نانومتر",
      hint: "جذب را تغییر بده؛ شدت رنگ بنفش و نقطه روی منحنی استاندارد عوض می‌شود.",
      params: [{ key: "abs", label: "جذب A595", min: 0, max: 1, step: 0.005, initial: 0.435 }],
    },
    {
      title: "اعمال ضریب رقیق‌سازی",
      hint: "ضریب رقیق‌سازی را تنظیم کن و غلظت نهایی را ببین.",
      params: [{ key: "dil", label: "ضریب رقیق‌سازی", min: 1, max: 10, step: 1, initial: 5 }],
    },
  ],
  microscope: [
    {
      title: "انتخاب عدسی و نور",
      hint: "بزرگ‌نمایی و شدت نور را تغییر بده؛ میدان دید و اندازهٔ سلول‌ها عوض می‌شود.",
      params: [
        { key: "mag", label: "عدسی شیئی", min: 4, max: 100, step: 1, unit: "×", initial: 40 },
        { key: "light", label: "شدت نور", min: 0, max: 100, step: 5, unit: "٪", initial: 70 },
      ],
    },
    {
      title: "تنظیم فوکوس",
      hint: "پیچ تنظیم را بچرخان تا سلول‌ها از حالت تار به واضح برسند.",
      params: [{ key: "focus", label: "پیچ تنظیم", min: 0, max: 100, step: 1, initial: 70 }],
    },
  ],
  pipette: [
    {
      title: "تنظیم حجم و سرسمپلر",
      hint: "حجم پیپت را تغییر بده؛ مقدار مایع داخل سرسمپلر را ببین.",
      params: [
        { key: "vol", label: "حجم پیپت", min: 1, max: 1000, step: 1, unit: "µL", initial: 100 },
      ],
    },
    {
      title: "کار با پیستون",
      hint: "پیستون را پایین ببر؛ توقف اول برای برداشتن و توقف دوم برای تخلیه است.",
      params: [{ key: "plunger", label: "فشار پیستون", min: 0, max: 100, step: 5, unit: "٪", initial: 30 }],
    },
  ],
  gel: [
    {
      title: "درصد ژل آگارز",
      hint: "درصد ژل را تغییر بده؛ اندازهٔ شبکهٔ ژل و سرعت حرکت باندها عوض می‌شود.",
      params: [{ key: "agar", label: "آگارز", min: 0.5, max: 2, step: 0.1, unit: "٪", initial: 1 }],
    },
    {
      title: "ولتاژ و زمان اجرا",
      hint: "ولتاژ و زمان را تنظیم کن؛ محل باندها روی ژل را ببین.",
      params: [
        { key: "voltage", label: "ولتاژ", min: 5, max: 150, step: 5, unit: "V", initial: 100 },
        { key: "time", label: "زمان", min: 5, max: 90, step: 5, unit: "دقیقه", initial: 35 },
      ],
    },
  ],
};

function fd(n: number, digits = 0) {
  return n.toLocaleString("fa-IR", { maximumFractionDigits: digits });
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function Txt({ x, y, children, size = 11, fill = "#334155", bold = false, anchor = "middle" }: {
  x: number;
  y: number;
  children: string;
  size?: number;
  fill?: string;
  bold?: boolean;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text x={x} y={y} fontSize={size} fill={fill} fontWeight={bold ? 700 : 500} textAnchor={anchor}>
      {children}
    </text>
  );
}

function Scene({ id, v }: { id: StationId; v: Record<string, number> }) {
  const common = (
    <svg viewBox="0 0 360 200" className="h-auto w-full" style={{ direction: "ltr" }}>
      <rect x="0" y="0" width="360" height="200" fill="#f8fafc" />
      {scene(id, v)}
    </svg>
  );
  return common;
}

function scene(id: StationId, v: Record<string, number>) {
  switch (id) {
    case "ph": {
      const ph = v.pH ?? 7.4;
      const depth = v.depth ?? 60;
      const hue = clamp(ph, 0, 14) * 18;
      const liquid = `hsl(${hue}, 70%, 48%)`;
      const shown = v.buffer !== undefined ? v.buffer : ph;
      return (
        <>
          {/* beaker */}
          <rect x="40" y="52" width="120" height="108" rx="10" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          <rect x="46" y={150 - 70} width="108" height="70" rx="6" fill={liquid} opacity="0.75" />
          <line x1="40" y1="95" x2="58" y2="95" stroke="#94a3b8" />
          <line x1="40" y1="120" x2="58" y2="120" stroke="#94a3b8" />
          <line x1="40" y1="145" x2="58" y2="145" stroke="#94a3b8" />
          {/* electrode */}
          <rect x="94" y="14" width="10" height={36 + depth * 0.85} rx="5" fill="#64748b" />
          <rect x="90" y="12" width="18" height="16" rx="4" fill="#334155" />
          {/* meter */}
          <rect x="196" y="58" width="128" height="92" rx="14" fill="#1e293b" />
          <rect x="208" y="72" width="104" height="40" rx="7" fill="#0f172a" />
          <Txt x={260} y={99} size={22} fill="#34d399" bold>
            {fd(shown, 2)}
          </Txt>
          <Txt x={260} y={132} size={10} fill="#94a3b8">
            {shown < 7 ? "اسیدی" : shown > 7 ? "بازی" : "خنثی"}
          </Txt>
          <circle cx="214" cy="138" r="4" fill={shown >= 4 && shown <= 10 ? "#34d399" : "#f87171"} />
          <Txt x={100} y={184} size={11} fill="#64748b">
            {depth >= 50 ? "الکترود در مایع فرو رفته است" : "الکترود را عمیق‌تر ببر"}
          </Txt>
        </>
      );
    }
    case "saline": {
      const volume = v.volume ?? 250;
      const mass = v.mass ?? 2.25;
      const temp = v.temp ?? 121;
      const expected = volume * 0.009;
      const level = 20 + (volume / 1000) * 78;
      const okMass = Math.abs(mass - expected) <= expected * 0.03 + 0.001;
      return (
        <>
          {/* flask */}
          <path d="M70 40 H128 V84 L156 162 H42 L70 84 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          <path
            d={`M${42 + (156 - 42) * 0} 162 L${70 + (1 - (level - 20) / 78) * 0} 162 Z`}
            fill="none"
          />
          <path
            d={`M${58 - (level / 100) * -12} ${162 - level * 0.62} L${140 + (level / 100) * -12} ${162 - level * 0.62} L156 162 H42 Z`}
            fill="#38bdf8"
            opacity="0.65"
          />
          <Txt x={99} y={178} size={11} fill="#475569">
            {`${fd(volume)} mL`}
          </Txt>
          {/* balance */}
          <rect x="200" y="70" width="126" height="72" rx="12" fill="#1e293b" />
          <Txt x={263} y={100} size={20} fill={okMass ? "#34d399" : "#fbbf24"} bold>
            {`${fd(mass, 2)} g`}
          </Txt>
          <Txt x={263} y={124} size={10} fill="#94a3b8">
            {`مقدار لازم: ${fd(expected, 2)} g`}
          </Txt>
          <Txt x={263} y={40} size={12} fill="#0f766e" bold>
            {`دمای اتوکلاو: ${fd(temp)}°C`}
          </Txt>
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M${226 + i * 34} 58 q8 -10 0 -20 q-8 -10 0 -20`}
              fill="none"
              stroke="#0ea5e9"
              strokeWidth="2"
              opacity={temp >= 115 ? 0.85 : 0.2}
            />
          ))}
        </>
      );
    }
    case "pcr": {
      const mix = v.mix ?? 10;
      const den = v.denature ?? 95;
      const ann = v.anneal ?? 58;
      const cycles = Math.round(v.cycles ?? 30);
      const total = 20;
      const water = Math.max(0, total - mix - 4);
      const path = [];
      for (let i = 0; i < Math.min(cycles, 12); i++) {
        const x = 30 + i * 25;
        path.push(`L${x} 60 L${x + 5} 60 L${x + 7} 150 L${x + 10} 150 L${x + 13} 105 L${x + 18} 105 L${x + 20} 60`);
      }
      return (
        <>
          <rect x="24" y="34" width="312" height="140" rx="12" fill="#ffffff" stroke="#cbd5e1" />
          <Txt x={48} y={22} size={11} fill="#64748b" anchor="start">
            {`پروفایل دمایی — ${fd(cycles)} چرخه`}
          </Txt>
          <path d={path.join(" ")} fill="none" stroke="#0d9488" strokeWidth="2.2" />
          <Txt x={60} y={158} size={9} fill="#64748b">
            {`${fd(den)}°C`}
          </Txt>
          <Txt x={150} y={158} size={9} fill="#64748b">
            {`${fd(ann)}°C`}
          </Txt>
          <Txt x={260} y={158} size={9} fill="#64748b">
            ۷۲°C
          </Txt>
          {/* tube mix bars */}
          {[
            { label: "مستر میکس", val: mix, color: "#0ea5e9" },
            { label: "پرایمر", val: 2, color: "#a855f7" },
            { label: "الگو", val: 2, color: "#f59e0b" },
            { label: "آب", val: water, color: "#94a3b8" },
          ].map((row, i) => (
            <g key={row.label}>
              <rect x="250" y={44 + i * 17} width="70" height="10" rx="5" fill="#e2e8f0" />
              <rect x="250" y={44 + i * 17} width={clamp((row.val / 20) * 70, 2, 70)} height="10" rx="5" fill={row.color} />
            </g>
          ))}
          <Txt x={285} y={128} size={10} fill={Math.abs(total - (mix + 4 + water)) < 0.01 ? "#047857" : "#b45309"} bold>
            {`مجموع: ${fd(mix + 4 + water, 1)} µL`}
          </Txt>
        </>
      );
    }
    case "centrifuge": {
      const a = v.a ?? 1;
      const b = v.b ?? 1;
      const rpm = v.rpm ?? 8000;
      const balanced = Math.abs(a - b) < 0.001;
      const dur = clamp(2.2 - (rpm / 16000) * 1.9, 0.25, 2.2);
      const tubes = [
        { x: 118, y: 62, vol: a, label: "۱" },
        { x: 172, y: 112, vol: b, label: "۲" },
        { x: 118, y: 162, vol: a, label: "۳" },
        { x: 64, y: 112, vol: b, label: "۴" },
      ];
      return (
        <>
          <circle cx="118" cy="112" r="82" fill="#1e293b" />
          <circle cx="118" cy="112" r="70" fill="#334155" />
          <g>
            {tubes.map((t) => (
              <g key={t.label}>
                <rect x={t.x - 11} y={t.y - 24} width="22" height="48" rx="5" fill="#e2e8f0" />
                <rect x={t.x - 8} y={t.y + 24 - (t.vol / 2) * 42} width="16" height={(t.vol / 2) * 42} rx="4" fill="#38bdf8" />
                <Txt x={t.x} y={t.y + 4} size={10} fill="#0f172a" bold>
                  {t.label}
                </Txt>
              </g>
            ))}
            <animateTransform
              attributeName="transform"
              type="rotate"
              from="0 118 112"
              to="360 118 112"
              dur={`${dur}s`}
              repeatCount="indefinite"
            />
          </g>
          <rect x="222" y="56" width="112" height="96" rx="12" fill="#0f172a" />
          <Txt x={278} y={86} size={18} fill="#34d399" bold>
            {`${fd(rpm)} rpm`}
          </Txt>
          <Txt x={278} y={110} size={11} fill="#94a3b8">
            {`${fd(v.time ?? 15)} دقیقه`}
          </Txt>
          <Txt x={278} y={134} size={11} fill={balanced ? "#34d399" : "#f87171"} bold>
            {balanced ? "روتور متعادل" : "روتور نامتعادل!"}
          </Txt>
        </>
      );
    }
    case "cellcount": {
      const live = Math.round(v.live ?? 12);
      const dead = Math.round(v.dead ?? 4);
      const dil = v.dil ?? 2;
      const liveCells = new Set([0, 2, 3, 5, 7, 9, 11, 12, 14, 16, 19, 22, 1, 6, 8, 10, 13, 15, 17, 18, 20, 21, 23, 24, 4].slice(0, live));
      const deadCells = new Set([4, 13, 17, 21, 0, 1, 2, 3, 5, 6].slice(0, dead));
      const conc = (live / 4) * dil * 10000;
      const viability = live + dead > 0 ? (live / (live + dead)) * 100 : 0;
      return (
        <>
          <rect x="28" y="24" width="152" height="152" rx="12" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          {Array.from({ length: 25 }, (_, i) => {
            const cx = 43 + (i % 5) * 30;
            const cy = 39 + Math.floor(i / 5) * 30;
            const isDead = deadCells.has(i);
            const isLive = !isDead && liveCells.has(i);
            return (
              <g key={i}>
                <rect x={cx - 13} y={cy - 13} width="26" height="26" rx="5" fill="#f1f5f9" stroke="#e2e8f0" />
                {isLive && <circle cx={cx} cy={cy} r="8" fill="#34d399" />}
                {isDead && <circle cx={cx} cy={cy} r="8" fill="#0ea5e9" opacity="0.8" />}
              </g>
            );
          })}
          <rect x="204" y="34" width="130" height="132" rx="12" fill="#0f172a" />
          <Txt x={269} y={62} size={11} fill="#94a3b8">
            {`زنده: ${fd(live)} · مرده: ${fd(dead)}`}
          </Txt>
          <Txt x={269} y={92} size={15} fill="#34d399" bold>
            {`${conc.toLocaleString("fa-IR", { notation: "scientific", maximumFractionDigits: 1 })} cell/mL`}
          </Txt>
          <Txt x={269} y={122} size={13} fill="#fbbf24" bold>
            {`زنده‌مانی: ${fd(viability, 0)}٪`}
          </Txt>
          <Txt x={269} y={148} size={10} fill="#94a3b8">
            {`ضریب رقیق‌سازی: ${fd(dil, 1)}`}
          </Txt>
        </>
      );
    }
    case "bradford": {
      const abs = v.abs ?? 0.435;
      const dil = v.dil ?? 5;
      const conc = Math.max(0, (abs - 0.032) / 0.00062);
      const finalConc = conc * dil;
      return (
        <>
          {/* test tubes */}
          {Array.from({ length: 7 }, (_, i) => {
            const op = 0.12 + (i / 6) * 0.82;
            return (
              <g key={i}>
                <rect x={26 + i * 22} y="32" width="14" height="62" rx="6" fill="#e2e8f0" />
                <rect x={28 + i * 22} y={42 + (1 - op) * 30} width="10" height={52 - (1 - op) * 30} rx="5" fill="#7c3aed" opacity={0.2 + op * 0.75} />
              </g>
            );
          })}
          <Txt x={98} y={110} size={10} fill="#64748b">
            سری استاندارد BSA
          </Txt>
          {/* standard curve */}
          <rect x="198" y="28" width="140" height="118" rx="12" fill="#ffffff" stroke="#cbd5e1" />
          <line x1="212" y1="132" x2="326" y2="132" stroke="#94a3b8" />
          <line x1="212" y1="132" x2="212" y2="42" stroke="#94a3b8" />
          <line x1="212" y1="128" x2="320" y2="52" stroke="#7c3aed" strokeWidth="2" />
          <circle cx={212 + clamp(abs / 0.7, 0, 1) * 102} cy={128 - clamp(abs / 0.7, 0, 1) * 76} r="6" fill="#10b981" stroke="#065f46" strokeWidth="2" />
          <Txt x={268} y={160} size={10} fill="#64748b">
            {`جذب ${fd(abs, 3)}`}
          </Txt>
          {/* readout */}
          <rect x="198" y="0" width="0" height="0" />
          <Txt x={98} y={140} size={13} fill="#0f766e" bold>
            {`غلظت: ${fd(conc, 0)} µg/mL`}
          </Txt>
          <Txt x={98} y={162} size={13} fill="#b45309" bold>
            {`نهایی (×${fd(dil)}): ${fd(finalConc, 0)} µg/mL`}
          </Txt>
        </>
      );
    }
    case "microscope": {
      const mag = v.mag ?? 40;
      const light = v.light ?? 70;
      const focus = v.focus ?? 70;
      const blur = Math.min(9, Math.abs(focus - 70) * 0.13);
      const cellR = 4 + (mag / 40) * 5;
      const count = clamp(Math.round(9 - mag / 25), 2, 9);
      return (
        <>
          <defs>
            <filter id="lab-blur">
              <feGaussianBlur stdDeviation={blur} />
            </filter>
            <clipPath id="lab-field">
              <circle cx="112" cy="100" r="82" />
            </clipPath>
          </defs>
          <circle cx="112" cy="100" r="86" fill="#0f172a" />
          <g clipPath="url(#lab-field)">
            <circle cx="112" cy="100" r="82" fill="#f1f5f9" opacity={0.25 + (light / 100) * 0.75} />
            <g filter="url(#lab-blur)">
              {Array.from({ length: count }, (_, i) => {
                const ang = (i / count) * Math.PI * 2 + 0.4;
                const rad = 26 + (i % 3) * 18;
                const cx = 112 + Math.cos(ang) * rad;
                const cy = 100 + Math.sin(ang) * rad;
                return (
                  <g key={i}>
                    <circle cx={cx} cy={cy} r={cellR + 2} fill="#86efac" stroke="#16a34a" strokeWidth="1.5" />
                    <circle cx={cx} cy={cy} r={cellR * 0.35} fill="#15803d" />
                  </g>
                );
              })}
            </g>
          </g>
          <rect x="222" y="48" width="118" height="104" rx="12" fill="#0f172a" />
          <Txt x={281} y={78} size={16} fill="#34d399" bold>
            {`بزرگ‌نمایی ${fd(10 * mag)}×`}
          </Txt>
          <Txt x={281} y={102} size={11} fill="#94a3b8">
            {`عدسی شیئی: ${fd(mag)}×`}
          </Txt>
          <Txt x={281} y={124} size={11} fill={blur < 1.2 ? "#34d399" : "#fbbf24"} bold>
            {blur < 1.2 ? "تصویر واضح است" : "تصویر تار است"}
          </Txt>
          <Txt x={281} y={142} size={10} fill="#94a3b8">
            {`نور: ${fd(light)}٪`}
          </Txt>
        </>
      );
    }
    case "pipette": {
      const vol = v.vol ?? 100;
      const plunger = v.plunger ?? 30;
      const bodyY = 26 + (plunger / 100) * 16;
      const tipLevel = clamp(vol / 1000, 0.05, 1);
      return (
        <>
          <rect x="46" y="30" width="66" height="150" rx="10" fill="#ffffff" stroke="#94a3b8" strokeWidth="2" />
          {/* pipette */}
          <rect x="70" y={bodyY} width="14" height="58" rx="6" fill="#e2e8f0" stroke="#94a3b8" />
          <rect x="67" y={bodyY - 12} width="20" height="14" rx="5" fill="#0ea5e9" />
          <rect x="73" y={bodyY + 58} width="8" height="26" rx="3" fill="#cbd5e1" />
          <polygon points={`68,${bodyY + 84} 86,${bodyY + 84} 80,${bodyY + 116} 74,${bodyY + 116}`} fill="#fbbf24" />
          <rect x="75" y={bodyY + 84} width="4" height={30 * tipLevel} fill="#38bdf8" />
          {/* tube rack */}
          {[0, 1, 2, 3].map((i) => (
            <g key={i}>
              <rect x={150 + i * 44} y="74" width="26" height="84" rx="8" fill="#e2e8f0" stroke="#94a3b8" />
              <rect x={153 + i * 44} y={120 - i * 6} width="20" height={36 + i * 6} rx="6" fill={["#38bdf8", "#22c55e", "#f97316", "#a855f7"][i]} opacity="0.75" />
            </g>
          ))}
          <rect x="140" y="158" width="194" height="12" rx="4" fill="#94a3b8" />
          <rect x="62" y={bodyY + 12} width="30" height="18" rx="4" fill="#0f172a" />
          <Txt x={77} y={bodyY + 25} size={9} fill="#34d399" bold>
            {fd(vol)}
          </Txt>
          <Txt x={236} y={34} size={13} fill="#0f766e" bold>
            {`حجم تنظیم‌شده: ${fd(vol)} µL`}
          </Txt>
          <Txt x={236} y={56} size={10} fill="#64748b">
            {plunger < 45 ? "توقف اول" : "توقف دوم (تخلیه)"}
          </Txt>
        </>
      );
    }
    case "gel": {
      const agar = v.agar ?? 1;
      const voltage = v.voltage ?? 100;
      const time = v.time ?? 35;
      const migration = clamp((voltage * time) / (100 * 45), 0.05, 1.25);
      const ladder = [0.2, 0.32, 0.46, 0.62, 0.82];
      const spread = 1 / agar;
      return (
        <>
          <rect x="28" y="46" width="304" height="128" rx="12" fill="#e0f2fe" stroke="#94a3b8" strokeWidth="2" />
          <rect x="42" y="62" width="276" height="98" rx="6" fill="#99f6e4" opacity="0.85" />
          {/* wells */}
          {Array.from({ length: 6 }, (_, i) => (
            <rect key={i} x={56 + i * 42} y="64" width="24" height="8" rx="2" fill="#0f766e" opacity="0.7" />
          ))}
          {/* ladder */}
          {ladder.map((m, i) => {
            const y = 78 + clamp(m * migration * spread * 60, 0, 78);
            return <rect key={i} x="60" y={y} width="16" height="4" rx="2" fill="#0f172a" />;
          })}
          {/* samples */}
          {[1, 2, 3, 4, 5].map((lane) => {
            const base = lane === 1 ? 0.55 : lane === 2 ? 0.4 : lane === 3 ? 0.72 : lane === 4 ? 0.3 : 0.6;
            const y = 78 + clamp(base * migration * spread * 60, 0, 78);
            return (
              <g key={lane}>
                <rect x={56 + lane * 42} y={y} width="24" height="5" rx="2.5" fill="#7c3aed" opacity={0.85 - lane * 0.08} />
                {lane % 2 === 1 && (
                  <rect x={56 + lane * 42} y={y + 12} width="24" height="4" rx="2" fill="#7c3aed" opacity="0.55" />
                )}
              </g>
            );
          })}
          <Txt x={26} y={24} size={11} fill="#0f766e" bold anchor="start">
            {`ژل ${fd(agar, 1)}٪ · ${fd(voltage)} ولت · ${fd(time)} دقیقه`}
          </Txt>
          <Txt x={334} y={24} size={10} fill="#64748b" anchor="end">
            {`حرکت باندها: ${fd(clamp(migration, 0, 1) * 100)}٪`}
          </Txt>
        </>
      );
    }
  }
}

export function InteractiveSteps({ id }: { id: StationId }) {
  const exp = STATION_BY_ID[id];
  const steps = CONFIG[id];
  const defaults = useMemo(() => {
    const out: Record<string, number> = {};
    for (const s of steps) for (const p of s.params) out[p.key] = p.initial;
    return out;
  }, [steps]);

  const [values, setValues] = useState<Record<string, number>>(defaults);
  const [stepIdx, setStepIdx] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(new Set([0]));

  const step = steps[stepIdx];

  const setValue = (key: string, value: number) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const go = (idx: number) => {
    const next = clamp(idx, 0, steps.length - 1);
    setStepIdx(next);
    setVisited((prev) => new Set(prev).add(next));
  };

  const reset = () => {
    setValues(defaults);
    setStepIdx(0);
    setVisited(new Set([0]));
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-700">
          <SlidersHorizontal className="size-3.5 text-emerald-600" />
          مراحل تصویری و قابل تنظیم آزمایش
        </p>
        <button
          type="button"
          onClick={reset}
          className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[10px] font-semibold text-slate-500 hover:bg-white hover:text-slate-700"
        >
          <RotateCcw className="size-3" />
          بازنشانی
        </button>
      </div>

      {/* step pills */}
      <div className="mt-2 flex flex-wrap gap-1.5">
        {steps.map((s, i) => (
          <button
            key={s.title}
            type="button"
            onClick={() => go(i)}
            className={cn(
              "inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10.5px] font-semibold transition-colors",
              i === stepIdx
                ? "border-emerald-500 bg-emerald-600 text-white"
                : visited.has(i)
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-slate-200 bg-white text-slate-600 hover:border-emerald-300",
            )}
          >
            <span className="flex size-4 items-center justify-center rounded-full bg-white/20 text-[9px] font-extrabold">
              {fd(i + 1)}
            </span>
            {s.title}
          </button>
        ))}
      </div>

      {/* interactive illustration */}
      <div className="mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <Scene id={id} v={values} />
      </div>

      <div className="mt-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2">
        <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-emerald-900">
          <Eye className="size-3.5 text-emerald-600" />
          {step.title}
        </p>
        <p className="mt-1 text-[11px] leading-5 text-emerald-900/80">{step.hint}</p>
        {exp.steps[stepIdx] && (
          <p className="mt-1 border-t border-emerald-100 pt-1 text-[10.5px] leading-5 text-emerald-800/80">
            {exp.steps[stepIdx]}
          </p>
        )}
      </div>

      {/* sliders */}
      <div className="mt-2.5 space-y-2">
        {step.params.map((p) => {
          const value = values[p.key] ?? p.initial;
          return (
            <label key={p.key} className="block rounded-xl border border-slate-200 bg-white px-3 py-2">
              <span className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                <span>{p.label}</span>
                <span dir="ltr" className="font-mono text-[11px] font-bold text-emerald-700">
                  {fd(value, p.step < 1 ? 2 : 0)}
                  {p.unit ? ` ${p.unit}` : ""}
                </span>
              </span>
              <input
                type="range"
                min={p.min}
                max={p.max}
                step={p.step}
                value={value}
                onChange={(e) => setValue(p.key, Number(e.target.value))}
                className="mt-1.5 w-full accent-emerald-600"
              />
            </label>
          );
        })}
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => go(stepIdx - 1)}
          disabled={stepIdx === 0}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition-colors hover:border-emerald-300 disabled:opacity-40"
        >
          <ChevronRight className="size-3.5" />
          مرحلهٔ قبل
        </button>
        <span className="text-[10px] font-semibold text-slate-400">
          {fd(stepIdx + 1)} از {fd(steps.length)}
        </span>
        <button
          type="button"
          onClick={() => go(stepIdx + 1)}
          disabled={stepIdx === steps.length - 1}
          className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-emerald-700 disabled:opacity-40"
        >
          مرحلهٔ بعد
          <ChevronLeft className="size-3.5" />
        </button>
      </div>
    </div>
  );
}
