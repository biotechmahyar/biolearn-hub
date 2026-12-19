import type { ReactNode } from "react";

/** Visual illustration shown above image-analysis questions. */
export function QuestVisual({ visual }: { visual: string | null }) {
  if (!visual) return null;
  return (
    <div className="relative overflow-hidden rounded-2xl border border-teal-500/25 bg-gradient-to-br from-slate-950 via-teal-950 to-slate-900 p-3">
      <div className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_25%_20%,rgba(45,212,191,0.65),transparent_45%),radial-gradient(circle_at_80%_75%,rgba(56,189,248,0.5),transparent_45%)]" />
      <div className="relative mx-auto h-44 w-full max-w-md">
        {visual === "colonies" && <ColoniesVisual />}
        {visual === "microscope_cells" && <CellsVisual />}
        {visual === "gel" && <GelVisual />}
        {visual === "protein" && <ProteinVisual />}
      </div>
      <p className="relative mt-1 text-center text-[10px] text-teal-100/70">
        تصویر آموزشی شبیه‌سازی‌شده — برای تمرین مفهوم، جایگزین دادهٔ آزمایشگاهی واقعی نیست.
      </p>
    </div>
  );
}

function ColoniesVisual() {
  const colonies = [
    [112, 78, 12, "#f9a8d4"], [156, 62, 8, "#fde68a"], [214, 80, 14, "#86efac"],
    [276, 64, 9, "#93c5fd"], [326, 90, 11, "#fca5a5"], [178, 106, 7, "#ddd6fe"],
    [246, 114, 10, "#fdba74"], [122, 122, 8, "#5eead4"], [302, 124, 12, "#f9a8d4"],
    [206, 140, 6, "#fde68a"], [264, 146, 7, "#86efac"],
  ];
  return (
    <svg viewBox="0 0 440 180" className="size-full">
      <defs>
        <radialGradient id="agar" cx="50%" cy="45%" r="65%">
          <stop offset="0" stopColor="#fef9c3" stopOpacity="0.95" />
          <stop offset="0.7" stopColor="#fde68a" stopOpacity="0.78" />
          <stop offset="1" stopColor="#d97706" stopOpacity="0.65" />
        </radialGradient>
        <radialGradient id="dishEdge" cx="50%" cy="30%" r="70%">
          <stop offset="0" stopColor="#e0f2fe" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0284c7" stopOpacity="0.4" />
        </radialGradient>
      </defs>
      <ellipse cx="220" cy="96" rx="158" ry="74" fill="url(#dishEdge)" stroke="rgba(186,230,253,0.8)" strokeWidth="2" />
      <ellipse cx="220" cy="94" rx="138" ry="62" fill="url(#agar)" stroke="rgba(180,83,9,0.35)" strokeWidth="1.5" />
      {colonies.map(([x, y, r, color], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={r} fill={String(color)} opacity="0.92" />
          <circle cx={Number(x) - Number(r) * 0.28} cy={Number(y) - Number(r) * 0.3} r={Number(r) * 0.32} fill="rgba(255,255,255,0.55)" />
          <circle cx={x} cy={y} r={Number(r) + 2} fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="1" />
        </g>
      ))}
      <ellipse cx="220" cy="86" rx="140" ry="62" fill="none" stroke="rgba(224,242,254,0.45)" strokeWidth="1.5" />
      <path d="M104 40 A 128 54 0 0 1 190 22" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function CellsVisual() {
  return (
    <svg viewBox="0 0 440 180" className="size-full">
      <defs>
        <pattern id="cellGrid" width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M22 0H0V22" fill="none" stroke="rgba(125,211,252,0.15)" strokeWidth="1" />
        </pattern>
      </defs>
      <rect x="8" y="8" width="424" height="164" rx="16" fill="#0f172a" />
      <rect x="8" y="8" width="424" height="164" rx="16" fill="url(#cellGrid)" />
      {/* plant cell */}
      <g transform="translate(135 92)">
        <rect x="-82" y="-55" width="164" height="110" rx="18" fill="rgba(52,211,153,0.16)" stroke="#6ee7b7" strokeWidth="6" />
        <rect x="-70" y="-44" width="140" height="88" rx="14" fill="rgba(16,185,129,0.16)" stroke="rgba(110,231,183,0.55)" strokeWidth="2" />
        <ellipse cx="-10" cy="-6" rx="26" ry="19" fill="rgba(129,140,248,0.5)" stroke="#c7d2fe" strokeWidth="2" />
        <circle cx="-3" cy="-8" r="7" fill="#a5b4fc" />
        <ellipse cx="34" cy="14" rx="18" ry="10" fill="rgba(45,212,191,0.62)" stroke="#99f6e4" strokeWidth="2" />
        <ellipse cx="-40" cy="24" rx="20" ry="11" fill="rgba(250,204,21,0.5)" stroke="#fde68a" strokeWidth="1.5" />
        <ellipse cx="44" cy="-24" rx="17" ry="10" fill="rgba(52,211,153,0.75)" stroke="#a7f3d0" strokeWidth="1.5" />
        <path d="M34 -25 l10 3 l-10 4 l10 4 l-10 3" fill="none" stroke="#065f46" strokeWidth="2" />
      </g>
      <text x="135" y="168" textAnchor="middle" fill="#a7f3d0" fontSize="11">سلول گیاهی</text>
      {/* animal cell */}
      <g transform="translate(318 92)">
        <path d="M-66 -4 C-62 -40 -26 -56 4 -50 C38 -55 68 -30 66 2 C68 36 34 56 0 50 C-32 56 -68 32 -66 -4 Z" fill="rgba(56,189,248,0.16)" stroke="#7dd3fc" strokeWidth="4" />
        <ellipse cx="-8" cy="-4" rx="24" ry="18" fill="rgba(167,139,250,0.5)" stroke="#ddd6fe" strokeWidth="2" />
        <circle cx="-2" cy="-6" r="6.5" fill="#c4b5fd" />
        <ellipse cx="28" cy="16" rx="16" ry="9" fill="rgba(244,114,182,0.45)" stroke="#fbcfe8" strokeWidth="1.5" />
        <ellipse cx="-34" cy="20" rx="16" ry="9" fill="rgba(251,146,60,0.45)" stroke="#fed7aa" strokeWidth="1.5" />
        <circle cx="34" cy="-26" r="7" fill="rgba(94,234,212,0.6)" />
        <circle cx="-44" cy="-22" r="5" fill="rgba(94,234,212,0.6)" />
      </g>
      <text x="318" y="168" textAnchor="middle" fill="#bae6fd" fontSize="11">سلول جانوری</text>
    </svg>
  );
}

function GelVisual() {
  const lanes = [
    { x: 92, bands: [62, 88, 128] },
    { x: 154, bands: [76, 112] },
    { x: 216, bands: [58, 84, 104, 146] },
    { x: 278, bands: [94, 128] },
    { x: 340, bands: [66, 98, 136] },
  ];
  const colors = ["#f472b6", "#fbbf24", "#34d399", "#38bdf8", "#a78bfa"];
  return (
    <svg viewBox="0 0 440 180" className="size-full">
      <rect x="34" y="14" width="372" height="150" rx="16" fill="#0b1220" stroke="rgba(56,189,248,0.35)" strokeWidth="2" />
      <rect x="58" y="28" width="324" height="122" rx="10" fill="rgba(30,41,59,0.78)" stroke="rgba(148,163,184,0.35)" />
      {lanes.map((lane, i) => (
        <g key={lane.x}>
          <rect x={lane.x - 17} y="24" width="34" height="9" rx="2" fill="rgba(15,23,42,0.9)" stroke="rgba(148,163,184,0.45)" />
          {lane.bands.map((y, j) => (
            <rect key={y} x={lane.x - 18} y={y} width="36" height="5.5" rx="2.5" fill={colors[i]} opacity={0.88} />
          ))}
          <text x={lane.x} y="166" textAnchor="middle" fill="#94a3b8" fontSize="10">Lane {i + 1}</text>
        </g>
      ))}
      <text x="404" y="42" textAnchor="end" fill="#7dd3fc" fontSize="10">– قطب مثبت</text>
      <text x="38" y="42" fill="#fca5a5" fontSize="10">+ چاهک</text>
    </svg>
  );
}

function ProteinVisual() {
  return (
    <svg viewBox="0 0 440 180" className="size-full">
      <defs>
        <linearGradient id="chain" x1="0" x2="1">
          <stop offset="0" stopColor="#2dd4bf" />
          <stop offset="0.5" stopColor="#38bdf8" />
          <stop offset="1" stopColor="#818cf8" />
        </linearGradient>
      </defs>
      {/* primary chain */}
      <g>
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <circle key={i} cx={66 + i * 26} cy={42 + Math.sin(i * 0.9) * 6} r="9" fill={["#f472b6", "#fbbf24", "#34d399", "#38bdf8", "#a78bfa", "#fb923c", "#2dd4bf"][i]} />
        ))}
        <path d="M66 42 Q 92 34 118 42 T 170 42 T 222 42" fill="none" stroke="rgba(148,163,184,0.5)" strokeWidth="2" />
        <text x="160" y="24" textAnchor="middle" fill="#cbd5e1" fontSize="11">ساختار اولیه — زنجیرهٔ اسیدهای آمینه</text>
      </g>
      {/* secondary alpha helix + beta sheet */}
      <g transform="translate(56 96)">
        <path d="M0 18 C16 -8 32 44 48 18 C64 -8 80 44 96 18 C112 -8 128 44 144 18" fill="none" stroke="url(#chain)" strokeWidth="7" strokeLinecap="round" />
        <text x="72" y="62" textAnchor="middle" fill="#99f6e4" fontSize="11">مارپیچ آلفا</text>
      </g>
      <g transform="translate(250 92)">
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={`M${i * 20} 0 l28 -8 l8 22 l-28 8 z`} fill="rgba(56,189,248,0.45)" stroke="#7dd3fc" strokeWidth="2" />
        ))}
        <text x="55" y="66" textAnchor="middle" fill="#bae6fd" fontSize="11">صفحهٔ بتا</text>
      </g>
    </svg>
  );
}

