import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import type { Model, Paint, Vertex } from "./Model";

// Build the arcade pieces in eighths of a tile. Boxes use bottom Z so
// each row of the sprite can sit exactly on top of the preceding row.
function voxels(m: Model) {
  return (
    p: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    h: number,
  ) => m.box(p, x / 8, y / 8, (z + h / 2) / 8, w / 8, d / 8, h / 8, 0);
}
type Row = ReturnType<typeof voxels>;

// A dart-shaped fighter on a recessed turntable, with a single rail gun.
function cannon(box: Row, kick: number) {
  box("ink", 0, -1, 0, 10, 9, 2);
  box("shade", 0, -1, 2, 12, 11, 2);
  box("team", 0, -1, 4, 10, 9, 4);
  box("light", 0, -1, 8, 8, 7, 1);
  for (const s of [-1, 1]) {
    box("team", s * 5, -1, 3, 4, 9, 3);
    box("shade", s * 7, -2, 4, 2, 8, 3);
    box("gold", s * 7, 0, 7, 2, 4, 1);
    box("orange", s * 6, -6, 3, 2, 2, 3);
    box("team", s * 5, -4, 6, 2, 4, 3);
    box("light", s * 5, -5, 9, 2, 2, 2);
    box("gold", s * 4, 4, 4, 2, 2, 2);
  }
  const y = -kick * 1.5;
  box("shade", 0, y - 2, 8, 6, 8, 3);
  box("team", 0, y - 2, 11, 6, 6, 2);
  box("glass", 0, y - 2, 13, 4, 4, 1);
  box("white", -1, y - 1, 14, 2, 2, 1);
  box("ink", 0, y + 4, 8, 4, 8, 4);
  box("light", 0, y + 4, 12, 2, 6, 1);
  box("gold", 0, y + 1, 7, 6, 2, 6);
  box("orange", 0, y + 8, 7, 6, 3, 6);
  box("gold", 0, y + 9, 7, 6, 2, 6);
  box("ink", 0, y + 10, 8, 4, 1, 4);
}

// Twin cannons on a split tank chassis with amber track rollers.
function shotgun(box: Row, kick: number) {
  box("team", 0, 0, 2, 11, 9, 4);
  box("ink", 0, -1, 6, 10, 8, 3);
  const y = -2 * kick;
  box("shade", 0, y - 3, 8, 11, 5, 4);
  box("red", 0, y - 3, 12, 3, 3, 2);
  for (const s of [-1, 1]) {
    const x = 3.65 * s;
    box("ink", 5.5 * s, 0, 0, 4, 9, 5);
    box("shade", 5.5 * s, 0, 5, 5, 9, 1);
    for (const t of [-3, 0, 3]) box("gold", 7.5 * s, t, 1, 1, 2, 2);
    box("team", x, y - 1, 7, 6, 10, 6);
    box("light", x, y - 2, 13, 4, 6, 1);
    for (const t of [-4, -1]) box("gold", x, y + t, 14, 4, 1, 1);
    box("ink", x, y + 4, 8, 4, 4, 4);
    box("orange", x, y + 5, 7, 5, 2, 6);
    box("gold", x, y + 7, 7, 6, 2, 6);
    box("ink", x, y + 8, 8, 4, 1, 4);
  }
}

// An alien crab carrying the launch chamber between its pincers.
function mortar(box: Row, kick: number) {
  box("shade", 0, 0, 1, 10, 9, 3);
  box("team", 0, 0, 3, 12, 11, 4);
  box("ink", 0, 5.5, 3, 9, 1, 3);
  for (const s of [-1, 1]) {
    box("team", s * 5, 0, 1, 4, 9, 2);
    for (const y of [-4, 4]) box("light", s * 6, y, 0, 3, 3, 2);
    box("white", s * 2.5, 6, 4, 2, 1, 2);
    box("shade", s * 7, 0, 4, 3, 4, 2);
    box("team", s * 8, 0, 6, 2, 4, 3);
    for (const y of [-1.5, 1.5]) box("light", s * 8, y, 9, 2, 1.5, 2);
  }
  const z = 12 - 1.5 * kick;
  box("ink", 0, 0, 6, 10, 10, z - 8);
  box("red", 0, 0, z - 2, 7, 7, 0.5);
  box("gold", 0, 0, z - 1.5, 4, 4, 0.5);
  // Offset the middle four pixels of each rim to suggest a round bore.
  for (const s of [-1, 1]) {
    box("team", 0, s * 5, 6, 10, 2, z - 7);
    box("team", s * 5, 0, 6, 2, 10, z - 7);
    box("orange", 0, s * 5, z - 2, 9, 2, 2);
    box("orange", s * 5, 0, z - 2, 2, 9, 2);
    box("gold", 0, s * 5, z - 1, 6, 3, 2);
    box("gold", s * 5, 0, z - 1, 3, 6, 2);
    for (const t of [-1, 1]) box("gold", 4 * s, 4 * t, z - 2, 2, 2, 2);
  }
}

