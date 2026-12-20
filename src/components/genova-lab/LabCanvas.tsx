import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { drawEquipment } from "@/lib/genova-lab/art";
import { preloadSprites, spriteImage } from "@/lib/genova-lab/sprites";
import type { LabItem, Placement } from "@/lib/genova-lab/types";

const GRID_W = 8;
const GRID_H = 6;
const TILE_X = 48;
const TILE_Y = 24;
const WALL_H = 148;

type WallTheme = { left: string; right: string; trim: string; slab: string; panel: string; wainscot: string };
type FloorTheme = { a: string; b: string; edge: string; grout: string };

const WALLS: Record<string, WallTheme> = {
  mint: { left: "#a6d6ca", right: "#e3f3ee", trim: "#5da595", slab: "#3c776a", panel: "rgba(15,80,68,0.10)", wainscot: "#c3e4db" },
  navy: { left: "#162338", right: "#263c58", trim: "#5b7ca6", slab: "#101a2b", panel: "rgba(255,255,255,0.07)", wainscot: "#1d2f46" },
  ivory: { left: "#e0cca9", right: "#f7eedf", trim: "#bfa47a", slab: "#957650", panel: "rgba(120,88,40,0.10)", wainscot: "#ecd8b8" },
  lavender: { left: "#c8bbea", right: "#efe9fb", trim: "#9d89d1", slab: "#7663aa", panel: "rgba(70,50,140,0.10)", wainscot: "#e0d5f7" },
};

const FLOORS: Record<string, FloorTheme> = {
  teal: { a: "#c6ebe1", b: "#aadacd", edge: "#6fae9d", grout: "rgba(12,64,54,0.16)" },
  sand: { a: "#f2e3c8", b: "#e4cfab", edge: "#c2a273", grout: "rgba(100,70,30,0.16)" },
  slate: { a: "#e4ebf4", b: "#ccd9e6", edge: "#93a9be", grout: "rgba(35,55,85,0.16)" },
  violet: { a: "#e9e1fa", b: "#d4c8f2", edge: "#9a86cf", grout: "rgba(60,40,130,0.16)" },
};

/** Visual height (world units) for each raster equipment sprite. */
const SPRITE_H: Record<string, number> = {
  petri_dish: 54,
  slide_kit: 52,
  beaker_250: 74,
  beaker: 74,
  erlenmeyer_flask: 78,
  test_tube_rack: 80,
  pipette_basic: 88,
  centrifuge_basic: 90,
  magnetic_stirrer: 92,
  electrophoresis_kit: 90,
  lab_balance: 98,
  microscope: 104,
  potted_plant: 102,
  wall_chart: 102,
  pcr_thermocycler: 100,
  advanced_centrifuge: 104,
  spectrophotometer: 106,
  storage_shelf: 112,
  computer_station: 108,
  molecular_workstation: 112,
  incubator: 116,
  auto_lab_system: 120,
  cell_culture_hood: 128,
  sequencer: 134,
};

type DragState = {
  id: string;
  offX: number;
  offY: number;
  overX: number;
  overY: number;
  valid: boolean;
  moved: boolean;
};

type Props = {
  placements: Placement[];
  items: LabItem[];
  selectedId: string | null;
  onSelect?: (id: string | null) => void;
  onMove?: (id: string, x: number, y: number) => void;
  floorTheme?: string;
  wallTheme?: string;
  roomAccent?: string;
  readOnly?: boolean;
  className?: string;
};

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath();
  c.moveTo(x + rad, y);
  c.lineTo(x + w - rad, y);
  c.quadraticCurveTo(x + w, y, x + w, y + rad);
  c.lineTo(x + w, y + h - rad);
  c.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  c.lineTo(x + rad, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - rad);
  c.lineTo(x, y + rad);
  c.quadraticCurveTo(x, y, x + rad, y);
  c.closePath();
}

function quadPath(c: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }, cc: { x: number; y: number }, d: { x: number; y: number }) {
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.lineTo(b.x, b.y);
  c.lineTo(cc.x, cc.y);
  c.lineTo(d.x, d.y);
  c.closePath();
}

