import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Paint, Vertex } from "./Model";

function wheel(m: Model, s: number) {
  const center = (x: number): Vertex => [x * s, 0.035, 0.534];
  m.tube("ink", center(0.63), center(0.88), 0.537, 0.537, 16, 0.374);
  m.tube("gold", center(0.879), center(0.915), 0.489, 0.489, 16, 0.37);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    m.tube(
      "gold",
      center(0.805),
      [s * 0.805, 0.035 + 0.403 * Math.cos(a), 0.534 + 0.403 * Math.sin(a)],
      0.062,
      0.052,
      6,
    );
  }
  m.tube("team", center(0.723), center(0.946), 0.201, 0.158, 10);
  m.tube("sand", center(0.943), center(0.991), 0.093, 0.08, 8);
}

function cannon(m: Model, kick: number) {
  // A painted naval carriage with open spokes and a pair of iron trunnions.
  m.box("brown", 0, -0.062, 0.35, 1.107, 1.364, 0.242);
  m.tube("ink", [-0.91, 0.035, 0.534], [0.91, 0.035, 0.534], 0.103);
  for (const s of [-1, 1]) {
    const x = 0.496 * s;
    m.box("team", x, -0.076, 0.672, 0.215, 1.411, 0.478);
    m.box("shade", x, -0.061, 0.911, 0.217, 0.898, 0.315);
    m.tube("gold", [x, 0, 1.102], [s * 0.699, 0, 1.102], 0.188);
    m.ball("sand", s * 0.696, 0, 1.102, 0.063, 0.103, 0.103);
    wheel(m, s);
  }
  const at = (y: number): Vertex => [0, y - 0.168 * kick, 1.158 + 0.117 * y];
  m.ball("gold", ...at(-0.856), 0.133);
  m.ball("shade", ...at(-0.494), 0.494, 0.373, 0.494);
  m.tube("team", at(-0.559), at(0.266), 0.491, 0.397);
  m.tube("team", at(0.266), at(0.941), 0.397, 0.331, 0, 0.258);
  m.tube("ink", at(0.238), at(0.292), 0.334);
  m.tube("gold", at(-0.552), at(-0.442), 0.516);
  m.tube("sand", at(-0.465), at(-0.426), 0.518);
  m.tube("gold", at(0.153), at(0.252), 0.441, 0.431);
  m.tube("ink", at(0.869), at(1.233), 0.357, 0.511, 0, 0.247);
  m.tube("gold", at(0.934), at(1.197), 0.399, 0.538, 0, 0.277);
  m.tube("sand", at(1.189), at(1.221), 0.542, 0.524, 0, 0.371);
  m.tube("ink", at(1.22), at(1.243), 0.422, 0.414, 0, 0.267);
  // Lit touch hole above the breech.
  m.tube("ink", at(-0.272), [0, -0.36 - 0.168 * kick, 1.745], 0.056);
  m.ball("gold", 0, -0.36 - 0.168 * kick, 1.747, 0.09);
}

function shotgun(m: Model, kick: number) {
  // Two flared brass bells mounted on a painted swivel gun stock.
  m.tube("ink", [0, 0, 0.016], [0, 0, 0.192], 0.938, 0.932, 12);
  m.tube("team", [0, 0, 0.191], [0, 0, 0.373], 0.932, 0.783, 12);
  m.tube("sand", [0, 0, 0.372], [0, 0, 0.431], 0.783, 0.744, 12);
  m.box("brown", 0, -0.107, 0.57, 1.376, 0.95, 0.393, 0.127);
  const y = -0.251 * kick;
  m.box("team", 0, y - 0.131, 0.883, 1.594, 1.181, 0.489, 0.116);
  m.box("brown", 0, y - 0.612, 1.206, 1.226, 0.441, 0.613, 0.165);
  for (const s of [-1, 1]) {
    m.tube(
      "gold",
      [s * 0.73, -0.137, 0.841],
      [s * 0.876, -0.137, 0.841],
      0.186,
    );
    m.ball("sand", s * 0.876, -0.137, 0.841, 0.047, 0.089, 0.089);
    const at = (d: number): Vertex => [
      s * (0.32 + 0.115 * d),
      y + d,
      1.231 + 0.094 * d,
    ];
    m.tube("team", at(-0.48), at(0.524), 0.307, 0.261);
    m.tube("sand", at(-0.45), at(-0.387), 0.337);
    m.tube("gold", at(0.092), at(0.199), 0.312);
    m.tube("ink", at(0.412), at(0.582), 0.248);
    m.tube("gold", at(0.483), at(0.979), 0.267, 0.442, 0, 0.203);
    m.tube("ink", at(0.512), at(1.035), 0.219, 0.379, 0, 0.194);
    m.tube("sand", at(0.965), at(1.047), 0.448, 0.437, 0, 0.337);
    m.tube("ink", at(-0.264), [s * 0.275, y - 0.482, 1.633], 0.056);
    m.ball("gold", s * 0.275, y - 0.482, 1.633, 0.078);
  }
}

