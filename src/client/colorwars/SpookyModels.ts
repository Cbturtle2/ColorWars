import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

const tau = Math.PI * 2;

// A pumpkin with backlit, carved eyes and a curling stem.
function cannon(m: Model, kick: number) {
  m.ball("shade", 0, -0.122, 0.782, 1.008, 0.864, 0.739);
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9;
    m.ball(
      "team",
      0.615 * Math.sin(a),
      0.565 * Math.cos(a) - 0.124,
      0.884,
      0.459,
      0.414,
      0.867,
    );
  }
  const stem: Vertex = [-0.117, -0.293, 1.891];
  m.tube("brown", [0, -0.113, 1.574], stem, 0.186, 0.109);
  m.ball("brown", ...stem, 0.112);
  m.tube("brown", stem, [0.144, -0.429, 2.011], 0.111, 0.073);
  m.ball("green", 0.281, -0.17, 1.761, 0.345, 0.187, 0.084);
  for (const s of [-1, 1]) {
    m.ball("ink", s * 0.527, 0.484, 1.319, 0.217, 0.161, 0.286);
    m.ball("sand", s * 0.519, 0.565, 1.33, 0.141, 0.117, 0.185);
    m.tube("team", [s * 0.256, 0.609, 1.39], [s * 0.722, 0.514, 1.594], 0.115);
    m.tube(
      "sand",
      [s * 0.497, 0.709, 0.724],
      [s * 0.564, 0.72, 0.48],
      0.093,
      0.021,
    );
  }
  const at = (d: number): Vertex => [0, d - 0.173 * kick, 0.886 + 0.201 * d];
  m.tube("ink", at(0.506), at(0.953), 0.412, 0.369, 0, 0.229);
  m.tube("gold", at(0.943), at(1.098), 0.385, 0.487, 0, 0.229);
  m.tube("brown", at(1.089), at(1.232), 0.487, 0.443, 0, 0.229);
  m.tube("ink", at(1.011), at(1.058), 0.26);
}

// A little cave bat with two fanged barrels and scalloped wings.
function shotgun(m: Model, kick: number) {
  m.ball("shade", 0, -0.063, 0.273, 0.796, 0.667, 0.261);
  m.ball("team", 0, -0.071, 0.935, 0.787, 0.718, 0.812);
  for (const s of [-1, 1]) {
    m.ball("ink", s * 0.879, -0.251, 1.028, 0.367, 0.191, 0.357);
    m.tube(
      "shade",
      [s * 0.706, -0.255, 1.147],
      [s * 1.31, -0.231, 1.542],
      0.298,
      0.051,
    );
    m.tube(
      "shade",
      [s * 0.972, -0.253, 0.951],
      [s * 1.303, -0.261, 0.782],
      0.21,
      0.032,
    );
    m.tube(
      "shade",
      [s * 0.816, -0.247, 0.824],
      [s * 0.948, -0.24, 0.411],
      0.176,
      0.05,
    );
    m.tube(
      "team",
      [s * 0.341, -0.144, 1.451],
      [s * 0.651, -0.286, 1.932],
      0.281,
      0.036,
    );
    m.tube(
      "gold",
      [s * 0.423, 0.046, 1.535],
      [s * 0.614, -0.169, 1.812],
      0.124,
      0.02,
    );
    m.ball("sand", s * 0.29, 0.307, 1.441, 0.191);
    m.ball("ink", s * 0.287, 0.433, 1.503, 0.103);
    m.ball("white", s * 0.269, 0.501, 1.558, 0.04);
    const at = (d: number): Vertex => [
      s * 0.379,
      d - 0.236 * kick,
      0.893 + 0.122 * d,
    ];
    m.tube("shade", at(0.292), at(0.876), 0.403, 0.367, 0, 0.226);
    m.tube("steel", at(0.858), at(1.044), 0.389, 0.324, 0, 0.226);
    m.tube("ink", at(0.797), at(0.813), 0.238);
    m.tube(
      "white",
      [s * 0.541, 0.928, 0.709],
      [s * 0.564, 0.927, 0.398],
      0.118,
      0.022,
    );
  }
}

