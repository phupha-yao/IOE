import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { listFeedback, updateFeedbackStatus } from "@/lib/feedback.functions";

export const Route = createFileRoute("/_authenticated/admin/feedback")({
  component: FeedbackAdmin,
});

type Item = {
  id: string;
  kind: "bug" | "suggestion";
  message: string;
  contact: string | null;
  path: string | null;
  user_agent: string | null;
  device_id: string | null;
  status: "new" | "triaged" | "resolved" | "wontfix";
  created_at: string;
};

const STATUSES: Item["status"][] = ["new", "triaged", "resolved", "wontfix"];

function FeedbackAdmin() {
  const fetcher = useServerFn(listFeedback);
  const updater = useServerFn(updateFeedbackStatus);
  const qc = useQueryClient();
  const [tab, setTab] = useState<"all" | "bug" | "suggestion">("all");
  const [statusFilter, setStatusFilter] = useState<"open" | "all">("open");

  const q = useQuery({ queryKey: ["admin-feedback"], queryFn: () => fetcher() });
  if (q.isLoading) return <p className="text-monk-ink/75">Loading.</p>;
  const all = (q.data?.items ?? []) as Item[];
  const items = all.filter((i) => {
    if (tab !== "all" && i.kind !== tab) return false;
    if (statusFilter === "open" && (i.status === "resolved" || i.status === "wontfix")) return false;
    return true;
  });

  async function setStatus(id: string, status: Item["status"]) {
    await updater({ data: { id, status } });
    qc.invalidateQueries({ queryKey: ["admin-feedback"] });
  }

  return (
    <div>
      <h1 className="font-display text-3xl text-monk-ink">Feedback</h1>
      <p className="mt-1 text-sm text-monk-ink/75">
        Bug reports and suggestions submitted from the app's floating widget.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {(["all", "bug", "suggestion"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className="rounded-full border border-monk-ink/20 px-3 py-1 text-xs font-semibold capitalize"
            style={{
              background: tab === k ? "var(--riso-lime)" : "transparent",
              color: "var(--riso-ink)",
            }}
          >
            {k}
          </button>
        ))}
        <span className="mx-2 text-monk-ink/30">|</span>
        {(["open", "all"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatusFilter(s)}
            className="rounded-full border border-monk-ink/20 px-3 py-1 text-xs font-semibold capitalize"
            style={{
              background: statusFilter === s ? "var(--riso-sky)" : "transparent",
              color: "var(--riso-ink)",
            }}
          >
            {s === "open" ? "open only" : "all statuses"}
          </button>
        ))}
      </div>

      <ul className="mt-4 space-y-3">
        {items.length === 0 && (
          <li className="rounded-xl border border-monk-ink/10 bg-white px-4 py-6 text-sm text-monk-ink/75">
            Nothing here yet.
          </li>
        )}
        {items.map((i) => (
          <li key={i.id} className="rounded-xl border border-monk-ink/10 bg-white p-4">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span
                className="rounded-full px-2 py-0.5 font-semibold uppercase tracking-wider"
                style={{
                  background:
                    i.kind === "bug"
                      ? "color-mix(in oklab, var(--riso-tangerine) 40%, white)"
                      : "color-mix(in oklab, var(--riso-lime) 40%, white)",
                }}
              >
                {i.kind}
              </span>
              <span className="text-monk-ink/75">{new Date(i.created_at).toLocaleString()}</span>
              {i.path && <span className="text-monk-ink/75">{i.path}</span>}
              <span className="ml-auto text-monk-ink/75">status: {i.status}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap text-sm text-monk-ink">{i.message}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-monk-ink/75">
              {i.contact && (
                <span>
                  contact:{" "}
                  <a className="underline" href={`mailto:${i.contact}`}>
                    {i.contact}
                  </a>
                </span>
              )}
              {i.device_id && <span>device: {i.device_id.slice(0, 8)}</span>}
              {i.user_agent && (
                <span className="truncate max-w-xs" title={i.user_agent}>
                  ua: {i.user_agent}
                </span>
              )}
            </div>
            <div className="mt-3 flex flex-wrap gap-1">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={i.status === s}
                  onClick={() => setStatus(i.id, s)}
                  className="rounded-full border border-monk-ink/20 px-2.5 py-1 text-[11px] font-semibold capitalize disabled:opacity-50"
                  style={{
                    background: i.status === s ? "var(--riso-sky)" : "transparent",
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}