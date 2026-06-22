import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/scout/AppShell";
import { SpacesSearch } from "@/components/scout/SpacesSearch";
import { listSpaces, type SpaceSummary } from "@/lib/space-detail.functions";
import { floorMatches } from "./zones";

const zonesQueryOptions = queryOptions({
  queryKey: ["zones-list"],
  queryFn: () => listSpaces(),
});

export const Route = createFileRoute("/zones/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(zonesQueryOptions),
  component: ZonesIndex,
  errorComponent: ({ error }) => <div className="p-6 text-monk-ink" role="alert">{error.message}</div>,
});

type Floor = {
  slug: "level-3" | "level-4" | "level-5";
  label: string;
  note: string;
  bg: string;
  waveAccent: string;
};

const FLOORS: Floor[] = [
  {
    slug: "level-4",
    label: "Level 4",
    note: "Main floor · step-free",
    bg: "color-mix(in oklab, var(--riso-lime) 38%, var(--color-monk-paper))",
    waveAccent: "var(--riso-lime)",
  },
  {
    slug: "level-3",
    label: "Level 3",
    note: "Not step-free",
    bg: "color-mix(in oklab, var(--riso-apricot) 65%, var(--color-monk-paper))",
    waveAccent: "var(--riso-tangerine)",
  },
  {
    slug: "level-5",
    label: "Level 5",
    note: "Accessible by lift",
    bg: "color-mix(in oklab, var(--riso-sky) 38%, var(--color-monk-paper))",
    waveAccent: "var(--riso-sky)",
  },
];

function ZonesIndex() {
  const { data: allZones } = useSuspenseQuery(zonesQueryOptions);
  const zones = allZones;
  return (
    <AppShell title="Floors">
      <div className="flex flex-1 flex-col gap-4">
        <h1 className="font-display text-[28px] font-extrabold leading-[1.02] text-monk-ink">
          Pick a floor.
        </h1>

        <SpacesSearch scope={zones} placeholder='Search spaces, e.g. "quiet window"' />

        <ul className="flex flex-1 flex-col gap-3">
          {FLOORS.map((f) => {
            const count = zones.filter((z: SpaceSummary) => floorMatches(f.slug, z.zone)).length;
            return (
              <li key={f.slug} className="flex-1">
                <FloorCard floor={f} count={count} />
              </li>
            );
          })}
        </ul>
      </div>
    </AppShell>
  );
}

function FloorCard({ floor, count }: { floor: Floor; count: number }) {
  const [waveKey, setWaveKey] = useState(0);
  return (
    <Link
      to="/zones/$floorSlug"
      params={{ floorSlug: floor.slug }}
      onClick={() => setWaveKey((k) => k + 1)}
      className="relative isolate flex h-full flex-col justify-between overflow-hidden rounded-[22px] p-5 text-monk-ink focus-visible:outline-[2px] focus-visible:outline-solid focus-visible:[outline-color:var(--riso-ink)] focus-visible:[outline-offset:3px]"
      style={{
        background: floor.bg,
        border: "1.5px solid var(--riso-ink)",
      }}
    >
      <div className="riso-halftone pointer-events-none absolute inset-0" aria-hidden="true" />
      {waveKey > 0 && (
        <span
          key={waveKey}
          aria-hidden="true"
          className="riso-wave pointer-events-none absolute inset-0"
          style={{ ["--wave-accent" as string]: floor.waveAccent }}
        />
      )}

      <div className="relative z-10">
        <div className="font-display text-[24px] font-extrabold leading-none">
          {floor.label}
        </div>
        <div className="mt-1.5 text-[12.5px] font-semibold text-monk-ink">{floor.note}</div>
      </div>

      <div className="relative z-10 flex items-end justify-between gap-3">
        <span className="font-display text-[11px] font-bold uppercase tracking-[0.18em] text-monk-ink">
          Browse →
        </span>
        <span
          className="inline-flex items-baseline gap-1 rounded-full px-3 py-1.5"
          style={{ background: "var(--riso-ink)", color: "var(--color-monk-paper)" }}
        >
          <span className="font-display text-[16px] font-extrabold leading-none">{count}</span>
          <span className="text-[10px] font-bold uppercase tracking-widest">spaces</span>
        </span>
      </div>
    </Link>
  );
}