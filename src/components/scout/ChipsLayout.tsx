import { pulse } from "@/lib/fun";

type Props = {
  value: number | null;
  onChange: (v: number) => void;
  emoji: [string, string, string, string, string];
  captions: [string, string, string, string, string];
  low: string;
  high: string;
};

export function ChipsLayout({ value, onChange, emoji, captions, low, high }: Props) {
  const caption = value ? captions[value - 1] : "";
  return (
    <div className="flex flex-col gap-5">
      <div className="flex justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: "rgba(26,22,19,0.75)" }}>
        <span>{low}</span>
        <span>{high}</span>
      </div>
      <div role="radiogroup" aria-label={`${low} to ${high}`} className="grid grid-cols-5 gap-1.5">
        {[1, 2, 3, 4, 5].map((n, i) => {
          const sel = value === n;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={sel}
              aria-label={`${n} of 5`}
              onClick={() => {
                if (value === n) return;
                pulse("select");
                onChange(n);
              }}
              className={`press-squish flex min-h-[88px] flex-col items-center justify-center gap-1 rounded-2xl ${
                sel
                  ? "bg-monk-paper text-monk-ink scale-[1.04] anim-chip-pop"
                  : "bg-monk-paper text-monk-ink"
              }`}
              style={{
                border: sel ? "3px solid var(--color-monk-ink)" : "1.5px solid rgba(26,22,19,0.35)",
                backgroundImage:
                  "radial-gradient(rgba(26,22,19,0.025) 0.5px, transparent 0.6px)",
                backgroundSize: "6px 6px",
              }}
            >
              <span className="text-3xl leading-none" aria-hidden="true">{emoji[i]}</span>
              <span className="font-display text-xs font-medium tracking-wide">{n}</span>
            </button>
          );
        })}
      </div>
      <p
        aria-live="polite"
        className="min-h-[40px] text-[14px] font-semibold"
        style={{ color: value ? "var(--riso-ink)" : "rgba(26,22,19,0.75)" }}
      >
        {caption}
      </p>
    </div>
  );
}
