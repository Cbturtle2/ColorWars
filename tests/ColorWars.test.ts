import {
  Arena,
  BLUE,
  RED,
  CAPACITY,
  EXPIRED,
  FPS,
  defaultRules,
  flags,
  launch,
  BUILD_COST,
  MAX_CANNONS,
  sweep,
  travel,
  WIDTH,
  HEIGHT,
} from "@openfront/engine-lib/colorwars/Arena";
import { GameMapImpl } from "@openfront/engine-lib/game/GameMapImpl";
import { LAND_BIT } from "@openfront/engine-lib/mapgen/TerrainBytes";
import { describe, expect, it } from "vitest";

const practice = () => new Arena({ ...defaultRules, opponent: 0 });
const straight = { x: 1, y: 0 };
function advance(a: Arena, ticks: number) {
  for (let i = 0; i < ticks; i++) a.step();
}
describe("ColorWars island", () => {
  it("starts with mirrored territory and fires for both teams without input", () => {
    const a = new Arena();
    expect(a.land[BLUE]).toEqual(a.land[RED]);
    for (let i = 0; i < WIDTH * HEIGHT; i++) {
      const mirror = WIDTH * HEIGHT - 1 - i;
      expect(a.map.isLand(i)).toBe(a.map.isLand(mirror));
      expect(a.map.ownerID(i)).toBe([0, RED, BLUE][a.map.ownerID(mirror)]);
    }
    expect(a.count(BLUE)).toBe(1);
    expect(a.count(RED)).toBe(1);
    advance(a, 22);
    expect(a.rounds.map((r) => r.side)).toContain(BLUE);
    expect(a.rounds.map((r) => r.side)).toContain(RED);
    advance(a, FPS);
    expect(a.ticks).toBe(FPS + 22);
    expect(a.land[BLUE]).toBeGreaterThan(147);
    expect(a.troops[BLUE]).toBeGreaterThan(12);
  });
  it("reverses the barrel at both ends and fires along the displayed direction", () => {
    const a = practice();
    const gun = a.cannons[0];
    const start = gun.period - gun.phase;
    const middle = start + Math.floor(gun.period / 2);
    for (const t of [start, middle]) {
      const edge = sweep(gun, t).y;
      expect(Math.abs(edge)).toBeGreaterThan(1);
      for (const offset of [-10, 10])
        expect(Math.abs(sweep(gun, t + offset).y)).toBeLessThan(Math.abs(edge));
    }
    expect(sweep(gun, start).y).toBeLessThan(0);
    expect(sweep(gun, middle).y).toBeGreaterThan(0);
    expect(sweep(gun, 0)).toEqual(sweep(gun, gun.period));
    advance(a, gun.nextVolley);
    const expected = launch(BLUE, sweep(gun, a.ticks), gun);
    expect(a.rounds).toHaveLength(1);
    expect(a.rounds[0]).toMatchObject({ dx: expected.dx, dy: expected.dy });
  });
  it("builds a second autonomous cannon at the selected tile and charges once", () => {
    const a = practice();
    const tile = a.map.ref(9, 3);
    expect(a.build(BLUE, tile)).toBe(true);
    expect(a.troops[BLUE]).toBe(12 - BUILD_COST);
    expect(a.count(BLUE)).toBe(2);
    const first = a.cannons[0],
      second = a.cannons[2];
    expect(second).toMatchObject({ x: 9.5, y: 3.5, side: BLUE });
    expect(second.period).not.toBe(first.period);
    expect(sweep(first, 0)).not.toEqual(sweep(second, 0));
    expect(a.build(BLUE, a.map.ref(9, 11))).toBe(false);
    expect(a.troops[BLUE]).toBe(12 - BUILD_COST);
    advance(a, second.nextVolley);
    expect(first.lastShot).toBeGreaterThan(0);
    expect(second.lastShot).toBe(a.ticks);
    expect(a.rounds.some((r) => r.col === 9 && r.row === 3)).toBe(true);
    advance(a, 2 * FPS);
    expect(first.lastShot).toBeGreaterThan(FPS);
    expect(second.lastShot).toBeGreaterThan(FPS);
    expect(a.troops[BLUE]).toBeGreaterThan(12 - BUILD_COST);
  });
  it("rejects water, neutral, enemy, occupied, crowded and flag sites without spending troops", () => {
    const a = practice();
    for (const t of [
      -1,
      0,
      WIDTH * HEIGHT,
      a.map.ref(15, 5),
      a.map.ref(20, 6),
      a.map.ref(5, 7),
      a.map.ref(7, 9),
    ]) {
      expect(a.build(BLUE, t)).toBe(false);
    }
    for (const t of [flags[1], flags[1] - 1]) {
      a.map.setOwnerID(t, BLUE);
      expect(a.placementError(BLUE, t)).toBe("flagTile");
      expect(a.build(BLUE, t)).toBe(false);
    }
    const t = a.map.ref(8, 7);
    expect(a.placementError(BLUE, t)).toBeNull();
    a.map.setOwnerID(t, RED);
    expect(a.build(BLUE, t)).toBe(false);
    expect(a.troops[BLUE]).toBe(12);
    expect(a.count(BLUE)).toBe(1);
  });
  it("caps the number in service per team", () => {
    const a = practice();
    for (let n = 1; n <= MAX_CANNONS; n++) {
      a.troops[BLUE] = BUILD_COST;
      let t = 0;
      while (t < WIDTH * HEIGHT && a.placementError(BLUE, t)) t++;
      expect(t).toBeLessThan(WIDTH * HEIGHT);
      expect(a.build(BLUE, t)).toBe(n < MAX_CANNONS);
    }
    expect(a.count(BLUE)).toBe(MAX_CANNONS);
    expect(a.troops[BLUE]).toBe(BUILD_COST);
    expect(a.build(RED, a.map.ref(21, 3))).toBe(true);
  });
  it("lets the CPU build and fire automatically while practice keeps it idle", () => {
    const a = new Arena(),
      b = practice();
    for (const g of [a, b]) advance(g, 10 * FPS);
    expect(a.count(RED)).toBe(2);
    expect(
      a.cannons.filter((g) => g.side === RED).every((g) => g.lastShot > 0),
    ).toBe(true);
    expect(b.count(RED)).toBe(1);
    expect(b.cannons[1].lastShot).toBeLessThan(0);
    expect(b.troops[BLUE]).toBe(CAPACITY);
  });
  it("consumes each round on the first foreign tile and credits captured flags", () => {
    const a = practice();
    const initial = a.land[BLUE];
    const income = a.income(BLUE);
    for (let i = 0; i < 6; i++) {
      // Start just inside the changing border and cross it in a single step.
      a.rounds.push(launch(BLUE, straight, { x: 12.75 + i, y: 7.5 }));
      a.step();
      expect(a.rounds).toHaveLength(0);
      expect(a.map.ownerID(a.map.ref(13 + i, 7))).toBe(BLUE);
      expect(a.map.ownerID(a.map.ref(14 + i, 7))).not.toBe(BLUE);
      expect(a.land[BLUE]).toBe(initial + i + 1);
    }
    expect(a.map.ownerID(flags[1])).toBe(BLUE);
    expect(a.income(BLUE)).toBeCloseTo(
      income + 12 / a.map.numLandTiles() + 0.35,
    );
    expect(a.land[RED]).toBe(initial - 1);
    expect(a.land.reduce((n, m) => n + m)).toBe(a.map.numLandTiles());
  });
  it("bounces off the north coast without painting water or own land", () => {
    const a = practice();
    const shot = launch(BLUE, { x: 7, y: -12 });
    const banks: number[] = [];
    expect(travel(a.map, shot, 8, 4, (p) => banks.push(p.y))).toBeNull();
    expect(banks).toEqual([1]);
    expect(shot.dy).toBeGreaterThan(0);
    expect(shot.banks).toBe(1);
    expect(travel(a.map, shot, Infinity, 4)).toBe(a.map.ref(13, 7));
    expect(a.map.ownerID(a.map.ref(9, 0))).toBe(0);
  });
  it("treats an inside ocean corner as a two-axis bank", () => {
    const bytes = new Uint8Array(WIDTH * HEIGHT).fill(LAND_BIT);
    bytes[8 * WIDTH + 6] = 0;
    const map = new GameMapImpl(WIDTH, HEIGHT, bytes, bytes.length - 1);
    for (let i = 0; i < bytes.length; i++)
      if (bytes[i]) map.setOwnerID(i, BLUE);
    const shot = launch(BLUE, { x: 1, y: 1 });
    expect(travel(map, shot, 1, 4)).toBeNull();
    expect(shot.banks).toBe(1);
    expect(shot.dx).toBeLessThan(0);
    expect(shot.dy).toBeLessThan(0);
  });
  it("ends trapped rounds at the bounce limit", () => {
    const a = practice();
    const shot = launch(BLUE, { x: 0, y: -1 });
    expect(travel(a.map, shot, Infinity, 4)).toBe(EXPIRED);
    expect(shot.banks).toBe(4);
  });
  it("matches continuous travel for frame steps, corner crossings and both teams", () => {
    const a = practice();
    for (const side of [BLUE, RED] as const) {
      for (let i = -14; i <= 14; i++)
        for (let j = -14; j <= 14; j++) {
          if (!i && !j) continue;
          const dir = { x: i, y: j };
          const target = travel(a.map, launch(side, dir), Infinity, 4);
          const shot = launch(side, dir);
          let result: number | null = null;
          for (let k = 0; result === null && k < 500; k++)
            result = travel(a.map, shot, 0.4, 4);
          expect(result).toBe(target);
          if (target !== null && target !== EXPIRED)
            expect(a.map.isLand(target)).toBe(true);
        }
    }
  });
  it("finishes a burst while sweeping, then applies the new pattern automatically", () => {
    const a = practice();
    const gun = a.cannons[0];
    a.mode = "burst";
    advance(a, gun.nextVolley);
    expect(gun.burstLeft).toBe(2);
    a.mode = "spread";
    advance(a, 14);
    expect(gun.burstLeft).toBe(0);
    expect(a.rounds).toHaveLength(3);
    expect(new Set(a.rounds.map((r) => r.dy)).size).toBe(3);
    advance(a, gun.nextVolley - a.ticks);
    expect(a.rounds).toHaveLength(5);
    expect(new Set(a.rounds.map((r) => r.dy)).size).toBe(5);
    expect(a.troops[BLUE]).toBeGreaterThan(12);
  });
  it("removes a captured cannon and relocates the last one to friendly land", () => {
    const a = practice();
    const tile = a.map.ref(9, 3);
    a.build(BLUE, tile);
    for (const t of [tile, a.map.ref(5, 7)]) {
      a.rounds.push(
        launch(RED, straight, { x: a.map.x(t) + 0.5, y: a.map.y(t) + 0.5 }),
      );
      a.step();
      expect(a.map.ownerID(t)).toBe(RED);
      expect(a.count(BLUE)).toBe(1);
      const gun = a.cannons.find((g) => g.side === BLUE)!;
      expect(
        a.map.ownerID(a.map.ref(Math.floor(gun.x), Math.floor(gun.y))),
      ).toBe(BLUE);
    }
    advance(a, FPS);
    expect(a.cannons.find((g) => g.side === BLUE)!.lastShot).toBeGreaterThan(0);
  });
  it("ends at the territory goal and freezes the result", () => {
    const a = practice();
    advance(a, 120 * FPS);
    expect(a.result).toEqual({ winner: BLUE, reason: "land" });
    const ticks = a.ticks;
    advance(a, 2 * FPS);
    expect(a.ticks).toBe(ticks);
    expect(a.build(BLUE, a.map.ref(10, 7))).toBe(false);
  });
  it("scores timeouts and lets the rival take territory", () => {
    const a = new Arena({ ...defaultRules, seconds: 10 });
    const initial = a.land[RED];
    advance(a, 10 * FPS);
    expect(a.land[RED]).toBeGreaterThan(initial);
    const winner =
      a.land[RED] === a.land[BLUE]
        ? 0
        : a.land[RED] > a.land[BLUE]
          ? RED
          : BLUE;
    expect(a.result).toEqual({ winner, reason: "time" });
  });
});
