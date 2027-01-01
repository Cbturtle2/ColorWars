import type { Side } from "@openfront/engine-lib/colorwars/Arena";
import {
  advanceTroop,
  spawnTroops,
  SWARM_SIZE,
  type Troop,
} from "@openfront/engine-lib/colorwars/Troops";
import { GameMapImpl } from "@openfront/engine-lib/game/GameMapImpl";
import { LAND_BIT } from "@openfront/engine-lib/mapgen/TerrainBytes";
import { expect, it } from "vitest";

function field(
  width: number,
  height: number,
  border: number,
  water: number[] = [],
) {
  const terrain = new Uint8Array(width * height).fill(LAND_BIT);
  for (const tile of water) terrain[tile] = 0;
  const map = new GameMapImpl(
    width,
    height,
    terrain,
    terrain.length - water.length,
  );
  map.forEachTile((t) => {
    if (map.isLand(t)) map.setOwnerID(t, map.x(t) < border ? 1 : 8);
  });
  return map;
}

function play(map: GameMapImpl, troops: Troop[], ticks: number) {
  const captured: number[] = [];
  const claim = (side: Side, tile: number) => {
    expect(map.isLand(tile)).toBe(true);
    expect(map.ownerID(tile)).not.toBe(side);
    captured.push(tile);
    map.setOwnerID(tile, side);
  };
  for (let tick = 0; tick < ticks && troops.length; tick++) {
    troops = troops.filter((unit) => {
      const alive = advanceTroop(unit, map, claim);
      const cell = map.ref(Math.floor(unit.x), Math.floor(unit.y));
      if (!map.isLand(cell)) throw new Error("Troop crossed water");
      return alive;
    });
  }
  return { captured, troops };
}

it("sprints across friendly territory then claims a single lane through several colors", () => {
  const map = field(60, 5, 10);
  map.setOwnerID(map.ref(10, 2), 0);
  map.setOwnerID(map.ref(16, 2), 4);
  const units = spawnTroops(
    "runner",
    1,
    { x: 1.5, y: 2.5 },
    { x: 10.5, y: 2.5 },
  );
  const { captured, troops } = play(map, units, 240);
  expect(troops).toHaveLength(0);
  expect(captured).toEqual(
    Array.from({ length: 24 }, (_, i) => map.ref(10 + i, 2)),
  );
});

it("turns around when allies take the original target and only land behind it remains", () => {
  const map = field(8, 1, 7);
  const units = spawnTroops(
    "runner",
    1,
    { x: 3.5, y: 0.5 },
    { x: 7.5, y: 0.5 },
  );
  play(map, units, 4);
  map.setOwnerID(7, 1);
  map.setOwnerID(1, 5);
  const { captured, troops } = play(map, units, 20);
  expect(captured).toEqual([1]);
  expect(troops).toHaveLength(0);
});

it("routes around coastal channels and cannot jump disconnected islands", () => {
  const map = field(6, 3, 3, [2, 8, 4, 10, 16]);
  const units = spawnTroops(
    "runner",
    1,
    { x: 0.5, y: 0.5 },
    { x: 3.5, y: 0.5 },
  );
  const { captured, troops } = play(map, units, 160);
  expect(captured).toEqual([15, 9, 3]);
  expect(troops).toHaveLength(0);
  expect(map.ownerID(5)).toBe(8);
});

it("turns immediately if allies close a gap during a detour", () => {
  const map = field(10, 3, 9, [4]);
  const units = spawnTroops(
    "runner",
    1,
    { x: 3.5, y: 0.5 },
    { x: 9.5, y: 0.5 },
  );
  play(map, units, 3);
  for (const t of [9, 19, 29]) map.setOwnerID(t, 1);
  map.setOwnerID(2, 5);
  expect(play(map, units, 8).captured).toEqual([2]);
});

it("drives a slow three-tile swath until destroyed and skips water at the blade's edge", () => {
  const map = field(40, 5, 10, [3 * 40 + 9]);
  const units = spawnTroops(
    "bulldozer",
    8,
    { x: 10.5, y: 2.5 },
    { x: 9.5, y: 2.5 },
  );
  expect(units).toHaveLength(1);
  const unit = units[0];
  unit.hp -= 8;
  const { captured } = play(map, units, 24);
  expect(captured).toEqual([
    map.ref(9, 1),
    map.ref(9, 2),
    map.ref(8, 1),
    map.ref(8, 2),
    map.ref(8, 3),
  ]);
  unit.hp = 0;
  expect(play(map, units, 50)).toEqual({ captured: [], troops: [] });
});

it("sends ten swarm members down independent lanes with a bounded paint supply", () => {
  const run = () => {
    const map = field(60, 50, 25);
    const units = spawnTroops(
      "swarm",
      1,
      { x: 10.5, y: 25.5 },
      { x: 25.5, y: 25.5 },
    );
    expect(units).toHaveLength(SWARM_SIZE);
    expect(SWARM_SIZE).toBe(10);
    const { captured, troops } = play(map, units, 800);
    expect(troops).toHaveLength(0);
    expect(captured).toHaveLength(60);
    expect(new Set(captured.map((t) => map.y(t))).size).toBeGreaterThan(10);
    return captured;
  };
  expect(run()).toEqual(run());
});
