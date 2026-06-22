import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { markIntroSeen } from "@/lib/first-run";
import { CornerPhoto } from "@/components/scout/CornerPhoto";
import uclPortico from "@/assets/ucl-portico.jpg.asset.json";

export const Route = createFileRoute("/welcome")({
  head: () => ({
    meta: [
      { title: "Welcome — Sensory Scout" },
      { name: "description", content: "Rate how a space feels in a few taps." },
    ],
  }),
  component: Welcome,
});

function Welcome() {
  const navigate = useNavigate();

  const finish = () => { markIntroSeen(); navigate({ to: "/scan" }); };

  return (
    <div className="min-h-dvh monk-paper riso-flecks">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6">
        <header className="flex h-14 items-center justify-between">
          <span className="font-display text-[15px] font-bold tracking-tight text-monk-ink">
            Sensory Scout
          </span>
        </header>

        {/* Hero photo (matches the rating-flow CornerPhoto) */}
        <div className="mt-6 flex justify-center">
          <div className="relative w-full max-w-[320px]">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-3 -z-0 rounded-[28px]"
              style={{
                backgroundImage:
                  "radial-gradient(rgba(26,22,19,0.18) 0.8px, transparent 1.1px)",
                backgroundSize: "6px 6px",
                opacity: 0.55,
                maskImage:
                  "radial-gradient(ellipse at center, black 55%, transparent 80%)",
                WebkitMaskImage:
                  "radial-gradient(ellipse at center, black 55%, transparent 80%)",
              }}
            />
            <div className="relative z-[1]">
              <CornerPhoto
                src={uclPortico.url}
                alt="UCL main building portico and dome under a bright blue sky"
                zone="WC1E 6BT"
                name="UCL Main Building"
                hue={210}
                showBadge={false}
              />
            </div>
          </div>
        </div>

        <div className="mt-10 flex-1">
          <h1 className="font-display text-[36px] font-extrabold leading-[1.02] tracking-tight text-monk-ink">
            Welcome to the UCL IOE Library!
          </h1>
          <p className="mt-4 text-[15px] leading-relaxed text-monk-ink/80">
            A tiny proof of concept to see how different spaces of campus
            actually feel to different people.
          </p>
          <ol className="mt-5 space-y-2 text-[13.5px] leading-relaxed text-monk-ink/80">
            <li><span className="font-bold text-monk-ink">1.</span> Tap a space on the map.</li>
            <li><span className="font-bold text-monk-ink">2.</span> Rate how it feels in a few seconds.</li>
            <li><span className="font-bold text-monk-ink">3.</span> Collect a stamp in your Passport.</li>
          </ol>
        </div>

        <div className="mt-8 pb-6">
          <button
            type="button"
            onClick={finish}
            className="riso-card-lg riso-press min-h-[56px] w-full text-[15px]"
            style={{ background: "var(--riso-lime)", fontFamily: "var(--font-display)", fontWeight: 800 }}
          >
            Start scouting <span aria-hidden="true">→</span>
          </button>
          <p className="mt-4 whitespace-nowrap text-center text-[11.5px] text-monk-ink">
            No accounts. No tracking. Ratings only used for this study.
          </p>
          <p className="mt-2 text-center text-[14px] text-monk-ink">
            <Link
              to="/about"
              className="underline underline-offset-2 font-semibold text-monk-ink"
            >
              About this study
            </Link>
            {" · "}
            <Link
              to="/privacy"
              className="underline underline-offset-2 font-semibold text-monk-ink"
            >
              Privacy policy
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}