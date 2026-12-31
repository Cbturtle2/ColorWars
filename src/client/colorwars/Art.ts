import {
  BLUE,
  type Kind,
  type Side,
} from "@openfront/engine-lib/colorwars/Arena";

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

// Keep the silhouettes distinct at both board and toolbar scale.
export function weapon(
  c: Ctx,
  kind: Kind,
  side: Side,
  bearing: number,
  recoil: number,
) {
  const body = team[side],
    shade = dark[side];
  const glow = side === BLUE ? "#6efffa" : "#ffdc54";
  c.save();
  c.lineJoin = "round";
  box(c, -0.97, -0.66, 2.1, 1.94, 0.32, "#08214455");
  box(c, -0.99, -0.8, 1.98, 1.9, 0.25, "#243454", ink, 0.1);
  box(c, -0.99, -0.99, 1.98, 1.86, 0.25, shade, ink, 0.08);
  box(c, -0.88, -0.91, 1.76, 1.66, 0.19, body);
  box(c, -0.76, -0.91, 1.52, 0.1, 0.05, bright[side]);
  for (const i of [-1, 1])
    for (const j of [-1, 1])
      disk(c, i * 0.76, j * 0.71 - 0.06, 0.077, "#d7e3f9", ink, 0.035);
  disk(c, 0, 0.01, 0.86, "#152948");
  if (kind === "cannon") {
    c.rotate(bearing);
    c.translate(-0.11 * recoil, 0);
    box(c, -0.79, -0.62, 1.38, 1.24, 0.34, shade, ink, 0.09);
    const fill = c.createLinearGradient(0, -0.39, 0, 0.4);
    fill.addColorStop(0, bright[side]);
    fill.addColorStop(0.31, body);
    fill.addColorStop(1, shade);
    box(c, -0.55, -0.43, 2.09, 0.86, 0.23, fill, ink, 0.09);
    box(c, 0.39, -0.47, 0.21, 0.94, 0.05, glow, ink, 0.045);
    box(c, 1.1, -0.54, 0.52, 1.08, 0.1, fill, ink, 0.09);
    box(c, 1.42, -0.41, 0.23, 0.82, 0.1, ink);
    box(c, -0.69, -0.58, 0.34, 1.16, 0.12, glow, ink, 0.07);
    box(c, -0.13, -0.28, 1.08, 0.1, 0.04, "#ffffffab");
    if (recoil > 0.3)
      poly(
        c,
        "#fffbc0",
        1.58,
        -0.18,
        1.86,
        -0.28,
        1.81,
        -0.13,
        2.23,
        0,
        1.81,
        0.13,
        1.86,
        0.28,
        1.58,
        0.18,
      );
  } else if (kind === "mortar") {
    c.translate(0, recoil * 0.19);
    oval(c, 0, 0.18, 0.81, 0.6, ink);
    box(c, -0.76, -0.7, 1.52, 0.85, 0.14, shade, ink, 0.075);
    oval(c, 0, -0.04, 0.76, 0.51, body);
    oval(c, 0, -0.23, 0.78, 0.52, glow);
    oval(c, 0, -0.39, 0.77, 0.53, shade);
    oval(c, 0, -0.56, 0.82, 0.57, ink);
    oval(c, 0, -0.62, 0.76, 0.5, bright[side]);
    oval(c, 0, -0.59, 0.6, 0.38, ink);
    oval(c, 0, -0.53, 0.45, 0.23, recoil > 0.2 ? "#ffef9f" : "#091b32");
    box(c, -0.48, -0.04, 0.16, 0.31, 0.055, "#ffffff80");
  } else {
    c.rotate(bearing);
    c.scale(1 - recoil * 0.16, 1 - recoil * 0.16);
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      poly(c, ink, 0.36, -0.34, 0.93, -0.27, 1.3, 0, 0.93, 0.27, 0.36, 0.34);
      poly(
        c,
        "#f49b37",
        0.55,
        -0.23,
        0.89,
        -0.18,
        1.17,
        0,
        0.89,
        0.18,
        0.55,
        0.23,
      );
      poly(c, "#ffe979", 0.55, -0.23, 0.89, -0.18, 1.17, 0, 0.55, 0);
    }
    disk(c, 0, 0, 0.76, shade, ink, 0.07);
    disk(c, 0, 0, 0.59, glow);
    disk(c, 0, 0, 0.5, body);
    disk(c, -0.04, -0.065, 0.39, shade);
    disk(c, -0.1, -0.15, 0.25, "#fafbff");
  }
  c.restore();
}
export function shell(
  c: Ctx,
  kind: "mortar" | "starburst",
  side: Side,
  angle: number,
) {
  const glow = side === BLUE ? "#70ffff" : "#ffdc66";
  c.save();
  c.rotate(angle);
  if (kind === "starburst") {
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      poly(c, "#fff591", 0.5, -0.35, 1.35, 0, 0.5, 0.35);
    }
  }
  disk(c, 0, 0, 1, ink, glow, 0.14);
  disk(c, 0, 0, 0.84, dark[side]);
  disk(c, -0.12, -0.14, 0.7, team[side]);
  disk(c, -0.33, -0.37, 0.25, "#fff");
  for (let i = 0; i < 4; i++) {
    c.rotate(Math.PI / 2);
    disk(c, 0.66, 0, 0.12, glow);
  }
  c.restore();
}
