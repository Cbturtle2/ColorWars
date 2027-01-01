import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

function leaves(m: Model) {
  m.ball("shade", 0, 0, 0.19, 0.964, 0.781, 0.19);
  for (const s of [-1, 1]) {
    for (const t of [-1, 1]) {
      const tip: Vertex = [s * 1.095, t * 0.405, 0.635];
      m.ball("green", s * 0.664, t * 0.336, 0.398, 0.456, 0.325, 0.262);
      m.tube("green", [s * 0.663, t * 0.341, 0.4], tip, 0.259, 0.074);
      m.ball("green", ...tip, 0.075);
    }
  }
}

function eyes(m: Model, x: number, y: number, z: number) {
  for (const s of [-1, 1]) {
    m.ball("ink", s * x, y, z, 0.078, 0.076, 0.111);
    m.ball("white", s * x - 0.021, y + 0.051, z + 0.059, 0.028);
  }
}

// The seed pod telescopes independently of its collar of round petals.
function cannon(m: Model, kick: number) {
  m.ball("shade", 0, 0, 0.228, 0.84, 0.79, 0.228);
  m.ball("team", 0, 0, 0.411, 0.872, 0.817, 0.314);
  for (const s of [-1, 1]) {
    m.tube("green", [0, -0.18, 0.47], [s * 0.96, -0.063, 0.677], 0.342, 0.136);
    m.ball("green", s * 0.823, -0.092, 0.583, 0.348, 0.281, 0.212);
  }
  eyes(m, 0.191, 0.783, 0.493);
  m.ball("shade", 0, -0.191, 1.178, 0.705, 0.569, 0.681);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      x = Math.cos(a),
      z = Math.sin(a);
    m.ball(
      "team",
      x * 0.676,
      -0.051 - 0.162 * z,
      1.177 + z * 0.622,
      0.389,
      0.356,
      0.367,
    );
    m.ball(
      "light",
      x * 0.619,
      0.215 - 0.162 * z,
      1.216 + z * 0.555,
      0.154,
      0.118,
      0.142,
    );
  }
  const p = (y: number): Vertex => [0, y - 0.194 * kick, 1.151 + 0.135 * y];
  m.ball("sand", ...p(0.219), 0.565, 0.367, 0.525);
  m.tube("team", p(0.4), p(0.965), 0.441, 0.339);
  m.tube("gold", p(0.801), p(1.062), 0.382, 0.503, 0, 0.273);
  m.tube("sand", p(1.061), p(1.177), 0.504, 0.468, 0, 0.273);
  m.tube("sand", p(1.177), p(1.211), 0.468, 0.363, 0, 0.273);
  m.tube("ink", p(0.96), p(1.003), 0.285);
}

// Two bellflowers spring from a shared pair of curling shoots.
function shotgun(m: Model, kick: number) {
  leaves(m);
  m.ball("team", 0, 0, 0.554, 0.711, 0.734, 0.47);
  for (const s of [-1, 1]) {
    const bud: Vertex = [s * 0.673, -0.148, 1.727];
    m.tube("green", [s * 0.463, -0.169, 1.29], bud, 0.206, 0.121);
    m.ball("green", ...bud, 0.17, 0.173, 0.23);
    m.ball("green", s * 0.858, -0.174, 1.573, 0.258, 0.148, 0.131);
    const p = (t: number): Vertex => [
      s * (0.511 + 0.007 * t),
      t - 0.067 - 0.25 * kick,
      1.188 + 0.109 * t,
    ];
    m.ball("team", ...p(-0.061), 0.561, 0.589, 0.548);
    m.tube("team", p(0.04), p(0.734), 0.515, 0.334);
    m.tube("shade", p(0.702), p(1), 0.35, 0.452, 0, 0.253);
    m.tube("ink", p(0.749), p(0.77), 0.296);
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      const [x, y, z] = p(0.991);
      m.ball(
        "sand",
        x + 0.365 * Math.cos(a),
        y,
        z + 0.356 * Math.sin(a),
        0.136,
        0.104,
        0.134,
      );
    }
    m.ball("light", s * 0.626, 0.09 - 0.25 * kick, 1.653, 0.126, 0.18, 0.081);
  }
  eyes(m, 0.174, 0.695, 0.604);
}

