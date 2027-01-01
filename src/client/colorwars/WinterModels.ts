import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

function snow(m: Model) {
  m.ball("shade", 0, 0, 0.149, 1.001, 0.81, 0.149);
  m.ball("team", 0, 0, 0.257, 1.03, 0.849, 0.178);
  for (const s of [-1, 1]) {
    m.ball("white", s * 0.824, 0.284, 0.312, 0.327, 0.34, 0.189);
    m.ball("white", s * 0.682, -0.3, 0.284, 0.386, 0.4, 0.238);
  }
}

function cannon(m: Model, kick: number) {
  // A bundled-up snowman firing through the end of his rolled scarf.
  snow(m);
  m.ball("team", 0, -0.098, 0.714, 0.866, 0.737, 0.593);
  m.ball("white", 0, -0.137, 1.264, 0.677, 0.645, 0.678);
  m.ball("shade", 0, -0.196, 1.69, 0.766, 0.696, 0.246);
  m.ball("team", 0, -0.239, 1.758, 0.682, 0.581, 0.335);
  m.ball("white", 0, -0.241, 2.071, 0.169);
  for (const s of [-1, 1]) {
    m.ball("ink", s * 0.226, 0.428, 1.443, 0.083, 0.081, 0.112);
    m.ball("gold", s * 0.417, 0.335, 1.308, 0.106, 0.069, 0.087);
    m.ball("shade", s * 0.789, 0.137, 0.691, 0.217, 0.248, 0.282);
    m.ball("team", s * 0.842, 0.327, 0.796, 0.252, 0.283, 0.322);
    m.ball("light", s * 0.671, 0.484, 0.903, 0.122, 0.119, 0.157);
  }
  m.ball("gold", 0, -0.013, 1.014, 0.786, 0.608, 0.188);
  const p = (t: number): Vertex => [0, t - 0.173 * kick, 0.867 + 0.122 * t];
  m.tube("team", p(0.204), p(0.972), 0.406, 0.322);
  m.tube("white", p(0.658), p(0.764), 0.398, 0.384);
  m.tube("team", p(0.9), p(1.108), 0.381, 0.452, 0, 0.247);
  m.tube("light", p(1.1), p(1.2), 0.453, 0.378, 0, 0.25);
  m.tube("ink", p(1.19), p(1.214), 0.336, 0.303, 0, 0.24);
  m.tube("ink", p(0.969), p(0.994), 0.273);
}

function shotgun(m: Model, kick: number) {
  // Twin candy-striped barrels pop out of a ribboned gift.
  snow(m);
  m.box("team", 0, -0.191, 0.861, 1.807, 1.299, 1.192, 0.147);
  m.box("sand", 0, -0.201, 0.861, 0.261, 1.356, 1.212, 0.072);
  m.box("shade", 0, -0.191, 1.368, 1.863, 1.369, 0.211, 0.078);
  m.box("team", 0, -0.191, 1.492, 1.934, 1.432, 0.224, 0.089);
  m.box("sand", 0, -0.19, 1.526, 0.279, 1.456, 0.211, 0.072);
  m.box("sand", 0, -0.19, 1.526, 1.949, 0.228, 0.222, 0.044);
  for (const s of [-1, 1]) {
    // The loops tilt forward to keep the openings visible from above.
    const loop = (d: number): Vertex => [
      s * 0.312,
      -0.188 + d,
      1.794 + 0.421 * d,
    ];
    m.tube("gold", loop(-0.131), loop(0.128), 0.289, 0.268, 0, 0.131);
    const p = (t: number): Vertex => [
      s * 0.458,
      t - 0.233 * kick,
      0.862 + 0.099 * t,
    ];
    m.tube("shade", p(0.168), p(0.64), 0.429, 0.371);
    m.tube("white", p(0.586), p(1.023), 0.352, 0.336, 0, 0.227);
    m.tube("red", p(0.697), p(0.819), 0.369, 0.36, 0, 0.23);
    m.tube("red", p(0.93), p(1.013), 0.374, 0.389, 0, 0.231);
    m.tube("white", p(1.014), p(1.101), 0.389, 0.345, 0, 0.231);
    m.tube("ink", p(0.728), p(0.754), 0.288);
  }
  m.ball("sand", 0, -0.063, 1.76, 0.211, 0.17, 0.194);
}

