import { useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ChevronLeft, ChevronRight, Eye, Move3d, RotateCcw, SlidersHorizontal } from "lucide-react";
import { useLabStore, type StationId } from "@/lib/virtual-lab-3d/lab-store";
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
      params: [{ key: "volume", label: "حجم نهایی", min: 50, max: 1000, step: 50, unit: "میلی‌لیتر", initial: 250 }],
    },
    {
      title: "توزین NaCl",
      hint: "جرم نمک را با ترازو مقایسه کن. خطای مجاز ۳٪ است.",
      params: [{ key: "mass", label: "جرم NaCl", min: 0, max: 10, step: 0.05, unit: "گرم", initial: 2.25 }],
    },
    {
      title: "استریل با اتوکلاو",
      hint: "دمای اتوکلاو را تنظیم کن؛ بخار مرطوب باید به ۱۲۱ درجه برسد.",
      params: [{ key: "temp", label: "دمای اتوکلاو", min: 60, max: 135, step: 1, unit: "°C", initial: 121 }],
    },
  ],
  pcr: [
    {
      title: "چیدن واکنش روی یخ",
      hint: "حجم مستر میکس را تنظیم کن؛ مجموع واکنش باید ۲۰ میکرولیتر شود.",
      params: [{ key: "mix", label: "مستر میکس", min: 0, max: 18, step: 0.5, unit: "µL", initial: 10 }],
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
      params: [{ key: "vol", label: "حجم پیپت", min: 1, max: 1000, step: 1, unit: "µL", initial: 100 }],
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
  "protein-assay": [
    {
      title: "رنگ‌سنجی BCA در ۵۶۲ نانومتر",
      hint: "جذب چاهک‌ها را تغییر بده؛ شدت رنگ بنفش میکروپلیت و غلظت محاسبه‌شده عوض می‌شود.",
      params: [{ key: "abs", label: "جذب A562", min: 0, max: 1, step: 0.005, initial: 0.42 }],
    },
    {
      title: "ضریب رقیق‌سازی نمونه",
      hint: "ضریب رقیق‌سازی را تنظیم کن تا غلظت نهایی پروتئین را ببینی.",
      params: [{ key: "dil", label: "ضریب رقیق‌سازی", min: 1, max: 20, step: 1, initial: 5 }],
    },
  ],
  "sds-page": [
    {
      title: "درصد ژل پلی‌آکریل‌آمید",
      hint: "درصد آکریل‌آمید را تغییر بده؛ پروتئین‌های کوچک‌تر سریع‌تر جدا می‌شوند.",
      params: [{ key: "acryl", label: "آکریل‌آمید", min: 8, max: 15, step: 1, unit: "٪", initial: 12 }],
    },
    {
      title: "ولتاژ و زمان اجرا",
      hint: "ولتاژ و زمان را تنظیم کن؛ باندها در ژل عمودی حرکت می‌کنند.",
      params: [
        { key: "voltage", label: "ولتاژ", min: 40, max: 200, step: 10, unit: "V", initial: 120 },
        { key: "time", label: "زمان", min: 10, max: 120, step: 5, unit: "دقیقه", initial: 60 },
      ],
    },
  ],
  "western-blot": [
    {
      title: "انتقال روی غشا",
      hint: "زمان انتقال را تغییر بده؛ باندهای پروتئین روی غشا ظاهر می‌شوند.",
      params: [{ key: "transfer", label: "زمان انتقال", min: 15, max: 120, step: 5, unit: "دقیقه", initial: 60 }],
    },
    {
      title: "غلظت آنتی‌بادی",
      hint: "غلظت آنتی‌بادی را تغییر بده؛ شدت باند هدف و پس‌زمینه را ببین.",
      params: [{ key: "ab", label: "آنتی‌بادی", min: 1, max: 10, step: 1, unit: "µg/mL", initial: 5 }],
    },
  ],
  "colony-count": [
    {
      title: "رقت‌سازی کشت",
      hint: "رقت را تغییر بده؛ تعداد کلنی‌های روی پلیت عوض می‌شود.",
      params: [{ key: "dil", label: "رقت (۱۰ به توان)", min: 1, max: 6, step: 1, initial: 5 }],
    },
    {
      title: "شمارش کلنی قابل اعتماد",
      hint: "تعداد کلنی شمارش‌شده را تنظیم کن؛ پلیت بین ۳۰ تا ۳۰۰ کلنی معتبر است.",
      params: [{ key: "n", label: "تعداد کلنی", min: 0, max: 120, step: 1, initial: 45 }],
    },
  ],
  fermentation: [
    {
      title: "دما و pH فرمانتاسیون",
      hint: "دما و pH را تغییر بده؛ رنگ محیط کشت و صفحهٔ کنترل عوض می‌شود.",
      params: [
        { key: "temp", label: "دما", min: 20, max: 45, step: 1, unit: "°C", initial: 37 },
        { key: "ph", label: "pH", min: 4, max: 9, step: 0.1, initial: 7 },
      ],
    },
    {
      title: "همزن و هوادهی",
      hint: "دور همزن را تغییر بده؛ سرعت پره‌ها و حباب‌ها را ببین.",
      params: [{ key: "rpm", label: "دور همزن", min: 100, max: 1200, step: 50, unit: "rpm", initial: 600 }],
    },
  ],
};

function fd(n: number, digits = 0) {
  return n.toLocaleString("fa-IR", { maximumFractionDigits: digits });
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

function hslForPh(ph: number) {
  return `hsl(${clamp(ph, 0, 14) * 18}, 70%, 48%)`;
}

function Table() {
  return (
    <group>
      <mesh position={[0, -0.04, 0]} receiveShadow>
        <boxGeometry args={[2.6, 0.08, 1.5]} />
        <meshStandardMaterial color="#eef4f2" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.001, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.5, 1.4]} />
        <meshStandardMaterial color="#f8fbfa" roughness={0.5} />
      </mesh>
    </group>
  );
}

function Spinner({ speed, children, position = [0, 0, 0] }: { speed: number; children: React.ReactNode; position?: [number, number, number] }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += speed * dt;
  });
  return (
    <group ref={ref} position={position}>
      {children}
    </group>
  );
}

