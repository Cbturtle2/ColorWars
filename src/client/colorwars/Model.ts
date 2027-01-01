import type { Style } from "./Style";

export const paints = [
  "team",
  "shade",
  "light",
  "ink",
  "steel",
  "gold",
  "white",
  "glass",
  "red",
  "orange",
  "brown",
  "sand",
  "green",
] as const;
export type Paint = (typeof paints)[number];
export type Vertex = [number, number, number];

// Miniatures occupy a three-unit square. +Y faces the viewer, Z is up.
// The orthographic camera keeps the far side legible on small cards.
export const rise = Math.sin((33 * Math.PI) / 180);
const front = Math.sqrt(1 - rise * rise);
const tau = Math.PI * 2;

export class Model {
  readonly depth: Float32Array;
  readonly material: Uint8Array;
  private readonly cos: number;
  private readonly sin: number;
  private readonly scale: number;
  constructor(
    readonly size: number,
    readonly style: Style,
    yaw: number,
  ) {
    this.depth = new Float32Array(size * size).fill(-Infinity);
    this.material = new Uint8Array(size * size);
    this.cos = Math.cos(yaw);
    this.sin = Math.sin(yaw);
    this.scale = size / 3;
  }

  private project(x: number, y: number, z: number): Vertex {
    const across = x * this.cos - y * this.sin,
      near = y * this.cos + x * this.sin;
    return [
      this.size / 2 + this.scale * across,
      this.size / 2 + this.scale * (near * rise - (z - 0.88) * front),
      this.scale * (near * front + z * rise),
    ];
  }

  // Rasterize convex faces into a shared depth buffer. Drawing order is
  // immaterial, including for an open cannon bore or overlapping limbs.
  private polygon(paint: Paint, vertices: Vertex[]) {
    const n = this.size,
      id = paints.indexOf(paint);
    let lo = n,
      hi = 0;
    for (const v of vertices) {
      lo = Math.min(lo, v[1]);
      hi = Math.max(hi, v[1]);
    }
    for (let y = Math.max(0, Math.ceil(lo)); y < Math.min(hi, n); y++) {
      let l = Infinity,
        r = -Infinity,
        zl = 0,
        zr = 0;
      let a = vertices[vertices.length - 1];
      for (const b of vertices) {
        if (a[1] > y !== b[1] > y) {
          const t = (y - a[1]) / (b[1] - a[1]);
          const x = a[0] + t * (b[0] - a[0]),
            z = a[2] + t * (b[2] - a[2]);
          if (x < l) {
            l = x;
            zl = z;
          }
          if (x > r) {
            r = x;
            zr = z;
          }
        }
        a = b;
      }
      if (l >= r) continue;
      const slope = (zr - zl) / (r - l);
      let x = Math.max(0, Math.ceil(l)),
        d = zl + (x - l) * slope;
      for (const end = Math.min(n, r); x < end; x++, d += slope) {
        const index = y * n + x;
        if (d >= this.depth[index]) {
          this.depth[index] = d;
          this.material[index] = id;
        }
      }
    }
  }
  face(paint: Paint, ...points: Vertex[]) {
    this.polygon(
      paint,
      points.map((p) => this.project(...p)),
    );
  }
  private join(paint: Paint, a: Vertex[], b: Vertex[]) {
    for (let i = 0, j = a.length - 1; i < a.length; j = i++) {
      this.polygon(paint, [a[j], a[i], b[i], b[j]]);
    }
  }
  box(
    paint: Paint,
    x: number,
    y: number,
    z: number,
    width: number,
    depth: number,
    height: number,
    bevel = 0.06,
    yaw = 0,
  ) {
    const w = width / 2,
      d = depth / 2,
      h = height / 2;
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const b =
      this.style === "block"
        ? 0
        : Math.min(w, d, h, bevel * (this.style === "clay" ? 1.75 : 1));
    const ring = (v: number, inset: number) => {
      const point = (a: number, t: number) =>
        this.project(x + a * c - t * s, y + a * s + t * c, z + v);
      const u = w - inset,
        r = d - inset,
        corner = b - inset;
      if (!b) return [point(-u, -r), point(u, -r), point(u, r), point(-u, r)];
      return [
        point(-u + corner, -r),
        point(u - corner, -r),
        point(u, -r + corner),
        point(u, r - corner),
        point(u - corner, r),
        point(-u + corner, r),
        point(-u, r - corner),
        point(-u, -r + corner),
      ];
    };
    const a = ring(-h + b, 0),
      e = ring(h - b, 0);
    this.join(paint, a, e);
    for (const dir of [-1, 1]) {
      const cap = ring(dir * h, b * 0.68);
      this.polygon(paint, cap);
      if (b) this.join(paint, dir > 0 ? e : a, cap);
    }
  }

