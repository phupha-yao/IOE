import { BadgeCheck } from "lucide-react";
import type { SpaceFact } from "@/lib/space-detail.functions";

export function FactChips({ facts }: { facts: SpaceFact[] }) {
  return (
    <section
      className="riso-card p-4"
      style={{ background: "color-mix(in oklab, var(--riso-butter) 35%, var(--color-monk-paper))" }}
      aria-labelledby="facts-heading"
    >
      <header className="mb-3 flex items-center gap-2">
        <BadgeCheck size={16} aria-hidden="true" />
        <h2 id="facts-heading" className="font-display text-[14px] font-extrabold uppercase tracking-wider text-monk-ink">
          What we know
        </h2>
        <span className="ml-auto text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
          Librarian-verified
        </span>
      </header>
      {facts.length === 0 ? (
        <p className="text-[13px] text-monk-ink/75">
          No verified facts on file yet.
        </p>
      ) : (
        <ul className="flex flex-wrap gap-2">
          {facts.map((f) => (
            <li key={f.key}>
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold text-monk-ink"
                style={{ background: "var(--color-monk-paper)", border: "1.5px solid var(--riso-ink)" }}
              >
                {f.icon && <span aria-hidden="true">{f.icon}</span>}
                <span>{f.label}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}