import {
  Arena,
  BLUE,
  RED,
  type Kind,
  type Side,
  kinds,
  weapons,
  mapNames,
  makeIsland,
  OVERTIME_STEP_SECONDS,
  CAPACITY,
  GOAL,
  FPS,
  type Rules,
  defaultRules,
} from "@openfront/engine-lib/colorwars/Arena";
import { colorwars } from "resources/lang/en.json";
import { setStandaloneTranslations, translateText } from "../Translate";
import { team } from "./Art";
import { Board } from "./Board";
import { paintIcon, StylePicker } from "./StylePicker";
import "./Game.css";

setStandaloneTranslations(
  Object.fromEntries(
    Object.entries(colorwars).map(([k, v]) => ["colorwars." + k, v]),
  ),
);
const text = (k: string, values?: Record<string, number | string>) =>
  translateText(`colorwars.${k}`, values);
const el = (id: string) => document.getElementById(id)!;
const put = (id: string, s: string) => {
  const node = el(id);
  if (node.textContent !== s) node.textContent = s;
};
document
  .querySelectorAll<HTMLElement>("[data-cw]")
  .forEach((e) => (e.textContent = text(e.dataset.cw!)));
document.querySelectorAll<HTMLElement>("[data-name]").forEach((e) => {
  e.setAttribute("aria-label", text(e.dataset.name!));
  if (e.tagName === "BUTTON") e.title = text(e.dataset.name!);
});

const canvas = el("board") as HTMLCanvasElement;
const modal = el("modal") as HTMLDialogElement;
const stylePicker = new StylePicker(text);
const scores = new Map<Side, HTMLElement>();
put("overtimeRule", text("overtimeRule", { step: OVERTIME_STEP_SECONDS }));
let game: Arena;
let board: Board;
let feedback = "";
let time = 1;
let feedbackUntil = 0;
let accumulator = 0;
let lastFrame = performance.now();
let sheet = "" as "help" | "settings" | "styles" | "pause" | "end" | "";
const modes = el("modes");
const shortcuts = new Map<string, () => void>();
const buttons = kinds.map((kind, i) => {
  const shortcut = String(i + 1);
  const b = document.createElement("button");
  b.className = "choice";
  b.setAttribute("aria-keyshortcuts", shortcut);
  const icon = document.createElement("canvas");
  icon.className = "unitIcon";
  icon.width = icon.height = 144;
  icon.setAttribute("aria-hidden", "true");
  paintIcon(icon, kind, stylePicker.current);
  const info = document.createElement("span");
  info.className = "text";
  const title = document.createElement("span");
  title.textContent = text(kind);
  const cost = document.createElement("small");
  cost.textContent = text("cost", { cost: weapons[kind].cost });
  const key = document.createElement("kbd");
  key.setAttribute("aria-hidden", "true");
  key.textContent = shortcut;
  info.append(title, cost);
  b.append(icon, info, key);
  const activate = () => choose(kind);
  shortcuts.set(shortcut, activate);
  b.addEventListener("click", activate);
  modes.append(b);
  return { b, kind, icon };
});

function choose(kind: Kind, preview = true) {
  board.kind = kind;
  board.showSites = preview;
  feedbackUntil = 0;
  for (const item of buttons)
    item.b.setAttribute("aria-pressed", String(item.kind === kind));
}

function playerName(side: Side) {
  return side === BLUE ? text("you") : text("bot", { id: side - 1 });
}

function playerBadge(side: Side) {
  const badge = document.createElement("span");
  badge.className = "badge";
  badge.style.setProperty("--team", team[side]);
  badge.title = playerName(side);
  const name = document.createElement("span");
  name.className = "name";
  name.textContent = badge.title;
  badge.append(name);
  return badge;
}

function setupScores() {
  scores.clear();
  const multi = game.players.length > 2;
  document
    .querySelectorAll<HTMLElement>(".score .label, .score .track")
    .forEach((node) => (node.hidden = multi));
  const left = el("scoresLeft"),
    right = el("scoresRight");
  for (const group of [left, right]) {
    group.hidden = !multi;
    group.replaceChildren();
  }
  if (!multi) return;
  for (const side of game.players) {
    const badge = playerBadge(side);
    const value = document.createElement("strong");
    scores.set(side, value);
    badge.append(value);
    const group = side <= Math.ceil(game.players.length / 2) ? left : right;
    group.append(badge);
  }
}

function showStandings() {
  const list = el("standings");
  list.replaceChildren();
  const order = [...game.players].sort((a, b) => game.land[b] - game.land[a]);
  for (const side of order) {
    const row = document.createElement("li");
    const tiles = document.createElement("span");
    tiles.textContent = text("tiles", { count: game.land[side] });
    const percent = document.createElement("strong");
    percent.textContent = game.percent(side).toFixed(1) + "%";
    row.append(playerBadge(side), tiles, percent);
    list.append(row);
  }
}

