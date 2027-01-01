import type { Model, Paint, Vertex as Point } from "./Model";

// A gable roof with overhanging eaves, projecting courses and a brass ridge.
// Both slopes have their own surfaces and exposed fascia.
function roof(m: Model) {
  const peak = 1.94,
    eave = 1.11,
    width = 0.94;
  const front = 0.61,
    back = -0.74;
  for (const sign of [-1, 1]) {
    const x = width * sign;
    const high: Point = [0, front, peak];
    const low: Point = [x, front, eave];
    const highBack: Point = [0, back, peak];
    const lowBack: Point = [x, back, eave];
    const under: Point = [x, front, eave - 0.12];
    const underBack: Point = [x, back, eave - 0.12];
    if (sign < 0) {
      m.face("team", highBack, high, low, lowBack);
      m.face("shade", lowBack, low, under, underBack);
      m.face("light", low, high, [0, front, peak - 0.12], under);
    } else {
      m.face("team", highBack, lowBack, low, high);
      m.face("shade", low, lowBack, underBack, under);
      m.face("light", high, low, under, [0, front, peak - 0.12]);
    }
    for (const t of [0.35, 0.68]) {
      const px = x * t,
        h = peak + (eave - peak) * t;
      m.tube("team", [px, back, h], [px, front, h], 0.035, 0.035, 6);
    }
  }
  m.tube("gold", [0, back, peak], [0, front, peak], 0.069);
  m.ball("gold", 0, front, peak, 0.09);
}

function hallWindow(m: Model, x: number, y: number, yaw: number) {
  const dx = -Math.sin(yaw),
    dy = Math.cos(yaw);
  m.box("brown", x, y, 0.56, 0.37, 0.1, 0.51, 0.03, yaw);
  m.box(
    "gold",
    x + dx * 0.06,
    y + dy * 0.06,
    0.57,
    0.27,
    0.065,
    0.38,
    0.02,
    yaw,
  );
  m.box(
    "brown",
    x + dx * 0.09,
    y + dy * 0.09,
    0.57,
    0.042,
    0.05,
    0.38,
    0.01,
    yaw,
  );
  m.box(
    "white",
    x + dx * 0.04,
    y + dy * 0.04,
    0.32,
    0.42,
    0.17,
    0.08,
    0.025,
    yaw,
  );
}

function recruiter(m: Model) {
  m.box("shade", 0, -0.05, 0.11, 1.73, 1.22, 0.22);
  m.box("sand", 0, -0.05, 0.63, 1.6, 1.11, 0.96);
  m.box("team", 0, -0.05, 0.98, 1.69, 1.17, 0.18);
  for (const sign of [-1, 1]) {
    const y = sign > 0 ? 0.51 : -0.61;
    const x = sign * 0.81;
    m.face("sand", [-x, y, 1.04], [0, y, 1.82], [x, y, 1.04]);
    hallWindow(m, sign * 0.51, 0.51, 0);
    hallWindow(m, sign * 0.81, -0.05, (-sign * Math.PI) / 2);
    m.box("brown", sign * 0.76, 0.48, 0.55, 0.14, 0.14, 0.79, 0.025);
  }
  roof(m);

  m.box("ink", 0, 0.54, 0.46, 0.48, 0.12, 0.78);
  m.box("team", 0, 0.6, 0.44, 0.36, 0.1, 0.63, 0.035);
  m.ball("gold", 0.1, 0.675, 0.42, 0.053);
  m.box("steel", 0, 0.67, 0.055, 0.73, 0.29, 0.11, 0.028);
  m.box("white", 0, 0.63, 0.145, 0.59, 0.19, 0.09, 0.025);

  // Recessed brass bezel with a raised, legible plus on a green face.
  const r = m.style === "block" ? 0.56 : 0.47;
  m.tube("gold", [0, 0.49, 1.16], [0, 0.69, 1.16], r, r, 20);
  m.tube("green", [0, 0.69, 1.16], [0, 0.744, 1.16], r - 0.064, r - 0.064, 20);
  m.box("white", 0, 0.761, 1.16, 0.174, 0.075, 0.61, 0.018);
  m.box("white", 0, 0.765, 1.16, 0.61, 0.075, 0.174, 0.018);
}

