import type { Kind } from "@openfront/engine-lib/colorwars/Arena";
import {
  poseAngle,
  poses,
  sculpt,
  spriteSize as n,
  type Sheet,
} from "./ClayPoses";
import { shade } from "./Materials";
import type { Style } from "./Style";

const worker = self as unknown as Worker;
const sides = [1, 2, 3, 4, 5, 6, 7, 8] as const;

// Send each complete strip as soon as it is ready. The UI never waits
// for this worker, even when changing the art in the middle of a match.
worker.onmessage = ({ data: style }: MessageEvent<Style>) => {
  for (const kind of Object.keys(poses) as Kind[]) {
    const { angles, kicks } = poses[kind];
    const sheet = new OffscreenCanvas(n * sides.length, n * angles);
    const c = sheet.getContext("2d")!;
    for (let kick = 0; kick < kicks; kick++) {
      const pixels = c.createImageData(sheet.width, sheet.height);
      for (let yaw = 0; yaw < angles; yaw++) {
        const model = sculpt(
          kind,
          style,
          n,
          poseAngle(kind, yaw),
          kick / Math.max(1, kicks - 1),
        );
        shade(model, sides, pixels.data, 4 * yaw * n * sheet.width);
      }
      c.putImageData(pixels, 0, 0);
      const bitmap = sheet.transferToImageBitmap();
      worker.postMessage({ kind, kick, bitmap } satisfies Sheet, [bitmap]);
    }
  }
  worker.postMessage(null);
};
