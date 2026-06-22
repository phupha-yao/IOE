export type DimKey = "noise" | "light" | "crowd" | "temp";

export type Dimension = {
  key: DimKey;
  label: string;
  question: string;
  glyph: string;          // header emoji for the dimension
  hue: number;            // Kanban hue for the surface
  low: string;            // 1
  high: string;           // 5
  emoji: [string, string, string, string, string]; // value 1..5
  captions: [string, string, string, string, string]; // short sentence per value
};

export const DIMENSIONS: Dimension[] = [
  {
    key: "noise",
    label: "Noise",
    question: "How noisy is it?",
    glyph: "🔊",
    hue: 30,
    low: "Silent",
    high: "Loud",
    emoji: ["🔇", "🤫", "😐", "📣", "🔊"],
    captions: [
      "Silent — total quiet.",
      "Hushed — barely a hum.",
      "Normal chatter.",
      "Loud — I'd raise my voice.",
      "Deafening — I can barely think.",
    ],
  },
  {
    key: "light",
    label: "Lighting",
    question: "How's the lighting?",
    glyph: "💡",
    hue: 80,
    low: "Gloomy",
    high: "Bright",
    emoji: ["🌑", "🕯️", "💡", "☀️", "🌟"],
    captions: [
      "Pitch dark.",
      "Dim and moody.",
      "Comfortable light.",
      "Bright and sunny.",
      "Harsh — squinting.",
    ],
  },
  {
    key: "crowd",
    label: "Crowd",
    question: "How crowded is it?",
    glyph: "👥",
    hue: 145,
    low: "Empty",
    high: "Packed",
    emoji: ["🏜️", "👤", "👥", "🧑‍🤝‍🧑", "🐟"],
    captions: [
      "Empty — I'm alone.",
      "A few people about.",
      "Steady traffic.",
      "Busy, getting tight.",
      "Packed shoulder-to-shoulder.",
    ],
  },
  {
    key: "temp",
    label: "Temperature",
    question: "How does it feel?",
    glyph: "🌡️",
    hue: 250,
    low: "Cold",
    high: "Hot",
    emoji: ["🥶", "❄️", "🌡️", "🌶️", "🔥"],
    captions: [
      "Freezing.",
      "Cool — I'd want a layer.",
      "Just right.",
      "Warm — a bit much.",
      "Sweltering.",
    ],
  },
];

export const FLAGS = [
  { id: "step-free-ok",         label: "Step-free route is clear", glyph: "♿" },
  { id: "lift-broken",          label: "Lift is broken",           glyph: "🛗" },
  { id: "accessible-wc-locked", label: "Accessible WC is locked",  glyph: "🚻" },
  { id: "flickering-lights",    label: "Flickering lights",        glyph: "💡" },
  { id: "other",                label: "Something else",           glyph: "⚠️" },
];

export function toneSurface(hue: number): string {
  return `oklch(0.58 0.13 ${hue})`;
}
export function toneSoft(hue: number): string {
  return `oklch(0.94 0.04 ${hue})`;
}
export function toneDeep(hue: number): string {
  return `oklch(0.42 0.14 ${hue})`;
}