import type {
  Kind,
  Side,
  TroopKind,
} from "@openfront/engine-lib/colorwars/Arena";

type Ctx = CanvasRenderingContext2D;
const ink = "#132746";
export const team = [
  "#ffc433",
  "#249bff",
  "#ff4754",
  "#12bf6b",
  "#ffcf20",
  "#9e65fa",
  "#15d9d4",
  "#f454b7",
  "#ff8528",
];
const bright = [
  "#ffef91",
  "#8ceeff",
  "#ffb898",
  "#9fffa9",
  "#fff897",
  "#e3b5ff",
  "#9ffffb",
  "#ffc2f1",
  "#ffdb88",
];
export const dark = [
  "#ab5d17",
  "#1754bf",
  "#be2546",
  "#08734e",
  "#b17d0c",
  "#5c2bb3",
  "#007c81",
  "#a82570",
  "#b54c14",
];
export const pellet = [
  "#fff3af",
  "#92faff",
  "#ffe992",
  "#baff97",
  "#fffabb",
  "#f1c6ff",
  "#9bfff7",
  "#ffd3f5",
  "#ffce89",
];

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

function outline(c: Ctx, width = 0.1) {
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.stroke();
}

function pinball(c: Ctx, side: Side, bearing: number, recoil: number) {
  c.rotate(bearing);
  // Spring, pair of flippers and a chrome ball between them.
  box(c, -0.97, -0.32, 0.96, 0.64, 0.12, ink);
  for (let i = 0; i < 3; i++) {
    box(c, -0.9 + i * 0.23, -0.29, 0.11, 0.58, 0.04, "#fdba38");
  }
  for (const sign of [-1, 1]) {
    c.save();
    c.scale(1, sign);
    c.translate(-0.42, 0.54);
    c.rotate(0.25 + recoil * 0.25);
    box(c, -0.32, -0.27, 1.55, 0.51, 0.24, dark[side], ink, 0.12);
    box(c, -0.26, -0.2, 1.42, 0.29, 0.14, bright[side]);
    disk(c, 0, 0, 0.2, "#ffcd3d", ink, 0.09);
    disk(c, 0, 0, 0.07, ink);
    c.restore();
  }
  c.translate(0.41 + 0.32 * recoil, 0);
  disk(c, 0, 0, 0.63, "#526688", ink, 0.12);
  disk(c, -0.06, -0.08, 0.54, "#b3d2e5");
  oval(c, -0.06, -0.22, 0.48, 0.31, "#f8fcff");
  oval(c, 0, 0.1, 0.47, 0.18, dark[side]);
  disk(c, -0.22, -0.13, 0.15, "white");
}

function prism(c: Ctx, side: Side, recoil: number) {
  // One white ray in, three distinct rays out.
  box(c, -1.31, -0.13, 1.12, 0.26, 0.08, "#fff", ink, 0.08);
  for (const [angle, color] of [
    [-0.49, "#ff6e92"],
    [0, "#fff068"],
    [0.49, "#66ffb6"],
  ] as const) {
    c.save();
    c.rotate(angle);
    box(c, 0, -0.13, 1.28 + 0.08 * recoil, 0.26, 0.1, color, ink, 0.07);
    c.restore();
  }
  c.scale(1 + 0.08 * recoil, 1 + 0.08 * recoil);
  poly(c, "#bdffff", 0, -1.22, 1, 0.56, 0, 0.95, -1, 0.56);
  outline(c, 0.13);
  poly(c, bright[side], 0, -1.1, 0.84, 0.48, 0, 0.17);
  poly(c, team[side], 0, -1.1, 0, 0.17, -0.84, 0.48);
  poly(c, "#ccf5ff", 0, -1.1, -0.84, 0.48, -0.46, 0.07);
  poly(c, dark[side], -0.85, 0.51, 0, 0.22, 0.85, 0.51, 0, 0.85);
  poly(c, "white", 0, -1.04, 0.36, -0.24, 0, 0);
}

function thunderbolt(c: Ctx, side: Side, recoil: number) {
  box(c, -0.46, -1.05, 0.92, 1.71, 0.18, dark[side], ink, 0.12);
  for (let i = 0; i < 3; i++) {
    const y = -0.8 + i * 0.54;
    const w = 0.69 + i * 0.08;
    box(
      c,
      -w,
      y,
      2 * w,
      0.35,
      0.17,
      recoil > 0.5 ? "white" : bright[side],
      ink,
      0.09,
    );
  }
  poly(
    c,
    "#ffcb19",
    -0.04,
    -1.31,
    0.76,
    -1.31,
    0.21,
    -0.34,
    0.79,
    -0.34,
    -0.5,
    1,
    -0.18,
    0.04,
    -0.74,
    0.04,
  );
  outline(c, 0.13);
  poly(c, "#fff78c", 0.03, -1.22, 0.46, -1.22, -0.16, -0.13, -0.52, -0.13);
}

