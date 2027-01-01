import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

function tracks(m: Model) {
  m.box("shade", 0, 0, 0.316, 1.401, 1.07, 0.481, 0.103);
  for (const s of [-1, 1]) {
    m.box("ink", 0.713 * s, 0, 0.309, 0.519, 1.477, 0.617, 0.167);
    for (const y of [-0.417, 0, 0.417]) {
      m.tube("steel", [s * 0.84, y, 0.286], [s * 0.996, y, 0.286], 0.193);
      m.ball("sand", s * 0.999, y, 0.286, 0.041, 0.095, 0.095);
    }
    m.box("team", s * 0.713, 0, 0.562, 0.559, 1.406, 0.219, 0.096);
  }
}

function visor(m: Model, y: number, z: number) {
  m.ball("shade", 0, y - 0.066, z, 0.611, 0.262, 0.361);
  m.ball("ink", 0, y, z, 0.568, 0.247, 0.327);
  for (const s of [-1, 1]) {
    m.ball("glass", s * 0.216, y + 0.211, z + 0.058, 0.087, 0.066, 0.154);
    m.ball("white", s * 0.216, y + 0.237, z + 0.091, 0.066, 0.057, 0.108);
  }
}

function key(m: Model, h: number) {
  m.tube("steel", [0, -0.156, h - 0.454], [0, -0.156, h], 0.078);
  for (const s of [-1, 1]) {
    m.tube(
      "sand",
      [s * 0.212, -0.235, h],
      [s * 0.212, -0.044, h],
      0.234,
      0.234,
      0,
      0.118,
    );
  }
}

function cannon(m: Model, kick: number) {
  tracks(m);
  // The little turret operator peers over the sliding barrel.
  m.ball("team", 0, -0.155, 1.118, 0.883, 0.777, 0.836);
  visor(m, 0.287, 1.569);
  for (const s of [-1, 1]) {
    m.ball("shade", s * 0.789, -0.087, 1.252, 0.237, 0.337, 0.371);
    m.ball("sand", s * 0.96, -0.087, 1.252, 0.136, 0.212, 0.222);
    m.box("steel", s * 1.068, -0.087, 1.252, 0.055, 0.274, 0.066, 0.023);
  }
  const p = (d: number): Vertex => [0, d - 0.179 * kick, 0.716 + 0.238 * d];
  m.tube("shade", p(0.15), p(0.77), 0.479, 0.377);
  m.tube("steel", p(0.641), p(0.886), 0.419, 0.387);
  m.tube("team", p(0.841), p(1.097), 0.473, 0.501, 0, 0.265);
  m.tube("light", p(1.093), p(1.186), 0.501, 0.446, 0, 0.265);
  m.tube("ink", p(1.18), p(1.213), 0.361, 0.34, 0, 0.261);
  m.tube("ink", p(0.893), p(0.916), 0.293);
}

function shotgun(m: Model, kick: number) {
  tracks(m);
  m.box("team", 0, -0.164, 0.988, 1.411, 1.092, 1.054, 0.169);
  m.ball("team", 0, -0.16, 1.323, 0.719, 0.562, 0.443);
  key(m, 1.887);
  visor(m, 0.316, 1.387);
  for (const s of [-1, 1]) {
    // Paired bellows pistons travel independently of the head.
    m.ball("shade", s * 0.787, -0.119, 0.949, 0.357, 0.421, 0.387);
    const p = (d: number): Vertex => [
      s * (0.727 - 0.184 * d),
      d - 0.063 - 0.257 * kick,
      0.831 + 0.111 * d,
    ];
    m.tube("team", p(-0.118), p(0.48), 0.382, 0.357);
    for (const t of [0.216, 0.376])
      m.tube("steel", p(t), p(t + 0.084), 0.399, 0.398);
    m.tube("team", p(0.473), p(0.961), 0.317, 0.407, 0, 0.207);
    m.tube("sand", p(0.802), p(0.982), 0.397, 0.43, 0, 0.204);
    m.tube("gold", p(0.981), p(1.052), 0.43, 0.376, 0, 0.207);
    m.tube("ink", p(0.652), p(0.668), 0.236);
    m.tube("ink", p(1.044), p(1.069), 0.309, 0.277, 0, 0.207);
  }
}