function starburst(m: Model, box: Row, spin: number, kick: number) {
  // A hovering saucer carrying the spinning, stair-stepped power-up.
  box("ink", 0, 0, 0, 11, 8, 1);
  box("shade", 0, 0, 1, 15, 8, 2);
  box("team", 0, 0, 3, 17, 8, 2);
  box("light", 0, 0, 5, 13, 6, 1);
  box("shade", 0, -2, 6, 7, 5, 6);
  for (const x of [-6, -3, 0, 3, 6]) box("glass", x, 4, 3, 1.5, 1, 1.5);
  for (let i = 0; i < 5; i++) {
    const a = spin + (2 * Math.PI * i) / 5,
      c = Math.cos(a),
      s = Math.sin(a);
    function point(x: number, y: number, d: number): Vertex {
      const u = y * c - x * s;
      return [
        (x * c + y * s) / 8,
        (2 - 0.5 * u + 0.866 * d) / 8,
        (9 + kick + 0.866 * u + 0.5 * d) / 8,
      ];
    }
    function step(p: Paint, w: number, lo: number, hi: number) {
      const frame = (z: number) => [
        point(-w, lo, z),
        point(w, lo, z),
        point(w, hi, z),
        point(-w, hi, z),
      ];
      const top = frame(1),
        bottom = frame(-1);
      m.face(p, ...top);
      m.face("orange", ...bottom);
      for (let k = 0; k < 4; k++) {
        const j = (k + 1) % 4;
        m.face("orange", top[k], top[j], bottom[j], bottom[k]);
      }
    }
    step("gold", 2.75, 0, 4.5);
    step("gold", 1.85, 4.5, 6.5);
    step("sand", 0.94, 6.5, 8.5);
  }
  box("gold", 0, 3.55, 8, 6, 2, 4);
  for (const s of [-1, 1]) {
    box("ink", s * 1.45, 4.49, 8, 1.48, 1, 3.5);
    box("white", s * 1.45, 4.66, 10.5, 1, 1, 1);
  }
}

function generator(box: Row) {
  // Coin-operated cabinet with a luminous bolt, joystick and two buttons.
  box("ink", 0, 0, 0, 13, 10, 2);
  box("team", 0, 0, 2, 12, 8, 12);
  box("shade", 0, 0, 12, 14, 10, 3);
  box("team", 0, 0, 15, 14, 10, 1);
  box("light", 0, -1, 16, 12, 7, 0.5);
  box("ink", 0, 4, 4, 11, 1, 9);
  for (const s of [-1, 1]) {
    box("light", s * 6, 4, 4, 1.5, 2, 9);
    box("gold", s * 5, 5, 13, 2, 1, 1.5);
  }
  box("glass", 0, 5, 13, 6, 1, 1.5);
  for (const [x, z, w] of [
    [1, 11, 4],
    [-0.5, 10, 4],
    [-1.5, 9, 4],
    [0, 8, 7],
    [1.5, 7, 3],
    [0, 6, 3],
    [-1, 5, 2],
  ]) {
    box("gold", x, 4.83, z, w, 1, 1);
  }
  box("shade", 0, 5, 2, 14, 5, 2);
  box("team", 0, 5, 4, 14, 5, 1);
  box("ink", -4.5, 6.5, 5, 1, 1, 2);
  box("red", -4.5, 6.5, 7, 2.5, 2, 2);
  box("gold", 4, 6.5, 5, 2, 1.5, 1);
  box("glass", 1.5, 6.5, 5, 2, 1.5, 1);
}

export function pixelModel(m: Model, kind: Kind, spin: number, kick: number) {
  const box = voxels(m);
  if (kind === "cannon") cannon(box, kick);
  else if (kind === "shotgun") shotgun(box, kick);
  else if (kind === "mortar") mortar(box, kick);
  else if (kind === "starburst") starburst(m, box, spin, kick);
  else generator(box);
}
