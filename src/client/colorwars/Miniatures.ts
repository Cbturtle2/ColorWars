import type { Kind, Side } from "@openfront/engine-lib/colorwars/Arena";
import { arcadeModel } from "./ArcadeModels";
import { blockModel } from "./BlockModels";
import { clayModel } from "./ClayModels";
import { comicModel } from "./ComicModels";
import { facetModel } from "./FacetModels";
import { inkModel } from "./InkModels";
import { shade } from "./Materials";
import { Model, rise } from "./Model";
import { neonModel } from "./NeonModels";
import { pixelModel } from "./PixelModels";
import { steelModel } from "./SteelModels";
import type { Style } from "./Style";
import { woodModel } from "./WoodModels";

const models = {
  arcade: arcadeModel,
  block: blockModel,
  clay: clayModel,
  comic: comicModel,
  facet: facetModel,
  ink: inkModel,
  neon: neonModel,
  pixel: pixelModel,
  steel: steelModel,
  wood: woodModel,
} satisfies Record<Style, typeof arcadeModel>;

const tau = 2 * Math.PI;

export function miniature(
  kind: Kind,
  side: Side,
  style: Style,
  n: number,
  bearing: number,
  recoil: number,
) {
  const yaw =
    kind === "generator" || kind === "mortar"
      ? -0.38
      : kind === "starburst"
        ? -0.18
        : Math.atan2(Math.sin(bearing) / rise, Math.cos(bearing)) - Math.PI / 2;
  const model = new Model(n, style, yaw);
  models[style](model, kind, bearing, recoil);
  return shade(model, side);
}

// Cache poses rather than drawing every mesh every frame. All teams use
// the same pose increments. A cap bounds memory across style changes.
const sprites = new Map<string, HTMLCanvasElement>();
export type Detail = "card" | "large" | "small";
const resolution = { card: 216, large: 144, small: 88 };
const turn = (angle: number, frames: number) =>
  ((Math.round((angle / tau) * frames) % frames) + frames) % frames;

export function drawModel(
  c: CanvasRenderingContext2D,
  kind: Kind,
  side: Side,
  style: Style,
  bearing: number,
  recoil: number,
  detail: Detail,
) {
  const size = style === "pixel" ? 40 : resolution[detail];
  const turret = kind === "cannon" || kind === "shotgun";
  const angles = turret ? 72 : kind === "starburst" ? 60 : 1;
  // A five-point star repeats after a fifth of a turn.
  const yaw =
    kind === "starburst"
      ? turn(bearing, angles) % (angles / 5)
      : turn(bearing, angles);
  const kick =
    kind === "generator"
      ? 0
      : kind === "cannon"
        ? Number(recoil > 0.5)
        : Math.round(recoil * 4);
  const key = [style, kind, side, size, yaw, kick].join("/");
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = sprite.height = size;
    const ctx = sprite.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    img.data.set(
      miniature(
        kind,
        side,
        style,
        size,
        (yaw * tau) / angles,
        kick / (kind === "cannon" ? 1 : 4),
      ),
    );
    ctx.putImageData(img, 0, 0);
    if (sprites.size >= 640) sprites.delete(sprites.keys().next().value!);
  } else sprites.delete(key);
  sprites.set(key, sprite);
  c.save();
  if (style === "pixel") c.imageSmoothingEnabled = false;
  if (style === "neon") {
    c.shadowBlur = detail === "card" ? 5 : 2;
    c.shadowColor = "#89edff";
  }
  // Put the muzzle flare behind the barrel when it faces away.
  const flare = turret && recoil > 0.35;
  const burst = () => {
    if (kind === "shotgun") {
      for (const offset of [-0.22, 0, 0.22]) flash(c, bearing + offset, recoil);
    } else flash(c, bearing, recoil);
  };
  if (flare && Math.sin(bearing) < 0) burst();
  c.drawImage(sprite, -1.5, -1.5, 3, 3);
  if (flare && Math.sin(bearing) >= 0) burst();
  c.restore();
}

function flash(c: CanvasRenderingContext2D, angle: number, recoil: number) {
  const length = 1 / Math.hypot(Math.cos(angle), Math.sin(angle) / rise);
  c.save();
  c.translate(0, -0.37);
  c.rotate(angle);
  c.translate(length * (recoil > 0.5 ? 1.06 : 1.22), 0);
  c.scale(length * recoil, recoil);
  for (const color of ["#ff8d21", "#fff9bd"]) {
    c.beginPath();
    c.moveTo(0, -0.1);
    c.lineTo(0.43, -0.27);
    c.lineTo(0.33, -0.09);
    c.lineTo(0.88, 0);
    c.lineTo(0.33, 0.09);
    c.lineTo(0.43, 0.27);
    c.lineTo(0, 0.1);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.scale(0.76, 0.67);
  }
  c.restore();
}