  ball(
    paint: Paint,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry = rx,
    rz = rx,
  ) {
    if (this.style === "block") {
      for (let i = -2; i <= 2; i++) {
        const width = i === 0 ? 2 : Math.abs(i) === 2 ? 1.02 : 1.64;
        this.box(
          paint,
          x,
          y,
          z + rz * 0.4 * i,
          rx * width,
          ry * width,
          rz * 0.41,
          0,
        );
      }
      return;
    }
    if (this.style === "facet") {
      let prev: Vertex[] = [];
      for (let j = 0; j <= 5; j++) {
        const theta = (Math.PI * j) / 5;
        const ring: Vertex[] = [];
        for (let i = 0; i < 8; i++) {
          const phi = (tau * (i + 0.5 * (j % 2))) / 8;
          ring.push(
            this.project(
              x + rx * Math.sin(theta) * Math.cos(phi),
              y + ry * Math.sin(theta) * Math.sin(phi),
              z + rz * Math.cos(theta),
            ),
          );
        }
        if (j)
          for (let i = 0; i < 8; i++) {
            const k = (i + 1) % 8;
            const a = prev[i],
              b = prev[k],
              c = ring[i],
              d = ring[k];
            this.polygon(paint, [a, b, j % 2 ? c : d]);
            this.polygon(paint, [c, d, j % 2 ? b : a]);
          }
        prev = ring;
      }
      return;
    }
    // An analytic ellipsoid avoids tessellation on curved helmets and eyes.
    const [cx, cy, cz] = this.project(x, y, z);
    const n = this.size,
      radius = Math.max(rx, ry, rz) * this.scale;
    const id = paints.indexOf(paint);
    const ux = (this.sin * front) / rx,
      uy = (this.cos * front) / ry,
      uz = rise / rz;
    const aa = ux * ux + uy * uy + uz * uz;
    for (
      let row = Math.max(0, Math.ceil(cy - radius));
      row <= Math.min(n - 1, cy + radius);
      row++
    ) {
      const v = (row - cy) / this.scale;
      for (
        let col = Math.max(0, Math.ceil(cx - radius));
        col <= Math.min(n - 1, cx + radius);
        col++
      ) {
        const u = (col - cx) / this.scale;
        const ax = (this.cos * u + this.sin * rise * v) / rx,
          ay = (this.cos * rise * v - this.sin * u) / ry,
          az = (-v * front) / rz;
        const ab = ax * ux + ay * uy + az * uz;
        const disc = ab * ab - aa * (ax * ax + ay * ay + az * az - 1);
        if (disc < 0) continue;
        const k = row * n + col,
          d = cz + (this.scale * (Math.sqrt(disc) - ab)) / aa;
        if (d >= this.depth[k]) {
          this.depth[k] = d;
          this.material[k] = id;
        }
      }
    }
  }

  // A hollow cylinder uses the same basis for its outer and inner walls.
  tube(
    paint: Paint,
    from: Vertex,
    to: Vertex,
    radius: number,
    endRadius = radius,
    sides = 0,
    bore = 0,
  ) {
    const dx = to[0] - from[0],
      dy = to[1] - from[1],
      dz = to[2] - from[2];
    const len = Math.hypot(dx, dy, dz);
    if (!len) return;
    const radial = Math.hypot(dx, dy);
    const ax = radial ? dy / radial : 1,
      ay = radial ? -dx / radial : 0;
    const bx = (-ay * dz) / len,
      by = (ax * dz) / len,
      bz = -radial / len;
    const count =
      this.style === "block"
        ? 4
        : sides ||
          (this.style === "facet"
            ? 7
            : Math.min(
                36,
                Math.max(
                  10,
                  Math.ceil((Math.max(radius, endRadius) * this.size) / 4),
                ),
              ));
    const ring = (p: Vertex, r: number) => {
      const points: Vertex[] = [];
      for (let i = 0; i < count; i++) {
        const angle = (tau * (i + 0.5)) / count;
        const u = Math.cos(angle) * r,
          v = Math.sin(angle) * r;
        points.push(
          this.project(
            p[0] + ax * u + bx * v,
            p[1] + ay * u + by * v,
            p[2] + bz * v,
          ),
        );
      }
      return points;
    };
    const a = ring(from, radius),
      b = ring(to, endRadius);
    this.join(paint, a, b);
    if (bore) {
      const c = ring(from, bore),
        d = ring(to, bore);
      this.join(paint, a, c);
      this.join(paint, b, d);
      this.join("ink", c, d);
    } else {
      this.polygon(paint, a);
      this.polygon(paint, b);
    }
  }
}
