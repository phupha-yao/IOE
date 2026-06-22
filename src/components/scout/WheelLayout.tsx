import { useId } from "react";
import { pulse } from "@/lib/fun";

type Props = {
  value: number | null;
  onChange: (v: number) => void;
  emoji: [string, string, string, string, string];
  low: string;
  high: string;
};

export function WheelLayout({ value, onChange, emoji, low, high }: Props) {
  const id = useId();
  const v = value ?? 3;
  return (
    <div className="flex flex-col gap-4">
      <div className="relative mx-auto h-[240px] w-full max-w-[280px] overflow-hidden rounded-3xl bg-monk-paper hairline"
        style={{ borderColor: "rgba(0,0,0,0.10)" }}>
        <div className="pointer-events-none absolute inset-x-0 top-1/2 h-[56px] -translate-y-1/2 rounded-xl"
          style={{ background: "var(--color-monk-paper-deep)" }} />
        <ul className="flex h-full flex-col items-center justify-center" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n, i) => {
            const dist = Math.abs(v - n);
            const opacity = 1 - dist * 0.28;
            const scale = 1 - dist * 0.12;
            return (
              <li key={n}
                className="flex items-center justify-center gap-2 text-3xl text-monk-ink"
                style={{ opacity, transform: `scale(${scale})`, height: 56, lineHeight: "56px" }}>
                <span>{emoji[i]}</span>
                <span className="font-display text-base" style={{ color: "rgba(26,22,19,0.78)" }}>{n}</span>
              </li>
            );
          })}
        </ul>
      </div>
      <label htmlFor={id} className="sr-only">{low} (1) to {high} (5)</label>
      <select id={id} value={value ?? ""} onChange={(e) => {
        const next = Number(e.target.value);
        if (next === value) return;
        pulse("select");
        onChange(next);
      }}
        className="min-h-[52px] w-full rounded-2xl bg-monk-paper px-4 font-display text-base text-monk-ink"
        style={{ border: "1.5px solid rgba(0,0,0,0.10)" }}>
        <option value="" disabled>Pick…</option>
        {[1, 2, 3, 4, 5].map((n, i) => (
          <option key={n} value={n}>{emoji[i]}  {n}{n === 1 ? ` · ${low}` : n === 5 ? ` · ${high}` : ""}</option>
        ))}
      </select>
    </div>
  );
}
