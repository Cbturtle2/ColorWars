import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Paint, Vertex } from "./Model";

const tau = Math.PI * 2;
const sprinkles: Paint[] = ["red", "glass", "green", "gold", "steel"];

function cherry(m: Model, x: number, y: number, z: number) {
  m.ball("red", x, y, z, 0.198, 0.202, 0.187);
  m.ball("sand", x - 0.081, y + 0.097, z + 0.106, 0.046);
  m.tube("brown", [x, y, z + 0.144], [x + 0.091, y - 0.036, z + 0.352], 0.031);
  m.ball("green", x + 0.144, y - 0.017, z + 0.266, 0.144, 0.079, 0.064);
}

// A rolled sponge with jam filling, piped cream and biscuit wheels.
function cannon(m: Model, kick: number) {
  const y = -0.167 * kick;
  m.box("shade", 0, -0.036, 0.426, 1.518, 1.231, 0.539, 0.15);
  for (const s of [-1, 1]) {
    const wheel = (x: number): Vertex => [s * x, 0, 0.596];
    m.tube("brown", wheel(0.58), wheel(0.872), 0.59);
    m.tube("sand", wheel(0.696), wheel(0.81), 0.616);
    m.ball("team", ...wheel(0.91), 0.162, 0.57, 0.57);
    m.ball("sand", ...wheel(1.057), 0.054, 0.161, 0.161);
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6;
      m.ball(
        "brown",
        s * 1.024,
        0.368 * Math.cos(a),
        0.596 + 0.368 * Math.sin(a),
        0.061,
      );
    }
  }
  const at = (d: number): Vertex => [0, d + y, 1.139 + 0.108 * d];
  m.ball("team", ...at(-0.48), 0.625, 0.451, 0.614);
  m.tube("team", at(-0.525), at(0.674), 0.634, 0.578);
  m.tube("sand", at(0.621), at(0.805), 0.592, 0.574, 0, 0.313);
  m.tube("team", at(0.798), at(1.056), 0.59, 0.554, 0, 0.313);
  m.tube("gold", at(1.055), at(1.118), 0.558, 0.493, 0, 0.313);
  m.tube("sand", at(1.117), at(1.148), 0.495, 0.397, 0, 0.313);
  m.tube("ink", at(0.718), at(0.752), 0.378);
  for (let i = -1; i <= 1; i++)
    m.ball(
      "white",
      i * 0.204,
      y - 0.148,
      1.733 - 0.046 * Math.abs(i),
      0.214,
      0.302,
      0.143,
    );
  cherry(m, 0, y - 0.183, 1.95);
}

// A crimped paper cup with a doughnut of frosting around the bore.
function mortar(m: Model, kick: number) {
  const z = 1.452 - 0.227 * kick;
  const center = (d: number): Vertex => [0, 0, z + d];
  m.tube("shade", [0, 0, 0.035], [0, 0, 1], 0.596, 0.865);
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14;
    const p = (r: number, h: number): Vertex => [
      r * Math.sin(a),
      r * Math.cos(a),
      h,
    ];
    m.tube("team", p(0.576, 0.122), p(0.81, z - 0.323), 0.117, 0.157);
    m.ball("team", ...p(0.576, 0.122), 0.117);
    m.ball(
      "white",
      ...p(0.848, z - 0.193),
      0.237,
      0.237,
      0.237 + (i % 3) * 0.077,
    );
    m.ball("gold", ...p(0.865, z), 0.245);
    const b = p(0.896, z + 0.23);
    m.tube(
      sprinkles[i % 5],
      b,
      [b[0] + 0.134 * Math.cos(a), b[1] - 0.134 * Math.sin(a), b[2] - 0.016],
      0.046,
    );
  }
  m.tube("brown", center(-0.358), center(0.125), 0.805, 0.805, 0, 0.571);
  m.tube("ink", center(-0.25), center(-0.21), 0.688);
}

