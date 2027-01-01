import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

const tau = Math.PI * 2;
function eye(m: Model, x: number, y: number, z: number, r: number) {
  m.ball("white", x, y, z, r);
  m.ball("ink", x, y + 0.656 * r, z + 0.288 * r, r * 0.626);
  m.ball("white", x - 0.182 * r, y + 1.097 * r, z + 0.598 * r, r * 0.21);
}

// A round puffer with a fan tail, soft spines and puckered lips.
function cannon(m: Model, kick: number) {
  m.ball("sand", 0, -0.026, 0.622, 0.784, 0.729, 0.595);
  m.ball("team", 0, -0.076, 0.989, 0.905, 0.893, 0.908);
  for (const s of [-1, 1]) {
    m.ball("gold", s * 0.185, -1.006, 0.968, 0.249, 0.181, 0.376);
    m.ball("light", s * 0.881, -0.197, 0.825, 0.313, 0.447, 0.192);
    eye(m, s * 0.522, 0.484, 1.409, 0.246);
    for (const a of [-0.88, -0.36, 0.17, 0.54]) {
      const spike = (r: number): Vertex => [
        s * r * Math.cos(a),
        r * Math.sin(a) - 0.076,
        1.052,
      ];
      m.tube("team", spike(0.751), spike(1.074), 0.151, 0.018);
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6;
    m.tube(
      "light",
      [0.432 * Math.sin(a), 0.432 * Math.cos(a), 1.634],
      [0.639 * Math.sin(a), 0.639 * Math.cos(a), 1.882],
      0.13,
      0.022,
    );
  }
  m.tube("light", [0, 0, 1.774], [0, 0, 2.123], 0.165, 0.026);
  const at = (d: number): Vertex => [0, d - 0.158 * kick, 1.103 + 0.123 * d];
  m.tube("shade", at(0.611), at(0.985), 0.378, 0.339, 0, 0.234);
  m.tube("gold", at(0.878), at(1.086), 0.327, 0.425, 0, 0.234);
  m.tube("gold", at(1.085), at(1.213), 0.426, 0.349, 0, 0.234);
  m.tube("ink", at(0.95), at(0.963), 0.243);
}

// Two shell cannons held in a crab's claws.
function shotgun(m: Model, kick: number) {
  m.ball("team", 0, -0.285, 0.888, 1.073, 0.666, 0.537);
  m.ball("sand", 0, -0.133, 0.535, 0.771, 0.58, 0.328);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = i * 0.398 - 0.578;
      const knee: Vertex = [s * (1.134 - 0.121 * Math.abs(i - 1)), y, 0.452];
      m.tube("shade", [s * 0.694, y, 0.787], knee, 0.164, 0.112);
      m.ball("team", ...knee, 0.128);
      m.tube("team", knee, [s * 1.096, y + 0.087, 0.076], 0.13, 0.059);
    }
    m.tube(
      "team",
      [s * 0.393, -0.233, 1.134],
      [s * 0.542, -0.317, 1.637],
      0.188,
      0.146,
    );
    eye(m, s * 0.542, -0.317, 1.626, 0.277);
    const at = (d: number): Vertex => [
      s * (0.445 + 0.068 * d),
      d - 0.221 * kick,
      1.069 + 0.163 * d,
    ];
    m.ball("team", ...at(0.392), 0.557, 0.464, 0.475);
    m.tube("light", at(0.595), at(0.907), 0.289, 0.428, 0, 0.225);
    m.tube("gold", at(0.896), at(1.004), 0.44, 0.376, 0, 0.225);
    m.tube("ink", at(0.901), at(0.914), 0.248);
    m.tube(
      "team",
      [s * 0.748, 0.263, 1.119],
      [s * 0.951, 0.431, 1.69],
      0.251,
      0.042,
    );
  }
}

