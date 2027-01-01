import type { Side } from "@openfront/engine-lib/colorwars/Arena";
import { bright, dark, team } from "./Palette";

type Ctx = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const ink = "#0a1e38";
const brass = ["#fff8aa", "#ffd052", "#d5771d"];
const stone = ["#fff9d8", "#ffe4a9", "#d59263"];

function shade(
  c: Ctx,
  x: number,
  y: number,
  u: number,
  v: number,
  ...colors: string[]
) {
  const g = c.createLinearGradient(x, y, u, v);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

function line(c: Ctx, color: Paint, width: number) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

function finish(c: Ctx, color: Paint, outline = 0) {
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (outline) line(c, ink, outline);
}

function face(c: Ctx, color: Paint, outline: number, ...points: number[]) {
  c.beginPath();
  for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  finish(c, color, outline);
}

function oval(
  c: Ctx,
  x: number,
  y: number,
  rx: number,
  ry: number,
  color: Paint,
  outline = 0,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  finish(c, color, outline);
}

function block(
  c: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  color: Paint,
  outline = 0,
) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
  finish(c, color, outline);
}

// Work in hundredths of a sprite unit. The foundation casts a soft shadow
// to the right and a tighter, darker shadow directly under the walls.
function foundation(c: Ctx) {
  c.scale(0.01, 0.01);
  c.lineJoin = "round";
  c.lineCap = "round";
  c.save();
  c.translate(9, 82);
  c.scale(120, 37);
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  shadow.addColorStop(0, "#06132dd9");
  shadow.addColorStop(0.74, "#10203d8c");
  shadow.addColorStop(1, "#10203d00");
  oval(c, 0, 0, 1, 1, shadow);
  c.restore();
  oval(c, 1, 79, 103, 23, "#09142e66");
}

function windowPane(c: Ctx, x: number, y: number) {
  block(c, x - 14, y - 20, 28, 44, 6, "#84472c", 5);
  block(
    c,
    x - 10,
    y - 16,
    20,
    31,
    3,
    shade(c, 0, y - 17, 0, y + 15, "#ff922e", "#ffe868", "#fffcc5"),
  );
  block(c, x - 15, y + 17, 30, 6, 2, "#fff3b9");
}

export function recruiter(c: Ctx, side: Side) {
  c.save();
  foundation(c);
  const light = bright[side],
    body = team[side],
    deep = dark[side];
  // Receding side wall and front gable.
  face(
    c,
    shade(c, 44, -8, 100, 62, "#795354", "#b97042", "#824235"),
    7,
    43,
    0,
    102,
    -32,
    102,
    64,
    43,
    94,
  );
  c.save();
  c.transform(0.87, -0.44, 0, 1, 76, 25);
  windowPane(c, 0, 0);
  c.restore();
  face(
    c,
    shade(c, -74, -38, -46, 88, ...stone),
    7,
    -94,
    -8,
    -23,
    -78,
    48,
    -5,
    48,
    94,
    -94,
    84,
  );
  face(
    c,
    "#ad5a294d",
    0,
    -93,
    -11,
    -22,
    -75,
    49,
    -6,
    48,
    23,
    -21,
    -42,
    -93,
    15,
  );
  face(c, deep, 4, -94, 64, 49, 74, 49, 93, -94, 84);
  face(c, body, 0, -90, 67, 45, 76, 45, 81, -90, 73);
  windowPane(c, -69, 32);
  windowPane(c, 23, 38);
  // Recessed door and two bright steps.
  block(c, -44, 19, 42, 68, 9, ink);
  block(c, -37, 29, 28, 53, 4, shade(c, -38, 25, -9, 76, deep, body, deep));
  oval(c, -15, 57, 4, 4, "#ffdb5c");
  face(
    c,
    shade(c, -20, 81, -20, 104, ...stone),
    5,
    -44,
    79,
    0,
    82,
    8,
    104,
    -59,
    100,
  );
  face(c, "#9d5e3d", 0, -49, 87, 1, 91, 4, 97, -53, 93);
  // Sloping enamel roof, with tile courses wrapping across the sunny plane.
  face(
    c,
    shade(c, 3, -111, 81, -5, light, body, deep),
    8,
    -24,
    -94,
    23,
    -116,
    116,
    -29,
    61,
    7,
  );
  for (const t of [0.29, 0.6, 0.88]) {
    const x = -24 + 85 * t,
      y = -94 + 101 * t;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(23 + 93 * t, -116 + 87 * t);
    line(c, "#0a174953", 6);
    line(c, "#e6ffff92", 2);
  }
  face(c, "#ffffff61", 0, -19, -94, 22, -111, 45, -89, 0, -74);
  c.beginPath();
  c.moveTo(-110, 0);
  c.lineTo(-23, -95);
  c.lineTo(61, 6);
  line(c, ink, 28);
  line(c, shade(c, -100, 0, 65, 3, light, body, deep), 15);
  c.beginPath();
  c.moveTo(-109, -4);
  c.lineTo(-23, -98);
  line(c, "#fffdf4", 4);
  // Large enamel recruitment badge with a raised brass rim.
  c.translate(-23, -17);
  oval(c, 0, 3, 43, 43, shade(c, -12, -37, 3, 42, ...brass), 7);
  oval(
    c,
    0,
    1,
    36,
    36,
    shade(c, -12, -31, 10, 34, "#a0ff76", "#25d56a", "#008f51"),
    3,
  );
  c.beginPath();
  c.arc(0, 1, 31, 3.45, 4.72);
  line(c, "#fcffb3", 4);
  block(c, -8, -22, 16, 47, 3, "white");
  block(c, -23, -6, 46, 16, 3, "white");
  c.restore();
}