function mortar(m: Model, kick: number) {
  leaves(m);
  const z = 1.47 - 0.205 * kick;
  m.ball("team", 0, 0, 0.643, 0.901, 0.914, 0.456);
  m.tube("team", [0, 0, 0.626], [0, 0, z], 0.901, 0.765, 0, 0.569);
  m.tube("ink", [0, 0, z - 0.219], [0, 0, z + 0.018], 0.647, 0.681, 0, 0.556);
  m.tube("brown", [0, 0, z - 0.19], [0, 0, z - 0.17], 0.601);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      x = Math.sin(a),
      y = Math.cos(a);
    m.ball("gold", x * 0.759, y * 0.759, z, 0.273, 0.273, 0.224);
    m.ball("sand", x * 0.678, y * 0.678, z + 0.096, 0.179, 0.179, 0.166);
    if (i % 2) {
      m.ball("light", x * 0.814, y * 0.814, z - 0.357, 0.129, 0.129, 0.136);
    }
  }
  m.ball("orange", 0, 0, z - 0.125, 0.313, 0.313, 0.185);
  eyes(m, 0.217, 0.875, 0.718);
}

function starburst(m: Model, spin: number, kick: number) {
  leaves(m);
  m.tube("green", [0, -0.337, 0.284], [0, -0.258, 1.219], 0.142);
  const z = 1.217 + 0.079 * kick;
  for (let i = 0; i < 5; i++) {
    const a = spin + (2 * i * Math.PI) / 5;
    const petal = (r: number): Vertex => [
      r * Math.sin(a),
      0.085 - 0.478 * r * Math.cos(a),
      z + 0.878 * r * Math.cos(a),
    ];
    m.ball("shade", ...petal(0.539), 0.399, 0.275, 0.392);
    m.ball("team", ...petal(0.727), 0.414, 0.332, 0.405);
    const [x, y, h] = petal(0.811);
    m.ball("light", x, y + 0.274, h + 0.128, 0.147, 0.082, 0.13);
  }
  m.ball("sand", 0, 0.241, z + 0.076, 0.523, 0.396, 0.493);
  eyes(m, 0.217, 0.55, z + 0.275);
  for (const s of [-1, 1])
    m.ball("gold", s * 0.308, 0.561, z + 0.135, 0.093, 0.051, 0.062);
  m.ball("ink", 0, 0.628, z + 0.116, 0.071, 0.056, 0.061);
}

function generator(m: Model) {
  // A mushroom lamp, with an inset lightning badge on the stem.
  leaves(m);
  m.ball("sand", 0, 0, 0.754, 0.712, 0.665, 0.838);
  m.ball("shade", 0, -0.102, 1.412, 1.067, 0.901, 0.279);
  m.ball("team", 0, -0.102, 1.537, 1.064, 0.897, 0.65);
  for (let i = 0; i < 7; i++) {
    const a = (i * 2 * Math.PI) / 7;
    m.ball(
      "light",
      0.913 * Math.sin(a),
      0.79 * Math.cos(a) - 0.102,
      1.771,
      0.148,
      0.135,
      0.131,
    );
  }
  m.ball("white", -0.28, 0.161, 2.114, 0.201, 0.164, 0.085);
  m.ball("white", 0.388, -0.254, 2.07, 0.135, 0.136, 0.074);
  m.ball("team", 0, 0.562, 0.943, 0.548, 0.327, 0.531);
  m.ball("ink", 0, 0.729, 0.961, 0.445, 0.223, 0.447);
  const path: Vertex[] = [
    [0.108, 0.923, 1.307],
    [-0.157, 0.978, 1.027],
    [0.178, 0.982, 1.009],
    [-0.116, 0.913, 0.658],
  ];
  for (let i = 0; i < path.length; i++) {
    m.ball("sand", ...path[i], 0.084);
    if (i) m.tube("sand", path[i - 1], path[i], 0.084);
  }
}

export function gardenModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