function mortar(m: Model, kick: number) {
  tracks(m);
  m.ball("team", 0, 0, 0.744, 0.919, 0.92, 0.533);
  const z = 1.467 - 0.178 * kick;
  m.tube("team", [0, 0, 0.92], [0, 0, z], 0.844, 0.759, 0, 0.573);
  m.tube("shade", [0, 0, z - 0.177], [0, 0, z - 0.037], 0.817, 0.887, 0, 0.583);
  m.tube("sand", [0, 0, z - 0.05], [0, 0, z + 0.074], 0.878, 0.91, 0, 0.581);
  m.tube("sand", [0, 0, z + 0.073], [0, 0, z + 0.166], 0.91, 0.775, 0, 0.581);
  m.tube("ink", [0, 0, z - 0.107], [0, 0, z + 0.181], 0.666, 0.687, 0, 0.566);
  m.tube("ink", [0, 0, z - 0.058], [0, 0, z - 0.05], 0.626);
  m.ball("gold", 0, 0.097, z - 0.047, 0.32, 0.329, 0.123);
  visor(m, 0.741, 0.813);
  for (const s of [-1, 1]) {
    const tip: Vertex = [s * 0.943, -0.165, z + 0.189];
    m.ball("shade", s * 0.85, -0.019, 0.937, 0.219, 0.337, 0.312);
    m.tube("steel", [s * 0.881, -0.073, 1.044], tip, 0.059);
    m.ball("gold", ...tip, 0.165);
  }
}

function starburst(m: Model, spin: number, kick: number) {
  tracks(m);
  m.box("team", 0, -0.287, 0.919, 1.239, 0.693, 1.159, 0.188);
  const z = 1.252 + 0.067 * kick;
  const axle = (d: number): Vertex => [0, 0.136 + 0.875 * d, z + 0.484 * d];
  m.tube("shade", axle(-0.59), axle(0.132), 0.719);
  m.tube("team", axle(-0.231), axle(0.126), 0.811);
  m.tube("sand", axle(0.121), axle(0.167), 0.721);
  m.tube("ink", axle(0.167), axle(0.204), 0.593);
  for (let i = 0; i < 5; i++) {
    const a = spin + (2 * Math.PI * i) / 5;
    const p = (r: number, d: number): Vertex => [
      r * Math.sin(a),
      0.136 - 0.484 * r * Math.cos(a) + 0.875 * d,
      z + 0.875 * r * Math.cos(a) + 0.484 * d,
    ];
    m.tube("team", p(0.614, 0.014), p(0.957, 0.014), 0.238, 0.197);
    m.ball("team", ...p(0.933, 0.014), 0.223);
    m.ball("sand", ...p(0.933, 0.19), 0.101);
    m.tube("sand", p(0.131, 0.245), p(0.553, 0.245), 0.137, 0.08);
    m.ball("sand", ...p(0.549, 0.245), 0.082);
  }
  m.ball("gold", ...axle(0.325), 0.261);
  m.ball("white", ...axle(0.537), 0.107);
}

function generator(m: Model) {
  // A walking battery with a brass winding key and coiled spring arms.
  for (const s of [-1, 1]) {
    m.ball("shade", s * 0.443, 0.081, 0.235, 0.402, 0.562, 0.235);
    m.ball("team", s * 0.443, 0.339, 0.278, 0.374, 0.408, 0.227);
    m.ball("shade", s * 0.828, -0.04, 0.907, 0.272, 0.254, 0.276);
    m.tube(
      "steel",
      [s * 0.882, -0.027, 0.918],
      [s * 1.017, 0.299, 0.721],
      0.144,
    );
    m.ball("sand", s * 1.047, 0.307, 0.724, 0.218);
  }
  m.box("team", 0, 0, 0.838, 1.509, 1.17, 1.182, 0.196);
  m.ball("team", 0, -0.075, 1.404, 0.776, 0.608, 0.452);
  visor(m, 0.402, 1.464);
  key(m, 1.963);
  m.ball("shade", 0, 0.578, 0.785, 0.531, 0.166, 0.451);
  m.ball("ink", 0, 0.623, 0.798, 0.449, 0.176, 0.414);
  const zig: Vertex[] = [
    [0.121, 0.762, 1.117],
    [-0.152, 0.819, 0.807],
    [0.163, 0.831, 0.823],
    [-0.12, 0.745, 0.484],
  ];
  for (let i = 0; i < zig.length; i++) {
    if (i) m.tube("sand", zig[i - 1], zig[i], 0.076);
    m.ball("sand", ...zig[i], 0.077);
  }
}

export function workshopModel(
  m: Model,
  kind: Kind,
  spin: number,
  kick: number,
) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
