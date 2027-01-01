import {
  Arena,
  BLUE,
  RED,
  FPS,
  mapNames,
  weapons,
  kinds,
  defaultRules,
} from "@openfront/engine-lib/colorwars/Arena";
import { readFileSync } from "node:fs";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { Board } from "../../src/client/colorwars/Board";
import {
  poseAngle,
  poses,
  sculpt,
  spriteSize,
} from "../../src/client/colorwars/ClayPoses";
import { IslandView } from "../../src/client/colorwars/IslandView";
import { shade } from "../../src/client/colorwars/Materials";
import {
  drawModel,
  miniature,
  prepareSheets,
} from "../../src/client/colorwars/Miniatures";
import { Model } from "../../src/client/colorwars/Model";
import { team } from "../../src/client/colorwars/Palette";
import { styles } from "../../src/client/colorwars/Style";
import { StylePicker } from "../../src/client/colorwars/StylePicker";

describe("3D miniatures", () => {
  it("keeps the closest surface visible regardless of draw order", () => {
    const model = new Model(48, 0);
    model.ball("team", 0, 0, 0.88, 0.5);
    const center = 24 * 48 + 24;
    const depth = model.depth[center];
    const paint = model.material[center];
    model.box("gold", 0, -0.6, 0.48, 0.5, 0.5, 0.5);
    expect(model.depth[center]).toBe(depth);
    expect(model.material[center]).toBe(paint);
    model.box("white", 0, 0.6, 1.28, 0.5, 0.5, 0.5);
    expect(model.depth[center]).toBeGreaterThan(depth);
    expect(model.material[center]).not.toBe(paint);
  });

  it("shares lighting across all eight teams without changing their pixels", () => {
    const n = 32;
    const sides = [1, 2, 3, 4, 5, 6, 7, 8] as const;
    const model = sculpt("shotgun", "dinos", n, 0.7, 0.5);
    const packed = shade(model, sides);
    for (const [col, side] of sides.entries()) {
      const single = miniature("shotgun", side, "dinos", n, 0.7, 0.5);
      for (let y = 0; y < n; y++) {
        const start = (y * sides.length + col) * n * 4;
        expect(packed.subarray(start, start + n * 4)).toEqual(
          single.subarray(y * n * 4, (y + 1) * n * 4),
        );
      }
    }
  });
  it("animates the Generator in 3D and loops at the end of its sprite strip", () => {
    for (const style of styles) {
      const frame = (index: number) =>
        miniature(
          "generator",
          BLUE,
          style,
          64,
          poseAngle("generator", index),
          0,
        );
      const first = frame(0);
      expect(first, style).not.toEqual(frame(6));
      expect(first, style).toEqual(frame(poses.generator.angles));
    }
  });
  it("uses packed poses and releases the previous set when switching styles", () => {
    const bitmap = { close: vi.fn() };
    const workers: FakeWorker[] = [];
    class FakeWorker {
      onmessage!: (e: { data: unknown }) => void;
      terminate = vi.fn();
      postMessage = vi.fn();
      constructor() {
        workers.push(this);
      }
    }
    vi.stubGlobal("Worker", FakeWorker);
    vi.stubGlobal("OffscreenCanvas", class {});
    try {
      prepareSheets("winter");
      prepareSheets("winter");
      expect(workers).toHaveLength(1);
      expect(workers[0].postMessage).toHaveBeenCalledWith("winter");
      workers[0].onmessage({ data: { kind: "cannon", kick: 0, bitmap } });
      const drawImage = vi.fn();
      drawModel(
        { drawImage } as unknown as CanvasRenderingContext2D,
        "cannon",
        8,
        "winter",
        Math.PI / 2,
        0,
        "crowd",
      );
      expect(drawImage).toHaveBeenCalledWith(
        bitmap,
        spriteSize * 7,
        spriteSize * 12,
        spriteSize,
        spriteSize,
        -1.5,
        -1.5,
        3,
        3,
      );
      prepareSheets("garden");
      expect(workers[0].terminate).toHaveBeenCalled();
      expect(bitmap.close).toHaveBeenCalledOnce();
      const stale = { close: vi.fn() };
      workers[0].onmessage({
        data: { kind: "cannon", kick: 1, bitmap: stale },
      });
      expect(stale.close).toHaveBeenCalledOnce();
    } finally {
      prepareSheets();
      vi.unstubAllGlobals();
    }
  });
  it.each(kinds)("renders %s with team markings in every style", (kind) => {
    const size = 64;
    for (const style of styles) {
      const blue = miniature(kind, BLUE, style, size, 0.64, 0);
      const red = miniature(kind, RED, style, size, 0.64, 0);
      let drawn = 0,
        colored = 0;
      for (let p = 0; p < blue.length; p += 4) {
        if (!blue[p + 3]) continue;
        drawn++;
        if (red[p] - blue[p] > 20 && blue[p + 2] - red[p + 2] > 20) colored++;
      }
      expect(drawn, style).toBeGreaterThan(size * size * 0.1);
      expect(colored, style).toBeGreaterThan(drawn * 0.04);
    }
  });

  it.each(kinds)(
    "gives %s ten distinct silhouettes at the same angle",
    (kind) => {
      // Compare coverage only. Changing a palette or surface material alone
      // should never count as a new silhouette.
      const masks = styles.map((style) =>
        miniature(kind, BLUE, style, 64, 0.55, 0)
          .filter((_, i) => i % 4 === 3)
          .map((alpha) => Number(alpha > 0)),
      );
      for (const [i, mask] of masks.entries()) {
        for (let j = 0; j < i; j++) {
          const different = mask.reduce(
            (sum, bit, p) => sum + Number(bit !== masks[j][p]),
            0,
          );
          expect(different, styles[i] + " vs " + styles[j]).toBeGreaterThan(
            mask.length * 0.03,
          );
        }
      }
    },
  );
});

