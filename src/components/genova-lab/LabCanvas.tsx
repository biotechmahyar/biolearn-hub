import { useEffect, useRef, type PointerEvent as ReactPointerEvent } from "react";
import { drawEquipment } from "@/lib/genova-lab/art";
import type { LabItem, Placement } from "@/lib/genova-lab/types";

const GRID_W = 8;
const GRID_H = 6;
const TILE_X = 46;
const TILE_Y = 23;
const WALL_H = 130;

type Palette = {
  wallLeft: string;
  wallRight: string;
  wallTrim: string;
  floorA: string;
  floorB: string;
  floorEdge: string;
  slab: string;
  accent: string;
  glow: string;
};

const WALLS: Record<string, { left: string; right: string; trim: string; floorA: string; floorB: string; edge: string; slab: string }> = {
  mint: { left: "#cdebe2", right: "#eaf8f3", trim: "#95cdbf", floorA: "#d9f0e9", floorB: "#c7e7de", edge: "#8dc5b6", slab: "#6ea99a" },
  navy: { left: "#1b2a40", right: "#263a55", trim: "#3b5375", floorA: "#dbe7f3", floorB: "#c9d9ea", edge: "#8da5bd", slab: "#5b738e" },
  ivory: { left: "#eadcc5", right: "#f8f1e4", trim: "#cdb996", floorA: "#f3e9d8", floorB: "#e7d8c0", edge: "#c7b08c", slab: "#a68c68" },
  lavender: { left: "#ded7f4", right: "#f1eefb", trim: "#b9abdf", floorA: "#eae5fa", floorB: "#dbd3f3", edge: "#a394cf", slab: "#8878b5" },
};

const FLOORS: Record<string, { a: string; b: string; edge: string }> = {
  teal: { a: "#dcf3ec", b: "#c9e9e0", edge: "#93cbbb" },
  sand: { a: "#f5e9d5", b: "#ead9be", edge: "#ccb38e" },
  slate: { a: "#e7edf4", b: "#d4dee9", edge: "#9fb0c2" },
  violet: { a: "#eee9fc", b: "#dfd6f6", edge: "#aa99d6" },
};

