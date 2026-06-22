import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/scout/AppShell";
import { SpacesSearch } from "@/components/scout/SpacesSearch";
import { listSpaces, type SpaceSummary } from "@/lib/space-detail.functions";
import { floorMatches } from "./zones";

const FLOOR_META: Record<string, { label: string; note: string; hue: number }> = {
  "level-4": { label: "Level 4", note: "Main floor, fully accessible", hue: 145 },
  "level-3": { label: "Level 3", note: "Not step-free", hue: 30 },
  "level-5": { label: "Level 5", note: "Accessible by lift", hue: 250 },
};

const zonesQueryOptions = queryOptions({
  queryKey: ["zones-list"],
  queryFn: () => listSpaces(),
});

export const Route = createFileRoute("/zones/$floorSlug")({
  head: ({ params }) => {
    const meta = FLOOR_META[params.floorSlug];
    const label = meta?.label ?? "Floor";
    return {
      meta: [
        { title: `${label} — Sensory Scout` },
        { name: "description", content: `Spaces on ${label} of the IOE Library you can rate right now.` },
      ],
    };
  },
  loader: ({ context, params }) => {
    if (!FLOOR_META[params.floorSlug]) throw notFound();
    return context.queryClient.ensureQueryData(zonesQueryOptions);
  },
  component: FloorPage,
  errorComponent: ({ error }) => <div className="p-6 text-monk-ink" role="alert">{error.message}</div>,
  notFoundComponent: () => (
    <AppShell title="Floor">
      <p className="text-monk-ink">We don't know that floor.</p>
      <Link to="/zones" className="mt-3 inline-block text-[13px] font-semibold underline">
        Back to floors
      </Link>
    </AppShell>
  ),
});

function FloorPage() {
  const { floorSlug } = Route.useParams();
  const meta = FLOOR_META[floorSlug]!;
  const { data: all } = useSuspenseQuery(zonesQueryOptions);
  const onFloor = all.filter(
    (s: SpaceSummary) => floorMatches(floorSlug, s.zone),
  );

  return (
    <AppShell title={meta.label}>
      <div>
        <div className="text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
          IOE Library
        </div>
        <h1 className="mt-0.5 font-display text-[26px] font-extrabold leading-[1.05] text-monk-ink">
          {meta.label}
        </h1>
        <p className="mt-1 text-[12.5px] text-monk-ink/75">{meta.note} · {onFloor.length} spaces</p>
      </div>

      <div className="mt-5">
        <SpacesSearch
          scope={onFloor}
          placeholder={`Search ${meta.label} — name, fact, vibe`}
        />
      </div>

      <ul className="mt-6 flex flex-col gap-2">
        {onFloor.map((s: SpaceSummary) => (
          <li key={s.slug}>
            <Link
              to="/z/$spaceSlug"
              params={{ spaceSlug: s.slug }}
              className="riso-card riso-press flex items-center justify-between gap-3 px-4 py-4 focus-visible:outline-[2px] focus-visible:outline-solid focus-visible:[outline-color:var(--riso-ink)] focus-visible:[outline-offset:3px]"
              style={{ background: `oklch(0.97 0.03 ${s.accentHue})` }}
            >
              <div className="min-w-0">
                <div className="truncate font-display text-[15px] font-extrabold text-monk-ink">
                  {s.name}
                </div>
                <div className="truncate text-[11px] text-monk-ink/75">
                  Photo · facts · {s.totalRatings} {s.totalRatings === 1 ? "rating" : "ratings"}
                </div>
              </div>
              <span
                className="shrink-0 rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-monk-ink"
                style={{ borderColor: "var(--riso-ink)" }}
              >
                View →
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-6 text-center">
        <Link to="/zones" className="text-[12.5px] font-semibold text-monk-ink underline underline-offset-2">
          ← All floors
        </Link>
      </div>
    </AppShell>
  );
}