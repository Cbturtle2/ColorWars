import { GameMapImpl } from "../game/GameMapImpl";
import { deriveTerrain } from "../mapgen/DeriveTerrain";
import { countLandTiles, LAND_BIT } from "../mapgen/TerrainBytes";
import { PseudoRandom } from "../PseudoRandom";

export const SCALE = 3;
export const WIDTH = 31 * SCALE;
export const HEIGHT = 15 * SCALE;
export const BLUE = 1;
export const RED = 2;
export type Side = typeof BLUE | typeof RED;
export type Point = { x: number; y: number };
const middle = Math.floor(WIDTH / 2);
export const flags = [7, 22, 37].map((y) => y * WIDTH + middle);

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
export function makeIsland() {
  const terrain = new Uint8Array(WIDTH * HEIGHT);
  for (let y = 0; y < HEIGHT; y++) {
    const row = Math.floor(y / SCALE);
    const bottom = row >= coast.length;
    for (const [a, b] of coast[bottom ? 14 - row : row]) {
      const left = bottom ? WIDTH - (b + 1) * SCALE : a * SCALE;
      const end = bottom ? WIDTH - a * SCALE : (b + 1) * SCALE;
      terrain.fill(LAND_BIT, y * WIDTH + left, y * WIDTH + end);
    }
  }
  deriveTerrain(terrain, WIDTH, HEIGHT);
  const map = new GameMapImpl(WIDTH, HEIGHT, terrain, countLandTiles(terrain));
  for (let t = 0; t < terrain.length; t++) {
    if (!map.isLand(t)) continue;
    // Both teams can contest the flags from the opening volley.
    const x = map.x(t);
    if (x < middle) map.setOwnerID(t, BLUE);
    else if (x > middle) map.setOwnerID(t, RED);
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

export function launch(side: Side, direction: Point, origin: Point): Round {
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
  stopsAt?: (tile: number) => boolean,
): number | null {
  const land = (x: number, y: number) =>
    map.isValidCoord(x, y) && map.isLand(map.ref(x, y));
  while (distance > 0) {
    const { col, row, dx, dy } = shot;
    const here = map.ref(col, row);
    if (stopsAt ? stopsAt(here) : map.ownerID(here) !== shot.side) return here;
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
    if (stopsAt ? stopsAt(next) : map.ownerID(next) !== shot.side) return next;
  }
  return null;
}

export const FPS = 60;
export const kinds = ["cannon", "mortar", "starburst"] as const;
export type Kind = (typeof kinds)[number];
export const weapons = {
  cannon: { cost: 6, interval: 2 },
  mortar: { cost: 8, interval: 96 },
  starburst: { cost: 9, interval: 76 },
};
export const MORTAR_RADIUS = 6;
const THROW = 39;
export const FRAGMENTS = 36;
export const MAX_HP = 100;
const BASE_RADIUS = 2;
const DAMAGE = { pellet: 8, mortar: 35, starburst: 40 };
export const MAX_CANNONS = 6;
export const CAPACITY = 20;
export const GOAL = 80;
export const defaultRules = { seconds: 90, banks: 4, opponent: 2, income: 1 };
export type Rules = typeof defaultRules;
export type Result = { winner: Side | 0; reason: "time" | "land" };
export type Impact = Point & {
  side: Side;
  effect: "bank" | "hit" | "mortar" | "starburst" | "lost";
};
export interface Cannon extends Point {
  readonly side: Side;
  readonly kind: Kind;
  readonly tile: number;
  readonly period: number;
  readonly phase: number;
  hp: number;
  lastHit: number;
  nextVolley: number;
  lastShot: number;
}
export interface Starburst extends Round {
  source: Cannon;
}
export interface Shell {
  origin: Point;
  target: Point;
  side: Side;
  launched: number;
  lands: number;
}

// Smooth reversal at the ends of a sweep, shared by the barrel and the shots.
// The tangent half-angle formula avoids platform-dependent trigonometry.
export function sweep(gun: Cannon, tick: number): Point {
  const t = ((tick + gun.phase) % gun.period) / gun.period;
  const ramp = 1 - 4 * Math.abs(t - 0.5);
  const k = 0.55 * ramp * (1.5 - 0.5 * ramp * ramp);
  const sign = gun.side === BLUE ? 1 : -1;
  return { x: sign * (1 - k * k), y: sign * 2 * k };
}

// Fan out around all four quadrants. Each ball follows the normal grid rules.
const spray = Array.from({ length: FRAGMENTS }, (_, i) => {
  const perSide = FRAGMENTS / 4;
  const quadrant = Math.floor(i / perSide);
  const k = (i % perSide) / perSide;
  const x = 1 - k,
    y = k;
  return [
    { x, y },
    { x: -y, y: x },
    { x: -x, y: -y },
    { x: y, y: -x },
  ][quadrant];
});

export class Arena {
  readonly map = makeIsland();
  readonly land = [0, 0, 0];
  readonly troops = [0, 10, 10];
  readonly rounds: Round[] = [];
  readonly shells: Shell[] = [];
  readonly pods: Starburst[] = [];
  readonly impacts: Impact[] = [];
  readonly cannons: Cannon[] = [];
  // Only changed cells need repainting, even during a large mortar blast.
  readonly changed: number[] = [];
  private readonly rng: PseudoRandom;
  private nextBuild = 0;
  private readonly builds = [0, 0, 0];
  private nextKind: Kind = "cannon";
  ticks = 0;
  result: Result | null = null;

  constructor(
    readonly rules: Rules = { ...defaultRules },
    seed = 934,
  ) {
    this.rng = new PseudoRandom(seed);
    for (let t = 0; t < WIDTH * HEIGHT; t++)
      if (this.map.isLand(t)) this.land[this.map.ownerID(t)]++;
    this.nextBuild = [0, 90, 30, 12][rules.opponent];
  }
  get started() {
    return this.builds[BLUE] > 0;
  }
  get secondsLeft() {
    return this.rules.seconds - Math.floor(this.ticks / FPS);
  }
  percent(side: Side) {
    return (100 * this.land[side]) / this.map.numLandTiles();
  }
  income(side: Side) {
    const posts = flags.filter((t) => this.map.ownerID(t) === side).length;
    const opponent = side === BLUE ? RED : BLUE;
    const deficit = Math.max(0, this.percent(opponent) - this.percent(side));
    return (
      (1 + 0.08 * posts + Math.min(0.85, deficit * 0.04)) * this.rules.income
    );
  }
  count(side: Side) {
    return this.cannons.filter((g) => g.side === side).length;
  }
  placementError(side: Side, tile: number) {
    if (
      !this.map.isValidRef(tile) ||
      !this.map.isLand(tile) ||
      this.map.ownerID(tile) !== side
    )
      return "ownLand";
    const col = this.map.x(tile),
      row = this.map.y(tile);
    if (
      flags.some(
        (t) =>
          Math.abs(this.map.x(t) - col) <= 3 &&
          Math.abs(this.map.y(t) - row) <= 3,
      )
    )
      return "flagTile";
    const x = col + 0.5,
      y = row + 0.5;
    if (
      this.cannons.some(
        (g) => (x - g.x) * (x - g.x) + (y - g.y) * (y - g.y) < 49,
      )
    )
      return "tooClose";
    return null;
  }
  build(side: Side, tile: number, kind: Kind) {
    if (
      this.result ||
      (!this.started && side !== BLUE) ||
      this.count(side) >= MAX_CANNONS ||
      this.troops[side] < weapons[kind].cost ||
      this.placementError(side, tile)
    )
      return false;
    this.troops[side] -= weapons[kind].cost;
    const id = this.builds[side]++;
    this.cannons.push({
      x: this.map.x(tile) + 0.5,
      y: this.map.y(tile) + 0.5,
      tile,
      side,
      kind,
      period: 219 + ((id * 31) % 56),
      phase: 53 + id * 73 + (side === BLUE ? 0 : 17),
      lastShot: -FPS,
      nextVolley: this.ticks + 6,
      hp: MAX_HP,
      lastHit: -FPS,
    });
    return true;
  }
  private deployOpponent() {
    const level = this.rules.opponent;
    if (!level || this.ticks < this.nextBuild) return;
    this.nextBuild = this.ticks + 12;
    const count = this.count(RED);
    if (count >= MAX_CANNONS) return;
    const kind = count === 0 ? "cannon" : this.nextKind;
    if (this.troops[RED] < weapons[kind].cost) return;
    const row = this.rng.randElement([8, 22, 36]) + this.rng.nextInt(-3, 4);
    const col = WIDTH - this.rng.nextInt(13, kind === "mortar" ? 28 : 36);
    let best = -1,
      score = Infinity;
    for (let t = 0; t < WIDTH * HEIGHT; t++) {
      if (this.placementError(RED, t)) continue;
      const x = this.map.x(t),
        y = this.map.y(t);
      const distance = Math.abs(x - col) + Math.abs(y - row) * 2;
      if (distance < score) {
        score = distance;
        best = t;
      }
    }
    if (best < 0 || !this.build(RED, best, kind)) return;
    // Alternate steady pressure with a heavy weapon.
    this.nextKind =
      kind === "cannon"
        ? this.rng.chance(2)
          ? "starburst"
          : "mortar"
        : "cannon";
    this.nextBuild = this.ticks + [0, 9, 6, 3][level] * FPS;
  }
  // A mortar holds a fixed patch down its lane. On a short headland, bring
  // the landing point back to the last reachable piece of land.
  mortarTarget(side: Side, tile: number): Point {
    const sign = side === BLUE ? 1 : -1;
    const row = this.map.y(tile),
      col = this.map.x(tile);
    const reach = Math.max(THROW, sign * (middle - col));
    for (let d = reach; d > 0; d--) {
      const x = col + sign * d;
      if (
        this.map.isValidCoord(x, row) &&
        this.map.isLand(this.map.ref(x, row))
      )
        return { x: x + 0.5, y: row + 0.5 };
    }
    return { x: col + 0.5, y: row + 0.5 };
  }
  private fire(gun: Cannon) {
    const { kind, side } = gun;
    gun.lastShot = this.ticks;
    gun.nextVolley += weapons[kind].interval;
    if (kind === "cannon") {
      this.rounds.push(launch(side, sweep(gun, this.ticks), gun));
      return;
    }
    if (kind === "starburst") {
      // Sweep a band on the far side. Once fired a pod travels in a
      // straight line, independent of later changes to the front.
      const sign = side === BLUE ? 1 : -1;
      const far = side === BLUE ? WIDTH - 14 : 14;
      const dir = {
        x: sign * Math.max(24, sign * (far - gun.x)),
        y: HEIGHT / 2 + 12 * sweep(gun, this.ticks).y - gun.y,
      };
      this.pods.push({ ...launch(side, dir, gun), source: gun });
      return;
    }
    this.shells.push({
      origin: { x: gun.x, y: gun.y },
      target: this.mortarTarget(side, gun.tile),
      side,
      launched: this.ticks,
      lands: this.ticks + 57,
    });
  }
  private destroy(index: number) {
    const [lost] = this.cannons.splice(index, 1);
    lost.hp = 0;
    this.impacts.push({
      x: lost.x,
      y: lost.y,
      side: lost.side,
      effect: "lost",
    });
  }
  private damage(side: Side, at: Point, radius: number, amount: number) {
    for (let i = this.cannons.length - 1; i >= 0; i--) {
      const g = this.cannons[i];
      if (g.side === side) continue;
      // Distance to the edge of the weapon's square footprint.
      const dx = Math.max(0, Math.abs(at.x - g.x) - BASE_RADIUS);
      const dy = Math.max(0, Math.abs(at.y - g.y) - BASE_RADIUS);
      if (dx * dx + dy * dy > radius * radius) continue;
      g.hp -= amount;
      g.lastHit = this.ticks;
      if (g.hp <= 0) this.destroy(i);
    }
  }
  private claim(side: Side, tile: number) {
    const old = this.map.ownerID(tile);
    if (old === side) return;
    this.land[old]--;
    this.land[side]++;
    this.map.setOwnerID(tile, side);
    this.changed.push(tile);
    const index = this.cannons.findIndex((g) => g.tile === tile);
    if (index !== -1) this.destroy(index);
  }
  private landShell({ side, target }: Shell) {
    const col = Math.floor(target.x),
      row = Math.floor(target.y);
    this.impacts.push({ ...target, side, effect: "mortar" });
    this.damage(side, target, MORTAR_RADIUS, DAMAGE.mortar);
    const r = MORTAR_RADIUS;
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y > r * r || !this.map.isValidCoord(col + x, row + y))
          continue;
        const t = this.map.ref(col + x, row + y);
        if (this.map.isLand(t)) this.claim(side, t);
      }
  }
  private flyPod(pod: Starburst) {
    const contact = (t: number) =>
      this.cannons.find(
        (g) =>
          g !== pod.source &&
          Math.abs(g.x - this.map.x(t) - 0.5) <= BASE_RADIUS &&
          Math.abs(g.y - this.map.y(t) - 0.5) <= BASE_RADIUS,
      );
    // Zero banks stops at the first wet face, including the outer map edge.
    const t = travel(
      this.map,
      pod,
      64 / FPS,
      0,
      undefined,
      (tile) => !!contact(tile),
    );
    if (t === null) return true;
    const hit = t === EXPIRED ? undefined : contact(t);
    const at = { x: pod.col + 0.5, y: pod.row + 0.5 };
    this.impacts.push({
      x: pod.x,
      y: pod.y,
      side: pod.side,
      effect: "starburst",
    });
    this.damage(pod.side, at, 1, DAMAGE.starburst);
    for (const dir of spray) {
      let origin = at;
      if (hit) {
        // Eject the balls just outside the casing so a direct hit does
        // one round of damage, rather than spawning 36 shots inside it.
        const k =
          (BASE_RADIUS + 1) / Math.max(Math.abs(dir.x), Math.abs(dir.y));
        const x = hit.x + Math.round(dir.x * k),
          y = hit.y + Math.round(dir.y * k);
        const col = Math.floor(x),
          row = Math.floor(y);
        if (
          this.map.isValidCoord(col, row) &&
          this.map.isLand(this.map.ref(col, row))
        )
          origin = { x, y };
      }
      this.rounds.push(launch(pod.side, dir, origin));
    }
    return false;
  }
  step() {
    this.impacts.length = 0;
    this.changed.length = 0;
    if (!this.started || this.result) return;
    this.ticks++;
    for (const side of [BLUE, RED] as const)
      this.troops[side] = Math.min(
        CAPACITY,
        this.troops[side] + this.income(side) / FPS,
      );
    this.deployOpponent();
    for (const gun of this.cannons)
      if (this.ticks >= gun.nextVolley) this.fire(gun);
    // Compact in place so a dense stream keeps its launch order.
    let active = 0;
    for (const shot of this.rounds) {
      const tile = travel(this.map, shot, 48 / FPS, this.rules.banks, (at) => {
        this.impacts.push({ ...at, side: shot.side, effect: "bank" });
      });
      if (tile === null) this.rounds[active++] = shot;
      else if (tile !== EXPIRED) {
        this.claim(shot.side, tile);
        const at = { x: this.map.x(tile) + 0.5, y: this.map.y(tile) + 0.5 };
        this.damage(shot.side, at, 0, DAMAGE.pellet);
        this.impacts.push({ ...at, side: shot.side, effect: "hit" });
      }
    }
    this.rounds.length = active;
    for (let i = 0; i < this.pods.length;) {
      if (this.flyPod(this.pods[i])) i++;
      else this.pods.splice(i, 1);
    }
    for (let i = 0; i < this.shells.length;) {
      if (this.shells[i].lands > this.ticks) i++;
      else this.landShell(this.shells.splice(i, 1)[0]);
    }
    const blue = this.land[BLUE],
      red = this.land[RED];
    const winner = blue === red ? 0 : blue > red ? BLUE : RED;
    if (winner && this.percent(winner) >= GOAL)
      this.result = { winner, reason: "land" };
    else if (this.secondsLeft <= 0) this.result = { winner, reason: "time" };
  }
}
