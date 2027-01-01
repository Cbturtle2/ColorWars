import { recruiter, barracks } from "./BuildingArt";
import { mobile } from "./MobileArt";
import { bright, dark, pellet, team } from "./Palette";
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

function glaze(
  c: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  ...stops: string[]
) {
  const gradient = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((color, i) =>
    gradient.addColorStop(i / (stops.length - 1), color),
  );
  return gradient;
}
function bevel(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  paint: Paint,
  edge = ink,
  lw = 0.075,
) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  c.fillStyle = paint;
  c.fill();
  if (lw) {
    c.lineWidth = lw;
    c.strokeStyle = edge;
    c.stroke();
  }
}
const brass = ["#a5490d", "#fff8ab", "#ffce35", "#ff9714", "#b9440f"];
const steel = ["#4a6990", "#b6daed", "#6486ae", "#30466b", "#152441"];

// Rounded segmented turntable. Its light source stays fixed as the gun turns.
function dais(c: Ctx, side: Side) {
  oval(c, 0.12, 0.72, 1.11, 0.48, "#08234144");
  oval(c, 0.05, 0.66, 1.02, 0.45, "#061b3a68");
  bevel(c, 0, 0.49, 1.04, 0.57, glaze(c, -1, 0, 1, 0, ...steel));
  bevel(
    c,
    0,
    0.33,
    1.04,
    0.56,
    glaze(
      c,
      -1,
      0,
      1,
      0,
      dark[side],
      bright[side],
      team[side],
      dark[side],
      ink,
    ),
  );
  bevel(
    c,
    0,
    0.14,
    1.05,
    0.55,
    glaze(c, 0, -0.45, 0, 0.65, bright[side], team[side], dark[side]),
    ink,
    0.085,
  );
  bevel(c, 0, 0.1, 0.87, 0.445, "#162844", bright[side], 0.055);
  for (const sign of [-1, 1]) {
    for (const x of [0.37, 0.76]) {
      const y = x > 0.6 ? 0.71 : 0.84;
      disk(c, sign * x, y, 0.07, ink);
      disk(c, sign * x - 0.012, y - 0.02, 0.046, "#fff5aa");
    }
  }
  poly(
    c,
    ink,
    -0.24,
    0.7,
    0,
    0.76,
    0.24,
    0.7,
    0.19,
    0.91,
    0,
    1.03,
    -0.19,
    0.91,
  );
  poly(
    c,
    "#ffc031",
    -0.17,
    0.76,
    0,
    0.81,
    0.17,
    0.76,
    0.14,
    0.88,
    0,
    0.96,
    -0.14,
    0.88,
  );
  poly(c, "#fff8b1", -0.17, 0.76, 0, 0.81, 0, 0.96, -0.14, 0.88);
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

function cannon(c: Ctx, side: Side, bearing: number, recoil: number) {
  // A fixed cast-metal dome with an independently rotating barrel.
  bevel(c, 0, -0.12, 0.84, 0.73, enamel(c, side, 0, -0.12, 0.85), ink, 0.09);
  c.beginPath();
  c.arc(-0.03, -0.09, 0.66, 3.54, 4.62);
  c.strokeStyle = "#f1ffffce";
  c.lineWidth = 0.09;
  c.stroke();
  const x = Math.cos(bearing),
    y = Math.sin(bearing);
  const back = -0.44;
  bevel(
    c,
    back * x,
    back * y - 0.18,
    0.28,
    0.27,
    glaze(c, 0, back * y - 0.51, 0, back * y + 0.16, ...brass),
    ink,
    0.06,
  );
  disk(c, back * x, back * y - 0.18, 0.15, dark[side], ink, 0.04);
  c.save();
  c.translate(0, -0.13);
  c.rotate(bearing);
  c.translate(-0.125 * recoil, 0);
  // Reverse the highlight for west-facing barrels.
  const light = x < 0 ? -1 : 1;
  const metal = (r: number, colors: string[]) =>
    glaze(c, 0, -r * light, 0, r * light, ...colors);
  box(c, -0.1, -0.385, 1.27, 0.77, 0.26, metal(0.4, steel), ink, 0.09);
  box(c, -0.14, -0.45, 0.45, 0.9, 0.16, metal(0.45, brass), ink, 0.068);
  box(
    c,
    0.34,
    -0.34,
    0.62,
    0.68,
    0.08,
    metal(0.36, [dark[side], bright[side], team[side], dark[side], ink]),
  );
  box(c, 0.34, -0.24 * light - 0.035, 0.49, 0.07, 0.03, "#e0fbffb0");
  box(c, 0.77, -0.435, 0.46, 0.87, 0.11, metal(0.46, brass), ink, 0.07);
  bevel(
    c,
    1.17,
    0,
    0.21,
    0.427,
    metal(0.45, ["#fffad3", "#ffd24c", "#ff9b13"]),
    ink,
    0.06,
  );
  bevel(
    c,
    1.176,
    0,
    0.143,
    0.303,
    glaze(c, 0, -0.3, 0, 0.3, "#060d21", "#09152b", "#455e87"),
    ink,
    0.035,
  );
  if (recoil > 0.35) {
    c.translate(1.23, 0);
    c.scale(recoil, recoil);
    poly(
      c,
      "#ffad20",
      0,
      -0.16,
      0.5,
      -0.3,
      0.36,
      -0.12,
      0.92,
      0,
      0.36,
      0.12,
      0.5,
      0.3,
      0,
      0.16,
    );
    poly(
      c,
      "#fffbc2",
      0,
      -0.12,
      0.33,
      -0.2,
      0.24,
      -0.08,
      0.69,
      0,
      0.24,
      0.08,
      0.33,
      0.2,
      0,
      0.12,
    );
  }
  c.restore();
}

function mortar(c: Ctx, side: Side, recoil: number) {
  c.save();
  c.translate(0, 0.15 * recoil);
  // Flared bell, deep bore and two pivot pins distinguish the high arc gun.
  bevel(c, 0, -0.04, 0.74, 0.64, glaze(c, -0.7, 0, 0.64, 0, ...steel));
  box(
    c,
    -0.71,
    -0.69,
    1.42,
    1.02,
    [0.08, 0.08, 0.38, 0.38],
    glaze(
      c,
      -0.72,
      0,
      0.72,
      0,
      dark[side],
      bright[side],
      team[side],
      dark[side],
      ink,
    ),
    ink,
    0.08,
  );
  for (const s of [-1, 1]) {
    bevel(c, s * 0.76, 0.03, 0.32, 0.39, glaze(c, 0, -0.36, 0, 0.42, ...steel));
    bevel(
      c,
      s * 0.81,
      0.025,
      0.2,
      0.24,
      glaze(c, 0, -0.24, 0, 0.3, ...brass),
      ink,
      0.06,
    );
    disk(c, s * 0.82, 0.025, 0.088, ink);
  }
  bevel(c, 0, -0.44, 0.86, 0.49, glaze(c, -0.85, 0, 0.85, 0, ...brass));
  bevel(
    c,
    0,
    -0.66,
    0.88,
    0.51,
    glaze(c, -0.2, -1.17, 0, -0.13, "#fffdd3", "#ffec75", "#ee8b0e"),
  );
  bevel(
    c,
    0,
    -0.66,
    0.68,
    0.36,
    glaze(c, 0, -1, 0, -0.3, "#000715", "#0b1532", "#334365"),
    ink,
    0.06,
  );
  const heat = c.createRadialGradient(0, -0.47, 0, 0, -0.47, 0.45);
  heat.addColorStop(0, "#fffbd6");
  heat.addColorStop(0.38, "#ff9918");
  heat.addColorStop(1, "#fd352000");
  c.fillStyle = heat;
  c.fill();
  oval(c, -0.22, -1.064, 0.23, 0.05, "#fffde0");
  c.restore();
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
function starburst(c: Ctx, side: Side, angle: number, recoil: number) {
  bevel(c, 0, 0.05, 0.77, 0.42, glaze(c, -0.72, 0, 0.72, 0, ...brass));
  for (const s of [-1, 1]) {
    bevel(
      c,
      s * 0.83,
      -0.2,
      0.22,
      0.47,
      glaze(c, 0, -0.7, 0, 0.25, bright[side], team[side], dark[side]),
    );
    disk(c, s * 0.84, -0.39, 0.085, "#fff7bc");
  }
  c.translate(0, -0.29 - 0.13 * recoil);
  star(c, angle, 0.95);
  disk(c, 0, 0, 0.48, "#fff9a5", ink, 0.066);
  disk(c, 0, 0, 0.39, enamel(c, side, 0, 0, 0.4), dark[side], 0.045);
  oval(c, -0.13, -0.15, 0.09, 0.073, "#fff");
}

export function weapon(
  c: Ctx,
  kind: Kind,
  side: Side,
  bearing: number,
  recoil: number,
) {
  c.save();
  c.lineJoin = "round";
  c.lineCap = "round";
  if (kind === "runner" || kind === "bulldozer") {
    mobile(c, kind, side, bearing, Math.PI / 2);
  } else if (kind === "swarm") {
    for (const [x, y] of [
      [-0.58, -0.37],
      [0.58, -0.37],
      [0, 0.62],
    ]) {
      c.save();
      c.translate(x, y);
      c.scale(0.56, 0.56);
      mobile(c, kind, side, bearing, 0);
      c.restore();
    }
  } else if (kind === "recruiter") recruiter(c, side);
  else if (kind === "barracks") barracks(c, side, recoil);
  else {
    dais(c, side);
    if (kind === "cannon") cannon(c, side, bearing, recoil);
    else if (kind === "mortar") mortar(c, side, recoil);
    else starburst(c, side, bearing, recoil);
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