function mortar(m: Model, kick: number) {
  // Powder keg bound with painted hoops, on a pair of timber skids.
  for (const s of [-1, 1]) {
    m.box("ink", s * 0.516, 0, 0.128, 0.343, 1.485, 0.25);
    m.box("gold", 0, s * 0.505, 0.298, 1.803, 0.276, 0.213);
    for (const t of [-1, 1]) m.ball("sand", s * 0.795, t * 0.505, 0.397, 0.069);
  }
  const z = 1.636 - 0.183 * kick;
  const ring = (paint: Paint, h: number, r: number, top: number, b: number) =>
    m.tube(paint, [0, 0, h], [0, 0, top], r, b, 16, 0.531);
  // Taper each stave inward at both ends, leaving a dark seam.
  ring("ink", 0.282, 0.654, 0.91, 0.837);
  ring("ink", 0.91, 0.837, z, 0.682);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const p = (t: number, r: number, h: number): Vertex => [
      r * Math.cos(a + t),
      r * Math.sin(a + t),
      h,
    ];
    const strip = (
      color: Paint,
      h: number,
      r: number,
      top: number,
      b: number,
    ) => {
      m.face(
        color,
        p(-0.186, r, h),
        p(0.186, r, h),
        p(0.186, b, top),
        p(-0.186, b, top),
      );
    };
    strip(i % 2 ? "gold" : "orange", 0.284, 0.666, 0.91, 0.854);
    strip(i % 2 ? "orange" : "gold", 0.91, 0.854, z, 0.697);
    if (i % 2 === 0) m.ball("sand", ...p(0, 0.869, 0.91), 0.053);
  }
  ring("team", 0.396, 0.739, 0.563, 0.784);
  ring("team", 0.751, 0.85, 1.046, 0.87);
  ring("team", z - 0.253, 0.819, z - 0.044, 0.789);
  ring("sand", z - 0.044, 0.792, z, 0.777);
  ring("ink", z - 0.194, 0.618, z + 0.018, 0.621);
  m.tube("orange", [0, 0, z - 0.38], [0, 0, z - 0.341], 0.547);
  m.tube("gold", [0, 0, z - 0.341], [0, 0, z - 0.334], 0.384);
  for (const s of [-1, 1]) {
    m.tube("ink", [s * 0.779, 0, 0.977], [s * 0.959, 0, 0.977], 0.172);
    m.tube("gold", [s * 0.95, 0, 0.977], [s * 0.998, 0, 0.977], 0.106);
    m.tube(
      "sand",
      [s * 0.902, 0, 0.769],
      [s * 0.975, 0, 0.769],
      0.243,
      0.243,
      12,
      0.183,
    );
  }
}

