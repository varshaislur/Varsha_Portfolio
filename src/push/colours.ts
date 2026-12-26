/** The colours things are painted in. The page and the 3D both read them from here. */
export const HEX = {
  red: "#ea3413", butter: "#ffd75e", ink: "#18226b", cream: "#fffaf0", sky: "#a6d6f4", lilac: "#c9b8f7",
  mint: "#9fe0bf", pink: "#ffb0cf", orange: "#ff8a3c", cobalt: "#3f63f0", gold: "#ffc52e",
} as const;
export type Colour = keyof typeof HEX;
