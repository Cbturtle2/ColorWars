import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

// A banded field piece with an open carriage and wooden wagon wheels.
function cannon(m: Model, kick: number) {
  m.box("team", 0, -0.14, 0.59, 1.39, 1.516, 0.44, 0.075);
  for (const s of [-1, 1]) {
    const rim = (r: number, a: number, x = 0.809): Vertex => [
      s * x,
      r * Math.cos(a),
      0.708 + r * Math.sin(a),
    ];
    const axle = (x: number): Vertex => rim(0, 0, x);
    m.tube("team", axle(0.653), axle(0.895), 0.711, 0.711, 14, 0.525);
    m.tube("brown", axle(0.893), axle(0.947), 0.698, 0.677, 14, 0.589);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 4;
      m.tube("sand", rim(0.594, a), rim(-0.594, a), 0.069, 0.069, 6);
    }
    m.tube("team", axle(0.611), axle(0.963), 0.228, 0.188);
    m.ball("sand", ...axle(0.987), 0.103);
  }
  const at = (d: number): Vertex => [0, d - 0.16 * kick, 1.16 + 0.124 * d];
  m.ball("brown", ...at(-0.548), 0.483, 0.455, 0.485);
  m.ball("team", ...at(-1.029), 0.168);
  m.tube("team", at(-0.538), at(0.81), 0.497, 0.309, 10);
  for (const d of [-0.546, -0.179, 0.389]) {
    const r = 0.479 - 0.139 * d;
    m.tube("sand", at(d), at(d + 0.089), r, r, 10);
  }
  m.tube("team", at(0.802), at(1.095), 0.309, 0.465, 10, 0.244);
  m.tube("sand", at(1.086), at(1.218), 0.495, 0.476, 10, 0.244);
  m.tube("ink", at(0.837), at(0.858), 0.267);
}

// A three-legged incense burner with loop handles and a tied sash.
function mortar(m: Model, kick: number) {
  const z = 1.66 - 0.237 * kick;
  for (let i = 0; i < 3; i++) {
    const x = Math.sin((i * 2 * Math.PI) / 3),
      y = Math.cos((i * 2 * Math.PI) / 3);
    m.tube(
      "team",
      [x * 0.842, y * 0.842, 0.095],
      [x * 0.523, y * 0.523, 0.583],
      0.109,
      0.209,
    );
    m.ball("sand", x * 0.842, y * 0.842, 0.122, 0.195, 0.195, 0.123);
  }
  m.tube("team", [0, 0, 0.285], [0, 0, 0.791], 0.451, 0.951);
  m.tube("team", [0, 0, 0.79], [0, 0, z - 0.273], 0.951, 0.625, 0, 0.518);
  m.tube("sand", [0, 0, 0.734], [0, 0, 0.883], 0.946, 0.969, 16, 0.564);
  m.tube("team", [0, 0, z - 0.281], [0, 0, z], 0.618, 0.896, 0, 0.518);
  m.tube("sand", [0, 0, z - 0.067], [0, 0, z + 0.053], 0.919, 0.899, 0, 0.613);
  m.tube("ink", [0, 0, z - 0.229], [0, 0, z + 0.05], 0.681, 0.648);
  for (const s of [-1, 1]) {
    const a: Vertex = [s * 0.749, 0, 1.063],
      b: Vertex = [s * 1.171, 0, 1.168],
      c: Vertex = [s * 1.075, 0, 1.665],
      d: Vertex = [s * 0.762, 0, 1.573];
    for (const [from, to] of [
      [a, b],
      [b, c],
      [c, d],
    ])
      m.tube("sand", from, to, 0.103, 0.103, 8);
    m.ball("team", ...c, 0.14);
    m.ball("team", ...b, 0.129);
    m.face(
      "sand",
      [0, 0.999, 0.789],
      [s * 0.28, 0.898, 0.793],
      [s * 0.437, 0.938, 0.219],
      [s * 0.13, 1.021, 0.348],
    );
  }
  m.ball("team", 0, 1, 0.794, 0.195);
  m.ball("sand", 0, 1.14, 0.843, 0.081);
}

