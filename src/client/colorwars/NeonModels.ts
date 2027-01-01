import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Paint, Vertex } from "./Model";

// Levitation coils leave a strip of daylight beneath each emitter.
function coil(m: Model, paint: Paint, z: number, r: number, thickness: number) {
  m.tube(paint, [0, 0, z], [0, 0, z + thickness], r, r - 0.025, 28, r - 0.14);
}

function railgun(m: Model, kick: number) {
  coil(m, "team", 0.08, 1.12, 0.12);
  m.tube("shade", [0, 0, 0.36], [0, 0, 0.56], 0.71, 0.93);
  m.tube("team", [0, 0, 0.56], [0, 0, 0.67], 0.93, 0.86);
  m.ball("team", 0, -0.26, 0.87, 0.7, 0.6, 0.48);
  const y = -kick * 0.19;
  // The projectile travels in the gap between two superconducting rails.
  m.box("team", 0, y - 0.58, 1.21, 1.34, 0.67, 0.79, 0.19);
  m.box("gold", 0, y - 0.56, 1.61, 0.68, 0.19, 0.05, 0.025);
  for (const s of [-1, 1]) {
    const x = s * 0.475;
    m.box("shade", x, y + 0.285, 1.24, 0.45, 1.87, 0.62, 0.15);
    m.box("team", x, y + 0.29, 1.49, 0.38, 1.75, 0.24, 0.09);
    m.box("glass", x * 0.58, y + 0.43, 1.36, 0.072, 1.53, 0.13, 0.02);
    m.box("team", s * 0.7, y + 0.18, 1.15, 0.16, 1.13, 0.34, 0.065);
    m.box("orange", x, y + 1.21, 1.25, 0.21, 0.06, 0.32, 0.03);
  }
  m.tube("gold", [0, y - 0.16, 1.29], [0, y + 0.95, 1.29], 0.18, 0.09);
  m.ball("glass", 0, y + 1.01, 1.3, 0.23);
  m.ball("white", 0, y + 1.14, 1.38, 0.13);
}

function shotgun(m: Model, kick: number) {
  // Two plasma chambers have independent field coils at the muzzle.
  coil(m, "team", 0.07, 0.96, 0.135);
  m.tube("shade", [0, 0, 0.34], [0, 0, 0.69], 0.85, 0.52, 8);
  m.tube("team", [0, 0, 0.65], [0, 0, 0.79], 0.53, 0.61, 8);
  m.box("steel", 0, -0.28, 1.1, 1.85, 0.49, 0.76, 0.18);
  for (const s of [-1, 1]) {
    const at = (y: number): Vertex => [
      s * 0.54,
      y - 0.31 * kick - 0.052,
      1.21 + y * 0.21,
    ];
    m.ball("team", ...at(-0.41), 0.429);
    m.tube("team", at(-0.44), at(0.38), 0.43, 0.48, 20);
    m.tube("gold", at(0.39), at(0.47), 0.47, 0.46, 20);
    m.tube("shade", at(0.48), at(0.85), 0.47, 0.431, 20, 0.29);
    m.tube("team", at(0.75), at(0.96), 0.499, 0.51, 20, 0.35);
    m.tube("glass", at(0.966), at(1.02), 0.425, 0.41, 20, 0.288);
    m.ball("gold", ...at(0.75), 0.17);
    m.box(
      "glass",
      s * 0.54,
      -0.232 - 0.31 * kick,
      1.67,
      0.09,
      0.46,
      0.044,
      0.02,
    );
  }
}

function mortar(m: Model, kick: number) {
  m.tube("shade", [0, 0, 0.11], [0, 0, 0.29], 1.06, 0.89, 8);
  coil(m, "team", 0.1, 1.15, 0.13);
  const top = 1.81 - kick * 0.26;
  m.tube("team", [0, 0, 0.27], [0, 0, top - 0.56], 0.39, 0.66);
  m.tube("gold", [0, 0, top - 0.56], [0, 0, top - 0.47], 0.66, 0.72);
  m.tube("shade", [0, 0, top - 0.47], [0, 0, top - 0.22], 0.72, 0.8, 28, 0.57);
  m.tube("team", [0, 0, top - 0.22], [0, 0, top - 0.12], 0.8, 0.82, 28, 0.57);
  m.tube("glass", [0, 0, top - 0.1], [0, 0, top - 0.05], 0.7, 0.72, 28, 0.58);
  coil(m, "team", top - 0.12, 0.92, 0.18);
  // Four free-standing magnetic vanes cradle the floating barrel.
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    const p = (r: number, z: number): Vertex => [
      r * Math.cos(a),
      r * Math.sin(a),
      z,
    ];
    m.tube("team", p(0.83, 0.18), p(1.07, 0.92), 0.25, 0.19, 6);
    m.tube("glass", p(1.07, 0.92), p(1.1, 1.02), 0.18, 0.15, 6);
    m.tube("team", p(1.1, 1.02), p(1.13, 1.23), 0.17, 0.045, 6);
  }
}

