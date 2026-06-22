import { PostageStamp, deriveCode } from "./PostageStamp";
import aomoriAsset from "@/assets/stamps/aomori.png.asset.json";
import blueConchAsset from "@/assets/stamps/blue-conch.png.asset.json";
import blueJellyfishAsset from "@/assets/stamps/blue-jellyfish-corrected.png.asset.json";
import bulletTrainAsset from "@/assets/stamps/bullet-train.png.asset.json";
import deskLampAsset from "@/assets/stamps/desk-lamp.png.asset.json";
import desertFigureAsset from "@/assets/stamps/desert-figure.png.asset.json";
import kyotoAsset from "@/assets/stamps/kyoto.png.asset.json";
import hippoSunAsset from "@/assets/stamps/hippo-sun.png.asset.json";
import jungleBoardwalkAsset from "@/assets/stamps/jungle-boardwalk.png.asset.json";
import londonLeafAsset from "@/assets/stamps/london-leaf.png.asset.json";
import macintoshComputerAsset from "@/assets/stamps/macintosh-computer.png.asset.json";
import magazineMangaAsset from "@/assets/stamps/magazine-manga.png.asset.json";
import orchardFruitAsset from "@/assets/stamps/orchard-fruit.png.asset.json";
import pearlHeadphonesAsset from "@/assets/stamps/pearl-headphones.png.asset.json";
import parisRainAsset from "@/assets/stamps/paris-rain.png.asset.json";
import wildChervilAsset from "@/assets/stamps/wild-chervil.png.asset.json";
import worldGlobeAsset from "@/assets/stamps/world-globe.png.asset.json";
import readerAsset from "@/assets/stamps/reader.png.asset.json";
import geographerAsset from "@/assets/stamps/geographer.png.asset.json";
import candleBooksAsset from "@/assets/stamps/candle-books.png.asset.json";
import saintWheelAsset from "@/assets/stamps/saint-wheel.png.asset.json";
import stampCollectionAsset from "@/assets/stamps/stamp-collection.png.asset.json";
import sunflowerDurianAsset from "@/assets/stamps/sunflower-durian.png.asset.json";
import mountFujiAsset from "@/assets/stamps/mount-fuji.png.asset.json";
import girlFruitAsset from "@/assets/stamps/girl-fruit.png.asset.json";
import schoolAthensAsset from "@/assets/stamps/school-athens.png.asset.json";
import asoRockAsset from "@/assets/stamps/aso-rock.png.asset.json";
import fishSchoolAsset from "@/assets/stamps/fish-school-corrected.png.asset.json";
import blueDiceAsset from "@/assets/stamps/blue-dice.png.asset.json";

// Each artwork is bound to exactly one space slug. Spaces not listed here
// render an empty frame (no artwork), which is intentional.
export const STAMP_ART_BY_SLUG: Record<string, { image: string; label: string }> = {
  "pod-a": { image: orchardFruitAsset.url, label: "Orchard Fruit" },
  "pod-b": { image: deskLampAsset.url, label: "Desk Lamp" },
  "pod-c": { image: londonLeafAsset.url, label: "London Leaf" },
  "pod-d": { image: wildChervilAsset.url, label: "Wild Chervil" },
  "group-study-round-tables": { image: hippoSunAsset.url, label: "Hippo Sun" },
  "group-study-window": { image: jungleBoardwalkAsset.url, label: "Jungle Boardwalk" },
  "group-study-room-1": { image: pearlHeadphonesAsset.url, label: "Pearl Headphones" },
  "group-study-room-2": { image: desertFigureAsset.url, label: "Desert Figure" },
  "group-booth-1": { image: aomoriAsset.url, label: "Aomori Apples" },
  "group-booth-2": { image: candleBooksAsset.url, label: "Candle and Books" },
  "group-booth-3": { image: worldGlobeAsset.url, label: "World Globe" },
  "height-adjustable-pc-desk-221": { image: kyotoAsset.url, label: "Kyoto Candle" },
  "height-adjustable-pc-desk-222": { image: bulletTrainAsset.url, label: "Bullet Train" },
  "height-adjustable-pc-desk-223": { image: blueConchAsset.url, label: "Blue Conch" },
  "single-study-desks-l4": { image: readerAsset.url, label: "Young Reader" },
  "group-pod-e": { image: geographerAsset.url, label: "The Geographer" },
  "group-pod-f": { image: blueJellyfishAsset.url, label: "Blue Jellyfish" },
  "group-pod-g": { image: saintWheelAsset.url, label: "Saint Catherine" },
  "single-study-desks-l3": { image: magazineMangaAsset.url, label: "Magazine and Manga" },
  "single-study-desks-pc-l3": { image: macintoshComputerAsset.url, label: "Macintosh Computer" },
  "single-booth-1": { image: asoRockAsset.url, label: "Aso Rock" },
  "single-booth-2": { image: parisRainAsset.url, label: "Paris in the Rain" },
  "single-study-desks-l5": { image: sunflowerDurianAsset.url, label: "Sunflower and Durian" },
  "single-adjustable-pc-desks-l5": { image: stampCollectionAsset.url, label: "Stamp Collection" },
  "single-adjustable-pc-desk-4": { image: mountFujiAsset.url, label: "Mount Fuji" },
  "single-adjustable-pc-desk-5": { image: schoolAthensAsset.url, label: "School of Athens" },
  "single-adjustable-desk-1": { image: girlFruitAsset.url, label: "Girl with Fruit" },
  "single-adjustable-desk-2": { image: fishSchoolAsset.url, label: "Reef Fish" },
  "single-adjustable-desk-3": { image: blueDiceAsset.url, label: "Blue Dice" },
  "single-adjustable-desk-4": { image: girlFruitAsset.url, label: "Girl with Fruit" },
};

type Props = {
  name: string;
  zone: string;
  slug?: string;
  hue: number;
  progress: number;
  ratingsPerStamp: number;
  unlocked: boolean;
  points?: number;
  size?: "sm" | "md" | "lg" | "fill";
  animate?: boolean;
  rotate?: number;
  index?: number;
  count?: number;
  lastStampedAt?: string | null;
  stickerFlags?: import("@/lib/stickers").StickerFlags;
};

const SIZE_PX = { sm: 84, md: 120, lg: 240 } as const;

export function StampMark({
  name, zone, slug, hue, unlocked,
  points = 10,
  size = "md", animate = false, rotate = -4, index,
  count, lastStampedAt, stickerFlags,
}: Props) {
  const theme = (slug && STAMP_ART_BY_SLUG[slug]) || null;
  const fill = size === "fill";
  return (
    <div
      className={animate ? "anim-stamp-slam" : ""}
      style={fill ? { width: "100%", height: "100%" } : { display: "inline-block" }}
    >
      <PostageStamp
        name={name}
        code={deriveCode(zone)}
        hue={hue}
        collected={unlocked}
        points={points}
        size={fill ? 110 : SIZE_PX[size as "sm" | "md" | "lg"]}
        fill={fill}
        rotate={animate ? 0 : rotate}
        image={theme?.image}
        themeLabel={theme?.label}
        index={index}
        count={count}
        lastStampedAt={lastStampedAt}
        stickerFlags={stickerFlags}
        zone={zone}
      />
    </div>
  );
}