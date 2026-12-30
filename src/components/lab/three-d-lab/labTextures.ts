import * as THREE from "three";

/**
 * Procedural PBR-style textures for the realistic lab. Everything is drawn on a
 * 2D canvas once and cached, so the 3D lab stays offline (no external images)
 * and costs nothing per frame.
 */

const cache = new Map<string, THREE.CanvasTexture>();
const FONT = "Vazirmatn, Vazir, Tahoma, 'Segoe UI', sans-serif";
const LATIN = "'Segoe UI', Roboto, Arial, sans-serif";

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext("2d") };
}

function finish(key: string, canvas: HTMLCanvasElement, repeat?: [number, number]) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/** Deterministic pseudo-random generator so textures never flicker. */
function lcg(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function shade(hex: string, amount: number) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s, Math.min(1, Math.max(0, hsl.l + amount)));
  return `#${c.getHexString()}`;
}

/** Epoxy self-levelling floor: resin base, colour flakes, subtle seams and sheen. */
export function epoxyFloorTexture(room: string, base: string, fleck: string, seam: string) {
  const key = `floor|${room}|${base}|${fleck}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeCanvas(512, 512);
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, 512, 512);
  g.addColorStop(0, shade(base, 0.035));
  g.addColorStop(0.5, base);
  g.addColorStop(1, shade(base, -0.025));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  const rnd = lcg(7);
  // colour flakes embedded in the resin
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * 512;
    const y = rnd() * 512;
    const r = 1 + rnd() * 3.4;
    ctx.fillStyle = rnd() > 0.55 ? fleck : shade(base, -0.08);
    ctx.globalAlpha = 0.12 + rnd() * 0.22;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.4 + rnd() * 0.5), rnd() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // soft glossy streaks (reflection variation)
  for (let i = 0; i < 12; i++) {
    const y = rnd() * 512;
    const grd = ctx.createLinearGradient(0, y, 512, y + 60);
    grd.addColorStop(0, "rgba(255,255,255,0)");
    grd.addColorStop(0.5, `rgba(255,255,255,${0.03 + rnd() * 0.04})`);
    grd.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = grd;
    ctx.fillRect(0, y, 512, 60);
  }

  // coved seams between poured bays
  ctx.strokeStyle = seam;
  ctx.globalAlpha = 0.35;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 256);
  ctx.lineTo(512, 256);
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();
  ctx.globalAlpha = 1;

  return finish(key, canvas, [2, 2]);
}

/** Cleanroom wall finish: satin paint with panel joints and soft vignette. */
export function wallPaintTexture(id: string, base: string, line: string) {
  const key = `wall|${id}|${base}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeCanvas(512, 256);
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, shade(base, 0.02));
  g.addColorStop(1, shade(base, -0.035));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  const rnd = lcg(21);
  for (let i = 0; i < 900; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.025)";
    ctx.fillRect(rnd() * 512, rnd() * 256, 2 + rnd() * 4, 1 + rnd() * 2);
  }

  ctx.strokeStyle = line;
  ctx.globalAlpha = 0.3;
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.18;
  ctx.beginPath();
  ctx.moveTo(0, 250);
  ctx.lineTo(512, 250);
  ctx.stroke();
  ctx.globalAlpha = 1;
  return finish(key, canvas, [3, 1]);
}

