import type { Side } from "@openfront/engine-lib/colorwars/Arena";
import { bright, dark, team } from "./Palette";

type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const ink = "#0b1d38";
const elevation = (58 * Math.PI) / 180;
const rise = Math.sin(elevation);
const toward = Math.cos(elevation);
const eye = 24;
const halfPi = Math.PI / 2;

function finish(c: Ctx, fill: Paint, edge = 0) {
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (edge) {
    c.strokeStyle = ink;
    c.lineWidth = edge;
    c.stroke();
  }
}

function oval(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  paint: Paint,
  edge = 0,
) {
  c.beginPath();
  c.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  finish(c, paint, edge);
}

function turret(c: Ctx, side: Side, x: number, y: number, angle: number) {
  const dome = c.createRadialGradient(-0.36, -0.56, 0, 0, -0.14, 0.86);
  dome.addColorStop(0, "#fff");
  dome.addColorStop(0.19, bright[side]);
  dome.addColorStop(0.54, team[side]);
  dome.addColorStop(0.86, dark[side]);
  dome.addColorStop(1, ink);
  oval(c, 0, -0.13, 0.84, 0.73, dome, 0.089);

  // Shadow of the elevated barrel on the revolving mount.
  c.save();
  c.clip();
  c.translate(0.09, -0.06);
  c.rotate(angle);
  oval(c, 0.32, 0, 1.03, 0.49, "#041a476b");
  c.restore();

  // The two brass pivots rotate on a horizontal axle perpendicular to the bore.
  for (const offset of [-0.63, 0.63]) {
    const d = eye / (eye - offset * x * toward);
    const px = -offset * y * d,
      py = offset * x * rise * d - 0.15;
    const bolt = c.createRadialGradient(
      px - 0.09,
      py - 0.12,
      0,
      px,
      py,
      0.26 * d,
    );
    bolt.addColorStop(0, "#fffbd0");
    bolt.addColorStop(0.45, "#ffd638");
    bolt.addColorStop(1, "#b34408");
    oval(c, px, py, 0.255 * d, 0.25 * d, bolt, 0.06);
    oval(c, px, py, 0.125 * d, 0.12 * d, dark[side], 0.055);
  }
}

// In view coordinates aligned with the projected barrel, an axial point t
// with radial offset v towards the eye has depth t*z + v*span. Projecting
// the entire circular cross-section gives this ellipse. Its signed width
// also determines which end of the tube faces the camera.
function rim(t: number, radius: number, z: number, span: number) {
  const distance = eye - t * z;
  const denom = distance * distance - (span * radius) ** 2;
  return {
    x: (eye * span * (t * distance - z * radius * radius)) / denom,
    w: (eye * radius * (eye * z - t)) / denom,
    h: (eye * radius) / Math.sqrt(denom),
  };
}

type Rim = ReturnType<typeof rim>;

function cylinder(c: Ctx, a: Rim, b: Rim, fill: Paint) {
  c.beginPath();
  c.ellipse(a.x, 0, Math.abs(a.w), a.h, 0, halfPi, 3 * halfPi);
  c.ellipse(b.x, 0, Math.abs(b.w), b.h, 0, -halfPi, halfPi);
  finish(c, fill, 0.067);
}

// The reflected stripe slides around the tube as its axis turns under
// a stationary light. Both edges darken towards the silhouette.
function metal(
  c: Ctx,
  r: number,
  focus: number,
  shade: string,
  body: string,
  light: string,
) {
  const g = c.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, shade);
  g.addColorStop(focus * 0.44, body);
  g.addColorStop(focus - 0.085, light);
  g.addColorStop(focus, "#fffef2");
  g.addColorStop(focus + 0.079, light);
  g.addColorStop(focus + (1 - focus) * 0.47, body);
  g.addColorStop(1, shade);
  return g;
}

