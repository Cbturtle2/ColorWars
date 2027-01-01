import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Paint, Vertex } from "./Model";

// A crystal grows from a narrow root, flares at the girdle, then
// terminates in a single point. The offset tip lets the shards fan out.
function shard(
  m: Model,
  root: Vertex,
  tip: Vertex,
  radius: number,
  color: Paint,
) {
  const ring = (i: number, t: number, r: number): Vertex => {
    const a = (i * Math.PI) / 3;
    return [
      root[0] + (tip[0] - root[0]) * t + r * Math.cos(a),
      root[1] + (tip[1] - root[1]) * t + r * Math.sin(a),
      root[2] + (tip[2] - root[2]) * t,
    ];
  };
  const foot = (i: number) => ring(i, 0, radius * 0.51);
  const edge = (i: number) => ring(i, 0.64, radius);
  for (let i = 0; i < 6; i++) {
    m.face(
      i === 0 ? "shade" : color,
      foot(i),
      foot(i + 1),
      edge(i + 1),
      edge(i),
    );
    m.face(
      i === 2 ? "sand" : i % 2 ? "light" : color,
      edge(i),
      edge(i + 1),
      tip,
    );
  }
}

function cannon(m: Model, kick: number) {
  // A six-sided prism in a socket of swept-back crystal fins.
  m.tube("ink", [0, 0, 0.04], [0, 0, 0.35], 0.81, 1.17, 6);
  m.tube("team", [0, 0, 0.35], [0, 0, 0.65], 1.17, 0.74, 6);
  for (const s of [-1, 1]) {
    shard(m, [s * 0.38, 0, 0.23], [s * 1.04, -0.65, 1.45], 0.39, "team");
    shard(m, [s * 0.49, 0.23, 0.22], [s * 0.86, 0.53, 1.12], 0.28, "orange");
  }
  const at = (y: number): Vertex => [0, y - 0.21 * kick, 1.13 + y * 0.1];
  m.tube("team", at(-0.96), at(-0.34), 0.12, 0.71, 6);
  m.tube("shade", at(-0.34), at(0.05), 0.71, 0.64, 6);
  m.tube("gold", at(-0.05), at(0.1), 0.69, 0.62, 6);
  m.tube("team", at(0.1), at(0.92), 0.61, 0.38, 6);
  m.tube("ink", at(0.86), at(0.93), 0.4, 0.48, 6);
  m.tube("orange", at(0.93), at(1.12), 0.48, 0.57, 6, 0.32);
  m.tube("gold", at(1.12), at(1.25), 0.57, 0.47, 6, 0.32);
}

function shotgun(m: Model, kick: number) {
  // A split geode bears two short, outward-flaring crystal trumpets.
  m.tube("shade", [0, 0, 0.04], [0, 0, 0.33], 0.88, 1.19, 8);
  m.tube("team", [0, 0, 0.33], [0, 0, 0.57], 1.19, 0.85, 8);
  shard(m, [0, -0.29, 0.24], [0, -0.79, 1.93], 0.63, "team");
  for (const s of [-1, 1]) {
    shard(m, [s * 0.52, -0.1, 0.23], [s * 1.21, -0.5, 1.14], 0.34, "light");
    const at = (y: number): Vertex => [
      s * (0.362 + 0.18 * y),
      y - 0.29 * kick,
      1.08 + y * 0.33,
    ];
    m.tube("team", at(-0.49), at(0.14), 0.44, 0.368, 6);
    m.tube("ink", at(0.14), at(0.23), 0.398, 0.39, 6);
    m.tube("team", at(0.23), at(0.87), 0.35, 0.562, 6, 0.271);
    m.tube("gold", at(0.87), at(0.98), 0.562, 0.488, 6, 0.271);
  }
}

