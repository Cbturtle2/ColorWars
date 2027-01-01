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

export function weaponModel(
  m: Model,
  kind: "cannon" | "mortar" | "starburst",
  spin: number,
  recoil: number,
) {
  base(m);
  if (kind === "cannon") cannon(m, recoil);
  else if (kind === "mortar") mortar(m, recoil);
  else starburst(m, spin, recoil);
}
