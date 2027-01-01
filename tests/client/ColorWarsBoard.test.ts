import {
  Arena,
  BLUE,
  RED,
  FPS,
  MAX_TROOPS,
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
import { IslandView } from "../../src/client/colorwars/IslandView";
import { miniature } from "../../src/client/colorwars/Miniatures";
import { Model } from "../../src/client/colorwars/Model";
import { styles } from "../../src/client/colorwars/Style";
import { StylePicker } from "../../src/client/colorwars/StylePicker";

describe("3D miniatures", () => {
  it("keeps the closest surface visible regardless of draw order", () => {
    const model = new Model(48, "arcade", 0);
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

  it.each(kinds)("renders %s with team markings in every style", (kind) => {
    const size = 64;
    for (const style of styles) {
      const blue = miniature(kind, BLUE, style, size, 0.64, 0, 0);
      const red = miniature(kind, RED, style, size, 0.64, 0, 0);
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
  let linkedToStyles: boolean;
  let renderedStyle: Board["style"];
  let game: Arena;
  let frame: FrameRequestCallback;
  let modal: HTMLDialogElement;
  let players: HTMLSelectElement;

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
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({
      setTransform: vi.fn(),
      clearRect: vi.fn(),
    } as unknown as CanvasRenderingContext2D);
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
    linkedToStyles = modal.open && !el("stylePicker").hidden;
    click("close");
    history.replaceState(null, "", url);
  });
  beforeEach(() => {
    click("settings");
    players.value = "2";
    click("primary");
    frame(performance.now());
  });
  afterAll(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    document.body.replaceChildren();
  });

  it("opens the art gallery by link and previews ten styles without changing the match", () => {
    expect(linkedToStyles).toBe(true);
    const match = game;
    key("3");
    clickTile(15);
    const tick = game.ticks;
    click("styles");
    expect(el("title").textContent).toBe("Art style");
    expect(el("primary").textContent).toBe("Apply style");
    expect(el("styleOptions").children).toHaveLength(10);
    expect(el("styleRoster").querySelectorAll("canvas")).toHaveLength(8);
    expect(
      Array.from(
        el("styleRoster").querySelectorAll("figcaption"),
        (caption) => caption.textContent,
      ),
    ).toEqual([
      "Cannon",
      "Mortar",
      "Starburst",
      "Recruiter",
      "Barracks",
      "Runner",
      "Bulldozer",
      "Swarm",
    ]);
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
      expect(renderedStyle).toBe("arcade");
    }
    click("close");
    expect(modal.open).toBe(false);
    click("styles");
    expect(card("arcade").getAttribute("aria-pressed")).toBe("true");
    card("clay").click();
    modal.dispatchEvent(new Event("cancel", { cancelable: true }));
    expect(modal.open).toBe(false);
    expect(storage.setItem).not.toHaveBeenCalled();
    frame(performance.now());
    expect(renderedStyle).toBe("arcade");
    expect(game).toBe(match);
    expect(game.count(BLUE)).toBe(1);
    expect(selected()?.textContent).toContain("Starburst");
  });

  it("applies the style to the board and every deployment icon without restarting", async () => {
    const art = await import("../../src/client/colorwars/Art");
    const match = game;
    key("q");
    clickTile(15);
    click("styles");
    card("neon").click();
    const paint = vi.mocked(art.weapon);
    paint.mockClear();
    click("primary");
    expect(modal.open).toBe(false);
    expect(storage.setItem).toHaveBeenLastCalledWith("colorwars.style", "neon");
    expect(paint.mock.calls.map((args) => [args[1], args[5]])).toEqual(
      kinds.map((kind) => [kind, "neon"]),
    );
    frame(performance.now());
    expect(game).toBe(match);
    expect(renderedStyle).toBe("neon");
    expect(selected()?.textContent).toContain("Runner");
    click("settings");
    expect(el("stylePicker").hidden).toBe(true);
    click("primary");
    frame(performance.now());
    expect(game).not.toBe(match);
    expect(renderedStyle).toBe("neon");
    click("styles");
    expect(card("neon").getAttribute("aria-pressed")).toBe("true");
    card("arcade").click();
    click("primary");
  });

  it("validates saved styles and tolerates blocked browser storage", () => {
    const picker = () => new StylePicker((key) => key);
    storage.getItem.mockReturnValueOnce("wood");
    expect(picker().current).toBe("wood");
    storage.getItem.mockReturnValueOnce("unknown");
    expect(picker().current).toBe("arcade");
    const blocked = () => {
      throw new Error("Unavailable");
    };
    storage.getItem.mockImplementationOnce(blocked);
    expect(picker().current).toBe("arcade");
    storage.setItem.mockImplementationOnce(blocked);
    click("styles");
    card("ink").click();
    click("primary");
    frame(performance.now());
    expect(renderedStyle).toBe("ink");
    click("styles");
    expect(card("ink").getAttribute("aria-pressed")).toBe("true");
    card("arcade").click();
    click("primary");
  });

  it("keeps a weapon selected across successful clicks and low troop warnings", () => {
    const picks = visible();
    expect(picks).toHaveLength(5);
    expect(picks.every((b) => !b.title)).toBe(true);
    picks[1].click();
    picks[1].click();
    clickTile(12);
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
  });

  it("offers only the eight active cards and keeps each tab’s last selection", () => {
    const labels = () =>
      visible().map((b) => b.querySelector(".text > span")?.textContent);
    expect(document.querySelectorAll("#categories button")).toHaveLength(2);
    expect(labels()).toEqual([
      "Cannon",
      "Mortar",
      "Starburst",
      "Recruiter",
      "Barracks",
    ]);
    expect(kinds).toHaveLength(8);
    for (const [index, kind] of kinds.entries()) {
      const shortcut = "123asqwe"[index];
      key(shortcut);
      expect(selected()?.getAttribute("aria-keyshortcuts")).toBe(shortcut);
      expect(selected()?.querySelector("small")?.textContent).toBe(
        weapons[kind].cost + " troops",
      );
      expect(selected()?.title).toBe("");
      expect(selected()?.hasAttribute("aria-description")).toBe(false);
    }
    expect(labels()).toEqual(["Runner", "Bulldozer", "Swarm"]);
    expect(selected()?.textContent).toContain("Swarm");
    click("structuresTab");
    expect(selected()?.textContent).toContain("Barracks");
    click("troopsTab");
    expect(selected()?.textContent).toContain("Swarm");
    key("1");
    expect(selected()?.textContent).toContain("Cannon");
  });

  it("allows more than six structures and keeps both counts on their own tabs", () => {
    for (const col of [3, 10, 17, 24, 31, 38, 45]) {
      game.troops[BLUE] = 10;
      clickTile(col);
    }
    game.troops[BLUE] = 10;
    frame(performance.now());
    expect(game.count(BLUE)).toBe(7);
    expect(el("structureCount").textContent).toBe("7 built");
    expect(el("troopCount").textContent).toBe("0/" + MAX_TROOPS);
    expect(el("playersInfo").textContent).toBe("Match settings");
    expect(selected()?.classList.contains("low")).toBe(false);
    click("troopsTab");
    clickTile(16);
    frame(performance.now());
    expect(el("structureCount").textContent).toBe("7 built");
    expect(el("troopCount").textContent).toBe("1/" + MAX_TROOPS);
    expect(el("playersInfo").textContent).toBe("Match settings");
  });

  it("deploys troops on occupied friendly tiles and tracks their separate cap", () => {
    key("A");
    clickTile(16);
    expect(game.cannons[0].kind).toBe("recruiter");
    click("troopsTab");
    clickTile(16);
    expect(game.unitCount(BLUE)).toBe(1);
    expect(game.count(BLUE)).toBe(1);
    for (let i = 1; i < MAX_TROOPS; i++) {
      game.troops[BLUE] = 10;
      clickTile(16);
    }
    expect(game.unitCount(BLUE)).toBe(MAX_TROOPS);
    clickTile(16);
    frame(performance.now());
    expect(el("hint").textContent).toContain(String(MAX_TROOPS));
    expect(selected()?.classList.contains("low")).toBe(true);
    click("structuresTab");
    frame(performance.now());
    expect(selected()?.classList.contains("low")).toBe(false);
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
    game.ticks = game.rules.seconds * FPS - 1;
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
    click("troopsTab");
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
    clickTile(16);
    expect(game.players).toHaveLength(8);
    expect(game.map.numLandTiles()).toBe(13572);
    expect(game.cannons[0].kind).toBe("cannon");
  });
});
