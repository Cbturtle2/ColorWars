import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Vertex } from "./Model";

// Pinched clay battlements around a round tower.
function rampart(m: Model, radius: number, z: number, count: number) {
  for (let i = 0; i < count; i++) {
    const a = (i * Math.PI * 2) / count;
    m.box(
      "team",
      radius * Math.cos(a),
      radius * Math.sin(a),
      z,
      0.301,
      0.44,
      0.38,
      0.071,
      a,
    );
  }
}

function cannon(m: Model, kick: number) {
  // A tournament helm with brass trim and a curled plume.
  m.tube("shade", [0, 0, 0.043], [0, 0, 0.288], 0.975, 1.061);
  m.ball("team", 0, 0, 0.354, 1.107, 1.037, 0.267);
  m.ball("sand", 0, 0, 0.448, 1.014, 0.946, 0.133);
  m.ball("team", 0, -0.166, 0.998, 0.927, 0.803, 0.855);
  m.ball("ink", 0, 0.325, 1.329, 0.67, 0.338, 0.289);
  for (let i = -2; i <= 2; i++)
    m.ball(
      "sand",
      i * 0.235,
      0.652 - i * i * 0.022,
      1.348,
      0.048,
      0.062,
      0.258 - i * i * 0.018,
    );
  for (const s of [-1, 1]) {
    m.ball("shade", s * 0.818, -0.037, 1.087, 0.215, 0.363, 0.332);
    m.ball("sand", s * 0.986, -0.037, 1.087, 0.099, 0.183, 0.188);
    m.ball("gold", s * 0.566, 0.49, 1.324, 0.126);
  }
  m.ball("sand", 0, -0.105, 1.823, 0.268, 0.246, 0.135);
  m.ball("gold", 0, -0.069, 1.966, 0.189, 0.244, 0.207);
  m.ball("orange", 0, -0.325, 1.995, 0.214, 0.359, 0.152);
  m.ball("gold", 0, -0.621, 1.834, 0.176, 0.21, 0.238);

  const at = (d: number): Vertex => [0, d - kick * 0.18, 0.706 + 0.216 * d];
  m.tube("shade", at(0.43), at(0.875), 0.407, 0.313);
  m.tube("team", at(0.672), at(1.124), 0.357, 0.414, 0, 0.246);
  m.tube("sand", at(1.03), at(1.179), 0.445, 0.472, 0, 0.246);
  m.tube("sand", at(1.179), at(1.264), 0.472, 0.372, 0, 0.246);
  m.tube("ink", at(0.86), at(0.893), 0.265);
}

function shotgun(m: Model, kick: number) {
  // A pair of round watchtowers joined by a shielded gate.
  m.box("shade", 0, -0.093, 0.375, 1.85, 1.042, 0.707, 0.128);
  m.box("team", 0, -0.151, 0.887, 1.56, 0.656, 0.67, 0.087);
  m.ball("sand", 0, 0.442, 0.649, 0.281, 0.165, 0.331);
  m.ball("gold", 0, 0.561, 0.684, 0.18, 0.093, 0.205);
  for (const s of [-1, 1]) {
    const x = 0.595 * s;
    m.tube("shade", [x, -0.102, 0.144], [x, -0.102, 0.392], 0.589, 0.55);
    m.tube("team", [x, -0.102, 0.361], [x, -0.102, 1.351], 0.535, 0.488);
    m.ball("ink", s * 1.087, -0.102, 0.948, 0.054, 0.102, 0.182);
    m.ball("sand", x, -0.102, 1.307, 0.61, 0.577, 0.127);
    m.tube("team", [x, -0.102, 1.336], [x, -0.102, 2.004], 0.592, 0.058);
    m.ball("gold", x, -0.102, 2.026, 0.122);
    const at = (y: number): Vertex => [x, y - kick * 0.244, 0.791 + 0.164 * y];
    m.tube("ink", at(0.21), at(0.61), 0.432, 0.371);
    m.tube("sand", at(0.446), at(0.845), 0.343, 0.295);
    m.tube("gold", at(0.798), at(0.958), 0.334, 0.384, 0, 0.214);
    m.tube("gold", at(0.957), at(1.058), 0.384, 0.32, 0, 0.214);
    m.tube("ink", at(0.832), at(0.854), 0.222);
  }
}

