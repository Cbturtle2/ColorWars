import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

function eye(m: Model, x: number, y: number, z: number, r: number) {
  m.ball("ink", x, y, z, r, r * 0.92, r * 1.23);
  m.ball("white", x - r * 0.27, y + r * 0.675, z + r * 0.745, r * 0.34);
}

function feet(m: Model, width: number) {
  for (const s of [-1, 1]) {
    m.ball("shade", s * width, -0.42, 0.328, 0.39, 0.417, 0.308);
    m.ball("team", s * width, 0.474, 0.325, 0.401, 0.414, 0.325);
    for (const x of [-0.115, 0.115])
      m.ball("sand", s * width + x, 0.815, 0.264, 0.106, 0.094, 0.146);
  }
}

// A baby triceratops with a scalloped frill and a horn above the muzzle.
function cannon(m: Model, kick: number) {
  feet(m, 0.53);
  m.ball("team", 0, -0.218, 0.869, 0.872, 0.731, 0.648);
  m.ball("shade", 0, -0.454, 1.188, 1.044, 0.264, 0.808);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.501;
    const x = 0.953 * Math.sin(a),
      z = 1.13 + 0.756 * Math.cos(a);
    m.ball("team", x, -0.38, z, 0.317, 0.267, 0.268);
    m.ball("light", x, -0.186, z + 0.033, 0.139, 0.095, 0.11);
  }
  m.ball("team", 0, 0.122, 1.097, 0.807, 0.663, 0.679);
  for (const s of [-1, 1]) {
    const horn: Vertex = [s * 0.65, 0.46, 2.004];
    m.tube("sand", [s * 0.459, 0.119, 1.405], horn, 0.176, 0.043);
    m.ball("sand", ...horn, 0.044);
    eye(m, s * 0.407, 0.608, 1.419, 0.127);
    m.ball("gold", s * 0.57, 0.584, 1.196, 0.118, 0.068, 0.066);
  }
  const at = (d: number): Vertex => [0, d - kick * 0.187, 0.901 + 0.178 * d];
  m.ball("sand", 0, 0.84 - kick * 0.187, 0.647, 0.495, 0.388, 0.147);
  m.tube("team", at(0.439), at(0.894), 0.547, 0.475);
  m.tube("light", at(0.838), at(1.16), 0.471, 0.435, 0, 0.302);
  m.tube("light", at(1.158), at(1.25), 0.435, 0.351, 0, 0.302);
  m.tube("ink", at(0.89), at(0.933), 0.325);
  m.tube(
    "sand",
    [0, 0.908 - kick * 0.187, 1.438],
    [0, 1.04 - kick * 0.187, 1.765],
    0.124,
    0.026,
  );
}

function shotgun(m: Model, kick: number) {
  // Two hatchlings in one shell. Their snouts jump backwards together.
  m.ball("sand", 0, 0, 0.43, 1.13, 0.864, 0.429);
  m.ball("shade", 0, -0.213, 0.698, 1.056, 0.734, 0.448);
  for (const s of [-1, 1]) {
    const x = s * 0.527,
      y = -kick * 0.245;
    m.ball("team", x, 0.0, 0.864, 0.463, 0.52, 0.72);
    for (let i = 0; i < 3; i++) {
      const tip: Vertex = [
        x + s * 0.097,
        -0.151 - i * 0.262 + y * 0.7,
        1.961 - i * i * 0.118,
      ];
      m.tube(
        "gold",
        [x, -0.12 - i * 0.2 + y * 0.7, tip[2] - 0.405],
        tip,
        0.163,
        0.056,
      );
      m.ball("gold", ...tip, 0.056);
    }
    m.ball("team", x, 0.04 + y, 1.362, 0.547, 0.567, 0.487);
    m.ball("light", x, 0.573 + y, 0.836, 0.406, 0.451, 0.169);
    for (const t of [-1, 1]) eye(m, x + 0.214 * t, 0.515 + y, 1.543, 0.094);
    const at = (d: number): Vertex => [x, d + y, 1.047 + 0.159 * d];
    m.tube("team", at(0.394), at(0.879), 0.378, 0.37);
    m.tube("team", at(0.867), at(1.038), 0.37, 0.316, 0, 0.203);
    m.tube("sand", at(1.038), at(1.087), 0.316, 0.271, 0, 0.203);
    m.tube("ink", at(0.903), at(0.929), 0.248);
    m.ball("team", s * 0.741, 0.57, 0.471, 0.238, 0.192, 0.205);
    for (const t of [-1, 1])
      m.ball("sand", s * 0.741 + t * 0.073, 0.721, 0.421, 0.056, 0.043, 0.074);
  }
  m.ball("team", 0, 0.823, 0.433, 0.159, 0.065, 0.123);
}

