import type { IslandView } from "./IslandView";
import { drawTileFlip } from "./TileFlip";

const edge = 32;
const frames = 16;
const height = 48;

// On large islands the pieces are only a few pixels across. Render their
// bevels and flip poses once at the camera's center, then place and scale
// each piece at its projected position. No limit on simultaneous flips.
export class TileSprites {
  private readonly tiles = document.createElement("canvas");
  private readonly animations = new Map<number, HTMLCanvasElement>();
  private readonly stride: number;
  constructor(
    private readonly shades: string[][],
    private readonly view: IslandView,
    private readonly x: number,
    private readonly y: number,
  ) {
    this.stride = shades[0].length;
    this.tiles.width = edge * this.stride;
    this.tiles.height = edge * shades.length;
    const c = this.tiles.getContext("2d")!;
    for (const [owner, colors] of shades.entries())
      for (const [tint, color] of colors.entries()) {
        c.setTransform(edge, 0, 0, edge, tint * edge, owner * edge);
        c.fillStyle = color;
        c.fillRect(0, 0, 1, 1);
        c.fillStyle = "#12245430";
        c.fillRect(0, 0.875, 1, 0.125);
        c.fillRect(0.915, 0, 0.085, 0.875);
        c.fillStyle = "#ffffff32";
        c.fillRect(0.04, 0.01, 0.88, 0.085);
        c.fillStyle = "#ffffff16";
        c.fillRect(0, 0.04, 0.07, 0.8);
      }
  }
  paint(c: CanvasRenderingContext2D, owner: number, tint: number) {
    c.drawImage(
      this.tiles,
      edge * tint,
      edge * owner,
      edge,
      edge,
      -0.517,
      -0.517,
      1.034,
      1.034,
    );
  }
  private strip(owner: number, tint: number) {
    const id = owner * this.stride + tint;
    let strip = this.animations.get(id);
    if (strip) return strip;
    strip = document.createElement("canvas");
    strip.width = edge * frames;
    strip.height = height;
    const c = strip.getContext("2d")!;
    const center = this.view.project(this.x, this.y);
    const color = this.shades[owner][tint];
    for (let i = 0; i < frames; i++) {
      c.setTransform(
        20,
        0,
        0,
        20,
        i * edge + 16 - 20 * center.x,
        32 - 20 * center.y,
      );
      drawTileFlip(
        c,
        this.view.project,
        this.x,
        this.y,
        i / frames,
        color,
        color,
      );
    }
    this.animations.set(id, strip);
    return strip;
  }
  flip(
    c: CanvasRenderingContext2D,
    p: { x: number; y: number; scale: number },
    t: number,
    from: number,
    to: number,
    tint: number,
  ) {
    const frame = Math.floor(t * frames);
    const strip = this.strip(frame < frames / 2 ? from : to, tint);
    const scale = p.scale / 20;
    c.drawImage(
      strip,
      frame * edge,
      0,
      edge,
      height,
      p.x - 16 * scale,
      p.y - 32 * scale,
      edge * scale,
      height * scale,
    );
  }
}