it.each([false, true])(
  "aligns the barrel with the projected flight path at both edges (portrait %s)",
  (portrait) => {
    const view = new IslandView(93, 45, portrait);
    const target = view.project(46.5, 22.5);
    for (const [x, y] of [
      [7.5, 12.5],
      [76.5, 39.5],
    ]) {
      const gun = view.project(x, y);
      expect(view.bearing(gun, 46.5 - x, 22.5 - y)).toBeCloseTo(
        Math.atan2(target.y - gun.y, target.x - gun.x),
        10,
      );
    }
  },
);

it.each([false, true])(
  "preserves fractional ground positions under perspective (portrait %s)",
  (portrait) => {
    const view = new IslandView(93, 45, portrait);
    const near = view.project(0.25, 44.8);
    const far = view.project(92.7, 0.1);
    expect(near.scale).toBeGreaterThan(far.scale);
    expect(near.y).toBeGreaterThan(far.y);
    expect(view.project(46.5, 22.5, 5).y).toBeLessThan(
      view.project(46.5, 22.5).y,
    );
    for (const x of [0.25, 46.5, 92.7]) {
      for (const y of [0.1, 22.5, 44.8]) {
        const screen = view.project(x, y);
        const ground = view.ground(screen.x, screen.y);
        expect(ground.x).toBeCloseTo(x, 10);
        expect(ground.y).toBeCloseTo(y, 10);
      }
    }
  },
);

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

