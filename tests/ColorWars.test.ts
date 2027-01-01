import {
  Arena,
  BLUE,
  RED,
  islandLandTiles,
  SCALE,
  FPS,
  GOAL,
  CAPACITY,
  MAX_CANNONS,
  MAX_HP,
  FRAGMENTS,
  MORTAR_RADIUS,
  MORTAR_START,
  MAX_TROOPS,
  isTroop,
  weaponKinds,
  buildingKinds,
  defaultRules,
  kinds,
  weapons,
  sweep,
  launch,
  travel,
  EXPIRED,
  type Kind,
} from "@openfront/engine-lib/colorwars/Arena";
import { GameMapImpl } from "@openfront/engine-lib/game/GameMapImpl";
import { LAND_BIT } from "@openfront/engine-lib/mapgen/TerrainBytes";
import { describe, expect, it } from "vitest";

// The original two-player grid is the baseline for the trajectory fixtures.
const WIDTH = 93,
  HEIGHT = 45;
const straight = { x: 1, y: 0 };
const home = { x: 16.5, y: 22.5 };
function advance(a: Arena, ticks: number) {
  for (let i = 0; i < ticks; i++) a.step();
}
function practice(kind: Kind = "cannon") {
  const a = new Arena({ ...defaultRules, opponent: 0 });
  expect(a.build(BLUE, a.map.ref(16, 22), kind)).toBe(true);
  return a;
}
describe("ColorWars deployment", () => {
  it("waits with equal land, no units and a full clock until the first valid placement", () => {
    const a = new Arena();
    expect(a.players).toEqual([BLUE, RED]);
    expect(a.map.width()).toBe(WIDTH);
    expect(a.map.height()).toBe(HEIGHT);
    expect(a.map.numLandTiles()).toBe(3393);
    expect(a.land[BLUE]).toBe(a.land[RED]);
    for (let t = 0; t < WIDTH * HEIGHT; t++) {
      const mirror = WIDTH * HEIGHT - 1 - t;
      expect(a.map.isLand(t)).toBe(a.map.isLand(mirror));
      expect(a.map.ownerID(t)).toBe([0, RED, BLUE][a.map.ownerID(mirror)]);
    }
    expect(a.build(RED, a.map.ref(66, 22), "cannon")).toBe(false);
    expect(a.build(BLUE, a.map.ref(46, 22), "mortar")).toBe(false);
    advance(a, 20 * FPS);
    expect(a.started).toBe(false);
    expect(a.cannons).toHaveLength(0);
    expect(a.rounds).toHaveLength(0);
    expect(a.ticks).toBe(0);
    expect(a.secondsLeft).toBe(defaultRules.seconds);
    expect(a.troops).toEqual([0, 10, 10]);
    expect(a.build(BLUE, a.map.ref(20, 10), "starburst")).toBe(true);
    expect(a.count(RED)).toBe(0);
    advance(a, FPS);
    expect(a.count(RED)).toBe(1);
    expect(a.rounds.some((r) => r.side === RED)).toBe(true);
    expect(a.secondsLeft).toBe(defaultRules.seconds - 1);
  });
  it.each(kinds)("allows %s as a first build and charges once", (kind) => {
    const a = practice(kind);
    if (isTroop(kind)) {
      expect(a.unitCount(BLUE)).toBe(kind === "swarm" ? 10 : 1);
      expect(a.count(BLUE)).toBe(0);
      expect(a.units[0]).toMatchObject({ ...home, kind, side: BLUE });
    } else expect(a.cannons[0]).toMatchObject({ ...home, kind, side: BLUE });
    expect(a.started).toBe(true);
    expect(a.build(BLUE, a.map.ref(62, 22), "cannon")).toBe(false);
    expect(a.troops[BLUE]).toBe(10 - weapons[kind].cost);
    advance(a, 10 * FPS);
    expect(a.count(RED)).toBe(0);
    if (!isTroop(kind) && weapons[kind].interval > 0)
      expect(a.cannons[0].lastShot).toBeGreaterThan(0);
    else if (isTroop(kind)) expect(a.land[BLUE]).toBeGreaterThan(1674);
    expect(a.troops[BLUE]).toBeGreaterThan(10 - weapons[kind].cost);
  });
  it("rejects invalid terrain, moved borders and nearby weapons without spending", () => {
    const a = practice();
    a.troops[BLUE] = CAPACITY;
    for (const t of [
      -1,
      0,
      WIDTH * HEIGHT,
      a.map.ref(46, 12),
      a.map.ref(60, 20),
      a.map.ref(16, 22),
      a.map.ref(22, 22),
    ]) {
      expect(a.build(BLUE, t, "cannon")).toBe(false);
    }
    expect(a.placementError(BLUE, a.map.ref(45, 22))).toBeNull();
    const t = a.map.ref(23, 22);
    expect(a.placementError(BLUE, t)).toBeNull();
    a.map.setOwnerID(t, RED);
    expect(a.build(BLUE, t, "mortar")).toBe(false);
    expect(a.troops[BLUE]).toBe(CAPACITY);
    expect(a.count(BLUE)).toBe(1);
  });
  it("allows independently timed weapons of all kinds up to the team limit", () => {
    const a = practice();
    for (let n = 1; n <= MAX_CANNONS; n++) {
      a.troops[BLUE] = CAPACITY;
      let t = 0;
      while (t < WIDTH * HEIGHT && a.placementError(BLUE, t)) t++;
      expect(t).toBeLessThan(WIDTH * HEIGHT);
      expect(a.build(BLUE, t, kinds[n % 3])).toBe(n < MAX_CANNONS);
    }
    expect(a.troops[BLUE]).toBe(CAPACITY);
    expect(a.count(BLUE)).toBe(MAX_CANNONS);
    expect(a.build(RED, a.map.ref(67, 17), "mortar")).toBe(true);
    advance(a, 6);
    expect(a.cannons.every((g) => g.lastShot > 0)).toBe(true);
    expect(a.cannons[0].period).not.toBe(a.cannons[3].period);
    expect(a.shells).toHaveLength(3);
    expect(a.pods).toHaveLength(2);
  });
  it.each([...weaponKinds, ...buildingKinds])(
    "keeps an undamaged %s active past 24 seconds",
    (kind) => {
      const a = practice(kind);
      const gun = a.cannons[0];
      advance(a, 30 * FPS);
      expect(a.cannons).toEqual([gun]);
      expect(gun.hp).toBe(MAX_HP);
      if (weapons[kind].interval)
        expect(gun.lastShot).toBeGreaterThan(24 * FPS);
      expect(a.troops[BLUE]).toBe(CAPACITY);
    },
  );
  it("chips health on the casing and frees a slot at zero without needing to capture the center", () => {
    const a = practice();
    const gun = a.cannons[0];
    for (let t = 0; t < 13; t++) {
      const x = 14.5 + (t % 5),
        y = 20.5 + Math.floor(t / 5);
      if (t === 12) a.rounds.push(launch(RED, straight, { x: 18.5, y: 24.5 }));
      else a.rounds.push(launch(RED, straight, { x, y }));
      a.step();
      expect(gun.hp).toBe(Math.max(0, MAX_HP - 8 * (t + 1)));
      expect(a.count(BLUE)).toBe(t === 12 ? 0 : 1);
    }
    expect(a.map.ownerID(gun.tile)).toBe(BLUE);
    expect(a.placementError(BLUE, gun.tile)).toBeNull();
    expect(a.impacts.filter((f) => f.effect === "lost")).toHaveLength(1);
  });
  it("applies one mortar splash hit per blast at the edge without hitting friendly weapons", () => {
    const a = practice("mortar");
    const tile = a.map.ref(60, 22);
    expect(a.build(RED, tile, "prism")).toBe(true);
    const target = a.cannons[1];
    advance(a, 63);
    expect(target.hp).toBe(MAX_HP);
    advance(a, weapons.mortar.interval);
    expect(target.hp).toBe(MAX_HP - 35);
    expect(a.map.ownerID(tile)).toBe(RED);
    advance(a, weapons.mortar.interval);
    expect(target.hp).toBe(MAX_HP - 70);
    expect(a.map.ownerID(tile)).toBe(RED);
    advance(a, weapons.mortar.interval);
    expect(a.count(RED)).toBe(0);
    expect(a.map.ownerID(tile)).toBe(BLUE);
    expect(a.cannons[0].hp).toBe(MAX_HP);
  });
  it("destroys even the last weapon when its tile changes color", () => {
    const a = practice();
    a.rounds.push(launch(RED, straight, home));
    a.step();
    expect(a.count(BLUE)).toBe(0);
    expect(a.map.ownerID(a.map.ref(16, 22))).toBe(RED);
    expect(a.impacts.some((f) => f.effect === "lost")).toBe(true);
    advance(a, 3 * FPS);
    expect(a.count(BLUE)).toBe(0);
    expect(a.build(BLUE, a.map.ref(31, 17), "cannon")).toBe(true);
  });
});

