import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

// Rounded ceramic nozzles with a dark recessed throat.
function nozzle(m: Model, at: (d: number) => Vertex, radius: number) {
  m.tube("white", at(-0.6), at(-0.17), radius * 0.8, radius);
  m.tube("team", at(-0.22), at(-0.14), radius, radius * 1.04);
  m.tube("ink", at(-0.16), at(-0.04), radius * 0.7);
  m.tube(
    "gold",
    at(-0.14),
    at(-0.055),
    radius * 1.04,
    radius * 1.13,
    0,
    radius * 0.61,
  );
  m.tube(
    "gold",
    at(-0.055),
    at(0),
    radius * 1.13,
    radius * 0.94,
    0,
    radius * 0.61,
  );
}

// A horizontal rocket with stubby fins and a glazed cockpit.
function cannon(m: Model, kick: number) {
  m.ball("shade", 0, -0.05, 0.28, 0.94, 0.8, 0.27);
  m.ball("sand", 0, -0.05, 0.43, 0.89, 0.77, 0.19);
  m.ball("team", 0, -0.09, 0.98, 0.71, 1.03, 0.71);
  m.ball("white", 0, -0.06, 1.52, 0.49, 0.53, 0.22);
  m.ball("ink", 0, -0.06, 1.595, 0.39, 0.43, 0.32);
  m.ball("glass", 0, -0.06, 1.64, 0.345, 0.39, 0.292);
  m.ball("white", -0.12, 0.082, 1.875, 0.092);
  for (const s of [-1, 1]) {
    m.ball("team", s * 0.8, -0.04, 0.77, 0.46, 0.55, 0.13);
    m.ball("gold", s * 1.02, -0.13, 0.81, 0.163, 0.52, 0.24);
    m.ball("sand", s * 1.02, 0.259, 0.81, 0.12, 0.18, 0.16);
    m.ball("white", s * 0.55, -0.68, 1.13, 0.137, 0.28, 0.37);
  }
  m.ball("orange", 0, -1.02, 1.03, 0.33, 0.34, 0.3);
  nozzle(m, (d) => [0, 1.28 + d - 0.19 * kick, 1.24 + d * 0.19], 0.452);
}

// A little pilot rides in a bubble above the twin blasters.
function shotgun(m: Model, kick: number) {
  m.ball("shade", 0, -0.13, 0.32, 0.77, 0.68, 0.25);
  m.ball("white", 0, -0.13, 0.64, 1.21, 1.02, 0.39);
  m.ball("team", 0, -0.13, 0.81, 1.25, 1.035, 0.38);
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5;
    m.ball(
      "sand",
      Math.cos(a) * 1.185,
      Math.sin(a) * 0.995 - 0.13,
      0.78,
      0.088,
    );
  }
  m.ball("light", 0, -0.21, 1.18, 0.759, 0.671, 0.668);
  m.ball("team", 0, -0.145, 1.29, 0.659, 0.623, 0.603);
  m.ball("ink", 0, 0.357, 1.56, 0.476, 0.218, 0.313);
  for (const s of [-1, 1]) {
    m.ball("glass", s * 0.193, 0.545, 1.625, 0.059, 0.067, 0.136);
    m.tube("team", [s * 0.42, -0.27, 1.52], [s * 0.717, -0.29, 1.86], 0.074);
    m.ball("gold", s * 0.717, -0.29, 1.86, 0.133);
    nozzle(
      m,
      (d) => [s * 0.443, 1.113 + d - 0.26 * kick, 1.071 + d * 0.275],
      0.353,
    );
  }
}