function pennant(c: Ctx, side: Side) {
  const light = bright[side],
    body = team[side],
    deep = dark[side];
  block(c, -23, -108, 9, 84, 4, "#ffce57", 5);
  // The split tip curls back behind the pole-side fold.
  c.beginPath();
  c.moveTo(-14, -103);
  c.bezierCurveTo(14, -123, 41, -91, 77, -107);
  c.lineTo(60, -82);
  c.lineTo(81, -64);
  c.bezierCurveTo(50, -43, 24, -78, -14, -56);
  finish(c, shade(c, -12, -99, 69, -80, body, light, body, deep, body), 7);
  c.beginPath();
  c.moveTo(-9, -101);
  c.quadraticCurveTo(4, -109, 23, -102);
  line(c, "#fbffffbb", 4);
  oval(c, -19, -110, 9, 9, shade(c, -23, -115, -12, -103, ...brass), 5);
}

function turret(c: Ctx, side: Side, x: number, y: number) {
  c.save();
  c.translate(x, y);
  const wall = shade(
    c,
    -33,
    0,
    32,
    0,
    "#ce9363",
    "#fff4c9",
    "#ffde9a",
    "#c58659",
    "#845349",
  );
  const enamel = shade(
    c,
    -39,
    0,
    39,
    0,
    dark[side],
    bright[side],
    team[side],
    dark[side],
    ink,
  );
  // The stone shaft and a flared foot follow the same curved perspective.
  c.beginPath();
  c.moveTo(-32, -8);
  c.lineTo(-32, 59);
  c.lineTo(-37, 68);
  c.lineTo(-37, 79);
  c.bezierCurveTo(-19, 94, 21, 94, 37, 79);
  c.lineTo(37, 68);
  c.lineTo(32, 59);
  c.lineTo(32, -8);
  finish(c, wall, 7);
  c.beginPath();
  c.moveTo(-32, 60);
  c.quadraticCurveTo(-2, 73, 32, 60);
  line(c, "#764732aa", 5);
  c.beginPath();
  c.moveTo(-30, 69);
  c.quadraticCurveTo(-6, 79, 12, 75);
  line(c, "#fff7d9", 4);
  block(c, -12, 12, 18, 36, 8, ink);
  block(c, -9, 19, 8, 23, 4, "#ffbb3a");
  block(c, 11, 51, 15, 4, 2, "#63392c5e");
  block(c, -25, 42, 8, 4, 2, "#8a563c5e");
  // An enamel parapet with a gilt lip and three crenellations.
  c.beginPath();
  c.moveTo(-39, -35);
  c.lineTo(-39, -10);
  c.bezierCurveTo(-33, 10, 33, 10, 39, -10);
  c.lineTo(39, -35);
  finish(c, enamel, 7);
  oval(c, 0, -35, 39, 12, bright[side], 6);
  oval(c, 0, -34, 28, 7, ink);
  for (const i of [-1, 0, 1]) {
    const dx = i * 28;
    const dy = i === 0 ? -43 : -53;
    block(
      c,
      dx - 11,
      dy,
      22,
      26,
      4,
      shade(
        c,
        dx - 9,
        dy,
        dx + 9,
        dy + 19,
        bright[side],
        team[side],
        dark[side],
      ),
      5,
    );
    block(c, dx - 8, dy + 2, 16, 6, 3, "#e6ffff");
  }
  c.beginPath();
  c.moveTo(-32, -12);
  c.quadraticCurveTo(0, 2, 32, -12);
  line(c, "#ffdf74", 5);
  c.restore();
}

function gateway(c: Ctx, recoil: number) {
  // Portcullis slides up inside the arch as a troop marches out.
  c.beginPath();
  c.moveTo(-37, 86);
  c.lineTo(-37, 34);
  c.bezierCurveTo(-37, -12, 37, -12, 37, 34);
  c.lineTo(37, 86);
  finish(c, shade(c, 0, 2, 0, 86, "#ae3520", "#ff862a", "#fff3a2"));
  line(c, ink, 8);
  c.save();
  c.clip();
  c.translate(0, -68 * recoil);
  for (const x of [-22, 0, 22]) {
    face(c, ink, 0, x - 5, 0, x + 5, 0, x + 5, 64, x, 74, x - 5, 64);
    block(c, x - 3, 1, 3, 60, 1, "#7996ac");
  }
  block(c, -38, 39, 76, 12, 1, ink);
  for (const x of [-22, 0, 22]) oval(c, x, 45, 3, 3, "#ffd27b");
  c.restore();
}

export function barracks(c: Ctx, side: Side, recoil: number) {
  c.save();
  foundation(c);
  pennant(c, side);
  face(
    c,
    shade(c, -34, -29, 26, 87, ...stone),
    7,
    -85,
    -25,
    82,
    -20,
    82,
    85,
    0,
    96,
    -85,
    84,
  );
  // The center wall is set back behind the two towers.
  block(
    c,
    -69,
    -44,
    138,
    35,
    6,
    shade(c, 0, -41, 0, -9, bright[side], team[side], dark[side]),
    7,
  );
  block(c, -64, -39, 128, 6, 3, "#ffffffa1");
  face(
    c,
    shade(c, 0, -26, 0, 0, ...brass),
    4,
    -12,
    -26,
    12,
    -26,
    8,
    -5,
    0,
    1,
    -8,
    -5,
  );
  gateway(c, recoil);
  face(
    c,
    shade(c, 0, 84, 0, 104, ...stone),
    5,
    -34,
    84,
    35,
    84,
    47,
    104,
    -48,
    104,
  );
  block(c, -39, 93, 78, 5, 2, "#9d5d3b");
  turret(c, side, -74, -2);
  turret(c, side, 74, 4);
  c.restore();
}
