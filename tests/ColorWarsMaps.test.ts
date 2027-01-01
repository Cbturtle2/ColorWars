import {
  Arena,
  defaultRules,
  makeIsland,
  mapNames,
  SCALE,
} from "@openfront/engine-lib/colorwars/Arena";
import { describe, expect, it } from "vitest";

type Island = ReturnType<typeof makeIsland>;

function islandData(map: Island) {
  return Uint8Array.from({ length: map.width() * map.height() }, (_, t) =>
    map.isLand(t) ? map.ownerID(t) : 255,
  );
}

// Walk from one tile per side. The walk must cover that side's entire share
// without crossing water or another player's territory.
function reachable(map: Island, start: number, wholeMap = false) {
  const queue = [start];
  const visited = new Set(queue);
  const owner = map.ownerID(start);
  for (const tile of queue) {
    for (const t of map.neighbors(tile)) {
      if (visited.has(t) || !map.isLand(t)) continue;
      if (!wholeMap && map.ownerID(t) !== owner) continue;
      visited.add(t);
      queue.push(t);
    }
  }
  return visited.size;
}

describe("ColorWars islands", () => {
  it("uses the seed to resolve Random consistently in both the preview and arena", () => {
    expect(defaultRules.map).toBe(0);
    const choices = new Set<number>();
    for (let seed = 0; seed < 24; seed++) {
      const a = new Arena(defaultRules, seed);
      choices.add(a.mapId);
      expect(islandData(a.map)).toEqual(islandData(makeIsland(2, 0, seed)));
    }
    expect(choices.size).toBe(mapNames.length - 1);
    expect(choices.has(0)).toBe(false);
  });

  it.each(mapNames.slice(1))(
    "%s scales with player count and has fair, connected starts",
    (name) => {
      const id = mapNames.indexOf(name);
      let last = 0;
      for (let players = 2; players <= 8; players++) {
        // Include the fallback seed in the matrix for every supported layout.
        for (const seed of [0, 369, 0xffffffff]) {
          const map = makeIsland(players, id, seed);
          const tiles = islandData(map);
          const count = map.numLandTiles();
          expect(count).toBeGreaterThan(last);
          expect(count / players).toBeGreaterThan(1650);
          expect(count / players).toBeLessThan(1750);
          expect(map.width() % SCALE).toBe(0);
          expect(map.height() % SCALE).toBe(0);
          expect(reachable(map, tiles.indexOf(1), true)).toBe(count);
          const share = tiles.filter((t) => t === 1).length;
          expect(share).toBeGreaterThan(1650);
          for (let side = 1; side <= players; side++) {
            expect(tiles.filter((t) => t === side)).toHaveLength(share);
            expect(reachable(map, tiles.indexOf(side))).toBe(share);
          }
          for (let t = 0; t < tiles.length; t++) {
            const x = map.x(t),
              y = map.y(t);
            const first = map.ref(x - (x % SCALE), y - (y % SCALE));
            if (
              map.isLand(t) !== map.isLand(first) ||
              map.isLand(t) !== map.isLand(tiles.length - 1 - t)
            )
              throw new Error("Asymmetric or incomplete shore block");
          }
        }
        last = makeIsland(players, id, 0).numLandTiles();
      }
    },
  );

  it.each(mapNames.slice(1, -1))(
    "varies the %s shore between seeds",
    (name) => {
      const coast = (seed: number) =>
        islandData(makeIsland(2, mapNames.indexOf(name), seed)).map((t) =>
          Number(t === 255),
        );
      expect(coast(13)).not.toEqual(coast(934));
    },
  );

  it.each([-1, 0.5, mapNames.length])("rejects invalid layout %s", (id) => {
    expect(() => makeIsland(2, id)).toThrow(RangeError);
  });
});