describe("Automatic weapons", () => {
  it("sweeps back and forth and spits 30 individual pellets in one second", () => {
    const a = practice();
    const gun = a.cannons[0];
    const start = gun.period - gun.phase,
      mid = start + Math.floor(gun.period / 2);
    expect(sweep(gun, start).y).toBeLessThan(0);
    expect(sweep(gun, mid).y).toBeGreaterThan(0);
    expect(sweep(gun, 0)).toEqual(sweep(gun, gun.period));
    for (const t of [start, mid])
      for (const d of [-10, 10])
        expect(Math.abs(sweep(gun, t + d).y)).toBeLessThan(
          Math.abs(sweep(gun, t).y),
        );
    advance(a, gun.nextVolley);
    const shot = launch(BLUE, sweep(gun, a.ticks), gun);
    expect(a.rounds[0]).toMatchObject({ dx: shot.dx, dy: shot.dy });
    let shots = 0;
    for (let t = 0; t < FPS; t++) {
      a.step();
      if (gun.lastShot === a.ticks) shots++;
    }
    expect(shots).toBe(30);
    expect(a.rounds.length).toBeGreaterThan(12);
    expect(new Set(a.rounds.map((r) => r.dy)).size).toBeGreaterThan(10);
  });
  it("grows each mortar impact by one ring around the marked spot before reacquiring", () => {
    const a = practice("mortar");
    const initial = a.land[BLUE];
    advance(a, 6);
    const { target, lands } = a.shells[0];
    expect(target).toEqual({ x: 55.5, y: home.y });
    expect(target).toEqual(a.mortarTarget(BLUE, a.cannons[0].tile));
    advance(a, lands - a.ticks - 1);
    expect(a.land[BLUE]).toBe(initial);
    a.step();
    expect(a.shells).toHaveLength(0);
    const gun = a.cannons[0];
    for (let r = MORTAR_START; r <= MORTAR_RADIUS; r++) {
      if (r > MORTAR_START) advance(a, weapons.mortar.interval);
      expect(a.impacts).toContainEqual(
        expect.objectContaining({ ...target, effect: "mortar", radius: r }),
      );
      expect(a.changed.length).toBeGreaterThan(0);
      expect(a.changed.every(({ tile }) => a.map.isLand(tile))).toBe(true);
      expect(a.map.ownerID(a.map.ref(55 + r, 22))).toBe(BLUE);
      expect(a.map.ownerID(a.map.ref(55 + r, 23))).toBe(RED);
      if (r === MORTAR_START) expect(a.land[BLUE] - initial).toBe(13);
      if (r < MORTAR_RADIUS) {
        expect(gun.target).toEqual(target);
        expect(gun.radius).toBe(r + 1);
      }
    }
    expect(gun.radius).toBe(MORTAR_START);
    expect(gun.target).not.toEqual(target);
    expect(a.income(RED)).toBeGreaterThan(a.income(BLUE));
  });
  it("clips a coastal blast to dry land and preserves territory totals", () => {
    const a = new Arena({ ...defaultRules, opponent: 0 });
    expect(a.build(BLUE, a.map.ref(37, 3), "mortar")).toBe(true);
    a.cannons[0].target = { x: 51.5, y: 0.5 };
    advance(a, 63);
    expect(a.changed.length).toBeGreaterThan(0);
    expect(a.changed.length).toBeLessThan(13);
    expect(a.changed.every(({ tile }) => a.map.isLand(tile))).toBe(true);
    expect(a.land.reduce((n, m) => n + m)).toBe(a.map.numLandTiles());
  });
  it("sends Starburst through neutral and enemy territory without painting and bursts at the far coast", () => {
    const a = practice("starburst");
    const before = [...a.land];
    advance(a, 6);
    expect(a.shells).toHaveLength(0);
    const pod = a.pods[0];
    expect(pod.source).toBe(a.cannons[0]);
    advance(a, 54);
    expect(pod.x).toBeGreaterThan(75);
    expect(a.map.ownerID(a.map.ref(pod.col, pod.row))).toBe(RED);
    expect(a.rounds).toHaveLength(0);
    expect(a.land).toEqual(before);
    while (a.pods.includes(pod) && a.ticks < 100) a.step();
    expect(a.pods).toHaveLength(0);
    expect(a.impacts).toContainEqual(
      expect.objectContaining({ effect: "starburst", x: 90 }),
    );
    expect(a.map.isLand(a.map.ref(pod.col, pod.row))).toBe(true);
    expect(a.map.isLand(a.map.ref(pod.col + 1, pod.row))).toBe(false);
    expect(pod.banks).toBe(0);
    expect(a.land).toEqual(before);
    expect(a.rounds).toHaveLength(FRAGMENTS);
    expect(
      new Set(a.rounds.map((r) => [Math.sign(r.dx), Math.sign(r.dy)].join()))
        .size,
    ).toBe(8);
    advance(a, 15);
    expect(a.land[BLUE] - before[BLUE]).toBe(FRAGMENTS);
    expect(a.map.ownerID(a.map.ref(70, 23))).toBe(RED);
    expect(a.map.ownerID(a.map.ref(90, pod.row))).toBe(0);
  });
  it("detects a newly placed weapon between launch and impact and bursts once against its casing", () => {
    const a = practice("starburst");
    advance(a, 28);
    const before = [...a.land];
    const tile = a.map.ref(62, 24);
    expect(a.build(RED, tile, "mortar")).toBe(true);
    const gun = a.cannons[1];
    advance(a, 18);
    expect(a.pods).toHaveLength(0);
    expect(a.rounds).toHaveLength(FRAGMENTS);
    expect(a.impacts.filter((f) => f.effect === "starburst")).toHaveLength(1);
    expect(a.land).toEqual(before);
    expect(gun.hp).toBe(MAX_HP - 40);
    advance(a, 14);
    expect(gun.hp).toBe(MAX_HP - 40);
    expect(a.map.ownerID(tile)).toBe(RED);
  });
  it("ignores its own launcher and bursts harmlessly against another friendly weapon", () => {
    const a = practice("starburst");
    a.troops[BLUE] = 10;
    a.build(BLUE, a.map.ref(30, 22), "mortar");
    advance(a, 15);
    expect(a.pods).toHaveLength(1);
    a.step();
    expect(a.pods).toHaveLength(0);
    expect(a.cannons.every((g) => g.hp === MAX_HP)).toBe(true);
    expect(a.rounds).toHaveLength(FRAGMENTS);
  });
});