function nextIsland(map: number, previousPreview?: number) {
  const seed = crypto.getRandomValues(new Uint32Array(1))[0];
  const options = mapNames
    .map((_, id) => id)
    .filter((id) => id && id !== game?.mapId && id !== previousPreview);
  return { mapId: map || options[seed % options.length], seed };
}

function clock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function start(rules: Rules, island = nextIsland(rules.map)) {
  game = new Arena(rules, island.seed, island.mapId);
  board = new Board(canvas, game);
  board.style = stylePicker.current;
  choose(kinds[0], false);
  time = 1;
  feedbackUntil = 0;
  accumulator = 0;
  setupScores();
  put("playersTitle", text("playerCount", { count: game.players.length }));
  put("playersInfo", text(mapNames[game.mapId]));
  el("playersButton").title = text("settings");
  put("enemy", text(rules.opponent === 0 ? "training" : "cpu"));
  el("clock").title = text("overtimeAt", { time: clock(rules.seconds) });
  put(
    "win",
    text("win", {
      goal: GOAL,
      time: clock(rules.seconds),
      step: OVERTIME_STEP_SECONDS,
    }),
  );
  put("max", "/ " + CAPACITY);
  hide();
  hud();
}
function hud() {
  const elapsed = game.elapsedSeconds;
  put("time", clock(elapsed));
  put("goal", text("goal", { goal: game.goal }));
  el("overtime").toggleAttribute("hidden", elapsed < game.rules.seconds);
  if (scores.size) {
    for (const [side, value] of scores) {
      const pct = game.percent(side).toFixed(1) + "%";
      if (value.textContent !== pct) value.textContent = pct;
    }
  } else {
    for (const [side, label, bar] of [
      [BLUE, "blue", "bbar"],
      [RED, "red", "rbar"],
    ] as const) {
      const pct = game.percent(side);
      put(label, pct.toFixed(1) + "%");
      el(bar).style.width = pct + "%";
    }
  }
  const stock = game.energy[BLUE];
  put("energy", String(Math.floor(stock)));
  put("gain", "+" + game.income(BLUE).toFixed(2) + "/s");
  el("fill").style.width = (stock / CAPACITY) * 100 + "%";
  for (const { b, kind } of buttons)
    b.classList.toggle("low", !!game.weaponError(BLUE, kind));
  let hint = "";
  if (feedbackUntil > time) hint = feedback;
  else if (!game.land[BLUE]) hint = text("noLand");
  else if (!game.started && !board.showSites) hint = text("ready");
  else if (game.started && !board.showSites && !game.count(BLUE))
    hint = text("rebuild");
  put("hint", hint);
}

function notify(key: string) {
  feedback = text(key, {
    cost: weapons[board.kind].cost,
    unit: text(board.kind),
  });
  feedbackUntil = time + 1.6;
}
function clearPreview() {
  board.showSites = false;
  board.hoverTile = -1;
  feedbackUntil = 0;
}

canvas.addEventListener("click", (e) => {
  if (sheet || game.result) return;
  const tile = board.tileAt(e.clientX, e.clientY);
  const error =
    game.placementError(BLUE, tile) ?? game.weaponError(BLUE, board.kind);
  if (error) notify(error);
  else if (game.build(BLUE, tile, board.kind)) {
    clearPreview();
    notify("built");
  }
});
canvas.addEventListener("contextmenu", (e) => e.preventDefault());
canvas.addEventListener("pointermove", (e) => {
  if (e.isPrimary && !sheet)
    board.hoverTile = board.tileAt(e.clientX, e.clientY);
});
canvas.addEventListener("pointerleave", () => {
  board.hoverTile = -1;
});
el("playersButton").onclick = () => {
  show("settings");
  el("players").focus();
};

const select = (name: string) => el(name) as HTMLSelectElement;
for (const [id, name] of mapNames.entries())
  select("map").add(new Option(text(name), String(id)));

let preview: ReturnType<typeof nextIsland>;
function showIsland() {
  const map = makeIsland(
    Number(select("players").value),
    preview.mapId,
    preview.seed,
  );
  put("islandName", text(mapNames[preview.mapId]));
  put(
    "islandSize",
    text("islandSize", { count: map.numLandTiles().toLocaleString("en-US") }),
  );
  const overview = el("mapPreview") as HTMLCanvasElement;
  overview.width = map.width();
  overview.height = map.height();
  const c = overview.getContext("2d")!;
  for (let tile = 0; tile < map.width() * map.height(); tile++) {
    if (!map.isLand(tile)) continue;
    c.fillStyle = team[map.ownerID(tile)];
    c.fillRect(map.x(tile), map.y(tile), 1, 1);
  }
}

