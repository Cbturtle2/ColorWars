import type { GameMapImpl } from "../game/GameMapImpl";
import { makeIsland, resolveMap } from "./Maps";
export { makeIsland, mapNames, SCALE } from "./Maps";
import { PseudoRandom } from "../PseudoRandom";
import {
  EXPIRED,
  launch,
  travel,
  clearLine,
  front,
  turn,
  direction,
  type Round,
} from "./Ballistics";
export { EXPIRED, launch, travel, type Round } from "./Ballistics";

export const BLUE = 1;
export const RED = 2;
const sides = [BLUE, RED, 3, 4, 5, 6, 7, 8] as const;
export type Side = (typeof sides)[number];
export type Point = { x: number; y: number };

export const FPS = 60;
export const kinds = [
  "cannon",
  "mortar",
  "starburst",
  "shotgun",
  "generator",
] as const;
export type Kind = (typeof kinds)[number];
const CANNON_INTERVAL = 5;
export const PELLET_SPEED = 18;
const POD_SPEED = 38;
const SHELL_FLIGHT = 84;
const REGION_SIZE = 5;
export const weapons = {
  cannon: { cost: 6, interval: CANNON_INTERVAL },
  shotgun: { cost: 8, interval: 5 * CANNON_INTERVAL },
  mortar: { cost: 8, interval: 240 },
  starburst: { cost: 9, interval: 216 },
  generator: { cost: 7, interval: 0 },
};
export const MORTAR_START = 2;
export const MORTAR_RADIUS = 5;
export const FRAGMENTS = 20;
export const MAX_HP = 100;
const BASE_RADIUS = 2;
const DAMAGE = { pellet: 8, mortar: 35, starburst: 24 };
export const CAPACITY = 100;
export const GOAL = 90;
export const OVERTIME_STEP_SECONDS = 3;
export const defaultRules = {
  map: 0,
  players: 2,
  seconds: 90,
  banks: 4,
  opponent: 2,
  income: 1,
};
export type Rules = typeof defaultRules;
export type Result = { winner: Side; reason: "land" };
export type Impact = Point & {
  side: Side;
  effect: "bank" | "hit" | "mortar" | "starburst" | "lost";
  radius?: number;
};
export interface Cannon extends Point {
  readonly side: Side;
  readonly kind: Kind;
  readonly tile: number;
  forward: Point;
  heading: Point;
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
  // A Cannon sweeps about 73 degrees either side of the front. A Shotgun
  // has a narrower sweep because its five pellets already form a fan.
  const width = gun.kind === "shotgun" ? 0.48 : 0.74;
  const k = width * ramp * (1.5 - 0.5 * ramp * ramp);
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
  readonly mapId: number;
  readonly map: GameMapImpl;
  readonly tileCount: number;
  readonly players: readonly Side[];
  readonly land: number[];
  readonly energy: number[];
  readonly rounds: Round[] = [];
  readonly shells: Shell[] = [];
  readonly pods: Starburst[] = [];

  readonly impacts: Impact[] = [];
  readonly cannons: Cannon[] = [];
  // Only changed cells need repainting, even during a large mortar blast.
  readonly changed: TileChange[] = [];
  private readonly rng: PseudoRandom;
  private readonly scatter: PseudoRandom;
  private readonly opponents: Opponent[] = [];
  private readonly builds: number[];
  private readonly incoming: Set<number>[];
  private readonly frontier: Set<number>[];
  private readonly neighbors: number[] = [];
  private readonly adjacentTiles: number[] = [];
  private readonly plannedAt: number[] = [];
  private readonly predictions = new WeakMap<
    Round,
    { path: number[]; hit: number; tick: number }
  >();
  private readonly region: Uint32Array;
  private readonly lastChange: Uint32Array;
  private readonly occupied: Uint8Array;
  private readonly footprints: (Cannon | undefined)[];
  ticks = 0;
  result: Result | null = null;

