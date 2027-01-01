import type { GameMapImpl } from "../game/GameMapImpl";
import type { Point, Side } from "./Arena";

export interface Round extends Point {
  dx: number;
  dy: number;
  col: number;
  row: number;
  banks: number;
  side: Side;
  shotgun?: boolean;
}

export function launch(side: Side, direction: Point, origin: Point): Round {
  const { x, y } = origin;
  const length = Math.sqrt(
    direction.x * direction.x + direction.y * direction.y,
  );
  if (!Number.isFinite(length) || length === 0)
    throw new Error("Invalid direction");
  return {
    side,
    x,
    y,
    col: Math.floor(x),
    row: Math.floor(y),
    dx: direction.x / length,
    dy: direction.y / length,
    banks: 0,
  };
}

export const EXPIRED = -1;
const EPS = 1e-9;

function land(map: GameMapImpl, x: number, y: number) {
  return (
    x >= 0 &&
    x < map.width() &&
    y >= 0 &&
    y < map.height() &&
    map.isLand(y * map.width() + x)
  );
}

// Walk grid faces in distance order. Track the occupied cell independently of
// position so that a reflection exactly on a grid line can't enter the sea.
// null = still flying, EXPIRED = lost at sea, otherwise exactly one land tile.
export function travel(
  map: GameMapImpl,
  shot: Round,
  distance: number,
  maxBanks: number,
  onBank?: (at: Point, side: Side) => void,
  stopsAt?: (tile: number) => boolean,
): number | null {
  const width = map.width();
  const here = shot.row * width + shot.col;
  if (
    distance > 0 &&
    (stopsAt ? stopsAt(here) : map.ownerID(here) !== shot.side)
  )
    return here;
  while (distance > 0) {
    const { col, row, dx, dy } = shot;
    const sx = Math.sign(dx),
      sy = Math.sign(dy);
    const tx = dx === 0 ? Infinity : (col + Number(dx > 0) - shot.x) / dx;
    const ty = dy === 0 ? Infinity : (row + Number(dy > 0) - shot.y) / dy;
    const step = Math.max(0, Math.min(tx, ty));
    const d = Math.min(distance, step);
    shot.x += dx * d;
    shot.y += dy * d;
    if (distance < step) return null;
    distance -= step;
    const crossesX = tx <= ty + EPS,
      crossesY = ty <= tx + EPS;
    let wallX = crossesX && !land(map, col + sx, row);
    let wallY = crossesY && !land(map, col, row + sy);
    // A convex ocean corner with two dry faces reflects on both axes.
    if (
      crossesX &&
      crossesY &&
      !wallX &&
      !wallY &&
      !land(map, col + sx, row + sy)
    ) {
      wallX = wallY = true;
    }
    if (wallX || wallY) {
      if (shot.banks >= maxBanks) return EXPIRED;
      shot.banks++;
      if (wallX) shot.dx *= -1;
      if (wallY) shot.dy *= -1;
      onBank?.({ x: shot.x, y: shot.y }, shot.side);
    }
    if (crossesX && !wallX) shot.col += sx;
    if (crossesY && !wallY) shot.row += sy;
    const next = shot.row * width + shot.col;
    if (stopsAt ? stopsAt(next) : map.ownerID(next) !== shot.side) return next;
  }
  return null;
}

// Both endpoints of an aim probe are tile centers and it never banks.
// Compare the next vertical and horizontal crossings as integer multiples
// of half a tile. At exact corners both side tiles must also be dry.
export function clearLine(
  map: GameMapImpl,
  side: Side,
  from: Point,
  to: Point,
  incoming?: ReadonlySet<number>,
  blocked?: (tile: number) => boolean,
) {
  const dx = Math.floor(to.x) - Math.floor(from.x),
    dy = Math.floor(to.y) - Math.floor(from.y);
  const width = map.width();
  const sx = Math.sign(dx),
    sy = Math.sign(dy) * width;
  const ax = Math.abs(dx),
    ay = Math.abs(dy);
  const end = Math.floor(to.y) * width + Math.floor(to.x);
  let tile = Math.floor(from.y) * width + Math.floor(from.x);
  let error = ay - ax;
  while (tile !== end) {
    if (error === 0) {
      if (!map.isLand(tile + sx) || !map.isLand(tile + sy)) return false;
      tile += sx + sy;
      error += 2 * (ay - ax);
    } else if (error < 0) {
      tile += sx;
      error += 2 * ay;
    } else {
      tile += sy;
      error -= 2 * ax;
    }
    if (!map.isLand(tile) || blocked?.(tile)) return false;
    // A pellet stops at the first hostile tile. Aiming beyond a reserved
    // tile cannot give a different hit.
    if (incoming && map.ownerID(tile) !== side) return !incoming.has(tile);
  }
  return true;
}

// Search outward from a tile center. A single contested tile can fall
// between any two sampled firing angles, so visit the whole perimeter.
// Stop once even the nearest point on the next ring would be farther.
export function front(
  map: GameMapImpl,
  side: Side,
  at: Point,
  prefer?: Point,
  clear?: (point: Point) => boolean,
  targets?: { frontier: ReadonlySet<number>; incoming?: ReadonlySet<number> },
): Point {
  const col = Math.floor(at.x),
    row = Math.floor(at.y);
  let best = Infinity,
    alignment = -Infinity,
    fallback = Infinity;
  let target: Point | undefined, blocked: Point | undefined;
  function visit(dx: number, dy: number) {
    const d = dx * dx + dy * dy;
    if (d > best) return;
    const x = col + dx,
      y = row + dy;
    if (!map.isValidCoord(x, y)) return;
    const tile = map.ref(x, y);
    if (!map.isLand(tile) || map.ownerID(tile) === side) return;
    // Only break exact ties with the previous heading.
    const dot = prefer ? prefer.x * dx + prefer.y * dy : 0;
    if (d === best && dot <= alignment) return;
    const point = { x: x + 0.5, y: y + 0.5 };
    if (clear && !clear(point)) {
      if (d < fallback) {
        fallback = d;
        blocked = point;
      }
      return;
    }
    best = d;
    alignment = dot;
    target = point;
  }
  if (targets) {
    for (const tile of targets.frontier) {
      if (!targets.incoming?.has(tile))
        visit(map.x(tile) - col, map.y(tile) - row);
    }
  } else {
    const limit = Math.max(map.width(), map.height());
    for (let r = 1; r < limit && r * r <= best; r++) {
      for (let i = -r; i < r; i++) {
        visit(r, i);
        visit(-i, r);
        visit(-r, -i);
        visit(i, -r);
      }
    }
  }
  // When only an isolated pocket is left, try a coastal ricochet.
  return target ?? blocked ?? at;
}

export function direction(from: Point, to: Point): Point {
  const x = to.x - from.x;
  const y = to.y - from.y;
  const len = Math.sqrt(x * x + y * y);
  return len ? { x: x / len, y: y / len } : { x: 1, y: 0 };
}

// Rotate at most about 3 degrees per tick, even when a gun must turn
// all the way around to defend land behind it.
export function turn(from: Point, to: Point): Point {
  if (from.x * to.x + from.y * to.y > 0.9987) return to;
  const k = from.x * to.y < from.y * to.x ? -0.026 : 0.026;
  const c = (1 - k * k) / (1 + k * k),
    s = (2 * k) / (1 + k * k);
  return { x: from.x * c - from.y * s, y: from.y * c + from.x * s };
}