// Rolled wafer sticks with diagonal chocolate stripes.
function shotgun(m: Model, kick: number) {
  m.ball("team", 0, -0.047, 0.367, 1.043, 0.832, 0.363);
  m.tube("sand", [0, -0.047, 0.44], [0, -0.047, 0.682], 1.016);
  m.ball("team", 0, -0.047, 0.836, 1.094, 0.97, 0.463);
  for (const s of [-1, 1]) {
    const at = (d: number): Vertex => [
      s * 0.432,
      d - 0.231 * kick,
      1.201 + 0.17 * d,
    ];
    m.tube("sand", at(-0.681), at(0.935), 0.371, 0.371, 0, 0.247);
    m.ball("team", ...at(-0.592), 0.418);
    for (let i = 0; i < 3; i++) {
      const c = at(-0.414 + 0.425 * i);
      m.tube(
        "brown",
        [c[0] - 0.025, c[1], c[2]],
        [c[0] + 0.019, c[1] + 0.091, c[2] + 0.015],
        0.412,
        0.412,
        0,
        0.247,
      );
    }
    m.tube("brown", at(0.824), at(1.053), 0.409, 0.403, 0, 0.241);
    m.tube("sand", at(1.052), at(1.082), 0.404, 0.344, 0, 0.237);
    m.tube("ink", at(0.673), at(0.71), 0.268);
  }
}

// A sugar cookie with inset icing and five candy dots.
function starburst(m: Model, spin: number, kick: number) {
  m.ball("team", 0, 0, 0.292, 0.945, 0.818, 0.297);
  m.tube("sand", [0, 0, 0.277], [0, 0, 0.426], 0.934);
  m.ball("team", 0, 0, 0.522, 1.016, 0.823, 0.224);
  const point = (a: number, r: number, d: number): Vertex => [
    r * Math.sin(a),
    0.142 - 0.521 * r * Math.cos(a) + 0.854 * d,
    1.238 + 0.062 * kick + 0.854 * r * Math.cos(a) + 0.521 * d,
  ];
  for (let i = 0; i < 5; i++) {
    const a = spin + (tau * i) / 5;
    for (const s of [-1, 1]) {
      const corner = a + (s * tau) / 10;
      const tip = point(a, 1.113, 0.073),
        base = point(corner, 0.582, 0.073);
      m.face(
        "brown",
        base,
        tip,
        point(a, 1.113, -0.162),
        point(corner, 0.582, -0.162),
      );
      m.face("sand", base, tip, point(0, 0, 0.122));
      m.face(
        "team",
        point(corner, 0.454, 0.113),
        point(a, 0.918, 0.113),
        point(0, 0, 0.216),
      );
    }
    m.ball("sand", ...point(a, 1.038, 0), 0.104);
    m.ball("white", ...point(a, 0.683, 0.155), 0.077);
  }
  m.tube("white", point(0, 0, 0.18), point(0, 0, 0.277), 0.356, 0.304);
  m.ball("red", ...point(0, 0, 0.264), 0.237);
}

// A two-tier birthday cake topped with a lightning candle.
function generator(m: Model) {
  for (const [r, z] of [
    [1.02, 0.058],
    [0.733, 0.668],
  ]) {
    m.tube("team", [0, 0, z], [0, 0, z + 0.526], r);
    m.tube("sand", [0, 0, z + 0.172], [0, 0, z + 0.269], r + 0.013);
    m.tube("team", [0, 0, z + 0.52], [0, 0, z + 0.625], r, r - 0.069);
    for (let i = 0; i < 13; i++) {
      const t = (i * tau) / 13;
      m.ball(
        "light",
        (r - 0.089) * Math.sin(t),
        (r - 0.089) * Math.cos(t),
        z + 0.515,
        0.229,
        0.229,
        i % 3 === 0 ? 0.22 : 0.145,
      );
    }
  }
  for (const s of [-1, 1]) cherry(m, s * 0.522, 0, 1.453);
  const wire: Vertex[] = [
    [0.113, -0.184, 2.022],
    [-0.246, -0.063, 1.711],
    [0.237, 0.036, 1.711],
    [-0.093, 0.237, 1.229],
  ];
  for (let i = 0; i < wire.length; i++) {
    m.ball("red", ...wire[i], 0.102);
    if (i) m.tube("red", wire[i - 1], wire[i], 0.102);
  }
  m.ball("gold", 0.111, -0.184, 2.214, 0.132, 0.117, 0.169);
  m.ball("sand", 0.087, -0.093, 2.2, 0.083, 0.071, 0.104);
}

export function bakeryModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
