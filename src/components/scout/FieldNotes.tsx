import { useState } from "react";
import { ChevronRight } from "lucide-react";
import type { Aggregate, DaypartKey, DimKey } from "@/lib/space-detail.functions";
import { DAYPART_ORDER } from "@/lib/space-detail.functions";
import { FLAGS } from "@/lib/dimensions";
import { DimIcon } from "@/components/scout/DimIcon";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerDescription,
} from "@/components/ui/drawer";

const DIM_META: Record<
  DimKey,
  { label: string; glyph: string; hue: number; peakVerb: string; secondVerb: string }
> = {
  noise: { label: "Noise",       glyph: "🔊", hue:  30, peakVerb: "Loudest",   secondVerb: "also loud"   },
  light: { label: "Lighting",    glyph: "💡", hue:  80, peakVerb: "Brightest", secondVerb: "also bright" },
  crowd: { label: "Crowd",       glyph: "👥", hue: 145, peakVerb: "Busiest",   secondVerb: "also busy"   },
  temp:  { label: "Temperature", glyph: "🌡️", hue: 250, peakVerb: "Warmest",  secondVerb: "also warm"   },
};

const DAYPART_HOURS: Record<DaypartKey, string> = {
  morning: "8am to noon",
  midday: "noon to 3pm",
  afternoon: "3 to 6pm",
  evening: "6 to 10pm",
};

const DAYPART_LABEL: Record<DaypartKey, string> = {
  morning: "Morning",
  midday: "Midday",
  afternoon: "Afternoon",
  evening: "Evening",
};

const SCALE_LABELS: Record<DimKey, [string, string, string, string, string]> = {
  noise: ["Silent", "Hushed", "Normal", "Loud", "Deafening"],
  light: ["Pitch", "Dim", "Comfy", "Bright", "Harsh"],
  crowd: ["Empty", "Few", "Steady", "Busy", "Packed"],
  temp:  ["Freezing", "Cool", "Just right", "Warm", "Sweltering"],
};

function cap(s: string): string {
  return s.length ? s[0].toUpperCase() + s.slice(1) : s;
}

function insightFor(a: Aggregate): { primary: string; muted: boolean } {
  if (a.n === 0) return { primary: "Not enough ratings yet", muted: true };
  if (a.n < 5) return { primary: `Only ${a.n} rating${a.n === 1 ? "" : "s"} so far`, muted: true };
  const meta = DIM_META[a.key];
  const peaks = a.peakDayparts.length ? a.peakDayparts : (a.peakDaypart ? [a.peakDaypart] : []);
  if (peaks.length === 0) {
    // No window stands out: report the steadiest read, even when ratings spread.
    if (a.label) return { primary: `Usually ${a.label}, steady across the day`, muted: false };
    return { primary: "No clear pattern across the day yet", muted: true };
  }
  const first = `${meta.peakVerb} ${DAYPART_HOURS[peaks[0]]}`;
  const rest = peaks.slice(1, 3).map((p) => `${meta.secondVerb} ${DAYPART_HOURS[p]}`);
  const sentence = [first, ...rest].join(". ") + ".";
  return { primary: sentence, muted: false };
}

function relativeDays(iso: string | null): string {
  if (!iso) return "never";
  const ms = Date.now() - new Date(iso).getTime();
  const days = Math.floor(ms / (1000 * 60 * 60 * 24));
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  return `${Math.floor(days / 30)}mo ago`;
}

function Histogram({ data, hue }: { data: [number, number, number, number, number]; hue: number }) {
  const max = Math.max(1, ...data);
  return (
    <div className="flex h-7 items-end gap-1" aria-hidden="true">
      {data.map((v, i) => (
        <span
          key={i}
          className="block w-2.5 rounded-sm"
          style={{
            height: `${(v / max) * 100}%`,
            minHeight: 3,
            background: v > 0 ? `oklch(0.62 0.14 ${hue})` : "rgba(26,22,19,0.15)",
            border: "1px solid var(--riso-ink)",
          }}
        />
      ))}
    </div>
  );
}