function mortar(m: Model, kick: number) {
  // The open cup retracts between the petals of a mineral crown.
  const z = 1.72 - 0.24 * kick;
  m.tube("shade", [0, 0, 0.04], [0, 0, 0.39], 1.03, 0.83, 8);
  m.tube("orange", [0, 0, 0.37], [0, 0, 0.71], 0.84, 0.58, 8);
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4;
    const at = (r: number, h: number): Vertex => [
      r * Math.cos(a),
      r * Math.sin(a),
      h,
    ];
    shard(
      m,
      at(0.42, 0.16),
      at(1.24, i % 2 ? 1.16 : 1.36),
      0.33,
      i % 2 ? "shade" : "team",
    );
  }
  m.tube("ink", [0, 0, 0.57], [0, 0, z - 0.41], 0.57, 0.68, 8);
  m.tube("team", [0, 0, z - 0.41], [0, 0, z - 0.09], 0.68, 0.95, 8, 0.54);
  m.tube("gold", [0, 0, z - 0.09], [0, 0, z], 0.95, 0.85, 8, 0.6);
}

function starburst(m: Model, spin: number, kick: number) {
  m.tube("shade", [0, 0, 0.05], [0, 0, 0.32], 0.83, 1.06, 5);
  m.tube("team", [0, 0, 0.32], [0, 0, 0.63], 1.06, 0.59, 5);
  m.tube("orange", [0, 0, 0.57], [0, 0, 0.73], 0.69, 0.42, 5);

  // Five kite-cut blades, each with a raised ridge running to its point.
  const point = (a: number, r: number, d: number): Vertex => [
    Math.sin(a) * r,
    0.1 + 0.87 * d - 0.49 * Math.cos(a) * r,
    1.18 + 0.49 * d + 0.87 * Math.cos(a) * r + kick * 0.08,
  ];
  m.tube("ink", point(0, 0, -0.62), point(0, 0, 0), 0.51, 0.36, 10);
  for (let i = 0; i < 5; i++) {
    const a = spin + i * Math.PI * 0.4;
    const tip = point(a, 1.13, 0.02);
    const peak = point(a, 0.65, 0.36);
    const root = point(a, 0.17, -0.12);
    for (const s of [-1, 1]) {
      const edge = point(a + s * 0.56, 0.51, 0.04);
      m.face(s === 1 ? "light" : "team", tip, edge, peak);
      m.face(s === 1 ? "team" : "shade", root, edge, peak);
      m.face("orange", root, edge, tip);
    }
  }
  m.tube("gold", point(0, 0, 0.14), point(0, 0, 0.31), 0.43, 0.33, 10);
  m.tube("orange", point(0, 0, 0.31), point(0, 0, 0.62), 0.3, 0.08, 5);
}

function generator(m: Model) {
  m.tube("ink", [0, 0, 0.02], [0, 0, 0.35], 0.9, 1.18, 8);
  m.tube("gold", [0, 0, 0.35], [0, 0, 0.46], 1.18, 1.1, 8);
  m.tube("team", [0, 0, 0.46], [0, 0, 0.66], 1.1, 0.67, 8);
  for (const s of [-1, 1]) {
    shard(m, [0.48 * s, -0.13, 0.38], [1.21 * s, -0.32, 1.74], 0.29, "orange");
    shard(m, [0.46 * s, 0.36, 0.36], [1.03 * s, 0.61, 1.05], 0.23, "team");
  }
  shard(m, [0, 0, 0.46], [0, 0, 2.41], 0.73, "team");
  // A raised hexagonal inset on the front facet of the crystal.
  m.tube("ink", [-0.12, 0.28, 1.11], [-0.267, 0.805, 1.34], 0.49, 0.64, 6);
  const at = (x: number, z: number): Vertex => [
    x - 0.267,
    0.899 + 0.39 * x - (z - 1.34) * 0.615,
    z,
  ];
  const a = at(-0.03, 1.755),
    b = at(0.32, 1.755),
    c = at(0.03, 1.43);
  const d = at(0.36, 1.43),
    e = at(-0.21, 0.945),
    f = at(-0.04, 1.22),
    g = at(-0.35, 1.22);
  m.face("white", a, b, c, g);
  m.face("white", g, c, d, f);
  m.face("white", d, e, f);
}

export function facetModel(m: Model, kind: Kind, spin: number, kick: number) {
  switch (kind) {
    case "cannon":
      return cannon(m, kick);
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
