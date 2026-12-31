import {
  Arena,
  BLUE,
  EXPIRED,
  flags,
  HEIGHT,
  type Impact,
  type Mode,
  type Point,
  RED,
  type Side,
  WIDTH,
} from "@openfront/engine-lib/colorwars/Arena";
import { PseudoRandom } from "@openfront/engine-lib/PseudoRandom";
import { prefersReducedMotion } from "../utilities/ReducedMotion";
import { cannon, disk, flag, pine, rock, soldier, team } from "./Art";

const shades = [
  ["#ebce88", "#f5d995", "#f0d18b", "#f4d591", "#eccc80"],
  ["#3b9ef3", "#3eabfc", "#38a5ff", "#41afff", "#3599f3"],
  ["#fa6364", "#ff746a", "#ff6865", "#ff726b", "#f65c61"],
];
const sides = [BLUE, RED] as const;

export class Board {
  private readonly cache = document.createElement("canvas");
  private readonly c: CanvasRenderingContext2D;
  private readonly fx: (Impact & { time: number })[] = [];
  private size = 1;
  private scale = 1;
  private ox = 0;
  private oy = 0;
  private tall = false;
  private dirty = true;
  private w = 0;
  private h = 0;
  private readonly water = new PseudoRandom(111).shuffleArray(
    Array.from({ length: 850 }, (_, i) => i),
  );
  private kick = [0, 0, 0];

