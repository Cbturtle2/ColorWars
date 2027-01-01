import type { TroopKind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model } from "./Model";

type XYZ = [number, number, number];

// Both the scout and its flying companions have a wraparound visor. The
// lenses sit a little above the equator so the eyes read from overhead.
function visor(m: Model, y: number, z: number) {
  m.ball("shade", 0, y - 0.055, z, 0.534, 0.33, 0.365);
  m.ball("ink", 0, y, z, 0.51, 0.326, 0.325);
  for (const x of [-0.185, 0.185]) {
    m.ball("glass", x, y + 0.292, z + 0.023, 0.101, 0.046, 0.163);
    m.ball("white", x, y + 0.313, z + 0.053, 0.08, 0.044, 0.135);
  }
}

function runner(m: Model, phase: number) {
  const stride = Math.sin(phase);
  const lift = Math.cos(phase);
  const bob = 0.065 * stride * stride;

  // Lift the trailing boot on the recovery stroke. Each arm swings in
  // opposition to the knee on its side.
  for (const s of [-1, 1]) {
    const swing = s * stride;
    const recovery = Math.max(0, s * lift);
    const hip: XYZ = [0.164 * s, -0.097, 0.575 + bob];
    const knee: XYZ = [
      0.184 * s,
      0.056 + 0.22 * swing,
      0.35 + 0.093 * recovery + bob,
    ];
    const ankle: XYZ = [
      0.196 * s,
      -0.165 + 0.418 * swing,
      0.173 + 0.174 * recovery + bob,
    ];
    m.tube("shade", hip, knee, 0.125, 0.11);
    m.tube("ink", knee, ankle, 0.108);
    m.ball("team", ...knee, 0.124);
    m.box(
      "team",
      ankle[0],
      ankle[1] + 0.05,
      ankle[2],
      0.286,
      0.416,
      0.243,
      0.094,
    );
    m.box(
      "gold",
      ankle[0],
      ankle[1] + 0.05,
      ankle[2] - 0.108,
      0.298,
      0.437,
      0.101,
      0.043,
    );

    const shoulder: XYZ = [s * 0.287, -0.024, 0.891 + bob];
    const elbow: XYZ = [s * 0.422, -0.143 - 0.243 * swing, 0.715 + bob];
    const fist: XYZ = [
      s * 0.49,
      0.066 - 0.405 * swing,
      0.827 + bob - 0.096 * swing,
    ];
    m.tube("shade", shoulder, elbow, 0.116, 0.101);
    m.ball("team", ...shoulder, 0.158);
    m.tube("ink", elbow, fist, 0.107, 0.132);
    m.ball("gold", fist[0], fist[1] - 0.073, fist[2] - 0.053, 0.156);
    m.ball("team", ...fist, 0.175, 0.177, 0.16);
  }

  m.ball("team", 0, -0.043, 0.797 + bob, 0.365, 0.297, 0.35);
  m.box("ink", 0, -0.081, 0.633 + bob, 0.584, 0.498, 0.117, 0.04);
  m.box("gold", 0, 0.18, 0.635 + bob, 0.202, 0.067, 0.14, 0.023);
  m.box("shade", 0, -0.366, 0.829 + bob, 0.481, 0.225, 0.448, 0.084);
  m.box("light", 0, -0.449, 0.909 + bob, 0.442, 0.09, 0.144, 0.04);

  // A split scarf flutters behind the helmet.
  const collar = 1.04 + bob;
  m.ball("orange", 0, 0.048, collar, 0.429, 0.36, 0.127);
  m.ball("gold", 0, 0.029, collar + 0.062, 0.438, 0.386, 0.124);
  for (const s of [-1, 1]) {
    const fold: XYZ = [0.182 * s, -0.625, collar + 0.069 * s - 0.084 * lift];
    const tip: XYZ = [0.29 * s, -0.928, collar + 0.17 * s + 0.092 * stride];
    m.tube("gold", [0, -0.21, collar], fold, 0.108, 0.095, 6);
    m.tube(s > 0 ? "gold" : "orange", fold, tip, 0.096, 0.046, 6);
  }

  const head = 1.436 + bob;
  m.ball("team", 0, 0.078, head, 0.582, 0.552, 0.497);
  m.ball("gold", 0, 0.071, head + 0.04, 0.114, 0.562, 0.501);
  visor(m, 0.422, head + 0.012);
  for (const s of [-1, 1]) {
    m.tube(
      "shade",
      [s * 0.49, 0.061, head],
      [s * 0.616, 0.061, head],
      0.213,
      0.187,
    );
    m.tube("gold", [s * 0.607, 0.061, head], [s * 0.642, 0.061, head], 0.143);
    m.ball("ink", s * 0.646, 0.061, head, 0.028, 0.071, 0.071);
  }
}

