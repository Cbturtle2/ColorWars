import { atan2 } from "../DetMath";
import { GameMapImpl } from "../game/GameMapImpl";
import { deriveTerrain } from "../mapgen/DeriveTerrain";
import { countLandTiles, LAND_BIT } from "../mapgen/TerrainBytes";
import { PseudoRandom } from "../PseudoRandom";

export const SCALE = 3;
const baseCols = 31;
const baseRows = 15;
export const BLUE = 1;
export const RED = 2;
const sides = [BLUE, RED, 3, 4, 5, 6, 7, 8] as const;
export type Side = (typeof sides)[number];
export type Point = { x: number; y: number };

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
function makeTerrain(players: number) {
  if (!Number.isInteger(players) || players < 2 || players > sides.length)
    throw new RangeError("Expected 2–8 players");
  const factor = Math.sqrt(players / 2);
  const cols = Math.round(baseCols * factor);
  const rows = Math.round(baseRows * factor);
  const width = cols * SCALE;
  const height = rows * SCALE;
  const terrain = new Uint8Array(width * height);
  const edge = (x: number) => Math.round((x * cols) / baseCols) * SCALE;
  for (let row = 0; row < rows; row++) {
    const mirror = rows - 1 - row;
    const band = Math.floor(((Math.min(row, mirror) + 0.5) * baseRows) / rows);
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

export function islandLandTiles(players: number) {
  return makeTerrain(players).land;
}

export function makeIsland(players = 2) {
  const { terrain, width, height, land } = makeTerrain(players);
  deriveTerrain(terrain, width, height);
  const map = new GameMapImpl(width, height, terrain, land);
  const middle = (width - 1) / 2;
  if (players === 2) {
    for (let t = 0; t < terrain.length; t++) {
      if (!map.isLand(t)) continue;
      const x = map.x(t);
      if (x !== middle) map.setOwnerID(t, x < middle ? BLUE : RED);
    }
    return map;
  }

  // Sort land around the irregular coast to give each player an equal
  // territory. Leave any indivisible remainder neutral at the center.
  const cells = [];
  for (let t = 0; t < terrain.length; t++) {
    if (!map.isLand(t)) continue;
    const dx = map.x(t) - middle,
      dy = map.y(t) - (height - 1) / 2;
    cells.push({ tile: t, radius: dx * dx + dy * dy, angle: atan2(-dy, -dx) });
  }
  cells.sort((a, b) => a.radius - b.radius);
  cells.splice(0, cells.length % players);
  const share = cells.length / players;
  cells.sort((a, b) => a.angle - b.angle);
  const west = cells.findIndex((cell) => cell.angle >= 0);
  for (let i = 0; i < cells.length; i++) {
    const index =
      (i - west + Math.floor(share / 2) + cells.length) % cells.length;
    map.setOwnerID(cells[i].tile, 1 + Math.floor(index / share));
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
export const defaultRules = {
  players: 2,
  seconds: 90,
  banks: 4,
  opponent: 2,
  income: 1,
};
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
  readonly forward: Point;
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
  const { x, y } = gun.forward;
  return { x: x * (1 - k * k) - y * 2 * k, y: y * (1 - k * k) + x * 2 * k };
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

export interface TileChange {
  tile: number;
  from: number;
  to: Side;
}
type Opponent = { side: Side; nextBuild: number; nextKind: Kind; home: Point };

export class Arena {
  readonly map: GameMapImpl;
  readonly tileCount: number;
  private readonly center: Point;
  readonly players: readonly Side[];
  readonly land: number[];
  readonly troops: number[];
  readonly rounds: Round[] = [];
  readonly shells: Shell[] = [];
  readonly pods: Starburst[] = [];
  readonly impacts: Impact[] = [];
  readonly cannons: Cannon[] = [];
  // Only changed cells need repainting, even during a large mortar blast.
  readonly changed: TileChange[] = [];
  private readonly rng: PseudoRandom;
  private readonly opponents: Opponent[] = [];
  private readonly builds: number[];
  ticks = 0;
  result: Result | null = null;

  constructor(
    readonly rules: Rules = { ...defaultRules },
    seed = 934,
  ) {
    this.rng = new PseudoRandom(seed);
    this.map = makeIsland(rules.players);
    this.tileCount = this.map.width() * this.map.height();
    this.center = { x: this.map.width() / 2, y: this.map.height() / 2 };
    this.players = sides.slice(0, rules.players);
    this.land = new Array<number>(rules.players + 1).fill(0);
    this.troops = [0, ...this.players.map(() => 10)];
    this.builds = this.land.slice();
    const sums = this.land.map(() => ({ x: 0, y: 0 }));
    for (let t = 0; t < this.tileCount; t++) {
      if (!this.map.isLand(t)) continue;
      const owner = this.map.ownerID(t);
      this.land[owner]++;
      sums[owner].x += this.map.x(t);
      sums[owner].y += this.map.y(t);
    }
    if (rules.opponent)
      for (const side of this.players.slice(1)) {
        this.opponents.push({
          side,
          nextBuild: [0, 90, 30, 12][rules.opponent] + (side - 2) * 3,
          nextKind: "cannon",
          home: {
            x: Math.round(sums[side].x / this.land[side]),
            y: Math.round(sums[side].y / this.land[side]),
          },
        });
      }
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
    let top = 0;
    for (const id of this.players) top = Math.max(top, this.land[id]);
    const deficit = (100 * (top - this.land[side])) / this.map.numLandTiles();
    return (1 + Math.min(0.85, deficit * 0.04)) * this.rules.income;
  }
  leader(): Side | 0 {
    let best = 0,
      leader: Side | 0 = 0;
    for (const side of this.players) {
      if (this.land[side] > best) {
        best = this.land[side];
        leader = side;
      } else if (this.land[side] === best) leader = 0;
    }
    return leader;
  }
  count(side: Side) {
    return this.cannons.filter((g) => g.side === side).length;
  }
  placementError(side: Side, tile: number) {
    if (
      !this.players.includes(side) ||
      !this.map.isValidRef(tile) ||
      !this.map.isLand(tile) ||
      this.map.ownerID(tile) !== side
    )
      return "ownLand";
    const col = this.map.x(tile),
      row = this.map.y(tile);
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
  weaponError(side: Side, kind: Kind) {
    if (this.count(side) >= MAX_CANNONS) return "limit";
    if (this.troops[side] < weapons[kind].cost) return "low";
    return null;
  }
  build(side: Side, tile: number, kind: Kind) {
    if (
      this.result ||
      !this.players.includes(side) ||
      (!this.started && side !== BLUE) ||
      this.weaponError(side, kind) ||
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
      forward: this.forward(side, tile),
      period: 219 + ((id * 31) % 56),
      phase: 53 + id * 73 + (side - 1) * 17,
      lastShot: -FPS,
      nextVolley: this.ticks + 6,
      hp: MAX_HP,
      lastHit: -FPS,
    });
    return true;
  }
  private deployOpponent(bot: Opponent) {
    const { side, home } = bot;
    if (this.ticks < bot.nextBuild) return;
    bot.nextBuild = this.ticks + 12;
    const count = this.count(side);
    if (count >= MAX_CANNONS || this.land[side] === 0) return;
    const kind = count === 0 ? "cannon" : bot.nextKind;
    if (this.troops[side] < weapons[kind].cost) return;
    const duel = this.players.length === 2;
    const row = duel
      ? this.rng.randElement([8, 22, 36]) + this.rng.nextInt(-3, 4)
      : home.y + this.rng.nextInt(-10, 11);
    const col = duel
      ? this.map.width() - this.rng.nextInt(13, kind === "mortar" ? 28 : 36)
      : home.x + this.rng.nextInt(-14, 15);
    let best = -1,
      score = Infinity;
    for (let t = 0; t < this.tileCount; t++) {
      const distance =
        Math.abs(this.map.x(t) - col) + Math.abs(this.map.y(t) - row) * 2;
      if (distance >= score || this.placementError(side, t)) continue;
      score = distance;
      best = t;
    }
    if (best < 0 || !this.build(side, best, kind)) return;
    bot.nextKind =
      kind === "cannon"
        ? this.rng.chance(2)
          ? "starburst"
          : "mortar"
        : "cannon";
    bot.nextBuild = this.ticks + [0, 9, 6, 3][this.rules.opponent] * FPS;
  }
  // In the free-for-all, sweep across the island from the actual build
  // site. A weapon built right on the center faces away from its home.
  forward(side: Side, tile: number): Point {
    if (this.players.length === 2) return { x: side === BLUE ? 1 : -1, y: 0 };
    let x = this.center.x - (this.map.x(tile) + 0.5),
      y = this.center.y - (this.map.y(tile) + 0.5);
    if (x === 0 && y === 0) {
      const home = this.opponents.find((bot) => bot.side === side)?.home;
      x = home ? this.center.x - (home.x + 0.5) : 1;
      y = home ? this.center.y - (home.y + 0.5) : 0;
    }
    const len = Math.sqrt(x * x + y * y);
    return { x: x / len, y: y / len };
  }
  // A mortar holds a fixed patch down its lane. On a short headland, bring
  // the landing point back to the last reachable piece of land.
  mortarTarget(side: Side, tile: number): Point {
    const dir = this.forward(side, tile);
    const col = this.map.x(tile),
      startRow = this.map.y(tile);
    const distance =
      (this.center.x - (col + 0.5)) * dir.x +
      (this.center.y - (startRow + 0.5)) * dir.y;
    const reach =
      this.players.length === 2
        ? Math.max(THROW, distance)
        : Math.round(distance + 10);
    for (let d = reach; d > 0; d--) {
      const x = col + Math.round(dir.x * d),
        row = startRow + Math.round(dir.y * d);
      if (
        this.map.isValidCoord(x, row) &&
        this.map.isLand(this.map.ref(x, row))
      )
        return { x: x + 0.5, y: row + 0.5 };
    }
    return { x: col + 0.5, y: startRow + 0.5 };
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
      const { x, y } = gun.forward;
      const arc = sweep(gun, this.ticks);
      const across = x * arc.y - y * arc.x;
      const dir =
        this.players.length === 2
          ? {
              x:
                x *
                Math.max(
                  24,
                  x * ((side === BLUE ? this.map.width() - 14 : 14) - gun.x),
                ),
              y: this.center.y + 12 * arc.y - gun.y,
            }
          : { x: x - 0.24 * y * across, y: y + 0.24 * x * across };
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
    this.changed.push({ tile, from: old, to: side });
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
    for (const side of this.players)
      this.troops[side] = Math.min(
        CAPACITY,
        this.troops[side] + this.income(side) / FPS,
      );
    for (const bot of this.opponents) this.deployOpponent(bot);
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
    const winner = this.leader();
    if (winner && this.percent(winner) >= GOAL)
      this.result = { winner, reason: "land" };
    else if (this.secondsLeft <= 0) this.result = { winner, reason: "time" };
  }
}
