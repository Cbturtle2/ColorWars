import {
  Arena,
  BLUE,
  type Cannon,
  type TileChange,
  type Impact,
  type Kind,
  MORTAR_START,
  isTroop,
  SCALE,
  MAX_HP,
  type Side,
  sweep,
  type Point,
} from "@openfront/engine-lib/colorwars/Arena";
import { troopHP, type Troop } from "@openfront/engine-lib/colorwars/Troops";
import { PseudoRandom } from "@openfront/engine-lib/PseudoRandom";
import { prefersReducedMotion } from "../utilities/ReducedMotion";
import { weapon, shell, disk, pine, rock } from "./Art";
import { mobile } from "./MobileArt";
import { team, dark, pellet } from "./Palette";

const shades = [
  ["#ebce88", "#f5d995", "#f0d18b", "#f4d591", "#eccc80"],
  ["#3196f7", "#3da4fe", "#359dff", "#41a8ff", "#3197ff"],
  ["#fa5d60", "#ff7066", "#ff6261", "#ff6d62", "#f95b5e"],
  ["#3bc975", "#4ad783", "#42d07d", "#52db87", "#32c473"],
  ["#f6cf37", "#ffda49", "#ffd540", "#ffde53", "#f5c537"],
  ["#a277ed", "#ad86ff", "#a980fa", "#b28bff", "#9c70e7"],
  ["#21cbc4", "#33dfd7", "#2ad6d2", "#39e3d9", "#1fc6c0"],
  ["#ec66b4", "#f97ac7", "#f36cbc", "#fa81ca", "#e561ac"],
  ["#ff8c37", "#ff9b42", "#ff9238", "#ffa147", "#f28632"],
];

const FLIP_SECONDS = 0.26;
type Flip = TileChange & { start: number };

export class Board {
  private readonly cache = document.createElement("canvas");
  private readonly c: CanvasRenderingContext2D;
  private readonly fx: (Impact & { time: number })[] = [];
  private readonly flips = new Map<number, Flip>();
  private readonly placed = new WeakMap<Cannon, number>();
  private readonly shots = new Map<Side, HTMLCanvasElement>();
  private size = 1;
  private scale = 1;
  private ox = 0;
  private oy = 0;
  private tall = false;
  private dirty = true;
  private w = 0;
  private h = 0;
  private readonly tint: Uint8Array;
  private readonly cols: number;
  private readonly rows: number;
  private readonly waterCols: number;
  private readonly water: number[];
  private readonly scenery: (Point & {
    tile: number;
    tree: boolean;
    size: number;
  })[] = [];
  kind: Kind = "cannon";
  showSites = false;
  hoverTile = -1;

