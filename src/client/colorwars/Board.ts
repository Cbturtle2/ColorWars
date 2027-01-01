import {
  Arena,
  BLUE,
  type Cannon,
  type TileChange,
  type Impact,
  type Kind,
  MORTAR_START,
  SCALE,
  MAX_HP,
  type Side,
  sweep,
  type Point,
} from "@openfront/engine-lib/colorwars/Arena";
import { PseudoRandom } from "@openfront/engine-lib/PseudoRandom";
import { prefersReducedMotion } from "../utilities/ReducedMotion";
import { weapon, shell, disk, pine, rock } from "./Art";
import { IslandView } from "./IslandView";
import { prepareSheets } from "./Miniatures";
import { team, pellet } from "./Palette";
import { defaultStyle, type Style } from "./Style";
import { drawTileFlip } from "./TileFlip";
import { TileSprites } from "./TileSprites";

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
const STRUCTURE_SCALE = 1.85;
type Flip = TileChange & { start: number };

export class Board {
  private readonly cache = document.createElement("canvas");
  private readonly c: CanvasRenderingContext2D;
  private readonly fx: (Impact & { time: number })[] = [];
  private readonly flips = new Map<number, Flip>();
  private readonly placed = new WeakMap<Cannon, number>();
  private readonly shots = new Map<number, HTMLCanvasElement>();
  private readonly props = new Map<string, HTMLCanvasElement>();
  private size = 1;
  private detail: "small" | "large" | "crowd" = "large";
  private scale = 1;
  private ox = 0;
  private oy = 0;
  private tall = false;
  private view!: IslandView;
  private tiles?: TileSprites;
  private lastDraw = -1;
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
  style: Style = defaultStyle;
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
    this.view = new IslandView(this.cols, this.rows, this.tall);
    this.size = Math.min(width / this.view.width, height / this.view.height);
    this.detail =
      this.game.players.length >= 5
        ? "crowd"
        : this.size < 12
          ? "small"
          : "large";
    this.ox = (width - (this.tall ? this.rows : this.cols) * this.size) / 2;
    this.oy = height / 2 - this.view.offsetY * this.size;
    this.dirty = true;
  }
  private screen({ x, y }: Point, z = 0) {
    return this.view.project(x, y, z);
  }
  private cell(t: number) {
    return this.screen({
      x: this.game.map.x(t) + 0.5,
      y: this.game.map.y(t) + 0.5,
    });
  }
  tileAt(clientX: number, clientY: number) {
    const box = this.canvas.getBoundingClientRect();
    if (!this.size) return -1;
    const point = this.view.ground(
      (clientX - box.left - this.ox) / this.size,
      (clientY - box.top - this.oy) / this.size,
    );
    const col = Math.floor(point.x),
      row = Math.floor(point.y);
    const map = this.game.map;
    return map.isValidCoord(col, row) ? map.ref(col, row) : -1;
  }
  anchor(tile: number) {
    const p = this.cell(tile);
    return { x: this.ox + p.x * this.size, y: this.oy + p.y * this.size };
  }

  private terrain() {
    this.tiles =
      this.detail === "crowd"
        ? new TileSprites(shades, this.view, this.cols / 2, this.rows / 2)
        : undefined;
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
    c.scale(1 / SCALE, 1 / SCALE);
    this.view.coastline(c, map);
    for (let t = 0; t < this.game.tileCount; t++)
      if (map.isLand(t)) this.paint(c, t);
    this.dirty = false;
  }
  private paint(c: CanvasRenderingContext2D, t: number) {
    c.save();
    this.view.flatten(c, this.cell(t));
    if (this.tiles) {
      this.tiles.paint(c, this.game.map.ownerID(t), this.tint[t]);
      c.restore();
      return;
    }
    c.fillStyle = shades[this.game.map.ownerID(t)][this.tint[t]];
    c.fillRect(-0.517, -0.517, 1.034, 1.034);
    // Light the upper bevel and recess the two lower edges. Only the
    // affected pieces of this cached surface change during play.
    c.fillStyle = "#12245430";
    c.fillRect(-0.5, 0.375, 1, 0.125);
    c.fillRect(0.415, -0.5, 0.085, 0.875);
    c.fillStyle = "#ffffff32";
    c.fillRect(-0.46, -0.49, 0.88, 0.085);
    c.fillStyle = "#ffffff16";
    c.fillRect(-0.5, -0.46, 0.07, 0.8);
    c.restore();
  }
  record(now: number) {
    this.lastDraw = -1;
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
      if (this.tiles) {
        this.tiles.flip(
          c,
          this.cell(tile),
          t,
          flip.from,
          flip.to,
          this.tint[tile],
        );
        continue;
      }
      const map = this.game.map;
      drawTileFlip(
        c,
        this.view.project,
        map.x(tile) + 0.5,
        map.y(tile) + 0.5,
        t,
        shades[flip.from][this.tint[tile]],
        shades[flip.to][this.tint[tile]],
      );
    }
  }

  private marker(target: Point, side: Side, radius: number, preview = false) {
    const c = this.c;
    const p = this.screen(target);
    c.save();
    this.view.flatten(c, p);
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
    c.restore();
    c.save();
    c.translate(p.x, p.y);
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
        if (this.game.placementError(BLUE, t)) continue;
        c.save();
        this.view.flatten(c, this.cell(t));
        c.fillRect(-0.45, -0.45, 0.9, 0.9);
        c.restore();
      }
    }
    const tile = this.hoverTile;
    if (tile < 0 || this.game.map.ownerID(tile) !== BLUE) return;
    const p = this.cell(tile);
    const valid = !this.game.placementError(BLUE, tile);
    if (!valid && !this.showSites) return;
    const kind = this.kind;
    c.save();
    this.view.flatten(c, p);
    disk(
      c,
      0,
      0,
      STRUCTURE_SCALE * 1.36,
      valid ? "#fff7917d" : "#dc1e3c83",
      valid ? "#ffee74" : "#ffcaca",
      0.19,
    );
    c.restore();
    if (valid) {
      c.save();
      c.translate(p.x, p.y);
      c.scale(STRUCTURE_SCALE * p.scale, STRUCTURE_SCALE * p.scale);
      c.globalAlpha = 0.63;
      let bearing = 0;
      if (kind === "cannon" || kind === "shotgun") {
        const dir = this.game.forward(BLUE, tile, kind);
        bearing = this.view.bearing(p, dir.x, dir.y);
      }
      weapon(c, kind, BLUE, bearing, 0, this.style, this.detail);
      c.restore();
    }
    if (valid && kind === "mortar")
      this.marker(this.game.mortarTarget(BLUE, tile), BLUE, MORTAR_START, true);
  }

  private base(gun: Cannon, now: number, motion: boolean) {
    const c = this.c;
    const p = this.screen(gun);
    let bearing = 0;
    if (gun.kind === "cannon" || gun.kind === "shotgun") {
      const dir = sweep(gun, this.game.ticks);
      bearing = this.view.bearing(p, dir.x, dir.y);
    } else if (gun.kind === "starburst" && motion) {
      bearing = this.game.ticks * 0.019;
    } else if (gun.kind === "generator" && motion) {
      bearing = ((this.game.ticks + gun.phase) * Math.PI) / 90;
    }
    const recoil = Math.max(
      0,
      1 -
        (this.game.ticks - gun.lastShot) /
          (gun.kind === "cannon" ? 2 : gun.kind === "shotgun" ? 6 : 12),
    );
    c.save();
    c.translate(p.x, p.y);
    c.scale(STRUCTURE_SCALE * p.scale, STRUCTURE_SCALE * p.scale);
    if (!this.placed.has(gun)) this.placed.set(gun, now);
    const t = motion ? Math.min(1, (now - this.placed.get(gun)!) / 0.24) : 1;
    if (t < 1) {
      // A short spring on placement, with the footprint staying centered.
      const size = 1 - 0.55 * (1 - t) ** 2 * Math.cos(t * Math.PI * 1.6);
      c.globalAlpha = 1 - t;
      disk(c, 0, 0, 0.7 + t * 0.88, "#ffffff35", "#fff2a6", 0.08);
      c.globalAlpha = 1;
      c.scale(size, size);
    }
    c.beginPath();
    c.ellipse(0.28, 0.57, 1.18, 0.62, 0.25, 0, 2 * Math.PI);
    c.fillStyle = "#10205342";
    c.fill();
    weapon(
      c,
      gun.kind,
      gun.side,
      bearing,
      motion ? recoil : 0,
      this.style,
      this.detail,
    );
    if (gun.kind === "generator" && motion) {
      const cycle = ((this.game.ticks + gun.phase) % 120) / 120;
      if (cycle < 0.5) this.charge(cycle * 2);
    }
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
  // A little bolt floats out of the generator as it charges. The match
  // clock drives both this pulse and the satellites, so pausing freezes them.
  private charge(t: number) {
    const c = this.c;
    c.save();
    c.translate(0.18 * Math.sin(t * Math.PI), -1.03 - t * 1.18);
    const size = Math.min(1, t * 6) * (1 - 0.32 * t);
    c.scale(size, size);
    c.globalAlpha = Math.min(1, 3 * (1 - t));
    c.beginPath();
    c.moveTo(0.04, -0.46);
    c.lineTo(-0.3, 0.07);
    c.lineTo(-0.04, 0.07);
    c.lineTo(-0.16, 0.45);
    c.lineTo(0.32, -0.1);
    c.lineTo(0.06, -0.1);
    c.lineTo(0.2, -0.46);
    c.closePath();
    c.strokeStyle = "#784017";
    c.lineWidth = 0.13;
    c.stroke();
    c.fillStyle = "#ffdf43";
    c.fill();
    c.lineWidth = 0.05;
    c.strokeStyle = "#fff7b4";
    c.stroke();
    c.restore();
  }

  // Bake the shadow, rim and highlights into one sprite. Long ricochets
  // can leave thousands of balls in play in an eight-player game.
  private pelletSprite(side: Side, shotgun = false) {
    const key = shotgun ? -side : side;
    let sprite = this.shots.get(key);
    if (sprite) return sprite;
    sprite = document.createElement("canvas");
    sprite.width = 56;
    sprite.height = 68;
    const c = sprite.getContext("2d")!;
    c.translate(24, 24);
    c.beginPath();
    c.ellipse(10, 30, 17, 11, 0, 0, 2 * Math.PI);
    c.fillStyle = "#09204a55";
    c.fill();
    const fill = c.createRadialGradient(-7, -9, 1, 0, 0, 20);
    fill.addColorStop(0, "#fff");
    fill.addColorStop(0.48, pellet[side]);
    fill.addColorStop(1, team[side]);
    disk(c, 0, 0, 20, fill, "#0e2446", 5);
    if (shotgun) disk(c, 0, 0, 16, "transparent", "#ffd363", 4);
    disk(c, -6, -8, 5, "#ffffffed");
    this.shots.set(key, sprite);
    return sprite;
  }

  private scenerySprite(tree: boolean, blue: boolean) {
    const key = tree ? (blue ? "blue" : "green") : "rock";
    let sprite = this.props.get(key);
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = 96;
      sprite.height = 120;
      const c = sprite.getContext("2d")!;
      if (tree) pine(c, 48, 96, 80, blue);
      else rock(c, 48, 96, 80);
      this.props.set(key, sprite);
    }
    return sprite;
  }

  draw(now: number) {
    // A hidden or not-yet-laid-out canvas cannot be a drawImage source.
    if (!this.cache.width || !this.cache.height) return;
    // High refresh rate displays can request several draws of the exact
    // same simulation tick. Save that time for the next new frame.
    if (!this.dirty && now === this.lastDraw) return;
    this.lastDraw = now;
    prepareSheets(this.detail === "crowd" ? this.style : undefined);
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
    // Small wakes and glints drift just beyond the shore.
    for (let i = 0; i < 410; i++) {
      const index = this.water[i];
      const x = (index % this.waterCols) - 1.5,
        y = Math.floor(index / this.waterCols) - 5;
      const col = Math.floor(x * SCALE),
        row = Math.floor(y * SCALE);
      const map = this.game.map;
      if (map.isValidCoord(col, row) && map.isLand(map.ref(col, row))) continue;
      const p = this.view.project(x * SCALE, y * SCALE, -2.8);
      const alpha = 0.5 + 0.5 * Math.sin(i + time * 1.45);
      c.globalAlpha = 0.08 + 0.55 * alpha;
      const left = p.x + 0.72 * Math.sin(time * 0.8 + i);
      c.strokeStyle = "#c4ffff";
      c.lineWidth = 0.135;
      c.beginPath();
      c.moveTo(left, p.y);
      c.lineTo(left + 0.36 + (i % 4) * 0.225, p.y);
      c.stroke();
      if (i % 6 === 1) {
        c.beginPath();
        c.moveTo(left + 0.3, p.y - 0.27);
        c.lineTo(left + 0.3, p.y + 0.27);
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
      const s = prop.size * p.scale * (prop.tree ? 1 : 0.68);
      c.drawImage(
        this.scenerySprite(prop.tree, prop.tile % 2 === 0),
        p.x - 0.6 * s,
        p.y - 1.2 * s,
        1.2 * s,
        1.5 * s,
      );
    }
    for (const shot of this.game.rounds) {
      const p = this.screen(shot, 1.1);
      const unit = p.scale / 40;
      c.drawImage(
        this.pelletSprite(shot.side, shot.shotgun),
        p.x - 24 * unit,
        p.y - 24 * unit,
        56 * unit,
        68 * unit,
      );
    }
    for (const gun of this.game.cannons) this.base(gun, now, motion);
    for (const gun of this.game.cannons) {
      if (gun.kind === "mortar") this.marker(gun.target, gun.side, gun.radius);
    }
    for (const pod of this.game.pods) {
      const p = this.screen(pod, 1.52);
      const floor = this.screen(pod);
      disk(c, floor.x + 0.37, floor.y + 0.19, p.scale, "#0719474a");
      const end = this.screen(
        {
          x: pod.x - pod.dx * 3.8,
          y: pod.y - pod.dy * 3.8,
        },
        1.52,
      );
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
      c.scale(p.scale, p.scale);
      shell(c, "starburst", pod.side, motion ? this.game.ticks * 0.13 : 0);
      c.restore();
    }
    for (const s of this.game.shells) {
      // A shell can outlive the mortar that launched it.
      if (s.source.hp <= 0) this.marker(s.target, s.side, s.radius);
      const t = (this.game.ticks - s.launched) / (s.lands - s.launched);
      const height = 4 * t * (1 - t);
      const ground = {
        x: s.origin.x + (s.target.x - s.origin.x) * t,
        y: s.origin.y + (s.target.y - s.origin.y) * t,
      };
      const shadow = this.screen(ground);
      const p = this.screen(ground, 2.5 * (1 - t) + 10 * height);
      c.save();
      this.view.flatten(c, shadow);
      disk(c, 0.46 * height, 0.25 * height, 1.08 - 0.4 * height, "#0819395e");
      c.restore();
      c.save();
      c.translate(p.x, p.y);
      const r = (1.08 + 0.32 * height) * p.scale;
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
      const radius = (f.radius ?? (big ? 4.4 : 1)) * p.scale;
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
