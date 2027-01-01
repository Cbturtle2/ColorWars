import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Paint, Vertex } from "./Model";

// Molded round studs on a square pitch, including on the rotating bricks.
type Frame = (x: number, y: number, z: number) => Vertex;
function stud(
  m: Model,
  p: Paint,
  x: number,
  y: number,
  z: number,
  frame: Frame = (x, y, z) => [x, y, z],
) {
  const ring = (h: number) =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (i * Math.PI) / 5;
      return frame(x + 0.121 * Math.cos(a), y + 0.121 * Math.sin(a), z + h);
    });
  const base = ring(-0.006),
    top = ring(0.103);
  m.face(p, ...top);
  for (let i = 0; i < 10; i++) {
    const j = (i + 1) % 10;
    m.face(p, base[i], base[j], top[j], top[i]);
  }
}

function deck(m: Model, width: number, depth: number) {
  m.box("shade", 0, 0, 0.105, width - 0.12, depth - 0.12, 0.21);
  m.box("team", 0, 0, 0.26, width, depth, 0.17);
  for (const s of [-1, 1])
    for (const t of [-1, 1])
      stud(m, "team", s * (width / 2 - 0.2), t * (depth / 2 - 0.2), 0.345);
}

function cannon(m: Model, kick: number) {
  deck(m, 1.84, 1.56);
  m.box("ink", 0, -0.07, 0.435, 1.22, 1.13, 0.18);
  m.box("team", 0, -0.07, 0.63, 1.35, 1.22, 0.21);
  for (const s of [-1, 1]) {
    m.box("shade", s * 0.62, -0.08, 0.946, 0.38, 0.84, 0.59);
    m.box("team", s * 0.62, -0.08, 1.28, 0.38, 0.84, 0.17);
    for (const y of [-0.29, 0.13]) stud(m, "team", s * 0.62, y, 1.365);
    m.box("gold", s * 0.83, -0.08, 1.042, 0.125, 0.43, 0.43);
    m.box("ink", s * 0.91, -0.08, 1.042, 0.047, 0.21, 0.21);
  }
  const y = -0.17 * kick;
  m.box("shade", 0, y - 0.26, 1.18, 0.89, 1.08, 0.84);
  m.box("team", 0, y - 0.26, 1.57, 0.91, 1.09, 0.27);
  for (const x of [-0.216, 0.216])
    for (const t of [-0.53, 0]) stud(m, "team", x, y + t, 1.705);
  m.box("white", 0, y + 0.321, 1.25, 0.882, 0.115, 0.742);
  m.box("team", 0, y + 0.698, 1.25, 0.68, 0.68, 0.61);
  // A deep square recess behind the stepped muzzle.
  const at = (d: number): Vertex => [0, y + d, 1.25];
  m.tube("gold", at(0.87), at(1.164), 0.604, 0.604, 4, 0.343);
  m.tube("ink", at(1.06), at(1.201), 0.488, 0.488, 4, 0.343);
  m.box("ink", 0, y + 1.04, 1.25, 0.538, 0.025, 0.5);
}

function shotgun(m: Model, kick: number) {
  // Paired square launchers sliding back together on a white sled.
  deck(m, 1.936, 1.369);
  m.box("shade", 0, 0, 0.543, 1.512, 0.752, 0.411);
  m.box("white", 0, -0.034, 0.746, 1.65, 1.094, 0.178);
  const y = -0.257 * kick;
  m.box("shade", 0, y - 0.408, 1.076, 1.678, 0.603, 0.537);
  m.box("red", 0, y - 0.5, 1.371, 0.264, 0.374, 0.223);
  for (const s of [-1, 1]) {
    const x = 0.424 * s;
    m.box("team", x, y - 0.161, 1.237, 0.793, 1.155, 0.851);
    for (const t of [-1, 1])
      for (const v of [-0.461, 0.114])
        stud(m, "team", x + t * 0.181, y + v, 1.661);
    m.box("shade", x, y + 0.541, 1.237, 0.579, 0.31, 0.613);
    m.box("gold", s * 0.865, y - 0.153, 1.171, 0.112, 0.723, 0.201);
    const at = (d: number): Vertex => [x, y + d, 1.237];
    m.tube("orange", at(0.613), at(0.946), 0.436, 0.557, 4, 0.336);
    m.tube("gold", at(0.918), at(1.031), 0.557, 0.557, 4, 0.336);
    m.tube("ink", at(0.676), at(1.041), 0.399, 0.439, 4, 0.333);
    m.box("ink", x, y + 0.702, 1.237, 0.493, 0.039, 0.493);
  }
}

