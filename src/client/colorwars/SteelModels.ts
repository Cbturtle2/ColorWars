import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

function caution(m: Model, y: number, z: number, width: number) {
  m.box("ink", 0, y, z, width, 0.08, 0.2, 0.013);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * width * 0.23;
    m.face(
      "white",
      [x - width * 0.1, y + 0.042, z - 0.088],
      [x + 0.003, y + 0.042, z - 0.088],
      [x + width * 0.1, y + 0.042, z + 0.088],
      [x - 0.003, y + 0.042, z + 0.088],
    );
  }
}

// The running gear stays below the turret so the barrels can recoil.
function tracks(m: Model) {
  m.box("shade", 0, 0, 0.42, 1.84, 1.38, 0.53, 0.14);
  for (const s of [-1, 1]) {
    const x = s * 0.85;
    m.box("ink", x, 0, 0.34, 0.45, 1.76, 0.62, 0.16);
    for (let i = -2; i <= 2; i++) {
      const y = i * 0.308;
      m.tube("steel", [x, y, 0.32], [s * 1.091, y, 0.32], 0.159, 0.144, 9);
      m.tube(
        "gold",
        [s * 1.09, y, 0.32],
        [s * 1.105, y, 0.32],
        0.056,
        0.056,
        6,
      );
      for (const z of [0.103, 0.622])
        m.box("steel", x, y, z, 0.46, 0.224, 0.092, 0.021);
    }
    for (const end of [-1, 1])
      for (const z of [0.23, 0.43])
        m.box("steel", x, end * 0.887, z, 0.41, 0.079, 0.092, 0.018);
    m.box("team", x, 0.06, 0.7, 0.49, 1.44, 0.14, 0.045);
  }
  caution(m, 0.7, 0.45, 0.93);
}

function cannon(m: Model, kick: number) {
  tracks(m);
  m.tube("steel", [0, 0, 0.57], [0, 0, 0.87], 0.77, 0.71, 10);
  m.box("team", 0, -0.23, 1.08, 1.44, 1.24, 0.78, 0.21);
  // Hatch, periscope and a long rifled gun with a box muzzle brake.
  m.tube("shade", [0, -0.36, 1.45], [0, -0.36, 1.56], 0.37);
  m.tube("team", [0, -0.36, 1.56], [0, -0.36, 1.63], 0.36, 0.3);
  m.box("ink", -0.44, 0, 1.49, 0.27, 0.16, 0.17, 0.025);
  m.box("glass", -0.44, 0.08, 1.49, 0.2, 0.025, 0.08, 0.01);
  for (const s of [-1, 1]) {
    m.box("shade", 0.69 * s, -0.23, 1.14, 0.15, 0.71, 0.37);
    m.box("white", 0.755 * s, -0.23, 1.14, 0.037, 0.21, 0.27, 0.012);
  }
  const at = (y: number): Vertex => [0, y - 0.2 * kick, 1.19 + y * 0.08];
  m.tube("steel", at(0.15), at(0.62), 0.414, 0.334, 8);
  m.tube("gold", at(0.62), at(1.1), 0.226);
  m.tube("ink", at(0.73), at(0.83), 0.238);
  m.tube("team", at(0.99), at(1.22), 0.409, 0.47, 4, 0.2);
  m.tube("gold", at(1.22), at(1.32), 0.47, 0.42, 4, 0.2);
  m.tube("ink", at(1.06), at(1.11), 0.206);
}

function shotgun(m: Model, kick: number) {
  // Two short heavy barrels ride in an open armoured yoke.
  m.tube("ink", [0, 0, 0.03], [0, 0, 0.26], 1.13, 1.16, 8);
  m.tube("team", [0, 0, 0.26], [0, 0, 0.51], 1.16, 1.01, 8);
  m.tube("steel", [0, 0, 0.51], [0, 0, 0.74], 0.86, 0.71, 8);
  for (const s of [-1, 1]) {
    m.box("team", s * 0.86, -0.18, 0.88, 0.37, 1.07, 0.99, 0.12);
    m.tube(
      "gold",
      [s * 0.96, -0.2, 1.02],
      [s * 1.1, -0.2, 1.02],
      0.28,
      0.25,
      8,
    );
    m.tube("ink", [s * 1.1, -0.2, 1.02], [s * 1.12, -0.2, 1.02], 0.11, 0.11, 6);
    const at = (y: number): Vertex => [
      s * 0.42,
      y - 0.29 * kick,
      1.22 + y * 0.13,
    ];
    m.tube("shade", at(-0.63), at(0.17), 0.41, 0.4, 8);
    m.tube("team", at(0.15), at(0.69), 0.396, 0.38, 12, 0.265);
    m.tube("ink", at(0.12), at(0.18), 0.37);
    m.tube("white", at(0.45), at(0.53), 0.399, 0.399, 12, 0.265);
    m.tube("steel", at(0.68), at(1.01), 0.396, 0.45, 12, 0.265);
    m.tube("gold", at(1.01), at(1.095), 0.45, 0.431, 12, 0.265);
  }
  caution(m, 0.79, 0.56, 0.97);
}