describe("Pellet travel", () => {
  it("consumes each pellet after one capture, including sand and enemy tiles", () => {
    const a = practice();
    const n = a.land[BLUE],
      income = a.income(BLUE);
    for (let i = 0; i < 4; i++) {
      a.rounds.push(launch(BLUE, straight, { x: 45.7 + i, y: 22.5 }));
      a.step();
      expect(a.rounds).toHaveLength(0);
      expect(a.map.ownerID(a.map.ref(46 + i, 22))).toBe(BLUE);
      expect(a.map.ownerID(a.map.ref(47 + i, 22))).toBe(RED);
      expect(a.land[BLUE]).toBe(n + 1 + i);
      expect(a.changed).toEqual([
        { tile: a.map.ref(46 + i, 22), from: i === 0 ? 0 : RED, to: BLUE },
      ]);
    }
    expect(a.income(BLUE)).toBeCloseTo(income);
    expect(a.land[RED]).toBe(n - 3);
  });
  it("banks off the northern coast and stops at the first foreign tile", () => {
    const a = new Arena();
    const shot = launch(BLUE, { x: 7, y: -12 }, home);
    const banks: number[] = [];
    expect(travel(a.map, shot, 24, 4, (p) => banks.push(p.y))).toBeNull();
    expect(banks).toEqual([3]);
    expect(shot.dy).toBeGreaterThan(0);
    expect(travel(a.map, shot, Infinity, 4)).toBe(a.map.ref(46, 34));
  });
  it("banks on both axes at a convex ocean corner", () => {
    const bytes = new Uint8Array(WIDTH * HEIGHT).fill(LAND_BIT);
    bytes[23 * WIDTH + 17] = 0;
    const map = new GameMapImpl(WIDTH, HEIGHT, bytes, bytes.length - 1);
    for (let i = 0; i < bytes.length; i++)
      if (bytes[i]) map.setOwnerID(i, BLUE);
    const shot = launch(BLUE, { x: 1, y: 1 }, home);
    expect(travel(map, shot, 1, 4)).toBeNull();
    expect(shot.banks).toBe(1);
    expect(shot.dx).toBeLessThan(0);
    expect(shot.dy).toBeLessThan(0);
  });
  it("ends trapped rounds at the bounce limit", () => {
    const shot = launch(BLUE, { x: 0, y: -1 }, home);
    expect(travel(new Arena().map, shot, Infinity, 4)).toBe(EXPIRED);
    expect(shot.banks).toBe(4);
  });
  it("agrees on continuous and stepped travel even at corners and on both teams", () => {
    const a = new Arena();
    for (const side of [BLUE, RED] as const) {
      const origin = side === BLUE ? home : { x: WIDTH - home.x, y: home.y };
      for (let x = -14; x <= 14; x++)
        for (let y = -14; y <= 14; y++) {
          if (!x && !y) continue;
          const shot = launch(side, { x, y }, origin);
          const target = travel(a.map, { ...shot }, Infinity, 4);
          let actual: number | null = null;
          for (let k = 0; k < 700 && actual === null; k++)
            actual = travel(a.map, shot, 0.8, 4);
          expect(actual).toBe(target);
          if (target !== EXPIRED && target !== null)
            expect(a.map.isLand(target)).toBe(true);
        }
    }
  });
});

