// Short notes about the artwork that inspired each postage-stamp design.
// Keyed by the artwork label used in StampMark's STAMP_ART_BY_SLUG.
// Keep each note to one or two sentences, written for a curious visitor.

export const STAMP_INSPIRATION: Record<string, string> = {
  "Orchard Fruit": "After a Meiji-era Japanese fruit-crate label, all flat colour and confident outlines.",
  "Desk Lamp": "A nod to the green banker's lamps that once lit every reading room.",
  "London Leaf": "Drawn from a London plane tree leaf, the unofficial emblem of the city's squares.",
  "Wild Chervil": "Borrowed from a Victorian botanical plate of cow parsley along a hedgerow.",
  "Hippo Sun": "Inspired by mid-century children's book endpapers, warm and unhurried.",
  "Jungle Boardwalk": "Echoes Henri Rousseau's dreamlike jungles, foliage stacked into a stage set.",
  "Pearl Headphones": "Vermeer's pearl earring reimagined for the quiet-listening generation.",
  "Desert Figure": "A traveller in profile, lifted from a 1930s travel-poster aesthetic.",
  "Aomori Apples": "From the famous Aomori apple-region prefectural posters of post-war Japan.",
  "Candle and Books": "A still-life motif borrowed from monastic manuscript marginalia.",
  "World Globe": "After antique terrestrial globes etched for grand-tour libraries.",
  "Kyoto Candle": "Inspired by Kyoto's machiya lantern boxes seen along narrow alleys at dusk.",
  "Bullet Train": "A tribute to the Shinkansen, drawn in the flat poster style of Japan Railways.",
  "Blue Conch": "A natural-history conch study recast as a cobalt riso print, its spiral set against crisp modern geometry.",
  "Young Reader": "After a Cassatt-style portrait of a child absorbed in a book.",
  "The Geographer": "From Vermeer's painting of the same name, dividers in hand over an unrolled chart.",
  "Blue Jellyfish": "Inspired by nineteenth-century natural-history plates, rendered in luminous cyanotype blue as if drifting through a midnight sea.",
  "Saint Catherine": "After Artemisia Gentileschi's self-portrait as Saint Catherine of Alexandria, palm of martyrdom in hand, leaning on her spiked wheel.",
  "Magazine and Manga": "A nod to Tokyo kiosks where weekly manga sits beside design quarterlies.",
  "Macintosh Computer": "The 1984 Macintosh in profile, the friendly machine that made computing feel personal.",
  "Paris in the Rain": "A poster-style reimagining of Renoir's The Umbrellas, gathering a rain-soaked Paris crowd beneath a rhythm of deep blue canopies.",
  "Sunflower and Durian": "An unlikely pairing borrowed from Southeast-Asian market produce labels.",
  "Stamp Collection": "A loving wink at the philatelist's loupe and tweezers tradition.",
  "Mount Fuji": "After Hokusai's Thirty-six Views, the mountain glimpsed past everyday life.",
  "Girl with Fruit": "Inspired by a Frida Kahlo portrait, fruit held like an offering.",
  "School of Athens": "A miniature of Raphael's fresco, philosophers gathered under a vaulted sky.",
  "Aso Rock": "After a travel-poster view of Nigeria's Aso Rock, a pale moon resting on the monolith at dusk.",
  "Reef Fish": "Borrowed from a vintage Japanese woodblock study of a chromis shoal drifting through deep blue water.",
  "Blue Dice": "A riso-print homage to mid-century board-game packaging, geometry and chance in cobalt and bone.",
};

export function inspirationFor(label?: string | null): string | null {
  if (!label) return null;
  return STAMP_INSPIRATION[label] ?? null;
}