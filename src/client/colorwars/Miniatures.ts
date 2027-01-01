import type { Kind, Side } from "@openfront/engine-lib/colorwars/Arena";
import { miniature, poses, spriteSize, type Sheet } from "./ClayPoses";
import { rise } from "./Model";
import type { Style } from "./Style";
export { miniature } from "./ClayPoses";

const tau = 2 * Math.PI;
const sheets = new Map<Kind, ImageBitmap[]>();
let activeStyle: Style | undefined;
let renderer: Worker | undefined;

export function prepareSheets(style?: Style) {
  if (style === activeStyle) return;
  activeStyle = style;
  renderer?.terminate();
  renderer = undefined;
  for (const list of sheets.values()) for (const bitmap of list) bitmap.close();
  sheets.clear();
  if (
    !style ||
    typeof Worker === "undefined" ||
    typeof OffscreenCanvas === "undefined"
  )
    return;
  try {
    const worker = new Worker(
      new URL("./ClaySheets.worker.ts", import.meta.url),
      { type: "module" },
    );
    renderer = worker;
    const stop = () => {
      worker.terminate();
      if (renderer === worker) renderer = undefined;
    };
    worker.onerror = stop;
    worker.onmessage = ({ data }: MessageEvent<Sheet | null>) => {
      if (!data) {
        stop();
        return;
      }
      const { kind, bitmap, kick } = data;
      if (worker !== renderer) {
        bitmap.close();
        return;
      }
      const list = sheets.get(kind) ?? [];
      list[kick] = bitmap;
      sheets.set(kind, list);
    };
    worker.postMessage(style);
  } catch {
    // Workers can be disabled by the browser. The local sprite cache
    // below still draws every model in that case.
    renderer?.terminate();
    renderer = undefined;
  }
}

// Cards, duels and the fallback during worker startup use a bounded cache.
const sprites = new Map<string, HTMLCanvasElement>();
export type Detail = "card" | "large" | "small" | "crowd";
const resolution = { card: 216, large: 144, small: 88, crowd: 72 };
const turn = (angle: number, frames: number) =>
  ((Math.round((angle / tau) * frames) % frames) + frames) % frames;

function spriteFor(
  kind: Kind,
  side: Side,
  style: Style,
  size: number,
  angle: number,
  recoil: number,
) {
  const key = [style, kind, side, size, angle, recoil].join("/");
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = document.createElement("canvas");
    sprite.width = sprite.height = size;
    const ctx = sprite.getContext("2d")!;
    const img = ctx.createImageData(size, size);
    img.data.set(miniature(kind, side, style, size, angle, recoil));
    ctx.putImageData(img, 0, 0);
    if (sprites.size >= 640) sprites.delete(sprites.keys().next().value!);
  } else sprites.delete(key);
  sprites.set(key, sprite);
  return sprite;
}

export function drawModel(
  c: CanvasRenderingContext2D,
  kind: Kind,
  side: Side,
  style: Style,
  bearing: number,
  recoil: number,
  detail: Detail,
) {
  const turret = kind === "cannon" || kind === "shotgun";
  const crowd = detail === "crowd" && activeStyle === style;
  const { angles, kicks } = poses[kind];
  const yaw =
    kind === "starburst"
      ? turn(bearing, 60) % 12
      : turret
        ? turn(bearing, crowd ? angles : 72)
        : 0;
  const kick = Math.round(recoil * (kicks - 1));
  const strip = crowd ? sheets.get(kind)?.[kick] : undefined;
  const flare = turret && recoil > 0.35;
  if (flare && Math.sin(bearing) < 0) flash(c, kind, bearing, recoil);
  if (strip) {
    const n = spriteSize;
    c.drawImage(strip, (side - 1) * n, yaw * n, n, n, -1.5, -1.5, 3, 3);
  } else {
    // A quick first pose keeps freshly placed structures visible while
    // their full-resolution angles are being shaded in the background.
    const waiting = crowd && renderer;
    const size = waiting ? 40 : resolution[detail];
    const frames =
      kind === "starburst" ? 60 : turret ? (crowd ? angles : 72) : 1;
    const sprite = spriteFor(
      kind,
      side,
      style,
      size,
      (yaw * tau) / frames,
      kick / Math.max(1, kicks - 1),
    );
    c.drawImage(sprite, -1.5, -1.5, 3, 3);
  }
  if (flare && Math.sin(bearing) >= 0) flash(c, kind, bearing, recoil);
}

function flash(
  c: CanvasRenderingContext2D,
  kind: Kind,
  angle: number,
  recoil: number,
) {
  if (kind === "shotgun") {
    for (const offset of [-0.22, 0, 0.22]) spark(c, angle + offset, recoil);
  } else spark(c, angle, recoil);
}
function spark(c: CanvasRenderingContext2D, angle: number, recoil: number) {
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
