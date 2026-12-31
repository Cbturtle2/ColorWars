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
  if (!Number.isFinite(length) || length === 0)
    throw new Error("Invalid direction");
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

export const modes = ["single", "burst", "spread"] as const;
export type Mode = (typeof modes)[number];
export const roundsPerVolley = { single: 1, burst: 3, spread: 5 };
export const BUILD_COST = 8;
export const MAX_CANNONS = 6;
const SINGLE_INTERVAL = 41;
const BURST_INTERVAL = 7;
export interface Cannon extends Point {
  readonly side: Side;
  readonly period: number;
  readonly phase: number;
  nextVolley: number;
  burstLeft: number;
  lastShot: number;
}

// Smoothly reverse at each end of the sweep. The half-angle formula avoids
// platform-dependent trigonometry. Rendering and shooting share this vector.
export function sweep(gun: Cannon, tick: number): Point {
  const t = ((tick + gun.phase) % gun.period) / gun.period;
  const ramp = 1 - 4 * Math.abs(t - 0.5);
  const k = 0.62 * ramp * (1.5 - 0.5 * ramp * ramp);
  const sign = gun.side === BLUE ? 1 : -1;
  return { x: sign * (1 - k * k), y: sign * 2 * k };
}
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
  readonly rounds: Round[] = [];
  readonly impacts: Impact[] = [];
  readonly cannons: Cannon[] = [];
  mode: Mode = "single";
  private readonly rng = new PseudoRandom(934);
  private nextBuild: number;
  private serial = 0;
  ticks = 0;
  result: Result | null = null;

  constructor(readonly rules: Rules = { ...defaultRules }) {
    this.addCannon(BLUE, bases[BLUE]);
    this.addCannon(RED, bases[RED]);
    this.nextBuild = [0, 16, 9, 4][rules.opponent] * FPS;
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
  private addCannon(side: Side, pos: Point) {
    const id = this.serial++;
    this.cannons.push({
      x: pos.x,
      y: pos.y,
      side,
      period: 283 + ((id * 29) % 71),
      phase: id * 111 + 28,
      lastShot: -FPS,
      burstLeft: 0,
      nextVolley: this.ticks + 15 + ((id * 7) % 19),
    });
  }
  count(side: Side) {
    return this.cannons.filter((g) => g.side === side).length;
  }
  // The UI uses this same predicate for the placement overlay. Always
  // recheck on purchase as the front may have moved since the last frame.
  placementError(side: Side, tile: number) {
    if (
      !this.map.isValidRef(tile) ||
      this.map.ownerID(tile) !== side ||
      !this.map.isLand(tile)
    )
      return "ownLand";
    const col = this.map.x(tile),
      row = this.map.y(tile);
    // Keep the flagpole and the tiles directly around it visible.
    if (
      flags.some(
        (t) =>
          Math.abs(this.map.x(t) - col) <= 1 &&
          Math.abs(this.map.y(t) - row) <= 1,
      )
    )
      return "flagTile";
    const x = col + 0.5,
      y = row + 0.5;
    if (
      this.cannons.some(
        (g) => (x - g.x) * (x - g.x) + (y - g.y) * (y - g.y) < 9,
      )
    )
      return "tooClose";
    return null;
  }
  build(side: Side, tile: number) {
    if (
      this.result ||
      this.count(side) >= MAX_CANNONS ||
      this.troops[side] < BUILD_COST ||
      this.placementError(side, tile)
    )
      return false;
    this.troops[side] -= BUILD_COST;
    this.addCannon(side, {
      x: this.map.x(tile) + 0.5,
      y: this.map.y(tile) + 0.5,
    });
    return true;
  }
  private autoFire(gun: Cannon) {
    const followUp = gun.burstLeft > 0;
    if (
      followUp
        ? this.ticks - gun.lastShot < BURST_INTERVAL
        : this.ticks < gun.nextVolley
    )
      return;
    // Finish a committed burst even if the player changes the next pattern.
    const pattern = followUp
      ? "single"
      : gun.side === BLUE
        ? this.mode
        : modes[this.rng.nextInt(0, modes.length)];
    if (followUp) gun.burstLeft--;
    else {
      gun.nextVolley = this.ticks + SINGLE_INTERVAL * roundsPerVolley[pattern];
      if (pattern === "burst") gun.burstLeft = 2;
    }
    const dir = sweep(gun, this.ticks);
    gun.lastShot = this.ticks;
    for (const k of pattern === "spread"
      ? [-0.28, -0.14, 0, 0.14, 0.28]
      : [0]) {
      this.rounds.push(
        launch(gun.side, { x: dir.x - dir.y * k, y: dir.y + dir.x * k }, gun),
      );
    }
  }
  private expandOpponent() {
    const level = this.rules.opponent;
    if (!level || this.ticks < this.nextBuild) return;
    this.nextBuild = this.ticks + FPS;
    if (this.count(RED) >= MAX_CANNONS || this.troops[RED] < BUILD_COST) return;
    const free: number[] = [];
    for (let t = 0; t < WIDTH * HEIGHT; t++)
      if (!this.placementError(RED, t)) free.push(t);
    if (free.length && this.build(RED, this.rng.randElement(free))) {
      this.nextBuild = this.ticks + [0, 22, 12, 7][level] * FPS;
    }
  }
  // Capturing an emplacement removes it. The last gun retreats so a team
  // can keep contesting territory until the score or timer ends the match.
  private regroup(old: Cannon) {
    const side = old.side;
    this.cannons.splice(this.cannons.indexOf(old), 1);
    if (this.count(side) > 0) return;
    let best = -Infinity;
    let next: Point | null = null;
    for (let t = 0; t < WIDTH * HEIGHT; t++) {
      if (this.placementError(side, t)) continue;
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
        next = { x: x + 0.5, y: y + 0.5 };
        best = score;
      }
    }
    if (next) this.addCannon(side, next);
  }
  private claim(side: Side, tile: number) {
    const old = this.map.ownerID(tile);
    this.land[old]--;
    this.land[side]++;
    this.map.setOwnerID(tile, side);
    const enemy = side === BLUE ? RED : BLUE;
    const base = this.cannons.find(
      (gun) =>
        gun.side === enemy &&
        tile === this.map.ref(Math.floor(gun.x), Math.floor(gun.y)),
    );
    if (base) this.regroup(base);
    if (this.percent(side) >= GOAL)
      this.result = { winner: side, reason: "land" };
  }
  step() {
    this.impacts.length = 0;
    if (this.result) return;
    this.ticks++;
    for (const side of [BLUE, RED] as const) {
      this.troops[side] = Math.min(
        CAPACITY,
        this.troops[side] + this.income(side) / FPS,
      );
    }
    this.expandOpponent();
    for (const gun of this.cannons) {
      if (gun.side === RED && !this.rules.opponent) continue;
      this.autoFire(gun);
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