  constructor(
    private canvas: HTMLCanvasElement,
    readonly game: Arena,
  ) {
    this.c = canvas.getContext("2d", { alpha: false })!;
    this.cols = game.map.width();
    this.rows = game.map.height();
    this.waterCols = this.cols / SCALE + 3;
    const waterRows = this.rows / SCALE + 10;
    this.water = new PseudoRandom(111).shuffleArray(
      Array.from({ length: this.waterCols * waterRows }, (_, i) => i),
    );
    // Use stable tile shades independent of the row length so larger
    // islands don't acquire diagonal bands.
    const palette = new PseudoRandom(7349);
    this.tint = Uint8Array.from({ length: game.tileCount }, () =>
      palette.nextInt(0, shades[0].length),
    );
    const rng = new PseudoRandom(481);
    for (let i = 0; i < this.game.tileCount; i++) {
      if (!game.map.isLand(i)) continue;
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
    const cols = this.tall ? this.rows : this.cols,
      rows = this.tall ? this.cols : this.rows;
    this.size = Math.min(
      width / (cols + 1.4 * SCALE),
      height / (rows + 1.35 * SCALE),
    );
    this.ox = (width - cols * this.size) / 2;
    this.oy = (height - (rows + 0.19 * SCALE) * this.size) / 2;
    this.dirty = true;
  }
  private screen({ x, y }: Point): Point {
    return this.tall ? { x: y, y: this.cols - x } : { x, y };
  }
  private cell(t: number) {
    return this.screen({
      x: this.game.map.x(t) + 0.5,
      y: this.game.map.y(t) + 0.5,
    });
  }
  tileAt(clientX: number, clientY: number) {
    const box = this.canvas.getBoundingClientRect();
    const x = Math.floor((clientX - box.left - this.ox) / this.size);
    const y = Math.floor((clientY - box.top - this.oy) / this.size);
    const col = this.tall ? this.cols - 1 - y : x;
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
    water.addColorStop(0, "#17b8d4");
    water.addColorStop(0.56, "#098ab9");
    water.addColorStop(1, "#073e75");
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
    for (let col = 0; col < this.cols; col += SCALE)
      for (let row = 0; row < this.rows; row += SCALE) {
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
      [0.19, 1.72, "#25c3d829"],
      [0.2, 1.28, "#23c9d450"],
      [0.22, 0.87, "#2aded6a6"],
      [0.24, 0.58, "#76f8e3"],
      [0.24, 0.34, "#defdf2"],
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
    for (let t = 0; t < this.game.tileCount; t++)
      if (map.isLand(t)) this.paint(c, t);
    this.dirty = false;
  }
  private paint(c: CanvasRenderingContext2D, t: number) {
    const { x, y } = this.cell(t);
    c.fillStyle = shades[this.game.map.ownerID(t)][this.tint[t]];
    c.fillRect(x - 0.51, y - 0.51, 1.02, 1.02);
    // Light the upper bevel and recess the two lower edges. Only the
    // affected pieces of this cached surface change during play.
    c.fillStyle = "#12245430";
    c.fillRect(x - 0.5, y + 0.375, 1, 0.125);
    c.fillRect(x + 0.415, y - 0.5, 0.085, 0.875);
    c.fillStyle = "#ffffff32";
    c.fillRect(x - 0.46, y - 0.49, 0.88, 0.085);
    c.fillStyle = "#ffffff16";
    c.fillRect(x - 0.5, y - 0.46, 0.07, 0.8);
  }
  record(now: number) {
    for (const hit of this.game.impacts) {
      if (hit.effect !== "hit") this.fx.push({ ...hit, time: now });
    }
    if (!this.game.changed.length) return;
    const motion = !prefersReducedMotion();
    const c = this.cache.getContext("2d")!;
    const blasts = this.game.impacts.filter((hit) => hit.effect === "mortar");
    for (const change of this.game.changed) {
      const { tile } = change;
      if (!this.dirty) this.paint(c, tile);
      if (!motion) continue;
      // A recapture can happen before the first flip shows its new face.
      const prev = this.flips.get(tile);
      const from =
        prev && now < prev.start + FLIP_SECONDS / 2 ? prev.from : change.from;
      // A mortar turns the tiles over in a ripple from the impact point.
      let delay = 0;
      for (const blast of blasts) {
        if (blast.side !== change.to) continue;
        const dx = this.game.map.x(tile) + 0.5 - blast.x;
        const dy = this.game.map.y(tile) + 0.5 - blast.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance <= (blast.radius ?? MORTAR_START)) {
          delay = 0.016 * distance;
          break;
        }
      }
      this.flips.set(tile, { ...change, from, start: now + delay });
    }
  }

  // The terrain cache and hit testing already have the new owner. Only
  // the moving face is transient, so a resize or pause loses no captures.
  private drawFlips(now: number) {
    const c = this.c;
    for (const [tile, flip] of this.flips) {
      const t = Math.max(0, (now - flip.start) / FLIP_SECONDS);
      if (t >= 1) {
        this.flips.delete(tile);
        continue;
      }
      const { x, y } = this.cell(tile);
      const lift = Math.sin(Math.PI * t);
      const facing = Math.cos(Math.PI * t);
      const w = 0.5 + 0.14 * lift;
      const h = Math.max(0.055, Math.abs(facing) * w);
      const tilt = 0.13 * lift * Math.sign(facing);
      c.fillStyle = dark[flip.to];
      c.fillRect(x - 0.5, y - 0.5, 1, 1);
      const top = y - 0.42 * lift - h;
      c.beginPath();
      c.moveTo(x - w + tilt, top);
      c.lineTo(x + w - tilt, top);
      c.lineTo(x + w + tilt, top + 2 * h);
      c.lineTo(x - w - tilt, top + 2 * h);
      c.closePath();
      c.fillStyle = shades[t < 0.5 ? flip.from : flip.to][this.tint[tile]];
      c.fill();
      c.strokeStyle = "#fffbd2";
      c.lineWidth = 0.13 * lift;
      if (lift > 0) c.stroke();
    }
  }

  private marker(target: Point, side: Side, radius: number, preview = false) {
    const c = this.c;
    const p = this.screen(target);
    c.save();
    c.translate(p.x, p.y);
    const color = team[side];
    c.setLineDash([0.55, 0.45]);
    disk(
      c,
      0,
      0,
      radius,
      preview ? "#fff7c429" : "#ffffff09",
      preview ? "#fff5ad" : "#1327469c",
      0.23,
    );
    if (!preview) disk(c, 0, 0, radius, "transparent", "#ffffffae", 0.1);
    c.setLineDash([]);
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
    if (this.game.weaponError(BLUE, this.kind)) return;
    if (this.showSites) {
      c.fillStyle = "#88fff833";
      for (let t = 0; t < this.game.tileCount; t++) {
        if (this.game.placementError(BLUE, t, this.kind)) continue;
        const { x, y } = this.cell(t);
        c.fillRect(x - 0.45, y - 0.45, 0.9, 0.9);
      }
    }
    const tile = this.hoverTile;
    if (tile < 0 || this.game.map.ownerID(tile) !== BLUE) return;
    const { x, y } = this.cell(tile);
    const valid = !this.game.placementError(BLUE, tile, this.kind);
    if (!valid && !this.showSites) return;
    const kind = this.kind;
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
      c.globalAlpha = 0.63;
      const scale = isTroop(kind) ? (kind === "runner" ? 1.48 : 1.9) : 2.4;
      c.scale(scale, scale);
      const dir = this.game.forward(BLUE, tile, kind);
      const bearing =
        kind === "starburst"
          ? 0
          : Math.atan2(dir.y, dir.x) - (this.tall ? Math.PI / 2 : 0);
      weapon(c, kind, BLUE, bearing, 0);
    }
    c.restore();
    if (valid && kind === "mortar")
      this.marker(this.game.mortarTarget(BLUE, tile), BLUE, MORTAR_START, true);
  }

