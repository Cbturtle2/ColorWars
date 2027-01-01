import type { Side } from "@openfront/engine-lib/colorwars/Arena";
import { Model, paints, type Paint } from "./Model";
import { team, dark, bright } from "./Palette";
import type { Style } from "./Style";

const hex = (value: string) => Number.parseInt(value.slice(1), 16);

function palette(side: Side, style: Style) {
  const colors: Record<Paint, number> = {
    team: hex(team[side]),
    shade: hex(dark[side]),
    light: hex(bright[side]),
    ink: 0x12223b,
    steel: 0x71869e,
    gold: 0xffbc28,
    white: 0xf5fbff,
    glass: 0x42f3ff,
    red: 0xf23743,
    orange: 0xff7421,
    brown: 0x874839,
    sand: 0xffdfa4,
    green: 0x25d477,
  };
  if (style === "wood")
    Object.assign(colors, {
      gold: 0xe08b43,
      white: 0xffefd0,
      steel: 0x844a36,
      ink: 0x432525,
      sand: 0xffcf8b,
      orange: 0xad5229,
    });
  if (style === "steel")
    Object.assign(colors, {
      gold: 0xaebdc9,
      sand: 0x8393a0,
      steel: 0x596779,
      white: 0xffd83e,
      orange: 0xe69d21,
      ink: 0x202431,
    });
  if (style === "facet")
    Object.assign(colors, {
      gold: 0x7fffe8,
      orange: 0x8b68eb,
      sand: 0xcefffc,
      steel: 0x667ce4,
      ink: 0x382780,
    });
  if (style === "neon")
    Object.assign(colors, {
      gold: 0xff629c,
      orange: 0xff2c72,
      sand: 0x8c6fff,
      steel: 0x7864fa,
      ink: 0x443887,
    });
  if (style === "clay")
    Object.assign(colors, {
      gold: 0xff9280,
      steel: 0xc592bb,
      ink: 0x532f59,
      sand: 0xffebc2,
      orange: 0xff8268,
    });
  return paints.map((p) => colors[p]);
}

// Recover the slope on a continuous surface, ignoring depth discontinuities.
function slope(before: number, here: number, after: number) {
  const a = here - before,
    b = after - here;
  if (Math.abs(a) > 3) return Math.abs(b) > 3 ? 0 : b;
  if (Math.abs(b) > 3) return a;
  return (a + b) * 0.5;
}
const square = (v: number) => v * v;
const clamp = (x: number) => Math.max(0, Math.min(1, x));

