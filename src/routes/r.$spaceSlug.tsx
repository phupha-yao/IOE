import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useSuspenseQuery, useQuery, queryOptions } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getSpaceBySlug, getSpaceRatingCount } from "@/lib/ratings.functions";
import { RatingShell } from "@/components/scout/RatingShell";
import { getDeviceId } from "@/lib/device-id";

const spaceQuery = (slug: string) =>
  queryOptions({
    queryKey: ["space", slug],
    queryFn: async () => {
      const data = await getSpaceBySlug({ data: { slug } });
      if (!data) throw notFound();
      return data;
    },
  });

export const Route = createFileRoute("/r/$spaceSlug")({
  head: ({ params }) => ({
    meta: [
      { title: `Rate · ${params.spaceSlug} — Sensory Scout` },
      { name: "description", content: "Rate how this space feels right now." },
    ],
  }),
  loader: ({ context, params }) =>
    context.queryClient.ensureQueryData(spaceQuery(params.spaceSlug)),
  component: RateRoute,
  notFoundComponent: SpaceNotFound,
});

function RateRoute() {
  const { spaceSlug } = Route.useParams();
  const { data: space } = useSuspenseQuery(spaceQuery(spaceSlug));
  const [deviceId, setDeviceId] = useState<string | null>(null);
  useEffect(() => { setDeviceId(getDeviceId()); }, []);
  const countQ = useQuery({
    queryKey: ["space-count", spaceSlug, deviceId],
    queryFn: () => getSpaceRatingCount({ data: { spaceSlug, deviceId: deviceId! } }),
    enabled: !!deviceId,
  });
  if (!space) return <SpaceNotFound />;
  return (
    <RatingShell
      space={{
        slug: space.slug,
        name: space.name,
        zone: space.zone,
        accentHue: Number(space.accent_hue),
      }}
      priorCount={countQ.data?.count ?? 0}
    />
  );
}

function SpaceNotFound() {
  return (
    <div className="min-h-dvh monk-paper">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-3xl text-monk-ink">Space not found</h1>
        <p className="mt-3 text-monk-ink/80">
          That QR or NFC tag isn't linked to a Sensory Scout space yet.
        </p>
        <Link
          to="/"
          className="mt-8 min-h-[52px] rounded-xl bg-primary px-6 py-3 font-display text-lg font-bold text-primary-foreground"
        >
          Home
        </Link>
      </div>
    </div>
  );
}