  private base(gun: Cannon, now: number, motion: boolean) {
    const c = this.c;
    const p = this.screen(gun);
    const dir =
      gun.kind === "cannon" ? sweep(gun, this.game.ticks) : gun.forward;
    const bearing =
      gun.kind === "starburst"
        ? motion
          ? this.game.ticks * 0.019
          : 0
        : Math.atan2(dir.y, dir.x) - (this.tall ? Math.PI / 2 : 0);
    const recoil = Math.max(
      0,
      1 - (this.game.ticks - gun.lastShot) / (gun.kind === "cannon" ? 2 : 12),
    );
    c.save();
    c.translate(p.x, p.y);
    if (!this.placed.has(gun)) this.placed.set(gun, now);
    const t = motion ? Math.min(1, (now - this.placed.get(gun)!) / 0.24) : 1;
    if (t < 1) {
      // A short spring on placement, with the footprint staying centered.
      const size = 1 - 0.55 * (1 - t) ** 2 * Math.cos(t * Math.PI * 1.6);
      c.globalAlpha = 1 - t;
      disk(c, 0, 0, 1.6 + t * 2.1, "#ffffff35", "#fff2a6", 0.19);
      c.globalAlpha = 1;
      c.scale(size, size);
    }
    c.scale(2.4, 2.4);
    weapon(c, gun.kind, gun.side, bearing, motion ? recoil : 0);
    const left = gun.hp / MAX_HP;
    if (this.game.ticks - gun.lastHit < 8)
      disk(c, 0, 0, 1.17, "#ffaf6933", "#fff3b4", 0.075);
    // Keep healthy structures clear of bars on crowded islands.
    if (left < 1) {
      c.fillStyle = "#081b36";
      c.beginPath();
      c.roundRect(-0.94, 1.07, 1.88, 0.28, 0.13);
      c.fill();
      c.fillStyle =
        left <= 0.25 ? "#ff6267" : left <= 0.5 ? "#ffd94b" : "#9effc6";
      c.beginPath();
      c.roundRect(-0.86, 1.14, 1.72 * left, 0.14, 0.07);
      c.fill();
    }
    c.restore();
  }
  // A busy match can put over a thousand of these on screen at once.
  // Render the curved highlight once per team at high resolution.
  private pelletSprite(side: Side) {
    let sprite = this.shots.get(side);
    if (sprite) return sprite;
    sprite = document.createElement("canvas");
    sprite.width = sprite.height = 48;
    const c = sprite.getContext("2d")!;
    c.translate(24, 24);
    const fill = c.createRadialGradient(-7, -9, 1, 0, 0, 20);
    fill.addColorStop(0, "#fff");
    fill.addColorStop(0.48, pellet[side]);
    fill.addColorStop(1, team[side]);
    disk(c, 0, 0, 20, fill, "#0e2446", 4);
    disk(c, -6, -8, 5, "#ffffffed");
    this.shots.set(side, sprite);
    return sprite;
  }