  constructor(
    readonly rules: Rules = { ...defaultRules },
    seed = 934,
    mapId = rules.map,
  ) {
    this.rng = new PseudoRandom(seed);
    // Firing more rounds shouldn't change the opponents' deployment rolls.
    this.scatter = new PseudoRandom(seed ^ 0x51a7);
    this.mapId = resolveMap(mapId, seed);
    this.map = makeIsland(rules.players, this.mapId, seed);
    this.tileCount = this.map.width() * this.map.height();
    this.footprints = new Array(this.tileCount);
    this.occupied = new Uint8Array(this.tileCount);
    // Remember the last capture per small region. One timestamp can
    // validate many consecutive steps of a long, reflected flight.
    const across = Math.ceil(this.map.width() / REGION_SIZE);
    this.region = new Uint32Array(this.tileCount);
    this.lastChange = new Uint32Array(
      across * Math.ceil(this.map.height() / REGION_SIZE),
    );
    this.players = sides.slice(0, rules.players);
    this.land = new Array<number>(rules.players + 1).fill(0);
    this.energy = [0, ...this.players.map(() => 10)];
    this.builds = this.land.slice();
    this.incoming = this.land.map(() => new Set<number>());
    this.frontier = this.land.map(() => new Set<number>());
    const sums = this.land.map(() => ({ x: 0, y: 0 }));
    for (let t = 0; t < this.tileCount; t++) {
      if (!this.map.isLand(t)) continue;
      this.region[t] =
        Math.floor(this.map.x(t) / REGION_SIZE) +
        across * Math.floor(this.map.y(t) / REGION_SIZE);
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
  get elapsedSeconds() {
    return Math.floor(this.ticks / FPS);
  }
  // Move in whole percentage points so the visible target and the win
  // check always agree. If teams tie for the lead they play on.
  get goal() {
    const overtime = Math.max(0, this.elapsedSeconds - this.rules.seconds);
    return Math.max(1, GOAL - Math.floor(overtime / OVERTIME_STEP_SECONDS));
  }
  percent(side: Side) {
    return (100 * this.land[side]) / this.map.numLandTiles();
  }
  income(side: Side) {
    let top = 0;
    for (const id of this.players) top = Math.max(top, this.land[id]);
    const deficit = (100 * (top - this.land[side])) / this.map.numLandTiles();
    let generators = 0;
    for (const g of this.cannons)
      if (g.side === side && g.kind === "generator") generators++;
    const bonus = 0.5 * Math.sqrt(generators);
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
  placementError(side: Side, tile: number) {
    if (
      !this.players.includes(side) ||
      !this.map.isValidRef(tile) ||
      !this.map.isLand(tile) ||
      this.map.ownerID(tile) !== side
    )
      return "ownLand";

    if (this.occupied[tile]) return "tooClose";
    return null;
  }
  weaponError(side: Side, kind: Kind) {
    if (this.energy[side] < weapons[kind].cost) return "low";
    return null;
  }
  build(side: Side, tile: number, kind: Kind) {
    if (
      this.result ||
      !this.players.includes(side) ||
      !kinds.includes(kind) ||
      (!this.started && side !== BLUE) ||
      this.weaponError(side, kind) ||
      this.placementError(side, tile)
    )
      return false;
    this.energy[side] -= weapons[kind].cost;
    const id = this.builds[side]++;
    const at = this.position(tile);
    const forward = this.aim(side, at, kind);
    const gun: Cannon = {
      ...at,
      tile,
      side,
      kind,
      forward,
      heading: forward,
      target: kind === "mortar" ? this.mortarTarget(side, tile) : at,
      radius: MORTAR_START,
      period: 264 + ((id * 31) % 72),
      phase: 60 + id * 73 + (side - 1) * 17,
      hp: MAX_HP,
      lastHit: -FPS,
      lastShot: -FPS,
      nextVolley: this.ticks + 6,
    };
    this.cannons.push(gun);
    this.indexFootprint(gun);
    return true;
  }
  private position(tile: number) {
    return { x: this.map.x(tile) + 0.5, y: this.map.y(tile) + 0.5 };
  }
  private deployOpponent(bot: Opponent) {
    const { side, home } = bot;
    if (this.ticks < bot.nextBuild) return;
    bot.nextBuild = this.ticks + 12;
    if (this.land[side] === 0) return;
    const kind: Kind = this.count(side) === 0 ? "cannon" : bot.nextKind;
    if (this.weaponError(side, kind)) return;
    // Place around the team's actual starting region, even if its center
    // lies in a bay. Find the closest legal build site on current land.
    const row = home.y + this.rng.nextInt(-12, 13);
    const col = home.x + this.rng.nextInt(-14, 15);
    let best = -1,
      score = Infinity;
    for (let t = 0; t < this.tileCount; t++) {
      if (this.map.ownerID(t) !== side) continue;
      const distance =
        Math.abs(this.map.x(t) - col) + Math.abs(this.map.y(t) - row) * 2;
      if (distance >= score) continue;
      if (this.placementError(side, t)) continue;
      score = distance;
      best = t;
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
    // Track overlapping seven-tile exclusion circles once per build/loss.
    // Site highlights and computer placement then cost one lookup per tile.
    for (let dy = -6; dy <= 6; dy++)
      for (let dx = -6; dx <= 6; dx++) {
        if (
          dx * dx + dy * dy >= 49 ||
          !this.map.isValidCoord(col + dx, row + dy)
        )
          continue;
        this.occupied[this.map.ref(col + dx, row + dy)] += gun.hp > 0 ? 1 : -1;
      }
    for (let y = row - BASE_RADIUS; y <= row + BASE_RADIUS; y++)
      for (let x = col - BASE_RADIUS; x <= col + BASE_RADIUS; x++)
        if (this.map.isValidCoord(x, y))
          this.footprints[this.map.ref(x, y)] = gun.hp > 0 ? gun : undefined;
  }
  // Ground and towers compete on distance. A tower can win a
  // tie at its casing, but never override closer contested ground.
  private nearest(
    side: Side,
    at: Point,
    kind: Kind,
    prefer?: Point,
    incoming?: ReadonlySet<number>,
  ): Point | Cannon {
    const blocked =
      kind === "starburst"
        ? (tile: number) => {
            const gun = this.footprints[tile];
            return gun?.side === side && gun !== at;
          }
        : undefined;
    const booked = incoming?.size ? incoming : undefined;
    const clear = (point: Point) =>
      kind === "mortar" ||
      clearLine(this.map, side, at, point, booked, blocked);
    // A straight shot must cross the border before it can reach deeper
    // tiles. Avoid tracing every tile beyond a lake or friendly obstacle.
    // Mortars can fly over water, so they also consider distant pockets.
    const ground = front(
      this.map,
      side,
      at,
      prefer,
      clear,
      kind === "mortar"
        ? undefined
        : { frontier: this.frontier[side], incoming },
    );
    let nearest: Point | Cannon = ground;
    let best = (ground.x - at.x) ** 2 + (ground.y - at.y) ** 2;
    for (const gun of this.cannons) {
      if (gun.side === side || gun.hp <= 0) continue;
      const distance = this.baseDistanceSquared(gun, at);
      if (distance > best || !clear(gun)) continue;
      nearest = gun;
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
    if (kind === "generator") return { x: 1, y: 0 };
    const enemy = this.nearest(side, at, kind, prefer, incoming);
    return enemy === at && prefer ? prefer : direction(at, enemy);
  }

  forward(side: Side, tile: number, kind: Kind = "cannon"): Point {
    return this.aim(side, this.position(tile), kind);
  }

  mortarTarget(side: Side, tile: number): Point {
    const origin = this.position(tile);
    const edge = this.nearest(side, origin, "mortar");
    // Keep direct hits on a structure. Otherwise step up to two tiles
    // into the front without skipping a channel or a friendly strip.
    if ("tile" in edge || edge === origin) return { x: edge.x, y: edge.y };
    const dir = direction(origin, edge);
    let target = edge;
    for (let step = 0; step < 2; step++) {
      // When a previous blast left a notch, follow its rim diagonally.
      const at = this.map.ref(Math.floor(target.x), Math.floor(target.y));
      const count = this.map.neighbors8(at, this.neighbors);
      let next = at;
      let best = 0.5;
      for (let i = 0; i < count; i++) {
        const tile = this.neighbors[i];
        if (!this.map.isLand(tile) || this.map.ownerID(tile) === side) continue;
        const dx = this.map.x(tile) - this.map.x(at);
        const dy = this.map.y(tile) - this.map.y(at);
        const alignment =
          (dx * dir.x + dy * dir.y) / Math.sqrt(dx * dx + dy * dy);
        if (alignment <= best) continue;
        best = alignment;
        next = tile;
      }
      if (next === at) break;
      target = this.position(next);
    }
    return target;
  }
  private predictedHit(shot: Round): number {
    // Trace a copy using the same collisions and remaining bounce budget
    // as the live ball. Nothing in this probe changes the simulation.
    return travel(this.map, { ...shot }, Infinity, this.rules.banks) ?? EXPIRED;
  }
  // A round follows the same reflected path until ownership changes on
  // that path. Rechecking the saved regions avoids recomputing every grid
  // crossing of every in-flight round on each firing tick.
  private destination(shot: Round): number {
    const prediction = this.predictions.get(shot);
    const { map } = this;
    if (prediction) {
      // Even a tile that flipped twice within one tick could have let
      // the round through, so check change times including the endpoint.
      const path = prediction.path;
      let i = 0;
      while (i < path.length && this.lastChange[path[i]] < prediction.tick) i++;
      if (i === path.length) return prediction.hit;
    }
    const path = prediction?.path ?? [];
    path.length = 0;
    const hit =
      travel(
        map,
        { ...shot },
        Infinity,
        this.rules.banks,
        undefined,
        (tile) => {
          const region = this.region[tile];
          if (path[path.length - 1] !== region) path.push(region);
          return map.ownerID(tile) !== shot.side;
        },
      ) ?? EXPIRED;
    this.predictions.set(shot, { path, hit, tick: this.ticks });
    return hit;
  }
  private reservations(side: Side) {
    if (this.plannedAt[side] !== this.ticks) {
      // Recheck in-flight balls once per firing tick. Fronts can change
      // during flight and Starburst fragments can enter a cannon's path.
      this.plannedAt[side] = this.ticks;
      this.incoming[side].clear();
      for (const shot of this.rounds) {
        if (shot.side !== side) continue;
        const tile = this.destination(shot);
        if (tile !== EXPIRED) this.incoming[side].add(tile);
      }
    }
    return this.incoming[side];
  }
  private fireCannon(gun: Cannon) {
    const incoming = this.reservations(gun.side);
    const { x, y } = sweep(gun, this.ticks);
    const jitter = this.scatter.nextFloat(-0.13, 0.13);
    const pellet = (slope: number) =>
      launch(gun.side, { x: x - y * slope, y: y + x * slope }, gun);

    // Try nearby angles if the swept lane is busy or trapped. When no
    // path can reach the front, still send a wild bank every third volley.
    // The border may move into its path while the ball is bouncing.
    const interval = weapons[gun.kind].interval;
    gun.nextVolley = this.ticks + interval;
    let wild: number | undefined;
    let center: number | undefined;
    for (const offset of [0, 0.085, -0.085, 0.18, -0.18]) {
      const slope = jitter + offset;
      const tile = this.predictedHit(pellet(slope));
      if (tile === EXPIRED) {
        wild ??= slope;
      } else if (!incoming.has(tile)) {
        incoming.add(tile);
        center = slope;
        break;
      }
    }
    if (gun.lastShot < 0 || this.ticks - gun.lastShot >= 3 * interval)
      center ??= wild;
    if (center === undefined) return;
    const shot = pellet(center);
    gun.lastShot = this.ticks;
    this.rounds.push(shot);
    if (gun.kind === "shotgun") {
      shot.shotgun = true;
      for (const slope of [-0.32, -0.16, 0.16, 0.32]) {
        const extra = pellet(center + slope);
        extra.shotgun = true;
        const hit = this.predictedHit(extra);
        if (hit !== EXPIRED) incoming.add(hit);
        this.rounds.push(extra);
      }
    }
  }
  private updateGun(gun: Cannon) {
    const { kind, side } = gun;
    if (kind === "cannon" || kind === "shotgun") {
      // Steer the middle of the arc occasionally, independent of the fire
      // rate. Keep sweeping and firing even during a change of front.
      if (
        (this.ticks + gun.phase) % 48 === 0 ||
        (gun.lastShot < 0 && this.ticks === gun.nextVolley)
      ) {
        gun.heading = this.aim(
          side,
          gun,
          kind,
          gun.forward,
          this.reservations(side),
        );
      }
      gun.forward = turn(gun.forward, gun.heading);
      if (this.ticks >= gun.nextVolley) this.fireCannon(gun);
      return;
    }
    if (!weapons[kind].interval || this.ticks < gun.nextVolley) return;
    gun.lastShot = this.ticks;
    gun.nextVolley += weapons[kind].interval;
    if (kind === "starburst") {
      gun.forward = this.aim(side, gun, kind, gun.forward);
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
      lands: this.ticks + SHELL_FLIGHT,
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
    this.lastChange[this.region[tile]] = this.ticks;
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
      POD_SPEED / FPS,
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
        // one round of damage, rather than spawning the whole burst inside it.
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
  private readonly recordBank = (at: Point, side: Side) => {
    this.impacts.push({ ...at, side, effect: "bank" });
  };
  private flyRounds() {
    let active = 0;
    for (const shot of this.rounds) {
      const side = shot.side;
      const tile = travel(
        this.map,
        shot,
        PELLET_SPEED / FPS,
        this.rules.banks,
        this.recordBank,
      );
      if (tile === null) {
        this.rounds[active++] = shot;
      } else if (tile !== EXPIRED) {
        const at = this.position(tile);
        this.claim(side, tile);
        const target = this.footprints[tile];
        if (target && target.side !== side) {
          const bonus = shot.shotgun && target.kind !== "generator";
          this.damage(side, at, 0, bonus ? 2 * DAMAGE.pellet : DAMAGE.pellet);
        }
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
      this.energy[side] = Math.min(
        CAPACITY,
        this.energy[side] + this.income(side) / FPS,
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
    const winner = this.leader();
    if (
      winner &&
      100 * this.land[winner] >= this.goal * this.map.numLandTiles()
    )
      this.result = { winner, reason: "land" };
  }
}
