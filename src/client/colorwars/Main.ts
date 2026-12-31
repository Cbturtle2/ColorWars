import {
  Arena,
  BLUE,
  RED,
  type Mode,
  modes,
  roundsPerVolley,
  BUILD_COST,
  MAX_CANNONS,
  CAPACITY,
  GOAL,
  FPS,
  type Rules,
  defaultRules,
} from "@openfront/engine-lib/colorwars/Arena";
import { colorwars } from "resources/lang/en.json";
import { setStandaloneTranslations, translateText } from "../Translate";
import { Board } from "./Board";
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
const build = el("build");
const site = el("site");
const limits = { cost: BUILD_COST, max: MAX_CANNONS };
put("recruit", text("recruit", limits));
put("price", text("cost", limits));
let game: Arena;
let board: Board;
let feedback = "";
let time = 1;
let feedbackUntil = 0;
let accumulator = 0;
let lastFrame = performance.now();
let sheet = "" as "help" | "settings" | "pause" | "end" | "";
const buttons = modes.map((kind, i) => {
  const b = document.createElement("button");
  b.className = "choice";
  const icon = document.createElement("span");
  icon.className = "ammo " + kind;
  for (let j = 0; j < roundsPerVolley[kind]; j++)
    icon.append(document.createElement("i"));
  const info = document.createElement("span");
  info.className = "text";
  const title = document.createElement("span");
  title.textContent = text(kind);
  const count = document.createElement("small");
  count.textContent =
    roundsPerVolley[kind] === 1
      ? text("round")
      : text("rounds", { count: roundsPerVolley[kind] });
  const key = document.createElement("kbd");
  key.textContent = String(i + 1);
  info.append(title, count);
  b.append(icon, info, key);
  b.addEventListener("click", () => choose(kind));
  el("modes").append(b);
  return b;
});
function choose(kind: Mode) {
  game.mode = kind;
  buttons.forEach((b, i) =>
    b.setAttribute("aria-pressed", String(modes[i] === kind)),
  );
}
function start(rules: Rules) {
  game = new Arena(rules);
  board = new Board(canvas, game);
  time = 1;
  feedbackUntil = 0;
  accumulator = 0;
  put("enemy", text(rules.opponent === 0 ? "training" : "cpu"));
  put("goal", text("goal", { goal: GOAL }));
  put("max", "/ " + CAPACITY);
  choose("single");
  hide();
  hud();
}
function hud() {
  const left = game.secondsLeft;
  put("time", Math.floor(left / 60) + ":" + String(left % 60).padStart(2, "0"));
  for (const [side, label, bar] of [
    [BLUE, "blue", "bbar"],
    [RED, "red", "rbar"],
  ] as const) {
    const pct = game.percent(side);
    put(label, pct.toFixed(1) + "%");
    el(bar).style.width = pct + "%";
  }
  const stock = game.troops[BLUE];
  put("troops", String(Math.floor(stock)));
  put("gain", "+" + game.income(BLUE).toFixed(2) + "/s");
  el("fill").style.width = (stock / CAPACITY) * 100 + "%";
  const count = game.count(BLUE);
  const full = count >= MAX_CANNONS;
  build.setAttribute("aria-disabled", String(full || stock < BUILD_COST));
  put("buildTitle", text(board.placing ? "cancel" : "build"));
  put("buildInfo", text("count", { ...limits, count }));
  if (board.selectedTile >= 0) {
    const error = game.placementError(BLUE, board.selectedTile);
    if (error) {
      cancelBuild();
      notify(error);
    }
  }
  let hint = "";
  if (feedbackUntil > time) hint = feedback;
  else if (board.placing) hint = text("place");
  else if (game.ticks < 7 * FPS && count === 1 && site.hidden)
    hint = text("ready");
  put("hint", hint);
}

