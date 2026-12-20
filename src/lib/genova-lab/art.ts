/**
 * Procedural isometric equipment art for GENOVA LAB.
 * Every item is drawn on a 2D canvas with one consistent camera, light
 * direction and palette, so no external sprite assets are needed.
 */
type C = CanvasRenderingContext2D;

const U = { x: 31, y: 15.5 };
const V = { x: -31, y: 15.5 };

function poly(c: C, pts: [number, number][], fill: string, stroke?: string, lineWidth = 1) {
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.stroke();
  }
}

function rr(c: C, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, lw = 1) {
  const radius = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  c.beginPath();
  c.moveTo(x + radius, y);
  c.lineTo(x + w - radius, y);
  c.quadraticCurveTo(x + w, y, x + w, y + radius);
  c.lineTo(x + w, y + h - radius);
  c.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  c.lineTo(x + radius, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - radius);
  c.lineTo(x, y + radius);
  c.quadraticCurveTo(x, y, x + radius, y);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

function ellipse(c: C, x: number, y: number, rx: number, ry: number, fill: string, stroke?: string, lw = 1) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

type PrismColors = { top: string; right: string; left: string; stroke?: string };

/** Blend a hex colour toward white (t > 0) or black (t < 0). Other strings pass through. */
function shade(color: string, t: number): string {
  const c = color.trim();
  if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c)) return color;
  const full = c.length === 4 ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c;
  const num = parseInt(full.slice(1), 16);
  const ch = [(num >> 16) & 255, (num >> 8) & 255, num & 255].map((v) =>
    Math.round(t >= 0 ? v + (255 - v) * t : v * (1 + t)),
  );
  return `rgb(${ch[0]},${ch[1]},${ch[2]})`;
}

function gradPoly(
  c: C,
  pts: [number, number][],
  from: string,
  to: string,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stroke?: string,
  lineWidth = 0.8,
) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, from);
  g.addColorStop(1, to);
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fillStyle = g;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lineWidth;
    c.stroke();
  }
}

function prism(c: C, cx: number, baseY: number, sx: number, sy: number, h: number, colors: PrismColors) {
  const p = (a: number, b: number, z: number): [number, number] => [
    cx + a * U.x + b * V.x,
    baseY + a * U.y + b * V.y - z,
  ];
  const a0 = -sx / 2, a1 = sx / 2, b0 = -sy / 2, b1 = sy / 2;
  const A0 = p(a0, b0, 0), B0 = p(a1, b0, 0), C0 = p(a1, b1, 0), D0 = p(a0, b1, 0);
  const Ah = p(a0, b0, h), Bh = p(a1, b0, h), Ch = p(a1, b1, h), Dh = p(a0, b1, h);
  const stroke = colors.stroke ?? "rgba(15,23,42,0.18)";
  // Right face (mid shade) with top-light to bottom-shade gradient.
  gradPoly(c, [B0, C0, Ch, Bh], shade(colors.right, 0.10), shade(colors.right, -0.16), Bh[0], Bh[1], B0[0], B0[1], stroke);
  // Left face (dark shade) catches a soft bounce light at the bottom.
  gradPoly(c, [D0, C0, Ch, Dh], shade(colors.left, 0.06), shade(colors.left, -0.22), Dh[0], Dh[1], D0[0], D0[1], stroke);
  // Top face (lightest) with a specular sweep.
  const topMid = p(0, 0, h);
  gradPoly(c, [Ah, Bh, Ch, Dh], shade(colors.top, 0.22), shade(colors.top, -0.04), topMid[0] - sx * 14, topMid[1] - sy * 12, topMid[0] + sx * 12, topMid[1] + sy * 10, stroke);
  // Soft rim highlight along the front vertical edge.
  c.strokeStyle = "rgba(255,255,255,0.28)";
  c.lineWidth = 0.8;
  c.beginPath();
  c.moveTo(Ch[0], Ch[1]);
  c.lineTo(C0[0], C0[1]);
  c.stroke();
}

function tube(c: C, x: number, yBottom: number, height: number, width: number, liquid: string, fillLevel = 0.62) {
  rr(c, x - width / 2, yBottom - height, width, height, width * 0.42, "rgba(224,242,254,0.55)", "rgba(148,163,184,0.75)", 0.8);
  const lh = height * fillLevel;
  rr(c, x - width / 2 + 1.2, yBottom - lh, width - 2.4, lh - width * 0.2, width * 0.36, liquid);
  ellipse(c, x, yBottom - height, width / 2, width * 0.22, "rgba(240,249,255,0.45)", "rgba(148,163,184,0.8)", 0.8);
  rr(c, x - width * 0.42, yBottom - height * 0.72, width * 0.22, height * 0.34, 3, "rgba(255,255,255,0.45)");
}

