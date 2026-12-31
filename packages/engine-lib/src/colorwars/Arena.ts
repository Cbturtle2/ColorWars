import { GameMapImpl } from "../game/GameMapImpl";
import { deriveTerrain } from "../mapgen/DeriveTerrain";
import { countLandTiles, LAND_BIT } from "../mapgen/TerrainBytes";
import { PseudoRandom } from "../PseudoRandom";

export const WIDTH = 31;
export const HEIGHT = 15;
export const BLUE = 1;
export const RED = 2;
export type Side = typeof BLUE | typeof RED;
export type Point = { x: number; y: number };
const bases = {
  [BLUE]: { x: 5.5, y: 7.5 },
  [RED]: { x: WIDTH - 5.5, y: 7.5 },
};
export const flags = [2, 7, 12].map((y) => y * WIDTH + 15);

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
const front = [8, 9, 12, 12, 11, 12, 13, 12, 12, 11, 11, 12, 12, 9, 7];

export function makeIsland() {
  const terrain = new Uint8Array(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    const bottom = y > Math.floor(HEIGHT / 2);
    for (const [a, b] of coast[bottom ? HEIGHT - 1 - y : y]) {
      const left = bottom ? WIDTH - 1 - b : a;
      const right = bottom ? WIDTH - 1 - a : b;
      terrain.fill(LAND_BIT, y * WIDTH + left, y * WIDTH + right + 1);
    }
  }
  deriveTerrain(terrain, WIDTH, HEIGHT);
  const map = new GameMapImpl(WIDTH, HEIGHT, terrain, countLandTiles(terrain));
  for (let t = 0; t < terrain.length; t++) {
    if (!map.isLand(t)) continue;
    const x = map.x(t),
      y = map.y(t);
    if (x <= front[y]) map.setOwnerID(t, BLUE);
    else if (WIDTH - x - 1 <= front[HEIGHT - y - 1]) map.setOwnerID(t, RED);
  }
  return map;
}

export interface Round extends Point {
  dx: number;
  dy: number;
  col: number;
  row: number;
  banks: number;
  side: Side;
}

export function launch(
  side: Side,
  direction: Point,
  origin = bases[side],
): Round {
  const { x, y } = origin;
  const length = Math.sqrt(
    direction.x * direction.x + direction.y * direction.y,
  );
  if (!Number.isFinite(length) || length === 0) throw new Error("Invalid aim");
  return {
    side,
    x,
    y,
    col: Math.floor(x),
    row: Math.floor(y),
    dx: direction.x / length,
    dy: direction.y / length,
    banks: 0,
  };
}

export const EXPIRED = -1;
const EPS = 1e-9;

// Walk grid faces in distance order. Track the occupied cell independently of
// position so that a reflection exactly on a grid line can't enter the sea.
// Both the aiming preview and real, moving rounds use this traversal.
// null = still flying, EXPIRED = lost at sea, otherwise exactly one land tile.
export function travel(
  map: GameMapImpl,
  shot: Round,
  distance: number,
  maxBanks: number,
  onBank?: (at: Point) => void,
): number | null {
  const land = (x: number, y: number) =>
    map.isValidCoord(x, y) && map.isLand(map.ref(x, y));
  while (distance > 0) {
    const { col, row, dx, dy } = shot;
    const here = map.ref(col, row);
    if (map.ownerID(here) !== shot.side) return here;
    const sx = Math.sign(dx),
      sy = Math.sign(dy);
    const tx = dx === 0 ? Infinity : (col + Number(dx > 0) - shot.x) / dx;
    const ty = dy === 0 ? Infinity : (row + Number(dy > 0) - shot.y) / dy;
    const step = Math.max(0, Math.min(tx, ty));
    const d = Math.min(distance, step);
    shot.x += dx * d;
    shot.y += dy * d;
    if (distance < step) return null;
    distance -= step;
    const crossesX = tx <= ty + EPS,
      crossesY = ty <= tx + EPS;
    let wallX = crossesX && !land(col + sx, row);
    let wallY = crossesY && !land(col, row + sy);
    // A convex ocean corner with two dry faces reflects on both axes.
    if (crossesX && crossesY && !wallX && !wallY && !land(col + sx, row + sy)) {
      wallX = wallY = true;
    }
    if (wallX || wallY) {
      if (shot.banks >= maxBanks) return EXPIRED;
      shot.banks++;
      if (wallX) shot.dx *= -1;
      if (wallY) shot.dy *= -1;
      onBank?.({ x: shot.x, y: shot.y });
    }
    if (crossesX && !wallX) shot.col += sx;
    if (crossesY && !wallY) shot.row += sy;
    const next = map.ref(shot.col, shot.row);
    if (map.ownerID(next) !== shot.side) return next;
  }
  return null;
}

