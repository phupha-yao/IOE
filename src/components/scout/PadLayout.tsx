import { DIMENSIONS, type DimKey } from "@/lib/dimensions";
import { pulse } from "@/lib/fun";

type Props = {
  values: Record<DimKey, number | null>;
  onChange: (key: DimKey, v: number) => void;
  onContinue: () => void;
};

export function PadLayout({ values, onChange, onContinue }: Props) {
  const allSet = DIMENSIONS.every((d) => values[d.key] != null);
  return (
    <div className="flex flex-col gap-4">
      {DIMENSIONS.map((d) => (
        <div key={d.key}>
          <div className="flex items-baseline justify-between">
            <div className="font-display text-[15px] text-monk-paper flex items-center gap-1.5">
              <span aria-hidden="true">{d.glyph}</span>
              <span>{d.label}</span>
            </div>
            <div className="text-[10px] font-medium uppercase tracking-wider text-monk-paper/75">
              {d.low} → {d.high}
            </div>
          </div>
          <div role="radiogroup" aria-label={d.label} className="mt-2 grid grid-cols-5 gap-1.5">
            {[1, 2, 3, 4, 5].map((n, i) => {
              const sel = values[d.key] === n;
              return (
                <button
                  key={n}
                  type="button"
                  role="radio"
                  aria-checked={sel}
                  aria-label={`${d.label} ${n} of 5`}
                  onClick={() => {
                    if (values[d.key] === n) return;
                    pulse("select");
                    onChange(d.key, n);
                  }}
                  className={`press-squish flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-xl ${
                    sel ? "bg-monk-paper text-monk-ink" : "bg-monk-paper text-monk-ink/75"
                  }`}
                  style={{
                    border: sel ? "3px solid var(--color-monk-ink)" : "1.5px solid rgba(0,0,0,0.10)",
                  }}
                >
                  <span className="text-xl leading-none" aria-hidden="true">{d.emoji[i]}</span>
                  <span className="font-display text-[10px]">{n}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <button
        type="button"
        onClick={onContinue}
        disabled={!allSet}
        className="press-squish mt-2 min-h-[52px] rounded-2xl bg-monk-paper px-6 font-display text-[16px] text-monk-ink disabled:opacity-50"
        style={{ border: "1.5px solid rgba(0,0,0,0.10)" }}
      >
        {allSet ? "Continue" : "Pick all four"}
      </button>
    </div>
  );
}
