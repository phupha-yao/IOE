import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { StampMark } from "./StampMark";
import { StampFlipCard } from "./StampFlipCard";
import { getSpaceRatingCount } from "@/lib/ratings.functions";
import { getDeviceId } from "@/lib/device-id";

type Props = {
  src: string | null;
  alt: string;
  zone: string;
  name: string;
  hue: number;
  showBadge?: boolean;
  slug?: string;
};

export function CornerPhoto({ src, alt, zone, name, hue, showBadge = true, slug }: Props) {
  const [open, setOpen] = useState(false);
  const [deviceId, setDeviceId] = useState<string | null>(null);
  useEffect(() => { setDeviceId(getDeviceId()); }, []);
  const countQ = useQuery({
    queryKey: ["space-count", slug, deviceId],
    queryFn: () => getSpaceRatingCount({ data: { spaceSlug: slug!, deviceId: deviceId! } }),
    enabled: !!slug && !!deviceId,
  });
  const earned = (countQ.data?.count ?? 0) >= 1;
  return (
    <figure
      className="riso-card-lg relative mx-auto w-full overflow-hidden"
      style={{
        background: `oklch(0.94 0.04 ${hue})`,
        transform: "rotate(-0.6deg)",
      }}
    >
      <div className="relative aspect-[4/3] w-full">
        {src ? (
          <img
            src={src}
            alt={alt}
            width={1024}
            height={768}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ filter: "saturate(0.85) contrast(1.02)" }}
          />
        ) : (
          <div
            className="absolute inset-0 grid place-items-center font-display text-[14px] uppercase tracking-widest text-monk-ink/75"
          >
            No photo yet
          </div>
        )}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(rgba(26,22,19,0.10) 0.6px, transparent 0.8px)",
            backgroundSize: "4px 4px",
            mixBlendMode: "multiply",
          }}
        />
        {slug && earned && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={`View ${name} stamp`}
            className="absolute right-2 top-2 rounded-sm focus-visible:outline-2 focus-visible:outline-solid focus-visible:[outline-color:var(--riso-ink)] focus-visible:outline-offset-2"
            style={{
              width: 44,
              height: 60,
              padding: 0,
              background: "transparent",
              border: 0,
              cursor: "pointer",
              filter: "drop-shadow(2px 3px 4px rgba(0,0,0,0.35))",
            }}
          >
            <StampMark
              name={name}
              zone={zone}
              slug={slug}
              hue={hue}
              progress={1}
              ratingsPerStamp={1}
              unlocked
              size="fill"
              rotate={-3}
            />
          </button>
        )}
      </div>
      <figcaption className="flex items-baseline justify-between gap-3 px-4 py-3">
        <div className="min-w-0">
          <div className="truncate text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
            {zone}
          </div>
          <div className="truncate font-display text-[18px] font-extrabold leading-tight text-monk-ink">
            {name}
          </div>
        </div>
        {showBadge && (
          <span
            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-monk-ink"
            style={{ border: "1.5px solid var(--riso-ink)" }}
          >
            this space
          </span>
        )}
      </figcaption>
      {slug && earned && (
        <StampFlipCard
          open={open}
          onClose={() => setOpen(false)}
          noFlip
          maxWidth={220}
          stamp={{
            slug,
            name,
            zone,
            accentHue: hue,
            progress: 1,
            unlocked: true,
            count: countQ.data?.count ?? 1,
          }}
        />
      )}
    </figure>
  );
}