import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

// A shark-faced barrel rides on oversized caterpillar tracks.
function cannon(m: Model, kick: number) {
  m.box("team", 0, -0.055, 0.623, 1.46, 1.54, 0.715, 0.18);
  for (const s of [-1, 1]) {
    m.box("ink", s * 0.782, -0.03, 0.399, 0.46, 1.62, 0.736, 0.23);
    for (const y of [-0.489, 0, 0.489]) {
      m.tube(
        "gold",
        [s * 0.992, y, 0.405],
        [s * 1.055, y, 0.405],
        0.224,
        0.206,
        8,
      );
      m.tube(
        "ink",
        [s * 1.055, y, 0.405],
        [s * 1.069, y, 0.405],
        0.096,
        0.096,
        6,
      );
    }
    m.box("light", s * 0.742, -0.023, 0.729, 0.605, 1.38, 0.157);
  }
  const y = -0.16 * kick;
  const line = (d: number): Vertex => [0, d + y, 1.228];
  m.tube("shade", line(-0.839), line(-0.527), 0.374, 0.608);
  m.tube("team", line(-0.55), line(0.801), 0.627, 0.556);
  m.tube("gold", line(0.793), line(0.972), 0.625, 0.662, 0, 0.379);
  m.tube("gold", line(0.972), line(1.174), 0.662, 0.577, 0, 0.379);
  m.tube("ink", line(1.174), line(1.191), 0.526, 0.498, 0, 0.379);
  m.tube("ink", line(0.792), line(0.814), 0.417);
  for (const s of [-1, 1]) {
    const p = (x: number, d: number, z: number): Vertex => [
      s * x,
      d + y,
      z - 0.059,
    ];
    m.face(
      "shade",
      p(0.106, -0.585, 1.825),
      p(0.106, -0.61, 2.031),
      p(0.106, -0.05, 1.868),
    );
    if (s > 0)
      m.face(
        "team",
        p(0.106, -0.61, 2.031),
        p(-0.106, -0.61, 2.031),
        p(-0.106, -0.05, 1.868),
        p(0.106, -0.05, 1.868),
      );
    m.ball("white", ...p(0.474, -0.066, 1.563), 0.17, 0.226, 0.216);
    m.ball("ink", ...p(0.588, 0.03, 1.59), 0.085, 0.093, 0.118);
    m.tube("ink", p(0.52, -0.305, 1.804), p(0.555, 0.185, 1.694), 0.069);
    m.face(
      "ink",
      p(0.64, -0.4, 1.289),
      p(0.588, 0.773, 1.432),
      p(0.588, 0.773, 0.967),
    );
    for (let i = 0; i < 3; i++) {
      const a = 0.083 + 0.232 * i;
      m.face(
        "white",
        p(0.644, a, 1.331),
        p(0.644, a + 0.218, 1.365),
        p(0.644, a + 0.131, 1.152 - 0.048 * i),
      );
    }
  }
}

// The mortar punches out of an impact crater, with flared exhaust fins.
function mortar(m: Model, kick: number) {
  m.tube("shade", [0, 0, 0.046], [0, 0, 0.539], 0.978, 0.785, 8);
  for (let i = 0; i < 9; i++) {
    const a = (i * 2 * Math.PI) / 9;
    const at = (r: number, z: number, da = 0): Vertex => [
      r * Math.sin(a + da),
      r * Math.cos(a + da),
      z,
    ];
    const apex = at(i % 2 ? 1.283 : 1.147, i % 2 ? 0.833 : 0.545);
    for (const s of [-1, 1])
      m.face(
        s < 0 ? "orange" : "gold",
        at(0.91, 0.146, s * 0.42),
        at(0.632, 0.565),
        apex,
      );
    m.face("red", at(0.91, 0.146, 0.42), at(0.91, 0.146, -0.42), apex);
  }
  const z = 1.686 - kick * 0.264;
  const at = (d: number): Vertex => [0, 0.215 * d, z + d];
  m.tube("team", [0, -0.119, 0.38], at(-0.378), 0.418, 0.847, 8);
  m.tube("ink", at(-0.508), at(-0.376), 0.886, 0.875, 8);
  m.tube("team", at(-0.381), at(-0.115), 0.885, 1.015, 8, 0.644);
  m.tube("gold", at(-0.115), at(0.027), 1.015, 0.954, 8, 0.644);
  m.tube("ink", at(-0.376), at(0.052), 0.784, 0.783, 8, 0.645);
  m.tube("orange", at(-0.336), at(-0.312), 0.685, 0.685, 8);
  m.tube("gold", at(-0.31), at(-0.279), 0.475, 0.475, 8);
  for (const s of [-1, 1]) {
    m.box("team", s * 0.766, 0, 0.779, 0.424, 0.505, 0.964, 0.089);
    m.tube("gold", [s * 0.938, 0, 1], [s * 1.104, 0, 1], 0.239, 0.208, 6);
    m.face(
      "white",
      [s * 0.338, 0.678, 0.833],
      [0, 0.733, 1.158],
      [s * 0.054, 0.718, 0.88],
    );
  }
}

