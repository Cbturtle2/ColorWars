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
export const weaponKinds = [
  "cannon",
  "mortar",
  "starburst",
  "pinball",
  "prism",
  "thunderbolt",
  "roller",
] as const;
export const troopKinds = ["runner", "bulldozer", "swarm"] as const;
export const buildingKinds = ["recruiter", "barracks"] as const;
export const kinds = [...weaponKinds, ...troopKinds, ...buildingKinds] as const;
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
  pinball: { cost: 7, interval: 4 },
  prism: { cost: 4, interval: 0 },
  thunderbolt: { cost: 10, interval: 240 },
  roller: { cost: 9, interval: 180 },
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
  effect:
    | "bank"
    | "hit"
    | "mortar"
    | "starburst"
    | "lost"
    | "prism"
    | "thunderbolt"
    | "spawn"
    | "split";
  radius?: number;
  origin?: Point;
};
export interface Cannon extends Point {
  readonly side: Side;
  readonly kind: StructureKind;
  readonly tile: number;
  forward: Point;
  heading: Point;
  spread: number;
  disabledUntil: number;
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
export interface Roller extends Round {
  remaining: number | null;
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
  readonly rollers: Roller[] = [];
  readonly units: Troop[] = [];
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
    let bonus = 0;
    for (const g of this.cannons)
      if (
        g.side === side &&
        g.kind === "recruiter" &&
        g.disabledUntil <= this.ticks
      )
        bonus += 0.5;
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
    } else if (this.count(side) >= MAX_CANNONS) return "limit";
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
    this.cannons.push({
      ...at,
      tile,
      side,
      kind,
      forward,
      heading: forward,
      spread,
      disabledUntil: 0,
      target: kind === "mortar" ? this.mortarTarget(side, tile) : at,
      radius: MORTAR_START,
      period: 219 + ((id * 31) % 56),
      phase: 53 + id * 73 + (side - 1) * 17,
      lastShot: -FPS,
      nextVolley:
        this.ticks + (kind === "barracks" ? weapons.barracks.interval : 6),
      hp: MAX_HP,
      lastHit: -FPS,
    });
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
    const count = this.count(side);
    if (this.land[side] === 0) return;
    if (count >= MAX_CANNONS && !isTroop(bot.nextKind))
      bot.nextKind = this.rng.randElement([...troopKinds]);
    const kind = count === 0 ? "cannon" : bot.nextKind;
    if (this.weaponError(side, kind)) return;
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
      if (distance >= score || this.placementError(side, t, kind)) continue;
      score = distance;
      best = t;
    }
    if (best < 0 || !this.build(side, best, kind)) return;
    const choices: Kind[] = [
      "cannon",
      "pinball",
      "mortar",
      "starburst",
      "thunderbolt",
      "roller",
      "barracks",
      "recruiter",
      ...troopKinds,
    ];
    bot.nextKind = kind === "cannon" ? this.rng.randElement(choices) : "cannon";
    bot.nextBuild = this.ticks + [0, 9, 6, 3][this.rules.opponent] * FPS;
  }
  private covers(gun: Cannon, tile: number) {
    return (
      Math.abs(gun.x - this.map.x(tile) - 0.5) <= BASE_RADIUS &&
      Math.abs(gun.y - this.map.y(tile) - 0.5) <= BASE_RADIUS
    );
  }
  // Direct fire needs a dry path. A distant target across an inlet
  // should never pull a gun off a nearer reachable threat.
  private nearest(side: Side, at: Point, range: number, kind: Kind) {
    let nearest: Cannon | Troop | undefined;
    let best = range * range;
    const direct = kind !== "mortar" && kind !== "thunderbolt";
    // Pods detonate on friendly structures too. Use their actual footprint
    // to skip blocked targets when there's a clearer shot available.
    const blockers =
      kind === "starburst"
        ? this.cannons.filter(
            (g) => g.side === side && (g.x !== at.x || g.y !== at.y),
          )
        : [];
    const blocked = (t: number) => blockers.some((g) => this.covers(g, t));
    const consider = (enemy: Cannon | Troop) => {
      if (enemy.side === side || enemy.hp <= 0) return;
      const x = enemy.x - at.x,
        y = enemy.y - at.y;
      const distance = x * x + y * y;
      if (distance >= best) return;
      if (
        direct &&
        distance > 0 &&
        travel(
          this.map,
          launch(side, { x, y }, at),
          Math.sqrt(distance),
          0,
          undefined,
          blocked,
        ) !== null
      )
        return;
      nearest = enemy;
      best = distance;
    };
    for (const enemy of this.cannons) consider(enemy);
    // Starburst detonates only on structures or water. Lightning
    // prioritizes a structure it can disable.
    if (kind !== "starburst" && (kind !== "thunderbolt" || !nearest)) {
      for (const enemy of this.units) consider(enemy);
    }
    return nearest;
  }

  private aim(side: Side, at: Point, kind: Kind, prefer?: Point) {
    const edge = front(this.map, side, at, prefer);
    const dx = edge.x - at.x,
      dy = edge.y - at.y;
    const depth = Math.sqrt(dx * dx + dy * dy);
    // Starburst can cross an arbitrary depth of hostile territory.
    const enemy = this.nearest(
      side,
      at,
      kind === "starburst" ? Infinity : depth + 24,
      kind,
    );
    let goal: Point = enemy ?? edge;
    const moving = enemy && "dx" in enemy;
    if (moving) {
      // Lead only a short distance. A runner can change course at the
      // water, and the front may move again before the next burst.
      const x = enemy.x - at.x,
        y = enemy.y - at.y;
      const ahead =
        Math.min(
          18,
          Math.sqrt(x * x + y * y) / (kind === "roller" ? 0.4 : 0.8),
        ) * speed[enemy.kind];
      const lead = {
        x: enemy.x + enemy.dx * ahead,
        y: enemy.y + enemy.dy * ahead,
      };
      const col = Math.floor(lead.x),
        row = Math.floor(lead.y);
      if (
        this.map.isValidCoord(col, row) &&
        this.map.isLand(this.map.ref(col, row))
      )
        goal = lead;
    }
    // Keep a narrow moving barrel on targets. With no lock, sweep just
    // the nearest section of the frontier instead of the full island.
    const x = goal.x - at.x,
      y = goal.y - at.y;
    const range = Math.max(1, Math.sqrt(x * x + y * y));
    const spread = Math.min(
      0.24,
      (enemy ? (moving ? 0.18 : 0.75) : 3.5) / range,
    );
    if (kind === "pinball") {
      const shore = front(this.map, side, at, prefer, true, goal);
      return { forward: direction(at, shore), spread: Math.min(0.065, spread) };
    }
    return { forward: direction(at, goal), spread };
  }

  forward(side: Side, tile: number, kind: Kind = "cannon"): Point {
    return this.aim(side, this.position(tile), kind).forward;
  }

  // The first shells pressure the approach to a base. Expanding rings
  // reach the base itself after several hits on the same marked patch.
  mortarTarget(side: Side, tile: number): Point {
    const at = this.position(tile);
    const edge = front(this.map, side, at);
    const dx = edge.x - at.x,
      dy = edge.y - at.y;
    const enemy = this.nearest(
      side,
      at,
      Math.sqrt(dx * dx + dy * dy) + 24,
      "mortar",
    );
    if (enemy) {
      const line = direction(at, enemy);
      // A base right on the edge may have friendly ground on its
      // approach. Try the far side before falling back to its center.
      for (const offset of "tile" in enemy ? [5, -5, 0] : [0]) {
        const col = Math.floor(enemy.x - line.x * offset),
          row = Math.floor(enemy.y - line.y * offset);
        if (!this.map.isValidCoord(col, row)) continue;
        const t = this.map.ref(col, row);
        if (this.map.isLand(t) && this.map.ownerID(t) !== side)
          return this.position(t);
      }
    }
    const dir = direction(at, edge);
    for (let d = MORTAR_RADIUS + 1; d > 0; d--) {
      const x = Math.floor(edge.x + d * dir.x);
      const y = Math.floor(edge.y + d * dir.y);
      if (!this.map.isValidCoord(x, y)) continue;
      const t = this.map.ref(x, y);
      if (this.map.isLand(t) && this.map.ownerID(t) !== side)
        return this.position(t);
    }
    return edge;
  }
  private updateGun(gun: Cannon) {
    const { kind, side } = gun;
    if (this.ticks < gun.disabledUntil) {
      gun.nextVolley++;
      return;
    }
    if (!weapons[kind].interval) return;
    if (kind === "cannon" || kind === "pinball") {
      // Finish each turn before looking for another target. In a close
      // tie two different banks could otherwise keep the barrel oscillating.
      const aligned =
        gun.forward.x * gun.heading.x + gun.forward.y * gun.heading.y > 0.9987;
      if (
        ((this.ticks + gun.phase) % 9 === 0 && aligned) ||
        (this.ticks === gun.nextVolley && gun.lastShot < 0)
      ) {
        const aim = this.aim(side, gun, kind, gun.forward);
        gun.heading = aim.forward;
        if (gun.lastShot < 0) gun.forward = gun.heading;
        gun.spread = aim.spread;
      }
      gun.forward = turn(gun.forward, gun.heading);
      // Hold fire through sharp turns, with no catch-up burst.
      if (
        gun.forward.x * gun.heading.x + gun.forward.y * gun.heading.y <
        0.988
      ) {
        gun.nextVolley = Math.max(gun.nextVolley, this.ticks + 1);
        return;
      }
    }
    if (this.ticks < gun.nextVolley) return;
    gun.lastShot = this.ticks;
    gun.nextVolley += weapons[kind].interval;
    if (kind === "barracks") {
      if (this.unitCount(side) < MAX_TROOPS)
        this.deployUnits("runner", side, gun);
      return;
    }
    if (kind === "cannon" || kind === "pinball") {
      const shot = launch(side, sweep(gun, this.ticks), gun);
      if (kind === "pinball") shot.pinball = true;
      this.rounds.push(shot);
      return;
    }
    if (kind === "thunderbolt") {
      this.strike(gun);
      return;
    }
    if (kind === "starburst" || kind === "roller") {
      gun.forward = this.aim(side, gun, kind, gun.forward).forward;
      const shot = launch(side, gun.forward, gun);
      if (kind === "roller") this.rollers.push({ ...shot, remaining: null });
      else this.pods.push({ ...shot, source: gun });
      return;
    }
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
  private paintArea(side: Side, target: Point, r: number, spare = -1) {
    const col = Math.floor(target.x),
      row = Math.floor(target.y);
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y > r * r || !this.map.isValidCoord(col + x, row + y))
          continue;
        const t = this.map.ref(col + x, row + y);
        if (t !== spare && this.map.isLand(t)) this.claim(side, t);
      }
  }

  private landShell({ side, target, source, radius }: Shell) {
    this.impacts.push({ ...target, side, radius, effect: "mortar" });
    this.damage(side, target, radius, DAMAGE.mortar);
    this.paintArea(side, target, radius);
    // Each mortar grows one ring per impact. A completed salvo moves
    // to a fresh patch, with a new marker before the next shell fires.
    if (radius < MORTAR_RADIUS) source.radius = radius + 1;
    else if (source.hp > 0) {
      source.target = this.mortarTarget(side, source.tile);
      source.radius = MORTAR_START;
    }
  }

  private strike(gun: Cannon) {
    const enemy = this.nearest(gun.side, gun, Infinity, "thunderbolt");
    const target = enemy
      ? { x: enemy.x, y: enemy.y }
      : front(this.map, gun.side, gun);
    const base = enemy && "tile" in enemy ? enemy : undefined;
    if (base) base.disabledUntil = this.ticks + 90;
    this.impacts.push({
      ...target,
      origin: this.position(gun.tile),
      side: gun.side,
      effect: "thunderbolt",
      radius: 3,
    });
    this.damage(gun.side, target, 3, 20);
    // The enemy base takes damage and loses power. Preserve its center
    // while it still has health or the capture would instantly erase it.
    this.paintArea(gun.side, target, 3, base && base.hp > 0 ? base.tile : -1);
  }

  private roll(roller: Roller) {
    const step = 24 / FPS;
    if (travel(this.map, roller, step, 0, undefined, () => false) === EXPIRED)
      return false;
    // Spend range on the contested strip only, so a rear placement can
    // still reach the fight. Overlapping discs keep diagonal swaths solid.
    const { col, row, side } = roller;
    if (
      roller.remaining === null &&
      this.map.ownerID(this.map.ref(col, row)) === side
    )
      return true;
    roller.remaining = (roller.remaining ?? 16) - step;
    this.paintArea(side, roller, 2);
    return roller.remaining > 0;
  }
  private flyPod(pod: Starburst) {
    const contact = (t: number) =>
      this.cannons.find((g) => g !== pod.source && this.covers(g, t));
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
    const prisms = this.cannons.filter(
      (g) => g.kind === "prism" && g.disabledUntil <= this.ticks,
    );
    const extra: Round[] = [];
    let active = 0;
    for (const shot of this.rounds) {
      const side = shot.side;
      const tile = travel(this.map, shot, 48 / FPS, this.rules.banks, (at) => {
        this.impacts.push({
          ...at,
          side,
          effect: shot.pinball ? "split" : "bank",
        });
        if (!shot.pinball) return;
        // Start both children just inside the dry face, never on an
        // ambiguous grid line. Only the original can split again at sea.
        const origin = { x: shot.col + 0.5, y: shot.row + 0.5 };
        for (const k of [-0.42, 0.42]) {
          const child = launch(
            side,
            { x: shot.dx - k * shot.dy, y: shot.dy + k * shot.dx },
            origin,
          );
          child.split = shot.split;
          extra.push(child);
        }
      });
      if (tile === null) {
        if (!shot.split && prisms.length) {
          const prism = prisms.find(
            (g) =>
              g.hp > 0 &&
              g.side === side &&
              Math.abs(g.x - shot.x) <= BASE_RADIUS &&
              Math.abs(g.y - shot.y) <= BASE_RADIUS,
          );
          if (prism) {
            prism.lastShot = this.ticks;
            this.impacts.push({
              x: prism.x,
              y: prism.y,
              side,
              effect: "prism",
            });
            shot.split = true;
            for (const k of [-0.38, 0.38]) {
              const child = launch(
                side,
                { x: shot.dx - k * shot.dy, y: shot.dy + k * shot.dx },
                prism,
              );
              child.split = true;
              extra.push(child);
            }
          }
        }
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
    this.rounds.push(...extra);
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
    // A lightning strike can destroy a later structure during this loop.
    for (const gun of [...this.cannons]) if (gun.hp > 0) this.updateGun(gun);
    this.flyRounds();
    for (let i = this.rollers.length - 1; i >= 0; i--)
      if (!this.roll(this.rollers[i])) this.rollers.splice(i, 1);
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
