import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About this study, Sensory Scout" },
      {
        name: "description",
        content:
          "What Sensory Scout is, who built it, and why honest reviews about how spaces feel actually matter.",
      },
      { property: "og:title", content: "About this study, Sensory Scout" },
      {
        property: "og:description",
        content:
          "A tiny proof of concept by Cicely, collecting honest, subjective reviews from the people in the room.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="min-h-dvh monk-paper">
      <div className="mx-auto max-w-2xl px-6 py-10">
        <p className="text-[13px] font-semibold uppercase tracking-wider text-monk-ink/75">
          By Cicely Access Ltd
        </p>
        <h1 className="mt-2 font-display text-3xl text-monk-ink">About Sensory Scout</h1>

        <section className="mt-6 space-y-4 text-[15px] leading-relaxed text-monk-ink/85">
          <p>
            This is Sensory Scout, a student-led proof of concept by Cicely. We&apos;re a startup
            building tools that help organisations create more accessible and inclusive spaces.
          </p>
          <p>
            Accessible spaces matter. Yet many decisions about buildings, campuses, and public
            spaces are still made without enough input from the people most affected by them.
            Sensory Scout is a simple experiment in changing that.
          </p>
          <p>
            By sharing your experience of a space, you&apos;re helping build a better picture of
            what works, what doesn&apos;t, and where improvements could make the biggest difference.
          </p>
        </section>

        <section className="mt-8 space-y-3 text-monk-ink">
          <h2 className="font-display text-xl">How it works</h2>
          <ol className="list-decimal space-y-2 pl-5 text-[14px] text-monk-ink/85">
            <li>Tap a space on the map or scan its QR code.</li>
            <li>Rate your experience in a few quick questions.</li>
            <li>Collect rewards in your Passport as you contribute.</li>
          </ol>
          <p className="text-[14px] font-semibold text-monk-ink">No account required.</p>
        </section>

        <section className="mt-8 space-y-3 text-monk-ink">
          <h2 className="font-display text-xl">Why participate?</h2>
          <p className="text-[14px] text-monk-ink/85">
            The people who use a space every day often know more about how it feels than the people
            who designed it.
          </p>
          <p className="text-[14px] text-monk-ink/85">
            Every response helps us understand accessibility, comfort, and inclusion from the
            perspective of the people actually using the space.
          </p>
        </section>

        <section className="mt-8 space-y-3 text-monk-ink">
          <h2 className="font-display text-xl">Get in touch</h2>
          <p className="text-[14px] text-monk-ink/85">
            Questions, feedback, or interested in future pilots? Email:{" "}
            <a
              href="mailto:hello@withcicely.com"
              className="underline underline-offset-2 font-semibold text-monk-ink"
            >
              hello@withcicely.com
            </a>
          </p>
          <p className="text-[14px] text-monk-ink/85">
            For information about what data we collect and how we use it, please see our{" "}
            <Link
              to="/privacy"
              className="underline underline-offset-2 font-semibold text-monk-ink"
            >
              Privacy Policy
            </Link>
            .
          </p>
        </section>

        <Link
          to="/"
          className="mt-10 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-monk-ink underline underline-offset-2"
        >
          <ArrowLeft aria-hidden="true" size={18} strokeWidth={2.5} />
          <span>Back to the app</span>
        </Link>
      </div>
    </div>
  );
}