// A flower of sea anemone tentacles surrounds a deep funnel.
function mortar(m: Model, kick: number) {
  m.ball("shade", 0, 0, 0.217, 0.853, 0.802, 0.217);
  m.ball("team", 0, 0, 0.446, 0.975, 0.926, 0.372);
  const z = 1.412 - 0.184 * kick;
  const at = (d: number): Vertex => [0, 0.153 * d, z + d];
  m.tube("team", [0, 0, 0.475], at(-0.266), 0.494, 0.709);
  m.tube("gold", at(-0.3), at(0.072), 0.699, 0.828, 0, 0.565);
  m.tube("sand", at(0.068), at(0.161), 0.834, 0.761, 0, 0.565);
  m.tube("ink", at(-0.305), at(-0.176), 0.607);
  for (let i = 0; i < 13; i++) {
    const a = (i * tau) / 13;
    const ray = (r: number, h: number, t = 0): Vertex => [
      r * Math.sin(a + t),
      r * Math.cos(a + t),
      h,
    ];
    const elbow = ray(0.846, 0.844, 0.123),
      tip = ray(1.035, z + 0.089 - 0.19 * Math.cos(a) + 0.084 * (i % 2));
    m.tube("team", ray(0.424, 0.347), elbow, 0.17, 0.136);
    m.ball("team", ...elbow, 0.138);
    m.tube("team", elbow, tip, 0.138, 0.104);
    m.ball(i % 2 ? "gold" : "light", ...tip, 0.149);
  }
}

// A spotted sea star turns above a cluster of curled tentacles.
function starburst(m: Model, spin: number, kick: number) {
  m.ball("team", 0, 0, 0.401, 0.868, 0.814, 0.397);
  for (const s of [-1, 1]) {
    m.ball("shade", s * 0.76, 0.12, 0.258, 0.43, 0.494, 0.228);
    m.ball("team", s * 0.946, 0.147, 0.492, 0.305, 0.382, 0.323);
    m.ball("light", s * 0.969, 0.435, 0.531, 0.159, 0.108, 0.163);
    m.ball("shade", s * 0.969, 0.521, 0.547, 0.072);
  }
  const point = (a: number, r: number, d: number): Vertex => [
    r * Math.sin(a),
    0.173 - 0.542 * r * Math.cos(a) + 0.841 * d,
    1.268 + 0.081 * kick + 0.841 * r * Math.cos(a) + 0.542 * d,
  ];
  m.ball("gold", ...point(0, 0, 0), 0.513, 0.367, 0.491);
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * tau) / 5;
    const base = point(a, 0.176, 0),
      knee = point(a + 0.155, 0.664, 0.083),
      tip = point(a + 0.111, 1.018, 0.176);
    m.tube("gold", base, knee, 0.364, 0.214);
    m.ball("gold", ...knee, 0.219);
    m.tube("gold", knee, tip, 0.214, 0.092);
    m.ball("gold", ...tip, 0.092);
    for (let j = 0; j < 3; j++)
      m.ball(
        "sand",
        ...point(a + 0.141, 0.358 + 0.218 * j, 0.329 - 0.014 * j),
        0.094 - 0.016 * j,
      );
  }
  m.ball("red", ...point(0, 0, 0.364), 0.156);
}

// An open scallop protects a pearl and its glowing blue bubbles.
function generator(m: Model) {
  m.ball("shade", 0, 0.034, 0.294, 1.102, 0.882, 0.293);
  for (let i = -4; i <= 4; i++) {
    const angle = i * 0.302;
    const tip: Vertex = [
      1.192 * Math.sin(angle),
      -0.492,
      0.731 + 1.176 * Math.cos(angle),
    ];
    m.tube("team", [0, -0.462, 0.398], tip, 0.123, 0.195);
    m.ball("team", ...tip, 0.201);
    m.ball(
      "light",
      i * 0.212,
      0.799 - 0.039 * i * i,
      0.465,
      0.216,
      0.211,
      0.182,
    );
  }
  m.ball("sand", 0, 0.097, 1.116, 0.694);
  m.ball("white", -0.453, 0.296, 1.556, 0.128);
  const bolt: Vertex[] = [
    [-0.104, 0.526, 1.694],
    [-0.453, 0.596, 1.347],
    [-0.021, 0.814, 1.36],
    [-0.334, 0.739, 0.91],
  ];
  for (let i = 0; i < bolt.length; i++) {
    if (i) m.tube("ink", bolt[i - 1], bolt[i], 0.085);
    m.ball("ink", ...bolt[i], 0.087);
  }
  for (const s of [-1, 1]) {
    m.ball("glass", s * 0.878, 0.214, 0.944, 0.163);
    m.ball("glass", s * 1.01, 0.165, 1.236, 0.095);
  }
}

export function reefModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
