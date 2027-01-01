import type { Side } from "@openfront/engine-lib/colorwars/Arena";
import { Model, paints, type Paint } from "./Model";
import { team, dark, bright } from "./Palette";

const hex = (value: string) => Number.parseInt(value.slice(1), 16);

const palettes = team.map((color, side) => {
  const colors: Record<Paint, number> = {
    team: hex(color),
    shade: hex(dark[side]),
    light: hex(bright[side]),
    ink: 0x532f59,
    steel: 0xc592bb,
    gold: 0xff9280,
    white: 0xf5fbff,
    glass: 0x42f3ff,
    red: 0xf23743,
    orange: 0xff8268,
    brown: 0x874839,
    sand: 0xffebc2,
    green: 0x25d477,
  };
  return paints.map((p) => colors[p]);
});

// Recover the slope on a continuous surface, ignoring depth discontinuities.
function slope(before: number, here: number, after: number) {
  const a = here - before,
    b = after - here;
  if (Math.abs(a) > 3) return Math.abs(b) > 3 ? 0 : b;
  if (Math.abs(b) > 3) return a;
  return (a + b) * 0.5;
}
const square = (v: number) => v * v;

// All teams share the geometry, lighting and clay grain. Compute those once
// per pixel and apply the team paint across the row of the sprite sheet.
export function shade(
  m: Model,
  sides: readonly Side[],
  pixels = new Uint8ClampedArray(m.size * m.size * 4 * sides.length),
  offset = 0,
) {
  const { depth: z, material: mat, size: n } = m;
  const unit = n / 100;
  const line = Math.max(1, Math.round(unit * 1.05));
  const step = Math.max(1, Math.round(3 * unit));
  const neighbors = [-1, 1, -n, n];
  const border = [-line, line, -n * line, n * line];
  const contact = [-step, step, -n * step, n * step];
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const i = y * n + x,
        d = z[i];
      let k = offset + 4 * (y * n * sides.length + x);
      if (d === -Infinity) {
        let edge = false;
        for (const delta of border)
          if (z[i + delta] > -Infinity) {
            edge = true;
            break;
          }
        if (!edge) continue;
        for (let j = 0; j < sides.length; j++, k += 4 * n) {
          pixels[k] = 0x66;
          pixels[k + 1] = 0x34;
          pixels[k + 2] = 0x55;
          pixels[k + 3] = 60;
        }
        continue;
      }
      const id = mat[i],
        ink = paints[id] === "ink";
      const a = -slope(z[i - 1], d, z[i + 1]),
        v = -slope(z[i - n], d, z[i + n]);
      const nz = 1 / Math.sqrt(1 + a * a + v * v),
        nx = a * nz,
        ny = v * nz;
      const sun = -0.52 * nx - 0.7 * ny + 0.49 * nz;
      const gloss = Math.max(0, -0.3 * nx - 0.408 * ny + 0.862 * nz);
      let occ = 0;
      for (const delta of contact) if (z[i + delta] - d > step * 1.25) occ++;
      const grain =
        ((Math.imul(i + 1, 0x45d9f3b) ^ Math.imul(x * y, 0x27d4eb2d)) >>> 0) /
        4294967296;
      let intensity = 0.82 + sun * 0.29 + grain * 0.055;
      const add = 23 + square(square(gloss)) * 15;
      for (const delta of neighbors) {
        const j = i + delta;
        if (
          (mat[j] !== id && z[j] > -Infinity && d <= z[j] + 0.1) ||
          d - z[j] > unit * 6
        ) {
          intensity *= 0.92;
          break;
        }
      }
      intensity *= 1 - occ * 0.09;
      for (const side of sides) {
        const base = palettes[side][id];
        const r = base >> 16,
          g = (base >> 8) & 255,
          b = base & 255;
        pixels[k] = (ink ? r : r * 0.84 + 38) * intensity + add;
        pixels[k + 1] = (ink ? g : g * 0.82 + 30) * intensity + add;
        pixels[k + 2] = (ink ? b : b * 0.84 + 35) * intensity + add;
        pixels[k + 3] = 255;
        k += n * 4;
      }
    }
  }
  return pixels;
}
