import { useRef } from "react";
import { pulse } from "@/lib/fun";

type Props = {
  value: number | null;
  onChange: (v: number) => void;
  emoji: [string, string, string, string, string];
  low: string;
  high: string;
};

export function SwipeLayout({ value, onChange, emoji, low, high }: Props) {
  const v = value ?? 3;
  const startX = useRef<number | null>(null);
  const bump = (dir: 1 | -1) => {
    const next = Math.min(5, Math.max(1, v + dir));
    if (next === v) return;
    pulse("select");
    onChange(next);
  };

  return (
    <div
      className="flex flex-col gap-5 select-none"
      onTouchStart={(e) => { startX.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => {
        if (startX.current == null) return;
        const dx = e.changedTouches[0].clientX - startX.current;
        if (Math.abs(dx) > 30) bump(dx > 0 ? 1 : -1);
        startX.current = null;
      }}
      role="group"
      aria-label={`Swipe from ${low} to ${high}`}
    >
      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: "rgba(26,22,19,0.78)" }}>
        <span>{low}</span>
        <span>{high}</span>
      </div>
      <div className="rounded-3xl bg-monk-paper py-10 text-center hairline" style={{ borderColor: "rgba(0,0,0,0.10)" }}>
        <div className="text-[112px] leading-none" aria-hidden="true">{emoji[v - 1]}</div>
        <div className="mt-2 font-display text-xs uppercase tracking-wider" style={{ color: "rgba(26,22,19,0.75)" }}>
          Swipe ← →
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={() => bump(-1)} aria-label="Decrease"
          className="min-h-[56px] rounded-2xl bg-monk-paper font-display text-2xl text-monk-ink"
          style={{ border: "1.5px solid rgba(0,0,0,0.10)" }}>−</button>
        <button type="button" onClick={() => bump(1)} aria-label="Increase"
          className="min-h-[56px] rounded-2xl bg-monk-paper font-display text-2xl text-monk-ink"
          style={{ border: "1.5px solid rgba(0,0,0,0.10)" }}>+</button>
      </div>
    </div>
  );
}