function bulldozer(m: Model, phase: number) {
  const t = phase / (2 * Math.PI);
  const lift = 0.037 * (1 - Math.cos(phase));
  m.box("shade", 0, -0.138, 0.361, 1.213, 1.15, 0.373, 0.11);
  for (const s of [-1, 1]) {
    const x = s * 0.596;
    m.box("ink", x, -0.14, 0.272, 0.357, 1.217, 0.544, 0.142);
    // The upper tread moves forward over the road wheels.
    for (let i = 0; i < 5; i++) {
      const y = -0.63 + 0.196 * (i + t - Math.floor(t));
      const z = 0.488 - Math.max(0, Math.abs(y + 0.14) - 0.41);
      m.box("steel", x, y, z, 0.379, 0.112, 0.128, 0.029);
    }
    for (const y of [-0.503, -0.14, 0.223]) {
      const hub: XYZ = [s * 0.787, y, 0.255];
      m.tube("steel", [s * 0.722, y, 0.255], hub, 0.162);
      m.tube("shade", hub, [s * 0.814, y, 0.255], 0.115);
      m.ball(
        "gold",
        s * 0.818,
        y + 0.042 * Math.cos(phase),
        0.255 - 0.042 * Math.sin(phase),
        0.029,
        0.051,
        0.051,
      );
    }
    m.tube("gold", [x, 0.022, 0.535], [x, 0.346, 0.442 + lift], 0.078);
    m.tube("steel", [x, 0.298, 0.455 + lift], [x, 0.621, 0.38 + lift], 0.052);
  }

  m.box("team", 0, -0.131, 0.683, 1.213, 1.197, 0.426, 0.116);
  m.box("ink", 0, -0.729, 0.649, 0.724, 0.05, 0.228, 0.025);
  m.box("glass", 0, -0.188, 1.126, 0.91, 0.794, 0.602, 0.094);
  m.box("ink", 0, 0.205, 1.146, 0.761, 0.081, 0.431, 0.038);
  for (const s of [-1, 1]) {
    for (const y of [-0.552, 0.197]) {
      m.tube("team", [s * 0.436, y, 0.84], [s * 0.436, y, 1.464], 0.078);
    }
    m.box("white", s * 0.167, 0.256, 1.156, 0.098, 0.04, 0.196, 0.018);
    m.box("gold", s * 0.396, 0.434, 0.783, 0.213, 0.089, 0.119, 0.042);
  }
  m.box("team", 0, -0.18, 1.488, 1.119, 0.987, 0.211, 0.085);
  m.box("light", 0, -0.18, 1.585, 0.928, 0.781, 0.064, 0.029);
  for (const y of [-0.297, -0.153, -0.009])
    m.box("shade", -0.143, y, 1.621, 0.413, 0.069, 0.035, 0.014);
  m.tube("ink", [0.282, -0.387, 1.59], [0.282, -0.387, 1.682], 0.128);
  m.ball("orange", 0.282, -0.387, 1.72, 0.104, 0.104, 0.143);
  m.ball("gold", 0.282, -0.362, 1.779, 0.081);

  // Sloped steel scoop and raised hazard stripes across its cutting face.
  m.box("orange", 0, 0.53, 0.399 + lift, 1.642, 0.183, 0.643, 0.062);
  const blade = (x: number, z: number, offset = 0): XYZ => [
    x,
    0.736 - 0.15 * z + offset,
    z + lift,
  ];
  m.face(
    "gold",
    blade(-0.782, 0.114),
    blade(-0.802, 0.712),
    blade(0.802, 0.712),
    blade(0.782, 0.114),
  );
  for (const x of [-0.495, -0.165, 0.165, 0.495]) {
    m.face(
      "ink",
      blade(x - 0.163, 0.192, 0.01),
      blade(x + 0.015, 0.612, 0.01),
      blade(x + 0.164, 0.612, 0.01),
      blade(x - 0.013, 0.192, 0.01),
    );
  }
  m.box("gold", 0, 0.616, 0.699 + lift, 1.688, 0.126, 0.117, 0.041);
  m.box("steel", 0, 0.68, 0.118 + lift, 1.574, 0.139, 0.147, 0.035);
}

function swarm(m: Model, phase: number) {
  const z = 0.945 + 0.098 * Math.sin(phase);
  m.ball("gold", 0, -0.369, z, 0.408, 0.494, 0.375);
  m.ball("ink", 0, -0.351, z, 0.423, 0.373, 0.394);
  m.tube("steel", [0, -0.74, z], [0, -1.012, z - 0.09], 0.127, 0.013);
  m.ball("team", 0, 0.081, z, 0.601, 0.548, 0.538);
  visor(m, 0.382, z + 0.008);
  const flap = 0.57 + 0.43 * Math.sin(phase * 2);
  for (const s of [-1, 1]) {
    m.tube(
      "ink",
      [s * 0.161, 0.121, z + 0.406],
      [s * 0.256, 0.274, z + 0.669],
      0.041,
    );
    m.ball("gold", s * 0.256, 0.274, z + 0.669, 0.089);
    m.ball("shade", s * 0.302, 0.058, z - 0.409, 0.148, 0.173, 0.149);
    // Tilt the entire wing plane about the shoulder hinge.
    const wing = (u: number, v: number, h = 0): XYZ => [
      s * (0.317 + u * Math.cos(flap)),
      v - 0.093 - 0.23 * u,
      z + 0.286 + u * Math.sin(flap) - 0.22 * v + h,
    ];
    const rim = [
      wing(0, 0),
      wing(0.166, -0.206),
      wing(0.45, -0.259),
      wing(0.654, -0.114),
      wing(0.658, 0.079),
      wing(0.483, 0.224),
      wing(0.2, 0.18),
    ];
    if (s < 0) rim.reverse();
    m.face("gold", ...rim);
    const pane = [
      wing(0.173, -0.015, 0.012),
      wing(0.423, -0.158, 0.012),
      wing(0.573, -0.066, 0.012),
      wing(0.564, 0.038, 0.012),
      wing(0.439, 0.134, 0.012),
    ];
    if (s < 0) pane.reverse();
    m.face("white", ...pane);
    m.ball("gold", s * 0.463, -0.098, z + 0.275, 0.113);
  }
}

export function troopModel(m: Model, kind: TroopKind, phase: number): void {
  if (kind === "runner") runner(m, phase);
  else if (kind === "bulldozer") bulldozer(m, phase);
  else swarm(m, phase);
}
