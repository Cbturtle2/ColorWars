import type { Side, TroopKind } from "@openfront/engine-lib/colorwars/Arena";
import { bright, dark, team } from "./Palette";

type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const ink = "#07182f";
const sun = "#fff7a0";
const gold = "#ffc526";
const amber = "#df6208";

function wash(
  c: Ctx,
  x: number,
  y: number,
  u: number,
  v: number,
  ...colors: string[]
) {
  const g = c.createLinearGradient(x, y, u, v);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function armor(
  c: Ctx,
  side: Side,
  x: number,
  y: number,
  r: number,
  facing = 1,
) {
  const g = c.createRadialGradient(
    x - facing * r * 0.43,
    y - r * 0.65,
    0,
    x,
    y,
    r * 1.19,
  );
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.13, bright[side]);
  g.addColorStop(0.48, team[side]);
  g.addColorStop(0.79, dark[side]);
  g.addColorStop(1, ink);
  return g;
}

function stroke(c: Ctx, color: Paint, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function finish(c: Ctx, color: Paint, edge = 0) {
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (edge) stroke(c, ink, edge);
}

function oval(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  color: Paint,
  edge = 0,
  angle = 0,
) {
  c.beginPath();
  c.ellipse(x, y, w, h, angle, 0, 2 * Math.PI);
  finish(c, color, edge);
}

function plate(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: Paint,
  edge = 0,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  finish(c, color, edge);
}

function shadow(c: Ctx, y: number, w: number, h: number) {
  c.save();
  c.translate(0.06, y);
  c.scale(w, h);
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, "#041632b0");
  shadow.addColorStop(0.58, "#08193969");
  shadow.addColorStop(1, "#08163400");
  oval(c, 0, 0, 1, 1, shadow);
  c.restore();
}

function visor(c: Ctx, x: number, y: number) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.moveTo(-0.54, -0.2);
  c.bezierCurveTo(-0.45, -0.4, 0.24, -0.2, 0.52, -0.32);
  c.bezierCurveTo(0.74, -0.04, 0.51, 0.34, 0.27, 0.36);
  c.bezierCurveTo(-0.3, 0.45, -0.71, 0.23, -0.54, -0.2);
  finish(
    c,
    wash(c, 0, -0.34, 0, 0.37, "#5b93cc", "#132f56", "#020a1e", "#123450"),
    0.08,
  );
  c.beginPath();
  c.moveTo(-0.43, -0.14);
  c.quadraticCurveTo(-0.37, -0.25, -0.02, -0.18);
  stroke(c, "#b4ebff", 0.045);
  for (const x of [-0.15, 0.3]) {
    oval(c, x, 0.045, x < 0 ? 0.113 : 0.092, 0.18, "#65deff");
    oval(c, x, 0.01, x < 0 ? 0.097 : 0.078, 0.144, "#fff");
  }
  c.restore();
}