function mortar(m: Model, kick: number) {
  deck(m, 1.84, 1.84);
  const z = 1.51 - 0.18 * kick;
  m.box("shade", 0, 0, 0.548, 1.17, 1.17, 0.43);
  m.box("team", 0, 0, 0.818, 1.31, 1.31, 0.343);
  m.tube("team", [0, 0, 0.9], [0, 0, z], 0.925, 1.034, 4, 0.711);
  m.tube("gold", [0, 0, z - 0.164], [0, 0, z], 1.193, 1.193, 4, 0.711);
  m.tube("ink", [0, 0, z - 0.31], [0, 0, z + 0.019], 0.847, 0.847, 4, 0.685);
  m.box("orange", 0, 0, z - 0.318, 1.022, 1.022, 0.056);
  m.box("gold", 0, 0, z - 0.28, 0.679, 0.679, 0.035);
  for (const s of [-1, 1]) {
    m.box("shade", s * 0.746, 0, 0.735, 0.368, 0.652, 0.79);
    m.box("white", s * 0.946, 0, 0.837, 0.099, 0.426, 0.37);
    for (const t of [-1, 1]) {
      const x = s * 0.633,
        y = t * 0.633;
      m.box("team", x, y, z + 0.035, 0.424, 0.424, 0.267);
      stud(m, "team", x, y, z + 0.168);
    }
    stud(m, "gold", 0, s * 0.699, z);
    stud(m, "gold", s * 0.699, 0, z);
  }
  for (const x of [-0.21, 0, 0.21])
    m.box("light", x, 0.665, 0.937, 0.107, 0.056, 0.212);
}

function starburst(m: Model, spin: number, kick: number) {
  deck(m, 1.68, 1.24);
  m.box("shade", 0, -0.226, 0.58, 1.21, 0.685, 0.48);
  m.box("team", 0, -0.323, 1.068, 0.919, 0.522, 0.814);
  m.box("light", 0, -0.323, 1.498, 0.919, 0.522, 0.111);
  const center: Frame = (x, y, d) => [
    x,
    0.147 - 0.4 * y + 0.916 * d,
    1.181 + kick * 0.09 + 0.916 * y + 0.4 * d,
  ];
  m.tube("shade", center(0, 0, -0.512), center(0, 0, 0.19), 0.592);
  // Each of the five paddles is a two-stud brick with a yellow end cap.
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * 2 * Math.PI) / 5,
      c = Math.cos(a),
      s = Math.sin(a);
    const arm: Frame = (x, y, d) => center(x * c + y * s, y * c - x * s, d);
    function brick(p: Paint, r: number, end: number, w: number, h: number) {
      const layer = (z: number) => [
        arm(-w, r, z),
        arm(w, r, z),
        arm(w, end, z),
        arm(-w, end, z),
      ];
      const face = layer(h),
        back = layer(-0.159);
      m.face(p, ...face);
      m.face("shade", ...back);
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        m.face(p, face[k], face[j], back[j], back[k]);
      }
    }
    brick("team", 0.04, 0.711, 0.223, 0.153);
    brick("gold", 0.709, 1.077, 0.19, 0.153);
    stud(m, "light", 0, 0.527, 0.153, arm);
    stud(m, "gold", 0, 0.895, 0.153, arm);
  }
  m.tube("ink", center(0, 0, 0.15), center(0, 0, 0.24), 0.413);
  m.tube("white", center(0, 0, 0.24), center(0, 0, 0.296), 0.313);
  stud(m, "red", 0, 0, 0.296, center);
}

function generator(m: Model) {
  deck(m, 1.94, 1.44);
  m.box("team", 0, 0, 0.885, 1.683, 1.008, 1.074);
  m.box("shade", 0, 0, 1.379, 1.757, 1.102, 0.146);
  m.box("team", 0, 0, 1.536, 1.812, 1.169, 0.182);
  for (const s of [-1, 1]) {
    const x = 0.448 * s;
    m.box(s > 0 ? "red" : "ink", x, -0.116, 1.738, 0.628, 0.579, 0.222);
    m.box("gold", x, -0.116, 1.908, 0.362, 0.353, 0.135);
    stud(m, "gold", x, -0.116, 1.975);
    for (const t of [-1, 1]) stud(m, "team", x + t * 0.216, 0.377, 1.627);
    for (const z of [0.678, 0.934, 1.19])
      m.box("shade", s * 0.853, 0, z, 0.07, 0.589, 0.121);
    m.box("light", s * 0.654, 0.521, 0.876, 0.153, 0.168, 0.859);
  }
  m.box("white", 0, 0.564, 0.914, 1.104, 0.166, 1.156);
  m.box("ink", 0, 0.664, 0.914, 0.969, 0.097, 1.021);
  const bolt = (x: number, z: number): Vertex => [x, 0.733, 0.914 + z];
  m.face(
    "gold",
    bolt(-0.391, -0.097),
    bolt(-0.068, 0.414),
    bolt(0.301, 0.414),
    bolt(0.021, 0.089),
  );
  m.face(
    "gold",
    bolt(-0.391, -0.097),
    bolt(0.021, 0.089),
    bolt(0.39, 0.089),
    bolt(-0.048, -0.097),
  );
  m.face("gold", bolt(-0.048, -0.097), bolt(0.39, 0.089), bolt(-0.227, -0.447));
}

export function blockModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