function Bubbles({ active, color = "#fef3c7" }: { active: boolean; color?: string }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (!ref.current) return;
    ref.current.position.y = active ? Math.sin(s.clock.elapsedTime * 2.4) * 0.03 : 0;
  });
  return (
    <group ref={ref}>
      {Array.from({ length: 8 }, (_, i) => (
        <mesh key={i} position={[Math.sin(i * 1.4) * 0.13, 0.12 + i * 0.04, Math.cos(i * 2.1) * 0.13]}>
          <sphereGeometry args={[0.012 + (i % 3) * 0.005, 8, 8]} />
          <meshStandardMaterial color={color} transparent opacity={0.65} />
        </mesh>
      ))}
    </group>
  );
}

function Bottles({ colors = ["#38bdf8", "#fbbf24", "#f472b6"], x = -0.9 }: { colors?: string[]; x?: number }) {
  return (
    <group>
      {colors.map((c, i) => (
        <group key={i} position={[x + i * 0.2, 0, -0.45]}>
          <mesh position={[0, 0.11, 0]} castShadow>
            <cylinderGeometry args={[0.065, 0.075, 0.22, 16]} />
            <meshStandardMaterial color={c} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.03, 0.04, 0.07, 12]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function StepScene({ id, v }: { id: StationId; v: Record<string, number> }) {
  switch (id) {
    case "ph": {
      const ph = v.buffer !== undefined ? v.buffer : (v.pH ?? 7.4);
      const depth = v.depth ?? 60;
      const liquid = hslForPh(ph);
      return (
        <group>
          <Table />
          <group position={[0.15, 0, 0.05]}>
            <mesh position={[0, 0.28, 0]} castShadow>
              <cylinderGeometry args={[0.3, 0.3, 0.56, 32, 1, true]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.28} roughness={0.05} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <cylinderGeometry args={[0.275, 0.275, 0.34, 28]} />
              <meshStandardMaterial color={liquid} transparent opacity={0.82} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.6, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.3, 0.012, 8, 32]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.3} />
            </mesh>
            {/* electrode dipping with depth */}
            <mesh position={[0.02, 0.86 - depth * 0.0035, 0]}>
              <cylinderGeometry args={[0.022, 0.022, 0.95, 12]} />
              <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.3} />
            </mesh>
            <mesh position={[0.02, 1.34 - depth * 0.0035, 0]}>
              <cylinderGeometry args={[0.04, 0.04, 0.1, 12]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} />
            </mesh>
          </group>
          {/* pH meter */}
          <group position={[-0.72, 0, 0.12]} rotation={[0, 0.3, 0]}>
            <mesh position={[0, 0.2, 0]} castShadow>
              <boxGeometry args={[0.42, 0.3, 0.26]} />
              <meshStandardMaterial color="#334155" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.24, 0.14]}>
              <boxGeometry args={[0.28, 0.14, 0.02]} />
              <meshStandardMaterial color={liquid} emissive={liquid} emissiveIntensity={0.5} />
            </mesh>
            <mesh position={[0, 0.1, 0.14]}>
              <boxGeometry args={[0.16, 0.04, 0.02]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.4} />
            </mesh>
          </group>
          <Bottles x={-0.35} />
        </group>
      );
    }
    case "saline": {
      const vol = v.volume ?? 250;
      const mass = v.mass ?? 2.25;
      const temp = v.temp ?? 121;
      const fill = clamp(vol / 1000, 0.1, 1);
      return (
        <group>
          <Table />
          {/* volumetric flask */}
          <group position={[0.1, 0, 0.05]}>
            <mesh position={[0, 0.36, 0]}>
              <sphereGeometry args={[0.33, 32, 32]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.3} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.28, 0]} scale={[1, fill * 0.8, 1]}>
              <sphereGeometry args={[0.29, 28, 28]} />
              <meshStandardMaterial color="#38bdf8" transparent opacity={0.72} roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.78, 0]}>
              <cylinderGeometry args={[0.075, 0.085, 0.42, 20]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.35} roughness={0.05} />
            </mesh>
            <mesh position={[0, 1.0, 0]}>
              <cylinderGeometry args={[0.1, 0.1, 0.03, 20]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.4} />
            </mesh>
          </group>
          {/* balance */}
          <group position={[-0.68, 0, 0.15]}>
            <mesh position={[0, 0.07, 0]} castShadow>
              <boxGeometry args={[0.5, 0.14, 0.42]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.145, 0]}>
              <cylinderGeometry args={[0.18, 0.18, 0.02, 28]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.4} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.16 + mass * 0.005, 0]}>
              <coneGeometry args={[0.035 + mass * 0.008, 0.04 + mass * 0.012, 16]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.1, 0.22]}>
              <boxGeometry args={[0.2, 0.07, 0.02]} />
              <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.7} />
            </mesh>
          </group>
          {/* autoclave */}
          <group position={[0.85, 0, -0.2]}>
            <mesh position={[0, 0.28, 0]} castShadow>
              <boxGeometry args={[0.42, 0.56, 0.4]} />
              <meshStandardMaterial color="#dbe4e8" roughness={0.4} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.3, 0.21]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.15, 0.15, 0.03, 24]} />
              <meshStandardMaterial color="#64748b" metalness={0.5} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.5, 0.21]}>
              <boxGeometry args={[0.16, 0.06, 0.02]} />
              <meshStandardMaterial color="#0f172a" emissive="#f59e0b" emissiveIntensity={clamp((temp - 60) / 75, 0.2, 1)} />
            </mesh>
            {temp > 100 && (
              <mesh position={[0, 0.66 + clamp((temp - 100) / 60, 0, 0.2), 0]}>
                <sphereGeometry args={[0.07, 12, 12]} />
                <meshStandardMaterial color="#ffffff" transparent opacity={0.35} />
              </mesh>
            )}
          </group>
        </group>
      );
    }
    case "pcr": {
      const denature = v.denature ?? 95;
      const anneal = v.anneal ?? 58;
      const cycles = v.cycles ?? 30;
      const copies = clamp(Math.round(cycles / 4), 1, 10);
      const lidLift = clamp((denature - 80) / 18, 0, 1);
      return (
        <group>
          <Table />
          <mesh position={[0, 0.13, 0]} castShadow>
            <boxGeometry args={[1.15, 0.26, 0.72]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.29, 0.12]} rotation={[-0.45, 0, 0]}>
            <boxGeometry args={[1.0, 0.2, 0.03]} />
            <meshStandardMaterial color="#1e293b" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.3, 0.17]} rotation={[-0.45, 0, 0]}>
            <boxGeometry args={[0.5, 0.11, 0.02]} />
            <meshStandardMaterial
              color="#0f172a"
              emissive={anneal > 65 ? "#f59e0b" : "#34d399"}
              emissiveIntensity={0.8}
            />
          </mesh>
          {/* heated lid rises with denaturation temp */}
          <mesh position={[0, 0.32 + lidLift * 0.12, -0.12]} rotation={[lidLift * 0.4, 0, 0]} castShadow>
            <boxGeometry args={[0.98, 0.1, 0.42]} />
            <meshStandardMaterial color="#475569" roughness={0.45} metalness={0.2} />
          </mesh>
          {Array.from({ length: 8 }, (_, i) => (
            <mesh key={i} position={[-0.35 + i * 0.1, 0.32, -0.12]}>
              <cylinderGeometry args={[0.03, 0.03, 0.14, 12]} />
              <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.7} roughness={0.1} />
            </mesh>
          ))}
          {/* amplified DNA copies floating above the block */}
          {Array.from({ length: copies }, (_, i) => {
            const angle = i * 1.1;
            const r = 0.35 + (i % 3) * 0.12;
            return (
              <mesh key={i} position={[Math.cos(angle) * r, 0.72 + (i % 4) * 0.09, Math.sin(angle) * r * 0.5]}>
                <sphereGeometry args={[0.035, 10, 10]} />
                <meshStandardMaterial color={i % 2 === 0 ? "#38bdf8" : "#a78bfa"} emissive={i % 2 === 0 ? "#38bdf8" : "#a78bfa"} emissiveIntensity={0.4} />
              </mesh>
            );
          })}
          <mesh position={[0.46, 0.1, 0.38]}>
            <cylinderGeometry args={[0.025, 0.025, 0.03, 12]} />
            <meshStandardMaterial color="#ef4444" roughness={0.4} />
          </mesh>
        </group>
      );
    }
    case "centrifuge": {
      const a = v.a ?? 1;
      const b = v.b ?? 1;
      const rpm = clamp(v.rpm ?? 8000, 0, 16000);
      const speed = (rpm / 16000) * 14;
      const unbalanced = Math.abs(a - b) > 0.15;
      return (
        <group>
          <Table />
          <group position={[0, 0, 0.05]}>
            <mesh position={[0, 0.16, 0]} castShadow>
              <cylinderGeometry args={[0.48, 0.52, 0.32, 32]} />
              <meshStandardMaterial color="#f1f5f9" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.335, 0]}>
              <cylinderGeometry args={[0.46, 0.46, 0.04, 32]} />
              <meshStandardMaterial color="#cbd5e1" roughness={0.35} metalness={0.2} />
            </mesh>
            <Spinner speed={unbalanced ? 0 : speed} position={[0, 0.4, 0]}>
              <mesh>
                <cylinderGeometry args={[0.34, 0.34, 0.05, 28]} />
                <meshStandardMaterial color="#64748b" metalness={0.3} roughness={0.4} />
              </mesh>
              {[0, 1, 2, 3].map((i) => {
                const angle = (i * Math.PI) / 2;
                const fill = i % 2 === 0 ? a : b;
                return (
                  <group key={i} position={[Math.cos(angle) * 0.25, 0.07, Math.sin(angle) * 0.25]}>
                    <mesh>
                      <cylinderGeometry args={[0.055, 0.05, 0.18, 14]} />
                      <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.5} roughness={0.1} />
                    </mesh>
                    <mesh position={[0, -0.05 + clamp(fill / 2, 0, 1) * 0.08, 0]}>
                      <cylinderGeometry args={[0.042, 0.042, clamp(fill / 2, 0.05, 1) * 0.16, 12]} />
                      <meshStandardMaterial color="#38bdf8" transparent opacity={0.8} />
                    </mesh>
                  </group>
                );
              })}
            </Spinner>
            <mesh position={[0, 0.1, 0.5]}>
              <boxGeometry args={[0.24, 0.08, 0.02]} />
              <meshStandardMaterial color="#0f172a" emissive={unbalanced ? "#ef4444" : "#34d399"} emissiveIntensity={0.8} />
            </mesh>
            {unbalanced && (
              <mesh position={[0, 0.56, 0]}>
                <sphereGeometry args={[0.06, 12, 12]} />
                <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={0.8} />
              </mesh>
            )}
          </group>
        </group>
      );
    }
    case "cellcount": {
      const live = clamp(Math.round(v.live ?? 12), 0, 25);
      const dead = clamp(Math.round(v.dead ?? 8), 0, 8);
      const dil = v.dil ?? 2;
      const cells = [
        ...Array.from({ length: live }, (_, i) => ({ kind: "live" as const, i })),
        ...Array.from({ length: dead }, (_, i) => ({ kind: "dead" as const, i: i + live })),
      ];
      return (
        <group>
          <Table />
          {/* hemocytometer slide */}
          <mesh position={[0.15, 0.05, 0.1]} castShadow>
            <boxGeometry args={[1.0, 0.06, 0.56]} />
            <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.45} roughness={0.05} />
          </mesh>
          <mesh position={[0.15, 0.085, 0.1]}>
            <boxGeometry args={[0.86, 0.01, 0.44]} />
            <meshStandardMaterial color="#f8fafc" transparent opacity={0.6} />
          </mesh>
          {/* grid lines */}
          {Array.from({ length: 7 }, (_, i) => (
            <mesh key={`gx-${i}`} position={[-0.2 + i * 0.115, 0.093, 0.1]}>
              <boxGeometry args={[0.008, 0.004, 0.42]} />
              <meshBasicMaterial color="#64748b" />
            </mesh>
          ))}
          {Array.from({ length: 5 }, (_, i) => (
            <mesh key={`gz-${i}`} position={[0.15, 0.093, -0.08 + i * 0.09]}>
              <boxGeometry args={[0.84, 0.004, 0.008]} />
              <meshBasicMaterial color="#64748b" />
            </mesh>
          ))}
          {cells.map(({ kind, i }) => {
            const gx = i % 7;
            const gz = Math.floor(i / 7) % 5;
            const x = -0.17 + gx * 0.108 + (i % 3) * 0.012;
            const z = -0.06 + gz * 0.08 + (i % 2) * 0.014;
            const color = kind === "live" ? "#22c55e" : "#3b82f6";
            return (
              <mesh key={`${kind}-${i}`} position={[x, 0.1, z]}>
                <sphereGeometry args={[clamp(0.018 + dil * 0.002, 0.018, 0.03), 10, 10]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.25} />
              </mesh>
            );
          })}
          {/* mini microscope */}
          <group position={[-0.75, 0, -0.1]} scale={0.55}>
            <mesh position={[0, 0.1, 0]} castShadow>
              <boxGeometry args={[0.42, 0.2, 0.46]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.55, -0.12]} rotation={[-0.4, 0, 0]}>
              <cylinderGeometry args={[0.13, 0.15, 0.7, 16]} />
              <meshStandardMaterial color="#475569" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.38, 0.05]}>
              <cylinderGeometry args={[0.11, 0.11, 0.07, 16]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.22, 0.1]}>
              <cylinderGeometry args={[0.15, 0.15, 0.02, 18]} />
              <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={0.8} />
            </mesh>
          </group>
        </group>
      );
    }
    case "bradford": {
      const abs = clamp(v.abs ?? 0.435, 0, 1);
      const dil = v.dil ?? 5;
      return (
        <group>
          <Table />
          {/* cuvette */}
          <group position={[0, 0, 0.15]}>
            <mesh position={[0, 0.3, 0]} castShadow>
              <boxGeometry args={[0.26, 0.6, 0.26]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.25} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.18, 0]}>
              <boxGeometry args={[0.22, 0.34, 0.22]} />
              <meshStandardMaterial color="#7c3aed" transparent opacity={0.2 + abs * 0.7} roughness={0.2} />
            </mesh>
          </group>
          {/* standard tube rack */}
          {Array.from({ length: 6 }, (_, i) => (
            <group key={i} position={[-0.75 + i * 0.15, 0, 0.22]}>
              <mesh position={[0, 0.13, 0]}>
                <cylinderGeometry args={[0.045, 0.045, 0.26, 12]} />
                <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.4} />
              </mesh>
              <mesh position={[0, 0.08, 0]}>
                <cylinderGeometry args={[0.038, 0.038, 0.15, 12]} />
                <meshStandardMaterial color="#7c3aed" transparent opacity={0.12 + (i / 5) * 0.75} />
              </mesh>
            </group>
          ))}
          {/* spectrophotometer */}
          <group position={[0.75, 0, -0.25]}>
            <mesh position={[0, 0.18, 0]} castShadow>
              <boxGeometry args={[0.56, 0.36, 0.38]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.24, 0.2]}>
              <boxGeometry args={[0.34, 0.14, 0.02]} />
              <meshStandardMaterial color="#1e293b" emissive="#a78bfa" emissiveIntensity={0.55} />
            </mesh>
            <mesh position={[0, 0.1, 0.2]}>
              <boxGeometry args={[0.14, 0.05, 0.02]} />
              <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.6} />
            </mesh>
          </group>
          <mesh position={[0.45, 0.008, 0.35]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.3, 0.06]} />
            <meshBasicMaterial color={`rgba(124,58,237,${0.1 + abs * dil * 0.06})`} transparent />
          </mesh>
        </group>
      );
    }
    case "microscope": {
      const mag = clamp(v.mag ?? 40, 4, 100);
      const light = clamp(v.light ?? 70, 0, 100) / 100;
      const focus = clamp(v.focus ?? 70, 0, 100);
      const blur = Math.abs(focus - 72) / 100;
      const cellCount = clamp(Math.round(14 - mag / 10), 3, 14);
      return (
        <group>
          <Table />
          <group position={[-0.35, 0, 0]} scale={1.25}>
            <mesh position={[0, 0.03, 0]} castShadow>
              <boxGeometry args={[0.36, 0.07, 0.42]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.3, -0.15]} castShadow>
              <boxGeometry args={[0.1, 0.5, 0.14]} />
              <meshStandardMaterial color="#334155" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.26, 0.04]}>
              <boxGeometry args={[0.3, 0.03, 0.3]} />
              <meshStandardMaterial color="#1e293b" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.52, -0.01]} rotation={[-0.4, 0, 0]}>
              <cylinderGeometry args={[0.05, 0.06, 0.38, 16]} />
              <meshStandardMaterial color="#475569" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.7, -0.08]} rotation={[-0.4, 0, 0]}>
              <cylinderGeometry args={[0.036, 0.04, 0.1, 14]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.37, 0.05]}>
              <cylinderGeometry args={[0.06, 0.06, 0.08, 16]} />
              <meshStandardMaterial color="#94a3b8" metalness={0.4} roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.32, 0.055]}>
              <cylinderGeometry args={[0.024, 0.018, 0.1, 12]} />
              <meshStandardMaterial color="#cbd5e1" metalness={0.5} roughness={0.3} />
            </mesh>
            {/* stage slide + light */}
            <mesh position={[0, 0.295, 0.07]}>
              <boxGeometry args={[0.2, 0.008, 0.14]} />
              <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.75} />
            </mesh>
            <mesh position={[0, 0.085, 0.08]}>
              <cylinderGeometry args={[0.08, 0.08, 0.02, 18]} />
              <meshStandardMaterial color="#fef9c3" emissive="#fde047" emissiveIntensity={0.3 + light * 1.2} />
            </mesh>
            <mesh position={[0.18, 0.18, 0.02]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.045, 0.045, 0.04, 16]} />
              <meshStandardMaterial color="#64748b" roughness={0.4} />
            </mesh>
          </group>
          {/* projected field of view */}
          <group position={[0.7, 0.62, 0.05]}>
            <mesh rotation={[0, -0.35, 0]}>
              <circleGeometry args={[0.42, 32]} />
              <meshBasicMaterial color={`rgb(${Math.round(230 - light * 30)},${Math.round(245 - light * 10)},253)`} />
            </mesh>
            {Array.from({ length: cellCount }, (_, i) => {
              const angle = i * 2.4;
              const r = 0.06 + ((i * 17) % 100) / 100 * 0.28;
              const size = clamp(0.03 + mag / 800, 0.03, 0.15);
              return (
                <mesh
                  key={i}
                  position={[Math.cos(angle) * r * Math.cos(-0.35) - 0.01, Math.sin(angle) * r + 0.62 - 0.62, 0.02 + Math.sin(angle) * r * Math.sin(0.35)]}
                  rotation={[0, -0.35, 0]}
                >
                  <circleGeometry args={[size, 16]} />
                  <meshBasicMaterial color={`rgba(16,185,129,${clamp(1 - blur, 0.15, 1)})`} transparent />
                </mesh>
              );
            })}
          </group>
        </group>
      );
    }
    case "pipette": {
      const vol = clamp(v.vol ?? 100, 1, 1000);
      const plunger = clamp(v.plunger ?? 30, 0, 100);
      const fill = vol / 1000;
      return (
        <group>
          <Table />
          <group position={[0, 0, 0.05]} rotation={[0, 0, -0.18]}>
            <mesh position={[0, 0.55, 0]} castShadow>
              <cylinderGeometry args={[0.07, 0.085, 0.5, 20]} />
              <meshStandardMaterial color="#334155" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.84 - plunger * 0.0015, 0]}>
              <cylinderGeometry args={[0.045, 0.045, 0.08, 14]} />
              <meshStandardMaterial color={["#38bdf8", "#facc15", "#22c55e"][Math.floor(vol / 400)] ?? "#38bdf8"} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.25, 0]}>
              <coneGeometry args={[0.075, 0.2, 16]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.08, 0]}>
              <coneGeometry args={[0.035, 0.2, 14]} />
              <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.75} roughness={0.1} />
            </mesh>
            <mesh position={[0, 0.02 + fill * 0.09, 0]}>
              <cylinderGeometry args={[0.022, 0.02, 0.04 + fill * 0.09, 12]} />
              <meshStandardMaterial color="#38bdf8" transparent opacity={0.85} />
            </mesh>
          </group>
          {/* tube rack + tip box */}
          <group position={[0.7, 0, 0.1]}>
            <mesh position={[0, 0.04, 0]} castShadow>
              <boxGeometry args={[0.42, 0.08, 0.3]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.6} />
            </mesh>
            {Array.from({ length: 4 }, (_, i) => (
              <group key={i} position={[-0.12 + i * 0.08, 0.09, 0]}>
                <mesh position={[0, 0.07, 0]}>
                  <cylinderGeometry args={[0.025, 0.025, 0.16, 12]} />
                  <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.55} />
                </mesh>
                <mesh position={[0, 0.04, 0]}>
                  <cylinderGeometry args={[0.02, 0.02, 0.07, 12]} />
                  <meshStandardMaterial color={["#f97316", "#38bdf8", "#a855f7", "#22c55e"][i]} roughness={0.4} />
                </mesh>
              </group>
            ))}
          </group>
          <group position={[-0.68, 0, -0.1]}>
            <mesh position={[0, 0.04, 0]}>
              <boxGeometry args={[0.3, 0.08, 0.24]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
            </mesh>
            {Array.from({ length: 8 }, (_, i) => (
              <mesh key={i} position={[-0.1 + (i % 4) * 0.065, 0.1, i < 4 ? -0.05 : 0.05]}>
                <coneGeometry args={[0.02, 0.08, 8]} />
                <meshStandardMaterial color="#fbbf24" roughness={0.4} />
              </mesh>
            ))}
          </group>
        </group>
      );
    }
    case "gel": {
      const agar = clamp(v.agar ?? 1, 0.5, 2);
      const voltage = clamp(v.voltage ?? 100, 5, 150);
      const time = clamp(v.time ?? 35, 5, 90);
      const migration = clamp((voltage / 150) * (time / 90) / (0.7 + agar * 0.35), 0.05, 1);
      const ladder = [0.2, 0.35, 0.5, 0.65, 0.8, 0.95];
      return (
        <group>
          <Table />
          <group position={[0, 0, 0.05]}>
            <mesh position={[0, 0.1, 0]} castShadow>
              <boxGeometry args={[1.5, 0.16, 0.86]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.28} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.09, 0]}>
              <boxGeometry args={[1.4, 0.09, 0.76]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <boxGeometry args={[1.28, 0.04, 0.64]} />
              <meshStandardMaterial color="#99f6e4" transparent opacity={0.8} roughness={0.2} />
            </mesh>
            {Array.from({ length: 6 }, (_, i) => (
              <mesh key={i} position={[-0.5 + i * 0.2, 0.125, -0.25]}>
                <boxGeometry args={[0.12, 0.01, 0.06]} />
                <meshStandardMaterial color="#0f766e" transparent opacity={0.7} />
              </mesh>
            ))}
            {/* ladder lane */}
            {ladder.map((m, i) => (
              <mesh key={i} position={[-0.5, 0.13, -0.18 + clamp(m * migration * 0.42, 0, 0.42)]}>
                <boxGeometry args={[0.09, 0.01, 0.03]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
            ))}
            {/* sample lanes */}
            {[1, 2, 3, 4, 5].map((lane) => {
              const base = lane === 1 ? 0.55 : lane === 2 ? 0.4 : lane === 3 ? 0.72 : lane === 4 ? 0.3 : 0.6;
              return (
                <group key={lane} position={[-0.5 + lane * 0.2, 0.132, 0]}>
                  <mesh position={[0, 0, -0.18 + clamp(base * migration * 0.42, 0, 0.42)]}>
                    <boxGeometry args={[0.1, 0.01, 0.035]} />
                    <meshStandardMaterial color="#7c3aed" emissive="#7c3aed" emissiveIntensity={0.3} />
                  </mesh>
                  {lane % 2 === 1 && (
                    <mesh position={[0, 0, -0.18 + clamp(base * migration * 0.42, 0, 0.42) + 0.08]}>
                      <boxGeometry args={[0.1, 0.01, 0.025]} />
                      <meshStandardMaterial color="#7c3aed" transparent opacity={0.6} />
                    </mesh>
                  )}
                </group>
              );
            })}
            {[-0.72, 0.72].map((x) => (
              <mesh key={x} position={[x, 0.22, -0.3]}>
                <cylinderGeometry args={[0.015, 0.015, 0.22, 8]} />
                <meshStandardMaterial color={x < 0 ? "#1f2937" : "#dc2626"} roughness={0.4} />
              </mesh>
            ))}
            {/* power supply */}
            <group position={[0, 0, -0.62]}>
              <mesh position={[0, 0.13, 0]} castShadow>
                <boxGeometry args={[0.6, 0.26, 0.22]} />
                <meshStandardMaterial color="#334155" roughness={0.45} />
              </mesh>
              <mesh position={[-0.12, 0.16, 0.116]}>
                <boxGeometry args={[0.24, 0.1, 0.02]} />
                <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.7} />
              </mesh>
              <mesh position={[0.16, 0.13, 0.116]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.03, 0.03, 0.03, 12]} />
                <meshStandardMaterial color="#ef4444" roughness={0.4} />
              </mesh>
            </group>
          </group>
        </group>
      );
    }
    case "protein-assay": {
      const abs = clamp(v.abs ?? 0.42, 0, 1);
      const dil = v.dil ?? 5;
      return (
        <group>
          <Table />
          {/* microplate */}
          <group position={[0, 0, 0.22]}>
            <mesh position={[0, 0.04, 0]} castShadow>
              <boxGeometry args={[1.15, 0.08, 0.72]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
            </mesh>
            {Array.from({ length: 8 }, (_, col) =>
              Array.from({ length: 5 }, (_, row) => {
                const shade = clamp((abs * (col + 1)) / 8 + (row % 2) * 0.05, 0.05, 0.95);
                return (
                  <mesh key={`${col}-${row}`} position={[-0.47 + col * 0.134, 0.086, -0.26 + row * 0.13]}>
                    <cylinderGeometry args={[0.05, 0.05, 0.02, 16]} />
                    <meshStandardMaterial color="#7c3aed" transparent opacity={shade} roughness={0.25} />
                  </mesh>
                );
              }),
            )}
          </group>
          {/* plate reader */}
          <group position={[-0.65, 0, -0.25]}>
            <mesh position={[0, 0.2, 0]} castShadow>
              <boxGeometry args={[0.6, 0.4, 0.46]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.27, 0.24]}>
              <boxGeometry args={[0.38, 0.16, 0.02]} />
              <meshStandardMaterial color="#1e293b" emissive="#a78bfa" emissiveIntensity={0.6} />
            </mesh>
            <mesh position={[0, 0.12, 0.24]}>
              <boxGeometry args={[0.16, 0.05, 0.02]} />
              <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.7} />
            </mesh>
          </group>
          {/* multi-channel pipette */}
          <group position={[0.7, 0, -0.1]} rotation={[0, 0, -0.3]}>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[0.12, 0.42, 0.1]} />
              <meshStandardMaterial color="#334155" roughness={0.4} />
            </mesh>
            {[-0.15, -0.075, 0, 0.075, 0.15].map((z) => (
              <mesh key={z} position={[0, 0.02, z]}>
                <coneGeometry args={[0.024, 0.14, 8]} />
                <meshStandardMaterial color="#fbbf24" roughness={0.4} />
              </mesh>
            ))}
          </group>
          <mesh position={[0.15, 0.006, 0.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.7, 0.08]} />
            <meshBasicMaterial color={`rgba(124,58,237,${clamp(abs * dil * 0.12, 0.08, 0.8)})`} transparent />
          </mesh>
        </group>
      );
    }
    case "sds-page": {
      const acryl = clamp(v.acryl ?? 12, 8, 15);
      const voltage = clamp(v.voltage ?? 120, 40, 200);
      const time = clamp(v.time ?? 60, 10, 120);
      const migration = clamp((voltage / 200) * (time / 120) * (14 / acryl), 0.04, 1);
      const bandYs = [0.25, 0.42, 0.58, 0.74, 0.88];
      return (
        <group>
          <Table />
          <group position={[0, 0, 0.1]}>
            {/* buffer tank */}
            <mesh position={[0, 0.14, 0]} castShadow>
              <boxGeometry args={[0.92, 0.28, 0.42]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.26} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.12, 0]}>
              <boxGeometry args={[0.84, 0.16, 0.36]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.4} />
            </mesh>
            {/* glass plates + gel */}
            <mesh position={[0, 0.64, -0.07]}>
              <boxGeometry args={[0.72, 0.82, 0.03]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.28} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.64, 0.07]}>
              <boxGeometry args={[0.72, 0.82, 0.03]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.28} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.64, 0]}>
              <boxGeometry args={[0.62, 0.72, 0.05]} />
              <meshStandardMaterial color="#99f6e4" transparent opacity={0.75} roughness={0.2} />
            </mesh>
            {/* wells */}
            {Array.from({ length: 6 }, (_, i) => (
              <mesh key={i} position={[-0.25 + i * 0.1, 0.965, 0]}>
                <boxGeometry args={[0.055, 0.02, 0.06]} />
                <meshStandardMaterial color="#0f766e" transparent opacity={0.75} />
              </mesh>
            ))}
            {/* ladder + sample bands */}
            {[-0.25, -0.15, 0.05, 0.15, 0.25].map((x, lane) =>
              bandYs.map((y, i) => {
                if (lane !== 0 && (lane + i) % 3 !== 0) return null;
                const pos = 0.92 - clamp((y - 0.25) * migration * 1.15, 0, 0.62);
                return (
                  <mesh key={`${lane}-${i}`} position={[x, pos, 0.01]}>
                    <boxGeometry args={[0.075, 0.028, 0.012]} />
                    <meshStandardMaterial color={lane === 0 ? "#1d4ed8" : "#7c3aed"} emissive="#7c3aed" emissiveIntensity={0.25} />
                  </mesh>
                );
              }),
            )}
            {/* electrodes */}
            {[-0.38, 0.38].map((x) => (
              <mesh key={x} position={[x, 0.7, -0.17]}>
                <cylinderGeometry args={[0.02, 0.02, 0.94, 10]} />
                <meshStandardMaterial color={x < 0 ? "#1f2937" : "#dc2626"} roughness={0.4} />
              </mesh>
            ))}
            {/* power supply */}
            <group position={[0, 0, -0.48]}>
              <mesh position={[0, 0.15, 0]} castShadow>
                <boxGeometry args={[0.7, 0.3, 0.26]} />
                <meshStandardMaterial color="#334155" roughness={0.45} />
              </mesh>
              <mesh position={[-0.14, 0.19, 0.136]}>
                <boxGeometry args={[0.28, 0.12, 0.02]} />
                <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.7} />
              </mesh>
              {[0.18, 0.24].map((x, i) => (
                <mesh key={x} position={[x, 0.15, 0.136]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.035, 0.035, 0.035, 12]} />
                  <meshStandardMaterial color={i === 0 ? "#ef4444" : "#1f2937"} roughness={0.4} />
                </mesh>
              ))}
            </group>
          </group>
        </group>
      );
    }
    case "western-blot": {
      const transfer = clamp(v.transfer ?? 60, 15, 120);
      const ab = clamp(v.ab ?? 5, 1, 10);
      const bandOpacity = clamp(transfer / 120, 0.2, 1);
      const bg = clamp((ab - 5) / 10, 0, 0.5);
      return (
        <group>
          <Table />
          {/* transfer tank */}
          <group position={[0, 0, 0.05]}>
            <mesh position={[0, 0.11, 0]} castShadow>
              <boxGeometry args={[1.2, 0.22, 0.74]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.26} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.09, 0]}>
              <boxGeometry args={[1.1, 0.12, 0.64]} />
              <meshStandardMaterial color="#bae6fd" transparent opacity={0.42} />
            </mesh>
            {/* cassette + membrane */}
            <mesh position={[0, 0.19, 0]}>
              <boxGeometry args={[0.86, 0.04, 0.52]} />
              <meshStandardMaterial color="#64748b" roughness={0.4} metalness={0.25} />
            </mesh>
            <mesh position={[0, 0.215, 0]}>
              <boxGeometry args={[0.74, 0.012, 0.42]} />
              <meshStandardMaterial color="#f8fafc" roughness={0.5} />
            </mesh>
            {/* ladder + target bands on the membrane */}
            {[-0.26, -0.15, -0.04, 0.08, 0.2, 0.3].map((x, i) => (
              <mesh key={i} position={[x, 0.224, -0.05 + (i % 3) * 0.05]}>
                <boxGeometry args={[0.075, 0.006, 0.03]} />
                <meshStandardMaterial
                  color="#0f172a"
                  transparent
                  opacity={i === 3 ? bandOpacity : bandOpacity * 0.45}
                  emissive="#22d3ee"
                  emissiveIntensity={i === 3 ? 0.5 * bandOpacity : 0.15}
                />
              </mesh>
            ))}
            {bg > 0.05 && (
              <mesh position={[0, 0.222, 0]}>
                <boxGeometry args={[0.74, 0.004, 0.42]} />
                <meshBasicMaterial color="#94a3b8" transparent opacity={bg} />
              </mesh>
            )}
            {/* electrodes */}
            {[-0.47, 0.47].map((x) => (
              <mesh key={x} position={[x, 0.24, -0.24]}>
                <cylinderGeometry args={[0.018, 0.018, 0.3, 8]} />
                <meshStandardMaterial color={x < 0 ? "#1f2937" : "#dc2626"} roughness={0.4} />
              </mesh>
            ))}
          </group>
          {/* antibody bottles */}
          {[-0.7, -0.52].map((x, i) => (
            <group key={x} position={[x, 0, 0.28]}>
              <mesh position={[0, 0.15, 0]} castShadow>
                <cylinderGeometry args={[0.075, 0.085, 0.3, 16]} />
                <meshStandardMaterial color={i === 0 ? "#7c3aed" : "#0ea5e9"} roughness={0.35} />
              </mesh>
              <mesh position={[0, 0.34, 0]}>
                <cylinderGeometry args={[0.035, 0.045, 0.1, 12]} />
                <meshStandardMaterial color="#e2e8f0" roughness={0.5} />
              </mesh>
            </group>
          ))}
          {/* ECL box */}
          <group position={[0.7, 0, 0.28]}>
            <mesh position={[0, 0.12, 0]} castShadow>
              <boxGeometry args={[0.26, 0.24, 0.22]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.17, 0.116]}>
              <boxGeometry args={[0.16, 0.07, 0.015]} />
              <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.8} />
            </mesh>
          </group>
        </group>
      );
    }
    case "colony-count": {
      const dil = clamp(v.dil ?? 5, 1, 6);
      const n = clamp(v.n ?? 45, 0, 120);
      const shown = clamp(Math.round(n * (dil >= 5 ? 1 : dil / 5)), 0, 90);
      return (
        <group>
          <Table />
          {/* petri dish */}
          <group position={[0.1, 0, 0.15]}>
            <mesh position={[0, 0.06, 0]} castShadow>
              <cylinderGeometry args={[0.48, 0.48, 0.12, 36]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.3} roughness={0.05} />
            </mesh>
            <mesh position={[0, 0.03, 0]}>
              <cylinderGeometry args={[0.45, 0.45, 0.06, 32]} />
              <meshStandardMaterial color="#f59e0b" roughness={0.55} transparent opacity={0.85} />
            </mesh>
            {Array.from({ length: shown }, (_, i) => {
              const angle = i * 2.399963;
              const rr = 0.05 + (((i * 37) % 100) / 100) * 0.36;
              return (
                <mesh key={i} position={[Math.cos(angle) * rr, 0.072, Math.sin(angle) * rr]}>
                  <sphereGeometry args={[0.022 + (i % 3) * 0.006, 10, 10]} />
                  <meshStandardMaterial color={i % 5 === 0 ? "#fef08a" : "#f8fafc"} roughness={0.5} />
                </mesh>
              );
            })}
            <mesh position={[0, 0.125, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.48, 0.02, 10, 36]} />
              <meshPhysicalMaterial color="#bae6fd" transparent opacity={0.6} roughness={0.05} />
            </mesh>
          </group>
          {/* colony counter */}
          <group position={[-0.72, 0, -0.15]}>
            <mesh position={[0, 0.16, 0]} castShadow>
              <boxGeometry args={[0.5, 0.32, 0.5]} />
              <meshStandardMaterial color="#e2e8f0" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.34, 0]}>
              <boxGeometry args={[0.42, 0.03, 0.42]} />
              <meshStandardMaterial color="#0f172a" roughness={0.3} />
            </mesh>
            <mesh position={[0, 0.358, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <circleGeometry args={[0.16, 28]} />
              <meshStandardMaterial color="#0f172a" emissive="#22d3ee" emissiveIntensity={0.65} />
            </mesh>
            <mesh position={[0, 0.2, 0.256]}>
              <boxGeometry args={[0.2, 0.08, 0.02]} />
              <meshStandardMaterial color="#0f172a" emissive="#34d399" emissiveIntensity={0.7} />
            </mesh>
          </group>
          {/* dilution tubes */}
          {Array.from({ length: 6 }, (_, i) => {
            const active = i + 1 === Math.round(dil);
            return (
              <group key={i} position={[0.62 + i * 0.01, 0, 0.48 - i * 0.075]}>
                <mesh position={[0, 0.13, 0]}>
                  <cylinderGeometry args={[0.04, 0.04, 0.26, 12]} />
                  <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.5} />
                </mesh>
                <mesh position={[0, 0.09, 0]}>
                  <cylinderGeometry args={[0.033, 0.033, 0.17, 12]} />
                  <meshStandardMaterial color={active ? "#34d399" : "#38bdf8"} transparent opacity={0.8} emissive={active ? "#34d399" : "#000000"} emissiveIntensity={active ? 0.4 : 0} />
                </mesh>
              </group>
            );
          })}
        </group>
      );
    }
    case "fermentation": {
      const temp = clamp(v.temp ?? 37, 20, 45);
      const ph = clamp(v.ph ?? 7, 4, 9);
      const rpm = clamp(v.rpm ?? 600, 100, 1200);
      const broth = hslForPh(ph);
      const goodTemp = temp >= 35 && temp <= 39;
      return (
        <group>
          <Table />
          <group position={[-0.15, 0, 0.05]}>
            <mesh position={[0, 0.62, 0]} castShadow>
              <cylinderGeometry args={[0.42, 0.42, 1.16, 32, 1, true]} />
              <meshPhysicalMaterial color="#e0f2fe" transparent opacity={0.26} roughness={0.05} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, 0.5, 0]}>
              <cylinderGeometry args={[0.39, 0.39, 0.84, 28]} />
              <meshStandardMaterial color={broth} transparent opacity={0.78} roughness={0.3} />
            </mesh>
            <mesh position={[0, 1.24, 0]} castShadow>
              <cylinderGeometry args={[0.46, 0.46, 0.09, 28]} />
              <meshStandardMaterial color="#94a3b8" roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, 1.4, 0]}>
              <cylinderGeometry args={[0.16, 0.18, 0.26, 18]} />
              <meshStandardMaterial color="#334155" roughness={0.4} />
            </mesh>
            <mesh position={[0, 1.58, 0]}>
              <boxGeometry args={[0.44, 0.1, 0.28]} />
              <meshStandardMaterial color="#1e293b" roughness={0.4} />
            </mesh>
            <mesh position={[0, 1.58, 0.146]}>
              <boxGeometry args={[0.26, 0.06, 0.02]} />
              <meshStandardMaterial color="#0f172a" emissive={goodTemp ? "#34d399" : "#f59e0b"} emissiveIntensity={0.9} />
            </mesh>
            {/* impeller */}
            <Spinner speed={(rpm / 1200) * 9} position={[0, 0.55, 0]}>
              <mesh>
                <cylinderGeometry args={[0.025, 0.025, 1.0, 10]} />
                <meshStandardMaterial color="#cbd5e1" metalness={0.6} roughness={0.25} />
              </mesh>
              {[0, Math.PI / 2].map((a) => (
                <mesh key={a} rotation={[0, a, Math.PI / 2]} position={[0, -0.32, 0]}>
                  <boxGeometry args={[0.03, 0.5, 0.08]} />
                  <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.3} />
                </mesh>
              ))}
            </Spinner>
            <Bubbles active={rpm > 200} />
          </group>
          {/* control panel */}
          <group position={[0.68, 0, 0.1]}>
            <mesh position={[0, 0.32, 0]} castShadow>
              <boxGeometry args={[0.36, 0.64, 0.34]} />
              <meshStandardMaterial color="#334155" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.44, 0.176]}>
              <boxGeometry args={[0.26, 0.18, 0.02]} />
              <meshStandardMaterial color="#0f172a" emissive={goodTemp ? "#22d3ee" : "#f59e0b"} emissiveIntensity={0.8} />
            </mesh>
            {[0.3, 0.22].map((y, i) => (
              <mesh key={y} position={[0, y, 0.176]}>
                <boxGeometry args={[0.22, 0.05, 0.02]} />
                <meshStandardMaterial color="#0f172a" emissive={i === 0 ? "#fbbf24" : "#34d399"} emissiveIntensity={0.7} />
              </mesh>
            ))}
            <mesh position={[0.19, 0.46, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.07, 0.07, 0.04, 18]} />
              <meshStandardMaterial color="#ef4444" roughness={0.4} />
            </mesh>
          </group>
          <Bottles colors={["#0ea5e9", "#22c55e", "#f59e0b"]} x={-0.85} />
        </group>
      );
    }
    default:
      return <Table />;
  }
}

