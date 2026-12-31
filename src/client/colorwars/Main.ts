import {
  Arena,
  BLUE,
  RED,
  type Mode,
  modes,
  costs,
  CAPACITY,
  GOAL,
  FPS,
  type Rules,
  defaultRules,
  EXPIRED,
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
const fire = el("fire");
let game: Arena;
let board: Board;
let mode: Mode = "single";
let holding = false;
let usingTouch = matchMedia("(pointer: coarse)").matches;
let time = 1;
let warnUntil = 0;
let accumulator = 0;
let lastFrame = performance.now();
let sheet = "" as "help" | "settings" | "pause" | "end" | "";
const buttons = modes.map((kind, i) => {
  const b = document.createElement("button");
  b.className = "choice";
  const icon = document.createElement("span");
  icon.className = "ammo " + kind;
  for (let j = 0; j < costs[kind]; j++)
    icon.append(document.createElement("i"));
  const info = document.createElement("span");
  info.className = "text";
  const title = document.createElement("span");
  title.textContent = text(kind);
  const price = document.createElement("small");
  price.textContent =
    costs[kind] === 1 ? text("unit") : text("units", { count: costs[kind] });
  const key = document.createElement("kbd");
  key.textContent = String(i + 1);
  info.append(title, price);
  b.append(icon, info, key);
  b.addEventListener("click", () => choose(kind));
  el("modes").append(b);
  return b;
});
function choose(kind: Mode) {
  mode = kind;
  warnUntil = 0;
  buttons.forEach((b, i) =>
    b.setAttribute("aria-pressed", String(modes[i] === kind)),
  );
}
function start(rules: Rules) {
  game = new Arena(rules);
  board = new Board(canvas, game);
  time = 1;
  warnUntil = 0;
  accumulator = 0;
  put("enemy", text(rules.opponent === 0 ? "training" : "cpu"));
  put("goal", text("goal", { goal: GOAL }));
  put("max", "/ " + CAPACITY);
  choose("single");
  hide();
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
  const low = stock < costs[mode];
  fire.setAttribute("aria-disabled", String(low));
  buttons.forEach((b, i) => b.classList.toggle("low", stock < costs[modes[i]]));
  let hint = "";
  if (!game.started) hint = text(usingTouch ? "touch" : "ready");
  if (warnUntil > time && low) hint = text("low");
  else if (
    !holding &&
    !game.result &&
    game
      .directions(game.aim[BLUE], mode)
      .every((dir) => game.guide(BLUE, dir).target === EXPIRED)
  )
    hint = text("miss");
  put("hint", hint);
}
function shoot() {
  if (sheet || game.result) return;
  if (game.troops[BLUE] < costs[mode]) warnUntil = time + 1;
  game.fire(BLUE, mode, game.aim[BLUE]);
}
function press() {
  holding = true;
  fire.classList.add("pressed");
  shoot();
}
function release() {
  holding = false;
  fire.classList.remove("pressed");
}
function aim(e: PointerEvent) {
  const next = board.aim(e.clientX, e.clientY);
  if (next) game.aim[BLUE] = next;
}
canvas.addEventListener("pointermove", (e) => {
  if (
    !sheet &&
    e.isPrimary &&
    (e.pointerType === "mouse" || canvas.hasPointerCapture(e.pointerId))
  )
    aim(e);
});
canvas.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || !e.isPrimary || sheet) return;
  usingTouch = e.pointerType !== "mouse";
  canvas.setPointerCapture(e.pointerId);
  aim(e);
  if (!usingTouch) press();
});
canvas.addEventListener("pointerup", (e) => {
  if (!e.isPrimary) return;
  if (usingTouch && canvas.hasPointerCapture(e.pointerId)) {
    aim(e);
    shoot();
  }
  release();
});
fire.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 || !e.isPrimary) return;
  fire.setPointerCapture(e.pointerId);
  press();
});
fire.addEventListener("click", (e) => {
  if (e.detail === 0) shoot();
});
for (const target of [fire, canvas]) {
  target.addEventListener("lostpointercapture", release);
  target.addEventListener("pointercancel", release);
  target.addEventListener("contextmenu", (e) => e.preventDefault());
}
window.addEventListener("pointerup", release);

const select = (name: string) => el(name) as HTMLSelectElement;
function hide() {
  sheet = "";
  modal.close();
  release();
  lastFrame = performance.now();
}
function show(page: Exclude<typeof sheet, "">) {
  release();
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
    put(
      "primary",
      text(page === "settings" ? "new" : game.started ? "resume" : "back"),
    );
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
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) press();
    return;
  }
  if (e.code === "KeyP" || e.code === "Escape") {
    e.preventDefault();
    if (!e.repeat) show("pause");
    return;
  }
  if (["1", "2", "3"].includes(e.key)) choose(modes[Number(e.key) - 1]);
  if (e.key.startsWith("Arrow")) {
    e.preventDefault();
    const d = game.aim[BLUE];
    const angle =
      Math.atan2(d.y, d.x) +
      (["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1) *
        (e.shiftKey ? 0.005 : 0.032);
    game.aim[BLUE] = { x: Math.cos(angle), y: Math.sin(angle) };
  }
});
window.addEventListener("keyup", (e) => {
  if (e.code === "Space") release();
});
window.addEventListener("blur", release);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.started && !sheet) show("pause");
});
new ResizeObserver(() => {
  board.resize();
  board.draw(mode, time);
}).observe(canvas);
function frame(stamp: number) {
  const elapsed = Math.min(0.12, Math.max(0, (stamp - lastFrame) / 1000));
  lastFrame = stamp;
  if (!sheet) {
    accumulator += elapsed;
    while (accumulator >= 1 / FPS) {
      accumulator -= 1 / FPS;
      time += 1 / FPS;
      if (holding) shoot();
      game.step();
      board.record(time);
      if (game.result) {
        show("end");
        break;
      }
    }
    hud();
    board.draw(mode, time);
  }
  requestAnimationFrame(frame);
}
start({ ...defaultRules });
requestAnimationFrame(frame);
