import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { AppShell } from "@/components/scout/AppShell";
import { QrScanButton } from "@/components/scout/QrScanButton";
import { PassportStrip } from "@/components/scout/PassportStrip";
import { getStampProgress } from "@/lib/ratings.functions";
import { getDeviceId } from "@/lib/device-id";
import { hasSeenIntro } from "@/lib/first-run";

type Progress = {
  ratingsPerStamp: number;
  totalRatings: number;
  stamps: { slug: string; name: string; zone: string; accentHue: number; progress: number; unlocked: boolean }[];
};

export const Route = createFileRoute("/scan")({
  head: () => ({
    meta: [
      { title: "Sensory Scout" },
      { name: "description", content: "Tap a tag, rate the space, collect stamps." },
      { property: "og:title", content: "Sensory Scout" },
      { property: "og:description", content: "Tap a tag, rate the space, collect stamps." },
    ],
  }),
  component: Home,
});

function Home() {
  const navigate = useNavigate();
  const [data, setData] = useState<Progress | null>(null);

  useEffect(() => {
    if (!hasSeenIntro()) { navigate({ to: "/welcome", replace: true }); return; }
    getStampProgress({ data: { deviceId: getDeviceId() } })
      .then((d) => setData(d as Progress))
      .catch(() => { /* noop */ });
  }, [navigate]);

  const stamps = data?.stamps ?? [];
  const unlocked = stamps.filter(s => s.unlocked).length;
  const total = stamps.length || 6;

  return (
    <AppShell
    >
      <div className="flex flex-1 flex-col gap-6">
        {/* HERO TILE: scan-first */}
        <section
          className="riso-card-lg relative overflow-hidden p-6"
          style={{ background: "var(--color-monk-paper)" }}
        >
          <div className="relative flex flex-col gap-4">
            <h1
              className="font-display text-[28px] font-extrabold leading-[1.05]"
              style={{ color: "var(--riso-ink)" }}
            >
              Tap a sticker.<br />Stamp the space.
            </h1>
            <QrScanButton
              footer={
                <>
                  <div
                    aria-hidden="true"
                    className="my-1 h-px w-full"
                    style={{ background: "rgba(26,22,19,0.25)" }}
                  />
                  <Link
                    to="/r/$spaceSlug"
                    params={{ spaceSlug: "pod-a" }}
                    className="inline-flex items-center gap-1 self-center text-[12.5px] font-semibold underline underline-offset-2"
                    style={{ color: "rgba(26,22,19,0.75)" }}
                  >
                    Or try a sample space (Pod A) →
                  </Link>
                </>
              }
            />
          </div>
        </section>

        {/* BROWSE TILE */}
        <Link
          to="/zones"
          className="riso-card riso-press block p-6"
          aria-label="Browse spaces by floor"
          style={{
            background: "color-mix(in oklab, var(--riso-tangerine) 22%, var(--color-monk-paper))",
          }}
        >
          <span className="block text-[12px] font-bold uppercase tracking-widest" style={{ color: "rgba(26,22,19,0.95)" }}>
            No sticker handy?
          </span>
          <div className="mt-1.5 flex items-baseline gap-2 leading-tight text-monk-ink">
            <span className="font-display text-[24px] font-extrabold">
              Browse by floor
            </span>
            <span aria-hidden="true" className="font-display text-[24px] font-extrabold">→</span>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {["Level 3", "Level 4", "Level 5"].map((l, i) => (
              <span
                key={l}
                className="rounded-full px-2.5 py-1 text-center text-[11px] font-bold uppercase tracking-wider"
                style={{
                  border: "1.5px solid var(--riso-ink)",
                  color: "var(--riso-ink)",
                  background: `color-mix(in oklab, var(--riso-tangerine) ${[28, 55, 85][i]}%, var(--color-monk-paper))`,
                }}
              >
                {l}
              </span>
            ))}
          </div>
        </Link>

        {/* ── PASSPORT PEEK ── */}
        <section className="riso-card monk-paper p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-widest text-monk-ink/75">
                Your passport
              </span>
              <span className="block font-display text-[18px] font-extrabold text-monk-ink">
                {unlocked} of {total} stamps
              </span>
            </div>
            <Link
              to="/passport"
              className="inline-flex shrink-0 items-center gap-1 self-center rounded-full px-3.5 py-1.5 text-[12px] font-bold uppercase tracking-wider transition-transform active:scale-95"
              style={{
                background:
                  "color-mix(in oklab, var(--riso-lime) 45%, var(--color-monk-paper))",
                border: "1.5px solid var(--riso-ink)",
                color: "var(--riso-ink)",
              }}
            >
              See all <span aria-hidden="true">→</span>
            </Link>
          </div>
          <PassportStrip
            stamps={stamps.map(s => ({ slug: s.slug, hue: s.accentHue, unlocked: s.unlocked, progress: s.progress, name: s.name, zone: s.zone }))}
          />
        </section>
      </div>
    </AppShell>
  );
}