/** Suspended mineral-fibre ceiling tile. */
export function ceilingTileTexture(id: string, base: string, line: string) {
  const key = `ceil|${id}|${base}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeCanvas(256, 256);
  if (!ctx) return null;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  const rnd = lcg(33);
  for (let i = 0; i < 2200; i++) {
    ctx.fillStyle = rnd() > 0.5 ? "rgba(255,255,255,0.5)" : "rgba(120,130,130,0.14)";
    const s = 1 + rnd() * 2;
    ctx.fillRect(rnd() * 256, rnd() * 256, s, s);
  }
  ctx.strokeStyle = line;
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 253, 253);
  return finish(key, canvas, [8, 6]);
}

/** Yellow/black hazard stripes. */
export function hazardTexture() {
  const key = "hazard";
  const hit = cache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeCanvas(128, 128);
  if (!ctx) return null;
  ctx.fillStyle = "#facc15";
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = "#111827";
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 16, 0);
    ctx.lineTo(i + 16 + 128, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  return finish(key, canvas, [2, 1]);
}

export interface SignOptions {
  bg?: string;
  fg?: string;
  accent?: string;
  width?: number;
  height?: number;
  sub?: string;
  lines?: string[];
  latin?: boolean;
  rtl?: boolean;
  border?: boolean;
}

/** Signage / labels / branding panels (Genova sign, safety boards, bottle labels). */
export function signTexture(key: string, title: string, opts: SignOptions = {}) {
  const fullKey = `sign|${key}|${title}|${opts.sub ?? ""}|${(opts.lines ?? []).join("~")}`;
  const hit = cache.get(fullKey);
  if (hit) return hit;
  const W = opts.width ?? 512;
  const H = opts.height ?? 160;
  const { canvas, ctx } = makeCanvas(W, H);
  if (!ctx) return null;
  const bg = opts.bg ?? "#0f766e";
  const fg = opts.fg ?? "#ffffff";
  const accent = opts.accent ?? "#5eead4";

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  if (opts.border !== false) {
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 4;
    ctx.strokeRect(6, 6, W - 12, H - 12);
  }
  const grd = ctx.createLinearGradient(0, 0, W, 0);
  grd.addColorStop(0, "rgba(255,255,255,0.10)");
  grd.addColorStop(0.5, "rgba(255,255,255,0)");
  grd.addColorStop(1, "rgba(0,0,0,0.10)");
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = accent;
  ctx.fillRect(W - 26, 14, 8, H - 28);

  const lines = opts.lines ?? [];
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = opts.rtl === false ? "ltr" : "rtl";
  const titleY = lines.length > 0 || opts.sub ? H * 0.3 : H * 0.5;
  let titleSize = Math.round(H * (opts.sub || lines.length ? 0.3 : 0.36));
  const font = opts.latin ? LATIN : FONT;
  do {
    ctx.font = `800 ${titleSize}px ${font}`;
    if (ctx.measureText(title).width <= W - 90) break;
    titleSize -= 2;
  } while (titleSize > 14);
  ctx.fillStyle = fg;
  ctx.fillText(title, W / 2 - 6, titleY);

  if (opts.sub) {
    ctx.font = `600 ${Math.round(H * 0.15)}px ${FONT}`;
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.fillText(opts.sub, W / 2 - 6, H * 0.62);
  }
  lines.slice(0, 3).forEach((line, i) => {
    ctx.font = `600 ${Math.round(H * 0.115)}px ${FONT}`;
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.fillText(line, W / 2 - 6, H * (0.56 + i * 0.15));
  });
  return finish(fullKey, canvas);
}

/** Equipment screen: dark glass with glowing digits, or an amplification curve. */
export function screenTexture(key: string, lines: string[], accent = "#4ade80", curve = false) {
  const fullKey = `screen|${key}|${lines.join("|")}|${accent}|${curve}`;
  const hit = cache.get(fullKey);
  if (hit) return hit;
  const W = 256;
  const H = 128;
  const { canvas, ctx } = makeCanvas(W, H);
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0a1420");
  g.addColorStop(1, "#050a12");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = "rgba(148,163,184,0.35)";
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, W - 3, H - 3);

  if (curve) {
    ctx.strokeStyle = "rgba(148,163,184,0.18)";
    ctx.lineWidth = 1;
    for (let x = 20; x < W - 12; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 18);
      ctx.lineTo(x, H - 22);
      ctx.stroke();
    }
    ctx.strokeStyle = accent;
    ctx.lineWidth = 4;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      const x = 18 + t * (W - 36);
      const y = H - 26 - (1 / (1 + Math.exp(-(t - 0.45) * 11))) * (H - 56);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = accent;
    ctx.font = `700 16px ${LATIN}`;
    ctx.textAlign = "left";
    ctx.fillText("qPCR", 12, 20);
    return finish(fullKey, canvas);
  }

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.shadowColor = accent;
  ctx.shadowBlur = 10;
  ctx.fillStyle = accent;
  const size = lines.length > 1 ? 30 : 46;
  lines.slice(0, 2).forEach((line, i) => {
    ctx.font = `700 ${i === 0 ? size : 22}px ${LATIN}`;
    ctx.fillText(line, 16, lines.length > 1 ? 34 + i * 46 : H / 2);
  });
  ctx.shadowBlur = 0;
  return finish(fullKey, canvas);
}

/** Simple chemical/biohazard diamond sign. */
export function hazardSignTexture(kind: "biohazard" | "chemical" | "flammable" | "toxic") {
  const key = `hazard-sign|${kind}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeCanvas(256, 256);
  if (!ctx) return null;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 256);
  const color = kind === "biohazard" ? "#f59e0b" : kind === "flammable" ? "#dc2626" : kind === "toxic" ? "#2563eb" : "#f97316";
  ctx.save();
  ctx.translate(128, 128);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(-82, -82, 164, 164);
  ctx.strokeStyle = color;
  ctx.lineWidth = 12;
  ctx.strokeRect(-82, -82, 164, 164);
  ctx.restore();
  ctx.fillStyle = color;
  if (kind === "biohazard") {
    ctx.font = "900 74px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("☣", 128, 132);
  } else if (kind === "flammable") {
    ctx.font = "900 62px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🔥", 128, 132);
  } else {
    ctx.font = "900 72px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", 128, 132);
  }
  return finish(key, canvas);
}

/** A soft daylight/corridor gradient used behind the glass windows. */
export function daylightTexture(id: string) {
  const key = `daylight|${id}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const { canvas, ctx } = makeCanvas(256, 256);
  if (!ctx) return null;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, "#cfe9ff");
  g.addColorStop(0.55, "#e8f4ff");
  g.addColorStop(0.56, "#d7e3ea");
  g.addColorStop(1, "#b9c7d1");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  // distant building silhouettes for depth
  ctx.fillStyle = "rgba(120,144,168,0.55)";
  const rnd = lcg(id.length * 17 + 3);
  for (let i = 0; i < 9; i++) {
    const w = 16 + rnd() * 28;
    const h = 30 + rnd() * 70;
    ctx.fillRect(i * 30 - 4, 142 - h, w, h);
  }
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillRect(0, 0, 256, 40);
  return finish(key, canvas);
}

export function warmAllLabTextures() {
  // no-op placeholder kept for preload compatibility
}