function mortar(m: Model, kick: number) {
  // Hot cocoa in a team-coloured mug with marshmallows and a candy cane.
  snow(m);
  const z = 1.43 - 0.183 * kick;
  m.tube(
    "team",
    [0.571, 0, 0.817],
    [0.571, 0.253, 0.886],
    0.531,
    0.51,
    0,
    0.319,
  );
  m.ball("team", -0.164, 0, 0.53, 0.851, 0.832, 0.352);
  m.tube("team", [-0.164, 0, 0.545], [-0.164, 0, z], 0.845, 0.82, 0, 0.674);
  m.tube(
    "light",
    [-0.164, 0, z - 0.119],
    [-0.164, 0, z + 0.031],
    0.844,
    0.893,
    0,
    0.641,
  );
  m.tube(
    "white",
    [-0.164, 0, z + 0.03],
    [-0.164, 0, z + 0.121],
    0.893,
    0.816,
    0,
    0.631,
  );
  m.tube(
    "ink",
    [-0.164, 0, z - 0.178],
    [-0.164, 0, z + 0.074],
    0.693,
    0.693,
    0,
    0.61,
  );
  m.tube("brown", [-0.164, 0, z - 0.126], [-0.164, 0, z - 0.104], 0.648);
  for (const x of [-0.373, 0.008])
    m.box("white", x, 0.058, z - 0.018, 0.267, 0.237, 0.261, 0.097);
  for (const s of [-1, 1]) {
    m.ball("ink", -0.164 + s * 0.244, 0.797, 0.871, 0.082, 0.06, 0.113);
    m.ball("gold", -0.164 + s * 0.41, 0.742, 0.736, 0.103, 0.055, 0.063);
  }
  // A striped cane curled over the far edge.
  const p = (i: number): Vertex => [
    0.186 + 0.047 * i,
    -0.289,
    z - 0.103 + 0.149 * i,
  ];
  for (let i = 0; i < 4; i++)
    m.tube(i % 2 ? "red" : "white", p(i), p(i + 1), 0.106);
  const hook: Vertex[] = [
    p(4),
    [0.509, -0.284, z + 0.586],
    [0.675, -0.284, z + 0.536],
    [0.737, -0.284, z + 0.393],
  ];
  for (let i = 0; i < hook.length; i++) {
    const color = i % 2 ? "white" : "red";
    if (i) m.tube(color, hook[i - 1], hook[i], 0.105);
    m.ball(color, ...hook[i], 0.106);
  }
}

function starburst(m: Model, spin: number, kick: number) {
  snow(m);
  m.ball("shade", 0, -0.383, 0.901, 0.812, 0.433, 0.827);
  m.ball("team", 0, -0.206, 1.02, 0.888, 0.442, 0.846);
  const z = 1.265 + 0.079 * kick;
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * Math.PI * 2) / 5,
      c = Math.cos(a),
      s = Math.sin(a);
    const p = (r: number, u = 0): Vertex => [
      r * s + u * c,
      0.393 - 0.45 * (r * c - u * s),
      z + 0.893 * (r * c - u * s),
    ];
    m.tube("white", p(0.014), p(0.996), 0.142, 0.096);
    m.ball("white", ...p(0.997), 0.131);
    for (const t of [-1, 1]) {
      const tip = p(0.783, 0.246 * t);
      m.tube("white", p(0.503), tip, 0.094, 0.083);
      m.ball("white", ...tip, 0.084);
    }
  }
  m.ball("light", 0, 0.367, z, 0.344);
  m.ball("sand", 0, 0.553, z + 0.091, 0.211);
  m.ball("white", -0.064, 0.664, z + 0.212, 0.081);
}

function generator(m: Model) {
  // Snow-covered cabin with log walls and a glowing lightning window.
  snow(m);
  for (let i = 0; i < 4; i++)
    m.box("team", 0, 0, 0.374 + 0.207 * i, 1.643, 1.136, 0.311, 0.137);
  m.box("shade", 0.496, -0.284, 1.429, 0.333, 0.361, 0.835, 0.072);
  m.ball("white", 0.496, -0.284, 1.848, 0.254, 0.245, 0.109);
  m.ball("white", 0.458, -0.119, 2.064, 0.122);
  m.ball("team", 0, 0.006, 1.208, 0.774, 0.549, 0.585);
  for (const s of [-1, 1]) {
    const ridge: Vertex = [0, 0.637, 1.782],
      eave: Vertex = [s * 0.94, 0.637, 1.173];
    m.tube("shade", ridge, eave, 0.183);
    // Laid rolls of white clay make a scalloped snow line.
    for (let i = 0; i < 6; i++) {
      const y = -0.543 + i * 0.232;
      const end: Vertex = [s * 0.94, y, 1.296];
      m.tube("white", [0, y, 1.893], end, 0.16, 0.172);
      m.ball("white", ...end, 0.17);
      m.ball("white", 0, y, 1.893, 0.164);
    }
    m.ball("sand", s * 0.79, 0, 0.789, 0.086, 0.214, 0.215);
  }
  m.ball("shade", 0, 0.534, 0.905, 0.582, 0.269, 0.626);
  m.ball("sand", 0, 0.701, 0.98, 0.469, 0.192, 0.501);
  const bolt: Vertex[] = [
    [0.129, 0.842, 1.344],
    [-0.161, 0.927, 0.988],
    [0.17, 0.918, 1.019],
    [-0.143, 0.851, 0.614],
  ];
  for (let i = 0; i < bolt.length; i++) {
    if (i) m.tube("ink", bolt[i - 1], bolt[i], 0.077);
    m.ball("ink", ...bolt[i], 0.078);
  }
}

export function winterModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
