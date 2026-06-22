/**
 * Per-space "kind" — drives the extra question step in RatingShell.
 * Answers ride along in the existing `ratings.flags` text[] column
 * with prefixed keys like `group:chatter-welcome`, `toilet:no-paper`.
 */

export type KindId =
  | "pod-accessible"
  | "pod-group"
  | "group"
  | "height-adjustable"
  | "single-comfort"
  | "toilet"
  | "toilet-accessible";

export type Chip = { flag: string; label: string; glyph: string };

export type KindQuestion = {
  title: string;
  subtitle?: string;
  chips: Chip[];
};

export const SPACE_KIND: Record<string, KindId> = {
  // Level 4
  "pod-a": "pod-accessible",
  "pod-b": "pod-group",
  "pod-c": "pod-group",
  "pod-d": "pod-group",
  "group-study-round-tables": "group",
  "group-study-window": "group",
  "group-study-room-1": "group",
  "group-study-room-2": "group",
  "group-booth-1": "group",
  "group-booth-2": "group",
  "group-booth-3": "group",
  "height-adjustable-pc-desk-221": "height-adjustable",
  "height-adjustable-pc-desk-222": "height-adjustable",
  "height-adjustable-pc-desk-223": "height-adjustable",
  "single-adjustable-pc-desk-4": "height-adjustable",
  "single-adjustable-pc-desk-5": "height-adjustable",
  "single-adjustable-desk-1": "height-adjustable",
  "single-adjustable-desk-2": "height-adjustable",
  "single-adjustable-desk-3": "height-adjustable",
  "single-adjustable-desk-4": "height-adjustable",
  "single-study-desks-l4": "single-comfort",
  // Level 3
  "group-pod-e": "group",
  "group-pod-f": "group",
  "group-pod-g": "group",
  "single-study-desks-l3": "single-comfort",
  "single-study-desks-pc-l3": "single-comfort",
  "toilets-l3": "toilet",
  "accessible-toilets-l3": "toilet-accessible",
  // Level 5
  "single-study-desks-l5": "single-comfort",
  "single-booth-1": "single-comfort",
  "single-booth-2": "single-comfort",
  "single-adjustable-pc-desks-l5": "height-adjustable",
};

const TOILET_CHIPS: Chip[] = [
  { flag: "toilet:clean", label: "Clean", glyph: "✨" },
  { flag: "toilet:dirty", label: "Dirty", glyph: "🧻" },
  { flag: "toilet:no-paper", label: "No paper", glyph: "🚫" },
  { flag: "toilet:no-soap", label: "No soap", glyph: "🧼" },
  { flag: "toilet:smelly", label: "Smelly", glyph: "👃" },
  { flag: "toilet:broken-cubicle", label: "Broken cubicle", glyph: "🔧" },
  { flag: "toilet:queue", label: "Queue", glyph: "🚶" },
];

