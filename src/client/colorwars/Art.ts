import { drawModel, type Detail } from "./Miniatures";
import { bright, dark, pellet, team } from "./Palette";
import type { Style } from "./Style";
export { team } from "./Palette";
import type { Kind, Side } from "@openfront/engine-lib/colorwars/Arena";

type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const ink = "#132746";
export function disk(
  c: Ctx,
  x: number,
  y: number,
  r: number,
  fill: Paint,
  stroke?: string,
  width = 0.045,
) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function oval(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: string,
) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}
function poly(c: Ctx, fill: string, ...coords: number[]) {
  c.beginPath();
  for (let i = 0; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
function box(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | number[],
  fill: string | CanvasGradient,
  stroke?: string,
  lw = 0.05,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  c.fillStyle = fill;
  c.fill();
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = lw;
    c.stroke();
  }
}

export function pine(c: Ctx, x: number, y: number, size: number, blue = false) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  oval(c, 0.09, 0.07, 0.34, 0.13, "#0a35494d");
  box(c, -0.065, -0.27, 0.13, 0.34, 0.03, "#773e31");
  const shades = blue
    ? ["#095467", "#047988", "#15ab9f", "#65e0b2"]
    : ["#15574a", "#148359", "#43b852", "#ade45e"];
  for (let i = 0; i < 3; i++) {
    const y = -0.1 - i * 0.235,
      w = 0.41 - i * 0.065;
    const top = y - 0.55 + i * 0.045;
    poly(
      c,
      shades[0],
      0,
      top,
      -w,
      y - 0.03,
      -0.1,
      y + 0.05,
      0.03,
      y + 0.105,
      w,
      y - 0.025,
    );
    poly(
      c,
      shades[1],
      0,
      top,
      -w,
      y - 0.06,
      -0.08,
      y + 0.018,
      0.01,
      y + 0.045,
      w,
      y - 0.06,
    );
    poly(
      c,
      shades[2],
      0,
      top,
      -w,
      y - 0.06,
      -0.07,
      y - 0.12,
      0.02,
      y - 0.06,
      0.12,
      y - 0.15,
    );
    poly(c, shades[3], 0, top, -w * 0.82, y - 0.16, -0.07, y - 0.22);
  }
  c.restore();
}
export function rock(c: Ctx, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  oval(c, 0.03, 0.015, 0.52, 0.21, "#14385b42");
  poly(
    c,
    "#586d85",
    -0.49,
    -0.09,
    -0.25,
    -0.53,
    0.1,
    -0.68,
    0.4,
    -0.45,
    0.5,
    -0.1,
    0.22,
    0.07,
    -0.19,
    0.09,
  );
  poly(
    c,
    "#92a4af",
    -0.49,
    -0.12,
    -0.25,
    -0.53,
    0.1,
    -0.68,
    0.4,
    -0.45,
    0.13,
    -0.12,
    -0.2,
    0.02,
  );
  poly(
    c,
    "#dae5de",
    -0.25,
    -0.53,
    0.1,
    -0.68,
    0.4,
    -0.45,
    0.02,
    -0.37,
    -0.32,
    -0.34,
  );
  c.restore();
}

function enamel(c: Ctx, side: Side, x: number, y: number, r: number) {
  const paint = c.createRadialGradient(
    x - r * 0.37,
    y - r * 0.47,
    r * 0.04,
    x,
    y,
    r,
  );
  paint.addColorStop(0, "#fcffff");
  paint.addColorStop(0.22, bright[side]);
  paint.addColorStop(0.52, team[side]);
  paint.addColorStop(0.87, dark[side]);
  paint.addColorStop(1, ink);
  return paint;
}

const starPoints = Array.from({ length: 10 }, (_, i) => {
  const a = (i * Math.PI) / 5 - Math.PI / 2,
    r = i % 2 ? 0.54 : 1;
  return { x: Math.cos(a) * r, y: Math.sin(a) * r };
});
function star(c: Ctx, angle: number, radius: number) {
  c.save();
  c.rotate(angle);
  c.scale(radius, radius);
  c.beginPath();
  for (const p of starPoints) c.lineTo(p.x, p.y);
  c.closePath();
  c.strokeStyle = ink;
  c.lineWidth = 0.18;
  c.stroke();
  c.fillStyle = "#ffbe18";
  c.fill();
  for (let i = 0; i < 10; i++) {
    const a = starPoints[i],
      b = starPoints[(i + 1) % 10];
    poly(c, i % 2 ? "#eb720c" : "#fff589", a.x, a.y, b.x, b.y, 0, 0);
  }
  c.restore();
}
// The card, placement ghost and live model all use the same geometry.
export function weapon(
  c: Ctx,
  kind: Kind,
  side: Side,
  bearing: number,
  recoil: number,
  style: Style = "arcade",
  detail: Detail = "card",
) {
  c.save();
  if (kind === "swarm") {
    for (const [x, y] of [
      [-0.58, -0.36],
      [0.58, -0.36],
      [0, 0.61],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(0.68, 0.68);
      drawModel(c, kind, side, style, bearing, 0, Math.PI / 2, detail);
      c.restore();
    }
  } else {
    if (detail === "card")
      oval(c, 0.1, 0.91, kind === "runner" ? 0.57 : 1.09, 0.26, "#08193452");
    drawModel(c, kind, side, style, bearing, recoil, Math.PI / 4, detail);
  }
  c.restore();
}

export function shell(
  c: Ctx,
  kind: "mortar" | "starburst",
  side: Side,
  angle: number,
) {
  c.save();
  if (kind === "starburst") {
    star(c, angle, 1.5);
    disk(c, 0, 0, 0.64, enamel(c, side, 0, 0, 0.65), ink, 0.12);
  } else {
    disk(c, 0, 0, 1, enamel(c, side, 0, 0, 1), ink, 0.14);
    c.rotate(angle);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      disk(c, 0.68, 0, 0.13, pellet[side], ink, 0.045);
    }
  }
  c.restore();
}