export function preview(
  map: GameMapImpl,
  side: Side,
  direction: Point,
  banks: number,
  origin = bases[side],
) {
  const shot = launch(side, direction, origin);
  const path = [origin];
  const target = travel(map, shot, Infinity, banks, (p) => path.push(p));
  path.push({ x: shot.x, y: shot.y });
  return { path, target: target ?? EXPIRED };
}

export const modes = ["single", "burst", "spread"] as const;
export type Mode = (typeof modes)[number];
export const costs = { single: 1, burst: 3, spread: 5 };
export const CAPACITY = 20;
export const GOAL = 60;
export const FPS = 60;
export const defaultRules = { seconds: 120, banks: 4, opponent: 2, income: 1 };
export type Rules = typeof defaultRules;
export type Impact = Point & { tile: number | null; side: Side };
export type Result = { winner: Side | 0; reason: "time" | "land" };

export class Arena {
  readonly map = makeIsland();
  readonly land = [0, 0, 0];
  readonly troops = [0, 12, 12];
  readonly cooldown = [0, 0, 0];
  readonly rounds: Round[] = [];
  readonly impacts: Impact[] = [];
  readonly cannons = { ...bases };
  readonly aim = [bases[BLUE], { x: 7, y: -12 }, { x: -8, y: 2.5 }];
  private readonly rng = new PseudoRandom(934);
  private readonly pending: { side: Side; dir: Point; at: number }[] = [];
  private nextBotShot = 60;
  private recentTargets: number[] = [];
  ticks = 0;
  started = false;
  result: Result | null = null;

  constructor(readonly rules: Rules = { ...defaultRules }) {
    for (let t = 0; t < WIDTH * HEIGHT; t++) {
      if (this.map.isLand(t)) this.land[this.map.ownerID(t)]++;
    }
  }

