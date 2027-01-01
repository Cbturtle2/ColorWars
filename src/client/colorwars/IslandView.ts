import {
  SCALE,
  type Arena,
  type Point,
} from "@openfront/engine-lib/colorwars/Arena";

type Ctx = CanvasRenderingContext2D;
type Projection = Point & { scale: number };
const seaLevel = -2.8;

// A pinhole camera in board units. The island is the z=0 plane. In
// portrait the camera moves around the island by a quarter turn.
export class IslandView {
  private readonly centerX: number;
  private readonly centerY: number;
  private readonly distance: number;
  private readonly sin: number;
  private readonly cos: number;
  readonly width: number;
  readonly height: number;
  readonly offsetY: number;

  constructor(
    private cols: number,
    rows: number,
    readonly tall: boolean,
  ) {
    const across = tall ? rows : cols;
    const deep = tall ? cols : rows;
    this.centerX = across / 2;
    this.centerY = deep / 2;
    const elevation = ((tall ? 68 : 58) * Math.PI) / 180;
    this.sin = Math.sin(elevation);
    this.cos = Math.cos(elevation);
    this.distance = deep * 2.7;
    const near = this.project(tall ? 0 : cols, tall ? 0 : rows, seaLevel);
    const far = this.project(tall ? cols : 0, 0, 0);
    this.width = across * 1.055 + 3.4;
    this.height = near.y - far.y + 4.6;
    this.offsetY = (near.y + far.y) / 2;
  }

  project = (x: number, y: number, z = 0): Projection => {
    const u = (this.tall ? y : x) - this.centerX;
    const v = (this.tall ? this.cols - x : y) - this.centerY;
    const scale = this.distance / (this.distance - v * this.cos - z * this.sin);
    return {
      x: this.centerX + u * scale,
      y: this.centerY + (v * this.sin - z * this.cos) * scale,
      scale,
    };
  };

  // Invert the projection at table height for click and hover placement.
  ground(x: number, y: number): Point {
    const dy = y - this.centerY;
    const v = dy / (this.sin + (dy * this.cos) / this.distance);
    const across =
      this.centerX + (x - this.centerX) * (1 - (v * this.cos) / this.distance);
    const deep = this.centerY + v;
    return this.tall
      ? { x: this.cols - deep, y: across }
      : { x: across, y: deep };
  }

  // A straight path on the board can lean toward the vanishing point.
  // Use its projected direction for barrels, previews and moving units.
  bearing(p: Projection, dx: number, dy: number): number {
    const across = this.tall ? dy : dx;
    const deep = this.tall ? -dx : dy;
    const k = (deep * this.cos) / this.distance;
    return Math.atan2(
      deep * this.sin + (p.y - this.centerY) * k,
      across + (p.x - this.centerX) * k,
    );
  }

  // Local basis for decals on the ground, including the vanishing point.
  flatten(c: Ctx, p: Projection) {
    const k = (p.scale * this.cos) / this.distance;
    c.transform(
      p.scale,
      0,
      (p.x - this.centerX) * k,
      p.scale * this.sin + (p.y - this.centerY) * k,
      p.x,
      p.y,
    );
  }

  // The coast is an extrusion of the actual stepped land outline. Draw
  // only faces toward the camera, subdivided into stone and sand strata.
  coastline(c: Ctx, map: Arena["map"]) {
    const sea = new Path2D();
    const floor = new Path2D();
    const edges: [Point, Point, number][] = [];
    for (let row = 0; row < map.height(); row += SCALE)
      for (let col = 0; col < map.width(); col += SCALE) {
        if (!map.isLand(map.ref(col, row))) continue;
        const corners = [
          { x: col, y: row },
          { x: col + SCALE, y: row },
          { x: col + SCALE, y: row + SCALE },
          { x: col, y: row + SCALE },
        ];
        const top = corners.map((p) => this.project(p.x, p.y));
        const bottom = corners.map((p) => this.project(p.x, p.y, seaLevel));
        for (const [path, points] of [
          [sea, bottom],
          [floor, top],
        ] as const) {
          path.moveTo(points[0].x, points[0].y);
          for (let i = 1; i < 4; i++) path.lineTo(points[i].x, points[i].y);
          path.closePath();
        }
        for (let i = 0; i < 4; i++) {
          const j = (i + 1) % 4,
            a = top[i],
            b = top[j],
            f = bottom[i];
          if ((b.x - a.x) * (f.y - a.y) >= (b.y - a.y) * (f.x - a.x)) continue;
          const x = col + [0, SCALE, 0, -SCALE][i],
            y = row + [-SCALE, 0, SCALE, 0][i];
          if (map.isValidCoord(x, y) && map.isLand(map.ref(x, y))) continue;
          edges.push([corners[i], corners[j], a.y + b.y]);
        }
      }
    c.lineJoin = "round";
    for (const [width, fill] of [
      [5.7, "#19c7dc39"],
      [4.1, "#11d1d566"],
      [2.7, "#40e8debc"],
      [1.4, "#91f8e8"],
      [0.7, "#e1ffed"],
      [0.28, "#164265"],
    ] as const) {
      c.lineWidth = width;
      c.strokeStyle = fill;
      c.stroke(sea);
    }
    c.fillStyle = "#164265";
    c.fill(sea);
    edges.sort((a, b) => a[2] - b[2]);
    for (const [a, b] of edges) {
      let left = this.project(a.x, a.y, seaLevel),
        right = this.project(b.x, b.y, seaLevel);
      const shade = left.x > right.x ? 0 : 1;
      for (const [z, lit, unlit] of [
        [-2.4, "#754048", "#582e46"],
        [-1.62, "#ae6047", "#8e4141"],
        [-1.46, "#cf7851", "#994638"],
        [-0.68, "#df9258", "#b96547"],
        [-0.34, "#ffd182", "#fda658"],
        [0, "#23395b", "#15304e"],
      ] as const) {
        const p = this.project(a.x, a.y, z),
          q = this.project(b.x, b.y, z);
        c.beginPath();
        c.moveTo(left.x, left.y);
        c.lineTo(right.x, right.y);
        c.lineTo(q.x, q.y);
        c.lineTo(p.x, p.y);
        c.closePath();
        c.fillStyle = c.strokeStyle = shade ? unlit : lit;
        c.lineWidth = 0.045;
        c.fill();
        c.stroke();
        left = p;
        right = q;
      }
    }
    c.fillStyle = c.strokeStyle = "#183b5a";
    c.fill(floor);
    c.lineWidth = 0.1;
    c.stroke(floor);
  }
}
