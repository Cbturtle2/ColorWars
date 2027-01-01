import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

function eyes(m: Model, x: number, y: number, z: number, size: number) {
  for (const s of [-1, 1]) {
    m.ball("ink", s * x, y, z, size, size, size * 1.12);
    m.ball(
      "white",
      s * x - size * 0.29,
      y + size * 0.72,
      z + size * 0.55,
      size * 0.32,
    );
  }
}

function paws(m: Model) {
  for (const s of [-1, 1]) {
    m.ball("shade", s * 0.61, -0.39, 0.31, 0.41, 0.44, 0.31);
    m.ball("team", s * 0.59, 0.49, 0.3, 0.47, 0.49, 0.3);
    m.ball("sand", s * 0.59, 0.91, 0.33, 0.22, 0.09, 0.13);
  }
}

// The elephant's trunk telescopes into the head when it fires.
function cannon(m: Model, kick: number) {
  paws(m);
  m.ball("team", 0, -0.18, 0.96, 0.83, 0.77, 0.89);
  for (const s of [-1, 1]) {
    m.ball("team", s * 0.78, -0.39, 1.17, 0.42, 0.32, 0.55);
    m.ball("gold", s * 0.86, -0.18, 1.22, 0.27, 0.16, 0.37);
    m.ball("white", s * 0.343, 0.358, 1.5, 0.229, 0.185, 0.255);
    m.ball("gold", s * 0.545, 0.353, 1.16, 0.137, 0.062, 0.081);
  }
  eyes(m, 0.322, 0.51, 1.54, 0.128);
  const at = (y: number): Vertex => [0, y - 0.16 * kick, 1.11 + 0.18 * y];
  m.tube("shade", at(0.29), at(0.87), 0.424, 0.326);
  m.tube("team", at(0.43), at(0.79), 0.42, 0.37);
  m.tube("team", at(0.82), at(1.05), 0.37, 0.42, 0, 0.27);
  m.tube("sand", at(0.95), at(1.07), 0.42, 0.486, 0, 0.27);
  m.tube("sand", at(1.07), at(1.19), 0.486, 0.455, 0, 0.27);
  m.tube("gold", at(1.19), at(1.23), 0.455, 0.383, 0, 0.27);
  m.tube("ink", at(0.87), at(0.89), 0.29);
}

// A wide, yawning mouth and two eyes just above the rim.
function mortar(m: Model, kick: number) {
  paws(m);
  const z = 1.32 - 0.18 * kick;
  m.ball("team", 0, 0, 0.57, 1.035, 0.95, 0.33);
  m.ball("sand", 0, 0.755, 0.61, 0.59, 0.239, 0.356);
  for (const s of [-1, 1]) {
    m.ball("team", s * 0.544, -0.52, z + 0.265, 0.398, 0.379, 0.46);
    m.ball("white", s * 0.524, -0.307, z + 0.365, 0.305, 0.234, 0.354);
    m.ball("gold", s * 0.776, 0.487, 0.85, 0.214, 0.18, 0.136);
  }
  eyes(m, 0.506, -0.136, z + 0.448, 0.18);
  const ring = (d: number): Vertex => [0, 0.16 + 0.26 * d, z + d];
  m.tube("team", ring(-0.52), ring(-0.104), 0.807, 0.963, 0, 0.675);
  m.tube("sand", ring(-0.132), ring(-0.02), 0.938, 0.984, 0, 0.675);
  m.tube("sand", ring(-0.02), ring(0.075), 0.984, 0.905, 0, 0.675);
  m.tube("gold", ring(0.075), ring(0.087), 0.905, 0.745, 0, 0.675);
  m.tube("ink", ring(-0.288), ring(0.079), 0.721, 0.761, 0, 0.674);
  m.tube("ink", ring(-0.164), ring(-0.143), 0.706);
  m.ball("gold", 0, 0.428, z - 0.092, 0.394, 0.265, 0.088);
}

