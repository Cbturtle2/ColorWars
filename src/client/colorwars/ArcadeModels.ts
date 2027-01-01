import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

// Steel plinth, turntable, inlaid team band and anchor bolts.
function base(m: Model) {
  m.tube("ink", [0, 0, 0.03], [0, 0, 0.21], 1.05, 1.09, 12);
  m.tube("steel", [0, 0, 0.17], [0, 0, 0.27], 1.095, 1.07, 12);
  m.tube("team", [0, 0, 0.265], [0, 0, 0.48], 1.07, 0.97, 12);
  m.tube("shade", [0, 0, 0.48], [0, 0, 0.54], 0.97, 0.92, 12);
  m.tube("ink", [0, 0, 0.54], [0, 0, 0.57], 0.79);
  for (let i = 0; i < 10; i++) {
    const t = (i * Math.PI) / 5;
    m.ball(
      i % 2 ? "white" : "gold",
      Math.sin(t) * 0.864,
      Math.cos(t) * 0.864,
      0.541,
      0.056,
      0.056,
      0.04,
    );
  }
}

function cannon(m: Model, kick: number) {
  const y = -kick * 0.16;
  m.ball("team", 0, -0.1, 0.85, 0.76, 0.7, 0.58);
  for (const s of [-1, 1]) {
    m.tube("shade", [s * 0.56, 0, 1.04], [s * 0.74, 0, 1.04], 0.39);
    m.tube("gold", [s * 0.73, 0, 1.04], [s * 0.8, 0, 1.04], 0.265);
    m.tube("ink", [s * 0.8, 0, 1.04], [s * 0.82, 0, 1.04], 0.13, 0.13, 6);
  }
  const at = (d: number): Vertex => [0, y + d, 1.22 + 0.085 * d];
  m.ball("shade", 0, y - 0.49, 1.18, 0.53, 0.43, 0.53);
  m.tube("team", at(-0.58), at(0.13), 0.549, 0.52);
  m.tube("gold", at(-0.48), at(-0.37), 0.57);
  m.tube("gold", at(0.08), at(0.24), 0.55);
  m.tube("team", at(0.24), at(0.66), 0.445, 0.4);
  m.tube("team", at(0.66), at(0.99), 0.4, 0.43, 0, 0.285);
  m.tube("shade", at(0.91), at(1), 0.46, 0.47, 0, 0.285);
  m.tube("gold", at(1), at(1.22), 0.495, 0.5, 0, 0.285);
  m.tube("ink", at(0.65), at(0.67), 0.295);
  m.tube("ink", at(1.22), at(1.24), 0.377, 0.374, 0, 0.288);
}

// A pair of short, flared bores slide back together through the pump
// handle. The tall fins distinguish this turret from behind.
function shotgun(m: Model, kick: number) {
  m.box("shade", 0, -0.14, 0.83, 1.73, 1.13, 0.6, 0.2);
  m.box("team", 0, -0.35, 1.2, 1.82, 0.96, 0.96, 0.22);
  m.box("gold", 0, 0.57, 0.88, 1.58, 0.45, 0.26, 0.11);
  for (const s of [-1, 1]) {
    m.box("gold", 0.72 * s, -0.55, 1.56, 0.16, 0.52, 0.56, 0.07);
    m.tube("ink", [s * 0.77, -0.09, 1.04], [s * 0.94, -0.09, 1.04], 0.34);
    m.tube("orange", [s * 0.94, -0.09, 1.04], [s * 0.99, -0.09, 1.04], 0.235);
    const at = (y: number): Vertex => [
      s * 0.435,
      y - 0.22 * kick,
      1.26 + 0.09 * y,
    ];
    m.tube("ink", at(-0.22), at(0.12), 0.425);
    m.tube("team", at(0.12), at(0.78), 0.4, 0.34);
    m.tube("orange", at(0.52), at(0.68), 0.385);
    m.tube("ink", at(0.74), at(0.8), 0.35);
    m.tube("gold", at(0.76), at(1.05), 0.34, 0.43, 0, 0.23);
    m.tube("ink", at(1.05), at(1.09), 0.34, 0.33, 0, 0.23);
  }
}

function mortar(m: Model, kick: number) {
  const z = 1.63 - kick * 0.19;
  m.tube("team", [0, 0, 0.46], [0, 0, 0.88], 0.45, 0.708);
  m.tube("team", [0, 0, 0.88], [0, 0, z - 0.28], 0.708, 0.756, 0, 0.565);
  m.tube("shade", [0, 0, z - 0.39], [0, 0, z - 0.27], 0.78, 0.78, 0, 0.565);
  m.tube("gold", [0, 0, z - 0.28], [0, 0, z], 0.8, 0.895, 0, 0.565);
  m.tube("sand", [0, 0, z], [0, 0, z + 0.038], 0.895, 0.83, 0, 0.565);
  m.tube("ink", [0, 0, z - 0.34], [0, 0, z + 0.045], 0.651, 0.66, 0, 0.56);
  m.tube("orange", [0, 0, z - 0.35], [0, 0, z - 0.33], 0.56);
  m.tube("gold", [0, 0, z - 0.33], [0, 0, z - 0.32], 0.42);
  for (const s of [-1, 1]) {
    m.box("shade", s * 0.794, 0, 0.73, 0.238, 0.65, 0.74, 0.105);
    m.tube("steel", [s * 0.75, 0, 0.92], [s * 0.975, 0, 0.92], 0.34);
    m.tube("gold", [s * 0.97, 0, 0.92], [s * 1.044, 0, 0.92], 0.23, 0.22, 8);
    m.tube("ink", [s * 1.042, 0, 0.92], [s * 1.06, 0, 0.92], 0.09, 0.09, 6);
  }
  for (let i = -1; i <= 1; i++)
    m.box("gold", i * 0.18, 0.69, 0.84, 0.077, 0.075, 0.235, 0.012);
}