export function LabCanvas({
  placements,
  items,
  selectedId,
  onSelect,
  onMove,
  floorTheme = "teal",
  wallTheme = "mint",
  roomAccent = "#0d9488",
  readOnly = false,
  className,
}: Props) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef({ w: 800, h: 520, dpr: 1 });

  const propsRef = useRef({ placements, items, selectedId, floorTheme, wallTheme, roomAccent, readOnly });
  propsRef.current = { placements, items, selectedId, floorTheme, wallTheme, roomAccent, readOnly };

  const dragRef = useRef<DragState | null>(null);
  const hoverRef = useRef<{ gx: number; gy: number } | null>(null);
  const hoverItemRef = useRef<string | null>(null);

  function view() {
    const { w, h } = sizeRef.current;
    const scale = Math.min(w / (w < 560 ? 664 : 720), h / 500);
    const cx = w / 2;
    const oy = h / 2 - 98 * scale;
    return { w, h, scale, cx, oy, dpr: sizeRef.current.dpr };
  }

  function iso(gx: number, gy: number) {
    const v = view();
    return {
      x: v.cx + (gx - gy) * TILE_X * v.scale,
      y: v.oy + (gx + gy) * TILE_Y * v.scale,
    };
  }

  function toGrid(px: number, py: number) {
    const v = view();
    const dx = (px - v.cx) / v.scale / TILE_X;
    const dy = (py - v.oy) / v.scale / TILE_Y;
    return { gx: Math.floor((dx + dy) / 2), gy: Math.floor((dy - dx) / 2) };
  }

  useEffect(() => {
    preloadSprites();
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));
      sizeRef.current = { w, h, dpr };
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const time = (now - start) / 1000;
      const p = propsRef.current;
      const v = view();
      const { w, h, scale, cx, oy, dpr } = v;
      const wall = WALLS[p.wallTheme] ?? WALLS.mint;
      const floor = FLOORS[p.floorTheme] ?? FLOORS.teal;
      const accent = p.roomAccent || "#0d9488";
      const selectedId = p.selectedId;
      const drag = dragRef.current;
      const hover = hoverRef.current;
      const hoverItemId = hoverItemRef.current;
      const itemMap = new Map(p.items.map((item) => [item.id, item]));

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // ── Backdrop ────────────────────────────────────────────────────────
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, "#eef8f5");
      bg.addColorStop(0.52, "#dff2ec");
      bg.addColorStop(1, "#c5e2d9");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      const halo = ctx.createRadialGradient(cx, h * 0.36, 20, cx, h * 0.36, Math.max(w, h) * 0.66);
      halo.addColorStop(0, "rgba(255,255,255,0.65)");
      halo.addColorStop(0.45, "rgba(45,212,191,0.12)");
      halo.addColorStop(1, "rgba(8,60,52,0.10)");
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);

      const wallLift = WALL_H * scale;
      const p00 = iso(0, 0);
      const p0H = iso(0, GRID_H);
      const pW0 = iso(GRID_W, 0);
      const pWH = iso(GRID_W, GRID_H);
      const slab = 16 * scale;

      // Soft floor drop shadow under the whole room
      ctx.save();
      const shadowY = pWH.y + slab + 14 * scale;
      const sh = ctx.createRadialGradient(cx, shadowY, 10, cx, shadowY, 320 * scale);
      sh.addColorStop(0, "rgba(8,42,36,0.32)");
      sh.addColorStop(0.55, "rgba(8,42,36,0.14)");
      sh.addColorStop(1, "rgba(8,42,36,0)");
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(cx, shadowY, 320 * scale, 48 * scale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Floor slab thickness (front edges) with bevel highlight
      const slabGradL = ctx.createLinearGradient(p0H.x, p0H.y, p0H.x, p0H.y + slab);
      slabGradL.addColorStop(0, wall.slab);
      slabGradL.addColorStop(1, "rgba(10,35,30,0.92)");
      ctx.fillStyle = slabGradL;
      quadPath(ctx, p0H, pWH, { x: pWH.x, y: pWH.y + slab }, { x: p0H.x, y: p0H.y + slab });
      ctx.fill();
      const slabGradR = ctx.createLinearGradient(pW0.x, pW0.y, pW0.x, pW0.y + slab);
      slabGradR.addColorStop(0, wall.slab);
      slabGradR.addColorStop(1, "rgba(8,28,24,0.94)");
      ctx.fillStyle = slabGradR;
      quadPath(ctx, pW0, pWH, { x: pWH.x, y: pWH.y + slab }, { x: pW0.x, y: pW0.y + slab });
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(p0H.x, p0H.y + 1);
      ctx.lineTo(pWH.x, pWH.y + 1);
      ctx.lineTo(pW0.x, pW0.y + 1);
      ctx.stroke();

      // Walls with painterly vertical shading
      const gradL = ctx.createLinearGradient(p00.x, p00.y - wallLift, p0H.x, p0H.y);
      gradL.addColorStop(0, wall.left);
      gradL.addColorStop(0.55, wall.left);
      gradL.addColorStop(1, wall.wainscot);
      ctx.fillStyle = gradL;
      quadPath(ctx, { x: p00.x, y: p00.y - wallLift }, { x: p0H.x, y: p0H.y - wallLift }, p0H, p00);
      ctx.fill();
      const gradR = ctx.createLinearGradient(p00.x, p00.y - wallLift, pW0.x, pW0.y);
      gradR.addColorStop(0, wall.right);
      gradR.addColorStop(0.6, wall.right);
      gradR.addColorStop(1, wall.wainscot);
      ctx.fillStyle = gradR;
      quadPath(ctx, { x: p00.x, y: p00.y - wallLift }, { x: pW0.x, y: pW0.y - wallLift }, pW0, p00);
      ctx.fill();

      // Corner ambient occlusion + soft top shadow
      const cornerAo = ctx.createLinearGradient(p00.x - 70 * scale, 0, p00.x + 70 * scale, 0);
      cornerAo.addColorStop(0, "rgba(10,50,44,0)");
      cornerAo.addColorStop(0.5, "rgba(10,50,44,0.10)");
      cornerAo.addColorStop(1, "rgba(10,50,44,0)");
      ctx.save();
      quadPath(ctx, { x: p00.x, y: p00.y - wallLift }, { x: p0H.x, y: p0H.y - wallLift }, p0H, p00);
      ctx.clip();
      ctx.fillStyle = cornerAo;
      ctx.fillRect(p00.x - 80 * scale, p00.y - wallLift, 160 * scale, wallLift + 20 * scale);
      ctx.restore();
      const topShade = ctx.createLinearGradient(0, p00.y - wallLift, 0, p00.y - wallLift + 42 * scale);
      topShade.addColorStop(0, "rgba(8,40,36,0.22)");
      topShade.addColorStop(1, "rgba(8,40,36,0)");
      ctx.save();
      quadPath(ctx, { x: p00.x, y: p00.y - wallLift }, { x: pW0.x, y: pW0.y - wallLift }, pW0, p00);
      ctx.clip();
      ctx.fillStyle = topShade;
      ctx.fillRect(p00.x - 20, p00.y - wallLift, (p0H.x - p00.x) * 2, 46 * scale);
      ctx.restore();

      // Vertical wall panel seams
      ctx.save();
      ctx.lineWidth = 1;
      ctx.strokeStyle = wall.panel;
      for (let i = 1; i < GRID_H; i++) {
        const top = iso(0, i);
        ctx.beginPath();
        ctx.moveTo(top.x, top.y - wallLift);
        ctx.lineTo(top.x, top.y);
        ctx.stroke();
      }
      for (let i = 1; i < GRID_W; i++) {
        const top = iso(i, 0);
        ctx.beginPath();
        ctx.moveTo(top.x, top.y - wallLift);
        ctx.lineTo(top.x, top.y);
        ctx.stroke();
      }
      ctx.restore();

      // Base cabinets / wainscot strip along the lowest part of both walls
      const wainscotH = 26;
      ctx.save();
      quadPath(ctx, { x: p0H.x, y: p0H.y - wainscotH * scale }, { x: p00.x, y: p00.y - wainscotH * scale }, p00, p0H);
      ctx.fillStyle = "rgba(255,255,255,0.16)";
      ctx.fill();
      quadPath(ctx, { x: p00.x, y: p00.y - wainscotH * scale }, { x: pW0.x, y: pW0.y - wainscotH * scale }, pW0, p00);
      ctx.fillStyle = "rgba(255,255,255,0.10)";
      ctx.fill();
      ctx.restore();

      // Crown trim on top of walls
      ctx.strokeStyle = wall.trim;
      ctx.lineWidth = Math.max(3, 5.5 * scale);
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(p0H.x, p0H.y - wallLift);
      ctx.lineTo(p00.x, p00.y - wallLift);
      ctx.lineTo(pW0.x, pW0.y - wallLift);
      ctx.stroke();
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = Math.max(1, 1.6 * scale);
      ctx.beginPath();
      ctx.moveTo(p0H.x, p0H.y - wallLift + 3.4 * scale);
      ctx.lineTo(p00.x, p00.y - wallLift + 3.4 * scale);
      ctx.lineTo(pW0.x, pW0.y - wallLift + 3.4 * scale);
      ctx.stroke();

      // Helpers for wall-aligned surfaces
      const onLeftWall = (ty0: number, ty1: number, z0: number, z1: number) => {
        quadPath(
          ctx,
          { x: iso(0, ty0).x, y: iso(0, ty0).y - z1 * scale },
          { x: iso(0, ty1).x, y: iso(0, ty1).y - z1 * scale },
          { x: iso(0, ty1).x, y: iso(0, ty1).y - z0 * scale },
          { x: iso(0, ty0).x, y: iso(0, ty0).y - z0 * scale },
        );
      };
      const onRightWall = (tx0: number, tx1: number, z0: number, z1: number) => {
        quadPath(
          ctx,
          { x: iso(tx0, 0).x, y: iso(tx0, 0).y - z1 * scale },
          { x: iso(tx1, 0).x, y: iso(tx1, 0).y - z1 * scale },
          { x: iso(tx1, 0).x, y: iso(tx1, 0).y - z0 * scale },
          { x: iso(tx0, 0).x, y: iso(tx0, 0).y - z0 * scale },
        );
      };

      // ── Left wall: panoramic window with animated sky ──────────────────
      const winZ0 = 44;
      const winZ1 = 122;
      // Outer frame shadow
      onLeftWall(1.25, 3.65, winZ0 - 5, winZ1 + 6);
      ctx.fillStyle = "rgba(15,60,52,0.16)";
      ctx.fill();
      // Frame
      onLeftWall(1.3, 3.6, winZ0 - 3, winZ1 + 4);
      ctx.fillStyle = "#f8fdfb";
      ctx.fill();
      ctx.strokeStyle = wall.trim;
      ctx.lineWidth = Math.max(1.4, 2 * scale);
      ctx.stroke();
      // Glass
      onLeftWall(1.35, 3.55, winZ0, winZ1);
      const winGrad = ctx.createLinearGradient(p0H.x, p0H.y - wallLift, p0H.x, p0H.y - winZ0 * scale);
      winGrad.addColorStop(0, "#1f9fe0");
      winGrad.addColorStop(0.42, "#7ed3f7");
      winGrad.addColorStop(0.8, "#d8f1fb");
      winGrad.addColorStop(1, "#eef9ec");
      ctx.fillStyle = winGrad;
      ctx.fill();
      ctx.save();
      ctx.clip();
      // Sun
      const sunY = p0H.y - 104 * scale;
      const sunX = p0H.x * 0.38 + p00.x * 0.62;
      const sunG = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, 52 * scale);
      sunG.addColorStop(0, "rgba(255,252,235,1)");
      sunG.addColorStop(0.22, "rgba(255,244,190,0.95)");
      sunG.addColorStop(0.5, "rgba(253,224,71,0.42)");
      sunG.addColorStop(1, "rgba(253,224,71,0)");
      ctx.fillStyle = sunG;
      ctx.fillRect(sunX - 60 * scale, sunY - 60 * scale, 120 * scale, 120 * scale);
      // Distant mountain layers
      const hillBase = p0H.y - 44 * scale;
      const hillGrad = ctx.createLinearGradient(0, hillBase - 40 * scale, 0, hillBase + 6 * scale);
      hillGrad.addColorStop(0, "rgba(96,170,160,0.55)");
      hillGrad.addColorStop(1, "rgba(48,130,116,0.85)");
      ctx.fillStyle = hillGrad;
      ctx.beginPath();
      ctx.moveTo(p0H.x, hillBase + 4 * scale);
      ctx.lineTo(p0H.x, hillBase - 16 * scale);
      ctx.quadraticCurveTo(p0H.x * 0.82 + p00.x * 0.18, hillBase - 40 * scale, p0H.x * 0.64 + p00.x * 0.36, hillBase - 20 * scale);
      ctx.quadraticCurveTo(p0H.x * 0.48 + p00.x * 0.52, hillBase - 6 * scale, p0H.x * 0.36 + p00.x * 0.64, hillBase - 26 * scale);
      ctx.quadraticCurveTo(p0H.x * 0.2 + p00.x * 0.8, hillBase - 42 * scale, p00.x, hillBase - 24 * scale);
      ctx.lineTo(p00.x, hillBase + 6 * scale);
      ctx.closePath();
      ctx.fill();
      // Tree line
      ctx.fillStyle = "rgba(20,110,86,0.75)";
      for (let i = 0; i < 9; i++) {
        const tx = p0H.x * (1 - i / 8) + p00.x * (i / 8);
        const ty = hillBase - (8 + (i % 3) * 5) * scale;
        ctx.beginPath();
        ctx.ellipse(tx, ty, (10 - (i % 3) * 2) * scale, (12 - (i % 2) * 3) * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Drifting clouds
      ctx.fillStyle = "rgba(255,255,255,0.82)";
      for (let i = 0; i < 4; i++) {
        const drift = ((time * (3.2 + i * 1.1) + i * 41) % 110) - 55;
        const frac = 0.2 + i * 0.2;
        const baseX = p0H.x * (1 - frac) + p00.x * frac;
        const baseY = p0H.y * (1 - frac) + p00.y * frac - (112 - (i % 2) * 14) * scale;
        const cxp = baseX + drift * scale;
        const cyp = baseY;
        ctx.beginPath();
        ctx.ellipse(cxp, cyp, (16 - i * 2) * scale, 5 * scale, 0, 0, Math.PI * 2);
        ctx.ellipse(cxp + 10 * scale, cyp - 2 * scale, 10 * scale, 4.4 * scale, 0, 0, Math.PI * 2);
        ctx.ellipse(cxp - 10 * scale, cyp + 1 * scale, 9 * scale, 3.8 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Tiny birds
      ctx.strokeStyle = "rgba(30,70,80,0.5)";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < 3; i++) {
        const bx = p0H.x * 0.45 + p00.x * 0.55 + Math.sin(time * 0.4 + i * 2.1) * 22 * scale + i * 8 * scale;
        const by = p0H.y * 0.45 + p00.y * 0.55 - (104 + i * 4) * scale + Math.cos(time * 0.7 + i) * 3 * scale;
        ctx.beginPath();
        ctx.moveTo(bx - 4 * scale, by);
        ctx.quadraticCurveTo(bx - 2 * scale, by - 3 * scale, bx, by - 0.5 * scale);
        ctx.quadraticCurveTo(bx + 2 * scale, by - 3 * scale, bx + 4 * scale, by);
        ctx.stroke();
      }
      // Glass reflection streak
      const streak = ctx.createLinearGradient(p0H.x, 0, p00.x, 0);
      streak.addColorStop(0, "rgba(255,255,255,0.24)");
      streak.addColorStop(0.35, "rgba(255,255,255,0.02)");
      streak.addColorStop(0.7, "rgba(255,255,255,0.16)");
      streak.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = streak;
      ctx.fillRect(Math.min(p0H.x, p00.x), p00.y - wallLift, Math.abs(p0H.x - p00.x), wallLift);
      ctx.restore();
      // Frame inner stroke + mullions
      ctx.strokeStyle = "rgba(255,255,255,0.95)";
      ctx.lineWidth = Math.max(2, 3 * scale);
      ctx.stroke();
      ctx.strokeStyle = "rgba(248,253,251,0.95)";
      ctx.lineWidth = Math.max(2, 3 * scale);
      [1.72, 2.1, 2.48, 2.86, 3.24].forEach((ty) => {
        const pt = iso(0, ty);
        ctx.beginPath();
        ctx.moveTo(pt.x, pt.y - winZ1 * scale);
        ctx.lineTo(pt.x, pt.y - winZ0 * scale);
        ctx.stroke();
      });
      const midLeft = iso(0, 1.35);
      const midLeft2 = iso(0, 3.55);
      ctx.beginPath();
      ctx.moveTo(midLeft.x, midLeft.y - 83 * scale);
      ctx.lineTo(midLeft2.x, midLeft2.y - 83 * scale);
      ctx.stroke();
      // Window sill
      onLeftWall(1.18, 3.72, 37, 44);
      const sillGrad = ctx.createLinearGradient(iso(0, 1.2).x, 0, iso(0, 3.7).x, 0);
      sillGrad.addColorStop(0, "#ffffff");
      sillGrad.addColorStop(1, "#dcebe6");
      ctx.fillStyle = sillGrad;
      ctx.fill();
      ctx.strokeStyle = wall.trim;
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Light beam falling from the window onto the floor
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const beam = ctx.createLinearGradient(p00.x, p00.y - 110 * scale, iso(3.2, 3.8).x, iso(3.2, 3.8).y);
      beam.addColorStop(0, "rgba(255,246,205,0.30)");
      beam.addColorStop(0.6, "rgba(255,246,205,0.10)");
      beam.addColorStop(1, "rgba(255,246,205,0)");
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(p00.x + 8 * scale, p00.y - 118 * scale);
      ctx.lineTo(iso(0, 3.55).x + 8 * scale, iso(0, 3.55).y - 55 * scale);
      ctx.lineTo(iso(3.4, 4.1).x, iso(3.4, 4.1).y);
      ctx.lineTo(iso(2.2, 0.9).x, iso(2.2, 0.9).y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // Small floating shelf with bottles on left wall (above the room)
      onLeftWall(4.15, 5.75, 98, 102);
      ctx.fillStyle = "#f6fbf9";
      ctx.fill();
      ctx.strokeStyle = wall.trim;
      ctx.lineWidth = 1.2;
      ctx.stroke();
      const shelfCols = ["#2dd4bf", "#38bdf8", "#fbbf24", "#f472b6", "#a78bfa"];
      for (let i = 0; i < 5; i++) {
        const ty = 4.28 + i * 0.28;
        const pt = iso(0, ty);
        const bh = (16 + (i % 2) * 6) * scale;
        const bw = 8 * scale;
        rr(ctx, pt.x - bw / 2, pt.y - 102 * scale - bh, bw, bh, 2 * scale);
        ctx.fillStyle = "rgba(240,252,249,0.75)";
        ctx.fill();
        ctx.fillStyle = shelfCols[i];
        ctx.globalAlpha = 0.85;
        rr(ctx, pt.x - bw / 2 + 1.2 * scale, pt.y - 102 * scale - bh * 0.72, bw - 2.4 * scale, bh * 0.66, 1.5 * scale);
        ctx.fill();
        ctx.globalAlpha = 1;
        rr(ctx, pt.x - bw * 0.3, pt.y - 102 * scale - bh - 2.6 * scale, bw * 0.6, 4 * scale, 1.2 * scale);
        ctx.fillStyle = "#e2e8f0";
        ctx.fill();
      }

      // Wall clock near the corner
      const clockPos = iso(0.5, 0.06);
      const clockX = clockPos.x;
      const clockY = clockPos.y - 122 * scale;
      ctx.save();
      ctx.translate(clockX - 2 * scale, clockY);
      ctx.beginPath();
      ctx.arc(1.5 * scale, 2 * scale, 14 * scale, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(15,60,52,0.18)";
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 13.5 * scale, 0, Math.PI * 2);
      const clockFace = ctx.createRadialGradient(-4 * scale, -4 * scale, 1, 0, 0, 14 * scale);
      clockFace.addColorStop(0, "#ffffff");
      clockFace.addColorStop(1, "#e2eeea");
      ctx.fillStyle = clockFace;
      ctx.fill();
      ctx.strokeStyle = wall.trim;
      ctx.lineWidth = Math.max(1.6, 2.6 * scale);
      ctx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 9.6 * scale, Math.sin(a) * 9.6 * scale);
        ctx.lineTo(Math.cos(a) * 11.2 * scale, Math.sin(a) * 11.2 * scale);
        ctx.strokeStyle = i % 3 === 0 ? "rgba(30,60,55,0.75)" : "rgba(100,116,139,0.55)";
        ctx.lineWidth = i % 3 === 0 ? 1.4 : 0.8;
        ctx.stroke();
      }
      const hourA = (((time / 60 + 2) % 12) / 12) * Math.PI * 2;
      const minA = ((time % 60) / 60) * Math.PI * 2;
      ctx.strokeStyle = "#0f2a26";
      ctx.lineCap = "round";
      ctx.lineWidth = Math.max(1.6, 2.2 * scale);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.sin(hourA) * 5.6 * scale, -Math.cos(hourA) * 5.6 * scale);
      ctx.stroke();
      ctx.lineWidth = Math.max(1, 1.5 * scale);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.sin(minA) * 8.2 * scale, -Math.cos(minA) * 8.2 * scale);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 1.8 * scale, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.restore();

      // ── Right wall: scientific DNA poster ───────────────────────────────
      onRightWall(0.9, 2.68, 46, 106);
      ctx.fillStyle = "rgba(15,60,52,0.16)";
      ctx.fill();
      onRightWall(0.96, 2.62, 49, 104);
      const paperGrad = ctx.createLinearGradient(iso(0.96, 0).x, 0, iso(2.62, 0).x, 0);
      paperGrad.addColorStop(0, "#fffdf7");
      paperGrad.addColorStop(1, "#eef6f4");
      ctx.fillStyle = paperGrad;
      ctx.fill();
      ctx.strokeStyle = "#8ab3a8";
      ctx.lineWidth = Math.max(1.4, 2.2 * scale);
      ctx.stroke();
      const posterA = iso(1.1, 0);
      const posterB = iso(2.48, 0);
      // header band
      quadPath(
        ctx,
        { x: posterA.x + 4 * scale, y: posterA.y - 100 * scale },
        { x: posterB.x - 4 * scale, y: posterB.y - 100 * scale },
        { x: posterB.x - 4 * scale, y: posterB.y - 92 * scale },
        { x: posterA.x + 4 * scale, y: posterA.y - 92 * scale },
      );
      ctx.fillStyle = accent;
      ctx.fill();
      // double helix
      ctx.lineCap = "round";
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        for (let i = 0; i <= 24; i++) {
          const t = i / 24;
          const px = posterA.x + (posterB.x - posterA.x) * (0.1 + t * 0.8);
          const py = posterA.y - (56 + Math.sin(t * Math.PI * 5 + k * Math.PI + time * 0.5) * 13) * scale - t * 20 * scale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = k === 0 ? accent : "#f59e0b";
        ctx.lineWidth = Math.max(1.6, 2.6 * scale);
        ctx.stroke();
      }
      ctx.strokeStyle = "rgba(13,148,136,0.4)";
      ctx.lineWidth = Math.max(0.8, 1.3 * scale);
      for (let i = 1; i < 13; i++) {
        const t = i / 13;
        const px = posterA.x + (posterB.x - posterA.x) * (0.1 + t * 0.8);
        const pyBase = posterA.y - (56 + t * 20) * scale;
        const off = Math.sin(t * Math.PI * 5 + time * 0.5) * 13 * scale;
        ctx.beginPath();
        ctx.moveTo(px, pyBase - off);
        ctx.lineTo(px, pyBase + off);
        ctx.stroke();
      }
      // caption lines
      ctx.fillStyle = "rgba(70,100,95,0.35)";
      for (let i = 0; i < 3; i++) {
        const t = 0.2 + i * 0.24;
        const px = posterA.x + (posterB.x - posterA.x) * t;
        ctx.save();
        ctx.translate(px, posterA.y - 38 * scale - t * 20 * scale);
        ctx.transform(1, 0.5, 0, 1, 0, 0);
        ctx.fillRect(0, 0, 15 * scale, 1.8 * scale);
        ctx.restore();
      }
      ctx.lineCap = "butt";

      // ── Right wall: illuminated glass cabinet with glassware ──────────
      onRightWall(4.5, 7.4, 33, 110);
      ctx.fillStyle = "rgba(15,60,52,0.16)";
      ctx.fill();
      onRightWall(4.55, 7.35, 35, 108);
      const cabGrad = ctx.createLinearGradient(iso(4.55, 0).x, iso(4.55, 0).y - 100 * scale, iso(7.35, 0).x, iso(7.35, 0).y - 30 * scale);
      cabGrad.addColorStop(0, "rgba(228,246,243,0.92)");
      cabGrad.addColorStop(0.5, "rgba(190,230,224,0.82)");
      cabGrad.addColorStop(1, "rgba(228,246,243,0.92)");
      ctx.fillStyle = cabGrad;
      ctx.fill();
      ctx.save();
      ctx.clip();
      // warm interior backlight
      const cabLight = ctx.createLinearGradient(0, iso(5.9, 0).y - 100 * scale, 0, iso(5.9, 0).y - 36 * scale);
      cabLight.addColorStop(0, "rgba(255,246,214,0.75)");
      cabLight.addColorStop(1, "rgba(255,246,214,0.05)");
      ctx.fillStyle = cabLight;
      ctx.fillRect(iso(4.5, 0).x, iso(5.5, 0).y - 120 * scale, Math.abs(iso(7.4, 0).x - iso(4.5, 0).x) + 20, 120 * scale);
      ctx.restore();
      ctx.strokeStyle = wall.trim;
      ctx.lineWidth = Math.max(1.6, 2.4 * scale);
      ctx.stroke();
      // shelves
      [58, 82].forEach((z) => {
        onRightWall(4.62, 7.28, z, z + 2.6);
        ctx.fillStyle = "rgba(255,255,255,0.72)";
        ctx.fill();
        onRightWall(4.62, 7.28, z - 1, z);
        ctx.fillStyle = "rgba(30,80,70,0.16)";
        ctx.fill();
      });
      // glassware / bottles
      const cols = ["#2dd4bf", "#38bdf8", "#fbbf24", "#f472b6", "#a78bfa", "#34d399", "#fb923c"];
      for (let i = 0; i < 7; i++) {
        const gx = 4.95 + i * 0.34;
        const pt = iso(gx, 0);
        const base = i % 2 === 0 ? 60 : 84;
        const hh = (15 + (i % 3) * 4) * scale;
        const ww = 8 * scale;
        ctx.save();
        ctx.translate(pt.x - 2 * scale, pt.y - base * scale - (i % 2) * 2.4 * scale);
        rr(ctx, -ww / 2, -hh, ww, hh, 2.5 * scale);
        ctx.fillStyle = "rgba(240,252,250,0.7)";
        ctx.fill();
        const liq = ctx.createLinearGradient(0, -hh, 0, 0);
        liq.addColorStop(0, cols[i % cols.length]);
        liq.addColorStop(1, "rgba(10,40,40,0.45)");
        rr(ctx, -ww / 2 + 1.1 * scale, -hh * 0.75, ww - 2.2 * scale, hh * 0.7, 1.6 * scale);
        ctx.fillStyle = liq;
        ctx.globalAlpha = 0.9;
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(255,255,255,0.62)";
        ctx.fillRect(-ww / 2 + 1.4 * scale, -hh * 0.68, 1.6 * scale, hh * 0.42);
        rr(ctx, -ww * 0.32, -hh - 3.2 * scale, ww * 0.64, 4.4 * scale, 1.4 * scale);
        ctx.fillStyle = "#e2e8f0";
        ctx.fill();
        ctx.restore();
      }
      // glass reflection diagonal
      ctx.save();
      const clipGrad = ctx.createLinearGradient(iso(4.6, 0).x, 0, iso(7.3, 0).x, 0);
      clipGrad.addColorStop(0, "rgba(255,255,255,0.0)");
      clipGrad.addColorStop(0.35, "rgba(255,255,255,0.34)");
      clipGrad.addColorStop(0.42, "rgba(255,255,255,0.05)");
      clipGrad.addColorStop(0.72, "rgba(255,255,255,0.22)");
      clipGrad.addColorStop(0.8, "rgba(255,255,255,0)");
      ctx.restore();
      onRightWall(4.55, 7.35, 35, 108);
      ctx.fillStyle = clipGrad;
      ctx.fill();
      // cabinet frame + handles
      onRightWall(5.9, 6.02, 50, 58);
      ctx.fillStyle = wall.trim;
      ctx.fill();
      onRightWall(5.9, 6.02, 76, 84);
      ctx.fill();

      // ── Floor tiles with glossy shading ────────────────────────────────
      for (let gx = 0; gx < GRID_W; gx++) {
        for (let gy = 0; gy < GRID_H; gy++) {
          const a = iso(gx, gy), b = iso(gx + 1, gy), c = iso(gx + 1, gy + 1), d = iso(gx, gy + 1);
          quadPath(ctx, a, b, c, d);
          const even = (gx + gy) % 2 === 0;
          const isHover = hover && hover.gx === gx && hover.gy === gy;
          const tileGrad = ctx.createLinearGradient(a.x, a.y, c.x, c.y);
          tileGrad.addColorStop(0, even ? floor.a : floor.b);
          tileGrad.addColorStop(1, even ? floor.b : floor.a);
          ctx.fillStyle = tileGrad;
          ctx.fill();
          // soft glossy sheen on some tiles
          if ((gx * 7 + gy * 13) % 5 === 0) {
            ctx.save();
            quadPath(ctx, a, b, c, d);
            ctx.clip();
            const sheen = ctx.createLinearGradient(a.x, a.y, c.x, c.y);
            sheen.addColorStop(0, "rgba(255,255,255,0.34)");
            sheen.addColorStop(0.45, "rgba(255,255,255,0.02)");
            sheen.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = sheen;
            ctx.fillRect(Math.min(a.x, b.x, c.x, d.x), Math.min(a.y, b.y, c.y, d.y), Math.abs(b.x - a.x) + 4, Math.abs(d.y - a.y) + 4);
            ctx.restore();
          }
          if (isHover && !readOnly) {
            quadPath(ctx, a, b, c, d);
            ctx.fillStyle = "rgba(20,184,166,0.20)";
            ctx.fill();
          }
          quadPath(ctx, a, b, c, d);
          ctx.strokeStyle = floor.grout;
          ctx.lineWidth = 0.8;
          ctx.stroke();
          // bevel highlights
          ctx.beginPath();
          ctx.moveTo(d.x, d.y);
          ctx.lineTo(c.x, c.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = "rgba(255,255,255,0.42)";
          ctx.lineWidth = 0.9;
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.strokeStyle = "rgba(10,50,44,0.10)";
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      // Warm sunlight pool on the floor (from the window)
      ctx.save();
      quadPath(ctx, iso(0.9, 2.2), iso(2.3, 0.7), iso(4.4, 2.2), iso(3.0, 4.3));
      const pool = ctx.createLinearGradient(iso(1, 1).x, iso(1, 1).y, iso(4, 4).x, iso(4, 4).y);
      pool.addColorStop(0, "rgba(255,248,214,0.28)");
      pool.addColorStop(1, "rgba(255,248,214,0)");
      ctx.fillStyle = pool;
      ctx.fill();
      ctx.restore();

      // Ambient occlusion where floor meets walls + under front edges
      ctx.save();
      const aoBack = ctx.createLinearGradient(0, p00.y, 0, p00.y + 70 * scale);
      aoBack.addColorStop(0, "rgba(10,50,44,0.22)");
      aoBack.addColorStop(1, "rgba(10,50,44,0)");
      ctx.fillStyle = aoBack;
      quadPath(ctx, p00, p0H, iso(GRID_W, GRID_H), pW0);
      ctx.fill();
      ctx.restore();

      // Accent inlay line around the floor perimeter
      ctx.strokeStyle = "rgba(13,148,136,0.26)";
      ctx.lineWidth = Math.max(2, 3.5 * scale);
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y + 8 * scale);
      ctx.lineTo(p0H.x - 8 * scale, p0H.y - 2 * scale);
      ctx.lineTo(pWH.x, pWH.y - 8 * scale);
      ctx.lineTo(pW0.x + 8 * scale, pW0.y - 2 * scale);
      ctx.closePath();
      ctx.stroke();

      // Baseboard along back walls
      ctx.strokeStyle = "rgba(255,255,255,0.72)";
      ctx.lineWidth = Math.max(2, 3.6 * scale);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(p0H.x, p0H.y);
      ctx.lineTo(p00.x, p00.y);
      ctx.lineTo(pW0.x, pW0.y);
      ctx.stroke();
      ctx.strokeStyle = wall.trim;
      ctx.lineWidth = Math.max(1, 1.5 * scale);
      ctx.beginPath();
      ctx.moveTo(p0H.x, p0H.y + 2.6 * scale);
      ctx.lineTo(p00.x, p00.y + 2.6 * scale);
      ctx.lineTo(pW0.x, pW0.y + 2.6 * scale);
      ctx.stroke();
      ctx.lineCap = "butt";

      // ── Pendant lamps over the room ────────────────────────────────────
      [
        { gx: 2.2, gy: 2.2 },
        { gx: 5.8, gy: 3.6 },
      ].forEach(({ gx, gy }, idx) => {
        const pt = iso(gx, gy);
        const topY = pt.y - (WALL_H + 62) * scale;
        const lampY = pt.y - (WALL_H + 20) * scale + Math.sin(time * 1.2 + idx) * 1.2 * scale;
        ctx.strokeStyle = "rgba(51,65,85,0.55)";
        ctx.lineWidth = Math.max(1, 1.6 * scale);
        ctx.beginPath();
        ctx.moveTo(pt.x, 0);
        ctx.lineTo(pt.x, topY);
        ctx.stroke();
        const cone = ctx.createRadialGradient(pt.x, lampY + 8 * scale, 4 * scale, pt.x, lampY + 8 * scale, 118 * scale);
        cone.addColorStop(0, "rgba(255,236,150,0.42)");
        cone.addColorStop(0.45, "rgba(255,236,150,0.14)");
        cone.addColorStop(1, "rgba(255,236,150,0)");
        ctx.fillStyle = cone;
        ctx.beginPath();
        ctx.moveTo(pt.x, lampY + 6 * scale);
        ctx.lineTo(pt.x - 92 * scale, pt.y + 28 * scale);
        ctx.lineTo(pt.x + 92 * scale, pt.y + 28 * scale);
        ctx.closePath();
        ctx.fill();
        // shade
        const shadeGrad = ctx.createLinearGradient(pt.x - 14 * scale, 0, pt.x + 14 * scale, 0);
        shadeGrad.addColorStop(0, idx === 0 ? "#0b5a54" : "#0e4b63");
        shadeGrad.addColorStop(0.5, idx === 0 ? "#14958a" : "#1d7fa3");
        shadeGrad.addColorStop(1, "#082f2b");
        ctx.beginPath();
        ctx.moveTo(pt.x - 13 * scale, lampY + 13 * scale);
        ctx.lineTo(pt.x - 5 * scale, lampY);
        ctx.lineTo(pt.x + 5 * scale, lampY);
        ctx.lineTo(pt.x + 13 * scale, lampY + 13 * scale);
        ctx.closePath();
        ctx.fillStyle = shadeGrad;
        ctx.fill();
        ctx.strokeStyle = "rgba(255,255,255,0.25)";
        ctx.lineWidth = 1;
        ctx.stroke();
        const bulb = ctx.createRadialGradient(pt.x, lampY + 14 * scale, 0, pt.x, lampY + 14 * scale, 12 * scale);
        bulb.addColorStop(0, "rgba(255,251,220,1)");
        bulb.addColorStop(1, "rgba(255,251,220,0)");
        ctx.fillStyle = bulb;
        ctx.beginPath();
        ctx.arc(pt.x, lampY + 14 * scale, 12 * scale, 0, Math.PI * 2);
        ctx.fill();
      });

      // ── Items ───────────────────────────────────────────────────────────
      const sorted = p.placements
        .slice()
        .sort((a, b2) => a.x + a.y - (b2.x + b2.y) || a.id.localeCompare(b2.id));

      // Selected tile + halo
      const selected = p.placements.find((pl) => pl.id === selectedId);
      if (selected) {
        const a = iso(selected.x, selected.y), b = iso(selected.x + 1, selected.y), c = iso(selected.x + 1, selected.y + 1), d = iso(selected.x, selected.y + 1);
        quadPath(ctx, a, b, c, d);
        ctx.fillStyle = "rgba(20,184,166,0.26)";
        ctx.fill();
        ctx.strokeStyle = "rgba(13,148,136,0.95)";
        ctx.lineWidth = Math.max(2, 2.8 * scale);
        ctx.stroke();
        const center = iso(selected.x + 0.5, selected.y + 0.5);
        const pulse = 0.5 + 0.5 * Math.sin(time * 3.4);
        const sel = ctx.createRadialGradient(center.x, center.y - 6 * scale, 2, center.x, center.y - 6 * scale, 56 * scale);
        sel.addColorStop(0, `rgba(45,212,191,${0.24 + pulse * 0.12})`);
        sel.addColorStop(1, "rgba(45,212,191,0)");
        ctx.fillStyle = sel;
        ctx.beginPath();
        ctx.ellipse(center.x, center.y - 6 * scale, 56 * scale, 46 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drop target while dragging
      if (drag && drag.moved) {
        const a = iso(drag.overX, drag.overY), b = iso(drag.overX + 1, drag.overY), c = iso(drag.overX + 1, drag.overY + 1), d = iso(drag.overX, drag.overY + 1);
        quadPath(ctx, a, b, c, d);
        ctx.fillStyle = drag.valid ? "rgba(16,185,129,0.32)" : "rgba(239,68,68,0.28)";
        ctx.fill();
        ctx.strokeStyle = drag.valid ? "rgba(5,150,105,0.95)" : "rgba(220,38,38,0.95)";
        ctx.lineWidth = Math.max(2, 2.8 * scale);
        ctx.setLineDash([7 * scale, 5 * scale]);
        ctx.stroke();
        ctx.setLineDash([]);
        if (drag.valid) {
          const center = iso(drag.overX + 0.5, drag.overY + 0.5);
          const g = ctx.createRadialGradient(center.x, center.y, 2, center.x, center.y, 62 * scale);
          g.addColorStop(0, "rgba(52,211,153,0.28)");
          g.addColorStop(1, "rgba(52,211,153,0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(center.x, center.y - 4 * scale, 62 * scale, 48 * scale, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const drawOne = (pl: Placement, alpha: number, lift = 0, isDragging = false, isHovered = false, isSelected = false) => {
        const item = itemMap.get(pl.itemId);
        const draw = item?.draw ?? "beaker_250";
        const pt = iso(pl.x + 0.5, pl.y + 0.5);
        ctx.save();
        ctx.globalAlpha = alpha;

        const sprite = spriteImage(draw);
        const sh = SPRITE_H[draw] ?? 86;
        const footW = (sprite ? Math.min(72, sh * 0.72) : 40) * scale;

        // Soft ambient shadow on floor (bigger when lifted)
        const shadowW = footW + lift * 2.6 * scale;
        const shadowH = (16 + lift * 1.2) * scale;
        const shGrad = ctx.createRadialGradient(pt.x, pt.y + 4 * scale, 2, pt.x, pt.y + 4 * scale, shadowW);
        shGrad.addColorStop(0, `rgba(8,32,28,${isDragging ? 0.38 : 0.32})`);
        shGrad.addColorStop(0.55, "rgba(8,32,28,0.16)");
        shGrad.addColorStop(1, "rgba(8,32,28,0)");
        ctx.fillStyle = shGrad;
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y + 4 * scale, shadowW, shadowH, 0, 0, Math.PI * 2);
        ctx.fill();

        // Selected / hover ring
        if ((isHovered || isSelected) && !isDragging && !readOnly) {
          ctx.save();
          ctx.strokeStyle = isSelected ? "rgba(245,158,11,0.85)" : "rgba(13,148,136,0.6)";
          ctx.lineWidth = Math.max(1.6, 2.2 * scale);
          ctx.setLineDash(isSelected ? [6 * scale, 4 * scale] : []);
          ctx.beginPath();
          ctx.ellipse(pt.x, pt.y + 3 * scale, (footW * 0.62 + 8 * scale), 20 * scale, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ctx.translate(pt.x, pt.y - lift * scale);
        const k = scale * (isDragging ? 1.06 : isHovered ? 1.03 : 1);
        if (sprite) {
          const size = sh * k;
          ctx.save();
          // subtle contact bounce on hover
          if (isHovered && !readOnly) ctx.translate(0, -2 * scale);
          if (pl.rotation === 90 || pl.rotation === 180 || pl.rotation === 270) ctx.scale(-1, 1);
          ctx.drawImage(sprite, -size / 2, -size + 8 * k, size, size);
          ctx.restore();
        } else {
          ctx.scale(k, k);
          if (pl.rotation === 180 || pl.rotation === 270) ctx.scale(-1, 1);
          drawEquipment(ctx, draw, time);
        }
        ctx.restore();
      };

      for (const pl of sorted) {
        if (drag && drag.id === pl.id) {
          if (drag.moved) drawOne(pl, 0.25);
          continue;
        }
        drawOne(pl, 1, 0, false, hoverItemId === pl.id, pl.id === selectedId);
      }

      if (drag && drag.moved) {
        const dragItem = p.placements.find((pl) => pl.id === drag.id);
        if (dragItem) drawOne({ ...dragItem, x: drag.overX, y: drag.overY }, drag.valid ? 0.95 : 0.55, 10, true);
      }

      // Hover tooltip with the equipment name
      if (hoverItemId && !drag) {
        const pl = p.placements.find((x) => x.id === hoverItemId);
        const item = pl ? itemMap.get(pl.itemId) : null;
        if (pl && item && !readOnly) {
          const pt = iso(pl.x + 0.5, pl.y + 0.5);
          const label = item.name;
          const hgt = (SPRITE_H[item.draw] ?? 86) * scale;
          ctx.save();
          ctx.font = `700 ${Math.max(11, 12 * scale)}px Vazirmatn, Tahoma, sans-serif`;
          ctx.direction = "rtl";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          const tw = ctx.measureText(label).width + 24;
          const lx = pt.x;
          const ly = pt.y - hgt - 8 * scale;
          rr(ctx, lx - tw / 2, ly - 14, tw, 28, 14);
          const tipGrad = ctx.createLinearGradient(0, ly - 14, 0, ly + 14);
          tipGrad.addColorStop(0, "rgba(8,28,26,0.96)");
          tipGrad.addColorStop(1, "rgba(12,44,40,0.92)");
          ctx.fillStyle = tipGrad;
          ctx.fill();
          ctx.strokeStyle = "rgba(251,191,36,0.45)";
          ctx.lineWidth = 1;
          ctx.stroke();
          ctx.fillStyle = "#fef8e7";
          ctx.fillText(label, lx, ly + 0.5);
          ctx.restore();
        }
      }

      // Ambient dust motes drifting in the lamp light
      for (let i = 0; i < 18; i++) {
        const seed = i * 137.5;
        const px = cx + Math.sin(seed + time * 0.22 + i) * (w * 0.36);
        const py = h * 0.26 + Math.cos(seed * 1.7 + time * 0.3) * (h * 0.24);
        const a = 0.12 + 0.10 * Math.sin(time * 0.8 + i);
        ctx.beginPath();
        ctx.arc(px, py, 1.2 + (i % 3) * 0.55, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,252,235,${Math.max(0, a)})`;
        ctx.fill();
      }

      // Soft cinematic vignette
      const vig = ctx.createRadialGradient(cx, h * 0.48, Math.min(w, h) * 0.34, cx, h * 0.5, Math.max(w, h) * 0.72);
      vig.addColorStop(0, "rgba(6,30,26,0)");
      vig.addColorStop(1, "rgba(6,30,26,0.26)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const pointerPos = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const hitTest = (px: number, py: number) => {
    const { placements: current } = propsRef.current;
    const v = view();
    const sorted = current.slice().sort((a, b) => b.x + b.y - (a.x + a.y));
    for (const pl of sorted) {
      const pt = iso(pl.x + 0.5, pl.y + 0.5);
      const halfW = 44 * v.scale;
      const top = pt.y - 102 * v.scale;
      const bottom = pt.y + 18 * v.scale;
      if (px >= pt.x - halfW && px <= pt.x + halfW && py >= top && py <= bottom) return pl;
    }
    return null;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (readOnly) return;
    const { x, y } = pointerPos(e);
    const hit = hitTest(x, y);
    if (hit) {
      onSelect?.(hit.id);
      const pt = iso(hit.x + 0.5, hit.y + 0.5);
      dragRef.current = {
        id: hit.id,
        offX: x - pt.x,
        offY: y - pt.y,
        overX: hit.x,
        overY: hit.y,
        valid: true,
        moved: false,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      e.currentTarget.style.cursor = "grabbing";
      e.preventDefault();
    } else {
      onSelect?.(null);
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const { x, y } = pointerPos(e);
    const c = toGrid(x, y);
    hoverRef.current = c.gx >= 0 && c.gx < GRID_W && c.gy >= 0 && c.gy < GRID_H ? { gx: c.gx, gy: c.gy } : null;
    if (readOnly) {
      hoverItemRef.current = null;
      return;
    }
    const drag = dragRef.current;
    if (drag) {
      hoverItemRef.current = null;
      const baseX = x - drag.offX;
      const baseY = y - drag.offY;
      const target = toGrid(baseX, baseY);
      const overX = Math.max(0, Math.min(GRID_W - 1, target.gx));
      const overY = Math.max(0, Math.min(GRID_H - 1, target.gy));
      const occupiedByOther = propsRef.current.placements.some(
        (pl) => pl.id !== drag.id && pl.x === overX && pl.y === overY,
      );
      const inside = target.gx >= 0 && target.gx < GRID_W && target.gy >= 0 && target.gy < GRID_H;
      drag.moved = true;
      drag.overX = overX;
      drag.overY = overY;
      drag.valid = inside && !occupiedByOther;
      e.currentTarget.style.cursor = "grabbing";
    } else {
      const hit = hitTest(x, y);
      hoverItemRef.current = hit?.id ?? null;
      e.currentTarget.style.cursor = hit ? "grab" : "default";
    }
  };

  const endDrag = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (drag) {
      const original = propsRef.current.placements.find((pl) => pl.id === drag.id);
      if (drag.moved && original && drag.valid && (drag.overX !== original.x || drag.overY !== original.y)) {
        onMove?.(drag.id, drag.overX, drag.overY);
      }
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
      e.currentTarget.style.cursor = "default";
    }
  };

  return (
    <div ref={wrapRef} className={className ?? "relative h-[360px] w-full sm:h-[480px] xl:h-[560px]"}>
      <canvas
        ref={canvasRef}
        className="block size-full select-none"
        style={{ touchAction: readOnly ? "auto" : "none" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={() => {
          hoverRef.current = null;
          hoverItemRef.current = null;
          if (dragRef.current && !dragRef.current.moved) {
            dragRef.current = null;
          }
        }}
        aria-label="آزمایشگاه ایزومتریک GENOVA LAB"
      />
    </div>
  );
}