function glow(c: C, x: number, y: number, r: number, color: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.save();
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function screen(c: C, x: number, y: number, w: number, h: number, bg = "#0f172a") {
  rr(c, x, y, w, h, 3, bg, "rgba(226,232,240,0.75)", 1.2);
}

function drawMonitorContent(c: C, x: number, y: number, w: number, h: number, time: number, variant = 0) {
  c.save();
  c.beginPath();
  c.rect(x + 2, y + 2, w - 4, h - 4);
  c.clip();
  if (variant === 0) {
    c.strokeStyle = "#2dd4bf";
    c.lineWidth = 1.4;
    c.beginPath();
    for (let i = 0; i <= 20; i++) {
      const px = x + 4 + ((w - 8) * i) / 20;
      const py = y + h / 2 + Math.sin(i * 0.55 + time * 1.5) * (h * 0.24);
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.stroke();
    c.fillStyle = "rgba(56,189,248,0.25)";
    c.fillRect(x + 4, y + 4, (w - 8) * 0.38, 3);
  } else {
    // DNA-like double helix on the molecular workstation
    c.strokeStyle = "#38bdf8";
    c.lineWidth = 1.3;
    for (let k = 0; k < 2; k++) {
      c.beginPath();
      for (let i = 0; i <= 16; i++) {
        const px = x + 4 + ((w - 8) * i) / 16;
        const py = y + h / 2 + Math.sin(i * 0.6 + time * 1.1 + k * Math.PI) * (h * 0.28);
        if (i === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.stroke();
    }
    c.strokeStyle = "rgba(167,243,208,0.7)";
    c.lineWidth = 1;
    for (let i = 1; i < 7; i++) {
      const px1 = x + 4 + ((w - 8) * i) / 7;
      const py1 = y + h / 2 + Math.sin(i * 1.37 + time * 1.1) * (h * 0.28);
      const py2 = y + h / 2 - Math.sin(i * 1.37 + time * 1.1) * (h * 0.28);
      c.beginPath();
      c.moveTo(px1, py1);
      c.lineTo(px1, py2);
      c.stroke();
    }
  }
  c.restore();
}

/** Draw one equipment item with its base centre at local (0, 0). */
export function drawEquipment(c: C, type: string, time: number) {
  const pulse = 0.55 + 0.45 * Math.sin(time * 2.4);
  switch (type) {
    case "microscope": {
      prism(c, 0, 0, 1.15, 0.85, 6, { top: "#f1f5f9", right: "#cbd5e1", left: "#94a3b8" });
      // light glow on base
      glow(c, -6, -4, 14, "#7dd3fc", 0.25 + pulse * 0.3);
      ellipse(c, -6, -6, 7, 3.2, "#38bdf8", "rgba(224,242,254,0.7)", 0.8);
      // arm
      rr(c, 13, -50, 9, 45, 4, "#64748b", "#475569", 1);
      rr(c, 8, -56, 15, 16, 5, "#e2e8f0", "#94a3b8", 1);
      // tube
      c.save();
      c.translate(-2, -38);
      c.rotate(-0.24);
      rr(c, -5, -27, 10, 29, 3, "#f8fafc", "#94a3b8", 1);
      rr(c, -3.6, -36, 7.2, 12, 2.5, "#1e293b", "#0f172a", 1);
      rr(c, -3, -31, 6, 3, 1, "#38bdf8");
      c.restore();
      // stage
      prism(c, 0, -22, 0.95, 0.62, 3, { top: "#334155", right: "#1e293b", left: "#0f172a" });
      rr(c, -4, -28, 8, 6, 2, ["#f59e0b", "#ef4444", "#fbbf24"][Math.floor(time * 0.7) % 3], "#475569", 0.8);
      rr(c, -1, -24, 2, 5, 1, "#cbd5e1");
      break;
    }
    case "beaker_250": {
      c.beginPath();
      c.moveTo(-25, -42);
      c.lineTo(25, -42);
      c.lineTo(21, -4);
      c.quadraticCurveTo(20, 1, 14, 1);
      c.lineTo(-14, 1);
      c.quadraticCurveTo(-20, 1, -21, -4);
      c.closePath();
      c.fillStyle = "rgba(224,242,254,0.5)";
      c.fill();
      c.strokeStyle = "rgba(186,230,253,0.95)";
      c.lineWidth = 1.4;
      c.stroke();
      // liquid
      c.beginPath();
      c.moveTo(-22, -24);
      c.lineTo(22, -24);
      c.lineTo(20, -4);
      c.quadraticCurveTo(19, -1, 13, -1);
      c.lineTo(-13, -1);
      c.quadraticCurveTo(-19, -1, -20, -4);
      c.closePath();
      c.fillStyle = "rgba(45,212,191,0.68)";
      c.fill();
      ellipse(c, 0, -24, 22, 5, "rgba(153,246,228,0.65)");
      ellipse(c, 0, -42, 25, 6.2, "rgba(240,249,255,0.35)", "rgba(186,230,253,0.95)", 1.3);
      // ticks + bubbles
      for (let i = 0; i < 4; i++) rr(c, -18, -37 + i * 8, 7, 1, 0.5, "rgba(255,255,255,0.7)");
      for (let i = 0; i < 3; i++) {
        const by = -8 - ((time * 8 + i * 9) % 14);
        ellipse(c, -8 + i * 7, by, 1.8, 1.8, "rgba(255,255,255,0.7)");
      }
      break;
    }
    case "test_tube_rack": {
      prism(c, 0, 0, 1.3, 0.75, 5, { top: "#d6b28a", right: "#b08962", left: "#8b6848" });
      rr(c, -26, -20, 52, 6, 2, "#c39a70", "#8b6848", 0.9);
      const colors = ["#f87171", "#38bdf8", "#fbbf24", "#34d399"];
      [-18, -6, 6, 18].forEach((tx, i) => {
        tube(c, tx, 0, 35 + (i % 2) * 4, 8, colors[i], 0.55 + (i % 2) * 0.2);
      });
      rr(c, -27, -23, 54, 4, 2, "#a97e57", "#7c5a3d", 0.8);
      break;
    }
    case "petri_dish": {
      ellipse(c, 0, -4, 30, 15.5, "rgba(148,163,184,0.25)");
      ellipse(c, 0, -6, 29, 14.5, "rgba(224,242,254,0.52)", "rgba(186,230,253,0.9)", 1.2);
      ellipse(c, 0, -8, 25, 12, "rgba(254,240,138,0.55)", "rgba(202,138,4,0.45)", 0.8);
      const colonies: [number, number, number, string][] = [
        [-12, -9, 3.6, "#f472b6"], [2, -12, 4.2, "#fbbf24"], [12, -7, 3, "#34d399"],
        [-4, -4, 2.8, "#60a5fa"], [9, -3, 2.4, "#f87171"], [-15, -3, 2, "#a78bfa"], [3, -1, 2, "#f59e0b"],
      ];
      for (const [x, y, r, col] of colonies) {
        ellipse(c, x, y, r, r * 0.7, col);
        ellipse(c, x - r * 0.25, y - r * 0.2, r * 0.35, r * 0.25, "rgba(255,255,255,0.55)");
      }
      ellipse(c, 0, -10, 29, 14.5, "rgba(240,249,255,0.12)", "rgba(224,242,254,0.75)", 1);
      break;
    }
    case "pipette_basic": {
      prism(c, 0, 0, 0.95, 0.75, 6, { top: "#e2e8f0", right: "#cbd5e1", left: "#94a3b8" });
      rr(c, 4, -58, 7, 52, 3, "#475569", "#334155", 1);
      rr(c, 1.5, -76, 12, 20, 5, "#0ea5e9", "#0369a1", 1);
      rr(c, 3.5, -88, 8, 14, 4, "#f59e0b", "#b45309", 1);
      rr(c, 5.8, -52, 4.2, 13, 1.5, "#38bdf8", "#0369a1", 0.7);
      // tip
      c.beginPath();
      c.moveTo(3, -8);
      c.lineTo(12, -8);
      c.lineTo(9, 4);
      c.closePath();
      c.fillStyle = "rgba(224,242,254,0.8)";
      c.fill();
      c.strokeStyle = "rgba(148,163,184,0.9)";
      c.lineWidth = 1;
      c.stroke();
      rr(c, -16, -26, 9, 18, 3, "#e0f2fe", "rgba(148,163,184,0.8)", 0.8);
      break;
    }
    case "erlenmeyer_flask": {
      c.beginPath();
      c.moveTo(-7, -48);
      c.lineTo(7, -48);
      c.lineTo(8, -35);
      c.lineTo(27, -4);
      c.quadraticCurveTo(30, 2, 22, 2);
      c.lineTo(-22, 2);
      c.quadraticCurveTo(-30, 2, -27, -4);
      c.lineTo(-8, -35);
      c.closePath();
      c.fillStyle = "rgba(224,242,254,0.48)";
      c.fill();
      c.strokeStyle = "rgba(186,230,253,0.95)";
      c.lineWidth = 1.4;
      c.stroke();
      c.beginPath();
      c.moveTo(-10, -22);
      c.lineTo(10, -22);
      c.lineTo(27, -4);
      c.quadraticCurveTo(30, 2, 22, 2);
      c.lineTo(-22, 2);
      c.quadraticCurveTo(-30, 2, -27, -4);
      c.closePath();
      c.fillStyle = "rgba(129,140,248,0.62)";
      c.fill();
      ellipse(c, 0, -22, 10, 2.6, "rgba(199,210,254,0.6)");
      ellipse(c, 0, -48, 8, 2.2, "rgba(240,249,255,0.4)", "rgba(186,230,253,0.95)", 1.1);
      rr(c, -13, -12, 2, 10, 1, "rgba(255,255,255,0.55)");
      break;
    }
    case "computer_station": {
      // desk
      prism(c, 0, 0, 1.45, 0.9, 17, { top: "#c9a77f", right: "#9c7857", left: "#7f5f45" });
      rr(c, -34, -19, 5, 22, 1.5, "#64748b");
      rr(c, 29, -19, 5, 22, 1.5, "#64748b");
      // monitor
      rr(c, -3, -61, 6, 24, 2, "#334155");
      rr(c, -31, -84, 62, 37, 5, "#0f172a", "#475569", 1.5);
      drawMonitorContent(c, -26, -80, 52, 28, time, 0);
      // keyboard + mouse
      prism(c, -10, -21, 0.7, 0.34, 2, { top: "#e2e8f0", right: "#cbd5e1", left: "#94a3b8" });
      ellipse(c, 20, -25, 5, 2.6, "#e2e8f0", "#94a3b8", 0.8);
      break;
    }
    case "slide_kit": {
      prism(c, 0, 0, 1.1, 0.8, 7, { top: "#e0f2fe", right: "#bae6fd", left: "#7dd3fc", stroke: "rgba(3,105,161,0.35)" });
      for (let i = 0; i < 3; i++) {
        c.save();
        c.translate(-10 + i * 10, -10 - i * 2);
        c.rotate(-0.25);
        rr(c, -3.5, -17, 7, 26, 2, "rgba(240,249,255,0.88)", "rgba(56,189,248,0.9)", 0.9);
        rr(c, -2.4, -11, 4.8, 11, 1.4, ["#f472b6", "#a78bfa", "#34d399"][i]);
        c.restore();
      }
      rr(c, 18, -26, 7, 18, 2, "#0ea5e9", "#0369a1", 0.8);
      break;
    }
    case "magnetic_stirrer": {
      prism(c, 0, 0, 1.1, 0.85, 10, { top: "#e2e8f0", right: "#cbd5e1", left: "#94a3b8" });
      ellipse(c, 0, -13, 22, 11, "#f8fafc", "#94a3b8", 1);
      ellipse(c, 0, -14, 15, 7.4, "#cbd5e1");
      // flask on plate
      c.beginPath();
      c.moveTo(-22, -20);
      c.quadraticCurveTo(-26, -16, -14, -16);
      c.lineTo(14, -16);
      c.quadraticCurveTo(26, -16, 22, -20);
      c.lineTo(8, -48);
      c.lineTo(8, -56);
      c.lineTo(-8, -56);
      c.lineTo(-8, -48);
      c.closePath();
      c.fillStyle = "rgba(224,242,254,0.5)";
      c.fill();
      c.strokeStyle = "rgba(186,230,253,0.95)";
      c.lineWidth = 1.4;
      c.stroke();
      c.beginPath();
      c.moveTo(-19, -23);
      c.lineTo(19, -23);
      c.lineTo(11, -38);
      c.lineTo(-11, -38);
      c.closePath();
      c.fillStyle = "rgba(45,212,191,0.62)";
      c.fill();
      // spinning stir bar
      const a = time * 5;
      rr(c, Math.cos(a) * 6 - 4, -24.5 + Math.sin(a) * 1.8, 8, 2.2, 1.1, "#f8fafc");
      // knob + display
      ellipse(c, -17, -5, 4.2, 2.3, "#334155");
      ellipse(c, 17, -5, 3.2, 1.8, "#38bdf8");
      break;
    }
    case "lab_balance": {
      prism(c, 0, 0, 1.05, 0.8, 12, { top: "#f1f5f9", right: "#cbd5e1", left: "#94a3b8" });
      rr(c, -22, -24, 44, 12, 3, "#0f172a", "#475569", 1.2);
      c.fillStyle = "#34d399";
      c.font = "bold 7px monospace";
      c.textAlign = "center";
      c.fillText("12.50 g", 0, -15.5);
      ellipse(c, 0, -31, 20, 10, "rgba(224,242,254,0.65)", "#94a3b8", 1.2);
      ellipse(c, 0, -33, 16, 7.6, "#e2e8f0", "#cbd5e1", 0.8);
      // draft shield arc
      c.beginPath();
      c.arc(0, -32, 23, Math.PI * 1.13, Math.PI * 1.87);
      c.strokeStyle = "rgba(186,230,253,0.85)";
      c.lineWidth = 1.6;
      c.stroke();
      ellipse(c, 0, -34, 5, 2.4, "#38bdf8");
      ellipse(c, -18, -3, 3.4, 1.8, "#334155");
      break;
    }
    case "centrifuge_basic":
    case "advanced_centrifuge": {
      const advanced = type === "advanced_centrifuge";
      prism(c, 0, 0, 1.2, 0.9, advanced ? 20 : 16, advanced
        ? { top: "#e0f2fe", right: "#7dd3fc", left: "#38bdf8" }
        : { top: "#f1f5f9", right: "#cbd5e1", left: "#94a3b8" });
      // lid
      ellipse(c, 0, advanced ? -22 : -18, 22, 11, advanced ? "#0ea5e9" : "#64748b", "rgba(15,23,42,0.35)", 1);
      ellipse(c, 0, advanced ? -24 : -20, 17, 8, advanced ? "#bae6fd" : "#cbd5e1");
      ellipse(c, 0, advanced ? -24 : -20, 8, 4, "#0f172a");
      // rotor glow / ring
      c.save();
      c.translate(0, advanced ? -24 : -20);
      c.rotate(time * 2);
      c.strokeStyle = advanced ? "#0284c7" : "#f59e0b";
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(-13, 0);
      c.lineTo(13, 0);
      c.stroke();
      c.restore();
      // front panel
      rr(c, -22, -3, 22, 8, 2, "#0f172a");
      c.fillStyle = "#34d399";
      c.font = "bold 6px monospace";
      c.textAlign = "left";
      c.fillText(advanced ? "14000" : "4000", -20, 3);
      ellipse(c, 20, 1, 4, 2.2, advanced ? "#f43f5e" : "#0ea5e9");
      break;
    }
    case "incubator": {
      drawIncubatorOverride(c, time);
      break;
    }
    case "electrophoresis_kit": {
      prism(c, 0, 0, 1.25, 0.85, 10, { top: "#e0f2fe", right: "#bae6fd", left: "#7dd3fc", stroke: "rgba(3,105,161,0.35)" });
      ellipse(c, 0, -13, 26, 12, "rgba(224,242,254,0.42)", "rgba(56,189,248,0.8)", 1.1);
      // gel slab
      rr(c, -21, -24, 42, 16, 3, "rgba(30,41,59,0.82)", "rgba(125,211,252,0.8)", 1);
      const bands = [
        ["#f472b6", -15, 6, 14], ["#f472b6", -9, 6, 20], ["#f472b6", -3, 6, 28],
        ["#38bdf8", 7, 8, 18], ["#38bdf8", 14, 8, 26],
      ];
      for (const [col, x, w, yoff] of bands as [string, number, number, number][]) {
        rr(c, x, -22 + yoff * 0.28, w, 2, 1, col);
      }
      // electrodes
      rr(c, -9, -38, 3, 22, 1, "#ef4444");
      rr(c, 7, -38, 3, 22, 1, "#0f172a");
      rr(c, -12, -40, 9, 3, 1, "#ef4444");
      rr(c, 4, -40, 9, 3, 1, "#0f172a");
      break;
    }
    case "spectrophotometer": {
      prism(c, 0, 0, 1.25, 0.9, 22, { top: "#f1f5f9", right: "#cbd5e1", left: "#94a3b8" });
      // sample lid
      prism(c, 12, -22, 0.6, 0.5, 5, { top: "#334155", right: "#1e293b", left: "#0f172a" });
      // screen panel
      c.save();
      c.translate(-17, -36);
      c.transform(1, 0.5, 0, 1, 0, 0);
      screen(c, 0, 0, 28, 18, "#0f172a");
      c.strokeStyle = "#38bdf8";
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(3, 14);
      for (let i = 0; i <= 10; i++) c.lineTo(3 + i * 2.1, 14 - Math.sin(i * 0.55) * 8 - 2);
      c.stroke();
      rr(c, 3, 3, 10, 2, 1, "#2dd4bf");
      c.restore();
      // cuvette
      rr(c, 17, -37, 5, 12, 1.5, "rgba(125,211,252,0.75)", "#e0f2fe", 0.8);
      break;
    }
    case "pcr_thermocycler": {
      prism(c, 0, 0, 1.3, 0.9, 24, { top: "#f1f5f9", right: "#cbd5e1", left: "#94a3b8" });
      // heated lid
      prism(c, 0, -24, 1.05, 0.7, 6, { top: "#334155", right: "#1e293b", left: "#0f172a" });
      // 96-well plate on top
      for (let r = 0; r < 3; r++) {
        for (let col = 0; col < 4; col++) {
          const x = -15 + col * 7 + r * 3.5;
          const y = -29 + r * 3.2 - col * 0.2;
          ellipse(c, x + 4, y, 2.2, 1.2, ["#f87171", "#fbbf24", "#34d399", "#38bdf8"][(r + col + Math.floor(time * 1.5)) % 4]);
        }
      }
      // front display
      c.save();
      c.translate(-21, -38);
      c.transform(1, 0.5, 0, 1, 0, 0);
      rr(c, 0, 0, 22, 12, 2, "#0f172a");
      c.fillStyle = "#fb923c";
      c.font = "bold 6px monospace";
      c.textAlign = "left";
      const temps = ["94°C", "58°C", "72°C"];
      c.fillText(temps[Math.floor(time * 0.8) % 3], 2, 8);
      c.restore();
      break;
    }
    case "cell_culture_hood": {
      prism(c, 0, 0, 1.35, 0.9, 62, { top: "#f8fafc", right: "#e2e8f0", left: "#cbd5e1" });
      // glass sash window
      c.save();
      c.translate(5, -40);
      c.transform(1, 0.5, 0, 1, 0, 0);
      rr(c, -22, -18, 38, 36, 4, "rgba(15,23,42,0.72)", "rgba(125,211,252,0.8)", 1.3);
      // interior flasks
      rr(c, -16, 2, 8, 10, 2, "rgba(153,246,228,0.45)");
      rr(c, -4, 4, 8, 9, 2, "rgba(196,181,253,0.5)");
      rr(c, 8, 1, 7, 12, 2, "rgba(253,186,116,0.5)");
      rr(c, -19, -13, 32, 2, 1, "rgba(125,211,252,0.4)");
      rr(c, -19, 12, 32, 2, 1, "rgba(148,163,184,0.7)");
      c.restore();
      // HEPA grill
      for (let i = 0; i < 5; i++) rr(c, -24, -52 + i * 2.1, 28, 1.1, 0.5, "rgba(100,116,139,0.6)");
      // control panel
      rr(c, 22, -47, 10, 12, 2, "#0f172a");
      ellipse(c, 27, -41, 2, 1.2, "#34d399");
      break;
    }
    case "molecular_workstation": {
      prism(c, 0, 0, 1.5, 0.9, 16, { top: "#e2e8f0", right: "#cbd5e1", left: "#94a3b8" });
      // dual monitors
      rr(c, -36, -76, 34, 27, 4, "#0f172a", "#475569", 1.3);
      drawMonitorContent(c, -33, -73, 28, 21, time, 1);
      rr(c, 2, -76, 34, 27, 4, "#0f172a", "#475569", 1.3);
      drawMonitorContent(c, 5, -73, 28, 21, time + 1, 0);
      rr(c, -22, -50, 5, 18, 2, "#334155");
      rr(c, 17, -50, 5, 18, 2, "#334155");
      // pipette stand + tubes on desk
      rr(c, -3, -40, 4, 18, 2, "#38bdf8");
      tube(c, 30, -16, 18, 6, "#fbbf24", 0.6);
      tube(c, 22, -16, 16, 6, "#f472b6", 0.5);
      break;
    }
    case "sequencer": {
      prism(c, 0, 0, 1.35, 0.9, 68, { top: "#f8fafc", right: "#cbd5e1", left: "#94a3b8" });
      c.save();
      c.translate(10, -54);
      c.transform(1, 0.5, 0, 1, 0, 0);
      rr(c, -18, 0, 36, 30, 4, "#0f172a", "#475569", 1.2);
      // sequence bands
      const cols = ["#f87171", "#fbbf24", "#34d399", "#38bdf8"];
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 4; col++) {
          if ((row + col + Math.floor(time * 3)) % 3 === 0) {
            rr(c, -14 + col * 7, 4 + row * 4, 5, 2.2, 1, cols[col]);
          }
        }
      }
      c.restore();
      // flow cell drawer
      rr(c, -20, -42, 24, 8, 2, "#e2e8f0", "#94a3b8", 0.8);
      rr(c, -17, -40, 6, 4, 1, "#38bdf8");
      ellipse(c, 20, 4, 4, 2.2, "#34d399");
      break;
    }
    case "auto_lab_system": {
      prism(c, 0, 0, 1.5, 0.95, 14, { top: "#334155", right: "#1e293b", left: "#0f172a" });
      // sample racks
      for (let i = 0; i < 3; i++) {
        rr(c, -40 + i * 10, -35, 8, 22, 2, ["#f472b6", "#38bdf8", "#fbbf24"][i]);
        rr(c, -39 + i * 10, -42, 6, 9, 1.5, "rgba(240,249,255,0.65)", "rgba(148,163,184,0.7)", 0.7);
      }
      // robot arm
      const sway = Math.sin(time * 0.9) * 0.22;
      c.save();
      c.translate(10, -18);
      rr(c, -8, -10, 18, 10, 3, "#64748b", "#334155", 1);
      c.rotate(sway);
      rr(c, -3.5, -42, 7, 36, 3, "#94a3b8", "#475569", 1);
      rr(c, -4.5, -50, 15, 12, 4, "#0ea5e9", "#0369a1", 1);
      c.rotate(-sway * 1.8 + 0.55);
      rr(c, 4, -30, 5.5, 34, 2.5, "#cbd5e1", "#64748b", 1);
      rr(c, 3, 1, 8, 9, 2, "#f59e0b", "#b45309", 0.9);
      c.restore();
      // scanner glow
      glow(c, 22, -24, 18, "#38bdf8", 0.25 + pulse * 0.25);
      ellipse(c, 22, -24, 3, 1.8, "#7dd3fc");
      break;
    }
    case "potted_plant": {
      // Pot with rim and soil
      c.beginPath();
      c.moveTo(-15, -18);
      c.lineTo(15, -18);
      c.lineTo(11, 0);
      c.lineTo(-11, 0);
      c.closePath();
      c.fillStyle = "#c2703d";
      c.fill();
      c.strokeStyle = "#9a552b";
      c.lineWidth = 1;
      c.stroke();
      c.beginPath();
      c.moveTo(-9, -17);
      c.lineTo(-7, 0);
      c.lineTo(-2, 0);
      c.lineTo(-3, -17);
      c.closePath();
      c.fillStyle = "rgba(255,255,255,0.16)";
      c.fill();
      rr(c, -17, -23, 34, 6, 2, "#d98a52", "#9a552b", 0.9);
      ellipse(c, 0, -22, 14, 3.4, "#4a3423");
      // Stems fanning from the soil
      const stems: [number, number, number, string, number][] = [
        [-13, -44, -0.55, "#0f766e", 13],
        [-7, -56, -0.28, "#10b981", 17],
        [1, -62, 0.02, "#059669", 19],
        [9, -54, 0.34, "#34d399", 16],
        [14, -42, 0.62, "#0d9488", 13],
        [-2, -40, -0.08, "#14b8a6", 12],
      ];
      for (const [tx, ty, rot, col, len] of stems) {
        const sway = Math.sin(time * 1.1 + rot * 4) * 1.2;
        c.strokeStyle = "#15803d";
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(0, -22);
        c.quadraticCurveTo(tx * 0.35 + sway * 0.4, (ty - 22) * 0.55, tx, ty);
        c.stroke();
        c.save();
        c.translate(tx, ty);
        c.rotate(rot + sway * 0.02);
        // teardrop leaf
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(-len * 0.5, -len * 0.22, -len * 0.34, -len * 0.78, 0, -len);
        c.bezierCurveTo(len * 0.34, -len * 0.78, len * 0.5, -len * 0.22, 0, 0);
        c.closePath();
        c.fillStyle = col;
        c.fill();
        c.strokeStyle = "rgba(6,78,59,0.35)";
        c.lineWidth = 0.7;
        c.stroke();
        c.strokeStyle = "rgba(255,255,255,0.35)";
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(0, -2);
        c.lineTo(0, -len * 0.82);
        c.stroke();
        c.restore();
      }
      break;
    }
    case "wall_chart": {
      rr(c, -22, -66, 44, 58, 4, "#f8fafc", "#94a3b8", 1.4);
      rr(c, -25, -10, 5, 14, 2, "#64748b");
      rr(c, 20, -10, 5, 14, 2, "#64748b");
      rr(c, -17, -59, 34, 7, 2, "#0d9488");
      c.strokeStyle = "#0f766e";
      c.lineWidth = 1.3;
      c.beginPath();
      c.moveTo(-13, -42);
      c.bezierCurveTo(-3, -52, 3, -34, 13, -44);
      c.stroke();
      c.beginPath();
      c.moveTo(-13, -44);
      c.bezierCurveTo(-3, -34, 3, -52, 13, -42);
      c.stroke();
      rr(c, -14, -30, 28, 2, 1, "#94a3b8");
      rr(c, -14, -24, 20, 2, 1, "#cbd5e1");
      rr(c, -14, -18, 24, 2, 1, "#cbd5e1");
      break;
    }
    case "storage_shelf": {
      // frame
      prism(c, 0, 0, 1.15, 0.65, 54, { top: "#e2e8f0", right: "#94a3b8", left: "#64748b" });
      // shelves and bottles on front-right face (flat local view)
      for (let row = 0; row < 3; row++) {
        const y = -14 - row * 15;
        rr(c, -28 + row * 2, y, 46 - row * 4, 3, 1, "#cbd5e1", "#64748b", 0.6);
        if (row < 2) {
          rr(c, -22 + row * 2, y - 9, 7, 9, 1.5, ["#38bdf8", "#fbbf24"][row], "rgba(15,23,42,0.25)", 0.6);
          rr(c, -11 + row * 2, y - 11, 6, 11, 1.5, ["#f472b6", "#34d399"][row], "rgba(15,23,42,0.25)", 0.6);
          rr(c, -1 + row * 2, y - 8, 8, 8, 1.5, ["#a78bfa", "#fb923c"][row], "rgba(15,23,42,0.25)", 0.6);
        }
      }
      break;
    }
    default: {
      prism(c, 0, 0, 1, 0.75, 16, { top: "#e2e8f0", right: "#cbd5e1", left: "#94a3b8" });
      rr(c, -12, -28, 24, 12, 3, "#0d9488", "#0f766e", 1);
    }
  }
}

/** Draw the incubator separately because its window needs an isometric transform. */
export function drawIncubatorOverride(c: C, time: number) {
  void time;
  prism(c, 0, 0, 1.3, 0.85, 58, { top: "#f8fafc", right: "#dbe4ee", left: "#9aa9bb" });
  // front door on the right face (transform aligned to the right face slope)
  c.save();
  c.translate(2, -44);
  c.transform(1, 0.5, 0, 1, 0, 0);
  rr(c, -22, 0, 44, 32, 4, "rgba(15,23,42,0.78)", "rgba(148,163,184,0.8)", 1.3);
  // shelves and plates inside
  for (let row = 0; row < 2; row++) {
    rr(c, -18, 8 + row * 11, 36, 2, 1, "rgba(203,213,225,0.75)");
    for (let col = 0; col < 4; col++) {
      ellipse(c, -12 + col * 8.5, 6 + row * 11, 3.4, 1.8, ["#fbbf24", "#f472b6", "#34d399", "#60a5fa"][(col + row) % 4]);
    }
  }
  rr(c, 10, 26, 10, 5, 1.5, "#0f172a");
  c.fillStyle = "#34d399";
  c.font = "bold 5px monospace";
  c.textAlign = "left";
  c.fillText("37°C", 11.5, 30);
  c.restore();
  // control strip
  rr(c, 20, -8, 10, 7, 2, "#0f172a");
  ellipse(c, 25, -4.5, 2, 1.2, "#34d399");
  ellipse(c, -18, -6, 3, 1.7, "#ef4444");
}
