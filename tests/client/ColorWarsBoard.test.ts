import {
  Arena,
  BLUE,
  defaultRules,
} from "@openfront/engine-lib/colorwars/Arena";
import { expect, it, vi } from "vitest";
import { Board } from "../../src/client/colorwars/Board";

it("survives a zero-size first frame and accepts clicks once laid out", () => {
  const canvas = document.createElement("canvas");
  vi.spyOn(canvas, "getContext").mockReturnValue(null);
  const bounds = vi.spyOn(canvas, "getBoundingClientRect");
  bounds.mockReturnValue(new DOMRect(0, 0, 0, 0));
  const arena = new Arena({ ...defaultRules, players: 8 });
  const board = new Board(canvas, arena);
  expect(() => board.draw(0)).not.toThrow();
  bounds.mockReturnValue(new DOMRect(0, 0, 1200, 640));
  board.resize();
  const tile = arena.map.ref(16, 45);
  const { x, y } = board.anchor(tile);
  expect(board.tileAt(x, y)).toBe(tile);
});

it.each([2, 5, 8])(
  "maps clicks to the same build tiles across portrait and landscape resizes for %i players",
  (players) => {
    const canvas = document.createElement("canvas");
    vi.spyOn(canvas, "getContext").mockReturnValue(null);
    const bounds = vi.spyOn(canvas, "getBoundingClientRect");
    const origin = { left: 12, top: 80 };
    bounds.mockReturnValue(new DOMRect(origin.left, origin.top, 1200, 640));
    const arena = new Arena({ ...defaultRules, players });
    const board = new Board(canvas, arena);
    for (const [width, height] of [
      [1200, 640],
      [390, 650],
      [848, 850],
    ]) {
      bounds.mockReturnValue(
        new DOMRect(origin.left, origin.top, width, height),
      );
      board.resize();
      expect(board.tileAt(origin.left, origin.top)).toBe(-1);
      for (let t = 0; t < arena.tileCount; t++) {
        const { x, y } = board.anchor(t);
        if (board.tileAt(origin.left + x, origin.top + y) !== t)
          throw new Error("Incorrect click on tile " + t);
      }
      const home = board.anchor(arena.map.ref(5, 7));
      if (height > width * 1.1) expect(home.y).toBeGreaterThan(height / 2);
      else expect(home.x).toBeLessThan(width / 2);
      expect(arena.count(BLUE)).toBe(0);
    }
  },
);

it("keeps the chosen weapon ready across successful clicks and low troop warnings", async () => {
  const { readFileSync } = await import("node:fs");
  const html = readFileSync("index.html", "utf8");
  document.body.innerHTML = new DOMParser().parseFromString(
    html,
    "text/html",
  ).body.innerHTML;
  const modal = document.querySelector<HTMLDialogElement>("#modal")!;
  modal.close = vi.fn();
  modal.showModal = vi.fn();
  const art = await import("../../src/client/colorwars/Art");
  vi.spyOn(art, "weapon").mockImplementation(() => {});
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
    translate: vi.fn(),
    scale: vi.fn(),
  } as unknown as CanvasRenderingContext2D);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
    },
  );
  vi.stubGlobal("requestAnimationFrame", vi.fn());
  const build = vi.spyOn(Arena.prototype, "build");
  const hit = vi.spyOn(Board.prototype, "tileAt");
  const board = document.querySelector<HTMLCanvasElement>("#board")!;
  const clickTile = (col: number) => {
    hit.mockImplementationOnce(function (this: Board) {
      const map = this.game.map;
      return map.ref(col, Math.floor(map.height() / 2));
    });
    board.click();
  };
  try {
    await import("../../src/client/colorwars/Main");
    const picks = document.querySelectorAll<HTMLButtonElement>("#modes button");
    expect(picks).toHaveLength(3);
    expect(Array.from(picks, (pick) => pick.title)).toEqual(["", "", ""]);
    picks[1].click();
    picks[1].click();
    clickTile(12);
    expect(build).toHaveBeenCalledExactlyOnceWith(BLUE, 22 * 93 + 12, "mortar");
    const game = build.mock.instances[0] as Arena;
    expect(game.troops[BLUE]).toBe(2);
    clickTile(24);
    expect(game.count(BLUE)).toBe(1);
    game.troops[BLUE] = 8;
    clickTile(24);
    expect(game.cannons.map((g) => g.kind)).toEqual(["mortar", "mortar"]);
    expect(game.troops[BLUE]).toBe(0);
    picks[2].click();
    game.troops[BLUE] = 9;
    clickTile(36);
    expect(game.cannons[2].kind).toBe("starburst");
    expect(game.troops[BLUE]).toBe(0);

    document.getElementById("playersButton")!.click();
    const players = document.querySelector<HTMLSelectElement>("#players")!;
    expect(players.value).toBe("2");
    const preview = document.getElementById("islandSize")!;
    expect(preview.textContent).toBe("3,393 land tiles");
    players.value = "8";
    players.dispatchEvent(new Event("change"));
    expect(preview.textContent).toBe("13,572 land tiles");
    expect(game.map.numLandTiles()).toBe(3393);
    document.getElementById("primary")!.click();
    expect(document.querySelectorAll(".scores .badge")).toHaveLength(8);
    clickTile(16);
    const next = build.mock.instances[build.mock.instances.length - 1] as Arena;
    expect(next.players).toHaveLength(8);
    expect(next.map.numLandTiles()).toBe(13572);
    expect(next.cannons[0].kind).toBe("cannon");
  } finally {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  }
});
