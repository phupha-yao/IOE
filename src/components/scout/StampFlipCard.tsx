import { useEffect, useId, useState } from "react";
import { X, RotateCw } from "lucide-react";
import { StampMark, STAMP_ART_BY_SLUG } from "./StampMark";
import { inspirationFor } from "@/lib/stamp-inspiration";
import { paper, swoop, haptic } from "@/lib/fun";

type Stamp = {
  slug: string;
  name: string;
  zone: string;
  accentHue: number;
  progress: number;
  unlocked: boolean;
  count?: number;
  lastStampedAt?: string | null;
  landmark?: boolean;
  explorer?: boolean;
  firstRater?: boolean;
  secretFind?: boolean;
  philatelist?: import("@/lib/stickers").PhilatelistTier | null;
  master?: { setName: string } | null;
};

type Props = {
  open: boolean;
  onClose: () => void;
  stamp: Stamp | null;
  /** When true, show only the magnified front (no flip, no details). */
  noFlip?: boolean;
  /** Max width of the stamp card in px. Defaults to 320. */
  maxWidth?: number;
};

function formatStampedAt(iso?: string | null): string {
  if (!iso) return "Not yet collected";
  const d = new Date(iso);
  return d.toLocaleString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function StampFlipCard({ open, onClose, stamp, noFlip = false, maxWidth = 320 }: Props) {
  const titleId = useId();
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFlipped(false);
    paper();
    haptic("tap");
    if (noFlip) return;
    const t = window.setTimeout(() => setFlipped(true), 550);
    const s = window.setTimeout(() => { swoop(); haptic("advance"); }, 540);
    return () => { window.clearTimeout(t); window.clearTimeout(s); };
  }, [open, stamp?.slug, noFlip]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (!noFlip && (e.key === " " || e.key === "Enter")) {
        e.preventDefault();
        setFlipped((f) => !f);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose, noFlip]);

  if (!open || !stamp) return null;

  const art = STAMP_ART_BY_SLUG[stamp.slug] ?? null;
  const inspiration = inspirationFor(art?.label);
  const when = formatStampedAt(stamp.lastStampedAt);
  const ratings = stamp.count ?? 0;

  const stampFront = (
    <StampMark
      name={stamp.name}
      zone={stamp.zone}
      slug={stamp.slug}
      hue={stamp.accentHue}
      progress={stamp.progress}
      ratingsPerStamp={1}
      unlocked={stamp.unlocked}
      size="fill"
      rotate={0}
      count={stamp.count}
      lastStampedAt={stamp.lastStampedAt ?? null}
      stickerFlags={{
        landmark: stamp.landmark,
        explorer: stamp.explorer,
        firstRater: stamp.firstRater,
        secretFind: stamp.secretFind,
        philatelist: stamp.philatelist,
        master: stamp.master,
      }}
    />
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-6 py-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <button
        type="button"
        aria-label="Close"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 bg-monk-ink/55"
        style={{ backdropFilter: "blur(2px)" }}
      />

      <button
        type="button"
        aria-label="Close stamp"
        onClick={onClose}
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full text-monk-paper"
        style={{
          background: "rgba(26,22,19,0.75)",
          border: "1.5px solid rgba(251,248,241,0.4)",
        }}
      >
        <X size={18} strokeWidth={2.5} aria-hidden />
      </button>

      {noFlip ? (
        <div
          id={titleId}
          className="anim-flip-enter relative w-full"
          style={{
            maxWidth,
            aspectRatio: "182 / 246",
            filter: "drop-shadow(6px 10px 18px rgba(0,0,0,0.45))",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
          aria-label={`${stamp.name} stamp`}
        >
          {stampFront}
        </div>
      ) : (
        <div
          className="anim-flip-enter relative w-full"
          style={{ maxWidth, aspectRatio: "182 / 246", perspective: 1600 }}
        >
          <button
            type="button"
            onClick={() => { swoop(); haptic("advance"); setFlipped((f) => !f); }}
            aria-label={flipped ? "Show stamp front" : "Show stamp details"}
            className="absolute inset-0 cursor-pointer"
            style={{
              background: "transparent",
              border: 0,
              padding: 0,
              transformStyle: "preserve-3d",
              transition: "transform 700ms cubic-bezier(.5,.05,.2,1)",
              transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
            }}
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                filter: "drop-shadow(6px 10px 18px rgba(0,0,0,0.45))",
              }}
            >
              {stampFront}
            </div>

            <div
              style={{
                position: "absolute",
                inset: 0,
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
                background: "var(--color-monk-paper, #fbf8f1)",
                border: "2px solid var(--riso-ink)",
                borderRadius: 6,
                boxShadow: "6px 10px 0 rgba(26,22,19,0.35)",
                padding: "20px 18px",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
                textAlign: "left",
                backgroundImage:
                  "radial-gradient(rgba(26,22,19,0.07) 0.6px, transparent 0.9px)",
                backgroundSize: "7px 7px",
              }}
            >
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  top: 10,
                  right: 12,
                  fontFamily: "Geist Mono, ui-monospace, monospace",
                  fontSize: 9,
                  fontWeight: 700,
                  letterSpacing: "0.14em",
                  color: "rgba(26,22,19,0.55)",
                }}
              >
                FIELD NOTE
              </div>

              <div
                id={titleId}
                style={{
                  fontFamily: "var(--font-display, ui-sans-serif)",
                  fontSize: 11,
                  fontWeight: 800,
                  letterSpacing: "0.16em",
                  textTransform: "uppercase",
                  color: "rgba(26,22,19,0.7)",
                }}
              >
                {stamp.zone}
              </div>
              <h2
                style={{
                  fontFamily: "var(--font-display, ui-sans-serif)",
                  fontSize: 22,
                  fontWeight: 900,
                  lineHeight: 1.1,
                  color: "var(--riso-ink)",
                  marginTop: 4,
                }}
              >
                {stamp.name}
              </h2>

              {art && (
                <div
                  style={{
                    marginTop: 10,
                    fontFamily: "var(--font-display, ui-sans-serif)",
                    fontSize: 12,
                    fontStyle: "italic",
                    color: "rgba(26,22,19,0.85)",
                  }}
                >
                  Artwork: {art.label}
                </div>
              )}

              <div
                style={{
                  marginTop: 14,
                  paddingTop: 12,
                  borderTop: "1px dashed rgba(26,22,19,0.35)",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                }}
              >
                <Row label="Earned">
                  {stamp.unlocked ? when : "Not yet collected"}
                </Row>
                {stamp.unlocked && (
                  <Row label="Times rated">{ratings || 1}</Row>
                )}
                {inspiration && (
                  <Row label="Inspired by">{inspiration}</Row>
                )}
              </div>

              <div
                style={{
                  marginTop: "auto",
                  paddingTop: 14,
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  fontFamily: "var(--font-display, ui-sans-serif)",
                  fontSize: 11,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.14em",
                  color: "rgba(26,22,19,0.6)",
                }}
              >
                <RotateCw size={12} strokeWidth={2.5} aria-hidden />
                Tap to flip
              </div>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div
        style={{
          fontFamily: "var(--font-display, ui-sans-serif)",
          fontSize: 10,
          fontWeight: 800,
          letterSpacing: "0.16em",
          textTransform: "uppercase",
          color: "rgba(26,22,19,0.6)",
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: 3,
          fontFamily: "var(--font-display, ui-sans-serif)",
          fontSize: 13,
          lineHeight: 1.35,
          color: "var(--riso-ink)",
          fontWeight: 500,
        }}
      >
        {children}
      </div>
    </div>
  );
}