import {
  Arena,
  BLUE,
  type Cannon,
  flags,
  HEIGHT,
  type Impact,
  type Kind,
  MORTAR_RADIUS,
  SCALE,
  MAX_HP,
  type Side,
  sweep,
  type Point,
  WIDTH,
} from "@openfront/engine-lib/colorwars/Arena";
import { PseudoRandom } from "@openfront/engine-lib/PseudoRandom";
import { prefersReducedMotion } from "../utilities/ReducedMotion";
import { weapon, shell, disk, flag, pine, rock, team } from "./Art";

const shades = [
  ["#ebce88", "#f5d995", "#f0d18b", "#f4d591", "#eccc80"],
  ["#3b9ef3", "#3eabfc", "#38a5ff", "#41afff", "#3599f3"],
  ["#fa6364", "#ff746a", "#ff6865", "#ff726b", "#f65c61"],
];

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
  private readonly scenery: (Point & {
    tile: number;
    tree: boolean;
    size: number;
  })[] = [];
  kind: Kind = "cannon";
  previewKind: Kind | null = null;
  placing = false;
  hoverTile = -1;
  selectedTile = -1;

  constructor(
    private canvas: HTMLCanvasElement,
    readonly game: Arena,
  ) {
    this.c = canvas.getContext("2d", { alpha: false })!;
    const rng = new PseudoRandom(481);
    for (let i = 0; i < WIDTH * HEIGHT; i++) {
      if (!game.map.isLand(i) || Math.abs(game.map.x(i) - (WIDTH - 1) / 2) < 6)
        continue;
      if (!rng.chance(game.map.isShoreline(i) ? 31 : 90)) continue;
      this.scenery.push({
        tile: i,
        x: game.map.x(i) + 0.5,
        y: game.map.y(i) + 0.5,
        tree: rng.chance(2),
        size: rng.nextFloat(1.5, 2.65),
      });
    }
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
    this.size = Math.min(
      width / (cols + 1.4 * SCALE),
      height / (rows + 1.35 * SCALE),
    );
    this.ox = (width - cols * this.size) / 2;
    this.oy = (height - (rows + 0.19 * SCALE) * this.size) / 2;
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
  tileAt(clientX: number, clientY: number) {
    const box = this.canvas.getBoundingClientRect();
    const x = Math.floor((clientX - box.left - this.ox) / this.size);
    const y = Math.floor((clientY - box.top - this.oy) / this.size);
    const col = this.tall ? WIDTH - 1 - y : x;
    const row = this.tall ? x : y;
    const map = this.game.map;
    return map.isValidCoord(col, row) ? map.ref(col, row) : -1;
  }
  anchor(tile: number) {
    const p = this.cell(tile);
    return { x: this.ox + p.x * this.size, y: this.oy + p.y * this.size };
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
    c.scale(this.size * SCALE, this.size * SCALE);
    const rng = new PseudoRandom(942);
    c.lineJoin = "round";
    c.lineCap = "round";
    for (let i = 0; i < 280; i++) {
      const x = rng.nextFloat(
        -this.ox / (this.size * SCALE),
        (this.w - this.ox) / (this.size * SCALE),
      );
      const y = rng.nextFloat(
        -this.oy / (this.size * SCALE),
        (this.h - this.oy) / (this.size * SCALE),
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
    const island = new Path2D();
    for (let col = 0; col < WIDTH; col += SCALE)
      for (let row = 0; row < HEIGHT; row += SCALE) {
        if (!map.isLand(map.ref(col, row))) continue;
        const p = this.screen({ x: col + SCALE / 2, y: row + SCALE / 2 });
        island.roundRect(
          p.x / SCALE - 0.507,
          p.y / SCALE - 0.507,
          1.014,
          1.014,
          0.1,
        );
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
    c.scale(1 / SCALE, 1 / SCALE);
    for (let t = 0; t < WIDTH * HEIGHT; t++)
      if (map.isLand(t)) this.paint(c, t);
    this.dirty = false;
  }
  private paint(c: CanvasRenderingContext2D, t: number) {
    const { x, y } = this.cell(t);
    const owner = this.game.map.ownerID(t);
    const colors = shades[owner];
    c.fillStyle = colors[((t * 731) % 229) % colors.length];
    c.fillRect(x - 0.51, y - 0.51, 1.02, 1.02);
    c.fillStyle = "#15345432";
    c.fillRect(x - 0.5, y + 0.41, 1, 0.09);
    c.fillRect(x + 0.41, y - 0.5, 0.09, 1);
    c.fillStyle = "#ffffff18";
    c.fillRect(x - 0.5, y - 0.5, 1, 0.08);
  }
  record(now: number) {
    for (const hit of this.game.impacts) this.fx.push({ ...hit, time: now });
    if (this.dirty || !this.game.changed.length) return;
    const c = this.cache.getContext("2d")!;
    for (const tile of this.game.changed) this.paint(c, tile);
  }

  private marker(target: Point, side: Side, preview = false) {
    const c = this.c;
    const p = this.screen(target);
    c.save();
    c.translate(p.x, p.y);
    const color = side === BLUE ? "#47dfff" : "#ff8560";
    if (preview) {
      c.setLineDash([0.55, 0.45]);
      disk(c, 0, 0, MORTAR_RADIUS, "#fff7c429", "#fff5ad", 0.17);
      c.setLineDash([]);
    }
    // The marker stays readable when tiles are small on portrait screens.
    const size = Math.max(0.86, Math.min(1.6, 11 / this.size));
    c.scale(size, size);
    disk(c, 0, 0, 0.85, "#071a37bc", "#09274a", 0.42);
    disk(c, 0, 0, 0.85, "transparent", color, 0.25);
    disk(c, 0, 0, 0.25, "white");
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      c.beginPath();
      c.moveTo(0.62, 0);
      c.lineTo(1.22, 0);
      c.lineWidth = 0.38;
      c.strokeStyle = "#0b203d";
      c.stroke();
      c.lineWidth = 0.18;
      c.strokeStyle = "#fff";
      c.stroke();
    }
    c.restore();
  }

  private sites() {
    const c = this.c;
    if (this.placing) {
      c.fillStyle = "#8affd668";
      for (let t = 0; t < WIDTH * HEIGHT; t++) {
        if (this.game.placementError(BLUE, t)) continue;
        const { x, y } = this.cell(t);
        c.fillRect(x - 0.45, y - 0.45, 0.9, 0.9);
      }
    }
    const tile = this.placing ? this.hoverTile : this.selectedTile;
    if (tile < 0) return;
    const { x, y } = this.cell(tile);
    const valid = !this.game.placementError(BLUE, tile);
    const kind = this.previewKind ?? this.kind;
    c.save();
    c.translate(x, y);
    disk(
      c,
      0,
      0,
      3.3,
      valid ? "#fff7917d" : "#dc1e3c83",
      valid ? "#ffee74" : "#ffcaca",
      0.19,
    );
    if (valid) {
      c.globalAlpha = 0.85;
      c.scale(2.2, 2.2);
      weapon(c, kind, BLUE, this.tall ? -Math.PI / 2 : 0, 0);
    }
    c.restore();
    if (valid && kind === "mortar")
      this.marker(this.game.mortarTarget(BLUE, tile), BLUE, true);
  }

  private base(gun: Cannon) {
    const c = this.c;
    const p = this.screen(gun);
    const dir = sweep(gun, this.game.ticks);
    const bearing =
      gun.kind === "starburst"
        ? this.game.ticks * 0.019
        : Math.atan2(dir.y, dir.x) - (this.tall ? Math.PI / 2 : 0);
    const recoil = Math.max(
      0,
      1 - (this.game.ticks - gun.lastShot) / (gun.kind === "cannon" ? 2 : 12),
    );
    c.save();
    c.translate(p.x, p.y);
    c.scale(2.25, 2.25);
    weapon(c, gun.kind, gun.side, bearing, recoil);
    const left = gun.hp / MAX_HP;
    if (this.game.ticks - gun.lastHit < 8)
      disk(c, 0, 0, 1.17, "#ffaf6933", "#fff3b4", 0.075);
    c.fillStyle = "#081b36";
    c.beginPath();
    c.roundRect(-1, 1.16, 2, 0.32, 0.11);
    c.fill();
    c.fillStyle =
      left <= 0.25 ? "#ff6267" : left <= 0.5 ? "#ffd94b" : "#9effc6";
    c.fillRect(-0.91, 1.24, 1.82 * left, 0.15);
    c.restore();
  }
  draw(now: number) {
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
    c.save();
    c.scale(SCALE, SCALE);
    // Small wakes and glints drift just beyond the shore.
    for (let i = 0; i < 410; i++) {
      const index = this.water[i];
      const x = (index % 34) - 1.5,
        y = Math.floor(index / 34) - 5;
      const col = Math.floor(x * SCALE),
        row = Math.floor(y * SCALE);
      const map = this.game.map;
      if (map.isValidCoord(col, row) && map.isLand(map.ref(col, row))) continue;
      const p = this.tall
        ? { x: y + 0.25, y: WIDTH / SCALE - x }
        : { x, y: y + 0.25 };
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
    c.restore();
    for (const prop of this.scenery) {
      if (
        this.game.cannons.some(
          (g) => Math.abs(g.x - prop.x) < 4 && Math.abs(g.y - prop.y) < 4,
        )
      )
        continue;
      const p = this.cell(prop.tile);
      if (prop.tree) pine(c, p.x, p.y, prop.size, prop.tile % 2 === 0);
      else rock(c, p.x, p.y, prop.size * 0.68);
    }
    for (const t of flags) {
      const { x, y } = this.cell(t);
      c.save();
      c.translate(x, y + 0.3);
      c.scale(2.4, 2.4);
      flag(c, this.game.map.ownerID(t), time + t);
      c.restore();
    }
    for (const shot of this.game.rounds) {
      const p = this.screen(shot);
      const tail = this.screen({
        x: shot.x - shot.dx * 1.24,
        y: shot.y - shot.dy * 1.24,
      });
      const color = shot.side === BLUE ? "#92faff" : "#ffe992";
      c.beginPath();
      c.moveTo(tail.x, tail.y);
      c.lineTo(p.x, p.y);
      c.strokeStyle = shot.side === BLUE ? "#abffff99" : "#ffe280a8";
      c.lineWidth = 0.47;
      c.stroke();
      disk(
        c,
        p.x,
        p.y,
        0.43,
        color,
        shot.side === BLUE ? "#0e638f" : "#aa3228",
        0.12,
      );
    }
    for (const gun of this.game.cannons) this.base(gun);
    for (const gun of this.game.cannons) {
      if (gun.kind === "mortar")
        this.marker(this.game.mortarTarget(gun.side, gun.tile), gun.side);
    }
    for (const pod of this.game.pods) {
      const p = this.screen(pod);
      const end = this.screen({
        x: pod.x - pod.dx * 3.8,
        y: pod.y - pod.dy * 3.8,
      });
      c.save();
      c.beginPath();
      c.moveTo(end.x, end.y);
      c.lineTo(p.x, p.y);
      c.strokeStyle = pod.side === BLUE ? "#72edff98" : "#ffca6ea6";
      c.lineWidth = 0.88;
      c.stroke();
      c.lineWidth = 0.28;
      c.strokeStyle = "#fffbd8";
      c.stroke();
      c.translate(p.x, p.y);
      shell(c, "starburst", pod.side, this.game.ticks * 0.13);
      c.restore();
    }
    for (const s of this.game.shells) {
      // A shell can outlive the mortar that launched it.
      if (
        !this.game.cannons.some(
          (g) =>
            g.kind === "mortar" &&
            g.x === s.origin.x &&
            g.y === s.origin.y &&
            g.side === s.side,
        )
      )
        this.marker(s.target, s.side);
      const t = (this.game.ticks - s.launched) / (s.lands - s.launched);
      const height = 4 * t * (1 - t);
      const p = this.screen({
        x: s.origin.x + (s.target.x - s.origin.x) * t,
        y: s.origin.y + (s.target.y - s.origin.y) * t,
      });
      disk(c, p.x, p.y, 1.25 - 0.4 * height, "#0819394d");
      c.save();
      c.translate(p.x, p.y - height * 6);
      const r = 1.12 + 0.55 * height;
      c.scale(r, r);
      shell(c, "mortar", s.side, t * 6);
      c.restore();
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      const big =
        f.effect === "mortar" ||
        f.effect === "starburst" ||
        f.effect === "lost";
      const t = (now - f.time) / (big ? 0.4 : 0.16);
      if (t >= 1) {
        this.fx.splice(i, 1);
        continue;
      }
      const p = this.screen(f);
      c.globalAlpha = 1 - t;
      const radius = f.effect === "mortar" ? MORTAR_RADIUS : big ? 4.4 : 1;
      const color = f.side === BLUE ? "#aeffff" : "#fff59c";
      disk(
        c,
        p.x,
        p.y,
        radius * (0.48 + 0.7 * t),
        "#f5ffff38",
        color,
        big ? 0.42 : 0.17,
      );
      if (big && motion)
        for (let j = 0; j < 16; j++) {
          const a = j * 7;
          const r = radius * (0.35 + t * (0.86 + 0.24 * Math.sin(j * 3)));
          disk(
            c,
            p.x + Math.cos(a) * r,
            p.y + Math.sin(a) * r + t * t,
            0.41 * (1 - t),
            j % 2 ? color : team[f.side],
          );
        }
    }
    c.globalAlpha = 1;
    if (this.placing || this.selectedTile >= 0) this.sites();
  }
}
