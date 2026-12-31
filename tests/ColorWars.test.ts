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
  preview,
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
  it("has a fair opening and waits for a real shot", () => {
    const a = new Arena();
    expect(a.land[BLUE]).toEqual(a.land[RED]);
    for (let i = 0; i < WIDTH * HEIGHT; i++) {
      const mirror = WIDTH * HEIGHT - 1 - i;
      expect(a.map.isLand(i)).toBe(a.map.isLand(mirror));
      expect(a.map.ownerID(i)).toBe([0, RED, BLUE][a.map.ownerID(mirror)]);
    }
    advance(a, 5 * FPS);
    expect(a.ticks).toBe(0);
    expect(a.fire(BLUE, "single", { x: 0, y: 0 })).toBe(false);
    expect(a.started).toBe(false);
  });
  it("spends one troop, captures only the first foreign tile and removes the shot", () => {
    const a = practice();
    const initial = a.land[BLUE];
    const income = a.income(BLUE);
    for (let i = 0; i < 6; i++) {
      expect(a.fire(BLUE, "single", straight)).toBe(true);
      if (!i) expect(a.troops[BLUE]).toBe(11);
      expect(a.fire(BLUE, "single", straight)).toBe(false);
      advance(a, FPS);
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
    const dir = { x: 7, y: -12 };
    const p = preview(a.map, BLUE, dir, 4);
    expect(p.path).toHaveLength(3);
    expect(p.path[1].y).toBeCloseTo(1);
    expect(p.target).toBe(a.map.ref(13, 7));
    const start = a.land[BLUE];
    a.fire(BLUE, "single", dir);
    advance(a, 20);
    expect(a.rounds[0].dy).toBeGreaterThan(0);
    expect(a.rounds[0].banks).toBe(1);
    expect(a.land[BLUE]).toBe(start);
    advance(a, FPS);
    expect(a.rounds).toHaveLength(0);
    expect(a.map.ownerID(p.target)).toBe(BLUE);
    expect(a.land[BLUE]).toBe(start + 1);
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
    a.fire(BLUE, "single", { x: 0, y: -1 });
    advance(a, FPS * 5);
    expect(a.rounds).toHaveLength(0);
    expect(a.land[BLUE]).toBe(a.land[RED]);
    expect(a.troops[BLUE]).toBeLessThanOrEqual(CAPACITY);
  });
  it("matches the guide for frame steps, corner crossings and both teams", () => {
    const a = practice();
    for (const side of [BLUE, RED] as const) {
      for (let i = -14; i <= 14; i++)
        for (let j = -14; j <= 14; j++) {
          if (!i && !j) continue;
          const dir = { x: i, y: j };
          const p = preview(a.map, side, dir, 4);
          const shot = launch(side, dir);
          let result: number | null = null;
          for (let k = 0; result === null && k < 500; k++)
            result = travel(a.map, shot, 0.4, 4);
          expect(result).toBe(p.target);
          if (p.target !== EXPIRED) expect(a.map.isLand(p.target)).toBe(true);
        }
    }
  });
  it("allows three distinct captures on one line via three delayed rounds", () => {
    const a = practice(),
      n = a.land[BLUE];
    a.fire(BLUE, "burst", straight);
    expect(a.troops[BLUE]).toBe(9);
    advance(a, 2 * FPS);
    expect(a.land[BLUE]).toBe(n + 3);
    expect(a.rounds).toHaveLength(0);
    a.troops[BLUE] = 4;
    expect(a.fire(BLUE, "spread", straight)).toBe(false);
    a.troops[BLUE] = 5;
    expect(a.fire(BLUE, "spread", straight)).toBe(true);
    expect(a.rounds).toHaveLength(5);
    expect(a.troops[BLUE]).toBe(0);
  });
  it("captures a cannon tile without ending the match and fires from the new base", () => {
    const a = practice();
    for (let i = 0; i < 13; i++) {
      a.fire(BLUE, "single", straight);
      advance(a, FPS);
    }
    expect(a.map.ownerID(a.map.ref(25, 7))).toBe(BLUE);
    expect(a.result).toBeNull();
    const { x, y } = a.cannons[RED];
    expect(a.map.ownerID(a.map.ref(Math.floor(x), Math.floor(y)))).toBe(RED);
    expect(a.fire(RED, "single", { x: -1, y: 0 })).toBe(true);
    expect(a.rounds[0]).toMatchObject({ x, y });
  });
  it("ends at the territory goal and freezes the result", () => {
    const a = new Arena({ ...defaultRules, opponent: 0, income: 4 });
    for (let i = 0; i < 80 && !a.result; i++) {
      a.fire(BLUE, "spread", { x: 5, y: (i % 11) - 5 });
      advance(a, FPS);
    }
    expect(a.result).toEqual({ winner: BLUE, reason: "land" });
    const ticks = a.ticks;
    advance(a, 2 * FPS);
    expect(a.ticks).toBe(ticks);
    expect(a.fire(BLUE, "single", straight)).toBe(false);
  });
  it("scores timeouts and lets the rival take territory", () => {
    const a = new Arena({ ...defaultRules, seconds: 10 });
    a.fire(BLUE, "single", { x: 0, y: -1 });
    advance(a, 10 * FPS);
    expect(a.result).toEqual({ winner: RED, reason: "time" });
  });
});
