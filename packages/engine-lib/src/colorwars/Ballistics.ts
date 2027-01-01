import type { GameMapImpl } from "../game/GameMapImpl";
import type { Point, Side } from "./Arena";

export interface Round extends Point {
  dx: number;
  dy: number;
  col: number;
  row: number;
  banks: number;
  pinball?: boolean;
  split?: boolean;
  side: Side;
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

// Walk grid faces in distance order. Track the occupied cell independently of
// position so that a reflection exactly on a grid line can't enter the sea.
// null = still flying, EXPIRED = lost at sea, otherwise exactly one land tile.
export function travel(
  map: GameMapImpl,
  shot: Round,
  distance: number,
  maxBanks: number,
  onBank?: (at: Point) => void,
  stopsAt?: (tile: number) => boolean,
): number | null {
  const land = (x: number, y: number) =>
    map.isValidCoord(x, y) && map.isLand(map.ref(x, y));
  while (distance > 0) {
    const { col, row, dx, dy } = shot;
    const here = map.ref(col, row);
    if (stopsAt ? stopsAt(here) : map.ownerID(here) !== shot.side) return here;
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
    let wallX = crossesX && !land(col + sx, row);
    let wallY = crossesY && !land(col, row + sy);
    // A convex ocean corner with two dry faces reflects on both axes.
    if (crossesX && crossesY && !wallX && !wallY && !land(col + sx, row + sy)) {
      wallX = wallY = true;
    }
    if (wallX || wallY) {
      if (shot.banks >= maxBanks) return EXPIRED;
      shot.banks++;
      if (wallX) shot.dx *= -1;
      if (wallY) shot.dy *= -1;
      onBank?.({ x: shot.x, y: shot.y });
    }
    if (crossesX && !wallX) shot.col += sx;
    if (crossesY && !wallY) shot.row += sy;
    const next = map.ref(shot.col, shot.row);
    if (stopsAt ? stopsAt(next) : map.ownerID(next) !== shot.side) return next;
  }
  return null;
}

// Trace the same stepped coastline as live shots. A probe stops at the
// first non-friendly cell. Only Pinball deliberately plans a bank shot.
const rays = Array.from({ length: 48 }, (_, i) => {
  const d = (i % 12) - 6;
  return [
    { x: 6, y: d },
    { x: -d, y: 6 },
    { x: -6, y: -d },
    { x: d, y: -6 },
  ][Math.floor(i / 12)];
});

export function front(
  map: GameMapImpl,
  side: Side,
  at: Point,
  prefer?: Point,
  bank = false,
  goal?: Point,
): Point {
  let best = -1,
    score = Infinity;
  let shore: Point | undefined;
  for (const ray of rays) {
    const probe = launch(side, ray, at);
    let bounce: Point | undefined;
    const hit = travel(
      map,
      probe,
      Infinity,
      bank ? 1 : 0,
      bank
        ? (p) => {
            bounce = p;
          }
        : undefined,
    );
    if (hit === null || hit === EXPIRED) continue;
    const dx = map.x(hit) + 0.5 - at.x;
    const dy = map.y(hit) + 0.5 - at.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance === 0) continue;
    // A small bias toward the last heading prevents jitter as holes
    // open and close along otherwise equally distant stretches of front.
    const aim = bounce
      ? direction(at, bounce)
      : { x: dx / distance, y: dy / distance };
    const alignment = prefer ? prefer.x * aim.x + prefer.y * aim.y : 0;
    // Favor the shortest successful bank over direct shots. If no
    // coast leads back to enemy land the same gun can fire directly.
    const missX = map.x(hit) + 0.5 - (goal?.x ?? at.x);
    const missY = map.y(hit) + 0.5 - (goal?.y ?? at.y);
    const miss = Math.sqrt(missX * missX + missY * missY);
    const cost = miss - 3 * alignment - (bounce ? map.width() : 0);
    if (cost >= score) continue;
    score = cost;
    best = hit;
    shore = bounce;
  }
  if (shore) return shore;
  // A one-cell pocket can fall between rays. Mortars can also reach an
  // isolated headland after the visible front is completely friendly.
  if (best < 0) {
    for (let tile = 0; tile < map.width() * map.height(); tile++) {
      if (!map.isLand(tile) || map.ownerID(tile) === side) continue;
      const dx = map.x(tile) + 0.5 - at.x,
        dy = map.y(tile) + 0.5 - at.y;
      const cost = dx * dx + dy * dy;
      if (cost < score) {
        score = cost;
        best = tile;
      }
    }
  }
  return best < 0 ? at : { x: map.x(best) + 0.5, y: map.y(best) + 0.5 };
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
