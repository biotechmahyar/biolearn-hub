import * as THREE from "three";
import { LAB_EXPERIMENTS } from "./experiments";

export type LabelState = "idle" | "hover" | "done";

const cache = new Map<string, THREE.CanvasTexture>();
const FONT_STACK = "Vazirmatn, Vazir, Tahoma, 'Segoe UI', sans-serif";

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Builds a CanvasTexture with the station title. Labels are drawn inside the
 * WebGL canvas as sprites, so the scene never touches the React DOM (the old
 * drei <Html> portals caused "removeChild" failures when the canvas unmounted).
 */
export function makeLabelTexture(title: string, state: LabelState): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const key = `${state}|${title}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const text = state === "done" ? `✓ ${title}` : title;
  const pad = 16;
  const boxW = canvas.width - pad * 2;
  const boxH = canvas.height - pad * 2;

  roundRect(ctx, pad, pad, boxW, boxH, boxH / 2);
  if (state === "hover") {
    ctx.fillStyle = "#059669";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#6ee7b7";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
  } else if (state === "done") {
    ctx.fillStyle = "rgba(255,255,255,0.96)";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#6ee7b7";
    ctx.stroke();
    ctx.fillStyle = "#047857";
  } else {
    ctx.fillStyle = "rgba(15,23,42,0.86)";
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
  }

  // shrink the font until the title fits inside the pill
  let size = 52;
  const maxTextW = boxW - 72;
  do {
    ctx.font = `bold ${size}px ${FONT_STACK}`;
    if (ctx.measureText(text).width <= maxTextW) break;
    size -= 2;
  } while (size > 22);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.direction = "rtl";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/** Generate every label texture ahead of time (used by the preload screen). */
export function warmLabelTextures() {
  for (const exp of LAB_EXPERIMENTS) {
    for (const state of ["idle", "hover", "done"] as LabelState[]) {
      makeLabelTexture(exp.title, state);
    }
  }
}