// Each of the five rays splinters into a short red secondary spark.
function starburst(m: Model, spin: number, kick: number) {
  m.box("ink", 0, 0, 0.193, 1.85, 1.26, 0.32, 0.103);
  m.box("team", 0, 0, 0.478, 2.084, 1.23, 0.515, 0.192);
  for (const s of [-1, 1]) {
    m.box("shade", s * 0.633, -0.194, 0.888, 0.449, 0.635, 1.057, 0.144);
    m.ball("gold", s * 0.772, 0.524, 0.427, 0.125);
  }
  const hub = (x: number, y: number, d: number): Vertex => [
    x,
    0.116 - 0.48 * y + 0.88 * d,
    1.182 + 0.055 * kick + 0.88 * y + 0.48 * d,
  ];
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * 2 * Math.PI) / 5;
    const ray = (r: number, t: number, d: number): Vertex =>
      hub(r * Math.sin(a + t), r * Math.cos(a + t), d);
    const tip = ray(1.143, 0, 0.041);
    for (const s of [-1, 1]) {
      const base = ray(0.544, s * 0.628, 0.107);
      m.face(s < 0 ? "gold" : "orange", hub(0, 0, 0.35), base, tip);
      m.face("red", base, tip, ray(1.117, 0, -0.114));
      m.face(
        "red",
        base,
        ray(0.774, s * 0.427, -0.067),
        ray(0.584, s * 0.244, -0.088),
      );
    }
  }
  m.tube("ink", hub(0, 0, 0.219), hub(0, 0, 0.36), 0.49, 0.484);
  m.tube("team", hub(0, 0, 0.361), hub(0, 0, 0.42), 0.413, 0.397);
  m.tube("white", hub(0, 0.304, 0.456), hub(0, -0.06, 0.456), 0.123, 0.066, 8);
  m.ball("white", ...hub(0, -0.211, 0.462), 0.085);
}

function generator(m: Model) {
  m.box("ink", 0, 0, 0.158, 2.07, 1.465, 0.3);
  m.box("team", 0, 0, 0.502, 1.932, 1.312, 0.634, 0.126);
  for (const s of [-1, 1]) {
    m.box("gold", s * 0.787, 0, 0.529, 0.216, 1.352, 0.694, 0.049);
    m.box("shade", s * 0.682, -0.048, 0.963, 0.385, 0.774, 0.573);
    m.tube(
      "gold",
      [s * 0.692, -0.048, 1.195],
      [s * 0.984, -0.048, 1.567],
      0.237,
      0.157,
      6,
    );
    m.ball("white", s * 0.984, -0.048, 1.567, 0.155);
  }
  for (let i = -2; i <= 2; i++)
    m.box("ink", i * 0.192, 0.664, 0.516, 0.11, 0.103, 0.324);
  m.tube("team", [0, -0.317, 1.119], [0, 0.095, 1.325], 0.828, 0.768, 10);
  const bolt = [
    [0.016, 0.818],
    [0.614, 0.818],
    [0.102, 0.161],
    [0.651, 0.161],
    [-0.497, -0.959],
    [-0.157, -0.155],
    [-0.638, -0.155],
  ];
  const layer = (d: number) =>
    bolt.map(([x, z]): Vertex => [
      x,
      0.292 - z * 0.435 + d,
      1.296 + z * 0.903 + d * 0.435,
    ]);
  const back = layer(-0.194),
    front = layer(0.103);
  for (let i = 0; i < front.length; i++) {
    const j = (i + 1) % front.length;
    m.face("orange", back[i], back[j], front[j], front[i]);
  }
  const [a, b, c, d, e, f, g] = front;
  m.face("gold", a, b, c, g);
  m.face("gold", g, c, d, f);
  m.face("gold", d, e, f);
}

// Dual exhausts and a giant spoiler on a hot rod chassis.
function shotgun(m: Model, kick: number) {
  m.box("team", 0, -0.05, 0.612, 1.701, 1.695, 0.797, 0.227);
  m.box("ink", 0, -0.071, 0.915, 1.608, 1.289, 0.338, 0.113);
  m.box("team", 0, -0.771, 1.567, 1.655, 0.258, 0.199);
  for (const s of [-1, 1]) {
    m.box("gold", s * 0.676, -0.723, 1.392, 0.203, 0.412, 0.842);
    m.tube("ink", [s * 0.563, 0, 0.583], [s * 1.112, 0, 0.583], 0.581);
    m.tube("gold", [s * 1.11, 0, 0.583], [s * 1.16, 0, 0.583], 0.343, 0.294, 8);
    m.ball("team", s * 1.164, 0, 0.583, 0.102, 0.199, 0.199);
    const at = (d: number): Vertex => [s * 0.449, d - kick * 0.225, 1.283];
    m.tube("team", at(-0.522), at(0.59), 0.448, 0.382, 8);
    m.tube("white", at(-0.271), at(-0.136), 0.447, 0.441, 8);
    m.tube("gold", at(0.515), at(0.704), 0.414, 0.478, 8, 0.299);
    m.tube("red", at(0.695), at(0.99), 0.475, 0.479, 8, 0.299);
    m.tube("white", at(0.99), at(1.066), 0.479, 0.439, 8, 0.299);
    m.tube("ink", at(0.582), at(0.606), 0.32);
    m.box("white", s * 0.254, 0.792, 0.611, 0.178, 0.134, 0.21);
  }
}

export function comicModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
