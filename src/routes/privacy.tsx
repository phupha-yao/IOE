import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy, Sensory Scout" },
      { name: "description", content: "What Sensory Scout stores, why, and how long for." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  const [cleared, setCleared] = useState(false);

  function clearDevice() {
    try { localStorage.removeItem("ss_device_id"); } catch { /* noop */ }
    document.cookie = "ss_did=; max-age=0; path=/; SameSite=Lax";
    setCleared(true);
  }

  return (
    <div className="min-h-dvh monk-paper">
      <div className="mx-auto max-w-2xl px-6 py-10">
        <h1 className="font-display text-3xl text-monk-ink">Privacy</h1>
        <p className="mt-2 text-sm text-monk-ink">
          This version of Sensory Scout is designed to collect as little personal data from you as possible.
        </p>

        <section className="mt-8 space-y-3 text-monk-ink">
          <h2 className="font-display text-xl">What we store</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>A random ID stored on your device, so the passport can remember which spaces you've stamped. We never see your name, email, or any account.</li>
            <li>Your ratings (numbers from 1 to 5), the chips you tap, and any optional note.</li>
            <li>The timestamp of each rating.</li>
          </ul>
        </section>

        <section className="mt-8 space-y-3 text-monk-ink">
          <h2 className="font-display text-xl">What we don't store</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>No names, no emails, no phone numbers.</li>
            <li>No IP addresses, no browser fingerprints, no analytics trackers.</li>
          </ul>
        </section>

        <section className="mt-8 space-y-3 text-monk-ink">
          <h2 className="font-display text-xl">How long we keep it</h2>
          <p className="text-sm">
            Within 7 days, individual ratings are summarised into anonymous
            totals (per space, per day), and the raw rows, including your device
            ID and any free-text note, are deleted. The summaries contain no
            personal data, so they sit outside UK GDPR's scope. An automatic job
            runs daily, and admins can trigger an earlier purge at any time.
            Every deletion run is recorded in an internal audit log.
          </p>
          <p className="text-sm">
            This follows the storage limitation principle (UK GDPR Article 5(1)(e)),
            keeping personal data only as long as needed.
          </p>
        </section>

        <section className="mt-8 space-y-3 text-monk-ink">
          <h2 className="font-display text-xl">Notes</h2>
          <p className="text-sm">
            The free-text note field is optional. Please don't include personal
            information about yourself or other people. Notes are stored
            alongside the rating and removed when the row is summarised, within
            7 days at the latest. Aggregates keep flag counts only, never note
            text.
          </p>
        </section>

        <section className="mt-8 space-y-3 text-monk-ink">
          <h2 className="font-display text-xl">Clear this device</h2>
          <p className="text-sm">
            You can wipe the local device ID and cookie at any time. New ratings
            from this browser after that won't be linkable to your earlier ones.
          </p>
          <button
            onClick={clearDevice}
            className="mt-2 min-h-[44px] rounded-xl bg-monk-ink px-5 py-2 font-display text-base font-bold text-monk-paper"
          >
            Clear this device
          </button>
          {cleared && (
            <p className="mt-2 text-sm text-monk-ink/80">
              Done. Your passport on this device has been reset.
            </p>
          )}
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