// A boiling cauldron with two handles, a tiny fire and potion bubbles.
function mortar(m: Model, kick: number) {
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8;
    const furnace = (r: number, h: number): Vertex => [
      r * Math.sin(a),
      r * Math.cos(a),
      h,
    ];
    m.ball("gold", ...furnace(0.683, 0.196), 0.218, 0.221, 0.193);
    m.tube("sand", furnace(0.716, 0.197), furnace(0.819, 0.558), 0.151, 0.038);
  }
  const z = 1.406 - 0.18 * kick;
  const at = (d: number): Vertex => [0, 0, z + d];
  m.tube("team", [0, 0, 0.291], [0, 0, 0.618], 0.528, 1.002);
  m.tube("team", [0, 0, 0.617], at(-0.316), 1.002, 0.941);
  m.tube("team", at(-0.317), at(-0.111), 0.941, 0.809, 0, 0.679);
  m.tube("ink", at(-0.243), at(0.032), 0.976, 0.97, 0, 0.676);
  m.tube("ink", at(0.032), at(0.115), 0.97, 0.901, 0, 0.676);
  m.tube("green", at(-0.24), at(-0.198), 0.77);
  for (const s of [-1, 1]) {
    m.tube(
      "ink",
      [s * 1.001, -0.086, 0.974],
      [s * 1.001, 0.086, 0.974],
      0.352,
      0.352,
      0,
      0.205,
    );
    m.ball("sand", s * 0.993, 0.129, 0.862, 0.098);
    m.ball("green", s * 0.506, 0.012, z - 0.095, 0.185);
    m.ball("green", s * 0.451, -0.143, z + 0.236, 0.126);
    m.ball("green", s * 0.28, -0.313, z + 0.509, 0.077);
  }
  m.ball("white", 0, 0.949, 0.858, 0.285, 0.095, 0.239);
  for (const s of [-1, 1]) {
    m.ball("white", s * 0.101, 0.969, 0.686, 0.095);
    m.ball("ink", s * 0.116, 1.025, 0.899, 0.091);
  }
}

// Five small ghosts orbit a jack-o'-lantern.
function starburst(m: Model, spin: number, kick: number) {
  m.ball("shade", 0, 0, 0.237, 0.996, 0.705, 0.232);
  for (const s of [-1, 1]) {
    m.ball("team", s * 0.671, 0, 0.512, 0.381, 0.33, 0.423);
    m.tube(
      "team",
      [s * 0.823, -0.02, 0.555],
      [s * 1.165, -0.163, 0.847],
      0.234,
      0.034,
    );
  }
  const point = (a: number, r: number, d: number): Vertex => [
    r * Math.sin(a),
    0.112 - 0.55 * r * Math.cos(a) + 0.835 * d,
    1.206 + 0.081 * kick + 0.835 * r * Math.cos(a) + 0.55 * d,
  ];
  m.ball("team", ...point(0, 0, 0), 0.562, 0.487, 0.545);
  for (let i = 0; i < 5; i++) {
    const a = spin + (i * tau) / 5;
    const head = point(a, 0.843, 0);
    m.tube("white", point(a + 0.31, 0.386, 0.105), head, 0.158, 0.281);
    m.ball("white", ...head, 0.286);
    for (const s of [-1, 1]) {
      m.ball("white", ...point(a + s * 0.293, 0.608, 0.103), 0.11);
      m.ball("ink", ...point(a + s * 0.105, 0.882, 0.272), 0.045, 0.05, 0.067);
    }
  }
  m.ball("ink", ...point(0, 0, 0.419), 0.358);
  for (const s of [-1, 1])
    m.ball("sand", ...point(s * 0.945, 0.171, 0.742), 0.079);
  m.ball("gold", ...point(Math.PI, 0.11, 0.757), 0.159, 0.079, 0.081);
  for (const s of [-1, 1])
    m.ball(
      "sand",
      ...point(Math.PI + s * 0.777, 0.113, 0.82),
      0.038,
      0.04,
      0.067,
    );
}

// A haunted tower under a bent witch's hat.
function generator(m: Model) {
  m.box("shade", 0, 0, 0.205, 1.812, 1.291, 0.365, 0.124);
  m.box("team", 0, 0, 0.821, 1.432, 1.169, 1.279, 0.143);
  for (const s of [-1, 1]) {
    m.ball("gold", s * 0.652, 0.482, 0.836, 0.126, 0.128, 0.351);
    m.ball("sand", s * 0.654, 0.506, 0.876, 0.109, 0.133, 0.271);
  }
  m.ball("ink", 0, 0, 1.411, 1.131, 0.898, 0.152);
  m.tube("team", [0, 0, 1.393], [0.166, -0.078, 1.988], 0.724, 0.288);
  m.tube("gold", [0.037, -0.015, 1.496], [0.075, -0.035, 1.632], 0.697, 0.608);
  m.ball("team", 0.186, -0.066, 1.952, 0.307, 0.309, 0.273);
  m.tube("team", [0.189, -0.079, 1.992], [0.849, -0.07, 2.016], 0.244, 0.029);
  m.ball("sand", 0.822, -0.024, 1.936, 0.124);
  const bolt: Vertex[] = [
    [0.153, 0.654, 1.336],
    [-0.241, 0.684, 0.869],
    [0.267, 0.689, 0.88],
    [-0.118, 0.743, 0.327],
  ];
  for (let i = 0; i < bolt.length; i++) {
    if (i) m.tube("sand", bolt[i - 1], bolt[i], 0.095);
    m.ball("sand", ...bolt[i], 0.096);
  }
  for (const s of [-1, 1]) {
    m.ball("white", s * 0.907, 0.051, 0.652, 0.24, 0.214, 0.334);
    for (const x of [-0.071, 0.071])
      m.ball("ink", s * 0.907 + x, 0.239, 0.74, 0.046, 0.045, 0.067);
  }
}

export function spookyModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
