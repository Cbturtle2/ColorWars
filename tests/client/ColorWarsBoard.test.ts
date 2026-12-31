import {
  Arena,
  BLUE,
  HEIGHT,
  WIDTH,
} from "@openfront/engine-lib/colorwars/Arena";
import { expect, it, vi } from "vitest";
import { Board } from "../../src/client/colorwars/Board";

it("keeps the build menu on the selected tile across portrait and landscape resizes", () => {
  const canvas = document.createElement("canvas");
  vi.spyOn(canvas, "getContext").mockReturnValue(null);
  const bounds = vi.spyOn(canvas, "getBoundingClientRect");
  const origin = { left: 12, top: 80 };
  bounds.mockReturnValue(new DOMRect(origin.left, origin.top, 1200, 640));
  const arena = new Arena();
  const board = new Board(canvas, arena);
  for (const [width, height] of [
    [1200, 640],
    [390, 650],
    [848, 850],
  ]) {
    bounds.mockReturnValue(new DOMRect(origin.left, origin.top, width, height));
    board.resize();
    expect(board.tileAt(origin.left, origin.top)).toBe(-1);
    for (let t = 0; t < WIDTH * HEIGHT; t++) {
      const { x, y } = board.anchor(t);
      expect(board.tileAt(origin.left + x, origin.top + y)).toBe(t);
    }
    const home = board.anchor(arena.map.ref(5, 7));
    if (height > width * 1.1) expect(home.y).toBeGreaterThan(height / 2);
    else expect(home.x).toBeLessThan(width / 2);
    expect(arena.count(BLUE)).toBe(1);
  }
});
