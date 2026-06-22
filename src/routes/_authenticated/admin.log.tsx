import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getDeletionLog } from "@/lib/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/log")({
  component: DeletionLog,
});

function DeletionLog() {
  const fetcher = useServerFn(getDeletionLog);
  const q = useQuery({ queryKey: ["admin-log"], queryFn: () => fetcher() });
  if (q.isLoading) return <p className="text-monk-ink/75">Loading.</p>;
  const entries = q.data?.entries ?? [];

  return (
    <div>
      <h1 className="font-display text-3xl text-monk-ink">Deletion log</h1>
      <p className="mt-1 text-sm text-monk-ink/75">
        Audit trail for nightly raw-data deletion (UK GDPR Article 5(1)(e)).
      </p>
      <ul className="mt-6 divide-y divide-monk-ink/10 rounded-xl border border-monk-ink/10 bg-white">
        {entries.length === 0 && (
          <li className="px-3 py-3 text-sm text-monk-ink/75">No runs yet.</li>
        )}
        {entries.map((e: any) => (
          <li key={e.id} className="px-3 py-3 text-sm">
            <div className="flex justify-between">
              <span className="font-semibold text-monk-ink">{e.job_name}</span>
              <span className="text-monk-ink/75">{e.rows_deleted} rows</span>
            </div>
            <div className="text-xs text-monk-ink/75">
              {new Date(e.ran_at).toLocaleString()}, covered {e.period_start} to {e.period_end}
              {e.notes ? `, ${e.notes}` : ""}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}