// Use the same depth and material passes for print, painted and emissive
// finishes. All texture coordinates are local to the miniature.
export function shade(m: Model, side: Side) {
  const { depth: z, material: mat, size: n, style } = m;
  const colors = palette(side, style);
  const pixels = new Uint8ClampedArray(n * n * 4);
  const unit = n / 100;
  const line = Math.max(
    1,
    Math.round(
      unit * (style === "comic" ? 2.55 : style === "neon" ? 1.5 : 1.05),
    ),
  );
  const step = Math.max(1, Math.round(3 * unit));
  const neighbors = [-1, 1, -n, n];
  const border = [-line, line, -n * line, n * line];
  const contact = [-step, step, -n * step, n * step];
  const outline =
    style === "wood"
      ? 0x562710
      : style === "comic"
        ? 0x130e23
        : style === "clay"
          ? 0x663455
          : 0x0b1730;
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      const i = y * n + x,
        d = z[i],
        k = 4 * i;
      if (d === -Infinity) {
        let edge = -1;
        for (const offset of border)
          if (z[i + offset] > -Infinity) {
            edge = i + offset;
            break;
          }
        if (edge < 0) continue;
        const color = style === "neon" ? colors[mat[edge]] : outline;
        pixels[k] = color >> 16;
        pixels[k + 1] = (color >> 8) & 255;
        pixels[k + 2] = color & 255;
        pixels[k + 3] = style === "clay" ? 60 : style === "facet" ? 120 : 255;
        continue;
      }
      const id = mat[i],
        paint = paints[id];
      const base = colors[id];
      let r = base >> 16,
        g = (base >> 8) & 255,
        b = base & 255;
      const a = -slope(z[i - 1], d, z[i + 1]),
        v = -slope(z[i - n], d, z[i + n]);
      const nz = 1 / Math.sqrt(1 + a * a + v * v),
        nx = a * nz,
        ny = v * nz;
      const sun = -0.52 * nx - 0.7 * ny + 0.49 * nz;
      const gloss = Math.max(0, -0.3 * nx - 0.408 * ny + 0.862 * nz);
      const rim = square(1 - nz);
      let occ = 0;
      for (const offset of contact) if (z[i + offset] - d > step * 1.25) occ++;
      let seam = false;
      const lineTest = style === "neon" || style === "ink" ? border : neighbors;
      for (const offset of lineTest) {
        const j = i + offset;
        if (
          (mat[j] !== id && z[j] > -Infinity && d <= z[j] + 0.1) ||
          d - z[j] > unit * 6
        ) {
          seam = true;
          break;
        }
      }
      const u = x / unit,
        t = y / unit;
      const grain =
        ((Math.imul(i + 1, 0x45d9f3b) ^ Math.imul(x * y, 0x27d4eb2d)) >>> 0) /
        4294967296;
      let intensity = 0.71 + 0.4 * sun,
        add = 0;
      switch (style) {
        case "arcade": {
          // Curved enamel, a softbox reflection, cool fill and a gold rim.
          const power = square(square(square(gloss)));
          intensity = 0.74 + 0.43 * sun;
          add = power * 41 + square(square(power)) * 129 + rim * 69;
          if (paint === "ink") add *= 0.42;
          if (seam) intensity *= 0.69;
          break;
        }
        case "comic": {
          const halftone = square((u % 4) - 2) + square((t % 4) - 2);
          intensity = sun > 0.35 ? 1.18 : sun > -0.25 ? 0.93 : 0.62;
          if (
            paint !== "white" &&
            paint !== "glass" &&
            sun < 0.35 &&
            halftone < (sun < -0.25 ? 2.6 : 1.2)
          )
            intensity *= 0.38;
          if (gloss > 0.965) add = 145;
          if (seam && paint !== "white" && paint !== "glass") {
            r = 22;
            g = 13;
            b = 36;
            intensity = 1;
            add = 0;
          }
          break;
        }
        case "block":
          intensity = 0.78 + Math.round(sun * 3) * 0.13;
          if (seam) intensity *= 0.78;
          break;
        case "facet": {
          const light = clamp(0.28 + 0.78 * sun);
          intensity = 0.49 + 0.7 * light;
          b += 54;
          g += 55 * light;
          if (nx > 0.23) r += 53;
          add = gloss > 0.92 ? 118 : rim * 110;
          break;
        }
        case "neon": {
          const stroke = seam || nz < 0.39;
          const lit = paint === "glass" || paint === "white";
          intensity = stroke ? 1.27 : lit ? 1 : 0.055 + 0.2 * clamp(sun);
          add = stroke ? 50 : 5 + square(square(gloss)) * 11;
          g += 5;
          b += 24;
          r += 5;
          occ = 0;
          break;
        }
        case "steel": {
          const sky = clamp(0.49 - ny * nz + nx * 0.1);
          const stripe = sky > 0.56 ? 0.36 : sky > 0.48 ? -0.2 : 0;
          intensity = 0.25 + sky * 0.69 + stripe + grain * 0.13;
          add = 4 + rim * 98 + square(square(square(gloss))) * 62;
          if (paint === "ink") add *= 0.36;
          if (seam) intensity *= 0.65;
          break;
        }
        case "clay":
          intensity = 0.82 + sun * 0.29 + grain * 0.055;
          add = 23 + square(square(gloss)) * 15;
          if (paint !== "ink") {
            r = r * 0.84 + 38;
            g = g * 0.82 + 30;
            b = b * 0.84 + 35;
          }
          if (seam) intensity *= 0.92;
          break;
        case "pixel":
          intensity =
            0.55 + Math.floor((sun + 0.4 + ((x + y) % 2) * 0.14) * 2) * 0.22;
          if (gloss > 0.96) add = 96;
          if (seam) intensity *= 0.76;
          break;
        case "wood": {
          const phase =
            t * 1.36 + 2.1 * Math.sin(0.17 * u + 0.048 * t) + (0.22 * d) / unit;
          const vein = 0.5 + 0.5 * Math.sin(phase + Math.sin(0.084 * u) * 2);
          if (id < 3) {
            r = 0.68 * r + 54;
            g = 0.68 * g + 35;
            b = 0.68 * b + 14;
          }
          intensity =
            (0.86 + 0.31 * sun) *
            (0.93 + 0.12 * grain - 0.26 * square(square(vein)));
          if (seam) intensity *= 0.65;
          add = 11 * square(gloss);
          break;
        }
        case "ink": {
          // Two oblique pen strokes and a wash of team ink on warm paper.
          const hatch = (u + t * 0.68 + grain * 0.55) % 3.35;
          const cross = (u - t * 0.65 + 83 + grain * 0.55) % 3.75;
          const drawn =
            seam ||
            paint === "ink" ||
            (sun < 0.31 && hatch < 0.76) ||
            (sun < -0.1 && cross < 0.85);
          const wash = drawn
            ? 1
            : id < 3
              ? 0.74
              : paint === "green"
                ? 0.38
                : 0.035;
          if (drawn) {
            r = 22;
            g = 31;
            b = 49;
          }
          r = r * wash + 255 * (1 - wash);
          g = g * wash + 244 * (1 - wash);
          b = b * wash + 214 * (1 - wash);
          intensity = 0.92 + grain * 0.13;
          break;
        }
      }
      intensity *= 1 - occ * (style === "clay" ? 0.09 : 0.078);
      pixels[k] = r * intensity + add;
      pixels[k + 1] = g * intensity + add;
      pixels[k + 2] = b * intensity + add;
      pixels[k + 3] = 255;
    }
  }
  return pixels;
}
