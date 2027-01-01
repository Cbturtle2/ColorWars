type Point = { x: number; y: number };
type Project = (x: number, y: number, z: number) => Point;
type Ctx = CanvasRenderingContext2D;

function quad(c: Ctx, a: Point, b: Point, d: Point, e: Point) {
  c.beginPath();
  c.moveTo(a.x, a.y);
  c.lineTo(b.x, b.y);
  c.lineTo(d.x, d.y);
  c.lineTo(e.x, e.y);
  c.closePath();
}

// Outward faces wind clockwise after projection into screen coordinates.
function visible(a: Point, b: Point, d: Point) {
  return (b.x - a.x) * (d.y - a.y) > (b.y - a.y) * (d.x - a.x);
}

export function drawTileFlip(
  c: Ctx,
  project: Project,
  x: number,
  y: number,
  progress: number,
  from: string,
  to: string,
): void {
  const nw = project(x - 0.5, y - 0.5, 0);
  const ne = project(x + 0.5, y - 0.5, 0);
  const se = project(x + 0.5, y + 0.5, 0);
  const sw = project(x - 0.5, y + 0.5, 0);
  // Turn around the axis running into the screen. In portrait the camera
  // looks along world X, so rotate the local frame a quarter turn.
  const portrait = Math.abs(ne.x - nw.x) < Math.abs(sw.x - nw.x);
  const point = (u: number, v: number, z: number) =>
    portrait ? project(x - v, y + u, z) : project(x + u, y + v, z);
  const t = Math.max(0, Math.min(1, progress));
  const lift = 4 * t * (1 - t);
  const angle = Math.PI * t;
  const co = Math.cos(angle),
    si = lift === 0 ? 0 : Math.sin(angle);
  // The sides emerge from the recess and tuck back in as the slab settles.
  // Keep the low corner clear of the ground throughout the rotation.
  const depth = 0.077 * Math.min(1, 3 * lift);
  const height = 0.5 * si + depth * Math.abs(co) + 0.18 * lift;
  const corner = (u: number, v: number, z: number) =>
    point(u * co - z * si, v, height + u * si + z * co);

  c.save();
  const alpha = c.globalAlpha;
  c.lineJoin = "round";
  if (lift > 0) {
    // The board cache already holds the new color. Shade the recess, then
    // project the turning slab's shadow down and right within that cell.
    quad(c, nw, ne, se, sw);
    c.fillStyle = "#061b3d";
    c.globalAlpha = alpha * 0.31 * lift;
    c.fill();
    const shift = 0.115 * lift;
    const extent = Math.min(
      0.49 - shift,
      0.5 * Math.abs(co + 0.28 * si) + depth * Math.abs(0.28 * co - si),
    );
    const back = -0.49 + 0.19 * lift;
    quad(
      c,
      point(shift - extent, back, 0),
      point(shift + extent, back, 0),
      point(shift + extent, 0.48, 0),
      point(shift - extent, 0.48, 0),
    );
    c.globalAlpha = alpha * 0.32 * lift;
    c.fill();
    c.lineWidth = 0.08;
    c.strokeStyle = "#061b3d50";
    c.stroke();
  }

  // The two rings of vertices belong to the outgoing and incoming paint.
  const nw0 = corner(-0.5, -0.5, depth),
    ne0 = corner(0.5, -0.5, depth);
  const se0 = corner(0.5, 0.5, depth),
    sw0 = corner(-0.5, 0.5, depth);
  const nw1 = corner(-0.5, -0.5, -depth),
    ne1 = corner(0.5, -0.5, -depth);
  const se1 = corner(0.5, 0.5, -depth),
    sw1 = corner(-0.5, 0.5, -depth);
  function face(
    p: Point,
    q: Point,
    r: Point,
    s: Point,
    color: string,
    light: number,
    bevel = false,
  ) {
    if (!visible(p, q, r)) return;
    quad(c, p, q, r, s);
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.fill();
    if (light !== 0) {
      c.globalAlpha = alpha * Math.abs(light);
      c.fillStyle = light > 0 ? "#fff9de" : "#071e44";
      c.fill();
    }
    if (!bevel || Math.abs(co) < 0.12) return;
    // A narrow bevel catches the same upper-left light as the terrain.
    c.globalAlpha = alpha;
    c.lineWidth = 0.075;
    c.strokeStyle = "#ffffff52";
    c.beginPath();
    c.moveTo(s.x, s.y);
    c.lineTo(p.x, p.y);
    c.lineTo(q.x, q.y);
    c.stroke();
    c.strokeStyle = "#1224544d";
    c.beginPath();
    c.moveTo(q.x, q.y);
    c.lineTo(r.x, r.y);
    c.lineTo(s.x, s.y);
    c.stroke();
  }
  const edge = t < 0.5 ? from : to;
  if (depth > 0) {
    face(sw0, se0, se1, sw1, edge, -0.48);
    face(ne0, nw0, nw1, ne1, edge, -0.36);
    face(se0, ne0, ne1, se1, edge, 0.32 * si - 0.12);
    face(nw0, sw0, sw1, nw1, edge, -0.5);
  }
  face(nw0, ne0, se0, sw0, from, 0.15 * si, true);
  face(ne1, nw1, sw1, se1, to, -0.31 * si, true);
  c.restore();
}
