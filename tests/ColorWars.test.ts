import {
  Arena,
  BLUE,
  RED,
  SCALE,
  FPS,
  PELLET_SPEED,
  GOAL,
  CAPACITY,
  MAX_HP,
  FRAGMENTS,
  MORTAR_RADIUS,
  MORTAR_START,
  defaultRules,
  kinds,
  mapNames,
  weapons,
  sweep,
  launch,
  travel,
  EXPIRED,
  type Kind,
} from "@openfront/engine-lib/colorwars/Arena";
import { clearLine } from "@openfront/engine-lib/colorwars/Ballistics";
import { GameMapImpl } from "@openfront/engine-lib/game/GameMapImpl";
import { LAND_BIT } from "@openfront/engine-lib/mapgen/TerrainBytes";
import { describe, expect, it } from "vitest";

// The original two-player grid is the baseline for the trajectory fixtures.
const classicRules = { ...defaultRules, map: mapNames.indexOf("classic") };
function owned(a: Arena) {
  for (let t = 0; t < a.tileCount; t++) if (a.map.ownerID(t) === BLUE) return t;
  throw new Error("No blue territory");
}
const WIDTH = 93,
  HEIGHT = 45;
const straight = { x: 1, y: 0 };
const home = { x: 16.5, y: 22.5 };
function advance(a: Arena, ticks: number) {
  for (let i = 0; i < ticks; i++) a.step();
}
function until(a: Arena, done: () => boolean, limit = 3 * FPS) {
  for (let i = 0; i < limit && !done(); i++) a.step();
  expect(done()).toBe(true);
}
function practice(kind: Kind = "cannon") {
  const a = new Arena({ ...classicRules, opponent: 0 });
  expect(a.build(BLUE, a.map.ref(16, 22), kind)).toBe(true);
  return a;
}
describe("ColorWars deployment", () => {
  it("waits with equal land, an empty island and a stopped clock until the first valid placement", () => {
    const a = new Arena(classicRules);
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
    expect(a.elapsedSeconds).toBe(0);
    expect(a.energy).toEqual([0, 10, 10]);
    expect(a.build(BLUE, a.map.ref(20, 10), "starburst")).toBe(true);
    expect(a.count(RED)).toBe(0);
    advance(a, FPS);
    expect(a.count(RED)).toBe(1);
    expect(a.rounds.some((r) => r.side === RED)).toBe(true);
    expect(a.elapsedSeconds).toBe(1);
  });
  it.each(kinds)("allows %s as a first build and charges once", (kind) => {
    const a = practice(kind);
    expect(a.cannons[0]).toMatchObject({ ...home, kind, side: BLUE });
    expect(a.started).toBe(true);
    expect(a.build(BLUE, a.map.ref(62, 22), "cannon")).toBe(false);
    expect(a.energy[BLUE]).toBe(10 - weapons[kind].cost);
    advance(a, 10 * FPS);
    expect(a.count(RED)).toBe(0);
    if (weapons[kind].interval > 0)
      expect(a.cannons[0].lastShot).toBeGreaterThan(0);
    expect(a.energy[BLUE]).toBeGreaterThan(10 - weapons[kind].cost);
  });
  it("rejects invalid terrain, moved borders and nearby weapons without spending", () => {
    const a = practice();
    a.energy[BLUE] = CAPACITY;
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
    expect(a.energy[BLUE]).toBe(CAPACITY);
    expect(a.count(BLUE)).toBe(1);
  });
  it("lets both teams keep building beyond six while charging the full price", () => {
    const a = practice();
    for (const side of a.players) {
      for (let n = 0; n < 12; n++) {
        a.energy[side] = CAPACITY;
        let t = 0;
        while (t < a.tileCount && a.placementError(side, t)) t++;
        expect(t).toBeLessThan(a.tileCount);
        const kind = kinds[n % kinds.length];
        expect(a.build(side, t, kind)).toBe(true);
        expect(a.energy[side]).toBe(CAPACITY - weapons[kind].cost);
        expect(a.placementError(side, t)).toBe("tooClose");
      }
      a.energy[side] = 0;
      expect(a.weaponError(side, "cannon")).toBe("low");
    }
    expect(a.count(BLUE)).toBe(13);
    expect(a.count(RED)).toBe(12);
    advance(a, 6);
    expect(a.cannons[0].period).not.toBe(a.cannons[1].period);
    expect(a.shells).toHaveLength(6);
    expect(a.pods).toHaveLength(4);
  });
  it("waits when every site on the computer's land is occupied", () => {
    const a = new Arena(classicRules);
    expect(a.build(BLUE, a.map.ref(16, 22), "generator")).toBe(true);
    for (let t = 0; t < a.tileCount; t++)
      if (!a.placementError(RED, t)) {
        a.energy[RED] = CAPACITY;
        expect(a.build(RED, t, "generator")).toBe(true);
      }
    expect(a.count(RED)).toBeGreaterThan(6);
    const built = a.count(RED);
    a.energy[RED] = CAPACITY;
    advance(a, FPS);
    expect(a.count(RED)).toBe(built);
    expect(a.energy[RED]).toBe(CAPACITY);
  });
  it.each(kinds)("keeps an undamaged %s active past 24 seconds", (kind) => {
    const a = practice(kind);
    const gun = a.cannons[0];
    advance(a, 30 * FPS);
    expect(a.cannons).toEqual([gun]);
    expect(gun.hp).toBe(MAX_HP);
    if (weapons[kind].interval) expect(gun.lastShot).toBeGreaterThan(24 * FPS);
  });
  it("lets every side bank up to 100 energy with or without generators", () => {
    const a = practice("generator");
    advance(a, 30 * FPS);
    expect(a.energy[BLUE]).toBeCloseTo(48);
    expect(a.energy[RED]).toBeCloseTo(40);
    advance(a, 70 * FPS);
    expect(a.energy.slice(1)).toEqual([100, 100]);
  });
  it("keeps overlapping placement exclusions until both structures fall", () => {
    const a = practice("generator");
    a.energy[BLUE] = CAPACITY;
    expect(a.build(BLUE, a.map.ref(24, 22), "generator")).toBe(true);
    const middle = a.map.ref(20, 22);
    expect(a.placementError(BLUE, middle)).toBe("tooClose");
    a.rounds.push(launch(RED, straight, home));
    a.step();
    expect(a.placementError(BLUE, middle)).toBe("tooClose");
    expect(a.placementError(BLUE, a.map.ref(15, 22))).toBeNull();
    a.rounds.push(launch(RED, straight, { x: 24.5, y: 22.5 }));
    a.step();
    expect(a.placementError(BLUE, middle)).toBeNull();
  });
  it("chips health on the casing and clears the site at zero without needing to capture the center", () => {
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
    const tile = a.map.ref(52, 22);
    expect(a.build(RED, tile, "generator")).toBe(true);
    const target = a.cannons[1];
    until(a, () => a.impacts.some((hit) => hit.effect === "mortar"));
    expect(target.hp).toBe(MAX_HP - 35);
    expect(a.map.ownerID(tile)).toBe(RED);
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
  it("fires five Shotgun pellets at once every fifth Cannon interval", () => {
    const a = practice("shotgun");
    const gun = a.cannons[0];
    const bursts: number[] = [];
    for (let i = 0; i < FPS; i++) {
      a.step();
      if (gun.lastShot !== a.ticks) continue;
      bursts.push(a.ticks);
      const fresh = a.rounds.filter(
        (s) => Math.hypot(s.x - home.x, s.y - home.y) < 1,
      );
      expect(fresh).toHaveLength(5);
      expect(fresh.every((s) => s.shotgun && s.dx > 0)).toBe(true);
      expect(new Set(fresh.map((s) => s.dy)).size).toBe(5);
    }
    expect(bursts).toEqual([6, 31, 56]);
    expect(weapons.shotgun.interval).toBe(5 * weapons.cannon.interval);
  });

  it.each(kinds)(
    "applies the Shotgun bonus to weapons on a hit against %s",
    (kind) => {
      const a = practice("shotgun");
      advance(a, 6);
      a.cannons[0].nextVolley = Infinity;
      // Place a weapon in the center pellet's path after the fan has fired.
      const hit = travel(a.map, { ...a.rounds[0] }, Infinity, a.rules.banks)!;
      expect(a.build(RED, hit + 2, kind)).toBe(true);
      const target = a.cannons[1];
      target.nextVolley = Infinity;
      advance(a, 2 * FPS);
      expect(target.hp).toBe(MAX_HP - (kind === "generator" ? 8 : 16));
      expect(a.land[BLUE]).toBe(1674 + 5);
      expect(a.rounds).toHaveLength(0);
    },
  );

  it("sweeps a broad arc and launches up to twelve slow pellets per second", () => {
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
    const first = a.rounds[0];
    expect(first.dx * shot.dx + first.dy * shot.dy).toBeGreaterThan(0.98);
    expect(Math.hypot(first.x - gun.x, first.y - gun.y)).toBeCloseTo(18 / FPS);
    let shots = 0;
    for (let t = 0; t < FPS; t++) {
      a.step();
      if (gun.lastShot === a.ticks) shots++;
    }
    expect(shots).toBe(12);
    expect(a.rounds).toHaveLength(13);
    expect(Math.max(...a.rounds.map((r) => r.dy))).toBeGreaterThan(0.9);
    expect(new Set(a.rounds.map((r) => r.dy)).size).toBeGreaterThan(10);
  });
  it("keeps a mix of direct and banked shots in play over friendly land", () => {
    const a = practice();
    let banks = 0;
    let active = 0;
    let reflectedCaptures = 0;
    for (let i = 0; i < 10 * FPS; i++) {
      const banked = a.rounds.filter((r) => r.banks > 0);
      a.step();
      banks += a.impacts.filter((f) => f.effect === "bank").length;
      active = Math.max(active, a.rounds.length);
      for (const { tile } of a.changed) {
        if (
          banked.some(
            (r) => a.map.ref(r.col, r.row) === tile && !a.rounds.includes(r),
          )
        )
          reflectedCaptures++;
      }
    }
    expect(banks).toBeGreaterThan(30);
    expect(active).toBeGreaterThan(20);
    expect(reflectedCaptures).toBeGreaterThan(5);
    expect(a.land[BLUE]).toBeLessThan(1674 + 100);
  });
  it("gives repeated matches the same scatter but varies the fan by seed", () => {
    const fan = (seed: number) => {
      const a = new Arena({ ...classicRules, opponent: 0 }, seed);
      a.build(BLUE, a.map.ref(16, 22), "cannon");
      advance(a, FPS);
      return a.rounds.map((r) => r.dy);
    };
    expect(fan(13)).toEqual(fan(13));
    expect(fan(13)).not.toEqual(fan(14));
  });
  it("marks two tiles past the front and grows one ring per mortar impact", () => {
    const a = practice("mortar");
    const gun = a.cannons[0];
    expect(gun.target).toEqual({ x: 48.5, y: home.y });
    let previous = 0;
    for (let r = MORTAR_START; r <= MORTAR_RADIUS; r++) {
      const target = gun.target;
      expect(gun.radius).toBe(r);
      advance(a, gun.nextVolley - a.ticks);
      expect(a.shells[0]).toMatchObject({ target, radius: r });
      advance(a, a.shells[0].lands - a.ticks);
      expect(a.impacts).toContainEqual(
        expect.objectContaining({ ...target, effect: "mortar", radius: r }),
      );
      expect(a.changed.length).toBeGreaterThan(previous);
      previous = a.changed.length;
      expect(a.changed.every(({ tile }) => a.map.isLand(tile))).toBe(true);
      expect(gun.target).not.toEqual(target);
      expect(gun.target).toEqual(a.mortarTarget(BLUE, gun.tile));
    }
    expect(gun.radius).toBe(MORTAR_START);
    expect(a.income(RED)).toBeGreaterThan(a.income(BLUE));
  });
  it("lands on the last hostile tile of a narrow pocket and never overshoots a tower", () => {
    const a = practice("mortar");
    const gun = a.cannons[0];
    for (const col of [27, 28, 30]) {
      a.rounds.push(launch(RED, straight, { x: col + 0.5, y: home.y }));
    }
    a.step();
    expect(a.mortarTarget(BLUE, gun.tile)).toEqual({ x: 28.5, y: home.y });
    expect(a.build(RED, a.map.ref(27, 22), "generator")).toBe(true);
    expect(a.mortarTarget(BLUE, gun.tile)).toEqual({ x: 27.5, y: home.y });
    advance(a, gun.nextVolley - a.ticks);
    expect(a.shells[0].target).toEqual(gun.target);
  });
  it("keeps a launched shell on its marker and clips a coastal blast to dry land", () => {
    const a = new Arena({ ...classicRules, opponent: 0 });
    expect(a.build(BLUE, a.map.ref(37, 3), "mortar")).toBe(true);
    a.rounds.push(launch(RED, straight, { x: 42.5, y: 0.5 }));
    advance(a, 6);
    expect(a.shells[0].target).toEqual({ x: 42.5, y: 0.5 });
    a.rounds.push(launch(RED, straight, { x: 36.5, y: 3.5 }));
    advance(a, a.shells[0].lands - a.ticks);
    expect(a.changed.map((c) => c.tile)).toContain(a.map.ref(42, 0));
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
    until(a, () => pod.x > 75);
    expect(pod.x).toBeGreaterThan(75);
    expect(a.map.ownerID(a.map.ref(pod.col, pod.row))).toBe(RED);
    expect(a.rounds).toHaveLength(0);
    expect(a.land).toEqual(before);
    until(a, () => !a.pods.includes(pod));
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
    until(a, () => a.rounds.length === 0);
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
    until(a, () => !a.pods.length);
    expect(a.rounds).toHaveLength(FRAGMENTS);
    expect(a.impacts.filter((f) => f.effect === "starburst")).toHaveLength(1);
    expect(a.land).toEqual(before);
    expect(gun.hp).toBe(MAX_HP - 24);
    advance(a, 14);
    expect(gun.hp).toBe(MAX_HP - 24);
    expect(a.map.ownerID(tile)).toBe(RED);
  });
  it("ignores its own launcher and bursts harmlessly against another friendly weapon", () => {
    const a = practice("starburst");
    a.energy[BLUE] = 10;
    advance(a, 6);
    a.build(BLUE, a.map.ref(30, 22), "mortar");
    advance(a, 9);
    expect(a.pods).toHaveLength(1);
    until(a, () => !a.pods.length);
    expect(a.cannons.every((g) => g.hp === MAX_HP)).toBe(true);
    expect(a.rounds).toHaveLength(FRAGMENTS);
  });
});

describe("Coordinated cannon fire", () => {
  const hits = (a: Arena) =>
    a.rounds.map((shot) => travel(a.map, { ...shot }, Infinity, a.rules.banks));
  it("refreshes a reservation after a tile changes hands twice in a tick", () => {
    const a = practice();
    a.energy[BLUE] = CAPACITY;
    expect(a.build(BLUE, a.map.ref(24, 22), "cannon")).toBe(true);
    a.cannons[1].nextVolley = 7;
    const pocket = { x: 29.5, y: 24.5 };
    a.rounds.push(launch(RED, straight, pocket));
    advance(a, 5);
    const through = launch(BLUE, straight, { ...pocket, x: 29.8 });
    a.rounds.push(
      launch(BLUE, straight, pocket),
      through,
      launch(RED, straight, pocket),
    );
    a.step();
    expect(through.col).toBe(30);
    expect(a.map.ownerID(a.map.ref(29, 24))).toBe(RED);
    a.step();
    // The shot passed through when the tile was briefly friendly. The next
    // scan can aim the second cannon at the pocket again.
    expect(hits(a)).toContain(a.map.ref(46, 24));
    expect(a.cannons[1].heading.y).toBeGreaterThan(0.3);
    expect(a.cannons[1].lastShot).toBe(7);
  });
  it("matches exact projectile travel on sight lines across every coastline", () => {
    for (let id = 1; id < mapNames.length; id++) {
      const a = new Arena({ ...defaultRules, map: id }, 68);
      const { map } = a;
      const point = (t: number) => ({ x: map.x(t) + 0.5, y: map.y(t) + 0.5 });
      const start = point(owned(a));
      const reserved = new Set<number>();
      for (let i = 0; i < a.tileCount; i += 2) reserved.add(i);
      for (let t = 0; t < a.tileCount; t += 3) {
        if (!map.isLand(t) || map.ownerID(t) === BLUE) continue;
        const end = point(t),
          delta = { x: end.x - start.x, y: end.y - start.y };
        const range = Math.sqrt(delta.x * delta.x + delta.y * delta.y);
        const hit = travel(map, launch(BLUE, delta, start), range, 0);
        const coast = travel(
          map,
          launch(BLUE, delta, start),
          range,
          0,
          undefined,
          () => false,
        );
        expect(clearLine(map, BLUE, start, end)).toBe(coast === null);
        expect(clearLine(map, BLUE, start, end, reserved)).toBe(
          hit === null || (hit !== EXPIRED && !reserved.has(hit)),
        );
      }
    }
  });
  it("reserves the whole Shotgun fan for other friendly cannons", () => {
    const a = practice("shotgun");
    a.energy[BLUE] = CAPACITY;
    expect(a.build(BLUE, a.map.ref(24, 22), "cannon")).toBe(true);
    advance(a, 6);
    const targets = hits(a);
    expect(targets).toHaveLength(6);
    expect(new Set(targets).size).toBe(6);
    expect(targets).not.toContain(EXPIRED);
  });
  it("shares destinations between cannons firing on the same tick and on later volleys", () => {
    const a = practice();
    a.energy[BLUE] = CAPACITY;
    expect(a.build(BLUE, a.map.ref(24, 22), "cannon")).toBe(true);
    advance(a, 6);
    const first = hits(a);
    expect(first).toHaveLength(2);
    expect(first[0]).not.toBe(first[1]);
    advance(a, 25);
    const predicted = hits(a);
    expect(predicted.length).toBeGreaterThan(10);
    expect(new Set(predicted).size).toBe(predicted.length);
    expect(predicted).not.toContain(EXPIRED);
  });
  it("holds fire when the entire front is covered and resumes as soon as it opens", () => {
    const a = practice();
    const gun = a.cannons[0];
    advance(a, gun.nextVolley - 1);
    for (let row = 0; row < HEIGHT; row++) {
      a.rounds.push(launch(BLUE, straight, { x: 45.5, y: row + 0.5 }));
    }
    a.step();
    expect(a.rounds).toHaveLength(HEIGHT);
    expect(gun.lastShot).toBeLessThan(0);
    a.step();
    expect(a.rounds).toHaveLength(0);
    expect(a.changed).toHaveLength(HEIGHT);
    advance(a, gun.nextVolley - a.ticks);
    expect(gun.lastShot).toBe(a.ticks);
    expect(a.map.x(hits(a)[0]!)).toBe(47);
  });
  it("does not reserve a neutral tile for the opposing team", () => {
    const a = practice();
    const control = practice();
    advance(control, 6);
    const [target] = hits(control);
    a.rounds.push(
      launch(RED, { x: -1, y: 0 }, { x: 76.5, y: a.map.y(target!) + 0.5 }),
    );
    advance(a, 6);
    expect(hits(a)).toEqual([target, target]);
  });
  it("sees a ricochet's destination without moving the live ball twice", () => {
    const a = new Arena({ ...classicRules, opponent: 0 });
    expect(a.build(BLUE, a.map.ref(19, 34), "cannon")).toBe(true);
    const bank = launch(BLUE, { x: 7, y: -12 }, home);
    const control = { ...bank };
    a.rounds.push(bank);
    advance(a, 6);
    travel(a.map, control, (6 * PELLET_SPEED) / FPS, a.rules.banks);
    expect(bank.x).toBeCloseTo(control.x);
    expect(bank.y).toBeCloseTo(control.y);
    expect(hits(a)[0]).toBe(a.map.ref(46, 34));
    expect(hits(a)[1]).not.toBe(hits(a)[0]);
  });
  it("releases the old destination when a closer tile intercepts an incoming ball", () => {
    const a = practice();
    const ball = launch(BLUE, straight, { x: 3.5, y: 22.5 });
    a.rounds.push(ball);
    advance(a, 6);
    expect(hits(a)[0]).toBe(a.map.ref(46, 22));
    a.rounds.push(launch(RED, straight, { x: 12.5, y: 22.5 }));
    advance(a, 5);
    expect(hits(a)[0]).toBe(a.map.ref(12, 22));
    until(a, () => !a.rounds.includes(ball));
    expect(a.map.ownerID(a.map.ref(12, 22))).toBe(BLUE);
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
    const a = new Arena(classicRules);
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
    expect(travel(new Arena(classicRules).map, shot, Infinity, 4)).toBe(
      EXPIRED,
    );
    expect(shot.banks).toBe(4);
  });
  it("agrees on continuous and stepped travel even at corners and on both teams", () => {
    const a = new Arena(classicRules);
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
    expect(() => new Arena({ ...classicRules, players })).toThrow(RangeError);
  });
  it("adds playable land for every player count and keeps the coast on full blocks", () => {
    let previous = 0;
    for (let players = 2; players <= 8; players++) {
      const arena = new Arena({ ...classicRules, players });
      const { map } = arena;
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
      const a = new Arena({ ...classicRules, players });
      expect(a.players.length).toBe(players);
      expect(a.land[0]).toBe(a.map.numLandTiles() % players);
      const share = Math.floor(a.map.numLandTiles() / players);
      expect(a.land.slice(1)).toEqual(Array(players).fill(share));
      advance(a, FPS);
      expect(a.cannons).toHaveLength(0);
      expect(a.leader()).toBe(0);
      expect(a.build(BLUE, owned(a), "mortar")).toBe(true);
      const target = a.mortarTarget(BLUE, a.cannons[0].tile);
      expect(target).toEqual(a.cannons[0].target);
      expect(
        a.map.ownerID(a.map.ref(Math.floor(target.x), Math.floor(target.y))),
      ).not.toBe(BLUE);
      expect(
        a.map.isLand(a.map.ref(Math.floor(target.x), Math.floor(target.y))),
      ).toBe(true);
      expect(a.energy.slice(2)).toEqual(Array(players - 1).fill(10));
      advance(a, FPS);
      for (const side of a.players) {
        expect(a.count(side)).toBe(1);
        const gun = a.cannons.find((g) => g.side === side)!;
        expect(a.map.ownerID(gun.tile)).toBe(side);
        expect(gun.lastShot).toBeGreaterThan(0);
        expect(a.energy[side]).toBeLessThan(6);
      }
    },
  );
  it("keeps ownership, scores and weapons consistent throughout an eight-player match", () => {
    const play = () => {
      const a = new Arena({ ...classicRules, players: 8, seconds: 30 }, 653);
      expect(a.build(BLUE, owned(a), "starburst")).toBe(true);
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
      expect(a.result).toBeNull();
      expect(a.goal).toBe(GOAL);
      return a.land;
    };
    expect(play()).toEqual(play());
  });
  it("keeps tied leaders playing even below their share until one wins", () => {
    const a = new Arena({
      ...classicRules,
      players: 8,
      seconds: 1,
      opponent: 0,
    });
    expect(a.build(BLUE, owned(a), "generator")).toBe(true);
    const take = (side: 5 | 8) => {
      const tile = owned(a);
      a.rounds.push(
        launch(side, straight, {
          x: a.map.x(tile) + 0.5,
          y: a.map.y(tile) + 0.5,
        }),
      );
      a.step();
    };
    take(8);
    expect(a.leader()).toBe(8);
    a.ticks = (1 + 3 * (GOAL - 12)) * FPS - 1;
    take(5);
    expect(a.goal).toBe(12);
    expect(a.leader()).toBe(0);
    expect(a.result).toBeNull();
    take(5);
    expect(a.result).toEqual({ winner: 5, reason: "land" });
  });
});

describe("Match outcomes", () => {
  it("needs at least 90% of the land before overtime", () => {
    const a = practice("generator");
    const total = a.map.numLandTiles();
    a.land[BLUE] = Math.ceil(total * 0.9) - 1;
    a.land[RED] = total - a.land[0] - a.land[BLUE];
    a.step();
    expect(a.result).toBeNull();
    a.land[BLUE]++;
    a.land[RED]--;
    a.step();
    expect(a.result).toEqual({ winner: BLUE, reason: "land" });
  });
  it("lets the opponent retake ground, reach the territory goal and freeze play", () => {
    const a = new Arena(classicRules);
    a.build(BLUE, a.map.ref(15, 22), "cannon");
    let recaptured = false;
    const blue = new Set<number>();
    while (!a.result && a.ticks < 120 * FPS) {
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
  it("lowers the goal by one point every three seconds of overtime until the leader qualifies", () => {
    const a = new Arena({ ...classicRules, seconds: 5, opponent: 0 });
    a.build(BLUE, a.map.ref(23, 22), "generator");
    a.rounds.push(launch(BLUE, straight, { x: 46.5, y: 22.5 }));
    advance(a, 5 * FPS);
    expect(a.leader()).toBe(BLUE);
    expect(a.result).toBeNull();
    advance(a, 3 * FPS - 1);
    expect(a.goal).toBe(90);
    a.step();
    expect(a.goal).toBe(89);
    advance(a, (GOAL - 1 - 50) * 3 * FPS);
    expect(a.goal).toBe(50);
    expect(a.result).toBeNull();
    advance(a, 3 * FPS);
    expect(a.goal).toBe(49);
    expect(a.result).toEqual({ winner: BLUE, reason: "land" });
  });
});

describe("Target selection and new deployments", () => {
  it("steers the fan toward a nearer pocket without snapping or pausing fire", () => {
    const a = practice();
    expect(a.build(RED, a.map.ref(47, 22), "generator")).toBe(true);
    const [gun, tower] = a.cannons;
    advance(a, 10);
    expect(gun.heading.x).toBeCloseTo(1);
    a.rounds.push(launch(RED, straight, { x: 14.5, y: 14.5 }));
    until(a, () => gun.heading.y < -0.95, FPS);
    expect(tower.hp).toBe(MAX_HP);
    expect(gun.forward.x).toBeGreaterThan(0.95);
    const last = gun.lastShot;
    advance(a, 20);
    expect(gun.lastShot).toBeGreaterThan(last);
    expect(gun.forward.y).toBeLessThan(-0.7);
  });
  it("resumes the main sweep once a ricochet is on course to clear a rear pocket", () => {
    const a = practice();
    const gun = a.cannons[0];
    a.rounds.push(launch(RED, straight, { x: 7.5, y: 22.5 }));
    advance(a, 6);
    expect(gun.heading.x).toBeLessThan(-0.99);
    expect(gun.forward.x).toBeGreaterThan(0.95);
    const pocket = a.map.ref(7, 22);
    until(a, () => gun.heading.x > 0.95);
    const intercept = a.rounds.find(
      (shot) => travel(a.map, { ...shot }, Infinity, a.rules.banks) === pocket,
    );
    expect(intercept).toBeDefined();
    expect(a.map.ownerID(pocket)).toBe(RED);
    until(a, () => a.map.ownerID(pocket) === BLUE);
    expect(intercept!.banks).toBeGreaterThan(0);
  });
  it.each(["cannon", "mortar", "starburst"] as const)(
    "aims %s at a one-cell incursion off the old scan angles ahead of a distant base",
    (kind) => {
      const a = practice(kind);
      expect(a.build(RED, a.map.ref(55, 25), "generator")).toBe(true);
      const spot = { x: 5.5, y: 19.5 };
      a.rounds.push(launch(RED, straight, spot));
      advance(a, 6);
      if (kind === "mortar") expect(a.shells[0].target).toEqual(spot);
      else {
        const dir =
          kind === "starburst"
            ? { x: a.pods[0].dx, y: a.pods[0].dy }
            : a.cannons[0].heading;
        expect(dir.x).toBeLessThan(-0.9);
        expect(dir.y / dir.x).toBeCloseTo(3 / 11, 1);
      }
    },
  );
  it("picks a closer tower by its casing", () => {
    const a = practice();
    a.rounds.push(
      launch(RED, straight, { x: 27.5, y: 21.5 }),
      launch(RED, straight, { x: 6.5, y: 22.5 }),
    );
    a.step();
    expect(a.build(RED, a.map.ref(27, 21), "generator")).toBe(true);
    expect(a.forward(BLUE, a.cannons[0].tile).x).toBeGreaterThan(0.9);
  });
  it("steers Starburst around a friendly building while aiming at the front", () => {
    const a = practice("starburst");
    a.energy[BLUE] = 10;
    expect(a.build(BLUE, a.map.ref(34, 22), "generator")).toBe(true);
    advance(a, 6);
    expect(Math.abs(a.pods[0].dy)).toBeGreaterThan(0.14);
    advance(a, 55);
    expect(a.pods[0].x).toBeGreaterThan(46);
  });
  it("rewards adding generators with diminishing gains, without a hard limit", () => {
    const a = practice("generator");
    a.energy[BLUE] = CAPACITY;
    let last = a.income(BLUE);
    let previousBonus = last - 1;
    for (const x of [23, 30, 37]) {
      expect(a.build(BLUE, a.map.ref(x, 22), "generator")).toBe(true);
      const rate = a.income(BLUE);
      expect(rate).toBeGreaterThan(last);
      expect(rate - last).toBeLessThan(previousBonus);
      previousBonus = rate - last;
      last = rate;
    }
    expect(last).toBeCloseTo(2);
    a.rounds.push(launch(RED, straight, home));
    a.step();
    expect(a.income(BLUE)).toBeLessThan(last);
  });
  it("applies the Generator bonus only while active", () => {
    const a = practice("generator");
    expect(a.income(BLUE)).toBe(1.5);
    advance(a, FPS);
    expect(a.energy[BLUE]).toBeCloseTo(4.5);
    a.rounds.push(launch(RED, straight, home));
    a.step();
    expect(a.count(BLUE)).toBe(0);
    expect(a.income(BLUE)).toBeLessThan(1.1);
  });
});