function notify(key: string) {
  feedback = text(key, limits);
  feedbackUntil = time + 1.6;
}
function cancelBuild() {
  board.placing = false;
  board.hoverTile = -1;
  board.selectedTile = -1;
  site.hidden = true;
  build.setAttribute("aria-pressed", "false");
  feedbackUntil = 0;
}
function canBuild() {
  if (game.count(BLUE) >= MAX_CANNONS) notify("limit");
  else if (game.troops[BLUE] < BUILD_COST) notify("low");
  else return true;
  return false;
}
function toggleBuild() {
  const wasPlacing = board.placing;
  cancelBuild();
  if (wasPlacing || !canBuild()) return;
  board.placing = true;
  build.setAttribute("aria-pressed", "true");
}
function place(tile: number) {
  const error = game.placementError(BLUE, tile);
  if (error) {
    notify(error);
    return;
  }
  if (canBuild() && game.build(BLUE, tile)) {
    cancelBuild();
    notify("built");
  }
}
function positionSite() {
  if (site.hidden) return;
  const { x, y } = board.anchor(board.selectedTile);
  const w = site.offsetWidth,
    h = site.offsetHeight;
  const top = y - h - 32;
  site.style.left =
    Math.max(6, Math.min(x - w / 2, canvas.clientWidth - w - 6)) + "px";
  site.style.top = (top < 6 ? y + 28 : top) + "px";
}
function selectTile(e: MouseEvent) {
  if (sheet || game.result) return;
  const tile = board.tileAt(e.clientX, e.clientY);
  if (board.placing) {
    place(tile);
    return;
  }
  const previous = board.selectedTile;
  cancelBuild();
  if (previous === tile && previous >= 0) return;
  const error = game.placementError(BLUE, tile);
  if (error) {
    if (previous < 0) notify(error);
    return;
  }
  if (!canBuild()) return;
  board.selectedTile = tile;
  site.hidden = false;
  positionSite();
}
canvas.addEventListener("click", selectTile);
canvas.addEventListener("contextmenu", (e) => {
  e.preventDefault();
  selectTile(e);
});
canvas.addEventListener("pointermove", (e) => {
  if (board.placing && e.isPrimary)
    board.hoverTile = board.tileAt(e.clientX, e.clientY);
});
canvas.addEventListener("pointerleave", () => {
  board.hoverTile = -1;
});
build.addEventListener("click", toggleBuild);
site.addEventListener("click", () => place(board.selectedTile));

const select = (name: string) => el(name) as HTMLSelectElement;
function hide() {
  sheet = "";
  modal.close();
  cancelBuild();
  lastFrame = performance.now();
}
function show(page: Exclude<typeof sheet, "">) {
  cancelBuild();
  sheet = page;
  el("close").hidden = page === "end";
  el("rules").hidden = page !== "settings";
  el("instructions").hidden = page !== "help";
  el("summary").hidden = page !== "end";
  el("secondary").hidden = page === "help" || page === "settings";
  if (page === "settings") {
    for (const key of Object.keys(defaultRules) as (keyof Rules)[])
      select(key).value = String(game.rules[key]);
  }
  if (page === "end") {
    const { winner, reason } = game.result!;
    put(
      "title",
      text(winner === 0 ? "tie" : winner === BLUE ? "winText" : "loseText"),
    );
    put(
      "summary",
      text(reason) +
        " " +
        text("score", { blue: game.land[BLUE], red: game.land[RED] }),
    );
    put("primary", text("again"));
    put("secondary", text("settings"));
  } else {
    put("title", text(page === "pause" ? "paused" : page));
    put("primary", text(page === "settings" ? "new" : "resume"));
    put("secondary", text("restart"));
  }
  if (!modal.open) modal.showModal();
  el("primary").focus({ preventScroll: true });
}
function dismiss() {
  if (game.result) show("end");
  else hide();
}
el("primary").onclick = () => {
  if (sheet === "settings") {
    const r = { ...defaultRules };
    for (const k of Object.keys(r) as (keyof Rules)[])
      r[k] = Number(select(k).value);
    start(r);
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
for (const page of ["help", "settings", "pause"] as const)
  el(page).onclick = () => show(page);

window.addEventListener("keydown", (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (sheet) {
    if (sheet === "pause" && e.code === "KeyP" && !e.repeat) hide();
    return;
  }
  if (e.repeat) return;
  if (e.code === "KeyC") toggleBuild();
  if (e.code === "Escape" && (board.placing || !site.hidden)) {
    e.preventDefault();
    cancelBuild();
    return;
  }
  if (e.code === "KeyP" || e.code === "Escape") {
    e.preventDefault();
    show("pause");
    return;
  }
  if (["1", "2", "3"].includes(e.key)) choose(modes[Number(e.key) - 1]);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && !sheet) show("pause");
});
new ResizeObserver(() => {
  board.resize();
  positionSite();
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
requestAnimationFrame(frame);