function cap(
  c: Ctx,
  r: Rim,
  muzzle: boolean,
  side: Side,
  along: number,
  lateral: number,
) {
  const w = Math.abs(r.w);
  if (w < 0.017) return;
  // Span the ellipse along the projected light direction. Highlights stay
  // in the upper left even when the barrel points all the way to the left.
  const reach =
    Math.hypot(along * w, lateral * r.h) / (along * along + lateral * lateral);
  const dx = along * reach,
    dy = lateral * reach;
  const gold = c.createLinearGradient(r.x + dx, dy, r.x - dx, -dy);
  gold.addColorStop(0, "#fffac4");
  gold.addColorStop(0.48, "#ffcc38");
  gold.addColorStop(1, "#d76612");
  oval(c, r.x, 0, w, r.h, gold, 0.054);
  const bore = c.createLinearGradient(r.x + dx, dy, r.x - dx, -dy);
  bore.addColorStop(0, "#020817");
  bore.addColorStop(0.62, "#0a1731");
  bore.addColorStop(1, "#638ab8");
  oval(c, r.x, 0, w * 0.72, r.h * 0.72, bore, 0.03);
  if (!muzzle) {
    oval(c, r.x, 0, w * 0.58, r.h * 0.58, dark[side]);
    oval(c, r.x, 0, w * 0.32, r.h * 0.32, gold);
  }
}

function flash(c: Ctx, tip: Rim, strength: number, span: number) {
  c.save();
  c.translate(tip.x, 0);
  c.scale(strength * span, strength);
  for (const color of ["#ff9716", "#fffcc0"]) {
    c.beginPath();
    c.moveTo(0, -0.13);
    c.lineTo(0.46, -0.32);
    c.lineTo(0.36, -0.115);
    c.lineTo(0.95, 0);
    c.lineTo(0.36, 0.115);
    c.lineTo(0.46, 0.32);
    c.lineTo(0, 0.13);
    finish(c, color);
    c.scale(0.74, 0.62);
  }
  c.restore();
}

// Recover the cylinder's local yaw from its projected screen angle.
export function cannon3D(c: Ctx, side: Side, angle: number, recoil: number) {
  const across = Math.cos(angle),
    deep = Math.sin(angle) / rise;
  const length = Math.hypot(across, deep);
  const x = across / length,
    y = deep / length;
  const z = y * toward;
  const span = Math.sqrt(1 - z * z);
  c.save();
  c.lineJoin = "round";
  turret(c, side, x, y, angle);
  c.translate(0, -0.245);
  c.rotate(angle);

  // Project the camera/light half-vector onto the barrel's normal plane.
  const lateral = (0.32 * y * rise - 0.56 * x) / span;
  const along = -(0.32 * x + 0.56 * y * rise) / span;
  const normal = 0.78 * span - z * along;
  const focus = 0.5 + (0.38 * lateral) / Math.hypot(lateral, normal);
  const brass = metal(c, 0.45, focus, "#9d3709", "#ffac16", "#ffe574");
  const enamel = metal(c, 0.38, focus, dark[side], team[side], bright[side]);
  const kick = recoil * 0.135;
  const rear = rim(-0.61 - kick, 0.405, z, span);
  const tip = rim(1.33 - kick, 0.445, z, span);
  const flare = recoil > 0.35;
  if (flare && tip.w <= 0) flash(c, tip, recoil, span);

  const barrel = () => {
    const a = rim(0.17 - kick, 0.338, z, span);
    const b = rim(0.89 - kick, 0.338, z, span);
    cylinder(c, a, b, enamel);
  };
  const breech = () => {
    cylinder(c, rear, rim(0.17 - kick, 0.405, z, span), enamel);
    cylinder(
      c,
      rim(-0.1 - kick, 0.46, z, span),
      rim(0.17 - kick, 0.46, z, span),
      brass,
    );
    if (rear.w < 0) cap(c, rear, false, side, along, lateral);
  };
  const muzzle = () => {
    cylinder(c, rim(0.89 - kick, 0.445, z, span), tip, brass);
    if (tip.w > 0) cap(c, tip, true, side, along, lateral);
  };
  // Draw the coaxial sections from back to front, then the near face.
  if (z > 0) {
    breech();
    barrel();
    muzzle();
  } else {
    muzzle();
    barrel();
    breech();
  }
  if (flare && tip.w > 0) flash(c, tip, recoil, span);
  c.restore();
}
