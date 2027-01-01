export const styles = [
  "arcade",
  "comic",
  "block",
  "facet",
  "neon",
  "steel",
  "clay",
  "pixel",
  "wood",
  "ink",
] as const;
export type Style = (typeof styles)[number];
