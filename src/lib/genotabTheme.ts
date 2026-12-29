import { create } from "zustand";

/** Named color palettes for ژن‌آموز. Each one swaps the app background,
 *  header/panel glass and the ambient glows without touching the content. */
export interface GenotabTheme {
  id: string;
  label: string;
  bg: string;
  bg2: string;
  header: string;
  panel: string;
  glow1: string;
  glow2: string;
  glow3: string;
  swatch: string;
}

export const GENOTAB_THEMES: GenotabTheme[] = [
  {
    id: "emerald",
    label: "زمردی",
    bg: "#06110f",
    bg2: "#040c0a",
    header: "rgba(6,19,16,0.85)",
    panel: "rgba(8,23,20,0.96)",
    glow1: "rgba(16,185,129,0.20)",
    glow2: "rgba(245,158,11,0.13)",
    glow3: "rgba(45,212,191,0.10)",
    swatch: "#10b981",
  },
  {
    id: "ocean",
    label: "اقیانوسی",
    bg: "#061226",
    bg2: "#030b18",
    header: "rgba(7,20,40,0.86)",
    panel: "rgba(8,22,42,0.96)",
    glow1: "rgba(56,189,248,0.22)",
    glow2: "rgba(99,102,241,0.15)",
    glow3: "rgba(45,212,191,0.12)",
    swatch: "#38bdf8",
  },
  {
    id: "violet",
    label: "بنفش",
    bg: "#100a24",
    bg2: "#080516",
    header: "rgba(19,13,42,0.86)",
    panel: "rgba(21,14,44,0.96)",
    glow1: "rgba(167,139,250,0.24)",
    glow2: "rgba(244,114,182,0.14)",
    glow3: "rgba(129,140,248,0.14)",
    swatch: "#a78bfa",
  },
  {
    id: "rose",
    label: "ارغوانی",
    bg: "#1b0a14",
    bg2: "#10050b",
    header: "rgba(35,12,24,0.86)",
    panel: "rgba(36,12,25,0.96)",
    glow1: "rgba(244,63,94,0.22)",
    glow2: "rgba(251,146,60,0.14)",
    glow3: "rgba(236,72,153,0.14)",
    swatch: "#fb7185",
  },
  {
    id: "sunset",
    label: "غروب",
    bg: "#160d08",
    bg2: "#0c0603",
    header: "rgba(30,17,10,0.86)",
    panel: "rgba(31,18,11,0.96)",
    glow1: "rgba(251,146,60,0.24)",
    glow2: "rgba(234,179,8,0.14)",
    glow3: "rgba(239,68,68,0.12)",
    swatch: "#fb923c",
  },
  {
    id: "ice",
    label: "یخی",
    bg: "#0a1520",
    bg2: "#050b12",
    header: "rgba(10,23,35,0.86)",
    panel: "rgba(11,25,38,0.96)",
    glow1: "rgba(125,211,252,0.22)",
    glow2: "rgba(226,232,240,0.10)",
    glow3: "rgba(56,189,248,0.14)",
    swatch: "#7dd3fc",
  },
];

const STORAGE_KEY = "genotab-theme";

export function themeById(id: string | null | undefined): GenotabTheme {
  return GENOTAB_THEMES.find((t) => t.id === id) ?? GENOTAB_THEMES[0];
}

function loadTheme(): string {
  try {
    if (typeof window === "undefined") return GENOTAB_THEMES[0].id;
    const stored = window.localStorage.getItem(STORAGE_KEY);
    return GENOTAB_THEMES.some((t) => t.id === stored) ? (stored as string) : GENOTAB_THEMES[0].id;
  } catch {
    return GENOTAB_THEMES[0].id;
  }
}

function applyTheme(id: string) {
  if (typeof document === "undefined") return;
  const t = themeById(id);
  const root = document.documentElement;
  root.setAttribute("data-gt-theme", t.id);
  root.style.setProperty("--gt-bg", t.bg);
  root.style.setProperty("--gt-bg2", t.bg2);
  root.style.setProperty("--gt-header", t.header);
  root.style.setProperty("--gt-panel", t.panel);
  root.style.setProperty("--gt-glow1", t.glow1);
  root.style.setProperty("--gt-glow2", t.glow2);
  root.style.setProperty("--gt-glow3", t.glow3);
}

const initialTheme = loadTheme();
applyTheme(initialTheme);

interface GenotabThemeStore {
  theme: string;
  setTheme: (id: string) => void;
}

export const useGenotabTheme = create<GenotabThemeStore>((set) => ({
  theme: initialTheme,
  setTheme: (id) => {
    const theme = themeById(id).id;
    try {
      if (typeof window !== "undefined") window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      /* storage is optional */
    }
    applyTheme(theme);
    set({ theme });
  },
}));