function changeMap() {
  preview = nextIsland(Number(select("map").value), preview?.mapId);
  showIsland();
}
select("map").addEventListener("change", changeMap);
select("players").addEventListener("change", showIsland);
el("shuffle").onclick = () => {
  select("map").value = "0";
  changeMap();
};

function hide() {
  sheet = "";
  modal.close();
  clearPreview();
  lastFrame = performance.now();
}
function show(page: Exclude<typeof sheet, "">) {
  clearPreview();
  sheet = page;
  modal.classList.toggle("stylesSheet", page === "styles");
  modal.classList.toggle("settingsSheet", page === "settings");
  el("stylePicker").hidden = page !== "styles";
  if (page === "styles") stylePicker.open();
  el("close").hidden = page === "end";
  el("rules").hidden = page !== "settings";
  el("instructions").hidden = page !== "help";
  el("summary").hidden = page !== "end";
  const standings =
    game.players.length > 2 && (page === "pause" || page === "end");
  el("standings").hidden = !standings;
  if (standings) showStandings();
  el("secondary").hidden = page !== "pause" && page !== "end";
  if (page === "settings") {
    for (const key of Object.keys(defaultRules) as (keyof Rules)[])
      select(key).value = String(game.rules[key]);
    changeMap();
  }
  if (page === "end") {
    const { winner, reason } = game.result!;
    put(
      "title",
      winner !== BLUE && standings
        ? text("winner", { name: playerName(winner) })
        : text(winner === BLUE ? "winText" : "loseText"),
    );
    put(
      "summary",
      standings
        ? text(reason)
        : text(reason) +
            " " +
            text("score", { blue: game.land[BLUE], red: game.land[RED] }),
    );
    put("primary", text("again"));
    put("secondary", text("settings"));
  } else {
    put("title", text(page === "pause" ? "paused" : page));
    put(
      "primary",
      text(
        page === "settings"
          ? "new"
          : page === "styles"
            ? "applyStyle"
            : "resume",
      ),
    );
    put("secondary", text("restart"));
  }
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
  if (page === "styles") {
    el("styleOptions")
      .querySelector<HTMLButtonElement>('[aria-pressed="true"]')!
      .focus();
  } else {
    el("primary").focus({ preventScroll: true });
  }
}
function dismiss() {
  if (game.result) show("end");
  else hide();
}
el("primary").onclick = () => {
  if (sheet === "styles") {
    board.style = stylePicker.apply();
    for (const { icon, kind } of buttons) paintIcon(icon, kind, board.style);
    hide();
  } else if (sheet === "settings") {
    const r = { ...defaultRules };
    for (const k of Object.keys(r) as (keyof Rules)[])
      r[k] = Number(select(k).value);
    start(r, preview);
  } else if (sheet === "end") start(game.rules);
  else hide();
};
el("secondary").onclick = () => {
  if (sheet === "end") show("settings");
  else start(game.rules);
};
el("close").onclick = dismiss;
modal.addEventListener("cancel", (e) => {
  e.preventDefault();
  dismiss();
});
modal.addEventListener("click", (e) => {
  if (e.target !== modal) return;
  const b = modal.getBoundingClientRect();
  if (
    e.clientX < b.left ||
    e.clientX > b.right ||
    e.clientY < b.top ||
    e.clientY > b.bottom
  )
    dismiss();
});
for (const page of ["help", "styles", "settings", "pause"] as const)
  el(page).onclick = () => show(page);

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (sheet) {
    if (sheet === "pause" && e.code === "KeyP" && !e.repeat) hide();
    return;
  }
  if (e.repeat) return;
  if (e.code === "KeyP" || e.code === "Escape") {
    e.preventDefault();
    show("pause");
    return;
  }
  shortcuts.get(e.key.toLowerCase())?.();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.started && !sheet) show("pause");
});
new ResizeObserver(() => {
  board.resize();
  board.draw(time);
}).observe(canvas);
function frame(stamp: number) {
  const elapsed = Math.min(0.12, Math.max(0, (stamp - lastFrame) / 1000));
  lastFrame = stamp;
  if (!sheet) {
    accumulator += elapsed;
    while (accumulator >= 1 / FPS) {
      accumulator -= 1 / FPS;
      time += 1 / FPS;
      game.step();
      board.record(time);
      if (game.result) {
        show("end");
        break;
      }
    }
    hud();
    board.draw(time);
  }
  requestAnimationFrame(frame);
}
start({ ...defaultRules });
if (new URLSearchParams(window.location.search).get("styles") === "1")
  show("styles");
requestAnimationFrame(frame);
