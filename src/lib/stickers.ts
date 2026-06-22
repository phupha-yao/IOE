import landmarkAsset from "@/assets/stickers/landmark.png.asset.json";
import explorerAsset from "@/assets/stickers/explorer.png.asset.json";
import masterAsset from "@/assets/stickers/master.png.asset.json";
import firstRaterAsset from "@/assets/stickers/first-rater.png.asset.json";
import philatelistAsset from "@/assets/stickers/philatelist.png.asset.json";
import secretAsset from "@/assets/stickers/secret.png.asset.json";

export type StickerKey =
  | "landmark"
  | "explorer"
  | "first-rater"
  | "secret-find"
  | "philatelist"
  | "master";

export type Sticker = {
  key: StickerKey;
  name: string;
  icon: string;
  why: string;
};

export const STICKER_CATALOG: Record<StickerKey, Sticker> = {
  landmark: {
    key: "landmark",
    name: "Landmark",
    icon: landmarkAsset.url,
    why: "You rated an iconic, landmark spot in the library.",
  },
  explorer: {
    key: "explorer",
    name: "Explorer",
    icon: explorerAsset.url,
    why: "You were among the first ten people to rate this spot.",
  },
  "first-rater": {
    key: "first-rater",
    name: "First Rater",
    icon: firstRaterAsset.url,
    why: "You were the very first person to leave your mark here.",
  },
  "secret-find": {
    key: "secret-find",
    name: "Secret Find",
    icon: secretAsset.url,
    why: "You uncovered a hidden, out of the way corner.",
  },
  philatelist: {
    key: "philatelist",
    name: "Philatelist",
    icon: philatelistAsset.url,
    why: "Dedicated collector. You've reached a stamp milestone.",
  },
  master: {
    key: "master",
    name: "Master Collection",
    icon: masterAsset.url,
    why: "You collected every stamp in a curated set.",
  },
};

// Curated sets (easy to extend later).
export const LANDMARK_SLUGS = new Set<string>([
  "pod-a",
  "group-pod-g",
  "single-booth-1",
]);

export const SECRET_SLUGS = new Set<string>([
  "single-adjustable-desk-3",
  "height-adjustable-pc-desk-223",
]);

export const PHILATELIST_TIERS = [5, 10, 20, 40] as const;
export type PhilatelistTier = (typeof PHILATELIST_TIERS)[number];

export type MasterSetKey = "all-pods" | "all-group-pods" | "all-booths";

export const MASTER_SETS: { key: MasterSetKey; name: string; slugs: string[] }[] = [
  {
    key: "all-pods",
    name: "All Pods",
    slugs: ["pod-a", "pod-b", "pod-c", "pod-d"],
  },
  {
    key: "all-group-pods",
    name: "All Group Pods",
    slugs: ["group-pod-e", "group-pod-f", "group-pod-g"],
  },
  {
    key: "all-booths",
    name: "All Booths",
    slugs: ["group-booth-1", "group-booth-2", "group-booth-3", "single-booth-1", "single-booth-2"],
  },
];

export type StickerFlags = {
  landmark?: boolean;
  explorer?: boolean;
  firstRater?: boolean;
  secretFind?: boolean;
  philatelist?: PhilatelistTier | null;
  master?: { setName: string } | null;
};

// Per stamp stickers (in priority order, used when limiting to N visible).
export function computeStickers(input: StickerFlags): Sticker[] {
  const out: Sticker[] = [];
  if (input.firstRater) out.push(STICKER_CATALOG["first-rater"]);
  if (input.landmark) out.push(STICKER_CATALOG.landmark);
  if (input.secretFind) out.push(STICKER_CATALOG["secret-find"]);
  if (input.explorer && !input.firstRater) out.push(STICKER_CATALOG.explorer);
  if (input.philatelist) {
    out.push({
      ...STICKER_CATALOG.philatelist,
      why: philatelistWhy(input.philatelist),
    });
  }
  if (input.master) {
    out.push({
      ...STICKER_CATALOG.master,
      why: masterWhy(input.master.setName),
    });
  }
  return out;
}

export function philatelistTierFor(totalUnlocked: number): PhilatelistTier | null {
  let reached: PhilatelistTier | null = null;
  for (const t of PHILATELIST_TIERS) {
    if (totalUnlocked >= t) reached = t;
  }
  return reached;
}

export function philatelistWhy(tier: PhilatelistTier): string {
  return `You've collected ${tier} stamps. A dedicated philatelist.`;
}

export function masterWhy(setName: string): string {
  return `You collected every stamp in "${setName}".`;
}