function mortar(m: Model, kick: number) {
  // A little long-neck balances a spiny, hollow shell on its back.
  feet(m, 0.61);
  m.ball("shade", 0.132, -0.094, 0.578, 0.987, 0.9, 0.486);
  const z = 1.554 - kick * 0.198;
  const at = (d: number): Vertex => [0.163, -0.078 + d * 0.112, z + d];
  m.tube("team", at(-0.903), at(-0.42), 0.88, 0.898);
  m.tube("team", at(-0.43), at(-0.119), 0.9, 0.724, 0, 0.483);
  m.tube("sand", at(-0.177), at(-0.045), 0.784, 0.759, 0, 0.483);
  m.tube("sand", at(-0.045), at(0.03), 0.759, 0.672, 0, 0.483);
  m.tube("ink", at(-0.33), at(-0.279), 0.545);
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.793 - 0.55;
    const tip: Vertex = [
      0.163 + 1.043 * Math.cos(a),
      -0.078 + 1.043 * Math.sin(a),
      z - 0.024,
    ];
    m.tube(
      "gold",
      [0.154 + 0.72 * Math.cos(a), -0.078 + 0.72 * Math.sin(a), z - 0.531],
      tip,
      0.188,
      0.058,
    );
    m.ball("gold", ...tip, 0.059);
  }
  m.tube("team", [-0.531, 0.317, 0.452], [-0.917, 0.46, 1.318], 0.336, 0.225);
  m.ball("team", -0.976, 0.503, 1.455, 0.42, 0.401, 0.393);
  m.ball("light", -0.998, 0.788, 1.317, 0.337, 0.296, 0.204);
  for (const s of [-1, 1]) {
    eye(m, -1.014 + 0.16 * s, 0.828, 1.596, 0.081);
    m.ball("shade", -1.008 + 0.088 * s, 1.024, 1.424, 0.036);
  }
}

function starburst(m: Model, spin: number, kick: number) {
  // A five-bone fossil wheel with a hand-shaped skull at its centre.
  m.ball("shade", 0, 0, 0.336, 1.08, 0.661, 0.336);
  for (let i = -2; i <= 2; i++) {
    const x = 0.426 * i;
    m.ball("team", x, 0.162, 0.507, 0.321, 0.414, 0.332);
    m.ball("light", x, 0.543, 0.56, 0.078, 0.069, 0.08);
  }
  const z = 1.178 + kick * 0.112;
  m.ball("team", 0, -0.129, z, 0.847, 0.291, 0.772);
  for (let i = 0; i < 5; i++) {
    const a = spin + 0.4 * Math.PI * i;
    const at = (r: number, t = 0): Vertex => {
      const v = r * Math.cos(a) - t * Math.sin(a);
      return [
        r * Math.sin(a) + t * Math.cos(a),
        0.166 - v * 0.529,
        z + v * 0.849,
      ];
    };
    m.tube("gold", at(0.238), at(1.024), 0.291, 0.118);
    for (const s of [-1, 1]) m.ball("sand", ...at(1.029, s * 0.107), 0.146);
  }
  m.ball("sand", 0, 0.292, z + 0.238, 0.469, 0.415, 0.434);
  m.box("sand", 0, 0.604, z + 0.049, 0.552, 0.325, 0.448, 0.11);
  for (const s of [-1, 1]) {
    m.ball("ink", s * 0.176, 0.639, z + 0.357, 0.127);
    m.ball("white", s * 0.194 - 0.015, 0.731, z + 0.44, 0.038);
    m.ball("brown", s * 0.074, 0.763, z + 0.103, 0.037, 0.038, 0.061);
  }
}

function generator(m: Model) {
  // A speckled egg powers the nest through a lightning-shaped crack.
  m.ball("brown", 0, 0, 0.268, 1.032, 0.959, 0.26);
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI * i) / 5;
    m.ball(
      i % 2 ? "green" : "shade",
      0.87 * Math.cos(a),
      0.816 * Math.sin(a),
      0.354,
      0.339,
      0.327,
      0.25,
    );
  }
  m.ball("team", 0, 0, 1.177, 0.846, 0.804, 1.132);
  for (const s of [-1, 1]) {
    m.ball("light", s * 0.701, 0.215, 1.628, 0.142);
    m.ball("light", s * 0.556, -0.39, 1.747, 0.106);
    m.ball("sand", s * 0.818, 0.456, 0.702, 0.236, 0.231, 0.336);
    m.ball("team", s * 0.796, 0.639, 0.836, 0.076);
  }
  m.ball("light", -0.237, -0.314, 2.166, 0.123);
  m.ball("light", 0.24, 0.051, 2.194, 0.127);
  const crack: Vertex[] = [
    [-0.16, 0.397, 2.154],
    [-0.554, 0.537, 1.639],
    [0.021, 0.785, 1.588],
    [-0.47, 0.646, 0.976],
  ];
  crack.forEach((v, i) => {
    m.ball("sand", ...v, 0.094);
    if (i) m.tube("sand", crack[i - 1], v, 0.094);
  });
}

export function dinosModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