  constructor(
    private canvas: HTMLCanvasElement,
    readonly game: Arena,
  ) {
    this.c = canvas.getContext("2d", { alpha: false })!;
    this.resize();
  }
  resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    this.w = width;
    this.h = height;
    this.scale = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = this.cache.width = Math.round(width * this.scale);
    this.canvas.height = this.cache.height = Math.round(height * this.scale);
    this.tall = height > width * 1.1;
    const cols = this.tall ? HEIGHT : WIDTH,
      rows = this.tall ? WIDTH : HEIGHT;
    this.size = Math.min(width / (cols + 1.4), height / (rows + 1.35));
    this.ox = (width - cols * this.size) / 2;
    this.oy = (height - (rows + 0.19) * this.size) / 2;
    this.dirty = true;
  }
  private screen({ x, y }: Point): Point {
    return this.tall ? { x: y, y: WIDTH - x } : { x, y };
  }
  private cell(t: number) {
    return this.screen({
      x: (t % WIDTH) + 0.5,
      y: Math.floor(t / WIDTH) + 0.5,
    });
  }
  aim(clientX: number, clientY: number): Point | null {
    const box = this.canvas.getBoundingClientRect();
    const p = this.screen(this.game.cannons[BLUE]);
    const x = (clientX - box.left - this.ox) / this.size - p.x;
    const y = (clientY - box.top - this.oy) / this.size - p.y;
    if (x * x + y * y < 0.35) return null;
    return this.tall ? { x: -y, y: x } : { x, y };
  }

  private terrain() {
    const c = this.cache.getContext("2d")!;
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    const water = c.createRadialGradient(
      this.w / 2,
      this.h / 2,
      0,
      this.w / 2,
      this.h / 2,
      Math.max(this.w, this.h) * 0.62,
    );
    water.addColorStop(0, "#1b9fc5");
    water.addColorStop(0.7, "#126e9e");
    water.addColorStop(1, "#0a426c");
    c.fillStyle = water;
    c.fillRect(0, 0, this.w, this.h);
    c.translate(this.ox, this.oy);
    c.scale(this.size, this.size);
    const rng = new PseudoRandom(942);
    c.lineJoin = "round";
    c.lineCap = "round";
    for (let i = 0; i < 280; i++) {
      const x = rng.nextFloat(
        -this.ox / this.size,
        (this.w - this.ox) / this.size,
      );
      const y = rng.nextFloat(
        -this.oy / this.size,
        (this.h - this.oy) / this.size,
      );
      c.fillStyle = i % 2 ? "#94f6ff10" : "#00487e22";
      c.beginPath();
      c.roundRect(
        x,
        y,
        rng.nextFloat(0.28, 1.6),
        rng.nextFloat(0.05, 0.2),
        0.09,
      );
      c.fill();
    }
    const map = this.game.map;
    const dry: number[] = [];
    const island = new Path2D();
    for (let t = 0; t < WIDTH * HEIGHT; t++) {
      if (!map.isLand(t)) continue;
      dry.push(t);
      const { x, y } = this.cell(t);
      island.roundRect(x - 0.507, y - 0.507, 1.014, 1.014, 0.105);
    }
    // One continuous silhouette below the tiles: shoals, foam and cliff.
    for (const [dy, lw, fill] of [
      [0.19, 1.52, "#198ab6"],
      [0.22, 1.04, "#1fb2c9"],
      [0.22, 0.59, "#48d5d4"],
      [0.24, 0.25, "#b2fff1"],
      [0.27, 0.095, "#164464"],
      [0.21, 0.06, "#864d43"],
      [0.14, 0.052, "#c5794b"],
      [0.07, 0.045, "#f4ac63"],
      [0, 0.055, "#16404f"],
    ] as const) {
      c.save();
      c.translate(0, dy);
      c.lineWidth = lw;
      c.strokeStyle = fill;
      c.stroke(island);
      c.fillStyle = fill;
      c.fill(island);
      c.restore();
    }
    // A single shaded surface, with fine seams showing exactly what one round takes.
    for (const t of dry) {
      const { x, y } = this.cell(t);
      const side = map.ownerID(t);
      c.fillStyle = shades[side][rng.nextInt(0, shades[side].length)];
      c.beginPath();
      c.roundRect(x - 0.505, y - 0.505, 1.01, 1.01, 0.043);
      c.fill();
      c.strokeStyle = side === 0 ? "#81562a3d" : "#14395a36";
      c.lineWidth = 0.022;
      c.stroke();
      c.fillStyle = "#ffffff24";
      c.fillRect(x - 0.46, y - 0.48, 0.92, 0.027);
      c.fillStyle = "#15345412";
      c.fillRect(x - 0.46, y + 0.432, 0.92, 0.045);
      for (let j = 0; j < 4; j++) {
        const u = x + rng.nextFloat(-0.37, 0.36),
          v = y + rng.nextFloat(-0.38, 0.37);
        c.fillStyle = j % 2 ? "#fffce740" : "#112e5026";
        c.beginPath();
        c.roundRect(u, v, rng.nextFloat(0.045, 0.138), 0.043, 0.02);
        c.fill();
      }
      if (rng.chance(4)) {
        const a = x + rng.nextFloat(-0.26, 0.26),
          b = y + rng.nextFloat(-0.18, 0.25);
        c.strokeStyle = ["#b9914e", "#2178bc", "#c44343"][side];
        c.lineWidth = 0.048;
        c.beginPath();
        c.moveTo(a - 0.095, b - 0.08);
        c.lineTo(a - 0.05, b);
        c.moveTo(a + 0.025, b);
        c.lineTo(a + 0.08, b - 0.128);
        c.stroke();
      }
    }
    for (const t of dry) {
      const { x, y } = this.cell(t);
      const owner = map.ownerID(t);
      const col = map.x(t),
        row = map.y(t);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const other = map.isValidCoord(col + dx, row + dy)
          ? map.ref(col + dx, row + dy)
          : -1;
        const coast = other < 0 || !map.isLand(other);
        if (!coast && (!owner || owner === map.ownerID(other))) continue;
        const u = this.tall ? dy : dx,
          v = this.tall ? -dx : dy;
        c.strokeStyle = coast
          ? v === 1
            ? "#0f34474a"
            : "#ffffff79"
          : owner === BLUE
            ? "#bdf5ff"
            : "#ffddbd";
        c.lineWidth = coast ? 0.062 : 0.079;
        const m = 0.5 - c.lineWidth * 0.5;
        c.beginPath();
        c.moveTo(x + u * m - v * 0.475, y + v * m + u * 0.475);
        c.lineTo(x + u * m + v * 0.475, y + v * m - u * 0.475);
        c.stroke();
      }
    }
    // Scenic objects are decoration. Their footprints never change collision.
    for (const t of dry.sort((a, b) => this.cell(a).y - this.cell(b).y)) {
      const { x, y } = this.cell(t);
      const col = map.x(t),
        row = map.y(t);
      const edge = Math.min(col, WIDTH - 1 - col);
      if (
        flags.includes(t) ||
        edge === 15 ||
        sides.some((side) => {
          const base = this.game.cannons[side];
          return (
            Math.abs(row + 0.5 - base.y) <= 2 &&
            Math.abs(col + 0.5 - base.x) <= 3
          );
        })
      )
        continue;
      if (rng.chance(map.isShoreline(t) ? 5 : 13)) {
        const size = rng.nextFloat(0.62, 1.03);
        pine(c, x - 0.14, y + 0.19, size, edge < 10);
        if (rng.chance(2)) pine(c, x + 0.22, y + 0.29, size * 0.73);
      } else if (rng.chance(12)) {
        rock(c, x + 0.06, y + 0.14, 0.5);
        rock(c, x - 0.21, y + 0.25, 0.28);
      }
    }
    this.dirty = false;
  }

  record(now: number) {
    for (const hit of this.game.impacts) {
      this.fx.push({ ...hit, time: now });
      if (hit.tile !== null) this.dirty = true;
    }
    for (const shot of this.game.rounds) {
      const base = this.game.cannons[shot.side];
      if (Math.hypot(shot.x - base.x, shot.y - base.y) < 0.5)
        this.kick[shot.side] = now;
    }
  }

  private guide(mode: Mode, time: number) {
    const c = this.c,
      game = this.game;
    for (const dir of game.directions(game.aim[BLUE], mode)) {
      const trace = game.guide(BLUE, dir);
      const line = trace.path.map((p) => this.screen(p));
      const miss = trace.target === EXPIRED;
      const target = miss ? line[line.length - 1] : this.cell(trace.target);
      const color = miss ? "#ffc38d" : "#ffffff";
      c.save();
      c.lineCap = "round";
      c.lineJoin = "round";
      c.beginPath();
      // Start the dotted line at the muzzle, except for a near target.
      const start = line[0],
        dx = line[1].x - start.x,
        dy = line[1].y - start.y;
      const offset = Math.min(0.94, 1.94 / Math.max(0.01, Math.hypot(dx, dy)));
      c.moveTo(start.x + dx * offset, start.y + dy * offset);
      for (const p of line.slice(1)) c.lineTo(p.x, p.y);
      c.lineWidth = 0.135;
      c.strokeStyle = "#0d255460";
      c.stroke();
      c.setLineDash([0.128, 0.245]);
      c.lineDashOffset = -time * 0.68;
      c.lineWidth = 0.082;
      c.strokeStyle = color;
      c.stroke();
      c.setLineDash([]);
      for (const p of line.slice(1, -1)) {
        disk(c, p.x, p.y, 0.18, "#ffcf40", "#132d47", 0.052);
        disk(c, p.x, p.y, 0.075, "#fff");
      }
      c.translate(target.x, target.y);
      if (miss) {
        c.strokeStyle = color;
        c.lineWidth = 0.08;
        c.beginPath();
        c.moveTo(-0.18, -0.18);
        c.lineTo(0.18, 0.18);
        c.moveTo(-0.18, 0.18);
        c.lineTo(0.18, -0.18);
        c.stroke();
      } else {
        c.beginPath();
        c.roundRect(-0.48, -0.48, 0.96, 0.96, 0.12);
        c.fillStyle = "#ffe244a0";
        c.fill();
        c.strokeStyle = "#563605";
        c.lineWidth = 0.11;
        c.stroke();
        c.strokeStyle = "#ffed69";
        c.lineWidth = 0.065;
        c.stroke();
        disk(c, 0, 0, 0.24, "#6f370ba8", "#fff", 0.048);
        disk(c, 0, 0, 0.065, "#fff");
        for (let i = 0; i < 4; i++) {
          c.rotate(Math.PI / 2);
          c.fillStyle = "white";
          c.fillRect(-0.03, -0.365, 0.06, 0.19);
        }
      }
      c.restore();
    }
  }
  private base(side: Side, time: number, now: number) {
    const c = this.c,
      game = this.game;
    const dir = game.aim[side];
    const p = this.screen(this.game.cannons[side]);
    const sign = side === BLUE ? 1 : -1;
    const crew = Math.min(10, Math.ceil(game.troops[side] / 2));
    const rows = Math.ceil(crew / 2);
    for (let i = 0; i < crew; i++) {
      const u = sign * (-1.98 - 0.89 * (i % 2));
      const v = (Math.floor(i / 2) - (rows - 1) / 2) * 0.91;
      c.save();
      c.translate(
        p.x + (this.tall ? v : u),
        p.y + (this.tall ? -u : v) + 0.035 * Math.cos(time * 3 + i * 1.8),
      );
      soldier(c, side, 0.775, side === RED);
      c.restore();
    }
    c.save();
    c.translate(p.x, p.y);
    const bearing = Math.atan2(dir.y, dir.x) - (this.tall ? Math.PI / 2 : 0);
    cannon(c, side, bearing, Math.max(0, 1 - (now - this.kick[side]) / 0.18));
    c.restore();
  }

  draw(mode: Mode, now: number) {
    if (this.dirty) this.terrain();
    const c = this.c;
    const motion = !prefersReducedMotion();
    const time = motion ? now : 0;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.cache, 0, 0);
    c.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    c.translate(this.ox, this.oy);
    c.scale(this.size, this.size);
    c.lineJoin = "round";
    c.lineCap = "round";
    // Small wakes and glints drift just beyond the shore.
    for (let i = 0; i < 410; i++) {
      const index = this.water[i];
      const x = (index % 34) - 1.5,
        y = Math.floor(index / 34) - 5;
      if (
        x >= 0 &&
        x < WIDTH &&
        y >= 0 &&
        y < HEIGHT &&
        this.game.map.isLand(Math.floor(x) + Math.floor(y) * WIDTH)
      )
        continue;
      const p = this.screen({ x, y: y + 0.25 });
      const alpha = 0.5 + 0.5 * Math.sin(i + time * 1.45);
      c.globalAlpha = 0.08 + 0.55 * alpha;
      const left = p.x + 0.24 * Math.sin(time * 0.8 + i);
      c.strokeStyle = "#c4ffff";
      c.lineWidth = 0.045;
      c.beginPath();
      c.moveTo(left, p.y);
      c.lineTo(left + 0.12 + (i % 4) * 0.075, p.y);
      c.stroke();
      if (i % 6 === 1) {
        c.beginPath();
        c.moveTo(left + 0.1, p.y - 0.09);
        c.lineTo(left + 0.1, p.y + 0.09);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    for (const t of flags) {
      const { x, y } = this.cell(t);
      c.save();
      c.translate(x, y + 0.12);
      flag(c, this.game.map.ownerID(t), time + t);
      c.restore();
    }
    for (const side of sides) this.base(side, time, now);
    if (!this.game.result) this.guide(mode, time);
    for (const shot of this.game.rounds) {
      const p = this.screen(shot);
      const tail = this.screen({
        x: shot.x - shot.dx * 0.62,
        y: shot.y - shot.dy * 0.62,
      });
      c.beginPath();
      c.moveTo(tail.x, tail.y);
      c.lineTo(p.x, p.y);
      c.strokeStyle = "#fff9ae";
      c.lineWidth = 0.16;
      c.stroke();
      disk(c, p.x, p.y, 0.225, team[shot.side], "#061b36", 0.065);
      disk(c, p.x - 0.065, p.y - 0.065, 0.08, "#ffffff");
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i],
        t = (now - f.time) / 0.44;
      if (t >= 1) {
        this.fx.splice(i, 1);
        continue;
      }
      const p = this.screen(f);
      c.globalAlpha = 1 - t;
      disk(
        c,
        p.x,
        p.y,
        0.26 + t * 0.61,
        "#ffffff26",
        "#fff8ce",
        0.09 * (1 - t),
      );
      if (motion)
        for (let j = 0; j < 9; j++) {
          const a = j * 7;
          const r = (0.35 + t * 0.79) * (1 + 0.18 * Math.sin(j * 2));
          disk(
            c,
            p.x + Math.cos(a) * r,
            p.y + Math.sin(a) * r + t * t * 0.43,
            0.09 * (1 - t),
            j % 2 ? "#fff" : team[f.side],
          );
        }
    }
    c.globalAlpha = 1;
  }
}