  private drawUnit(unit: Troop, time: number) {
    const c = this.c;
    const p = this.screen(unit);
    const size =
      unit.kind === "swarm"
        ? Math.max(0.8, 5 / this.size)
        : unit.kind === "runner"
          ? Math.max(1.48, 8 / this.size)
          : Math.max(1.91, 8.5 / this.size);
    const bearing =
      Math.atan2(unit.dy, unit.dx) - (this.tall ? Math.PI / 2 : 0);
    c.save();
    c.translate(p.x, p.y);
    c.scale(size, size);
    mobile(c, unit.kind, unit.side, bearing, time * 16 + unit.paint);
    if (unit.hp < troopHP[unit.kind]) {
      c.fillStyle = "#091d35";
      c.fillRect(-0.84, 1.04, 1.68, 0.25);
      c.fillStyle = "#9effc6";
      c.fillRect(-0.8, 1.09, (1.6 * unit.hp) / troopHP[unit.kind], 0.15);
    }
    c.restore();
  }

  draw(now: number) {
    // A hidden or not-yet-laid-out canvas cannot be a drawImage source.
    if (!this.cache.width || !this.cache.height) return;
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
      const x = (index % this.waterCols) - 1.5,
        y = Math.floor(index / this.waterCols) - 5;
      const col = Math.floor(x * SCALE),
        row = Math.floor(y * SCALE);
      const map = this.game.map;
      if (map.isValidCoord(col, row) && map.isLand(map.ref(col, row))) continue;
      const p = this.tall
        ? { x: y + 0.25, y: this.cols / SCALE - x }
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
    if (motion && !this.game.result) this.drawFlips(now);
    else this.flips.clear();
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
    for (const shot of this.game.rounds) {
      const p = this.screen(shot);
      const tail = this.screen({
        x: shot.x - shot.dx * 1.24,
        y: shot.y - shot.dy * 1.24,
      });
      const color = pellet[shot.side];
      c.beginPath();
      c.moveTo(tail.x, tail.y);
      c.lineTo(p.x, p.y);
      c.strokeStyle = color + "99";
      c.lineWidth = 0.47;
      c.stroke();
      c.drawImage(
        this.pelletSprite(shot.side),
        p.x - 0.52,
        p.y - 0.52,
        1.04,
        1.04,
      );
    }
    for (const unit of this.game.units) this.drawUnit(unit, time);
    for (const gun of this.game.cannons) this.base(gun, now, motion);
    for (const gun of this.game.cannons) {
      if (gun.kind === "mortar") this.marker(gun.target, gun.side, gun.radius);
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
      c.strokeStyle = pellet[pod.side] + "99";
      c.lineWidth = 0.88;
      c.stroke();
      c.lineWidth = 0.28;
      c.strokeStyle = "#fffbd8";
      c.stroke();
      c.translate(p.x, p.y);
      shell(c, "starburst", pod.side, motion ? this.game.ticks * 0.13 : 0);
      c.restore();
    }
    for (const s of this.game.shells) {
      // A shell can outlive the mortar that launched it.
      if (s.source.hp <= 0) this.marker(s.target, s.side, s.radius);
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
      const radius = f.radius ?? (big ? 4.4 : f.effect === "spawn" ? 2.8 : 1);
      const color = pellet[f.side];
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
    if (this.showSites || this.hoverTile >= 0) this.sites();
  }
}
