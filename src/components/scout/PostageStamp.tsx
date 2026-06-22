import frameImg from "@/assets/stamps/frame.png";
import { useEffect, useRef, useState } from "react";
import { rarityFor } from "@/lib/rarity";
import { computeStickers, type StickerFlags } from "@/lib/stickers";
import { StampSticker } from "./StampSticker";

import type { Rarity } from "@/lib/rarity";
function rarityRibbonColor(r: Rarity): string {
  switch (r) {
    case "legendary": return "var(--riso-bubblegum, #d94a8c)";
    case "rare": return "var(--riso-sky, #6aa9d6)";
    case "uncommon": return "var(--riso-lime, #c7d96a)";
    default: return "transparent";
  }
}

type Props = {
  name: string;
  code: string;
  hue: number;
  collected?: boolean;
  points?: number;
  size?: number;
  rotate?: number;
  image?: string;
  themeLabel?: string;
  index?: number;
  fill?: boolean;
  zone?: string;
  count?: number;
  lastStampedAt?: string | null;
  stickerFlags?: StickerFlags;
};

export function PostageStamp({
  name,
  collected = true,
  points = 10,
  size = 110,
  rotate = -4,
  image,
  index,
  fill = false,
  zone,
  count = 0,
  lastStampedAt,
  stickerFlags,
}: Props) {
  const edge = "var(--color-monk-ink)";
  const ASPECT = 246 / 182;
  const w = size;
  const h = size * ASPECT;
  // Inner art window as % of frame, matched to the inner border in the PNG
  const inner = { left: "13.5%", top: "10%", width: "73%", height: "80%" };

  // One-shot pop when the slot becomes collected. Skipped on first paint if
  // already collected so it does not replay on every route mount.
  const prevCollected = useRef<boolean | null>(null);
  const [popKey, setPopKey] = useState(0);
  useEffect(() => {
    if (prevCollected.current === false && collected) {
      setPopKey((k) => k + 1);
    }
    prevCollected.current = collected;
  }, [collected]);

  const rarity = rarityFor(count);
  const ribbon = rarityRibbonColor(rarity);
  const stickers = stickerFlags ? computeStickers(stickerFlags) : [];
  const stampedDate = lastStampedAt
    ? new Date(lastStampedAt).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "2-digit",
      }).toUpperCase()
    : null;

  return (
    <div
      key={popKey || undefined}
      className={popKey > 0 ? "anim-stamp-pop" : ""}
      style={{
        width: fill ? "100%" : w,
        height: fill ? "auto" : h,
        maxHeight: fill ? "100%" : undefined,
        aspectRatio: fill ? "182 / 246" : undefined,
        position: "relative",
        display: fill ? "block" : "inline-block",
        transform: `rotate(${rotate}deg)`,
        filter: "drop-shadow(3px 4px 0 rgba(26,22,19,0.22))",
        ["--pop-rot" as string]: `${rotate}deg`,
      }}
      aria-label={`${name} stamp${collected ? "" : ", not yet collected"}`}
    >
      {/* Ink-bleed splotch behind the stamp on collect */}
      {collected && popKey > 0 && (
        <span
          key={`bleed-${popKey}`}
          aria-hidden
          className="anim-ink-bleed"
          style={{
            position: "absolute",
            left: "50%",
            top: "55%",
            width: "78%",
            height: "62%",
            transform: "translate(-50%, -50%)",
            background:
              "radial-gradient(ellipse at center, rgba(26,22,19,0.75) 0%, rgba(26,22,19,0.18) 45%, transparent 70%)",
            mixBlendMode: "multiply",
            pointerEvents: "none",
            borderRadius: "40%",
          }}
        />
      )}
      {/* Rarity ribbon across the top of the inner art */}
      {collected && rarity !== "common" && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            left: "13.5%",
            top: "10%",
            width: "73%",
            height: rarity === "rare" ? 6 : 3,
            background: ribbon,
            borderTop: rarity === "rare" ? `1px solid ${edge}` : undefined,
            borderBottom: `1px solid ${edge}`,
            opacity: 0.85,
            mixBlendMode: "multiply",
          }}
        />
      )}
      {/* Wax seal for legendary */}
      {collected && rarity === "legendary" && (
        <span
          aria-hidden
          style={{
            position: "absolute",
            right: "12%",
            bottom: "22%",
            width: Math.max(10, size * 0.13),
            height: Math.max(10, size * 0.13),
            borderRadius: "50%",
            background: "radial-gradient(circle at 35% 35%, #c43e5e, #7a1f33)",
            boxShadow: "inset 0 -1px 2px rgba(0,0,0,0.35)",
          }}
        />
      )}
      <img
        src={frameImg}
        alt=""
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          display: "block",
          pointerEvents: "none",
        }}
      />
      {image && (
        <div
          style={{
            position: "absolute",
            left: inner.left,
            top: inner.top,
            width: inner.width,
            height: inner.height,
            overflow: "hidden",
            background: "#f1ead3",
          }}
        >
          <img
            src={image}
            alt=""
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              display: "block",
              filter: collected ? "none" : "grayscale(0.85) saturate(0.25) opacity(0.55)",
            }}
          />
        </div>
      )}
      {typeof index === "number" && (
        <span
          style={{
            position: "absolute",
            left: "17%",
            top: "12%",
            fontFamily: "var(--font-sans)",
            fontWeight: 700,
            fontSize: Math.max(7, size * 0.07),
            color: edge,
            letterSpacing: "0.04em",
          }}
        >
          {String(index).padStart(2, "0")}
        </span>
      )}
      <span
        style={{
          position: "absolute",
          right: "17%",
          top: "12%",
          fontFamily: "var(--font-sans)",
          fontWeight: 700,
          fontSize: Math.max(6, size * 0.055),
          color: edge,
          opacity: 1,
          letterSpacing: "0.04em",
        }}
      >
        +{points}
      </span>
      {/* Postmark: circular ring with date + zone, only on collected stamps */}
      {collected && stampedDate && (
        <div
          aria-hidden
          style={{
            position: "absolute",
            left: "50%",
            bottom: "14%",
            transform: "translateX(-50%) rotate(-6deg)",
            width: Math.max(46, size * 0.52),
            height: Math.max(46, size * 0.52),
            borderRadius: "50%",
            border: `1px solid ${edge}`,
          opacity: 0.38,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "var(--font-sans)",
            color: edge,
            mixBlendMode: "multiply",
            pointerEvents: "none",
          }}
        >
          <span style={{ fontSize: Math.max(6, size * 0.06), fontWeight: 500, letterSpacing: "0.06em" }}>
            {stampedDate}
          </span>
          {zone && (
            <span style={{ fontSize: Math.max(5, size * 0.05), opacity: 0.85, letterSpacing: "0.08em" }}>
              {zone}
            </span>
          )}
        </div>
      )}
      {/* Stickers slapped onto the stamp. Up to 2 visible in opposite corners. */}
      {collected && stickers.length > 0 && (
        <>
          {stickers.slice(0, 2).map((s, i) => {
            const stickerSize = Math.max(42, size * 0.46);
            const pos: React.CSSProperties =
              i === 0
                ? { position: "absolute", top: "8%", right: "6%", zIndex: 4 }
                : { position: "absolute", bottom: "10%", left: "6%", zIndex: 4 };
            const rot = i === 0 ? -10 : 8;
            const peel = i === 0 ? 35 : 215;
            return (
              <div key={s.key} style={pos}>
                <StampSticker
                  sticker={s}
                  size={stickerSize}
                  rotate={rot}
                  peelDirection={peel}
                />
              </div>
            );
          })}
        </>
      )}
      {!collected && (
        <div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
          {/* Halftone dot texture over the unstamped area */}
          <div
            style={{
              position: "absolute",
              left: "13.5%",
              top: "10%",
              width: "73%",
              height: "80%",
              backgroundImage:
                "radial-gradient(rgba(26,22,19,0.35) 0.6px, transparent 0.9px)",
              backgroundSize: "10px 10px",
              backgroundPosition: "0 0",
              opacity: 0.18,
              mixBlendMode: "multiply",
              maskImage:
                "radial-gradient(ellipse at center, black 55%, transparent 95%)",
              WebkitMaskImage:
                "radial-gradient(ellipse at center, black 55%, transparent 95%)",
            }}
          />
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <span
            style={{
              fontFamily: "var(--font-sans)",
              fontSize: Math.max(7, size * 0.075),
              color: "var(--color-monk-ink)",
              background: "var(--color-monk-paper)",
              padding: "3px 7px",
              border: "1px dashed var(--color-monk-ink)",
              letterSpacing: "0.08em",
              fontWeight: 600,
            }}
          >
            UNSTAMPED
          </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function deriveCode(zone: string): string {
  return zone.toUpperCase();
}