function runner(c: Ctx, side: Side, bearing: number, phase: number) {
  const stride = Math.sin(phase),
    bounce = Math.cos(phase);
  const facing = Math.cos(bearing) < 0 ? -1 : 1;
  shadow(c, 1.03, 1.04, 0.29);
  c.scale(facing, 1);
  c.translate(0.035, -0.075 * Math.abs(stride));

  // The knees lift as the feet pass under the body. The opposite fist
  // swings forward, and the two scarf tails trail the motion.
  function leg(s: number, lift: number) {
    const heelX = -0.16 + s * 0.61 - 0.135 * lift;
    const heelY = 0.89 - 0.18 * Math.max(0, lift) + 0.09 * s;
    c.beginPath();
    c.moveTo(-0.12, 0.51);
    c.lineTo(heelX * 0.62 + 0.11, 0.64 - 0.14 * lift);
    c.lineTo(heelX, heelY);
    stroke(c, ink, 0.33);
    stroke(c, "#456288", 0.153);
    c.save();
    c.translate(heelX, heelY);
    c.rotate(-0.39 - 0.32 * s);
    plate(c, -0.2, -0.16, 0.54, 0.32, 0.14, dark[side], 0.105);
    plate(c, -0.18, 0.035, 0.49, 0.1, 0.05, gold);
    oval(c, 0.125, -0.074, 0.13, 0.045, bright[side]);
    c.restore();
  }
  function fist(s: number) {
    const x = -0.05 + s * 0.78,
      y = 0.44 - 0.13 * s;
    c.beginPath();
    c.moveTo(-0.09, 0.31);
    c.lineTo(x - 0.09, 0.48);
    c.lineTo(x, y);
    stroke(c, ink, 0.33);
    stroke(c, gold, 0.17);
    oval(c, x, y, 0.23, 0.23, armor(c, side, x, y, 0.23, facing), 0.09);
  }
  leg(-stride, bounce);
  fist(stride);
  leg(stride, -bounce);
  oval(
    c,
    -0.08,
    0.32,
    0.49,
    0.41,
    armor(c, side, -0.08, 0.32, 0.49, facing),
    0.11,
    -0.3,
  );
  oval(c, 0.04, 0.48, 0.16, 0.13, gold, 0.067, -0.23);
  c.beginPath();
  c.moveTo(-0.3, 0.11);
  c.bezierCurveTo(-0.73, 0.31, -1.04, -0.27, -1.45, -0.13 + 0.14 * bounce);
  c.lineTo(-1.24, 0.16 + 0.09 * bounce);
  c.lineTo(-1.43, 0.3 + 0.13 * bounce);
  c.bezierCurveTo(-0.95, 0.23, -0.77, 0.69, -0.27, 0.37);
  finish(
    c,
    wash(c, -1.16, -0.06, -1.24, 0.46, sun, gold, "#ff821a", "#be3506"),
    0.085,
  );
  c.beginPath();
  c.moveTo(-1.23, 0.03 + 0.12 * bounce);
  c.quadraticCurveTo(-1, 0.12, -0.8, 0.24);
  stroke(c, "#fff6aa", 0.044);
  fist(-stride);
  oval(
    c,
    -0.045,
    0.105,
    0.55,
    0.19,
    wash(c, 0, 0, 0, 0.28, sun, gold, amber),
    0.073,
    0.09,
  );

  c.translate(0.105, -0.45);
  c.rotate(0.12 + 0.17 * Math.sin(bearing) + 0.035 * bounce);
  oval(c, 0, 0, 0.84, 0.735, armor(c, side, 0, 0, 0.86, facing), 0.115);
  c.beginPath();
  c.ellipse(
    0,
    0,
    0.735,
    0.626,
    0,
    facing > 0 ? 3.64 : 4.96,
    facing > 0 ? 4.46 : 5.78,
  );
  stroke(c, "#ffffffbd", 0.075);
  visor(c, 0.245, 0.167);
  // Gold swept ear guard and the circular hinge over the visor.
  c.beginPath();
  c.moveTo(-0.37, 0.17);
  c.quadraticCurveTo(-0.75, 0.2, -0.97, -0.28);
  c.quadraticCurveTo(-0.75, -0.12, -0.36, -0.17);
  finish(c, wash(c, 0, -0.22, 0, 0.18, sun, gold, amber), 0.067);
  oval(
    c,
    -0.46,
    0.15,
    0.226,
    0.247,
    wash(c, -0.6, -0.04, -0.33, 0.3, sun, gold, amber),
    0.07,
  );
  oval(c, -0.46, 0.15, 0.108, 0.116, ink);
  oval(c, -0.49, 0.105, 0.048, 0.046, "#fff");
}

