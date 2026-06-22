import StickerPeel from "./StickerPeel";
import type { Sticker } from "@/lib/stickers";

type Props = {
  sticker: Sticker;
  size?: number;
  rotate?: number;
  peelDirection?: number; // accepted for API compat, currently unused
  className?: string;
  style?: React.CSSProperties;
  slap?: boolean;
};

// Sticker with a tiny resting flap that peels fully on hover/tap.
// Lighting is intentionally off, drop shadow only.
export function StampSticker({
  sticker,
  size = 72,
  rotate = -6,
  peelDirection = 45,
  className = "",
  style,
  slap = false,
}: Props) {
  return (
    <div
      className={className}
      style={{ width: size, display: "inline-block", ...style }}
      aria-label={`${sticker.name} sticker`}
    >
      <StickerPeel
        imageSrc={sticker.icon}
        alt={sticker.name}
        width={size}
        rotate={rotate}
        peelDirection={peelDirection}
        peelBackRestPct={6}
        peelBackHoverPct={40}
        peelBackActivePct={70}
        shadowIntensity={0.4}
        lightingIntensity={0}
        slap={slap}
      />
    </div>
  );
}