  percent(side: Side) {
    return (100 * this.land[side]) / this.map.numLandTiles();
  }
  income(side: Side) {
    const posts = flags.filter((t) => this.map.ownerID(t) === side).length;
    return (
      (0.45 + 0.02 * this.percent(side) + 0.35 * posts) * this.rules.income
    );
  }
  get secondsLeft() {
    return this.rules.seconds - Math.floor(this.ticks / FPS);
  }
  guide(side: Side, dir: Point) {
    return preview(this.map, side, dir, this.rules.banks, this.cannons[side]);
  }
  directions(dir: Point, mode: Mode) {
    if (mode !== "spread") return [dir];
    // Rotate the central direction by the slope of each lane, then normalize in launch.
    return [-0.28, -0.14, 0, 0.14, 0.28].map((k) => ({
      x: dir.x - dir.y * k,
      y: dir.y + dir.x * k,
    }));
  }
  fire(side: Side, mode: Mode, dir: Point): boolean {
    const cost = costs[mode];
    if (
      this.result ||
      this.cooldown[side] > 0 ||
      this.troops[side] < cost ||
      !(dir.x || dir.y) ||
      !Number.isFinite(dir.x * dir.x + dir.y * dir.y)
    )
      return false;
    this.started = true;
    this.aim[side] = { ...dir };
    this.troops[side] -= cost;
    this.cooldown[side] = mode === "single" ? 12 : mode === "burst" ? 35 : 47;
    for (const vector of this.directions(dir, mode))
      this.rounds.push(launch(side, vector, this.cannons[side]));
    if (mode === "burst") {
      for (const delay of [10, 20])
        this.pending.push({ side, dir: { ...dir }, at: this.ticks + delay });
    }
    return true;
  }
  private bot() {
    // Sample real trajectories, including bank shots. Favor flags, then
    // stealing a colored cell over claiming a neutral one.
    const level = this.rules.opponent;
    if (!level || this.ticks < this.nextBotShot) return;
    let best = -Infinity;
    let choice = { x: -1, y: 0 };
    let chosen = EXPIRED;
    for (let i = 0; i < level * 4; i++) {
      const dir = { x: -1, y: this.rng.nextFloat(-1.6, 1.6) };
      const { target } = this.guide(RED, dir);
      if (target === EXPIRED) continue;
      // Avoid spending every troop retaking a single contested flag.
      const pressure = this.recentTargets.filter((t) => t === target).length;
      const score =
        this.rng.next() -
        pressure +
        (flags.includes(target) ? 0.6 : 0) +
        (this.map.ownerID(target) === BLUE ? 0.45 : 0);
      if (score > best) {
        best = score;
        choice = dir;
        chosen = target;
      }
    }
    const mode =
      this.troops[RED] >= 5 && this.rng.chance(4) ? "spread" : "single";
    const fired = this.fire(RED, mode, choice);
    if (fired) {
      this.recentTargets.push(chosen);
      if (this.recentTargets.length > 8) this.recentTargets.shift();
    }
    this.nextBotShot =
      this.ticks +
      (fired ? (mode === "spread" ? 80 : 0) + [0, 100, 56, 28][level] : 8);
  }
  // A straight rush down one row should not win a land-control game.
  // Redeploy the displaced cannon in a compact, friendly part of its home
  // half. Favor space for the crew and a clear stretch of land to fire over.
  private regroup(side: Side) {
    const old = this.cannons[side];
    let best = -Infinity;
    for (let t = 0; t < WIDTH * HEIGHT; t++) {
      if (this.map.ownerID(t) !== side || flags.includes(t)) continue;
      const x = this.map.x(t),
        y = this.map.y(t);
      const home = Math.abs(x + 0.5 - bases[side].x);
      let score =
        -home - Math.abs(y - 7) * 0.4 + Math.min(4, Math.abs(y + 0.5 - old.y));
      for (let i = -3; i <= 3; i++)
        for (let j = -2; j <= 2; j++) {
          if (
            !this.map.isValidCoord(x + i, y + j) ||
            this.map.ownerID(this.map.ref(x + i, y + j)) !== side
          )
            score -= 2;
        }
      if (score > best) {
        this.cannons[side] = { x: x + 0.5, y: y + 0.5 };
        best = score;
      }
    }
  }
  private claim(side: Side, tile: number) {
    const old = this.map.ownerID(tile);
    this.land[old]--;
    this.land[side]++;
    this.map.setOwnerID(tile, side);
    const enemy = side === BLUE ? RED : BLUE;
    const base = this.cannons[enemy];
    if (this.percent(side) >= GOAL)
      this.result = { winner: side, reason: "land" };
    else if (tile === this.map.ref(Math.floor(base.x), Math.floor(base.y)))
      this.regroup(enemy);
  }
  step() {
    this.impacts.length = 0;
    if (!this.started || this.result) return;
    this.ticks++;
    for (const side of [BLUE, RED] as const) {
      this.cooldown[side] = Math.max(0, this.cooldown[side] - 1);
      this.troops[side] = Math.min(
        CAPACITY,
        this.troops[side] + this.income(side) / FPS,
      );
    }
    this.bot();
    while (this.pending.length && this.pending[0].at <= this.ticks) {
      const { side, dir } = this.pending.shift()!;
      this.rounds.push(launch(side, dir, this.cannons[side]));
    }
    // Older rounds resolve first. Later rounds see the live ownership,
    // including any changes made earlier during this same tick.
    for (let i = 0; i < this.rounds.length;) {
      const shot = this.rounds[i];
      const tile = travel(this.map, shot, 24 / FPS, this.rules.banks, (at) => {
        this.impacts.push({ ...at, side: shot.side, tile: null });
      });
      if (tile === null) {
        i++;
        continue;
      }
      this.rounds.splice(i, 1);
      if (tile === EXPIRED) continue;
      this.claim(shot.side, tile);
      this.impacts.push({
        x: this.map.x(tile) + 0.5,
        y: this.map.y(tile) + 0.5,
        tile,
        side: shot.side,
      });
      if (this.result) return;
    }
    if (this.secondsLeft <= 0) {
      this.result = {
        winner:
          this.land[BLUE] === this.land[RED]
            ? 0
            : this.land[BLUE] > this.land[RED]
              ? BLUE
              : RED,
        reason: "time",
      };
    }
  }
}
