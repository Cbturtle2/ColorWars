import { GameMapImpl } from "../game/GameMapImpl";
import { deriveTerrain } from "../mapgen/DeriveTerrain";
import { countLandTiles, LAND_BIT } from "../mapgen/TerrainBytes";
import { PseudoRandom } from "../PseudoRandom";

export const SCALE = 3;
export const mapNames = [
  "randomMap",
  "lagoon",
  "crossroads",
  "twinBays",
  "rapids",
  "classic",
] as const;

export function resolveMap(id: number, seed: number) {
  if (!Number.isInteger(id) || id < 0 || id >= mapNames.length)
    throw new RangeError("Unknown island");
  return id || new PseudoRandom(seed).nextInt(1, mapNames.length);
}

// Each row lists inclusive land runs. The shoreline is deliberately stepped:
// the face you hit determines the outgoing direction, even at a narrow inlet.
const coast = [
  [
    [5, 8],
    [14, 17],
    [23, 24],
  ],
  [
    [3, 9],
    [12, 19],
    [22, 27],
  ],
  [[2, 28]],
  [[2, 27]],
  [[1, 29]],
  [[0, 30]],
  [[1, 30]],
  [[1, 29]],
];
// Scaling both dimensions by the square root keeps the land per player
// close to the duel's. Snap the coast to full blocks for the renderer.
function classic(players: number) {
  const factor = Math.sqrt(players / 2);
  const cols = Math.round(31 * factor);
  const rows = Math.round(15 * factor);
  const width = cols * SCALE;
  const height = rows * SCALE;
  const terrain = new Uint8Array(width * height);
  const edge = (x: number) => Math.round((x * cols) / 31) * SCALE;
  for (let row = 0; row < rows; row++) {
    const mirror = rows - 1 - row;
    const band = Math.floor(((Math.min(row, mirror) + 0.5) * 15) / rows);
    for (const [a, b] of coast[band]) {
      const left = row > mirror ? width - edge(b + 1) : edge(a);
      const end = row > mirror ? width - edge(a) : edge(b + 1);
      for (let y = row * SCALE; y < (row + 1) * SCALE; y++) {
        terrain.fill(LAND_BIT, y * width + left, y * width + end);
      }
    }
  }
  return { terrain, width, height, land: countLandTiles(terrain) };
}

// Scalar fields describe the interior of each layout. Lower scores are
// closer to the core of a land mass. Mirroring the field under a half turn
// gives both sides the same bays, passages and banks.
function field(mapId: number, rng: PseudoRandom) {
  const lean = rng.nextFloat(-0.15, 0.15);
  const neck = rng.nextFloat(0.12, 0.23);
  const bend = rng.nextFloat(0.09, 0.23) * (rng.chance(2) ? 1 : -1);
  const crossing = rng.nextFloat(0.5, 0.72);
  return (x: number, y: number) => {
    const ax = Math.abs(x),
      ay = Math.abs(y);
    switch (mapNames[mapId]) {
      case "lagoon": {
        const shore = x * x + y * y * 0.88 + lean * x * y;
        const lake = (x + lean * y) ** 2 + y * y * (1 + bend);
        return Math.max(shore - 1, neck - lake);
      }
      case "crossroads": {
        const pad =
          Math.sqrt((ax - 0.56) ** 2 + ((ay - 0.51) * 0.9) ** 2) - 0.39;
        const bridge = Math.max(
          Math.abs(ax - ay * 0.95) - neck,
          ax - 0.62,
          ay - 0.63,
        );
        const hub = Math.sqrt(x * x + y * y) - 0.26;
        return Math.min(
          pad,
          bridge,
          hub,
          Math.max(Math.abs(ax - 0.62) - 0.085, ay - 0.45),
        );
      }
      case "twinBays": {
        const coast =
          Math.sqrt(((ax - 0.492) * 1.9) ** 2 + (y + lean * x) ** 2) - 0.96;
        const pass = Math.max(ax - 0.51, Math.abs(y - bend * x) - neck - 0.12);
        return Math.min(coast, pass);
      }
      case "rapids": {
        const river = x - bend * y * (1 - ay) * 4;
        const banks = neck * 0.8 - Math.abs(river);
        const bridges = Math.min(ay, Math.abs(ay - crossing)) - 0.14;
        const shore = Math.max(ax - 0.94, ay - 0.92, ax + ay - 1.51);
        return Math.max(shore, Math.min(banks, bridges));
      }
      default:
        throw new RangeError("Unknown layout");
    }
  };
}