function tower(m: Model, x: number) {
  const y = 0.26;
  // A square tube has its corners on the radius. Match its flat walls to
  // the rounded tower so arrow slits and battlements remain attached.
  const block = m.style === "block";
  const k = block ? Math.SQRT2 : 1;
  const ring = (color: Paint, z: number, end: number, r: number, top = r) =>
    m.tube(color, [x, y, z], [x, y, end], k * r, k * top, 12);
  ring("shade", 0, 0.21, 0.345, 0.325);
  ring("sand", 0.18, 0.95, 0.292, 0.266);
  ring("gold", 0.2, 0.275, 0.325, 0.302);
  // Arrow slits along the front and flanks.
  for (const angle of [0, Math.PI / 2, -Math.PI / 2]) {
    m.box(
      "ink",
      x - 0.259 * Math.sin(angle),
      y + 0.259 * Math.cos(angle),
      0.6,
      0.105,
      0.089,
      0.32,
      0.031,
      angle,
    );
  }

  ring("shade", 0.88, 1, 0.28, 0.351);
  ring("team", 1, 1.22, 0.351);
  ring("gold", 0.965, 1.024, 0.347, 0.356);
  ring("ink", 1.214, 1.225, 0.235);
  const count = block ? 4 : 6;
  for (let i = 0; i < count; i++) {
    const a = (i * 2 * Math.PI) / count;
    m.box(
      "team",
      x - 0.259 * Math.sin(a) + (block ? 0.259 * Math.cos(a) : 0),
      y + 0.259 * Math.cos(a) + (block ? 0.259 * Math.sin(a) : 0),
      1.304,
      0.17,
      0.169,
      0.204,
      0.029,
      a,
    );
  }
}

function banner(m: Model) {
  const x = -0.27,
    y = -0.31;
  m.tube("brown", [x, y, 1], [x, y, 1.982], 0.042);
  m.ball("gold", x, y, 1.98, 0.071);
  // Vertical strips roll towards and away from the camera.
  const hem: Point[] = [
    [x, y, 1.49],
    [0, -0.23, 1.54],
    [0.33, -0.35, 1.46],
    [0.65, -0.26, 1.53],
  ];
  const top = ([u, v, z]: Point): Point => [u, v, z + 0.431];
  for (let i = 1; i < hem.length; i++) {
    const a = hem[i - 1],
      b = hem[i];
    m.face("team", a, top(a), top(b), b);
  }
  m.face(
    "gold",
    [0.06, -0.23, 1.73],
    [0.17, -0.27, 1.85],
    [0.28, -0.31, 1.68],
    [0.17, -0.27, 1.57],
  );
}

function barracks(m: Model, recoil: number) {
  m.box("shade", 0, -0.13, 0.106, 1.74, 1.155, 0.212);
  m.box("sand", 0, -0.135, 0.525, 1.61, 1.04, 0.88);
  m.box("team", 0, -0.125, 0.983, 1.72, 1.134, 0.235);
  m.box("shade", 0, -0.126, 1.089, 1.43, 0.82, 0.081);
  banner(m);
  for (const sign of [-1, 1]) {
    tower(m, sign * 0.61);
    m.box("team", sign * 0.73, -0.56, 1.16, 0.24, 0.24, 0.21, 0.035);
  }

  // The portcullis rises into its lintel and reveals the warm doorway.
  m.box("ink", 0, 0.41, 0.49, 0.67, 0.14, 0.84);
  m.box("orange", 0, 0.492, 0.47, 0.562, 0.075, 0.69, 0.035);
  m.box("gold", 0, 0.534, 0.397, 0.47, 0.04, 0.535, 0.015);
  const bottom = 0.19 + recoil * 0.49;
  for (const x of [-0.176, 0, 0.176]) {
    m.box(
      "ink",
      x,
      0.567,
      (bottom + 0.836) / 2,
      0.075,
      0.077,
      0.836 - bottom,
      0.012,
    );
  }
  m.box("ink", 0, 0.581, 0.44 + recoil * 0.34, 0.598, 0.092, 0.09, 0.02);
  m.box("team", 0, 0.486, 0.976, 0.78, 0.2, 0.24, 0.04);
  m.ball("gold", 0, 0.598, 0.981, 0.123, 0.072, 0.124);
  m.box("steel", 0, 0.66, 0.062, 0.72, 0.32, 0.124, 0.032);
}

export function buildingModel(
  m: Model,
  kind: "recruiter" | "barracks",
  recoil: number,
) {
  if (kind === "recruiter") recruiter(m);
  else barracks(m, recoil);
}
