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
// The star has five-fold symmetry, so it needs only a fifth of a turn.
export const spriteSize = 72;
export const poses = {
  cannon: { angles: 48, kicks: 2 },
  shotgun: { angles: 48, kicks: 3 },
  mortar: { angles: 1, kicks: 5 },
  starburst: { angles: 12, kicks: 3 },
  generator: { angles: 1, kicks: 1 },
} satisfies Record<Kind, { angles: number; kicks: number }>;
export const poseAngle = (kind: Kind, yaw: number) =>
  (yaw * Math.PI * 2) / (kind === "starburst" ? 60 : poses[kind].angles);
export type Sheet = { kind: Kind; kick: number; bitmap: ImageBitmap };