function paletteFor(wallTheme: string, floorTheme: string, roomAccent: string): Palette {
  const wall = WALLS[wallTheme] ?? WALLS.mint;
  const floor = FLOORS[floorTheme] ?? FLOORS.teal;
  return {
    wallLeft: wall.left,
    wallRight: wall.right,
    wallTrim: wall.trim,
    floorA: floor.a,
    floorB: floor.b,
    floorEdge: floor.edge,
    slab: wall.slab,
    accent: roomAccent,
    glow: roomAccent,
  };
}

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

  function view() {
    const { w, h } = sizeRef.current;
    const scale = Math.min(w / 700, h / 470);
    const cx = w / 2;
    const oy = h / 2 - 105 * scale;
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
    const gx = Math.floor((dx + dy) / 2);
    const gy = Math.floor((dy - dx) / 2);
    return { gx, gy };
  }

  // Keep the canvas backing store sharp and sized to its container.
  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(280, Math.round(rect.height));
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

  // Animation / render loop.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;
    let start = performance.now();

    const draw = (now: number) => {
      const time = (now - start) / 1000;
      const p = propsRef.current;
      const v = view();
      const { w, h, scale, cx, oy, dpr } = v;
      const palette = paletteFor(p.wallTheme, p.floorTheme, p.roomAccent);
      const selectedId = p.selectedId;
      const drag = dragRef.current;
      const hover = hoverRef.current;
      const itemMap = new Map(p.items.map((item) => [item.id, item]));

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Soft room glow behind the lab.
      const bg = ctx.createRadialGradient(cx, h * 0.42, 20, cx, h * 0.42, Math.max(w, h) * 0.62);
      bg.addColorStop(0, "rgba(20,184,166,0.12)");
      bg.addColorStop(0.55, "rgba(56,189,248,0.05)");
      bg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Wall geometry helpers
      const wallLift = WALL_H * scale;
      const p00 = iso(0, 0);
      const p0H = iso(0, GRID_H);
      const pW0 = iso(GRID_W, 0);
      const pWH = iso(GRID_W, GRID_H);

      // Floor slab thickness (front edges).
      const slab = 11 * scale;
      ctx.beginPath();
      ctx.moveTo(p0H.x, p0H.y);
      ctx.lineTo(pWH.x, pWH.y);
      ctx.lineTo(pWH.x, pWH.y + slab);
      ctx.lineTo(p0H.x, p0H.y + slab);
      ctx.closePath();
      ctx.fillStyle = palette.slab;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(pW0.x, pW0.y);
      ctx.lineTo(pWH.x, pWH.y);
      ctx.lineTo(pWH.x, pWH.y + slab);
      ctx.lineTo(pW0.x, pW0.y + slab);
      ctx.closePath();
      ctx.fillStyle = palette.slab;
      ctx.fill();

      // Back walls.
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y - wallLift);
      ctx.lineTo(p0H.x, p0H.y - wallLift);
      ctx.lineTo(p0H.x, p0H.y);
      ctx.lineTo(p00.x, p00.y);
      ctx.closePath();
      ctx.fillStyle = palette.wallLeft;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(p00.x, p00.y - wallLift);
      ctx.lineTo(pW0.x, pW0.y - wallLift);
      ctx.lineTo(pW0.x, pW0.y);
      ctx.lineTo(p00.x, p00.y);
      ctx.closePath();
      ctx.fillStyle = palette.wallRight;
      ctx.fill();

      // Wall top trim.
      ctx.strokeStyle = palette.wallTrim;
      ctx.lineWidth = Math.max(2, 4 * scale);
      ctx.beginPath();
      ctx.moveTo(p0H.x, p0H.y - wallLift);
      ctx.lineTo(p00.x, p00.y - wallLift);
      ctx.lineTo(pW0.x, pW0.y - wallLift);
      ctx.stroke();

      // Wall panel lines / windows.
      // Left wall window (runs along y on x=0).
      const quad = (fn: (a: number, b: number) => { x: number; y: number }) => {
        const a = fn(0, 0), b = fn(1, 0), c = fn(1, 1), d = fn(0, 1);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.closePath();
      };
      const onLeftWall = (ty0: number, ty1: number, z0: number, z1: number) =>
        quad((u, vv) => {
          const gy = ty0 + (ty1 - ty0) * vv;
          const pt = iso(0, gy);
          return { x: pt.x + u * 10 * scale, y: pt.y - (z0 + (z1 - z0) * u) * scale };
        });
      const onRightWall = (tx0: number, tx1: number, z0: number, z1: number) =>
        quad((u, vv) => {
          const gx = tx0 + (tx1 - tx0) * vv;
          const pt = iso(gx, 0);
          return { x: pt.x - u * 10 * scale, y: pt.y - (z0 + (z1 - z0) * u) * scale };
        });

      // Left wall window with night-sky gradient.
      onLeftWall(1.5, 3.4, 48, 112);
      const winGrad = ctx.createLinearGradient(p0H.x, p0H.y - wallLift, p00.x, p00.y);
      winGrad.addColorStop(0, "#0ea5e9");
      winGrad.addColorStop(0.55, "#38bdf8");
      winGrad.addColorStop(1, "#bae6fd");
      ctx.fillStyle = winGrad;
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.85)";
      ctx.lineWidth = Math.max(1.5, 2.5 * scale);
      ctx.stroke();
      // window mullion
      onLeftWall(2.45, 2.52, 48, 112);
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.fill();
      // little clouds
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      [-0.1, 0.1].forEach((dy, idx) => {
        const pt = iso(0, 2.35 + dy);
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y - (70 + idx * 9) * scale, 17 * scale, 5 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // Right wall glass cabinet with glassware.
      onRightWall(4.7, 7.2, 20, 92);
      ctx.fillStyle = "rgba(255,255,255,0.34)";
      ctx.fill();
      ctx.strokeStyle = palette.wallTrim;
      ctx.lineWidth = Math.max(1.2, 2 * scale);
      ctx.stroke();
      onRightWall(4.7, 7.2, 56, 59);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.fill();
      [5.05, 5.5, 6.05, 6.55, 6.95].forEach((gx, i) => {
        const pt = iso(gx, 0);
        const cols = ["#2dd4bf", "#38bdf8", "#fbbf24", "#f472b6", "#a78bfa"];
        ctx.fillStyle = cols[i % cols.length];
        ctx.globalAlpha = 0.8;
        ctx.fillRect(pt.x - 7 * scale, pt.y - 52 * scale, 9 * scale, 20 * scale + (i % 2) * 8 * scale);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        ctx.fillRect(pt.x - 6 * scale, pt.y - 52 * scale, 2.4 * scale, 20 * scale + (i % 2) * 8 * scale);
      });
      // wall poster on right wall
      onRightWall(1.0, 2.6, 46, 96);
      ctx.fillStyle = "rgba(255,255,255,0.72)";
      ctx.fill();
      ctx.strokeStyle = palette.wallTrim;
      ctx.lineWidth = Math.max(1, 1.8 * scale);
      ctx.stroke();
      // tiny DNA on poster
      const posterA = iso(1.25, 0, );
      const posterB = iso(2.35, 0);
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = Math.max(1.2, 2 * scale);
      for (let k = 0; k < 2; k++) {
        ctx.beginPath();
        for (let i = 0; i <= 12; i++) {
          const t = i / 12;
          const px = posterA.x + (posterB.x - posterA.x) * t;
          const py = posterA.y - (70 + Math.sin(t * Math.PI * 3 + k * Math.PI) * 12) * scale;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }

      // Floor tiles.
      for (let gx = 0; gx < GRID_W; gx++) {
        for (let gy = 0; gy < GRID_H; gy++) {
          const a = iso(gx, gy), b = iso(gx + 1, gy), c = iso(gx + 1, gy + 1), d = iso(gx, gy + 1);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.lineTo(c.x, c.y);
          ctx.lineTo(d.x, d.y);
          ctx.closePath();
          const even = (gx + gy) % 2 === 0;
          const isHover = hover && hover.gx === gx && hover.gy === gy;
          ctx.fillStyle = isHover ? "rgba(20,184,166,0.10)" : even ? palette.floorA : palette.floorB;
          ctx.fill();
          ctx.strokeStyle = "rgba(15,23,42,0.07)";
          ctx.lineWidth = 0.8;
          ctx.stroke();
          // small corner accent every four tiles
          if (gx % 4 === 0 && gy % 2 === 0) {
            ctx.beginPath();
            ctx.arc(a.x + (c.x - a.x) * 0.5, a.y + (c.y - a.y) * 0.5, 2.2 * scale, 0, Math.PI * 2);
            ctx.fillStyle = "rgba(255,255,255,0.5)";
            ctx.fill();
          }
        }
      }

      // Baseboard lines at floor/wall meeting.
      ctx.strokeStyle = palette.wallTrim;
      ctx.lineWidth = Math.max(1.5, 3 * scale);
      ctx.beginPath();
      ctx.moveTo(p0H.x, p0H.y);
      ctx.lineTo(p00.x, p00.y);
      ctx.lineTo(pW0.x, pW0.y);
      ctx.stroke();

      const sorted = p.placements
        .slice()
        .sort((a, b2) => a.x + a.y - (b2.x + b2.y) || a.id.localeCompare(b2.id));

      const occupied = new Set(p.placements.map((pl) => `${pl.x}:${pl.y}`));

      // Selected tile highlight.
      const selected = p.placements.find((pl) => pl.id === selectedId);
      if (selected) {
        const a = iso(selected.x, selected.y), b = iso(selected.x + 1, selected.y), c = iso(selected.x + 1, selected.y + 1), d = iso(selected.x, selected.y + 1);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.closePath();
        ctx.fillStyle = "rgba(20,184,166,0.24)";
        ctx.fill();
        ctx.strokeStyle = "rgba(13,148,136,0.9)";
        ctx.lineWidth = Math.max(1.6, 2.4 * scale);
        ctx.stroke();
      }

      // Drop target highlight while dragging.
      if (drag) {
        const a = iso(drag.overX, drag.overY), b = iso(drag.overX + 1, drag.overY), c = iso(drag.overX + 1, drag.overY + 1), d = iso(drag.overX, drag.overY + 1);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(c.x, c.y);
        ctx.lineTo(d.x, d.y);
        ctx.closePath();
        ctx.fillStyle = drag.valid ? "rgba(16,185,129,0.32)" : "rgba(239,68,68,0.28)";
        ctx.fill();
        ctx.strokeStyle = drag.valid ? "rgba(5,150,105,0.95)" : "rgba(220,38,38,0.95)";
        ctx.lineWidth = Math.max(1.6, 2.4 * scale);
        ctx.stroke();
      }

      const drawOne = (pl: Placement, alpha: number, lift = 0) => {
        const item = itemMap.get(pl.itemId);
        const pt = iso(pl.x + 0.5, pl.y + 0.5);
        ctx.save();
        ctx.globalAlpha = alpha;
        // shadow on the tile
        ctx.beginPath();
        ctx.ellipse(pt.x, pt.y + 2 * scale, 35 * scale, 15 * scale, 0, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(15,23,42,0.16)";
        ctx.fill();
        ctx.translate(pt.x, pt.y - lift * scale);
        ctx.scale(scale, scale);
        if (pl.rotation === 180) ctx.scale(-1, 1);
        drawEquipment(ctx, item?.draw ?? "beaker_250", time);
        // facing marker for rotations other than the default
        if (pl.rotation !== 0) {
          ctx.save();
          ctx.scale(scale > 0 ? 1 : 1, 1);
          ctx.rotate((pl.rotation * Math.PI) / 180);
          ctx.beginPath();
          ctx.moveTo(0, 20);
          ctx.lineTo(-5, 26);
          ctx.lineTo(5, 26);
          ctx.closePath();
          ctx.fillStyle = "rgba(45,212,191,0.95)";
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      };

      for (const pl of sorted) {
        if (drag && drag.id === pl.id) {
          if (drag.moved) drawOne(pl, 0.28);
          continue;
        }
        drawOne(pl, 1);
      }

      if (drag && drag.moved) {
        const dragged = p.placements.find((pl) => pl.id === drag.id);
        if (dragged) {
          drawOne({ ...dragged, x: drag.overX, y: drag.overY }, drag.valid ? 0.92 : 0.5, 6);
        }
      }

      // Subtle floating dust particles for life.
      for (let i = 0; i < 14; i++) {
        const seed = i * 137.5;
        const px = cx + Math.sin(seed + time * 0.25) * (w * 0.38);
        const py = h * 0.28 + Math.cos(seed * 1.7 + time * 0.32) * (h * 0.25) - 40;
        const alpha = 0.08 + 0.06 * Math.sin(time * 0.8 + i);
        ctx.beginPath();
        ctx.arc(px, py, 1.4 + (i % 3) * 0.5, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${Math.max(0, alpha)})`;
        ctx.fill();
      }

      void occupied;
      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      void start;
    };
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
      const top = pt.y - 92 * v.scale;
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
    if (readOnly) {
      const { x, y } = pointerPos(e);
      const c = toGrid(x, y);
      hoverRef.current = c.gx >= 0 && c.gx < GRID_W && c.gy >= 0 && c.gy < GRID_H ? { gx: c.gx, gy: c.gy } : null;
      return;
    }
    const { x, y } = pointerPos(e);
    const c = toGrid(x, y);
    hoverRef.current = c.gx >= 0 && c.gx < GRID_W && c.gy >= 0 && c.gy < GRID_H ? { gx: c.gx, gy: c.gy } : null;
    const drag = dragRef.current;
    if (drag) {
      const baseX = x - drag.offX;
      const baseY = y - drag.offY;
      const target = toGrid(baseX, baseY);
      const overX = Math.max(0, Math.min(GRID_W - 1, target.gx));
      const overY = Math.max(0, Math.min(GRID_H - 1, target.gy));
      const occupiedByOther = propsRef.current.placements.some(
        (pl) => pl.id !== drag.id && pl.x === overX && pl.y === overY,
      );
      const inside = target.gx >= 0 && target.gx < GRID_W && target.gy >= 0 && target.gy < GRID_H;
      if (overX !== drag.overX || overY !== drag.overY || inside !== drag.valid) {
        drag.moved = true;
      } else {
        drag.moved = true;
      }
      drag.overX = overX;
      drag.overY = overY;
      drag.valid = inside && !occupiedByOther;
      e.currentTarget.style.cursor = "grabbing";
    } else {
      e.currentTarget.style.cursor = hitTest(x, y) ? "grab" : "default";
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
          if (dragRef.current && !dragRef.current.moved) {
            dragRef.current = null;
          }
        }}
        aria-label="آزمایشگاه ایزومتریک GENOVA LAB"
      />
    </div>
  );
}
