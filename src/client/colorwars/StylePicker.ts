import {
  BLUE,
  RED,
  kinds,
  type Kind,
  type Side,
} from "@openfront/engine-lib/colorwars/Arena";
import { weapon } from "./Art";
import { defaultStyle, styles, type Style } from "./Style";

const preference = "colorwars.structureStyle";
const uiPreference = "colorwars.interfaceTheme";
const interfaces = ["sorbet", "moonlight", "original"] as const;
type Theme = (typeof interfaces)[number];

export function paintIcon(
  canvas: HTMLCanvasElement,
  kind: Kind,
  style: Style,
  side: Side = BLUE,
) {
  const c = canvas.getContext("2d")!;
  const size = canvas.width;
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, size, size);
  c.setTransform(size / 3, 0, 0, size / 3, size / 2, size / 2);
  weapon(
    c,
    kind,
    side,
    kind === "cannon" || kind === "shotgun" ? 0.52 : 0,
    0,
    style,
  );
}

function icon(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas.setAttribute("aria-hidden", "true");
  return canvas;
}

function saved<T extends string>(
  key: string,
  choices: readonly T[],
  fallback: T,
): T {
  try {
    const value = localStorage.getItem(key);
    return choices.find((choice) => choice === value) ?? fallback;
  } catch {
    return fallback;
  }
}

export class StylePicker {
  current = saved(preference, styles, defaultStyle);
  private theme = saved(uiPreference, interfaces, "sorbet");
  private pendingTheme = this.theme;
  private pending = this.current;
  private readonly options = document.getElementById("styleOptions")!;
  private readonly previews = new Map<Kind, HTMLCanvasElement>();

  constructor(private readonly text: (key: string) => string) {
    this.previewTheme(this.theme);
  }

  private previewTheme(theme: Theme) {
    this.pendingTheme = theme;
    // Original uses the base stylesheet, with all clay overrides removed.
    const root = document.documentElement;
    if (theme === "original") delete root.dataset.ui;
    else root.dataset.ui = theme;
    document
      .querySelectorAll<HTMLButtonElement>("#uiOptions button")
      .forEach((card) => {
        card.setAttribute("aria-pressed", String(card.dataset.theme === theme));
      });
  }

  cancel() {
    this.previewTheme(this.theme);
  }

  open() {
    if (!this.previews.size) this.populate();
    this.previewTheme(this.theme);
    this.select(this.current);
  }

  apply() {
    const themeChanged = this.theme !== this.pendingTheme;
    this.theme = this.pendingTheme;
    this.current = this.pending;
    try {
      if (themeChanged) localStorage.setItem(uiPreference, this.theme);
      localStorage.setItem(preference, this.current);
    } catch {
      // Keep the choice for this session if the browser blocks storage.
    }
    return this.current;
  }

  private populate() {
    const themes = document.getElementById("uiOptions")!;
    for (const theme of interfaces) {
      const card = document.createElement("button");
      card.type = "button";
      card.dataset.theme = theme;
      const swatch = document.createElement("span");
      swatch.setAttribute("aria-hidden", "true");
      swatch.className = "swatch";
      card.append(swatch, this.text(theme));
      card.onclick = () => this.previewTheme(theme);
      themes.append(card);
    }
    const roster = document.getElementById("styleRoster")!;
    for (const kind of kinds) {
      const figure = document.createElement("figure");
      const label = document.createElement("figcaption");
      label.textContent = this.text(kind);
      const canvas = icon(288);
      this.previews.set(kind, canvas);
      figure.append(canvas, label);
      roster.append(figure);
    }

    for (const style of styles) {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "styleCard";
      card.dataset.style = style;
      const samples = document.createElement("span");
      samples.className = "styleFigures";
      for (const [kind, side] of [
        ["cannon", BLUE],
        ["starburst", RED],
        ["generator", 3],
      ] as const) {
        const canvas = icon(144);
        paintIcon(canvas, kind, style, side);
        samples.append(canvas);
      }
      card.append(samples, this.text(style));
      card.onclick = () => this.select(style);
      this.options.append(card);
    }
  }

  private select(style: Style) {
    this.pending = style;
    document.getElementById("styleName")!.textContent = this.text(style);
    this.options
      .querySelectorAll<HTMLButtonElement>("button")
      .forEach((card) => {
        card.setAttribute("aria-pressed", String(card.dataset.style === style));
      });
    for (const [kind, canvas] of this.previews) paintIcon(canvas, kind, style);
  }
}