function mortar(m: Model, kick: number) {
  m.box("shade", 0, 0, 0.22, 1.64, 1.58, 0.39, 0.14);
  // Four hinged outriggers brace an oversized siege tube.
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const foot: Vertex = [x * 0.82, y * 0.76, 0.2];
      m.box("steel", foot[0], foot[1], 0.135, 0.414, 0.445, 0.26, 0.07);
      m.tube("gold", foot, [x * 0.5, y * 0.46, 0.81], 0.118);
      m.tube("team", foot, [x * 0.68, y * 0.63, 0.5], 0.177, 0.17, 8);
    }
  const z = 1.79 - 0.27 * kick;
  m.tube("steel", [0, 0, 0.29], [0, 0, 0.79], 0.77, 0.694, 12);
  m.tube("team", [0, 0, 0.7], [0, 0, z - 0.23], 0.7, 0.807, 12, 0.52);
  m.tube("ink", [0, 0, 0.71], [0, 0, 0.76], 0.57);
  m.tube("ink", [0, 0, z - 0.33], [0, 0, z - 0.22], 0.836, 0.824, 12, 0.56);
  m.tube("gold", [0, 0, z - 0.22], [0, 0, z], 0.84, 0.81, 12, 0.52);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    m.tube(
      "steel",
      [0.68 * Math.cos(a), 0.68 * Math.sin(a), z],
      [0.68 * Math.cos(a), 0.68 * Math.sin(a), z + 0.05],
      0.065,
      0.058,
      6,
    );
  }
  caution(m, 0.77, z - 0.54, 0.9);
}

function starburst(m: Model, spin: number, kick: number) {
  m.box("steel", 0, 0, 0.2, 1.94, 1.05, 0.36, 0.1);
  for (const s of [-1, 1]) {
    m.box("team", s * 0.76, -0.12, 0.69, 0.43, 0.69, 1.11, 0.13);
    m.tube("gold", [s * 0.78, -0.05, 1.05], [s * 1.05, -0.05, 1.05], 0.23);
  }
  // Five rotating, carbide-tipped teeth on a bolted drive hub.
  const point = (a: number, r: number, d: number): Vertex => [
    Math.sin(a) * r,
    0.25 - 0.15 * kick + 0.89 * d - 0.45 * Math.cos(a) * r,
    1.22 + 0.45 * d + 0.89 * Math.cos(a) * r,
  ];
  m.tube("ink", point(0, 0, -0.48), point(0, 0, 0.02), 0.58, 0.68, 20);
  for (let i = 0; i < 5; i++) {
    const a = spin + i * Math.PI * 0.4;
    const tooth = (d: number) => [
      point(a - 0.58, 0.51, d),
      point(a - 0.21, 1.03, d),
      point(a + 0.12, 1.16, d),
      point(a + 0.39, 0.47, d),
    ];
    const back = tooth(-0.11),
      front = tooth(0.18);
    for (let j = 0; j < 4; j++) {
      const k = (j + 1) % 4;
      m.face("steel", back[j], back[k], front[k], front[j]);
    }
    m.face("team", ...front);
    m.face(
      "white",
      front[1],
      front[2],
      point(a + 0.178, 0.94, 0.19),
      point(a - 0.293, 0.88, 0.19),
    );
    m.tube("gold", point(a, 0.55, 0.16), point(a, 0.55, 0.22), 0.088, 0.074, 6);
  }
  m.tube("gold", point(0, 0, 0.03), point(0, 0, 0.3), 0.49, 0.42, 10);
  m.tube("ink", point(0, 0, 0.3), point(0, 0, 0.37), 0.33, 0.3, 12);
  m.tube("white", point(0, 0, 0.37), point(0, 0, 0.46), 0.23, 0.19, 6);
}

function generator(m: Model) {
  // A diesel power pack with side cooling fins and a pair of stacks.
  m.box("ink", 0, 0, 0.15, 2.08, 1.55, 0.29, 0.07);
  m.box("team", 0, 0, 0.86, 1.95, 1.37, 1.31, 0.1);
  m.box("team", 0, 0, 1.52, 2.04, 1.45, 0.19, 0.051);
  for (const s of [-1, 1]) {
    m.box("gold", s * 0.853, 0.678, 0.88, 0.159, 0.132, 1.12, 0.03);
    const x = s * 0.555;
    m.tube("ink", [x, -0.18, 1.6], [x, -0.18, 1.77], 0.299, 0.25, 8);
    m.tube("gold", [x, -0.18, 1.77], [x, -0.18, 2.03], 0.2, 0.2, 12, 0.131);
    m.tube("ink", [x, -0.18, 2.03], [x, -0.18, 2.13], 0.245, 0.24, 12, 0.131);
  }
  for (let i = -2; i <= 2; i++)
    m.box("ink", -0.98, 0, 0.87 + i * 0.19, 0.071, 0.81, 0.091, 0.02);
  m.box("gold", 0, 0.21, 1.623, 0.42, 0.43, 0.14, 0.034);
  m.box("red", 0, 0.21, 1.722, 0.26, 0.19, 0.09, 0.02);
  caution(m, 0.71, 0.31, 1.41);
  m.box("ink", 0, 0.7, 0.965, 1.14, 0.14, 1.02, 0.063);
  const at = (x: number, z: number): Vertex => [
    x,
    0.926 - (z - 0.97) * 0.32,
    z,
  ];
  m.face(
    "white",
    at(-0.1, 1.403),
    at(0.28, 1.403),
    at(0.061, 1.08),
    at(-0.39, 0.925),
  );
  m.face(
    "white",
    at(-0.39, 0.925),
    at(0.061, 1.08),
    at(0.394, 1.08),
    at(-0.034, 0.925),
  );
  m.face("white", at(-0.034, 0.925), at(0.394, 1.08), at(-0.21, 0.633));
}

export function steelModel(m: Model, kind: Kind, spin: number, kick: number) {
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