// A five-pointed clay star, rounded at the tips and seated on clouds.
function starburst(m: Model, spin: number, kick: number) {
  m.ball("shade", 0, 0, 0.24, 1.06, 0.73, 0.24);
  for (const s of [-1, 1]) {
    m.ball("team", s * 0.71, -0.06, 0.48, 0.51, 0.563, 0.421);
    m.ball("light", s * 0.98, 0.16, 0.42, 0.254, 0.33, 0.245);
  }
  m.ball("team", 0, 0.18, 0.48, 0.708, 0.629, 0.5);
  const at = (x: number, y: number, d: number): Vertex => [
    x,
    0.062 - 0.51 * y + 0.86 * d,
    1.26 + 0.068 * kick + 0.86 * y + 0.51 * d,
  ];
  m.ball("sand", ...at(0, 0, 0), 0.6, 0.415, 0.6);
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * Math.PI * 2) / 5;
    const point = (r: number): Vertex =>
      at(r * Math.sin(a), r * Math.cos(a), 0);
    m.tube("sand", point(0.255), point(0.91), 0.399, 0.172);
    m.ball("sand", ...point(0.91), 0.176);
  }
  const [, y, z] = at(0, 0.048, 0.438);
  eyes(m, 0.208, y, z, 0.089);
  for (const s of [-1, 1])
    m.ball("gold", ...at(s * 0.342, -0.078, 0.398), 0.094, 0.061, 0.059);
  m.ball("ink", ...at(0, -0.108, 0.477), 0.082, 0.049, 0.057);
}

function generator(m: Model) {
  // The bulb sits in a coil of hand-rolled clay.
  m.ball("shade", 0, 0, 0.2, 0.952, 0.877, 0.2);
  for (let i = 0; i < 3; i++)
    m.ball(
      "team",
      0,
      0,
      0.362 + 0.204 * i,
      0.915 - i * 0.066,
      0.836 - i * 0.054,
      0.197,
    );
  m.ball("shade", 0, 0, 0.904, 0.655, 0.626, 0.151);
  m.ball("sand", 0, 0, 1.481, 0.799, 0.777, 0.772);
  m.ball("white", -0.324, 0.269, 2.105, 0.153, 0.126, 0.098);
  for (const s of [-1, 1]) {
    m.ball("team", s * 0.868, -0.067, 0.58, 0.27, 0.296, 0.336);
    m.ball("gold", s * 0.918, -0.025, 0.838, 0.155);
  }
  const bolt: Vertex[] = [
    [-0.124, 0.472, 2.144],
    [-0.515, 0.565, 1.736],
    [-0.053, 0.814, 1.745],
    [-0.404, 0.65, 1.299],
  ];
  for (let i = 0; i < bolt.length; i++) {
    m.ball("ink", ...bolt[i], 0.099);
    if (i) m.tube("ink", bolt[i - 1], bolt[i], 0.099);
  }
}

// Short, flared barrels give this piglet a double snout.
function shotgun(m: Model, kick: number) {
  paws(m);
  m.ball("team", 0, -0.19, 0.976, 1.033, 0.772, 0.89);
  m.ball("light", 0, -0.949, 0.831, 0.221, 0.187, 0.221);
  for (const s of [-1, 1]) {
    const ear: Vertex = [s * 0.849, -0.332, 1.757];
    m.tube("team", [s * 0.571, -0.299, 1.387], ear, 0.338, 0.115);
    m.ball("team", ...ear, 0.115);
    m.ball("gold", s * 0.702, -0.142, 1.612, 0.121, 0.09, 0.142);
    m.ball("white", s * 0.429, 0.279, 1.602, 0.224);
    m.ball("gold", s * 0.902, 0.151, 1.087, 0.107, 0.089, 0.088);
    const at = (d: number): Vertex => [
      s * 0.409,
      d - kick * 0.238,
      1.025 + 0.131 * d,
    ];
    m.tube("shade", at(0.132), at(0.674), 0.416, 0.354);
    m.tube("gold", at(0.627), at(0.938), 0.381, 0.424, 0, 0.244);
    m.tube("sand", at(0.938), at(1.043), 0.424, 0.379, 0, 0.244);
    m.tube("gold", at(1.043), at(1.096), 0.379, 0.303, 0, 0.244);
    m.tube("ink", at(0.911), at(0.932), 0.273);
  }
  eyes(m, 0.402, 0.449, 1.659, 0.124);
}

export function clayModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
