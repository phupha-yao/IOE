export type Rarity = "common" | "uncommon" | "rare" | "legendary";

export function rarityFor(count: number): Rarity {
  if (count >= 12) return "legendary";
  if (count >= 6) return "rare";
  if (count >= 3) return "uncommon";
  return "common";
}

export function rarityLabel(r: Rarity): string {
  return r.charAt(0).toUpperCase() + r.slice(1);
}

export function nextRarityAt(count: number): number | null {
  if (count < 3) return 3;
  if (count < 6) return 6;
  if (count < 12) return 12;
  return null;
}