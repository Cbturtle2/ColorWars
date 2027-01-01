export const styles = [
  "clay",
  "dinos",
  "bakery",
  "reef",
  "orbit",
  "garden",
  "workshop",
  "spooky",
  "castle",
  "winter",
] as const;
export type Style = (typeof styles)[number];
export const defaultStyle: Style = "orbit";
