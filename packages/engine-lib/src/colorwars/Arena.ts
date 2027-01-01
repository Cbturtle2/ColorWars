import { atan2 } from "../DetMath";
import { GameMapImpl } from "../game/GameMapImpl";
import { deriveTerrain } from "../mapgen/DeriveTerrain";
import { countLandTiles, LAND_BIT } from "../mapgen/TerrainBytes";
import { PseudoRandom } from "../PseudoRandom";
import {
  EXPIRED,
  launch,
  travel,
  front,
  turn,
  direction,
  type Round,
} from "./Ballistics";
import {
  advanceTroop,
  spawnTroops,
  SWARM_SIZE,
  speed,
  troopRadius,
  type Troop,
} from "./Troops";
export { EXPIRED, launch, travel, type Round } from "./Ballistics";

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

export const FPS = 60;
export const structureKinds = [
  "cannon",
  "mortar",
  "starburst",
  "recruiter",
  "barracks",
] as const;
export const troopKinds = ["runner", "bulldozer", "swarm"] as const;
export const kinds = [...structureKinds, ...troopKinds] as const;
export type Kind = (typeof kinds)[number];
export type TroopKind = (typeof troopKinds)[number];
export type StructureKind = Exclude<Kind, TroopKind>;
export function isTroop(kind: Kind): kind is TroopKind {
  return kind === "runner" || kind === "bulldozer" || kind === "swarm";
}
export const weapons = {
  cannon: { cost: 6, interval: 2 },
  mortar: { cost: 8, interval: 96 },
  starburst: { cost: 9, interval: 76 },
  runner: { cost: 2 },
  bulldozer: { cost: 6 },
  swarm: { cost: 5 },
  recruiter: { cost: 7, interval: 0 },
  barracks: { cost: 10, interval: 2 * FPS },
};
export const MAX_TROOPS = 36;
export const MORTAR_START = 2;
export const MORTAR_RADIUS = 8;
export const FRAGMENTS = 36;
export const MAX_HP = 100;
const BASE_RADIUS = 2;
const DAMAGE = { pellet: 8, mortar: 35, starburst: 40 };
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
  effect: "bank" | "hit" | "mortar" | "starburst" | "lost" | "spawn";
  radius?: number;
};
export interface Cannon extends Point {
  readonly side: Side;
  readonly kind: StructureKind;
  readonly tile: number;
  forward: Point;
  heading: Point;
  spread: number;
  target: Point;
  radius: number;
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
  source: Cannon;
  radius: number;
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
  const k = gun.spread * ramp * (1.5 - 0.5 * ramp * ramp);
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
  readonly players: readonly Side[];
  readonly land: number[];
  readonly troops: number[];
  readonly rounds: Round[] = [];
  readonly shells: Shell[] = [];
  readonly pods: Starburst[] = [];
  readonly units: Troop[] = [];
  readonly impacts: Impact[] = [];
  readonly cannons: Cannon[] = [];
  // Only changed cells need repainting, even during a large mortar blast.
  readonly changed: TileChange[] = [];
  private readonly rng: PseudoRandom;
  private readonly opponents: Opponent[] = [];
  private readonly builds: number[];
  private readonly incoming: Set<number>[];
  private readonly frontier: Set<number>[];
  private readonly neighbors: number[] = [];
  private readonly adjacentTiles: number[] = [];
  private plannedAt = -1;
  private readonly footprints: (Cannon | undefined)[];
  ticks = 0;
  result: Result | null = null;