function generate(players: number, mapId: number, rng: PseudoRandom) {
  const factor = Math.sqrt(players / 2);
  const name = mapNames[mapId];
  const size = name === "crossroads" ? 37 : name === "rapids" ? 33 : 35;
  const cols = Math.round(size * factor),
    rows = Math.round(((size - 1) * factor) / 2);
  const width = cols * SCALE,
    height = rows * SCALE;
  const terrain = new Uint8Array(width * height);
  const score = field(mapId, rng);
  const ranks = new Float64Array(cols * rows);
  for (let i = 0; i < ranks.length / 2; i++) {
    const x = (2 * (i % cols) + 1) / cols - 1;
    const y = (2 * Math.floor(i / cols) + 1) / rows - 1;
    const roughness = rng.nextFloat(-0.022, 0.022) / factor;
    ranks[i] = ranks[ranks.length - 1 - i] = score(x, y) + roughness;
  }
  // Select about 1,700 tiles per player. Keep both halves of every
  // mirrored pair, even when the very last block straddles the cutoff.
  const cutoff = ranks.slice().sort()[188 * players - 1];
  for (let i = 0; i < ranks.length; i++) {
    if (ranks[i] > cutoff) continue;
    const start = Math.floor(i / cols) * SCALE * width + (i % cols) * SCALE;
    for (let y = start; y < start + SCALE * width; y += width)
      terrain.fill(LAND_BIT, y, y + SCALE);
  }
  return { terrain, width, height, land: countLandTiles(terrain) };
}

// Split each region across its longest axis. A slanted border varies the
// starting fronts. Reject cuts that strand land across a lake or inlet.
function regions(map: GameMapImpl, players: number, rng: PseudoRandom) {
  const cells: number[] = [];
  for (let i = 0; i < map.width() * map.height(); i++)
    if (map.isLand(i)) cells.push(i);
  const share = Math.floor(cells.length / players);
  const flags = new Uint8Array(map.width() * map.height());
  const queue = new Int32Array(cells.length);
  const around: number[] = [];
  const connected = (group: number[]) => {
    for (const t of group) flags[t] = 1;
    let end = 1;
    queue[0] = group[0];
    flags[group[0]] = 0;
    for (let j = 0; j < end; j++) {
      const count = map.neighbors4(queue[j], around);
      for (let i = 0; i < count; i++) {
        const t = around[i];
        if (flags[t]) {
          flags[t] = 0;
          queue[end++] = t;
        }
      }
    }
    if (end === group.length) return true;
    for (const t of group) flags[t] = 0;
    return false;
  };
  const rank = new Float64Array(flags.length);
  function split(group: number[], count: number): number[][] | null {
    if (count === 1) {
      if (group.length === share) return [group];
      const trimmed = group.slice(0, share);
      return connected(trimmed) ? [trimmed] : null;
    }
    let left = map.width(),
      right = 0,
      top = map.height(),
      bottom = 0;
    for (const t of group) {
      const x = map.x(t),
        y = map.y(t);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    const wide = right - left >= bottom - top;
    const first = Math.floor(count / 2);
    const tilt = rng.nextFloat(-0.32, 0.32);
    for (const [a, b] of [
      [1, tilt],
      [1, 0],
      [0, 1],
      [1, 0.62],
      [1, -0.62],
      [0.23, 1],
      [-0.23, 1],
    ]) {
      for (const t of group)
        rank[t] = wide
          ? a * map.x(t) + b * map.y(t)
          : b * map.x(t) + a * map.y(t);
      group.sort((u, v) => rank[u] - rank[v] || u - v);
      const west = group.slice(0, share * first),
        east = group.slice(share * first);
      if (!connected(west) || !connected(east)) continue;
      const p = split(west, first);
      if (!p) continue;
      const q = split(east, count - first);
      if (q) return [...p, ...q];
    }
    return null;
  }
  if (!connected(cells)) return false;
  const groups = split(cells, players);
  if (!groups) return false;
  groups.forEach((group, i) => {
    for (const t of group) map.setOwnerID(t, i + 1);
  });
  return true;
}

export function makeIsland(players = 2, mapId = 0, seed = 934): GameMapImpl {
  if (!Number.isInteger(players) || players < 2 || players > 8)
    throw new RangeError("Expected 2–8 players");
  const id = resolveMap(mapId, seed);
  const useClassic = mapNames[id] === "classic";
  // Some shorelines pinch off a passage. Try variants, then use a tested
  // sequence for this same layout and player count as a safety net.
  for (const layoutSeed of [seed, 0]) {
    const rng = new PseudoRandom(layoutSeed);
    for (let attempt = 0; attempt < 6; attempt++) {
      const { terrain, width, height, land } = useClassic
        ? classic(players)
        : generate(players, id, rng);
      deriveTerrain(terrain, width, height);
      const map = new GameMapImpl(width, height, terrain, land);
      if (useClassic && players === 2) {
        const middle = (width - 1) / 2;
        for (let t = 0; t < terrain.length; t++) {
          if (!map.isLand(t)) continue;
          const x = map.x(t);
          if (x !== middle) map.setOwnerID(t, x < middle ? 1 : 2);
        }
        return map;
      }
      if (regions(map, players, rng)) return map;
    }
  }
  throw new Error("Could not divide island");
}
