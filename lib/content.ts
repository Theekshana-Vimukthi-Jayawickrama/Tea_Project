export const locales = ["en", "si", "ta"] as const;
export type Locale = (typeof locales)[number];

export const media = (name: string) => "/media/" + name + ".webp";

export const journey = [
  { key: "opening", image: "opening", atmosphere: "mountain", pan: 0 },
  { key: "mountains", image: "approach", atmosphere: "mountain", pan: -0.15 },
  { key: "forest", image: "forest", atmosphere: "mountain", pan: 0.1 },
  { key: "valley", image: "valley", atmosphere: "mountain", pan: 0.06 },
  { key: "plantation", image: "tea", atmosphere: "mountain", pan: -0.1 },
  { key: "harvest", image: "harvest", atmosphere: "field", pan: 0.04 },
  { key: "basket", image: "tea-harvest-detail", atmosphere: "field", pan: 0 },
  { key: "leaf", image: "misty-sky", atmosphere: "leaf", pan: -0.06 },
  { key: "dry", image: "misty-sky", atmosphere: "dry", pan: 0.06 },
  { key: "water", image: "cup-water-landscape", atmosphere: "water", pan: 0 },
  { key: "cup", image: "cup-landscape", atmosphere: "cup", pan: 0 },
] as const;

export const brewFrames = ["brew-01", "brew-02", "brew-03", "brew-05", "brew-06"];
export const whyFrames = ["why-01", "why-02", "why-03", "why-04", "why-05", "why-06"];