  constructor(
    readonly rules: Rules = { ...defaultRules },
    seed = 934,
  ) {
    this.rng = new PseudoRandom(seed);
    this.map = makeIsland(rules.players);
    this.tileCount = this.map.width() * this.map.height();
    this.footprints = new Array(this.tileCount);
    this.players = sides.slice(0, rules.players);
    this.land = new Array<number>(rules.players + 1).fill(0);
    this.troops = [0, ...this.players.map(() => 10)];
    this.builds = this.land.slice();
    this.incoming = this.land.map(() => new Set<number>());
    this.frontier = this.land.map(() => new Set<number>());
    const sums = this.land.map(() => ({ x: 0, y: 0 }));
    for (let t = 0; t < this.tileCount; t++) {
      if (!this.map.isLand(t)) continue;
      const owner = this.map.ownerID(t);
      this.land[owner]++;
      if (owner) this.refreshBorder(t, owner);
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
    let bonus = 0;
    for (const g of this.cannons)
      if (g.side === side && g.kind === "recruiter") bonus += 0.5;
    return (1 + bonus + Math.min(0.85, deficit * 0.04)) * this.rules.income;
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
  unitCount(side: Side) {
    return this.units.filter((u) => u.side === side).length;
  }
  placementError(side: Side, tile: number, kind: Kind = "cannon") {
    if (
      !this.players.includes(side) ||
      !this.map.isValidRef(tile) ||
      !this.map.isLand(tile) ||
      this.map.ownerID(tile) !== side
    )
      return "ownLand";
    if (isTroop(kind)) return null;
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
    if (isTroop(kind)) {
      if (
        this.unitCount(side) + (kind === "swarm" ? SWARM_SIZE : 1) >
        MAX_TROOPS
      )
        return "troopLimit";
    }
    if (this.troops[side] < weapons[kind].cost) return "low";
    return null;
  }
  build(side: Side, tile: number, kind: Kind) {
    if (
      this.result ||
      !this.players.includes(side) ||
      (!this.started && side !== BLUE) ||
      this.weaponError(side, kind) ||
      this.placementError(side, tile, kind)
    )
      return false;
    this.troops[side] -= weapons[kind].cost;
    const id = this.builds[side]++;
    const at = this.position(tile);
    if (isTroop(kind)) {
      this.deployUnits(kind, side, at);
      return true;
    }
    const { forward, spread } = this.aim(side, at, kind);
    const gun: Cannon = {
      ...at,
      tile,
      side,
      kind,
      forward,
      heading: forward,
      spread,
      target: kind === "mortar" ? this.mortarTarget(side, tile) : at,
      radius: MORTAR_START,
      period: 219 + ((id * 31) % 56),
      phase: 53 + id * 73 + (side - 1) * 17,
      lastShot: -FPS,
      nextVolley:
        this.ticks + (kind === "barracks" ? weapons.barracks.interval : 6),
      hp: MAX_HP,
      lastHit: -FPS,
    };
    this.cannons.push(gun);
    this.indexFootprint(gun);
    return true;
  }
  private position(tile: number) {
    return { x: this.map.x(tile) + 0.5, y: this.map.y(tile) + 0.5 };
  }
  private deployUnits(kind: TroopKind, side: Side, at: Point) {
    this.units.push(...spawnTroops(kind, side, at, front(this.map, side, at)));
    this.impacts.push({ x: at.x, y: at.y, side, effect: "spawn" });
  }
  private deployOpponent(bot: Opponent) {
    const { side, home } = bot;
    if (this.ticks < bot.nextBuild) return;
    bot.nextBuild = this.ticks + 12;
    if (this.land[side] === 0) return;
    let kind: Kind = this.count(side) === 0 ? "cannon" : bot.nextKind;
    if (this.weaponError(side, kind)) return;
    const duel = this.players.length === 2;
    const row = duel
      ? this.rng.randElement([8, 22, 36]) + this.rng.nextInt(-3, 4)
      : home.y + this.rng.nextInt(-10, 11);
    const col = duel
      ? this.map.width() - this.rng.nextInt(13, kind === "mortar" ? 28 : 36)
      : home.x + this.rng.nextInt(-14, 15);
    let best = -1,
      score = Infinity,
      fallback = -1;
    for (let t = 0; t < this.tileCount; t++) {
      if (this.map.ownerID(t) !== side) continue;
      const distance =
        Math.abs(this.map.x(t) - col) + Math.abs(this.map.y(t) - row) * 2;
      if (distance >= score) continue;
      if (this.placementError(side, t, kind)) {
        if (fallback < 0) fallback = t;
        continue;
      }
      score = distance;
      best = t;
    }
    // A crowded island may have no space between structures. Send troops
    // from a friendly tile until a build site opens up.
    if (best < 0) {
      best = fallback;
      kind = this.rng.randElement([...troopKinds]);
    }
    if (best < 0 || !this.build(side, best, kind)) return;
    bot.nextKind =
      kind === "cannon" ? this.rng.randElement([...kinds]) : "cannon";
    bot.nextBuild = this.ticks + [0, 9, 6, 3][this.rules.opponent] * FPS;
  }
  // Seven-tile spacing keeps footprints disjoint. A direct lookup saves
  // scanning every structure for every tile along a Starburst's path.
  private indexFootprint(gun: Cannon) {
    const col = this.map.x(gun.tile),
      row = this.map.y(gun.tile);
    for (let y = row - BASE_RADIUS; y <= row + BASE_RADIUS; y++)
      for (let x = col - BASE_RADIUS; x <= col + BASE_RADIUS; x++)
        if (this.map.isValidCoord(x, y))
          this.footprints[this.map.ref(x, y)] = gun.hp > 0 ? gun : undefined;
  }
  // Ground, troops and towers compete on distance. A tower can win a
  // tie at its casing, but never override closer contested ground.
  private nearest(
    side: Side,
    at: Point,
    kind: Kind,
    prefer?: Point,
    incoming?: ReadonlySet<number>,
  ): Point | Cannon | Troop {
    const blocked = (tile: number) => {
      if (kind !== "starburst") return false;
      const gun = this.footprints[tile];
      return gun?.side === side && (gun.x !== at.x || gun.y !== at.y);
    };
    const clear = (point: Point) => {
      if (kind === "mortar") return true;
      const x = point.x - at.x,
        y = point.y - at.y;
      const distance = Math.sqrt(x * x + y * y);
      if (!distance) return true;
      const probe = launch(side, { x, y }, at);
      if (incoming?.size) {
        // A tile behind a booked tile does not give us a second shot.
        // The round would stop at the first one on the way there.
        const hit = travel(this.map, probe, distance, 0);
        return hit === null || (hit !== EXPIRED && !incoming.has(hit));
      }
      return travel(this.map, probe, distance, 0, undefined, blocked) === null;
    };
    const ground = front(
      this.map,
      side,
      at,
      prefer,
      clear,
      incoming?.size ? { frontier: this.frontier[side], incoming } : undefined,
    );
    let nearest: Point | Cannon | Troop = ground;
    let best = (ground.x - at.x) ** 2 + (ground.y - at.y) ** 2;
    for (const gun of this.cannons) {
      if (gun.side === side || gun.hp <= 0) continue;
      const distance = this.baseDistanceSquared(gun, at);
      if (distance > best || !clear(gun)) continue;
      nearest = gun;
      best = distance;
    }
    // Starburst travels through mobile troops without detonating.
    if (kind !== "starburst")
      for (const unit of this.units) {
        if (unit.side === side || unit.hp <= 0) continue;
        const dx = unit.x - at.x,
          dy = unit.y - at.y;
        const distance =
          Math.max(0, Math.sqrt(dx * dx + dy * dy) - troopRadius[unit.kind]) **
          2;
        if (distance >= best || !clear(unit)) continue;
        nearest = unit;
        best = distance;
      }
    return nearest;
  }
  private baseDistanceSquared(gun: Cannon, at: Point) {
    const dx = Math.max(0, Math.abs(at.x - gun.x) - BASE_RADIUS);
    const dy = Math.max(0, Math.abs(at.y - gun.y) - BASE_RADIUS);
    return dx * dx + dy * dy;
  }
  private aim(
    side: Side,
    at: Point,
    kind: Kind,
    prefer?: Point,
    incoming?: ReadonlySet<number>,
  ) {
    if (kind === "recruiter" || kind === "barracks")
      return { forward: { x: 1, y: 0 }, spread: 0 };
    if (isTroop(kind))
      return { forward: direction(at, front(this.map, side, at)), spread: 0 };
    const enemy = this.nearest(side, at, kind, prefer, incoming);
    if (enemy === at && prefer) return { forward: prefer, spread: 0 };
    let goal: Point = enemy;
    if ("dx" in enemy) {
      // Lead only a short distance. A runner can change course at the
      // water, and the front may move again before the next burst.
      const x = enemy.x - at.x,
        y = enemy.y - at.y;
      const ahead =
        Math.min(18, Math.sqrt(x * x + y * y) / 0.8) * speed[enemy.kind];
      const lead = {
        x: enemy.x + enemy.dx * ahead,
        y: enemy.y + enemy.dy * ahead,
      };
      const col = Math.floor(lead.x),
        row = Math.floor(lead.y);
      if (
        this.map.isValidCoord(col, row) &&
        this.map.isLand(this.map.ref(col, row)) &&
        (!incoming?.size ||
          !incoming.has(
            this.predictedHit(launch(side, direction(at, lead), at)),
          ))
      )
        goal = lead;
    }
    // Keep the sweep within one tile when reclaiming small pockets.
    const x = goal.x - at.x,
      y = goal.y - at.y;
    const range = Math.max(1, Math.sqrt(x * x + y * y));
    const spread = Math.min(0.2, ("tile" in enemy ? 0.75 : 0.2) / range);
    return { forward: direction(at, goal), spread };
  }

  forward(side: Side, tile: number, kind: Kind = "cannon"): Point {
    return this.aim(side, this.position(tile), kind).forward;
  }

  mortarTarget(side: Side, tile: number): Point {
    const target = this.nearest(side, this.position(tile), "mortar");
    // Snapshot the tile. A shell already in flight keeps its landing spot.
    return { x: Math.floor(target.x) + 0.5, y: Math.floor(target.y) + 0.5 };
  }
  private predictedHit(shot: Round): number {
    // Trace a copy using the same collisions and remaining bounce budget
    // as the live ball. Nothing in this probe changes the simulation.
    return travel(this.map, { ...shot }, Infinity, this.rules.banks) ?? EXPIRED;
  }
  private reservations(side: Side) {
    if (this.plannedAt !== this.ticks) {
      // Recheck in-flight balls once per firing tick. Fronts can change
      // during flight and Starburst fragments can enter a cannon's path.
      this.plannedAt = this.ticks;
      for (const tiles of this.incoming) tiles.clear();
      for (const shot of this.rounds) {
        const tile = this.predictedHit(shot);
        if (tile !== EXPIRED) this.incoming[shot.side].add(tile);
      }
    }
    return this.incoming[side];
  }
  private fireCannon(gun: Cannon) {
    // Finish a large turn before acquiring a fresh target. Nearby tile
    // changes can be followed at full firing speed.
    if (
      gun.forward.x * gun.heading.x + gun.forward.y * gun.heading.y <
      0.9987
    ) {
      gun.forward = turn(gun.forward, gun.heading);
      return;
    }
    const incoming = this.reservations(gun.side);
    const aim = this.aim(gun.side, gun, "cannon", gun.forward, incoming);
    gun.heading = aim.forward;
    gun.spread = aim.spread;
    if (
      gun.lastShot >= 0 &&
      gun.forward.x * gun.heading.x + gun.forward.y * gun.heading.y < 0.67
    ) {
      gun.forward = turn(gun.forward, gun.heading);
      return;
    }
    gun.forward = gun.heading;
    // Keep the small barrel sweep only if it lands on the chosen tile.
    // Along a diagonal, even a slight offset can clip the wrong corner.
    const direct = launch(gun.side, gun.forward, gun);
    const hit = this.predictedHit(direct);
    if (hit === EXPIRED || incoming.has(hit)) return;
    const swept = launch(gun.side, sweep(gun, this.ticks), gun);
    if (this.predictedHit(swept) !== hit) gun.spread = 0;
    incoming.add(hit);
    this.rounds.push(gun.spread ? swept : direct);
    gun.lastShot = this.ticks;
    gun.nextVolley = this.ticks + weapons.cannon.interval;
  }
  private updateGun(gun: Cannon) {
    const { kind, side } = gun;
    if (!weapons[kind].interval || this.ticks < gun.nextVolley) return;
    if (kind === "cannon") {
      this.fireCannon(gun);
      return;
    }
    gun.lastShot = this.ticks;
    gun.nextVolley += weapons[kind].interval;
    if (kind === "barracks") {
      if (this.unitCount(side) < MAX_TROOPS)
        this.deployUnits("runner", side, gun);
      return;
    }
    if (kind === "starburst") {
      gun.forward = this.aim(side, gun, kind, gun.forward).forward;
      this.pods.push({ ...launch(side, gun.forward, gun), source: gun });
      return;
    }
    gun.target = this.mortarTarget(side, gun.tile);
    this.shells.push({
      source: gun,
      origin: { x: gun.x, y: gun.y },
      target: gun.target,
      radius: gun.radius,
      side,
      launched: this.ticks,
      lands: this.ticks + 57,
    });
  }
  private destroy(index: number) {
    const [lost] = this.cannons.splice(index, 1);
    lost.hp = 0;
    this.indexFootprint(lost);
    this.impacts.push({
      x: lost.x,
      y: lost.y,
      side: lost.side,
      effect: "lost",
    });
  }
  private damage(side: Side, at: Point, radius: number, amount: number) {
    for (const unit of this.units) {
      if (unit.side === side) continue;
      const dx = at.x - unit.x,
        dy = at.y - unit.y;
      const r = radius + troopRadius[unit.kind];
      if (dx * dx + dy * dy <= r * r) unit.hp -= amount;
    }
    for (let i = this.cannons.length - 1; i >= 0; i--) {
      const g = this.cannons[i];
      if (g.side === side) continue;
      if (this.baseDistanceSquared(g, at) > radius * radius) continue;
      g.hp -= amount;
      g.lastHit = this.ticks;
      if (g.hp <= 0) this.destroy(i);
    }
  }
  // Only the first non-friendly tile in a pellet's path can be hit.
  // Keep each team's candidate set up to date as the boundary moves.
  private refreshBorder(tile: number, owner: number, old = 0) {
    const n = this.map.neighbors8(tile, this.neighbors);
    this.frontier[owner].delete(tile);
    for (let i = 0; i < n; i++) {
      const next = this.neighbors[i];
      if (!this.map.isLand(next)) continue;
      const adjacent = this.map.ownerID(next);
      if (adjacent !== owner) this.frontier[owner].add(next);
      if (old && adjacent === old) this.frontier[old].add(tile);
      if (old && adjacent !== old && this.frontier[old].has(next)) {
        // The lost tile could have been this cell's last friendly neighbor.
        const count = this.map.neighbors8(next, this.adjacentTiles);
        let j = 0;
        while (j < count && this.map.ownerID(this.adjacentTiles[j]) !== old)
          j++;
        if (j === count) this.frontier[old].delete(next);
      }
    }
  }
  private claim(side: Side, tile: number) {
    const old = this.map.ownerID(tile);
    if (old === side) return;
    this.land[old]--;
    this.land[side]++;
    this.map.setOwnerID(tile, side);
    this.refreshBorder(tile, side, old);
    this.changed.push({ tile, from: old, to: side });
    const gun = this.footprints[tile];
    if (gun?.tile === tile) this.destroy(this.cannons.indexOf(gun));
  }
  private paintArea(side: Side, target: Point, r: number) {
    const col = Math.floor(target.x),
      row = Math.floor(target.y);
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y > r * r || !this.map.isValidCoord(col + x, row + y))
          continue;
        const t = this.map.ref(col + x, row + y);
        if (this.map.isLand(t)) this.claim(side, t);
      }
  }