describe("Local free-for-all", () => {
  it.each([1, 2.5, 9])("rejects %s players", (players) => {
    expect(() => new Arena({ ...defaultRules, players })).toThrow(RangeError);
  });
  it("adds playable land for every player count and keeps the coast on full blocks", () => {
    let previous = 0;
    for (let players = 2; players <= 8; players++) {
      const arena = new Arena({ ...defaultRules, players });
      const { map } = arena;
      expect(islandLandTiles(players)).toBe(map.numLandTiles());
      expect(map.numLandTiles()).toBeGreaterThan(previous);
      expect(arena.land[BLUE]).toBeGreaterThan(1650);
      expect(arena.land[BLUE]).toBeLessThan(1750);
      expect(map.width() % SCALE).toBe(0);
      expect(map.height() % SCALE).toBe(0);
      for (let tile = 0; tile < arena.tileCount; tile++) {
        const x = map.x(tile),
          y = map.y(tile);
        const block = map.ref(x - (x % SCALE), y - (y % SCALE));
        if (map.isLand(tile) !== map.isLand(block))
          throw new Error("Partial shoreline block");
        if (map.isLand(tile) !== map.isLand(arena.tileCount - tile - 1))
          throw new Error("Uneven coast");
      }
      previous = map.numLandTiles();
    }
    expect(previous).toBe(4 * 3393);
  });

  it.each([3, 4, 5, 6, 7, 8])(
    "gives %i players equal land and independent deployments",
    (players) => {
      const a = new Arena({ ...defaultRules, players });
      expect(a.players.length).toBe(players);
      expect(a.land[0]).toBe(a.map.numLandTiles() % players);
      const share = Math.floor(a.map.numLandTiles() / players);
      expect(a.land.slice(1)).toEqual(Array(players).fill(share));
      advance(a, FPS);
      expect(a.cannons).toHaveLength(0);
      expect(a.leader()).toBe(0);
      expect(
        a.build(BLUE, a.map.ref(16, Math.floor(a.map.height() / 2)), "mortar"),
      ).toBe(true);
      const target = a.mortarTarget(BLUE, a.cannons[0].tile);
      expect(target).toEqual(a.cannons[0].target);
      expect(
        a.map.ownerID(a.map.ref(Math.floor(target.x), Math.floor(target.y))),
      ).not.toBe(BLUE);
      expect(
        a.map.isLand(a.map.ref(Math.floor(target.x), Math.floor(target.y))),
      ).toBe(true);
      expect(a.troops.slice(2)).toEqual(Array(players - 1).fill(10));
      advance(a, FPS);
      for (const side of a.players) {
        expect(a.count(side)).toBe(1);
        const gun = a.cannons.find((g) => g.side === side)!;
        expect(a.map.ownerID(gun.tile)).toBe(side);
        expect(gun.lastShot).toBeGreaterThan(0);
        expect(a.troops[side]).toBeLessThan(6);
      }
    },
  );
  it("keeps ownership, scores and weapons consistent throughout an eight-player match", () => {
    const play = () => {
      const a = new Arena({ ...defaultRules, players: 8, seconds: 30 }, 653);
      expect(
        a.build(
          BLUE,
          a.map.ref(16, Math.floor(a.map.height() / 2)),
          "starburst",
        ),
      ).toBe(true);
      const totals = a.land.slice();
      const captures = new Set<number>();
      for (let i = 0; i < a.rules.seconds * FPS; i++) {
        a.step();
        for (const { from, to } of a.changed) {
          totals[from]--;
          totals[to]++;
          captures.add(to);
        }
      }
      expect(captures.size).toBe(8);
      expect(a.land).toEqual(totals);
      const onBoard = a.land.map(() => 0);
      for (let t = 0; t < a.tileCount; t++)
        if (a.map.isLand(t)) onBoard[a.map.ownerID(t)]++;
      expect(a.land).toEqual(onBoard);
      expect(
        a.cannons.every((g) => g.hp > 0 && a.map.ownerID(g.tile) === g.side),
      ).toBe(true);
      expect(a.result).toEqual({ winner: a.leader(), reason: "time" });
      return a.land;
    };
    expect(play()).toEqual(play());
  });
  it("scores the leading computer player, including ties for first", () => {
    const a = new Arena({
      ...defaultRules,
      players: 8,
      seconds: 1,
      opponent: 0,
    });
    expect(
      a.build(BLUE, a.map.ref(16, Math.floor(a.map.height() / 2)), "mortar"),
    ).toBe(true);
    a.rounds.push(
      launch(8, straight, { x: 20.5, y: Math.floor(a.map.height() / 2) + 0.5 }),
    );
    a.step();
    expect(a.leader()).toBe(8);
    a.rounds.push(
      launch(5, straight, { x: 21.5, y: Math.floor(a.map.height() / 2) + 0.5 }),
    );
    a.step();
    expect(a.leader()).toBe(0);
    a.rounds.push(
      launch(5, straight, { x: 22.5, y: Math.floor(a.map.height() / 2) + 0.5 }),
    );
    advance(a, FPS);
    expect(a.result).toEqual({ winner: 5, reason: "time" });
    expect(a.count(RED)).toBe(0);
  });
});

