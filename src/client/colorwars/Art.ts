import { type Side } from "@openfront/engine-lib/colorwars/Arena";

type Ctx = CanvasRenderingContext2D;
const ink = "#132746";
export const team = ["#ffc433", "#249bff", "#ff4754"];
const bright = ["#ffef91", "#8ceeff", "#ffb898"];
const dark = ["#ab5d17", "#1754bf", "#be2546"];

export function disk(
  c: Ctx,
  x: number,
  y: number,
  r: number,
  fill: string,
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

export function flag(c: Ctx, owner: number, time: number) {
  c.save();
  c.scale(1.17, 1.17);
  oval(c, 0.07, 0.15, 0.55, 0.28, "#19344650");
  oval(c, 0, 0.08, 0.45, 0.24, ink);
  oval(c, 0, -0.015, 0.44, 0.23, "#fff4cb");
  oval(c, 0, -0.015, 0.36, 0.17, dark[owner]);
  oval(c, 0, -0.048, 0.31, 0.14, team[owner]);
  box(c, -0.105, -1.13, 0.09, 1.14, 0.04, "#fdf5c5", ink, 0.05);
  disk(c, -0.061, -1.11, 0.088, "#fff7c5", ink, 0.04);
  const wave = Math.sin(time * 3) * 0.055;
  poly(
    c,
    ink,
    -0.03,
    -1.06,
    0.32,
    -1.13,
    0.83,
    -1.05 + wave,
    0.67,
    -0.8 + wave,
    0.84,
    -0.56 + wave,
    0.35,
    -0.64,
    -0.03,
    -0.57,
  );
  poly(
    c,
    team[owner],
    -0.012,
    -1.01,
    0.32,
    -1.08,
    0.74,
    -1.01 + wave,
    0.59,
    -0.8 + wave,
    0.735,
    -0.63 + wave,
    0.34,
    -0.7,
    -0.012,
    -0.63,
  );
  poly(
    c,
    bright[owner],
    -0.01,
    -1.01,
    0.32,
    -1.08,
    0.73,
    -1.01 + wave,
    0.32,
    -1,
    -0.01,
    -0.92,
  );
  poly(
    c,
    "#fffde5",
    0.265,
    -0.99,
    0.316,
    -0.9,
    0.425,
    -0.881,
    0.35,
    -0.805,
    0.36,
    -0.724,
    0.269,
    -0.771,
    0.16,
    -0.732,
    0.19,
    -0.829,
    0.118,
    -0.906,
    0.216,
    -0.908,
  );
  c.restore();
}

export function soldier(c: Ctx, side: Side, scale: number, flip: boolean) {
  c.save();
  c.scale(flip ? -scale : scale, scale);
  oval(c, 0.04, 0.06, 0.36, 0.135, "#15244f60");
  box(c, -0.23, -0.26, 0.17, 0.32, 0.07, ink);
  box(c, 0.06, -0.26, 0.17, 0.32, 0.07, ink);
  box(c, -0.25, -0.49, 0.52, 0.4, 0.11, team[side], ink, 0.055);
  box(c, -0.3, -0.78, 0.65, 0.4, 0.135, "#ffcf8e", ink, 0.052);
  box(c, -0.29, -0.7, 0.64, 0.215, 0.08, ink);
  box(c, 0.02, -0.665, 0.055, 0.122, 0.022, "#fff");
  box(c, 0.22, -0.665, 0.055, 0.122, 0.022, "#fff");
  box(
    c,
    -0.35,
    -1.02,
    0.67,
    0.38,
    [0.26, 0.26, 0.05, 0.05],
    team[side],
    ink,
    0.05,
  );
  box(c, -0.38, -0.805, 0.79, 0.13, 0.052, bright[side], ink, 0.045);
  box(c, -0.165, -0.987, 0.16, 0.16, 0.06, bright[side]);
  c.restore();
}

// Cannon sprites are drawn in local coordinates, with the muzzle along +X.
export function cannon(c: Ctx, side: Side, bearing: number, recoil: number) {
  c.save();
  c.scale(1.14, 1.14);
  const color = team[side],
    light = bright[side],
    shade = dark[side];
  oval(c, 0.1, 0.22, 1.17, 1.03, "#0c294659");
  disk(c, 0, 0.105, 1.025, ink);
  disk(c, 0, 0, 1.005, "#49617e", ink, 0.085);
  disk(c, 0, -0.025, 0.93, "#c6d9dc");
  disk(c, 0, 0, 0.82, ink);
  for (let i = 0; i < 12; i++) {
    c.rotate(Math.PI / 6);
    box(
      c,
      -0.17,
      -0.977,
      0.34,
      0.157,
      0.035,
      i % 2 ? "#849db3" : "#edf5f6",
      ink,
      0.038,
    );
  }
  disk(c, 0, 0, 0.78, shade);
  disk(c, 0, -0.045, 0.74, color);
  disk(c, 0, -0.08, 0.65, light);
  disk(c, 0, -0.06, 0.59, shade);
  c.rotate(bearing);
  c.translate(-recoil * 0.17, 0);
  box(c, -0.24, -0.346, 1.64, 0.693, 0.12, "#18243b", ink, 0.095);
  const metal = c.createLinearGradient(0, -0.305, 0, 0.31);
  for (const [v, f] of [
    [0, "#405274"],
    [0.17, "#8fa4c2"],
    [0.34, "#576c8e"],
    [0.54, "#374e69"],
    [0.72, "#25334c"],
    [1, "#152138"],
  ] as const)
    metal.addColorStop(v, f);
  box(c, -0.18, -0.305, 1.56, 0.61, 0.095, metal);
  box(c, 0.67, -0.344, 0.15, 0.688, 0.046, light, ink, 0.048);
  box(c, 0.695, -0.065, 0.1, 0.358, 0.02, color);
  box(c, 1.21, -0.41, 0.42, 0.82, 0.088, metal, ink, 0.068);
  box(c, 1.278, -0.31, 0.255, 0.077, 0.032, "#b4c6d7");
  box(c, 1.54, -0.32, 0.13, 0.64, 0.065, "#0b1630", ink, 0.04);
  if (recoil > 0.45) {
    poly(
      c,
      "#ffe97c",
      1.63,
      -0.22,
      2.03,
      -0.43,
      1.95,
      -0.16,
      2.45,
      0,
      1.96,
      0.14,
      2,
      0.4,
      1.63,
      0.21,
    );
    disk(c, 1.78, 0, 0.19, "#fffbd4");
  }
  c.restore();
  c.save();
  c.scale(1.14, 1.14);
  disk(c, 0, -0.12, 0.55, shade, ink, 0.075);
  disk(c, 0, -0.21, 0.48, color);
  c.beginPath();
  c.arc(0, -0.19, 0.403, 3.45, 4.95);
  c.strokeStyle = light;
  c.lineWidth = 0.08;
  c.stroke();
  const star: number[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2,
      r = i % 2 ? 0.133 : 0.28;
    star.push(Math.cos(a) * r, Math.sin(a) * r - 0.14);
  }
  poly(c, "#fffbe8", ...star);
  c.restore();
}