// Five swept blades attached at their roots to a floating hub.
function starburst(m: Model, spin: number, kick: number) {
  m.box("team", 0, 0, 0.175, 1.904, 1.199, 0.301);
  m.box("sand", 0, 0, 0.345, 2.069, 1.342, 0.13);
  for (const s of [-1, 1]) {
    m.tube(
      "team",
      [s * 0.763, 0.014, 0.359],
      [s * 1.014, -0.148, 0.913],
      0.166,
      0.04,
      8,
    );
    m.ball("sand", s * 1.014, -0.148, 0.91, 0.092);
  }
  const at = (x: number, y: number, d: number): Vertex => [
    x,
    0.068 + 0.824 * d - 0.566 * y,
    1.218 + 0.075 * kick + 0.824 * y + 0.566 * d,
  ];
  for (let i = 0; i < 5; i++) {
    const theta = spin + (i * 2 * Math.PI) / 5;
    const blade = (a: number, r: number, d: number): Vertex =>
      at(r * Math.sin(theta + a), r * Math.cos(theta + a), d);
    const tip = blade(0.384, 1.084, 0),
      elbow = blade(-0.18, 0.801, 0.036),
      root = blade(-0.62, 0.384, 0),
      ridge = blade(0.015, 0.636, 0.145),
      tail = blade(0.578, 0.376, 0);
    m.face("sand", root, elbow, ridge);
    m.face("sand", elbow, tip, ridge);
    m.face("team", tip, ridge, tail);
    m.face("team", root, ridge, tail);
    m.face(
      "ink",
      tail,
      tip,
      blade(0.384, 1.084, -0.068),
      blade(0.578, 0.376, -0.068),
    );
    m.ball("ink", ...blade(-0.048, 0.641, 0.129), 0.069);
  }
  m.tube("team", at(0, 0, -0.13), at(0, 0, 0.178), 0.411, 0.401, 10);
  m.tube("sand", at(0, 0, 0.178), at(0, 0, 0.203), 0.301, 0.286, 10);
  m.tube("ink", at(0, 0, 0.203), at(0, 0, 0.21), 0.183, 0.176, 10);
}

// A floating storm pearl framed by the ends of a curling scroll.
function generator(m: Model) {
  m.box("team", 0, 0, 0.169, 1.68, 1.17, 0.291);
  m.box("sand", 0, 0, 0.317, 1.91, 1.311, 0.133);
  m.box("team", 0, 0, 0.454, 2.022, 1.373, 0.193);
  for (const s of [-1, 1]) {
    const shaft = (y: number): Vertex => [s * 0.961, y, 0.626];
    m.tube("sand", shaft(-0.746), shaft(0.767), 0.194);
    m.tube("team", shaft(0.766), shaft(0.843), 0.23, 0.19);
    m.ball("sand", ...shaft(0.844), 0.101);
    const corner: Vertex = [s * 1.161, -0.193, 1.206];
    m.tube("team", [s * 0.79, -0.216, 0.405], corner, 0.172, 0.091, 8);
    m.tube("team", corner, [s * 0.936, -0.23, 1.879], 0.092, 0.026, 8);
    m.ball("sand", ...corner, 0.12);
  }
  m.ball("team", 0, -0.047, 1.369, 0.792);
  m.ball("white", -0.472, 0.179, 1.919, 0.132);
  const bolt = [
    [0.008, 0.548],
    [0.438, 0.548],
    [0.052, 0.112],
    [0.428, 0.112],
    [-0.31, -0.621],
    [-0.119, -0.085],
    [-0.441, -0.085],
  ];
  const [a, b, c, d, e, f, g] = bolt.map(([x, z]): Vertex => [
    x * 0.895 - 0.247,
    0.629 - z * 0.44,
    1.746 + z * 0.787,
  ]);
  m.face("sand", a, b, c, g);
  m.face("sand", g, c, d, f);
  m.face("sand", d, e, f);
}

// Two trumpet-shaped blunderbusses mounted in a horned cradle.
function shotgun(m: Model, kick: number) {
  m.tube("team", [0, 0, 0.043], [0, 0, 0.247], 1.074, 1.041, 8);
  m.tube("sand", [0, 0, 0.243], [0, 0, 0.362], 1.065, 0.967, 8);
  m.tube("team", [0, 0, 0.362], [0, 0, 0.817], 0.831, 0.629, 8);
  m.box("brown", 0, 0, 0.833, 1.844, 0.651, 0.273);
  for (const s of [-1, 1]) {
    const at = (d: number): Vertex => [
      s * (0.36 + d * 0.108),
      d - 0.246 * kick,
      1.136 + d * 0.171,
    ];
    m.ball("team", ...at(-0.561), 0.345);
    m.tube("team", at(-0.588), at(0.512), 0.32, 0.229, 10);
    m.tube("sand", at(-0.511), at(-0.363), 0.361, 0.363, 10);
    m.tube("sand", at(0.345), at(0.453), 0.301, 0.29, 10);
    m.tube("team", at(0.485), at(0.956), 0.235, 0.451, 10);
    m.tube("sand", at(0.914), at(1.043), 0.446, 0.484, 10, 0.321);
    m.tube("ink", at(0.961), at(0.973), 0.331, 0.331, 10);
    const horn: Vertex = [s * 1.102, -0.261, 1.217];
    m.tube("team", [s * 0.691, 0, 0.768], horn, 0.197, 0.124, 8);
    m.tube("sand", horn, [s * 1.039, -0.653, 1.676], 0.154, 0.012, 8);
    m.ball("sand", ...horn, 0.149);
  }
}

export function inkModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