function bulldozer(c: Ctx, side: Side, bearing: number, phase: number) {
  const cs = Math.cos(bearing),
    sn = Math.sin(bearing);
  const advance = (phase / (2 * Math.PI)) % 1;
  shadow(c, 0.37, 1.36, 0.87);
  c.scale(0.9, 0.9);
  // Project each horizontal layer separately. The vertical distance between
  // roof, windshield, hood and tracks stays upright as the vehicle turns.
  function layer(z: number) {
    c.save();
    c.translate(0, 0.33 - z);
    c.scale(1, 0.73);
    c.rotate(bearing);
  }
  function light(size: number, ...colors: string[]) {
    const x = (cs + sn) * 0.8 * size,
      y = (cs - sn) * 0.8 * size;
    return wash(c, -x, -y, x, y, ...colors);
  }
  function tracks() {
    layer(0.04);
    plate(c, -1.17, -0.97, 1.96, 1.94, 0.23, ink, 0.1);
    c.restore();
    layer(0.21);
    const steel = light(1.1, "#aecbe0", "#435578", "#243952");
    for (const y of [-0.75, 0.75]) {
      plate(c, -1.19, y - 0.25, 1.95, 0.5, 0.17, ink, 0.095);
      for (let i = 0; i < 7; i++) {
        const x = -0.91 + (i - advance) * 0.245;
        plate(c, x, y - 0.188, 0.166, 0.376, 0.052, steel);
        plate(c, x + 0.025, y - 0.16, 0.042, 0.32, 0.02, "#c4dfef94");
      }
    }
    c.restore();
    layer(0.33);
    plate(
      c,
      -1.07,
      -0.61,
      1.93,
      1.22,
      0.19,
      light(1, bright[side], team[side], dark[side]),
      0.095,
    );
    for (const y of [-0.68, 0.68]) {
      plate(c, -0.17, y - 0.094, 1.2, 0.188, 0.07, "#adc0d9", 0.07);
      plate(c, -0.26, y - 0.15, 0.66, 0.3, 0.105, gold, 0.065);
      oval(c, -0.1, y, 0.082, 0.082, ink);
    }
    c.restore();
  }
  function cab() {
    layer(0.51);
    plate(c, -0.91, -0.54, 1.19, 1.08, 0.19, ink, 0.1);
    c.restore();
    layer(0.7);
    plate(
      c,
      -0.95,
      -0.55,
      1.28,
      1.1,
      0.18,
      light(0.77, "#acfafa", "#457eb2", "#143560", "#081126"),
      0.097,
    );
    plate(c, -0.49, -0.45, 0.084, 0.89, 0.03, ink);
    plate(c, -0.28, 0.31, 0.21, 0.08, 0.04, "#bcfaffce");
    for (const y of [-0.39, 0.39]) {
      plate(c, 0.16, y - 0.06, 0.26, 0.12, 0.05, sun, 0.056);
    }
    c.restore();
    // Upright cage bars wrap the smoked cab glass.
    for (const x of [-0.82, 0.21])
      for (const y of [-0.43, 0.43]) {
        const u = x * cs - y * sn,
          v = 0.73 * (x * sn + y * cs);
        c.beginPath();
        c.moveTo(u, v - 0.21);
        c.lineTo(u, v - 0.59);
        stroke(c, ink, 0.153);
        stroke(c, "#92a9b9", 0.06);
      }
    layer(0.96 + Math.sin(phase * 2) * 0.015);
    plate(
      c,
      -1,
      -0.58,
      1.18,
      1.16,
      0.17,
      light(0.77, bright[side], team[side], dark[side]),
      0.13,
    );
    plate(
      c,
      -0.89,
      -0.47,
      0.96,
      0.94,
      0.12,
      light(0.69, "#efffff", bright[side], team[side], dark[side]),
    );
    for (const y of [-0.19, 0, 0.19])
      plate(c, -0.74, y - 0.045, 0.42, 0.09, 0.04, ink);
    oval(c, -0.02, -0.33, 0.146, 0.18, gold, 0.066);
    oval(c, -0.037, -0.389, 0.078, 0.088, sun);
    c.restore();
  }
  function blade() {
    // Curved orange cutting face, steel teeth, and a chunky yellow top lip.
    layer(0.02);
    plate(c, 0.89, -1.14, 0.49, 2.28, 0.13, ink, 0.1);
    for (let i = -2; i <= 2; i++)
      plate(c, 1.28, i * 0.41 - 0.14, 0.2, 0.28, 0.05, "#bbdbec", 0.064);
    c.restore();
    layer(0.24);
    plate(c, 0.8, -1.16, 0.61, 2.32, 0.1, amber, 0.11);
    c.restore();
    layer(0.5);
    c.beginPath();
    c.moveTo(0.84, -1.16);
    c.quadraticCurveTo(0.46, 0, 0.84, 1.16);
    c.lineTo(1.4, 1.16);
    c.quadraticCurveTo(1.04, 0, 1.4, -1.16);
    finish(
      c,
      wash(c, 0.66, 0, 1.29, 0, "#e07008", gold, sun, "#ffbb10"),
      0.106,
    );
    c.beginPath();
    c.moveTo(1.2, -1);
    c.quadraticCurveTo(0.91, 0, 1.2, 1);
    stroke(c, "#ffffffc7", 0.08);
    for (const y of [-0.93, 0.93]) oval(c, 0.94, y, 0.093, 0.106, ink);
    for (const y of [-0.29, 0, 0.29]) {
      c.beginPath();
      c.moveTo(0.75, y + 0.053);
      c.lineTo(0.94, y - 0.045);
      stroke(c, ink, 0.086);
    }
    c.restore();
  }
  if (sn < -0.45) blade();
  tracks();
  cab();
  if (sn >= -0.45) blade();
}