/** Compact procedural illustration used inside option cards (specimens, organelles, bases). */
export function OptionArt({ art }: { art: string | null }) {
  if (!art) return null;
  const base = art.match(/^base_([tgcu])$/);
  if (base) {
    const letter = base[1].toUpperCase();
    const colors: Record<string, string> = { T: "#f472b6", G: "#fbbf24", C: "#38bdf8", U: "#a78bfa" };
    return (
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl font-mono text-lg font-black text-white shadow-inner" style={{ background: colors[letter] }}>
        {letter}
      </span>
    );
  }
  let body: ReactNode;
  switch (art) {
    case "e_coli":
      body = (
        <g>
          <rect x="14" y="24" width="34" height="16" rx="8" fill="#34d399" stroke="#a7f3d0" strokeWidth="2" />
          <path d="M48 32 q8 -6 10 0 q-6 6 -10 0 M17 30 h20 M15 27 q-5 2 -2 6" fill="none" stroke="#a7f3d0" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
      break;
    case "s_cerevisiae":
      body = (
        <g>
          <circle cx="27" cy="33" r="12" fill="#fbbf24" stroke="#fde68a" strokeWidth="2" />
          <circle cx="40" cy="22" r="7" fill="#fbbf24" stroke="#fde68a" strokeWidth="2" />
          <circle cx="24" cy="30" r="3" fill="rgba(255,255,255,0.5)" />
        </g>
      );
      break;
    case "b_subtilis":
      body = (
        <g>
          <rect x="14" y="25" width="36" height="14" rx="7" fill="#34d399" stroke="#a7f3d0" strokeWidth="2" />
          <circle cx="27" cy="32" r="4" fill="#fef3c7" />
          <path d="M18 29 h6" stroke="rgba(6,78,59,0.5)" strokeWidth="1.5" />
        </g>
      );
      break;
    case "s_aureus":
      body = (
        <g fill="#f472b6" stroke="#fbcfe8" strokeWidth="1.6">
          <circle cx="22" cy="34" r="6" /><circle cx="32" cy="26" r="6" /><circle cx="38" cy="36" r="6" />
          <circle cx="29" cy="40" r="5.5" /><circle cx="43" cy="25" r="5" />
        </g>
      );
      break;
    case "bacteriophage":
      body = (
        <g stroke="#a5b4fc" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <polygon points="32,10 43,17 43,29 32,36 21,29 21,17" fill="rgba(129,140,248,0.35)" />
          <path d="M32 36 v12 M32 48 l-10 8 M32 48 l0 10 M32 48 l10 8 M32 48 l-5 9 M32 48 l5 9" />
        </g>
      );
      break;
    case "neuron":
      body = (
        <g stroke="#2dd4bf" strokeWidth="2.4" fill="none" strokeLinecap="round">
          <circle cx="24" cy="32" r="8" fill="rgba(45,212,191,0.3)" />
          <path d="M32 32 H54 M24 24 l-7 -6 M24 40 l-8 6 M24 24 l3 -9 M24 40 l2 9" />
          <circle cx="54" cy="32" r="3" fill="#99f6e4" />
        </g>
      );
      break;
    case "nucleus":
      body = (
        <g>
          <circle cx="32" cy="32" r="19" fill="rgba(129,140,248,0.4)" stroke="#c7d2fe" strokeWidth="2.5" />
          <circle cx="35" cy="29" r="7" fill="#a5b4fc" />
          <path d="M17 28 q6 -5 9 1 M44 38 q-5 5 -9 0" fill="none" stroke="rgba(224,231,255,0.55)" strokeWidth="1.6" />
        </g>
      );
      break;
    case "mitochondrion":
      body = (
        <g>
          <ellipse cx="32" cy="32" rx="23" ry="12" fill="rgba(251,146,60,0.45)" stroke="#fdba74" strokeWidth="2.4" />
          <path d="M18 32 q6 -9 10 0 q5 9 10 0 q4 -7 9 0" fill="none" stroke="#fed7aa" strokeWidth="2" />
        </g>
      );
      break;
    case "chloroplast":
      body = (
        <g>
          <ellipse cx="32" cy="32" rx="23" ry="12" fill="rgba(52,211,153,0.5)" stroke="#6ee7b7" strokeWidth="2.4" />
          {[20, 28, 36, 44].map((x) => (
            <rect key={x} x={x} y="26" width="5" height="12" rx="2" fill="#065f46" opacity="0.75" />
          ))}
        </g>
      );
      break;
    case "ribosome":
      body = (
        <g fill="#38bdf8">
          <circle cx="27" cy="29" r="8" /><circle cx="36" cy="37" r="10" />
          <circle cx="24" cy="39" r="4" fill="#7dd3fc" />
        </g>
      );
      break;
    case "golgi":
      body = (
        <g fill="none" stroke="#f472b6" strokeWidth="3.5" strokeLinecap="round">
          <path d="M18 22 q14 -8 28 0" /><path d="M15 31 q17 -8 34 0" />
          <path d="M18 40 q14 -7 28 0" /><path d="M24 48 q8 -4 16 0" />
        </g>
      );
      break;
    case "lysosome":
      body = (
        <g>
          <circle cx="32" cy="32" r="18" fill="rgba(244,114,182,0.35)" stroke="#f9a8d4" strokeWidth="2.4" />
          <circle cx="26" cy="28" r="3" fill="#fbcfe8" /><circle cx="37" cy="36" r="2.4" fill="#fbcfe8" />
          <circle cx="34" cy="25" r="2" fill="#fbcfe8" />
        </g>
      );
      break;
    case "cell_muscle":
    case "cell_fibroblast":
      body = (
        <g>
          <path d="M8 32 q24 -18 48 0 q-24 18 -48 0 Z" fill="rgba(56,189,248,0.35)" stroke="#7dd3fc" strokeWidth="2.2" />
          <ellipse cx="32" cy="32" rx="7" ry="4.5" fill="#a5b4fc" />
        </g>
      );
      break;
    default:
      body = (
        <g>
          <circle cx="32" cy="32" r="18" fill="rgba(45,212,191,0.28)" stroke="#5eead4" strokeWidth="2.2" />
          <path d="M22 32 h20 M32 22 v20" stroke="#99f6e4" strokeWidth="2" strokeLinecap="round" />
        </g>
      );
  }
  return (
    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-slate-950/50">
      <svg viewBox="0 0 64 64" className="size-10">{body}</svg>
    </span>
  );
}
