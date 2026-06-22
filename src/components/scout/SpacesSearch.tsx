import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search, Sparkles } from "lucide-react";
import { searchSpaces, type AiSearchHit, type SpaceSummary } from "@/lib/space-detail.functions";

type Props = {
  scope: SpaceSummary[];
  placeholder?: string;
};

function localMatch(q: string, s: SpaceSummary): boolean {
  const hay = `${s.name} ${s.zone}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((tok) => hay.includes(tok));
}

export function SpacesSearch({ scope, placeholder }: Props) {
  const [query, setQuery] = useState("");
  const [aiHits, setAiHits] = useState<AiSearchHit[] | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiErr, setAiErr] = useState<string | null>(null);
  const cache = useRef<Map<string, AiSearchHit[]>>(new Map());

  const trimmed = query.trim();

  useEffect(() => {
    setAiHits(null);
    setAiErr(null);
  }, [trimmed]);

  const runAi = async () => {
    if (trimmed.length < 3) return;
    if (cache.current.has(trimmed)) {
      setAiHits(cache.current.get(trimmed)!);
      return;
    }
    setAiLoading(true);
    setAiErr(null);
    try {
      const { matches } = await searchSpaces({ data: { query: trimmed } });
      cache.current.set(trimmed, matches);
      setAiHits(matches);
    } catch (e: unknown) {
      setAiErr(e instanceof Error ? e.message : "Search failed.");
    } finally {
      setAiLoading(false);
    }
  };

  const slugMap = new Map(scope.map((s) => [s.slug, s]));
  const local = trimmed ? scope.filter((s) => localMatch(trimmed, s)) : [];
  const aiOnly = (aiHits ?? []).filter((h) => slugMap.has(h.slug) && !local.find((s) => s.slug === h.slug));

  return (
    <div className="flex flex-col gap-4">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          runAi();
        }}
        className="relative"
      >
        <label htmlFor="spaces-search" className="sr-only">
          Search spaces
        </label>
        <Search
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-monk-ink/75"
        />
        <input
          id="spaces-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder ?? "Find a space, try 'quiet by the window'"}
          className="h-11 w-full rounded-full border bg-monk-paper pl-9 pr-24 text-[14px] text-monk-ink placeholder:text-monk-ink/75 focus-visible:outline-[2px] focus-visible:outline-solid focus-visible:[outline-color:var(--riso-ink)] focus-visible:[outline-offset:2px]"
          style={{ borderColor: "var(--riso-ink)" }}
        />
        <button
          type="submit"
          disabled={trimmed.length < 3 || aiLoading}
          className="absolute right-1.5 top-1/2 inline-flex h-8 -translate-y-1/2 items-center gap-1 rounded-full border px-3 text-[11px] font-bold uppercase tracking-wider text-monk-ink disabled:opacity-40"
          style={{ background: "var(--riso-butter)", borderColor: "var(--riso-ink)" }}
        >
          <Sparkles size={12} aria-hidden="true" />
          {aiLoading ? "…" : "AI"}
        </button>
      </form>

      {trimmed && (
        <div className="flex flex-col gap-5">
          {aiOnly.length > 0 && (
            <div>
              <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
                <Sparkles size={11} aria-hidden="true" /> AI suggestions
              </div>
              <ul className="flex flex-col gap-2">
                {aiOnly.map((hit) => {
                  const s = slugMap.get(hit.slug)!;
                  return (
                    <li key={hit.slug}>
                      <ResultRow s={s} reason={hit.reason} />
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div>
            <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
              {local.length} {local.length === 1 ? "match" : "matches"} for "{trimmed}"
            </div>
            {local.length === 0 ? (
              <p className="text-[13px] text-monk-ink/75">
                No direct matches. {aiHits == null ? (
                  <button
                    type="button"
                    onClick={runAi}
                    className="font-semibold text-monk-ink underline underline-offset-2"
                  >
                    Ask AI to find one
                  </button>
                ) : "Try a different phrase."}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {local.map((s) => (
                  <li key={s.slug}>
                    <ResultRow s={s} />
                  </li>
                ))}
              </ul>
            )}
            {aiErr && (
              <p role="alert" className="mt-2 text-[12.5px] text-monk-ink/80">
                {aiErr}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ResultRow({ s, reason }: { s: SpaceSummary; reason?: string }) {
  return (
    <Link
      to="/z/$spaceSlug"
      params={{ spaceSlug: s.slug }}
      className="riso-card riso-press flex items-center gap-3 px-3 py-3 focus-visible:outline-[2px] focus-visible:outline-solid focus-visible:[outline-color:var(--riso-ink)] focus-visible:[outline-offset:3px]"
      style={{ background: `oklch(0.97 0.03 ${s.accentHue})` }}
    >
      <div className="min-w-0 flex-1">
        <div className="truncate text-[10px] font-bold uppercase tracking-widest text-monk-ink/75">
          {s.zone}
        </div>
        <div className="truncate font-display text-[14px] font-extrabold text-monk-ink">
          {s.name}
        </div>
        {reason && (
          <div className="mt-0.5 truncate text-[11.5px] italic text-monk-ink/75">
            {reason}
          </div>
        )}
      </div>
      <span
        className="shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-monk-ink"
        style={{ borderColor: "var(--riso-ink)" }}
      >
        View →
      </span>
    </Link>
  );
}