function mortar(m: Model, kick: number) {
  // A lunar lander with four splayed landing feet and a flared launch bell.
  m.ball("shade", 0, 0, 0.725, 0.87, 0.87, 0.58);
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const at = (r: number, h: number): Vertex => [
      r * Math.cos(a),
      r * Math.sin(a),
      h,
    ];
    m.tube("sand", at(0.61, 0.88), at(1.046, 0.18), 0.119, 0.086);
    m.ball("gold", ...at(1.046, 0.163), 0.27, 0.26, 0.154);
    m.ball("team", ...at(0.719, 0.705), 0.217, 0.213, 0.216);
  }
  const z = 1.77 - kick * 0.23;
  m.tube("team", [0, 0, 0.788], [0, 0, z - 0.27], 0.84, 0.674, 0, 0.505);
  m.tube("ink", [0, 0, z - 0.52], [0, 0, z - 0.31], 0.54);
  m.tube("white", [0, 0, z - 0.33], [0, 0, z - 0.07], 0.695, 0.854, 0, 0.51);
  m.tube("gold", [0, 0, z - 0.135], [0, 0, z - 0.03], 0.85, 0.91, 0, 0.51);
  m.tube("gold", [0, 0, z - 0.03], [0, 0, z + 0.066], 0.91, 0.817, 0, 0.51);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    m.ball("white", 0.779 * Math.cos(a), 0.779 * Math.sin(a), 1.015, 0.158);
    m.ball("ink", 0.87 * Math.cos(a), 0.87 * Math.sin(a), 1.032, 0.106);
  }
}

function starburst(m: Model, spin: number, kick: number) {
  // Five satellites trace out a star around a miniature ringed planet.
  m.ball("shade", 0, 0, 0.234, 0.88, 0.71, 0.21);
  m.ball("team", 0, -0.16, 0.46, 0.722, 0.6, 0.314);
  const z = 1.121 + 0.08 * kick;
  for (let i = 0; i < 5; i++) {
    const a = spin + i * Math.PI * 0.4;
    const at = (r: number): Vertex => [
      r * Math.sin(a),
      0.344 - 0.545 * r * Math.cos(a),
      z + 0.17 + 0.839 * r * Math.cos(a),
    ];
    m.tube("light", at(0.31), at(0.963), 0.248, 0.116);
    m.ball("gold", ...at(1.016), 0.192);
    m.ball("sand", ...at(1.083), 0.128);
  }
  m.ball("team", 0, 0, z, 0.675);
  m.tube(
    "sand",
    [0.008, 0, z - 0.037],
    [-0.028, 0, z + 0.068],
    0.975,
    0.978,
    32,
    0.698,
  );
  m.ball("white", -0.24, 0.296, z + 0.55, 0.11);
}

function generator(m: Model) {
  // An upright booster with a lightning bolt stamped on the porthole.
  m.ball("orange", 0, 0, 0.32, 0.42, 0.42, 0.298);
  m.ball("team", 0, 0, 0.971, 0.791, 0.791, 0.745);
  m.tube("team", [0, 0, 0.933], [0, 0, 1.48], 0.791, 0.724);
  m.tube("white", [0, 0, 1.426], [0, 0, 1.55], 0.75, 0.717);
  m.tube("gold", [0, 0, 1.523], [0, 0, 2.231], 0.731, 0.126);
  m.ball("gold", 0, 0, 2.23, 0.13);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.147;
    const at = (r: number, h: number): Vertex => [
      r * Math.cos(a),
      r * Math.sin(a),
      h,
    ];
    m.tube("team", at(1.025, 0.23), at(0.56, 1.036), 0.173, 0.269);
    m.ball("shade", ...at(1.025, 0.204), 0.231, 0.231, 0.162);
  }
  m.ball("sand", -0.273, 0.624, 1.128, 0.542);
  m.ball("ink", -0.321, 0.732, 1.198, 0.441);
  const bolt: Vertex[] = [
    [-0.348, 0.85, 1.619],
    [-0.62, 1.064, 1.418],
    [-0.292, 1.169, 1.451],
    [-0.57, 1.134, 1.19],
  ];
  bolt.forEach((v, i) => {
    m.ball("glass", ...v, 0.07);
    if (i) m.tube("glass", bolt[i - 1], v, 0.07);
  });
}

export function orbitModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
