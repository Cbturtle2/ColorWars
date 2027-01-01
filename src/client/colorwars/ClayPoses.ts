import type { Kind, Side } from "@openfront/engine-lib/colorwars/Arena";
import { bakeryModel } from "./BakeryModels";
import { castleModel } from "./CastleModels";
import { clayModel } from "./ClayModels";
import { dinosModel } from "./DinosModels";
import { gardenModel } from "./GardenModels";
import { shade } from "./Materials";
import { Model, rise } from "./Model";
import { orbitModel } from "./OrbitModels";
import { reefModel } from "./ReefModels";
import { spookyModel } from "./SpookyModels";
import type { Style } from "./Style";
import { winterModel } from "./WinterModels";
import { workshopModel } from "./WorkshopModels";

const models = {
  bakery: bakeryModel,
  castle: castleModel,
  clay: clayModel,
  dinos: dinosModel,
  garden: gardenModel,
  orbit: orbitModel,
  reef: reefModel,
  spooky: spookyModel,
  winter: winterModel,
  workshop: workshopModel,
} satisfies Record<Style, typeof clayModel>;

export function sculpt(
  kind: Kind,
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
  const model = new Model(n, yaw);
  models[style](model, kind, bearing, recoil);
  if (kind === "generator") {
    // Render the charge beads in the same depth buffer as each generator
    // so they pass behind the model and pick up its light and occlusion.
    for (let i = 0; i < 3; i++) {
      const a = bearing + i * ((Math.PI * 2) / 3);
      const z = 0.87 + 0.22 * Math.sin(a * 3);
      model.ball("gold", 1.245 * Math.cos(a), 1.245 * Math.sin(a), z, 0.176);
      model.ball(
        "sand",
        1.24 * Math.cos(a - 0.22),
        1.24 * Math.sin(a - 0.22),
        z,
        0.086,
      );
    }
  }
  return model;
}

export function miniature(
  kind: Kind,
  side: Side,
  style: Style,
  n: number,
  bearing: number,
  recoil: number,
) {
  return shade(sculpt(kind, style, n, bearing, recoil), [side]);
}

// Pack each pose into one row, with the eight team colors across it.
// Only one repeat of the five-point star and three orbiting beads is needed.
export const spriteSize = 72;
export const poses = {
  cannon: { angles: 48, kicks: 2 },
  shotgun: { angles: 48, kicks: 3 },
  mortar: { angles: 1, kicks: 5 },
  starburst: { angles: 12, kicks: 3 },
  generator: { angles: 24, kicks: 1 },
} satisfies Record<Kind, { angles: number; kicks: number }>;
export function turnFrames(kind: Kind) {
  const repeats = kind === "starburst" ? 5 : kind === "generator" ? 3 : 1;
  return poses[kind].angles * repeats;
}
export const poseAngle = (kind: Kind, yaw: number) =>
  (yaw * Math.PI * 2) / turnFrames(kind);
export type Sheet = { kind: Kind; kick: number; bitmap: ImageBitmap };