  private landShell({ side, target, source, radius }: Shell) {
    this.impacts.push({ ...target, side, radius, effect: "mortar" });
    this.damage(side, target, radius, DAMAGE.mortar);
    this.paintArea(side, target, radius);
    if (source.hp > 0) {
      source.radius = radius < MORTAR_RADIUS ? radius + 1 : MORTAR_START;
      source.target = this.mortarTarget(side, source.tile);
    }
  }

  private flyPod(pod: Starburst) {
    const contact = (t: number) => {
      const gun = this.footprints[t];
      return gun === pod.source ? undefined : gun;
    };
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
  private flyRounds() {
    let active = 0;
    for (const shot of this.rounds) {
      const side = shot.side;
      const tile = travel(this.map, shot, 48 / FPS, this.rules.banks, (at) => {
        this.impacts.push({ ...at, side, effect: "bank" });
      });
      if (tile === null) {
        this.rounds[active++] = shot;
      } else if (tile !== EXPIRED) {
        const at = this.position(tile);
        const guard = this.units.find(
          (u) =>
            u.kind === "bulldozer" &&
            u.hp > 0 &&
            u.side !== side &&
            (u.x - at.x) ** 2 + (u.y - at.y) ** 2 <= troopRadius.bulldozer ** 2,
        );
        if (!guard) this.claim(side, tile);
        this.damage(side, at, 0, DAMAGE.pellet);
        this.impacts.push({ ...at, side, effect: "hit" });
      }
    }
    this.rounds.length = active;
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
    for (const gun of this.cannons) this.updateGun(gun);
    this.flyRounds();
    for (let i = 0; i < this.pods.length;) {
      if (this.flyPod(this.pods[i])) i++;
      else this.pods.splice(i, 1);
    }
    for (let i = 0; i < this.shells.length;) {
      if (this.shells[i].lands > this.ticks) i++;
      else this.landShell(this.shells.splice(i, 1)[0]);
    }
    let active = 0;
    const claim = (side: Side, tile: number) => this.claim(side, tile);
    for (const unit of this.units)
      if (unit.hp > 0 && advanceTroop(unit, this.map, claim))
        this.units[active++] = unit;
    this.units.length = active;
    const winner = this.leader();
    if (winner && this.percent(winner) >= GOAL)
      this.result = { winner, reason: "land" };
    else if (this.secondsLeft <= 0) this.result = { winner, reason: "time" };
  }
}