function starburst(m: Model, spin: number, kick: number) {
  // An inlaid compass rose set into the spokes of a ship's helm.
  m.box("ink", 0, 0, 0.119, 1.787, 1.071, 0.238);
  m.box("team", 0, 0, 0.264, 1.706, 1.04, 0.174);
  for (const s of [-1, 1]) {
    m.tube(
      "brown",
      [s * 0.605, -0.164, 0.338],
      [s * 0.179, -0.322, 1.132],
      0.145,
      0.12,
      8,
    );
    m.ball("sand", s * 0.677, 0.319, 0.337, 0.076);
  }
  const center = (h: number): Vertex => [
    0,
    0.115 + h * 0.916,
    1.176 + 0.08 * kick + h * 0.4,
  ];
  m.tube("ink", center(-0.553), center(-0.147), 0.279);
  m.tube("team", center(-0.152), center(0.027), 0.814, 0.814, 30, 0.639);
  m.tube("sand", center(0.027), center(0.059), 0.814, 0.814, 30, 0.761);
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * 2 * Math.PI) / 5;
    function at(r: number, h: number, offset = 0): Vertex {
      const t = a + offset,
        y = r * Math.cos(t);
      const [, v, z] = center(h);
      return [r * Math.sin(t), v - 0.4 * y, z + 0.916 * y];
    }
    m.tube("brown", at(0.23, -0.069), at(1.002, -0.069), 0.099, 0.07, 8);
    m.ball("gold", ...at(1.026, -0.069), 0.105);
    m.tube("sand", at(0.84, -0.069), at(0.892, -0.069), 0.102);
    for (const s of [-1, 1]) {
      const b = at(0.354, 0.106, (s * Math.PI) / 5);
      m.face(s === 1 ? "sand" : "gold", at(0, 0.378), at(0.979, 0.106), b);
      m.face(
        "orange",
        b,
        at(0.979, 0.106),
        at(0.979, -0.076),
        at(0.354, -0.076, (s * Math.PI) / 5),
      );
    }
  }
  m.tube("ink", center(0.218), center(0.365), 0.288);
  m.tube("team", center(0.356), center(0.415), 0.233);
  m.ball("sand", ...center(0.418), 0.112);
}

function generator(m: Model) {
  // A wind-powered workshop with a swept four-sail rotor behind its roof.
  const hub: Vertex = [0, -0.279, 1.25];
  m.tube("brown", [0, -0.28, 0.115], hub, 0.151);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + 0.98;
    const point = (r: number, w: number): Vertex => [
      r * Math.sin(a) + w * Math.cos(a),
      -0.253,
      1.25 + r * Math.cos(a) - w * Math.sin(a),
    ];
    m.face(
      "sand",
      point(0.223, 0),
      point(1.123, 0),
      point(1.123, 0.365),
      point(0.396, 0.178),
    );
    m.tube("brown", hub, point(1.147, 0), 0.042);
    m.tube("team", point(1.109, 0), point(1.109, 0.37), 0.066);
    m.tube("orange", point(0.827, 0), point(0.827, 0.301), 0.028);
  }
  m.box("ink", 0, 0.093, 0.117, 1.561, 1.146, 0.23);
  m.box("team", 0, 0.097, 0.677, 1.269, 0.974, 0.993);
  for (const s of [-1, 1]) {
    m.box("gold", s * 0.603, 0.531, 0.711, 0.127, 0.179, 1.037);
    m.box("shade", s * 0.623, 0.094, 0.714, 0.088, 0.519, 0.527);
    m.box("sand", s * 0.67, 0.094, 0.714, 0.035, 0.341, 0.36);
    m.box("brown", s * 0.688, 0.094, 0.714, 0.037, 0.045, 0.367);
    m.box("brown", s * 0.688, 0.094, 0.714, 0.037, 0.343, 0.055);
  }
  const ridge: Vertex = [0, 0.682, 1.693];
  m.face("gold", [-0.783, 0.682, 1.123], [0.783, 0.682, 1.123], ridge);
  for (const s of [-1, 1]) {
    m.face(
      "shade",
      ridge,
      [0, -0.193, 1.693],
      [0.819 * s, -0.193, 1.123],
      [0.819 * s, 0.682, 1.123],
    );
    m.tube("brown", ridge, [0.846 * s, 0.682, 1.102], 0.066, 0.066, 6);
  }
  m.box("brown", 0, 0.672, 1.115, 1.686, 0.121, 0.096);
  m.tube("gold", [0, 0.539, 0.697], [0, 0.739, 0.746], 0.517, 0.517, 10);
  m.tube("ink", [0, 0.737, 0.746], [0, 0.775, 0.755], 0.429, 0.446, 10);
  const bolt = (x: number, z: number): Vertex => [
    x,
    0.81 - 0.245 * z,
    0.764 + z,
  ];
  m.face(
    "sand",
    bolt(-0.32, -0.083),
    bolt(-0.05, 0.337),
    bolt(0.193, 0.337),
    bolt(0.01, 0.078),
  );
  m.face(
    "sand",
    bolt(-0.32, -0.083),
    bolt(0.01, 0.078),
    bolt(0.308, 0.078),
    bolt(-0.035, -0.083),
  );
  m.face("sand", bolt(-0.035, -0.083), bolt(0.308, 0.078), bolt(-0.18, -0.379));
}

export function woodModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