function starburst(m: Model, spin: number, kick: number) {
  coil(m, "team", 0.05, 1.02, 0.14);
  coil(m, "gold", 0.29, 0.76, 0.09);
  // The rotor is a five-fold turbine. Each swept blade carries a lit spine.
  const point = (a: number, r: number, d: number): Vertex => [
    Math.sin(a) * r,
    0.1 + d * 0.85 - 0.52 * Math.cos(a) * r,
    1.13 + kick * 0.12 + d * 0.52 + 0.85 * Math.cos(a) * r,
  ];
  for (let i = 0; i < 5; i++) {
    const a = spin + i * Math.PI * 0.4;
    const corners = (d: number) => [
      point(a - 0.51, 0.31, d),
      point(a - 0.35, 0.84, d),
      point(a, 1.16, d),
      point(a + 0.32, 0.42, d),
    ];
    const back = corners(-0.15),
      face = corners(0.1);
    for (let j = 0; j < 4; j++) {
      const n = (j + 1) % 4;
      m.face("shade", back[j], back[n], face[n], face[j]);
    }
    m.face("team", ...face);
    m.face(
      "glass",
      point(a - 0.16, 0.48, 0.11),
      point(a - 0.23, 0.77, 0.11),
      point(a - 0.04, 1.04, 0.11),
    );
    m.tube("gold", face[2], face[3], 0.025, 0.066, 6);
  }
  m.tube("team", point(0, 0, -0.27), point(0, 0, 0.24), 0.46, 0.48, 24, 0.31);
  m.tube("orange", point(0, 0, 0.24), point(0, 0, 0.33), 0.34, 0.31, 24, 0.24);
  m.ball("glass", ...point(0, 0, 0.27), 0.21);
}

function generator(m: Model) {
  // Two floating orbital arcs surround a suspended lightning discharge.
  m.tube("team", [0, 0, 0.06], [0, 0, 0.26], 0.94, 1.15, 12);
  m.tube("shade", [0, 0, 0.26], [0, 0, 0.37], 1.15, 0.83, 12);
  coil(m, "glass", 0.45, 0.71, 0.04);
  const at = (d: number): Vertex => [0, 0.86 * d, 1.28 + 0.51 * d];
  m.tube("team", at(-0.2), at(0.07), 1.03, 1.06, 36, 0.84);
  m.tube("shade", at(0.07), at(0.18), 1.06, 0.98, 36, 0.89);
  m.tube("gold", at(0.1), at(0.15), 0.8, 0.8, 36, 0.73);
  for (const s of [-1, 1]) {
    m.ball("team", s * 0.99, 0, 1.28, 0.24);
    m.ball("glass", s * 0.99, 0.18, 1.36, 0.097);
  }
  const arc = (x: number, v: number, d: number): Vertex => [
    x,
    0.86 * d - 0.51 * v,
    1.28 + 0.51 * d + 0.86 * v,
  ];
  const points = [
    [0.07, 0.67],
    [0.43, 0.67],
    [0.02, 0.14],
    [0.48, 0.14],
    [-0.27, -0.76],
    [-0.08, -0.17],
    [-0.48, -0.17],
  ];
  const layer = (d: number) => points.map(([x, v]) => arc(x, v, d));
  const back = layer(-0.11),
    front = layer(0.2);
  for (let i = 0; i < 7; i++) {
    const j = (i + 1) % 7;
    m.face("team", back[i], back[j], front[j], front[i]);
  }
  const [a, b, c, d, e, f, g] = front;
  m.face("glass", a, b, c, g);
  m.face("glass", g, c, d, f);
  m.face("glass", d, e, f);
}

export function neonModel(m: Model, kind: Kind, spin: number, kick: number) {
  switch (kind) {
    case "cannon":
      return railgun(m, kick);
    case "shotgun":
      return shotgun(m, kick);
    case "mortar":
      return mortar(m, kick);
    case "starburst":
      return starburst(m, spin, kick);
    case "generator":
      return generator(m);
  }
}
