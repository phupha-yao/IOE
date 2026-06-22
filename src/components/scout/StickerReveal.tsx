import { useEffect, useRef, useState } from "react";
import { StampSticker } from "./StampSticker";
import type { Sticker } from "@/lib/stickers";

type Props = {
  sticker: Sticker;
  onDone: () => void;
  onSkip: () => void;
};

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Reveal sequence:
//   0ms      backdrop fades in
//   150ms    sticker scales in (with wobble), caption fades in
//   1700ms   caption fades out, sticker shrinks + drifts, fades
//   2200ms   onDone fires so the static sticker can land on the stamp
export function StickerReveal({ sticker, onDone, onSkip }: Props) {
  const reduced = useRef(prefersReducedMotion());
  const [phase, setPhase] = useState<"in" | "out">("in");
  const timers = useRef<number[]>([]);
  const done = useRef(false);
  const skipRef = useRef<HTMLButtonElement | null>(null);

  const clearAll = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  const finish = () => {
    if (done.current) return;
    done.current = true;
    clearAll();
    onDone();
  };

  const skip = () => {
    if (done.current) return;
    done.current = true;
    clearAll();
    onSkip();
  };

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase("out"), reduced.current ? 1400 : 1700);
    const t2 = window.setTimeout(finish, reduced.current ? 1800 : 2200);
    timers.current = [t1, t2];
    // Move keyboard focus onto the Skip button so Esc/Enter/Space all work
    // and a visible focus ring is shown for keyboard users.
    skipRef.current?.focus({ preventScroll: true });
    return clearAll;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const enter = reduced.current
    ? "sticker-reveal-enter-reduced"
    : "sticker-reveal-enter";
  const exit = reduced.current
    ? "sticker-reveal-exit-reduced"
    : "sticker-reveal-exit";

  return (
    <div
      className="fixed inset-0 z-[60] flex flex-col items-center justify-center px-6"
      style={{
        background: "rgba(26,22,19,0.78)",
        backdropFilter: "blur(4px)",
        WebkitBackdropFilter: "blur(4px)",
        animation: "sticker-reveal-backdrop 220ms ease-out both",
      }}
      onClick={skip}
      role="presentation"
    >
      <div
        role="status"
        aria-live="polite"
        className="sr-only"
      >
        Sticker earned: {sticker.name}. {sticker.why}
      </div>

      <button
        ref={skipRef}
        type="button"
        onClick={(e) => { e.stopPropagation(); skip(); }}
        aria-label="Skip sticker reveal"
        className="absolute right-4 top-4 flex min-h-11 min-w-11 items-center justify-center rounded-full px-4 text-sm font-bold focus:outline-none focus-visible:ring-4 focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
        style={{
          background: "var(--color-monk-paper, #fbf8f1)",
          color: "var(--riso-ink)",
          border: "2px solid var(--riso-ink)",
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          ["--tw-ring-color" as any]: "var(--color-monk-paper, #fbf8f1)",
        }}
      >
        Skip
      </button>

      <div
        className={phase === "in" ? enter : exit}
        style={{ pointerEvents: "none" }}
        onClick={(e) => e.stopPropagation()}
      >
        <StampSticker
          sticker={sticker}
          size={180}
          rotate={0}
          peelDirection={0}
        />
      </div>

      <div
        className={phase === "in" ? "sticker-reveal-caption-in" : "sticker-reveal-caption-out"}
        style={{
          marginTop: 20,
          textAlign: "center",
          color: "var(--color-monk-paper, #fbf8f1)",
          maxWidth: 320,
        }}
      >
        <div
          style={{
            fontFamily: "var(--font-display, ui-sans-serif)",
            fontWeight: 800,
            fontSize: 18,
            letterSpacing: "0.02em",
          }}
        >
          {sticker.name}
        </div>
        <p
          style={{
            marginTop: 6,
            fontSize: 14,
            lineHeight: 1.35,
            color: "rgba(251,248,241,0.92)",
          }}
        >
          {sticker.why}
        </p>
      </div>
    </div>
  );
}