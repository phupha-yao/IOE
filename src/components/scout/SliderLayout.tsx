import { useId } from "react";
import { pulse } from "@/lib/fun";

type Props = {
  value: number | null;
  onChange: (v: number) => void;
  emoji: [string, string, string, string, string];
  low: string;
  high: string;
};

export function SliderLayout({ value, onChange, emoji, low, high }: Props) {
  const id = useId();
  const v = value ?? 3;
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2">
        <div className="text-[72px] leading-none" aria-hidden="true">{emoji[v - 1]}</div>
        <div className="font-display text-sm" style={{ color: "rgba(26,22,19,0.78)" }}>
          {v} of 5
        </div>
      </div>
      <div>
        <label htmlFor={id} className="sr-only">{low} to {high}</label>
        <input
          id={id}
          type="range"
          min={1}
          max={5}
          step={1}
          value={v}
          onChange={(e) => {
            const next = Number(e.target.value);
            if (next === value) return;
            pulse("select");
            onChange(next);
          }}
          className="ss-range w-full"
        />
        <div className="mt-2 flex justify-between text-[11px] font-bold uppercase tracking-wider" style={{ color: "rgba(26,22,19,0.78)" }}>
          <span>{low}</span>
          <span>{high}</span>
        </div>
      </div>
    </div>
  );
}
