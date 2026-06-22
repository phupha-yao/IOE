import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/scout/AppShell";
import { CornerPhoto } from "@/components/scout/CornerPhoto";
import { FactChips } from "@/components/scout/FactChips";
import { FieldNotes } from "@/components/scout/FieldNotes";
import { getSpaceDetail, type SpaceDetail } from "@/lib/space-detail.functions";

const detailQueryOptions = (spaceSlug: string) =>
  queryOptions({
    queryKey: ["space-detail", spaceSlug],
    queryFn: () => getSpaceDetail({ data: { spaceSlug } }),
  });

export const Route = createFileRoute("/z/$spaceSlug")({
  head: ({ loaderData }) => {
    const data = loaderData as SpaceDetail | undefined;
    const name = data?.space.name ?? "Zone";
    const zone = data?.space.zone ?? "IOE Library";
    const desc = `Photo, librarian-verified facts and reviews for ${name}.`;
    const image = data?.space.imageUrl
      ? new URL(data.space.imageUrl, "https://sensory-scout.lovable.app").toString()
      : undefined;
    return {
      meta: [
        { title: `${name} — Sensory Scout` },
        { name: "description", content: desc },
        { property: "og:title", content: `${name} · ${zone}` },
        { property: "og:description", content: desc },
        ...(image ? [{ property: "og:image", content: image }] : []),
      ],
    };
  },
  loader: async ({ context, params }) =>
    context.queryClient.ensureQueryData(detailQueryOptions(params.spaceSlug)),
  component: SpaceDetailPage,
  errorComponent: ({ error }) => {
    const router = useRouter();
    return (
      <AppShell title="Zone">
        <div role="alert" className="rounded-2xl bg-destructive p-4 text-destructive-foreground">
          {error.message}
        </div>
        <button
          type="button"
          onClick={() => router.invalidate()}
          className="mt-4 self-start rounded-full px-4 py-2 text-[13px] font-semibold underline underline-offset-2"
        >
          Try again
        </button>
      </AppShell>
    );
  },
  notFoundComponent: () => (
    <AppShell title="Zone">
      <p className="text-monk-ink">We don't have a zone by that name.</p>
    </AppShell>
  ),
});

function SpaceDetailPage() {
  const { spaceSlug } = Route.useParams();
  const { data } = useSuspenseQuery(detailQueryOptions(spaceSlug));
  const { space, facts, aggregates, recentNotes, totalRatings, windowDays, flagCounts } = data;

  return (
    <AppShell title={space.zone}>
      <div className="flex flex-col gap-5">
        <CornerPhoto
          src={space.imageUrl}
          alt={`${space.name} — the actual space`}
          zone={space.zone}
          name={space.name}
          hue={space.accentHue}
          slug={space.slug}
        />

        <FactChips facts={facts} />

        <FieldNotes
          aggregates={aggregates}
          notes={recentNotes}
          totalRatings={totalRatings}
          windowDays={windowDays}
          flagCounts={flagCounts}
        />

        <Link
          to="/r/$spaceSlug"
          params={{ spaceSlug: space.slug }}
          className="riso-card-lg riso-press flex min-h-[56px] items-center justify-center gap-2 px-6 text-[15px] focus-visible:outline-[2px] focus-visible:outline-solid focus-visible:[outline-color:var(--riso-ink)] focus-visible:[outline-offset:3px]"
          style={{ background: "var(--riso-lime)", fontFamily: "var(--font-display)", fontWeight: 800 }}
        >
          Add your own review <span aria-hidden="true">→</span>
        </Link>
      </div>
    </AppShell>
  );
}