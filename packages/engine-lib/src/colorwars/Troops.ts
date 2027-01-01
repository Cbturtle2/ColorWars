import type { GameMapImpl } from "../game/GameMapImpl";
import type { Point, Side, TroopKind } from "./Arena";

export const SWARM_SIZE = 10;
export const troopHP: Record<TroopKind, number> = {
  runner: 16,
  bulldozer: 96,
  swarm: 8,
};
export const troopRadius: Record<TroopKind, number> = {
  runner: 0.72,
  bulldozer: 1.55,
  swarm: 0.48,
};

// Distances are in tiles per simulation tick. Friendly travel costs no paint.
export const speed = { runner: 1 / 4, bulldozer: 1 / 12, swarm: 1 / 5 };
const paint = { runner: 24, bulldozer: 96, swarm: 6 };

export interface Troop extends Point {
  kind: TroopKind;
  side: Side;
  dx: number;
  dy: number;
  hp: number;
  paint: number;
  target: Point | null;
  route: number[];
}

export function spawnTroops(
  kind: TroopKind,
  side: Side,
  at: Point,
  target: Point,
): Troop[] {
  const x = target.x - at.x,
    y = target.y - at.y;
  const distance = Math.sqrt(x * x + y * y);
  const count = kind === "swarm" ? SWARM_SIZE : 1;
  return Array.from({ length: count }, (_, i) => {
    // Fan out around the current front. Use a rational rotation so the
    // paths are reproducible on every platform.
    const k = (i - (count - 1) / 2) * 0.09;
    const len = distance * (1 + k * k);
    return {
      x: at.x,
      y: at.y,
      side,
      kind,
      dx: len ? ((1 - k * k) * x - 2 * k * y) / len : 0,
      dy: len ? ((1 - k * k) * y + 2 * k * x) / len : 0,
      hp: troopHP[kind],
      paint: paint[kind],
      target,
      route: [],
    };
  });
}

// When the front recedes or the unit reaches a bay, follow the shortest
// dry route back into action. Keep the path in reverse order for pop().
function reroute(unit: Troop, map: GameMapImpl, start: number) {
  const parent = new Map<number, number>();
  const queue = [start];
  const neighbors: number[] = [];
  parent.set(start, start);
  for (let i = 0; i < queue.length; i++) {
    const here = queue[i];
    const n = map.neighbors4(here, neighbors);
    for (let j = 0; j < n; j++) {
      const next = neighbors[j];
      if (!map.isLand(next) || parent.has(next)) continue;
      parent.set(next, here);
      if (map.ownerID(next) !== unit.side) {
        for (let t = next; t !== start; t = parent.get(t)!) unit.route.push(t);
        return;
      }
      queue.push(next);
    }
  }
}

function needsRoute(
  unit: Troop,
  map: GameMapImpl,
  from: number,
  x: number,
  y: number,
) {
  // An ally may have closed the gap while this unit was still approaching.
  if (unit.route.length) return map.ownerID(unit.route[0]) === unit.side;
  if (!map.isValidCoord(x, y) || (!unit.dx && !unit.dy)) return true;
  const ahead = map.ref(x, y);
  if (ahead === from) return false;
  if (!map.isLand(ahead)) return true;
  // A diagonal step must not cut across a wet corner.
  const col = map.x(from),
    row = map.y(from);
  if (
    col !== x &&
    row !== y &&
    (!map.isLand(map.ref(x, row)) || !map.isLand(map.ref(col, y)))
  )
    return true;
  if (map.ownerID(ahead) !== unit.side) return false;
  if (!unit.target) return true;
  const { x: tx, y: ty } = unit.target;
  // Swarm members scatter to either side of their common target before
  // choosing individual paths. Keep them apart when the center changes hands.
  if (unit.kind === "swarm")
    return (tx - unit.x) * unit.dx + (ty - unit.y) * unit.dy <= 0;
  return map.ownerID(map.ref(Math.floor(tx), Math.floor(ty))) === unit.side;
}

export function advanceTroop(
  unit: Troop,
  map: GameMapImpl,
  claim: (side: Side, tile: number) => void,
): boolean {
  if (unit.hp <= 0 || unit.paint <= 0) return false;
  const step = speed[unit.kind];
  const here = map.ref(Math.floor(unit.x), Math.floor(unit.y));
  let x = unit.x + unit.dx * step,
    y = unit.y + unit.dy * step;
  if (needsRoute(unit, map, here, Math.floor(x), Math.floor(y))) {
    unit.target = null;
    unit.route.length = 0;
    reroute(unit, map, here);
    if (!unit.route.length) return false;
  }
  if (unit.route.length) {
    const goal = unit.route[unit.route.length - 1];
    const tx = map.x(goal) + 0.5,
      ty = map.y(goal) + 0.5;
    const vx = tx - unit.x,
      vy = ty - unit.y;
    const distance = Math.sqrt(vx * vx + vy * vy);
    unit.dx = vx / distance;
    unit.dy = vy / distance;
    if (distance <= step + 1e-9) {
      unit.route.pop();
      x = tx;
      y = ty;
    } else {
      x = unit.x + unit.dx * step;
      y = unit.y + unit.dy * step;
    }
  }
  unit.x = x;
  unit.y = y;
  const col = Math.floor(x),
    row = Math.floor(y);
  if (map.ref(col, row) === here) return true;

  const width = unit.kind === "bulldozer" ? 1 : 0;
  const horizontal = Math.abs(unit.dx) >= Math.abs(unit.dy);
  for (let i = -width; i <= width && unit.paint > 0; i++) {
    const cx = horizontal ? col : col + i,
      cy = horizontal ? row + i : row;
    if (!map.isValidCoord(cx, cy)) continue;
    const tile = map.ref(cx, cy);
    if (!map.isLand(tile) || map.ownerID(tile) === unit.side) continue;
    claim(unit.side, tile);
    unit.paint--;
    unit.target = null;
    unit.route.length = 0;
  }
  return unit.paint > 0;
}
