import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/zones")({
  head: () => ({
    meta: [
      { title: "Floors — Sensory Scout" },
      { name: "description", content: "Pick a floor of the IOE Library to find a space to rate." },
      { property: "og:title", content: "Floors — Sensory Scout" },
      { property: "og:description", content: "Pick a floor of the IOE Library to find a space to rate." },
    ],
  }),
  component: () => <Outlet />,
  errorComponent: ({ error }) => <div className="p-6 text-monk-ink" role="alert">{error.message}</div>,
  notFoundComponent: () => <div className="p-6 text-monk-ink">No floors yet.</div>,
});

export function floorMatches(slug: string, zone: string): boolean {
  if (slug === "level-4") return /^Level 4\b/i.test(zone);
  if (slug === "level-3") return /^Level 3\b/i.test(zone);
  if (slug === "level-5") return /^Level 5\b/i.test(zone);
  return false;
}