const KIND_QUESTIONS_BASE: Record<KindId, KindQuestion> = {
  "pod-accessible": {
    title: "Wheelchair access right now?",
    subtitle: "This pod is meant to be step-free. What's the reality today?",
    chips: [
      { flag: "access:clear", label: "Clear route", glyph: "♿" },
      { flag: "access:blocked-by-furniture", label: "Blocked by furniture", glyph: "🪑" },
      { flag: "access:lift-broken", label: "Lift broken", glyph: "🛗" },
      { flag: "access:door-jammed", label: "Door jammed", glyph: "🚪" },
    ],
  },
  "pod-group": {
    title: "Group-work vibe?",
    subtitle: "Tap anything that fits — leave blank if it's just fine.",
    chips: [
      { flag: "group:chatter-welcome", label: "Chatter welcome", glyph: "💬" },
      { flag: "group:too-quiet-for-talking", label: "Too quiet to talk", glyph: "🤫" },
      { flag: "group:booked-out", label: "Booked out", glyph: "📅" },
    ],
  },
  group: {
    title: "Group-work vibe?",
    subtitle: "Tap anything that fits — leave blank if it's just fine.",
    chips: [
      { flag: "group:chatter-welcome", label: "Chatter welcome", glyph: "💬" },
      { flag: "group:too-quiet-for-talking", label: "Too quiet to talk", glyph: "🤫" },
      { flag: "group:booked-out", label: "Booked out", glyph: "📅" },
    ],
  },
  "height-adjustable": {
    title: "Desk check",
    subtitle: "Sit/stand mechanism + the state of the surface.",
    chips: [
      { flag: "height:works-smooth", label: "Adjusts smoothly", glyph: "↕️" },
      { flag: "height:stuck", label: "Stuck", glyph: "🧱" },
      { flag: "height:noisy", label: "Noisy motor", glyph: "🔊" },
      { flag: "desk:clean", label: "Clean", glyph: "✨" },
      { flag: "desk:sticky", label: "Sticky", glyph: "🫠" },
      { flag: "desk:cluttered", label: "Cluttered", glyph: "🗂️" },
    ],
  },
  "single-comfort": {
    title: "Comfortable to settle in?",
    subtitle: "Could you happily sit here for an hour?",
    chips: [
      { flag: "comfort:good", label: "Comfy", glyph: "🪑" },
      { flag: "comfort:chair-bad", label: "Bad chair", glyph: "😣" },
      { flag: "comfort:cramped", label: "Cramped", glyph: "📏" },
      { flag: "comfort:draughty", label: "Draughty", glyph: "🌬️" },
      { flag: "comfort:near-walkway", label: "On a walkway", glyph: "🚶" },
    ],
  },
  toilet: {
    title: "State of the toilets",
    subtitle: "Tap anything that needs flagging.",
    chips: TOILET_CHIPS,
  },
  "toilet-accessible": {
    title: "Accessible toilet — what's it like?",
    subtitle: "Toilet state plus the accessible cubicle itself.",
    chips: [
      ...TOILET_CHIPS,
      { flag: "access-wc:usable", label: "Accessible WC usable", glyph: "♿" },
      { flag: "access-wc:locked", label: "Accessible WC locked", glyph: "🔒" },
      { flag: "access-wc:storage", label: "Used as storage", glyph: "📦" },
    ],
  },
};

// PC-desk variants get an extra "PC works?" chip.
const PC_DESK_SLUGS = new Set([
  "height-adjustable-pc-desk-221",
  "height-adjustable-pc-desk-222",
  "height-adjustable-pc-desk-223",
  "single-adjustable-pc-desk-4",
  "single-adjustable-pc-desk-5",
  "single-adjustable-pc-desks-l5",
  "single-study-desks-pc-l3",
]);

// Rooms / round tables get whiteboard + screen chips.
const AV_GROUP_SLUGS = new Set([
  "group-study-room-1",
  "group-study-room-2",
  "group-study-round-tables",
]);

export function getKindForSlug(slug: string): KindId | null {
  return SPACE_KIND[slug] ?? null;
}

export function getKindQuestion(slug: string): KindQuestion | null {
  const kind = getKindForSlug(slug);
  if (!kind) return null;
  const base = KIND_QUESTIONS_BASE[kind];
  const extra: Chip[] = [];
  if (kind === "height-adjustable" && PC_DESK_SLUGS.has(slug)) {
    extra.push({ flag: "pc:works", label: "PC works", glyph: "🖥️" });
    extra.push({ flag: "pc:broken", label: "PC broken", glyph: "💥" });
  }
  if ((kind === "group" || kind === "pod-group") && AV_GROUP_SLUGS.has(slug)) {
    extra.push({ flag: "group:whiteboard-usable", label: "Whiteboard usable", glyph: "🖌️" });
    extra.push({ flag: "group:screen-works", label: "Screen works", glyph: "📺" });
  }
  if (extra.length === 0) return base;
  return { ...base, chips: [...base.chips, ...extra] };
}