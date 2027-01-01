import type { Kind, Side } from "@openfront/engine-lib/colorwars/Arena";
import { buildingModel } from "./BuildingModels";
import { shade } from "./Materials";
import { Model, rise } from "./Model";
import type { Style } from "./Style";
import { troopModel } from "./TroopModels";
import { weaponModel } from "./WeaponModels";

const tau = 2 * Math.PI;

export function miniature(
  kind: Kind,
  side: Side,
  style: Style,
  n: number,
  bearing: number,
  phase: number,
  recoil: number,
) {
  const yaw =
    kind === "recruiter" || kind === "barracks" || kind === "mortar"
      ? -0.38
      : kind === "starburst"
        ? -0.18
        : Math.atan2(Math.sin(bearing) / rise, Math.cos(bearing)) - Math.PI / 2;
  const model = new Model(n, style, yaw);
  if (kind === "runner" || kind === "swarm" || kind === "bulldozer")
    troopModel(model, kind, phase);
  else if (kind === "recruiter" || kind === "barracks")
    buildingModel(model, kind, recoil);
  else weaponModel(model, kind, bearing, recoil);
  return shade(model, side);
}

// Cache poses rather than drawing every mesh every frame. All teams use
// the same pose increments. A cap bounds memory across style changes.
const sprites = new Map<string, HTMLCanvasElement>();
export type Detail = "card" | "large" | "small";
const resolution = {
  card: { troop: 216, structure: 216 },
  large: { troop: 72, structure: 144 },
  small: { troop: 48, structure: 88 },
};
const turn = (angle: number, frames: number) =>
  ((Math.round((angle / tau) * frames) % frames) + frames) % frames;

export function drawModel(
  c: CanvasRenderingContext2D,
  kind: Kind,
  side: Side,
  style: Style,
  bearing: number,
  recoil: number,
  phase: number,
  detail: Detail,
) {
  const moving = kind === "runner" || kind === "bulldozer" || kind === "swarm";
  const size =
    style === "pixel" ? 40 : resolution[detail][moving ? "troop" : "structure"];
  const angles =
    kind === "cannon" ? 72 : kind === "starburst" ? 60 : moving ? 24 : 1;
  // A five-point star repeats after a fifth of a turn.
  const yaw =
    kind === "starburst"
      ? turn(bearing, angles) % (angles / 5)
      : turn(bearing, angles);
  const strides = kind === "bulldozer" ? 4 : 8;
  const stride = moving ? turn(phase, strides) : 0;
  const kick =
    kind === "recruiter" || moving
      ? 0
      : kind === "cannon"
        ? Number(recoil > 0.5)
        : Math.round(recoil * 4);
  const key = [style, kind, side, size, yaw, stride, kick].join("/");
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
        (stride * tau) / strides,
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
  const flare = kind === "cannon" && recoil > 0.35;
  if (flare && Math.sin(bearing) < 0) flash(c, bearing, recoil);
  c.drawImage(sprite, -1.5, -1.5, 3, 3);
  if (flare && Math.sin(bearing) >= 0) flash(c, bearing, recoil);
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