describe("ColorWars controls", () => {
  const el = (id: string) => document.getElementById(id)!;
  const click = (id: string) => el(id).click();
  const change = (id: string, value: number) => {
    const input = el(id) as HTMLSelectElement;
    input.value = String(value);
    input.dispatchEvent(new Event("change"));
  };
  const key = (key: string) =>
    window.dispatchEvent(new KeyboardEvent("keydown", { key }));
  const clickTile = (col: number) =>
    el("board").dispatchEvent(new MouseEvent("click", { clientX: col }));
  const visible = () =>
    Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        "#modes button:not([hidden])",
      ),
    );
  const selected = () =>
    visible().find((b) => b.getAttribute("aria-pressed") === "true");
  const card = (style: string) =>
    el("styleOptions").querySelector<HTMLButtonElement>(
      '[data-style="' + style + '"]',
    )!;
  const storage = {
    getItem: vi.fn((_key: string): string | null => null),
    setItem: vi.fn((_key: string, _value: string) => {}),
  };
  let pickerOpenedOnLoad: boolean;
  let renderedStyle: Board["style"];
  let game: Arena;
  let frame: FrameRequestCallback;
  let modal: HTMLDialogElement;
  let players: HTMLSelectElement;
  let previewPixels: string[];
  let initialMap: number;

  beforeAll(async () => {
    const html = readFileSync("index.html", "utf8");
    document.body.innerHTML = new DOMParser().parseFromString(
      html,
      "text/html",
    ).body.innerHTML;
    modal = el("modal") as HTMLDialogElement;
    players = el("players") as HTMLSelectElement;
    modal.close = () => {
      modal.open = false;
    };
    modal.showModal = () => {
      modal.open = true;
    };
    const art = await import("../../src/client/colorwars/Art");
    vi.spyOn(art, "weapon").mockImplementation(() => {});
    const preview = el("mapPreview") as HTMLCanvasElement;
    const iconContext = {
      setTransform: vi.fn(),
      clearRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
      function (this: HTMLCanvasElement) {
        if (this !== preview) return iconContext;
        previewPixels = new Array(preview.width * preview.height).fill("");
        const context = {
          fillStyle: "",
          fillRect(x: number, y: number) {
            previewPixels[y * preview.width + x] = context.fillStyle;
          },
        };
        return context as unknown as CanvasRenderingContext2D;
      },
    );
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
      },
    );
    vi.stubGlobal("requestAnimationFrame", (fn: FrameRequestCallback) => {
      frame = fn;
    });
    vi.spyOn(Board.prototype, "draw").mockImplementation(function (
      this: Board,
    ) {
      renderedStyle = this.style;
      game = this.game;
    });
    vi.spyOn(Board.prototype, "tileAt").mockImplementation(function (
      this: Board,
      col: number,
    ) {
      const map = this.game.map;
      return map.ref(col, Math.floor(map.height() / 2));
    });
    vi.stubGlobal("localStorage", storage);
    const url = window.location.href;
    history.replaceState(null, "", "?styles=1");
    await import("../../src/client/colorwars/Main");
    pickerOpenedOnLoad =
      modal.open ||
      !el("stylePicker").hidden ||
      el("styleOptions").childElementCount > 0;
    frame(performance.now());
    initialMap = game.rules.map;
    history.replaceState(null, "", url);
  });
  beforeEach(() => {
    click("settings");
    players.value = "2";
    change("seconds", defaultRules.seconds);
    change("map", mapNames.indexOf("classic"));
    click("primary");
    frame(performance.now());
  });
  afterAll(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it("starts in Space Age even on old gallery links and waits for the palette button", () => {
    expect(pickerOpenedOnLoad).toBe(false);
    expect(renderedStyle).toBe("orbit");
    const match = game;
    key("3");
    clickTile(15);
    const tick = game.ticks;
    click("styles");
    expect(modal.open).toBe(true);
    expect(el("title").textContent).toBe("Art style");
    expect(el("styleName").textContent).toBe("Space Age");
    expect(el("primary").textContent).toBe("Apply style");
    expect(el("styleOptions").children).toHaveLength(10);
    expect(el("styleRoster").querySelectorAll("canvas")).toHaveLength(5);
    expect(
      Array.from(
        el("styleRoster").querySelectorAll("figcaption"),
        (caption) => caption.textContent,
      ),
    ).toEqual(["Cannon", "Mortar", "Starburst", "Shotgun", "Generator"]);
    storage.setItem.mockClear();
    for (const style of styles) {
      const option = card(style);
      expect(option.querySelectorAll("canvas")).toHaveLength(3);
      option.click();
      expect(el("styleName").textContent).toBe(option.textContent);
      expect(option.getAttribute("aria-pressed")).toBe("true");
      expect(
        el("styleOptions").querySelectorAll('[aria-pressed="true"]'),
      ).toHaveLength(1);
      frame(performance.now() + 100);
      expect(game.ticks).toBe(tick);
      expect(renderedStyle).toBe("orbit");
    }
    click("close");
    expect(modal.open).toBe(false);
    click("styles");
    expect(card("orbit").getAttribute("aria-pressed")).toBe("true");
    card("bakery").click();
    modal.dispatchEvent(new Event("cancel", { cancelable: true }));
    expect(modal.open).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
    frame(performance.now());
    expect(renderedStyle).toBe("orbit");
    expect(game).toBe(match);
    expect(game.count(BLUE)).toBe(1);
    expect(selected()?.textContent).toContain("Starburst");
  });

  it("previews both clay interfaces and restores Original independently of model choice", () => {
    const theme = () => document.documentElement.dataset.ui;
    const choose = (name: string) =>
      el("uiOptions")
        .querySelector<HTMLButtonElement>('[data-theme="' + name + '"]')!
        .click();
    const match = game;
    expect(theme()).toBe("sorbet");
    click("styles");
    expect(el("uiOptions").children).toHaveLength(3);
    storage.setItem.mockClear();
    choose("moonlight");
    expect(theme()).toBe("moonlight");
    click("close");
    expect(theme()).toBe("sorbet");
    expect(storage.setItem).not.toHaveBeenCalled();
    click("styles");
    choose("moonlight");
    click("primary");
    expect(storage.setItem).toHaveBeenCalledWith(
      "colorwars.interfaceTheme",
      "moonlight",
    );
    click("styles");
    expect(theme()).toBe("moonlight");
    choose("original");
    expect(theme()).toBeUndefined();
    modal.dispatchEvent(new Event("cancel", { cancelable: true }));
    expect(theme()).toBe("moonlight");
    click("styles");
    choose("original");
    click("primary");
    expect(theme()).toBeUndefined();
    expect(storage.setItem).toHaveBeenCalledWith(
      "colorwars.interfaceTheme",
      "original",
    );
    frame(performance.now());
    expect(renderedStyle).toBe("orbit");
    expect(game).toBe(match);
    click("styles");
    choose("sorbet");
    click("primary");
  });

  it("applies the style to the board and every deployment icon without restarting", async () => {
    const art = await import("../../src/client/colorwars/Art");
    const match = game;
    key("5");
    clickTile(15);
    click("styles");
    card("reef").click();
    const paint = vi.mocked(art.weapon);
    paint.mockClear();
    click("primary");
    expect(modal.open).toBe(false);
    expect(storage.setItem).toHaveBeenLastCalledWith(
      "colorwars.structureStyle",
      "reef",
    );
    expect(paint.mock.calls.map((args) => [args[1], args[5]])).toEqual(
      kinds.map((kind) => [kind, "reef"]),
    );
    frame(performance.now());
    expect(game).toBe(match);
    expect(renderedStyle).toBe("reef");
    expect(selected()?.textContent).toContain("Generator");
    click("settings");
    expect(el("stylePicker").hidden).toBe(true);
    click("primary");
    frame(performance.now());
    expect(game).not.toBe(match);
    expect(renderedStyle).toBe("reef");
    click("styles");
    expect(card("reef").getAttribute("aria-pressed")).toBe("true");
    card("orbit").click();
    click("primary");
  });

  it("validates saved styles and tolerates blocked browser storage", () => {
    const picker = () => new StylePicker((key) => key);
    for (const removed of [
      "arcade",
      "wood",
      "neon",
      "steel",
      "comic",
      "block",
      "facet",
      "ink",
      "pixel",
    ]) {
      storage.getItem.mockReturnValueOnce(removed);
      expect(picker().current).toBe("orbit");
    }
    for (const style of styles) {
      storage.getItem.mockReturnValueOnce(style);
      expect(picker().current).toBe(style);
    }
    storage.getItem.mockReturnValueOnce("unknown");
    expect(picker().current).toBe("orbit");
    const blocked = () => {
      throw new Error("Unavailable");
    };
    storage.getItem.mockImplementationOnce(blocked);
    expect(picker().current).toBe("orbit");
    storage.setItem.mockImplementationOnce(blocked);
    click("styles");
    card("clay").click();
    click("primary");
    frame(performance.now());
    expect(renderedStyle).toBe("clay");
    click("styles");
    expect(card("clay").getAttribute("aria-pressed")).toBe("true");
    card("orbit").click();
    click("primary");
  });

  it("keeps a weapon selected across successful clicks and low energy warnings", () => {
    const picks = visible();
    expect(picks).toHaveLength(5);
    expect(picks.every((b) => !b.title)).toBe(true);
    picks[1].click();
    picks[1].click();
    clickTile(12);
    expect(game.energy[BLUE]).toBe(2);
    clickTile(24);
    frame(performance.now());
    expect(el("hint").textContent).toContain("8 energy");
    expect(selected()?.classList.contains("low")).toBe(true);
    expect(game.count(BLUE)).toBe(1);
    game.energy[BLUE] = 8;
    clickTile(24);
    expect(game.cannons.map((g) => g.kind)).toEqual(["mortar", "mortar"]);
    expect(game.energy[BLUE]).toBe(0);
    picks[2].click();
    game.energy[BLUE] = 9;
    clickTile(36);
    expect(game.cannons[2].kind).toBe("starburst");
    expect(game.energy[BLUE]).toBe(0);
  });

  it("displays 10 starting energy out of 100 and scales the meter to the cap", () => {
    expect(el("energy").textContent).toBe("10");
    expect(el("max").textContent).toBe("/ 100");
    expect(el("fill").style.width).toBe("10%");
    game.energy[BLUE] = 100;
    frame(performance.now());
    expect(el("energy").textContent).toBe("100");
    expect(el("fill").style.width).toBe("100%");
  });

  it("offers five direct build shortcuts with energy costs", () => {
    expect(document.getElementById("categories")).toBeNull();
    expect(
      visible().map((b) => b.querySelector(".text > span")?.textContent),
    ).toEqual(["Cannon", "Mortar", "Starburst", "Shotgun", "Generator"]);
    for (const [index, kind] of kinds.entries()) {
      const shortcut = String(index + 1);
      key(shortcut);
      expect(selected()?.getAttribute("aria-keyshortcuts")).toBe(shortcut);
      expect(selected()?.querySelector("small")?.textContent).toBe(
        weapons[kind].cost + " energy",
      );
      expect(selected()?.title).toBe("");
      expect(selected()?.hasAttribute("aria-description")).toBe(false);
    }
    key("q");
    expect(selected()?.textContent).toContain("Generator");
    clickTile(12);
    frame(performance.now());
    expect(game.cannons[0].kind).toBe("generator");
    expect(el("energy").textContent).toBe("3");
    expect(el("gain").textContent).toBe("+1.50/s");
  });

  it("supports more than six structures", () => {
    for (const col of [3, 10, 17, 24, 31, 38, 45]) {
      game.energy[BLUE] = 10;
      clickTile(col);
    }
    game.energy[BLUE] = 10;
    frame(performance.now());
    expect(game.count(BLUE)).toBe(7);
    expect(selected()?.classList.contains("low")).toBe(false);
  });

  it("counts up through overtime and updates the goal without forcing a draw", () => {
    expect(el("time").textContent).toBe("0:00");
    expect(el("goal").textContent).toBe("Goal 90%");
    expect(el("overtime").hidden).toBe(true);
    click("settings");
    change("seconds", 60);
    click("primary");
    frame(performance.now());
    key("5");
    clickTile(12);
    game.ticks = 60 * FPS - 1;
    frame(performance.now() + 50);
    expect(el("time").textContent).toBe("1:00");
    expect(el("overtime").hidden).toBe(false);
    expect(el("goal").textContent).toBe("Goal 90%");
    game.ticks = 63 * FPS - 1;
    frame(performance.now() + 100);
    expect(el("time").textContent).toBe("1:03");
    expect(el("goal").textContent).toBe("Goal 89%");
    game.ticks = 360 * FPS - 1;
    frame(performance.now() + 150);
    expect(el("goal").textContent).toBe("Goal 1%");
    expect(modal.open).toBe(false);
    expect(game.result).toBeNull();
  });

  it("closes settings without applying changes, resetting selection or restarting", () => {
    key("3");
    clickTile(15);
    const first = game;
    for (const id of ["playersButton", "settings"]) {
      click(id);
      expect(modal.open).toBe(true);
      expect(players.value).toBe("2");
      players.value = "8";
      key("1");
      el("close")
        .querySelector("path")!
        .dispatchEvent(new MouseEvent("click", { bubbles: true }));
      expect(modal.open).toBe(false);
      frame(performance.now());
      expect(game).toBe(first);
      expect(game.count(BLUE)).toBe(1);
      expect(selected()?.textContent).toContain("Starburst");
    }
  });

  it("returns to the results when closing settings after a match", () => {
    clickTile(12);
    game.land[BLUE] = game.map.numLandTiles();
    game.land[RED] = 0;
    frame(performance.now() + 50);
    expect(el("summary").hidden).toBe(false);
    click("secondary");
    expect(el("rules").hidden).toBe(false);
    click("close");
    expect(modal.open).toBe(true);
    expect(el("rules").hidden).toBe(true);
    expect(el("summary").hidden).toBe(false);
    click("primary");
    expect(modal.open).toBe(false);
  });

  it("previews island size and resets the selection on a new match", () => {
    key("5");
    click("playersButton");
    expect(players.value).toBe("2");
    const preview = el("islandSize");
    expect(preview.textContent).toBe("3,393 land tiles");
    players.value = "8";
    players.dispatchEvent(new Event("change"));
    expect(preview.textContent).toBe("13,572 land tiles");
    expect(game.map.numLandTiles()).toBe(3393);
    click("primary");
    frame(performance.now());
    expect(document.querySelectorAll(".scores .badge")).toHaveLength(8);
    expect(game.players).toHaveLength(8);
    expect(game.map.numLandTiles()).toBe(13572);
    expect(selected()?.textContent).toContain("Cannon");
  });

  it("matches the shuffled preview including terrain, ownership, and player count", () => {
    expect(initialMap).toBe(0);
    click("settings");
    const maps = el("map") as HTMLSelectElement;
    expect(Array.from(maps.options, (o) => o.text)).toEqual([
      "Random",
      "Lagoon",
      "Crossroads",
      "Twin Bays",
      "Rapids",
      "Classic",
    ]);
    change("map", 0);
    const previous = el("islandName").textContent;
    click("shuffle");
    const title = el("islandName").textContent;
    expect(title).not.toBe(previous);
    expect(title).not.toBe("Classic");
    change("players", 5);
    expect(el("islandName").textContent).toBe(title);
    const count = el("islandSize").textContent;
    click("primary");
    frame(performance.now());
    expect(game.players).toHaveLength(5);
    expect(game.rules.map).toBe(0);
    expect(el("playersInfo").textContent).toBe(title);
    expect(count).toBe(
      game.map.numLandTiles().toLocaleString("en-US") + " land tiles",
    );
    const pixels = Array.from({ length: game.tileCount }, (_, t) =>
      game.map.isLand(t) ? team[game.map.ownerID(t)] : "",
    );
    expect(previewPixels).toEqual(pixels);
    const first = game.mapId;
    click("pause");
    click("secondary");
    frame(performance.now());
    expect(game.mapId).not.toBe(first);
    expect(game.rules.map).toBe(0);
  });
});
