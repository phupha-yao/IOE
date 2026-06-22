import { useEffect, useRef, useState } from "react";
import { StampMark } from "./StampMark";
import { StampSheet } from "./StampSheet";
import { StampFlipCard } from "./StampFlipCard";
import { haptic, paper } from "@/lib/fun";
import type { PhilatelistTier } from "@/lib/stickers";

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
  philatelist?: PhilatelistTier | null;
  master?: { setName: string } | null;
};

const PAGE_SIZE = 6;

const INK = "var(--riso-ink, #2a1f15)";
// Very light warm off-white, barely cream
const PAPER = "#fbf8f1";
const PAPER_EDGE = "#f1ede2";
const PAPER_DEEP = "#e6e0cf";

function CornerTicks() {
  const arms: React.CSSProperties[] = [
    { top: 0, left: 0, borderTop: `1px solid ${INK}`, borderLeft: `1px solid ${INK}` },
    { top: 0, right: 0, borderTop: `1px solid ${INK}`, borderRight: `1px solid ${INK}` },
    { bottom: 0, left: 0, borderBottom: `1px solid ${INK}`, borderLeft: `1px solid ${INK}` },
    { bottom: 0, right: 0, borderBottom: `1px solid ${INK}`, borderRight: `1px solid ${INK}` },
  ];
  return (
    <>
      {arms.map((s, i) => (
        <span
          key={i}
          aria-hidden
          style={{
            position: "absolute",
            width: 9,
            height: 9,
            opacity: 0.55,
            ...s,
          }}
        />
      ))}
    </>
  );
}

type PassportBookProps = {
  stamps: Stamp[];
};