function mortar(m: Model, kick: number) {
  const z = 1.47 - kick * 0.21;
  m.tube("shade", [0, 0, 0.046], [0, 0, 0.315], 1.061, 1.012);
  m.tube("team", [0, 0, 0.286], [0, 0, z - 0.274], 0.943, 0.844, 0, 0.569);
  m.tube("ink", [0, 0, z - 0.49], [0, 0, z - 0.41], 0.588);
  m.tube("light", [0, 0, z - 0.29], [0, 0, z - 0.184], 0.893, 0.975, 0, 0.569);
  m.tube("team", [0, 0, z - 0.191], [0, 0, z], 0.975, 0.986, 0, 0.569);
  m.tube("sand", [0, 0, z - 0.027], [0, 0, z + 0.042], 0.872, 0.846, 0, 0.574);
  rampart(m, 0.883, z + 0.082, 8);
  for (const x of [-0.591, 0.591]) {
    m.ball("ink", x, 0.657, 0.793, 0.093, 0.071, 0.168);
    m.ball("ink", x * -1.4, -0.242, 0.719, 0.085, 0.09, 0.166);
  }
  m.box("sand", -0.114, 0.883, 0.469, 0.583, 0.223, 0.732, 0.095);
  m.ball("sand", -0.114, 0.878, 0.748, 0.282, 0.124, 0.251);
  m.box("brown", -0.114, 0.989, 0.441, 0.396, 0.09, 0.572, 0.046);
  m.ball("brown", -0.114, 0.977, 0.682, 0.19, 0.064, 0.17);
  m.ball("sand", -0.047, 1.043, 0.462, 0.052);
  // A pennant above the rear merlon keeps the mortar mouth clear.
  m.tube("sand", [-0.67, -0.565, z - 0.158], [-0.67, -0.565, 2.1], 0.054);
  m.ball("sand", -0.67, -0.565, 2.121, 0.09);
  m.tube("gold", [-0.67, -0.565, 1.932], [-1.096, -0.568, 1.844], 0.151, 0.036);
  m.ball("gold", -1.096, -0.568, 1.844, 0.036);
}

function starburst(m: Model, spin: number, kick: number) {
  // A jeweled crown on a velvet cushion. The star rotates in its setting.
  m.ball("shade", 0, 0, 0.242, 1.033, 0.731, 0.232);
  m.ball("team", 0, 0, 0.399, 1.099, 0.771, 0.232);
  m.tube("gold", [0, 0, 0.393], [0, 0, 0.674], 0.737, 0.919);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const top: Vertex = [
      Math.cos(a) * 1.054,
      Math.sin(a) * 0.83,
      i % 3 === 0 ? 1.09 : 0.837,
    ];
    m.tube(
      "sand",
      [0.75 * Math.cos(a), 0.683 * Math.sin(a), 0.56],
      top,
      0.204,
      0.07,
    );
    m.ball("gold", ...top, 0.119);
  }
  const z = 1.236 + 0.082 * kick;
  for (let i = 0; i < 5; i++) {
    const a = spin + 0.4 * Math.PI * i;
    const at = (r: number): Vertex => [
      r * Math.sin(a),
      0.114 - 0.497 * r * Math.cos(a),
      z + 0.867 * r * Math.cos(a),
    ];
    m.tube("team", at(0.198), at(0.89), 0.361, 0.101);
    m.ball("gold", ...at(0.914), 0.134);
    m.ball("sand", ...at(0.932), 0.098);
  }
  m.ball("sand", 0, 0.295, z + 0.095, 0.413);
  m.ball("gold", -0.063, 0.522, z + 0.255, 0.267);
  m.ball("white", -0.153, 0.673, z + 0.443, 0.068);
  m.ball("team", -0.149, 0.863, 0.55, 0.16, 0.113, 0.138);
}

function generator(m: Model) {
  // A crooked wizard's tower and a star-studded, curled roof.
  m.tube("shade", [0, 0, 0.062], [0, 0, 0.256], 0.902, 0.85);
  m.tube("team", [0, 0, 0.228], [0, 0, 1.237], 0.804, 0.648);
  m.ball("sand", 0, 0, 1.219, 0.992, 0.949, 0.138);
  m.tube("team", [0, 0, 1.271], [-0.127, 0, 1.793], 0.947, 0.476);
  m.tube("team", [-0.127, 0, 1.791], [0.105, 0, 2.123], 0.477, 0.253);
  m.tube("team", [0.105, 0, 2.122], [0.58, 0, 2.194], 0.252, 0.071);
  m.ball("team", -0.127, 0, 1.752, 0.499, 0.498, 0.277);
  m.ball("team", 0.09, 0, 2.053, 0.286, 0.28, 0.283);
  m.ball("gold", 0.62, 0, 2.189, 0.144);
  m.ball("gold", -0.428, 0.452, 1.67, 0.107);
  m.ball("sand", 0.172, 0.701, 1.505, 0.076);
  m.ball("sand", -0.37, 0.232, 1.928, 0.069);
  for (const s of [-1, 1]) {
    const x = 0.837 * s;
    m.ball("green", x, 0, 0.359, 0.394, 0.403, 0.39);
    m.ball("light", x, 0.249, 0.513, 0.159);
  }
  m.ball("ink", -0.254, 0.574, 0.742, 0.531, 0.478, 0.524);
  const bolt: Vertex[] = [
    [-0.302, 0.919, 1.114],
    [-0.608, 0.961, 0.879],
    [-0.255, 1.075, 0.888],
    [-0.511, 1.021, 0.563],
  ];
  bolt.forEach((v, i) => {
    m.ball("sand", ...v, 0.081);
    if (i) m.tube("sand", bolt[i - 1], v, 0.081);
  });
}

export function castleModel(m: Model, kind: Kind, spin: number, kick: number) {
  if (kind === "cannon") cannon(m, kick);
  else if (kind === "shotgun") shotgun(m, kick);
  else if (kind === "mortar") mortar(m, kick);
  else if (kind === "starburst") starburst(m, spin, kick);
  else generator(m);
}