function recruiter(c: Ctx, side: Side) {
  box(c, -0.8, -0.92, 1.6, 1.61, 0.18, dark[side], ink, 0.11);
  box(c, -0.92, -1.11, 1.84, 0.42, 0.1, bright[side], ink, 0.11);
  // Twin promotion stripes.
  for (const y of [-0.84, -0.02]) {
    poly(
      c,
      "#ffd251",
      -0.84,
      y + 0.44,
      0,
      y,
      0.84,
      y + 0.44,
      0.84,
      y + 0.95,
      0,
      y + 0.54,
      -0.84,
      y + 0.95,
    );
    outline(c);
    poly(
      c,
      "#fff5a5",
      -0.78,
      y + 0.48,
      0,
      y + 0.08,
      0.78,
      y + 0.48,
      0,
      y + 0.27,
    );
  }
  disk(c, 0.69, 0.51, 0.53, "#19c967", ink, 0.1);
  box(c, 0.35, 0.4, 0.68, 0.22, 0.06, "white");
  box(c, 0.58, 0.17, 0.22, 0.68, 0.06, "white");
}

function barracks(c: Ctx, side: Side, recoil: number) {
  box(c, -0.9, -0.81, 1.8, 1.55, 0.09, team[side], ink, 0.1);
  box(c, -0.53, -0.43, 1.06, 1.24, [0.53, 0.53, 0, 0], ink);
  for (const sign of [-1, 1]) {
    const x = sign * 0.79;
    box(c, x - 0.29, -1.12, 0.58, 1.91, 0.1, dark[side], ink, 0.1);
    box(c, x - 0.23, -1, 0.46, 1.56, 0.05, team[side]);
    box(c, x - 0.33, -1.17, 0.66, 0.45, 0.1, bright[side], ink, 0.1);
    box(c, x - 0.09, -0.43, 0.18, 0.47, 0.09, ink);
  }
  box(c, -0.54, -1.02, 1.08, 0.5, 0.07, "#ffce4c", ink, 0.09);
  box(c, -0.55, 0.66, 1.1, 0.19, 0.04, "#b6cde5", ink);
  c.translate(0, 0.21 + 0.13 * recoil);
  c.scale(0.56, 0.56);
  helmet(c, side);
}

// The drum spans two local units across the strip. Its moving highlight
// wraps around its surface while the two axle caps stay put.
export function paintRoller(
  c: Ctx,
  side: Side,
  bearing: number,
  phase: number,
) {
  c.save();
  c.rotate(bearing);
  box(c, -0.13, -1, 0.26, 2, 0.07, "#ffcf3e", ink, 0.07);
  box(c, -0.46, -0.86, 0.92, 1.72, 0.19, dark[side], ink, 0.11);
  box(c, -0.31, -0.8, 0.68, 1.48, 0.13, team[side]);
  const stripe = 0.23 * Math.sin(phase);
  box(c, stripe - 0.12, -0.76, 0.19, 1.37, 0.09, bright[side]);
  box(c, stripe - 0.07, -0.69, 0.08, 0.48, 0.04, "white");
  c.restore();
}

function rollerLauncher(c: Ctx, side: Side, bearing: number, recoil: number) {
  c.rotate(bearing);
  c.translate(-0.12 * recoil, 0);
  box(c, -0.41, -0.12, 0.65, 1.19, 0.09, "#cedff9", ink, 0.09);
  box(c, -0.36, 0.83, 1.21, 0.24, 0.09, "#cedff9", ink, 0.09);
  box(c, -0.97, -0.33, 1.05, 0.66, 0.22, "#f28d24", ink, 0.1);
  box(c, -0.83, -0.2, 0.73, 0.17, 0.08, "#ffe666");
  c.translate(0.68, -0.03);
  paintRoller(c, side, 0, recoil * Math.PI);
}

function helmet(c: Ctx, side: Side) {
  box(c, -0.83, -0.79, 1.66, 1.49, 0.64, dark[side], ink, 0.14);
  box(c, -0.78, -0.73, 1.54, 1.15, 0.56, team[side]);
  box(c, -0.5, -0.64, 0.7, 0.18, 0.09, bright[side]);
  box(c, -0.42, -0.24, 1.32, 0.68, 0.3, ink);
  for (const x of [-0.09, 0.44]) {
    box(c, x, -0.1, 0.18, 0.33, 0.09, "#fcffff");
  }
}