export function InteractiveSteps({ id }: { id: StationId }) {
  const exp = STATION_BY_ID[id];
  const steps = CONFIG[id];
  const storedLive = useLabStore((s) => s.liveParams[id]);
  const setLiveParam = useLabStore((s) => s.setLiveParam);
  const resetLiveParams = useLabStore((s) => s.resetLiveParams);
  const defaults = useMemo(() => {
    const out: Record<string, number> = {};
    for (const s of steps) for (const p of s.params) out[p.key] = p.initial;
    return out;
  }, [steps]);

  const [values, setValues] = useState<Record<string, number>>(() => ({ ...defaults, ...(storedLive ?? {}) }));
  const [stepIdx, setStepIdx] = useState(0);
  const [visited, setVisited] = useState<Set<number>>(new Set([0]));

  const step = steps[stepIdx];

  const setValue = (key: string, value: number) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setLiveParam(id, key, value);
  };

  const go = (idx: number) => {
    const next = clamp(idx, 0, steps.length - 1);
    setStepIdx(next);
    setVisited((prev) => new Set(prev).add(next));
  };

  const reset = () => {
    setValues(defaults);
    setStepIdx(0);
    setVisited(new Set([0]));
    resetLiveParams(id);
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-slate-700">
          <Move3d className="size-3.5 text-emerald-600" />
          مراحل سه‌بعدی و قابل تنظیم آزمایش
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

      {/* interactive 3D illustration */}
      <div className="relative mt-2.5 overflow-hidden rounded-xl border border-slate-200 bg-gradient-to-b from-sky-50 to-emerald-50 shadow-sm">
        <div className="h-[260px] w-full touch-none sm:h-[300px]" dir="ltr">
          <Canvas shadows dpr={[1, 1.6]} camera={{ fov: 38, position: [0, 1.8, 3.5], near: 0.1, far: 30 }}>
            <hemisphereLight args={["#ffffff", "#cbd5e1", 1.1]} />
            <ambientLight intensity={0.35} />
            <directionalLight position={[3, 5, 4]} intensity={1.25} castShadow shadow-mapSize={[512, 512]} />
            <StepScene id={id} v={values} />
            <OrbitControls
              enablePan={false}
              enableZoom={false}
              autoRotate
              autoRotateSpeed={0.9}
              minPolarAngle={0.7}
              maxPolarAngle={1.45}
              target={[0, 0.5, 0]}
            />
          </Canvas>
        </div>
        <span className="pointer-events-none absolute left-2 top-2 rounded-full bg-slate-900/70 px-2 py-1 text-[9.5px] font-bold text-white backdrop-blur">
          برای چرخش، صحنه را بکش
        </span>
        <span className="pointer-events-none absolute right-2 top-2 rounded-full bg-white/85 px-2 py-1 text-[9.5px] font-bold text-emerald-700 shadow-sm">
          زنده؛ میله‌ها روی دستگاه واقعی هم اثر می‌کنند
        </span>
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