function drone(c: Ctx, side: Side, bearing: number, phase: number) {
  const facing = Math.cos(bearing) < 0 ? -1 : 1;
  const beat = Math.sin(phase * 2.35);
  shadow(c, 0.81, 0.86, 0.26);
  c.scale(facing, 1);
  c.translate(0, 0.095 * Math.sin(phase));
  c.rotate(0.18 * Math.sin(bearing) + 0.053 * Math.cos(phase));
  c.beginPath();
  c.moveTo(-0.39, -0.35);
  c.lineTo(-1.17, 0.28);
  c.lineTo(-0.29, 0.43);
  finish(c, gold, 0.096);
  for (const s of [-1, 1]) {
    c.save();
    c.translate(s * 0.28, -0.39);
    c.rotate(s * (0.79 + 0.29 * beat));
    const wing = wash(c, -0.33, -0.68, 0.3, -0.13, sun, "#fff", gold, amber);
    oval(c, 0, -0.44, 0.32, 0.625, wing, 0.104);
    oval(c, -0.095, -0.613, 0.089, 0.267, "#fff9");
    c.restore();
  }
  c.beginPath();
  c.moveTo(0, -0.53);
  c.quadraticCurveTo(0.04, -0.91, 0.21 + 0.08 * beat, -0.96);
  stroke(c, ink, 0.101);
  oval(c, 0.21 + 0.08 * beat, -0.96, 0.117, 0.117, gold, 0.073);
  oval(c, 0.02, 0, 0.808, 0.71, armor(c, side, 0, 0, 0.84, facing), 0.117);
  c.beginPath();
  c.ellipse(0, 0, 0.713, 0.6, 0, 2.34, 3.83);
  stroke(c, gold, 0.131);
  c.save();
  c.translate(0.19, 0.044);
  c.scale(1.07, 1.14);
  visor(c, 0, 0);
  c.restore();
  oval(
    c,
    -0.245 * facing,
    -0.456,
    0.174,
    0.071,
    "#ffffffd4",
    0,
    -0.38 * facing,
  );
}

export function mobile(
  c: Ctx,
  kind: TroopKind,
  side: Side,
  bearing: number,
  phase: number,
) {
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  if (kind === "runner") runner(c, side, bearing, phase);
  else if (kind === "bulldozer") bulldozer(c, side, bearing, phase);
  else drone(c, side, bearing, phase);
  c.restore();
}