export function FieldNotes({
  aggregates,
  notes,
  flagCounts,
}: {
  aggregates: Aggregate[];
  notes: { note: string; createdAt: string }[];
  totalRatings: number;
  windowDays: number;
  flagCounts: { id: string; count: number }[];
}) {
  const [openDim, setOpenDim] = useState<DimKey | null>(null);
  const active = openDim ? aggregates.find((a) => a.key === openDim) ?? null : null;
  return (
    <section className="riso-card p-4" aria-labelledby="notes-heading">
      <header className="mb-2">
        <h2 id="notes-heading" className="font-display text-[22px] font-extrabold uppercase tracking-tight leading-none text-monk-ink">
          What people said
        </h2>
      </header>
      <p className="mb-4 text-[13px] leading-snug text-monk-ink/80">
        Impressions other people shared about this space. Not the final word, just what people felt when they were here.
      </p>
      <p className="mb-3 text-[11px] font-semibold uppercase tracking-widest text-monk-ink/75">
        {"\n"}
      </p>

      <ul className="grid gap-3">
        {aggregates.map((a) => {
          const meta = DIM_META[a.key];
          const insight = insightFor(a);
          const disabled = a.n === 0;
          return (
            <li key={a.key}>
              <button
                type="button"
                onClick={() => !disabled && setOpenDim(a.key)}
                disabled={disabled}
                aria-haspopup="dialog"
                aria-label={`${meta.label}: ${insight.primary}. Tap for the full breakdown.`}
                className="group grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3 rounded-xl px-3 py-2 text-left transition hover:[border-color:rgba(26,22,19,0.35)] hover:shadow-[0_2px_0_0_var(--riso-ink)] hover:-translate-y-[1px] active:translate-y-0 active:scale-[0.99] disabled:cursor-default disabled:opacity-70 disabled:hover:translate-y-0 disabled:hover:shadow-none"
                style={{
                  background: "color-mix(in oklab, var(--color-monk-paper) 60%, transparent)",
                  border: "1.5px solid rgba(26,22,19,0.12)",
                }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <DimIcon dim={a.key} size={18} />
                    <span className="font-display text-[13px] font-bold text-monk-ink">{meta.label}</span>
                  </div>
                  <div
                    className={
                      "mt-0.5 text-[12.5px] font-semibold leading-snug " +
                      (insight.muted ? "text-monk-ink/75" : "text-monk-ink")
                    }
                  >
                    {insight.primary}
                  </div>
                </div>
                <Histogram data={a.histogram} hue={meta.hue} />
                <ChevronRight
                  size={16}
                  aria-hidden="true"
                  className={"text-monk-ink/75 " + (disabled ? "opacity-0" : "")}
                />
              </button>
            </li>
          );
        })}
      </ul>

      {flagCounts.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
            Flags people raised
          </h3>
          <ul className="grid gap-1.5">
            {flagCounts.map((fc) => {
              const meta = FLAGS.find((f) => f.id === fc.id);
              if (!meta) return null;
              return (
                <li
                  key={fc.id}
                  className="flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[13px] text-monk-ink"
                  style={{ background: "var(--color-monk-paper)", border: "1.5px solid rgba(26,22,19,0.15)" }}
                >
                  <span className="flex items-center gap-2">
                    <span aria-hidden="true">{meta.glyph}</span>
                    <span className="font-semibold">{meta.label}</span>
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-widest text-monk-ink/75">
                    {fc.count}×
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {notes.length > 0 && (
        <div className="mt-5">
          <h3 className="mb-2 text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
            Recent reviews
          </h3>
          <ul className="grid gap-2">
            {notes.map((n, i) => (
              <li
                key={i}
                className="rounded-xl p-3 text-[13px] leading-snug text-monk-ink"
                style={{ background: "var(--color-monk-paper)", border: "1.5px solid rgba(26,22,19,0.15)" }}
              >
                <p className="italic">&ldquo;{n.note}&rdquo;</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
                  {relativeDays(n.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Drawer open={!!active} onOpenChange={(o) => !o && setOpenDim(null)}>
        <DrawerContent>
          {active ? <DimDetail aggregate={active} notes={notes} /> : null}
        </DrawerContent>
      </Drawer>
    </section>
  );
}

function DimDetail({
  aggregate,
  notes,
}: {
  aggregate: Aggregate;
  notes: { note: string; createdAt: string }[];
}) {
  const meta = DIM_META[aggregate.key];
  const insight = insightFor(aggregate);
  const maxCell = Math.max(
    1,
    ...DAYPART_ORDER.flatMap((d) => aggregate.dayparts[d].histogram),
  );
  const keywords: Record<DimKey, string[]> = {
    noise: ["quiet", "silent", "hush", "loud", "noisy", "chatter", "chatty", "buzz", "buzzy"],
    light: ["bright", "dim", "dark", "harsh", "warm light", "cold light", "lamp", "sunlight"],
    crowd: ["empty", "busy", "packed", "crowd", "seat", "full", "spare"],
    temp: ["warm", "hot", "cold", "cool", "stuffy", "freezing", "chilly", "muggy"],
  };
  const relatedNotes = notes
    .filter((n) =>
      keywords[aggregate.key].some((k) => n.note.toLowerCase().includes(k)),
    )
    .slice(0, 3);
  return (
    <div className="mx-auto w-full max-w-md px-4 pb-6">
      <DrawerHeader className="px-0 text-left">
        <DrawerTitle className="font-display text-[22px] font-extrabold uppercase tracking-tight text-monk-ink">
          <span className="mr-2 inline-flex align-[-4px]"><DimIcon dim={aggregate.key} size={24} /></span>
          {meta.label}
        </DrawerTitle>
        <DrawerDescription
          className={
            "text-[14px] font-semibold leading-snug " +
            (insight.muted ? "text-monk-ink/75" : "text-monk-ink")
          }
        >
          {insight.primary}
        </DrawerDescription>
      </DrawerHeader>

      <div
        className="mt-2 rounded-xl p-3"
        style={{ background: "var(--color-monk-paper)", border: "1.5px solid rgba(26,22,19,0.15)" }}
      >
        <div className="mb-3 text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
          When and how people rated it
        </div>
        <div
          role="img"
          aria-label={`Heatmap of ${meta.label.toLowerCase()} ratings by time of day. ${insight.primary}`}
          className="grid gap-1"
          style={{ gridTemplateColumns: "84px repeat(5, 1fr)" }}
        >
          {DAYPART_ORDER.map((d) => {
            const row = aggregate.dayparts[d].histogram;
            return (
              <div key={d} className="contents">
                <div className="flex flex-col justify-center pr-1">
                  <span className="text-[12px] font-semibold leading-tight text-monk-ink">
                    {DAYPART_LABEL[d]}
                  </span>
                  <span className="text-[10px] font-semibold leading-tight text-monk-ink/75">
                    {DAYPART_HOURS[d]}
                  </span>
                </div>
                {row.map((count, i) => {
                  const ratio = count / maxCell;
                  // Quantise into 4 clearly distinct value bands so each step
                  // is obviously darker than the last for colour-blind users.
                  // Numeric count is also rendered inside the cell as a
                  // redundant, non-colour channel.
                  let alpha = 0;
                  if (count > 0) {
                    if (ratio <= 0.25) alpha = 0.32;
                    else if (ratio <= 0.5) alpha = 0.55;
                    else if (ratio <= 0.75) alpha = 0.78;
                    else alpha = 1;
                  }
                  return (
                    <div
                      key={i}
                      className="flex aspect-square items-center justify-center rounded-sm text-[11px] font-bold"
                      style={{
                        background:
                          count === 0
                            ? "rgba(26,22,19,0.04)"
                            : `oklch(0.62 0.14 ${meta.hue} / ${alpha})`,
                        border: "1.5px solid var(--riso-ink)",
                        color: alpha >= 0.78 ? "var(--color-monk-paper)" : "var(--riso-ink)",
                      }}
                    >
                      {count > 0 ? count : ""}
                    </div>
                  );
                })}
              </div>
            );
          })}
          <div />
          {SCALE_LABELS[aggregate.key].map((label, i) => (
            <div
              key={i}
              className="pt-1 text-center text-[9px] font-semibold leading-tight tracking-tight text-monk-ink/75 break-words hyphens-auto"
            >
              {label}
            </div>
          ))}
        </div>
        <p className="mt-3 text-[11px] leading-snug text-monk-ink/75">
          What people felt, not a measurement. Darker cells mean more people felt that way at that time. Based on {aggregate.n} rating{aggregate.n === 1 ? "" : "s"} in the last 30 days.
        </p>
      </div>

      {relatedNotes.length > 0 && (
        <div className="mt-3">
          <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
            What people mentioned
          </div>
          <ul className="grid gap-2">
            {relatedNotes.map((n, i) => (
              <li
                key={i}
                className="rounded-xl p-3 text-[13px] leading-snug text-monk-ink"
                style={{ background: "var(--color-monk-paper)", border: "1.5px solid rgba(26,22,19,0.15)" }}
              >
                <p className="italic">&ldquo;{n.note}&rdquo;</p>
                <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
                  {relativeDays(n.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}