// A bevelled star spins on a tilted axle between two support arms.
function starburst(m: Model, spin: number, kick: number) {
  for (const s of [-1, 1]) {
    m.box("team", s * 0.74, -0.14, 0.93, 0.33, 0.44, 1.04, 0.11);
    m.ball("gold", s * 0.74, -0.14, 1.39, 0.14);
  }
  const star = (x: number, y: number, d: number): Vertex => [
    x,
    0.12 + d * 0.91 - y * 0.41,
    1.24 + 0.1 * kick + y * 0.91 + d * 0.41,
  ];
  const point = (i: number, d: number): Vertex => {
    const a = spin + (Math.PI * i) / 5;
    const r = i % 2 ? 0.525 : 1.04;
    return star(Math.sin(a) * r, Math.cos(a) * r, d);
  };
  m.tube("shade", star(0, 0, -0.52), star(0, 0, -0.18), 0.64);
  for (let i = 0; i < 10; i++) {
    const a = point(i, 0.03),
      b = point(i + 1, 0.03);
    m.face("orange", a, b, point(i + 1, -0.23), point(i, -0.23));
    m.face(i % 2 ? "orange" : "gold", a, b, star(0, 0, 0.45));
  }
  m.tube("sand", star(0, 0, 0.27), star(0, 0, 0.39), 0.435);
  m.tube("ink", star(0, 0, 0.39), star(0, 0, 0.42), 0.37);
  m.ball("team", ...star(0, 0, 0.39), 0.321, 0.293, 0.321);
}

// The raised badge tilts up toward the camera to keep the bolt legible.
function powerBadge(m: Model) {
  m.tube("shade", [0, 0.16, 0.57], [0, 0.68, 0.765], 0.64, 0.69);
  m.tube("light", [0, 0.68, 0.765], [0, 0.72, 0.78], 0.69, 0.65);
  m.tube("ink", [0, 0.72, 0.78], [0, 0.74, 0.7875], 0.59);
  const bolt = [
    [-0.07, 0.4],
    [0.29, 0.4],
    [0.03, 0.1],
    [0.39, 0.1],
    [-0.21, -0.47],
    [-0.06, -0.1],
    [-0.38, -0.1],
  ];
  const layer = (y: number) =>
    bolt.map(([x, z]): Vertex => [x, y - 0.375 * z, 0.79 + z]);
  const back = layer(0.73);
  const face = layer(0.82);
  for (let i = 0; i < face.length; i++) {
    const j = (i + 1) % face.length;
    m.face("orange", back[i], back[j], face[j], face[i]);
  }
  const [a, b, c, d, e, f, g] = face;
  m.face("gold", a, b, c, g);
  m.face("gold", g, c, d, f);
  m.face("gold", d, e, f);
}

function generator(m: Model) {
  // Insulated base, rounded metal housing and cooling vents.
  m.box("ink", 0, -0.11, 0.15, 1.96, 1.36, 0.3, 0.1);
  m.box("team", 0, -0.12, 0.77, 1.87, 1.23, 1.24, 0.14);
  m.box("shade", 0, -0.12, 1.21, 1.91, 1.28, 0.16);
  m.box("team", 0, -0.12, 1.32, 1.96, 1.34, 0.22, 0.09);
  for (const z of [0.55, 0.76, 0.97]) {
    m.box("shade", -0.925, -0.12, z, 0.085, 0.68, 0.105);
  }
  m.box("shade", 0, 0.265, 1.43, 0.78, 0.22, 0.07);
  for (const x of [-0.22, 0, 0.22]) {
    m.box("glass", x, 0.265, 1.475, 0.16, 0.14, 0.055);
  }
  // A pair of ribbed ceramic insulators and metal terminals.
  for (const x of [-0.53, 0.53]) {
    const y = -0.19;
    m.tube("ink", [x, y, 1.41], [x, y, 1.54], 0.37, 0.32);
    m.tube("steel", [x, y, 1.5], [x, y, 1.92], 0.18);
    for (const z of [1.53, 1.71]) {
      m.tube("white", [x, y, z], [x, y, z + 0.11], 0.32, 0.26);
    }
    m.ball("gold", x, y, 1.94, 0.238, 0.238, 0.19);
  }
  powerBadge(m);
}

export function arcadeModel(
  m: Model,
  kind: Kind,
  spin: number,
  recoil: number,
) {
  if (kind === "generator") return generator(m);
  base(m);
  if (kind === "cannon") cannon(m, recoil);
  else if (kind === "shotgun") shotgun(m, recoil);
  else if (kind === "mortar") mortar(m, recoil);
  else starburst(m, spin, recoil);
}