function runner(c: Ctx, side: Side, bearing: number, phase: number) {
  const stride = Math.sin(phase);
  // Stay upright, leaning into the direction of travel.
  c.scale(Math.cos(bearing) < 0 ? -1 : 1, 1);
  c.translate(0.09, -0.08 * Math.abs(stride));
  c.rotate(0.12 + 0.2 * Math.sin(bearing));
  for (const step of [stride, -stride]) {
    box(c, step * 0.54 - 0.4, 0.56, 0.6, 0.46, 0.2, ink);
    box(c, step * 0.54 - 0.36, 0.81, 0.5, 0.12, 0.06, "#ffcd4d");
  }
  box(c, -0.6, 0, 1.07, 0.76, 0.26, team[side], ink, 0.13);
  poly(
    c,
    "#ffbe34",
    -0.38,
    0.17,
    -1.33,
    -0.12,
    -1.08,
    0.21,
    -1.34,
    0.39,
    -0.31,
    0.57,
  );
  outline(c);
  disk(c, -0.06 - 0.64 * stride, 0.47, 0.26, bright[side], ink, 0.11);
  c.translate(0, -0.39);
  helmet(c, side);
}

function bulldozer(c: Ctx, side: Side, bearing: number, phase: number) {
  c.rotate(bearing);
  for (const sign of [-1, 1]) {
    const y = sign * 0.62;
    box(c, -1.15, y - 0.27, 1.85, 0.54, 0.18, ink);
    for (let i = 0; i < 4; i++) {
      const x = -0.84 + 0.38 * i + 0.07 * Math.sin(phase);
      box(c, x - 0.1, y - 0.15, 0.2, 0.3, 0.04, "#617597");
    }
  }
  box(c, -0.97, -0.57, 1.83, 1.14, 0.22, team[side], ink, 0.12);
  box(c, -0.78, -0.39, 0.79, 0.78, 0.11, bright[side]);
  box(c, -0.31, -0.37, 0.41, 0.74, 0.09, ink);
  box(c, 0.5, -0.94, 0.63, 1.88, 0.1, "#ffb227", ink, 0.12);
  box(c, 0.89, -0.85, 0.16, 1.7, 0.06, "#fff3a5");
  for (const y of [-0.68, 0, 0.68]) disk(c, 0.71, y, 0.07, ink);
}

export function mobile(
  c: Ctx,
  kind: TroopKind,
  side: Side,
  bearing: number,
  phase: number,
) {
  c.save();
  c.lineJoin = "round";
  oval(c, 0, 0.72, 1, 0.28, "#08214455");
  if (kind === "bulldozer") bulldozer(c, side, bearing, phase);
  else if (kind === "runner") runner(c, side, bearing, phase);
  else {
    c.scale(Math.cos(bearing) < 0 ? -1 : 1, 1);
    c.translate(0, 0.06 * Math.sin(phase));
    disk(c, -0.53, -0.82, 0.26, "#ffdd53", ink, 0.11);
    disk(c, 0, 0, 0.87, team[side], ink, 0.15);
    oval(c, 0.17, 0.11, 0.64, 0.41, ink);
    disk(c, 0.24, 0.09, 0.25, "#fff");
    oval(c, -0.2, -0.5, 0.34, 0.12, bright[side]);
  }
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
  const glow = pellet[side];
  c.save();
  c.lineJoin = "round";
  if (kind === "runner" || kind === "bulldozer") {
    mobile(c, kind, side, bearing, Math.PI / 2);
    c.restore();
    return;
  }
  if (kind === "swarm") {
    c.scale(0.64, 0.64);
    c.translate(-0.96, -0.72);
    mobile(c, kind, side, bearing, 0);
    c.translate(1.92, 0);
    mobile(c, kind, side, bearing, 0);
    c.translate(-0.96, 1.53);
    mobile(c, kind, side, bearing, 0);
    c.restore();
    return;
  }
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
  } else if (kind === "starburst") {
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
  } else if (kind === "pinball") pinball(c, side, bearing, recoil);
  else if (kind === "prism") prism(c, side, recoil);
  else if (kind === "thunderbolt") thunderbolt(c, side, recoil);
  else if (kind === "roller") rollerLauncher(c, side, bearing, recoil);
  else if (kind === "recruiter") recruiter(c, side);
  else if (kind === "barracks") barracks(c, side, recoil);
  c.restore();
}
export function shell(
  c: Ctx,
  kind: "mortar" | "starburst",
  side: Side,
  angle: number,
) {
  const glow = pellet[side];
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