describe("Match outcomes", () => {
  it("lets the opponent retake ground, reach the territory goal and freeze play", () => {
    const a = new Arena();
    a.build(BLUE, a.map.ref(15, 22), "cannon");
    let recaptured = false;
    const blue = new Set<number>();
    while (!a.result && a.ticks < 90 * FPS) {
      a.step();
      for (const { tile: t } of a.changed) {
        if (a.map.ownerID(t) === BLUE) blue.add(t);
        else if (blue.has(t)) recaptured = true;
      }
    }
    expect(recaptured).toBe(true);
    expect(a.percent(RED)).toBeGreaterThanOrEqual(GOAL);
    expect(a.result).toEqual({ winner: RED, reason: "land" });
    const ticks = a.ticks;
    advance(a, 2 * FPS);
    expect(a.ticks).toBe(ticks);
    expect(a.build(BLUE, a.map.ref(9, 20), "cannon")).toBe(false);
  });
  it("scores the land leader on timeout", () => {
    const a = new Arena({ ...defaultRules, seconds: 5, opponent: 0 });
    a.build(BLUE, a.map.ref(23, 22), "mortar");
    advance(a, 5 * FPS);
    expect(a.result).toEqual({ winner: BLUE, reason: "time" });
  });
});

describe("Target selection and new deployments", () => {
  it("picks the closer enemy, narrows the sweep and reverses when the target changes", () => {
    const a = practice();
    const gun = a.cannons[0];
    const far = a.map.ref(58, 14);
    expect(a.build(RED, far, "prism")).toBe(true);
    // A red foothold behind the blue cannon.
    const behind = a.map.ref(7, 22);
    a.rounds.push(launch(RED, straight, { x: 7.5, y: 22.5 }));
    a.step();
    expect(a.build(RED, behind, "prism")).toBe(true);
    advance(a, 5);
    expect(gun.forward.x).toBeLessThan(-0.99);
    expect(a.rounds[0].dx).toBeLessThan(-0.95);
    expect(a.rounds[0].side).toBe(BLUE);
    a.rounds.push(launch(BLUE, straight, { x: 7.5, y: 22.5 }));
    // The early shots stay in flight. The gun holds fire as it turns.
    advance(a, 24);
    expect(gun.lastShot).toBeLessThanOrEqual(10);
    const lastShot = gun.lastShot;
    advance(a, 18);
    expect(gun.lastShot).toBe(lastShot);
    expect(Math.abs(gun.forward.y)).toBeGreaterThan(0.7);
    advance(a, 58);
    expect(a.count(RED)).toBe(1);
    expect(gun.forward.x).toBeGreaterThan(0.95);
    expect(gun.forward.y).toBeLessThan(-0.1);
    expect(gun.spread).toBeLessThan(0.025);
    expect(gun.lastShot).toBeGreaterThan(100);
  });
  it("leads moving troops, ignoring a more distant enemy structure", () => {
    const a = practice();
    expect(a.build(RED, a.map.ref(55, 25), "prism")).toBe(true);
    expect(a.build(RED, a.map.ref(48, 18), "runner")).toBe(true);
    const runner = a.units[0];
    runner.dx = 0;
    runner.dy = -1;
    const dir = a.forward(BLUE, a.cannons[0].tile);
    expect(dir.x).toBeGreaterThan(0);
    expect(dir.y / dir.x).toBeLessThan(
      (runner.y - home.y) / (runner.x - home.x),
    );
  });
  it("aims Starburst at the nearest clear base even across deep enemy territory", () => {
    const a = practice("starburst");
    a.troops[BLUE] = CAPACITY;
    expect(a.build(BLUE, a.map.ref(34, 22), "prism")).toBe(true);
    expect(a.build(RED, a.map.ref(55, 22), "prism")).toBe(true);
    expect(a.build(RED, a.map.ref(77, 9), "prism")).toBe(true);
    advance(a, 6);
    expect(a.pods[0].dy).toBeLessThan(-0.19);
    advance(a, 57);
    expect(a.cannons.map((g) => g.hp)).toEqual([100, 100, 100, 60]);
  });
  it("plans a ricochet and splits only the original Pinball on a bank", () => {
    const a = practice("pinball");
    const g = a.cannons[0];
    advance(a, 6);
    expect(a.rounds[0].pinball).toBe(true);
    g.nextVolley = Infinity;
    for (let i = 0; i < 130 && a.rounds.length === 1; i++) a.step();
    expect(a.rounds).toHaveLength(3);
    expect(a.rounds.filter((r) => r.pinball)).toHaveLength(1);
    expect(a.impacts.some((f) => f.effect === "split")).toBe(true);
    expect(a.rounds.every((r) => a.map.isLand(a.map.ref(r.col, r.row)))).toBe(
      true,
    );
  });
  it("only splits friendly rounds at Prism and never feeds the same fan back in", () => {
    const a = practice("prism");
    a.rounds.push(launch(BLUE, straight, home));
    a.step();
    expect(a.rounds).toHaveLength(3);
    expect(a.rounds.every((r) => r.split && r.side === BLUE)).toBe(true);
    expect(new Set(a.rounds.map((r) => r.dy)).size).toBe(3);
    advance(a, 3);
    expect(a.rounds).toHaveLength(3);
    a.rounds.push(launch(RED, straight, home));
    a.step();
    expect(a.rounds).toHaveLength(3);
    expect(a.count(BLUE)).toBe(0);
  });
  it("disables the nearest hostile base, paints its perimeter and lets it resume", () => {
    const a = practice("thunderbolt");
    const tile = a.map.ref(54, 22);
    a.troops[RED] = CAPACITY;
    expect(a.build(RED, a.map.ref(77, 26), "prism")).toBe(true);
    expect(a.build(RED, tile, "cannon")).toBe(true);
    const far = a.cannons[1],
      near = a.cannons[2];
    advance(a, 6);
    expect(far.hp).toBe(MAX_HP);
    expect(near.hp).toBe(80);
    expect(near.disabledUntil).toBe(96);
    expect(a.map.ownerID(tile)).toBe(RED);
    expect(a.map.ownerID(tile + 1)).toBe(BLUE);
    advance(a, 89);
    expect(near.lastShot).toBeLessThan(0);
    a.step();
    expect(near.lastShot).toBe(96);
  });
  it("rolls a bounded five-tile strip from the live border", () => {
    const a = practice("roller");
    advance(a, 10);
    expect(a.rollers).toHaveLength(1);
    expect(a.changed).toHaveLength(0);
    advance(a, 140);
    expect(a.rollers).toHaveLength(0);
    for (let y = 20; y <= 24; y++)
      for (let x = 46; x < 61; x++)
        expect(a.map.ownerID(a.map.ref(x, y))).toBe(BLUE);
    expect(a.map.ownerID(a.map.ref(57, 25))).toBe(RED);
    expect(a.map.ownerID(a.map.ref(65, 22))).toBe(RED);
  });
  it("applies the Recruiter bonus only while active", () => {
    const a = practice("recruiter");
    expect(a.income(BLUE)).toBe(1.5);
    advance(a, FPS);
    expect(a.troops[BLUE]).toBeCloseTo(4.5);
    a.rounds.push(launch(RED, straight, home));
    a.step();
    expect(a.count(BLUE)).toBe(0);
    expect(a.income(BLUE)).toBeLessThan(1.1);
  });
  it("spawns a free runner every two seconds until the Barracks falls", () => {
    const a = practice("barracks");
    advance(a, 2 * FPS - 1);
    expect(a.units).toHaveLength(0);
    a.step();
    expect(a.units.map((u) => u.kind)).toEqual(["runner"]);
    expect(a.troops[BLUE]).toBeCloseTo(2);
    advance(a, 2 * FPS);
    expect(a.units).toHaveLength(2);
    a.rounds.push(launch(RED, straight, home));
    advance(a, 4 * FPS);
    expect(a.cannons).toHaveLength(0);
    expect(a.units).toHaveLength(0);
  });
  it("lets a Bulldozer block a pellet and protects the field limit without partial charges", () => {
    const a = practice("bulldozer");
    a.rounds.push(launch(RED, straight, home));
    a.step();
    expect(a.units[0].hp).toBe(88);
    expect(a.map.ownerID(a.map.ref(16, 22))).toBe(BLUE);
    for (let i = 0; i < 3; i++) {
      a.troops[BLUE] = CAPACITY;
      expect(a.build(BLUE, a.map.ref(20, 22), "swarm")).toBe(true);
    }
    expect(a.unitCount(BLUE)).toBe(31);
    expect(a.weaponError(BLUE, "swarm")).toBe("troopLimit");
    const before = a.troops[BLUE];
    expect(a.build(BLUE, a.map.ref(20, 22), "swarm")).toBe(false);
    expect(a.troops[BLUE]).toBe(before);
    while (a.unitCount(BLUE) < MAX_TROOPS)
      expect(a.build(BLUE, a.map.ref(20, 22), "runner")).toBe(true);
    expect(a.weaponError(BLUE, "runner")).toBe("troopLimit");
  });
});