export function PassportBook({
  stamps,
}: PassportBookProps) {
  const pages = Math.max(1, Math.ceil(stamps.length / PAGE_SIZE));
  const [current, setCurrent] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const startX = useRef<number | null>(null);
  const [activeSlug, setActiveSlug] = useState<string | null>(null);
  const [flipSlug, setFlipSlug] = useState<string | null>(null);
  const longPressTimer = useRef<number | null>(null);
  const longPressFired = useRef(false);
  const pressOrigin = useRef<{ x: number; y: number } | null>(null);

  const cancelLongPress = () => {
    if (longPressTimer.current != null) {
      window.clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    pressOrigin.current = null;
  };

  // Dev-only grid debug overlay. Toggle by visiting /passport?debug
  const debug =
    typeof window !== "undefined" &&
    import.meta.env.DEV &&
    new URLSearchParams(window.location.search).has("debug");
  const dbg = (color: string): React.CSSProperties =>
    debug ? { outline: `1px dashed ${color}`, outlineOffset: -1 } : {};

  useEffect(() => {
    if (current > pages - 1) setCurrent(pages - 1);
  }, [pages, current]);

  const safeCurrent = Math.min(current, pages - 1);
  const slots: (Stamp | null)[] = Array.from(
    { length: PAGE_SIZE },
    (_, i) => stamps[safeCurrent * PAGE_SIZE + i] ?? null,
  );
  const filled = slots.filter(Boolean).length;
  const totalUnlocked = stamps.filter((s) => s.unlocked).length;
  const totalStamps = stamps.length || PAGE_SIZE;
  const ribbonPct = Math.round((totalUnlocked / totalStamps) * 100);

  const goto = (n: number) => {
    if (n < 0 || n >= pages || n === safeCurrent) return;
    paper();
    haptic("tap");
    setDir(n > safeCurrent ? 1 : -1);
    setCurrent(n);
  };
  const next = () => goto(safeCurrent + 1);
  const prev = () => goto(safeCurrent - 1);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [safeCurrent, pages]);

  const onPointerDown = (e: React.PointerEvent) => {
    startX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent) => {
    if (startX.current == null) return;
    const delta = e.clientX - startX.current;
    startX.current = null;
    if (delta < -40) next();
    else if (delta > 40) prev();
  };

  return (
    <div className="flex w-full flex-1 flex-col" style={{ minHeight: 0 }}>
      {/* Hero counter: big numerator over a stitched ribbon meter */}
      <div
        className="relative mx-auto mb-4 w-full"
        style={{ maxWidth: 360 }}
        aria-label={`${totalUnlocked} of ${totalStamps} stamps collected`}
      >
        <div className="flex items-end justify-between gap-3 px-1">
          <div className="flex items-baseline gap-1.5">
            <span
              style={{
                fontFamily: "var(--font-display, ui-sans-serif)",
                fontWeight: 900,
                fontSize: 56,
                lineHeight: 0.85,
                color: INK,
                letterSpacing: "-0.03em",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {totalUnlocked}
            </span>
            <span
              style={{
                fontFamily: "var(--font-display, ui-sans-serif)",
                fontWeight: 700,
                fontSize: 22,
                color: "rgba(26,22,19,0.88)",
                letterSpacing: "-0.01em",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              / {totalStamps}
            </span>
          </div>
          <div
            className="text-right"
            style={{
              fontFamily: "var(--font-display, ui-sans-serif)",
              fontSize: 9.5,
              fontWeight: 800,
              letterSpacing: "0.18em",
              textTransform: "uppercase",
              color: "rgba(26,22,19,0.88)",
              lineHeight: 1.25,
            }}
          >
            NO. STAMPS<br />COLLECTED
          </div>
        </div>

        {/* Stitched meter with tick marks for every stamp */}
        <div
          className="relative mt-3"
          style={{
            height: 22,
            borderRadius: 6,
            background:
              "color-mix(in oklab, var(--riso-lime, #c7d96a) 10%, #fbf8f1)",
            border: `1px solid color-mix(in oklab, ${INK} 70%, transparent)`,
            overflow: "hidden",
          }}
        >
          <div
            aria-hidden
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              bottom: 0,
              width: `min(100%, calc(${ribbonPct}% + 0.5px))`,
              backgroundColor:
                "color-mix(in oklab, var(--riso-lime, #c7d96a) 95%, #fbf8f1)",
              backgroundImage: [
                // riso grain
                `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.16  0 0 0 0 0.13  0 0 0 0 0.08  0 0 0 0.55 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)' opacity='0.45'/></svg>")`,
                // subtle diagonal weave
                "repeating-linear-gradient(135deg, rgba(26,22,19,0.06) 0 1px, transparent 1px 5px)",
              ].join(", "),
              backgroundBlendMode: "multiply, multiply",
              transition: "width 360ms cubic-bezier(.4,.1,.3,1)",
            }}
          />
          {/* Tick marks, one per stamp */}
          <div aria-hidden className="pointer-events-none absolute inset-0">
            {Array.from({ length: Math.max(0, totalStamps - 1) }).map((_, i) => (
              <span
                key={i}
                style={{
                  position: "absolute",
                  top: 2,
                  bottom: 2,
                  left: `${((i + 1) / totalStamps) * 100}%`,
                  width: 1,
                  background: "rgba(26,22,19,0.42)",
                  mixBlendMode: "multiply",
                }}
              />
            ))}
          </div>
        </div>
        {/* One-line caption so the meter is self-explanatory */}
        <p
          className="mt-1.5 px-1"
          style={{
            fontSize: 10.5,
            fontStyle: "italic",
            color: "rgba(26,22,19,0.88)",
            fontFamily: "var(--font-display, ui-sans-serif)",
          }}
        >
          Each tick is one space in the library. Rate it to claim its stamp.
        </p>
      </div>
      <div
        className="relative mx-auto w-full"
        style={{ maxWidth: 360, aspectRatio: "1 / 1.05" }}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { startX.current = null; }}
      >
        {/* Stacked paper edges peeking right and bottom */}
        <div
          aria-hidden
          className="absolute rounded-lg"
          style={{
            inset: "8px -5px -4px 6px",
            background: PAPER_DEEP,
            border: `1px solid rgba(26,22,19,0.18)`,
          }}
        />
        <div
          aria-hidden
          className="absolute rounded-lg"
          style={{
            inset: "4px -2px -1px 3px",
            background: PAPER_EDGE,
            border: `1px solid rgba(26,22,19,0.18)`,
          }}
        />

        {/* Main page */}
        <div
          className="absolute inset-0 overflow-hidden rounded-lg"
          style={{
            background: PAPER,
            border: `1.5px solid ${INK}`,
            boxShadow: "0 14px 28px -16px rgba(26,22,19,0.4)",
          }}
        >
          {/* Soft paper grain, very faint */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-multiply"
            style={{
              opacity: 0.16,
              backgroundImage:
                "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' seed='7'/><feColorMatrix values='0 0 0 0 0.32  0 0 0 0 0.22  0 0 0 0 0.12  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
              backgroundSize: "220px 220px",
            }}
          />
          {/* Subtle warm fiber streaks for paper feel */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 mix-blend-multiply"
            style={{
              opacity: 0.1,
              backgroundImage:
                "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='f'><feTurbulence type='turbulence' baseFrequency='0.012 0.6' numOctaves='2' seed='4'/><feColorMatrix values='0 0 0 0 0.40  0 0 0 0 0.28  0 0 0 0 0.14  0 0 0 0.6 0'/></filter><rect width='100%' height='100%' filter='url(%23f)'/></svg>\")",
              backgroundSize: "400px 400px",
            }}
          />
          {/* Page content (remounts on page change for slide-in) */}
          <div
            key={safeCurrent}
            className={
              dir === 1 ? "anim-page-in-right" : "anim-page-in-left"
            }
            style={{
              position: "absolute",
              inset: 0,
              padding: "12px 14px 12px 14px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* 3 x 2 grid: each cell = framed slot + caption underneath */}
            <div
              data-testid="passport-grid"
              className=""
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                gridTemplateRows: "repeat(2, minmax(0, 1fr))",
                gap: 6,
                flex: 1,
                minHeight: 0,
                ...dbg("rgba(255,0,0,0.5)"),
              }}
            >
              {slots.map((s, i) => {
                const rotate = i % 2 === 0 ? -3 : 2;
                return (
                  <div
                    key={s?.slug ?? `empty-${i}`}
                    data-testid="stamp-cell"
                    style={{
                      minHeight: 0,
                      minWidth: 0,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      padding: 0,
                      ...dbg("rgba(0,80,255,0.55)"),
                    }}
                  >
                    {s ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (longPressFired.current) {
                            longPressFired.current = false;
                            return;
                          }
                          setActiveSlug(s.slug);
                        }}
                        onPointerDown={(e) => {
                          longPressFired.current = false;
                          pressOrigin.current = { x: e.clientX, y: e.clientY };
                          const slug = s.slug;
                          // Keep all subsequent pointer events targeted at
                          // this button, even if the finger drifts a hair.
                          try {
                            (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
                          } catch { /* noop */ }
                          longPressTimer.current = window.setTimeout(() => {
                            longPressFired.current = true;
                            longPressTimer.current = null;
                            haptic("tap");
                            setFlipSlug(slug);
                          }, 380);
                        }}
                        onPointerMove={(e) => {
                          if (!pressOrigin.current) return;
                          const dx = e.clientX - pressOrigin.current.x;
                          const dy = e.clientY - pressOrigin.current.y;
                          // Allow up to ~22px of jitter before treating it as a swipe.
                          if (dx * dx + dy * dy > 500) cancelLongPress();
                        }}
                        onPointerUp={cancelLongPress}
                        onPointerCancel={cancelLongPress}
                        onPointerLeave={cancelLongPress}
                        onContextMenu={(e) => e.preventDefault()}
                        aria-label={`Open ${s.name}`}
                        className="group relative transition-transform active:scale-95"
                        style={{
                          width: "100%",
                          minWidth: 0,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          background: "transparent",
                          padding: 0,
                          border: 0,
                          touchAction: "manipulation",
                          WebkitTouchCallout: "none",
                          WebkitUserSelect: "none",
                          userSelect: "none",
                        }}
                      >
                        <div
                          style={{
                            width: "100%",
                            aspectRatio: "182 / 246",
                            justifySelf: "center",
                            alignSelf: "center",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            filter: "drop-shadow(2px 3px 4px rgba(26,22,19,0.2))",
                            ...dbg("rgba(0,160,0,0.7)"),
                          }}
                        >
                          <StampMark
                            name={s.name}
                            zone={s.zone}
                            slug={s.slug}
                            hue={s.accentHue}
                            progress={s.progress}
                            ratingsPerStamp={1}
                            unlocked={s.unlocked}
                            size="fill"
                            rotate={rotate}
                            count={s.count}
                            lastStampedAt={s.lastStampedAt ?? null}
                            stickerFlags={{
                              landmark: s.landmark,
                              explorer: s.explorer,
                              firstRater: s.firstRater,
                              secretFind: s.secretFind,
                              philatelist: s.philatelist,
                              master: s.master,
                            }}
                          />
                        </div>
                      </button>
                    ) : (
                      <div
                        className="relative flex items-center justify-center rounded-[2px]"
                        style={{
                          width: "100%",
                          aspectRatio: "182 / 246",
                          justifySelf: "center",
                          alignSelf: "center",
                          border: `1px solid rgba(26,22,19,0.32)`,
                          background:
                            "color-mix(in oklab, #1a1613 3%, transparent)",
                          ...dbg("rgba(0,160,0,0.7)"),
                        }}
                      >
                        <CornerTicks />
                        <span
                          style={{
                            fontFamily: "var(--font-display, ui-sans-serif)",
                            fontStyle: "italic",
                            fontSize: 10,
                            letterSpacing: "0.06em",
                            color: "rgba(26,22,19,0.88)",
                          }}
                        >
                          vacant
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <span className="sr-only" role="status" aria-live="polite">
              Page {safeCurrent + 1} of {pages}
            </span>
          </div>

          {/* Tap zones */}
          <button
            type="button"
            aria-label="Previous spread"
            onClick={prev}
            disabled={safeCurrent === 0}
            className="absolute left-0 top-0 z-10 h-full w-1/5 disabled:opacity-30"
            style={{ background: "transparent" }}
          />
          <button
            type="button"
            aria-label="Next spread"
            onClick={next}
            disabled={safeCurrent >= pages - 1}
            className="absolute right-0 top-0 z-10 h-full w-1/5 disabled:opacity-30"
            style={{ background: "transparent" }}
          />
        </div>
      </div>

      {/* Page dots */}
      <div className="mt-4 flex items-center justify-center gap-1.5">
        {Array.from({ length: pages }).map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to spread ${i + 1}`}
            onClick={() => goto(i)}
            style={{
              width: i === safeCurrent ? 18 : 6,
              height: 6,
              borderRadius: 999,
              background:
                i === safeCurrent
                  ? "var(--riso-ink)"
                  : "rgba(26,22,19,0.25)",
              transition: "width 200ms ease",
            }}
          />
        ))}
      </div>

      <p
        className="mt-3 flex items-center justify-center gap-2 text-center"
        style={{
          fontSize: 13,
          fontWeight: 800,
          textTransform: "uppercase",
          letterSpacing: "0.14em",
          color: "rgba(26,22,19,0.9)",
        }}
      >
        <span aria-hidden="true">←</span>
        Swipe or tap edges to turn
        <span aria-hidden="true">→</span>
      </p>

      {(() => {
        const active = stamps.find((s) => s.slug === activeSlug) ?? null;
        return (
          <StampSheet
            open={active !== null}
            onClose={() => setActiveSlug(null)}
            spaceSlug={active?.slug ?? ""}
            spaceName={active?.name ?? ""}
            spaceZone={active?.zone ?? ""}
            unlocked={active?.unlocked ?? false}
            stickerFlags={{
              landmark: active?.landmark,
              explorer: active?.explorer,
              firstRater: active?.firstRater,
              secretFind: active?.secretFind,
              philatelist: active?.philatelist,
              master: active?.master,
            }}
            onInspect={
              active
                ? () => {
                    const slug = active.slug;
                    setActiveSlug(null);
                    setFlipSlug(slug);
                  }
                : undefined
            }
          />
        );
      })()}
      <StampFlipCard
        open={flipSlug !== null}
        onClose={() => setFlipSlug(null)}
        stamp={stamps.find((s) => s.slug === flipSlug) ?? null}
      />
    </div>
  );
}
