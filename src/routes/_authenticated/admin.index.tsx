import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { listSpacesOverview, getRetentionStatus, runPurgeNow, getDeletionLog } from "@/lib/admin.functions";
import {
  Area, AreaChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { FLAGS } from "@/lib/dimensions";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminOverview,
});

function fmt(n: number | null) {
  return n == null ? "," : n.toFixed(1);
}

function Tile({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="rounded-xl border border-monk-ink/10 bg-white p-4">
      <div className="text-[11px] font-bold uppercase tracking-widest text-monk-ink/75">{label}</div>
      <div className="mt-1 font-display text-3xl text-monk-ink">{value}</div>
      {sub && <div className="mt-0.5 text-xs text-monk-ink/75">{sub}</div>}
    </div>
  );
}

function shortDay(iso: string) {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" });
}

type Window = "7" | "30" | "all";
const WINDOWS: { id: Window; label: string }[] = [
  { id: "7", label: "Last 7 days" },
  { id: "30", label: "Last 30 days" },
  { id: "all", label: "All time" },
];

function FilterPill({
  active, onClick, children,
}: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full px-3 py-1 text-xs font-semibold"
      style={{
        background: active ? "var(--riso-lime)" : "transparent",
        border: "1.5px solid var(--riso-ink)",
        color: "var(--riso-ink)",
      }}
    >
      {children}
    </button>
  );
}

function AdminOverview() {
  const fetcher = useServerFn(listSpacesOverview);
  const q = useQuery({ queryKey: ["admin-overview"], queryFn: () => fetcher() });

  if (q.isLoading) return <p className="text-monk-ink/75">Loading.</p>;
  if (q.isError) return <p className="text-red-700">Could not load overview.</p>;

  const rows = q.data?.spaces ?? [];
  const daily = q.data?.daily ?? [];
  const topFlags = q.data?.topFlags ?? [];
  const activeSpaces7d = q.data?.activeSpaces7d ?? 0;
  const total = rows.reduce((a, r) => a + r.total, 0);
  const last7 = rows.reduce((a, r) => a + r.last7, 0);
  const last30 = rows.reduce((a, r) => a + r.last30, 0);

  return (
    <div>
      <h1 className="font-display text-3xl text-monk-ink">Overview</h1>
      <p className="mt-1 text-sm text-monk-ink/75">
        {total.toLocaleString()} ratings all time, {last7.toLocaleString()} in the last 7 days.
      </p>

      {/* Stat tiles */}
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile label="All time" value={total.toLocaleString()} />
        <Tile label="Last 30 days" value={last30.toLocaleString()} />
        <Tile label="Last 7 days" value={last7.toLocaleString()} />
        <Tile label="Active spaces, 7d" value={activeSpaces7d} sub={`of ${rows.length}`} />
      </div>

      {/* Daily trend */}
      <section className="mt-6 rounded-xl border border-monk-ink/10 bg-white p-4">
        <h2 className="font-display text-lg text-monk-ink">Ratings per day, last 14 days</h2>
        <div className="mt-3 h-56 w-full">
          <ResponsiveContainer>
            <AreaChart data={daily} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="dailyFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--riso-lime, #c8e85f)" stopOpacity={0.9} />
                  <stop offset="100%" stopColor="var(--riso-lime, #c8e85f)" stopOpacity={0.15} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,22,19,0.1)" />
              <XAxis dataKey="day" tickFormatter={shortDay} stroke="rgba(26,22,19,0.75)" fontSize={11} />
              <YAxis allowDecimals={false} stroke="rgba(26,22,19,0.75)" fontSize={11} width={28} />
              <Tooltip
                contentStyle={{ borderRadius: 8, borderColor: "rgba(26,22,19,0.2)", fontSize: 12 }}
                labelFormatter={(l) => shortDay(String(l))}
              />
              <Area type="monotone" dataKey="count" stroke="var(--riso-ink, #1a1613)" strokeWidth={2} fill="url(#dailyFill)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      <RatingsByRoom rows={rows} />

      <DataRetention />

      {/* Top flags */}
      {topFlags.length > 0 && (
        <section className="mt-6 rounded-xl border border-monk-ink/10 bg-white p-4">
          <h2 className="font-display text-lg text-monk-ink">Top flags</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {topFlags.slice(0, 12).map((f) => {
              const meta = FLAGS.find((x) => x.id === f.flag);
              return (
                <li
                  key={f.flag}
                  className="flex items-center gap-2 rounded-full border border-monk-ink/15 bg-monk-paper/60 px-3 py-1.5 text-sm text-monk-ink"
                >
                  {meta?.glyph && <span aria-hidden="true">{meta.glyph}</span>}
                  <span className="font-semibold">{meta?.label ?? f.flag}</span>
                  <span className="text-monk-ink/75">{f.count}×</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Raw table */}
      <h2 className="mt-8 font-display text-lg text-monk-ink">Raw numbers</h2>
      <div className="mt-3 overflow-x-auto rounded-xl border border-monk-ink/10 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-monk-paper/60 text-left text-monk-ink/75">
            <tr>
              <th className="px-3 py-2">Space</th>
              <th className="px-3 py-2">Zone</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2 text-right">30d</th>
              <th className="px-3 py-2 text-right">7d</th>
              <th className="px-3 py-2 text-right">Noise</th>
              <th className="px-3 py-2 text-right">Light</th>
              <th className="px-3 py-2 text-right">Crowd</th>
              <th className="px-3 py-2 text-right">Temp</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.slug} className="border-t border-monk-ink/5">
                <td className="px-3 py-2 font-semibold text-monk-ink">
                  <Link to="/admin/spaces/$slug" params={{ slug: r.slug }} className="underline">
                    {r.name}
                  </Link>
                </td>
                <td className="px-3 py-2 text-monk-ink/75">{r.zone}</td>
                <td className="px-3 py-2 text-right">{r.total}</td>
                <td className="px-3 py-2 text-right">{r.last30}</td>
                <td className="px-3 py-2 text-right">{r.last7}</td>
                <td className="px-3 py-2 text-right">{fmt(r.noiseAvg)}</td>
                <td className="px-3 py-2 text-right">{fmt(r.lightAvg)}</td>
                <td className="px-3 py-2 text-right">{fmt(r.crowdAvg)}</td>
                <td className="px-3 py-2 text-right">{fmt(r.tempAvg)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

type Row = {
  slug: string; name: string; zone: string;
  total: number; last30: number; last7: number;
  noiseAvg: number | null; lightAvg: number | null;
  crowdAvg: number | null; tempAvg: number | null;
};

function relTime(iso: string | null): string {
  if (!iso) return "never";
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.round(diff / 60000);
  if (m < 1) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? "" : "s"} ago`;
}

function untilTime(iso: string): string {
  const diff = new Date(iso).getTime() - Date.now();
  const m = Math.max(1, Math.round(diff / 60000));
  if (m < 60) return `in ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `in ${h} hr`;
  const d = Math.round(h / 24);
  return `in ${d} day${d === 1 ? "" : "s"}`;
}

function DataRetention() {
  const queryClient = useQueryClient();
  const fetchStatus = useServerFn(getRetentionStatus);
  const fetchLog = useServerFn(getDeletionLog);
  const purgeFn = useServerFn(runPurgeNow);

  const statusQ = useQuery({
    queryKey: ["admin-retention"],
    queryFn: () => fetchStatus(),
  });
  const logQ = useQuery({
    queryKey: ["admin-deletion-log"],
    queryFn: () => fetchLog(),
  });

  const [wipeOpen, setWipeOpen] = useState(false);
  const [wipeText, setWipeText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const purge = useMutation({
    mutationFn: (mode: "older_than_7d" | "all") => purgeFn({ data: { mode } }),
    onSuccess: (res, mode) => {
      const msg = mode === "all"
        ? `Wiped ${res.rowsDeleted.toLocaleString()} raw rows into aggregates.`
        : `Purged ${res.rowsDeleted.toLocaleString()} rows older than 7 days.`;
      setFeedback(msg);
      toast.success(msg);
      setWipeOpen(false);
      setWipeText("");
      queryClient.invalidateQueries({ queryKey: ["admin-retention"] });
      queryClient.invalidateQueries({ queryKey: ["admin-deletion-log"] });
      queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    },
    onError: (err: Error) => {
      const msg = err.message || "Purge failed.";
      setFeedback(msg);
      toast.error("Purge failed", { description: msg });
    },
  });

  const status = statusQ.data;
  const log = logQ.data?.entries ?? [];

  return (
    <section className="mt-6 rounded-xl border border-monk-ink/10 bg-white p-4">
      <h2 className="font-display text-lg text-monk-ink">Data retention</h2>
      <p className="mt-0.5 text-xs text-monk-ink/75">
        Raw individual ratings auto-aggregate and delete after 7 days. Only the per-day totals are kept.
      </p>

      {statusQ.isLoading ? (
        <p className="mt-3 text-sm text-monk-ink/75">Loading status.</p>
      ) : statusQ.isError || !status ? (
        <p className="mt-3 text-sm text-red-700">Could not load retention status.</p>
      ) : (
        <div className="mt-3 grid gap-2 text-sm text-monk-ink/80 sm:grid-cols-2">
          <div className="rounded-lg border border-monk-ink/10 bg-monk-paper/40 px-3 py-2">
            <div className="text-[11px] font-bold uppercase tracking-widest text-monk-ink/75">Raw rows</div>
            <div className="mt-0.5">
              {status.rawCount.toLocaleString()} stored,{" "}
              <span className={status.olderThan7Count > 0 ? "font-semibold text-monk-ink" : ""}>
                {status.olderThan7Count.toLocaleString()} older than 7 days
              </span>
              .
            </div>
            <div className="mt-0.5 text-xs text-monk-ink/75">
              Oldest: {status.oldestRawAt ? relTime(status.oldestRawAt) : "no raw rows"}.
            </div>
          </div>
          <div className="rounded-lg border border-monk-ink/10 bg-monk-paper/40 px-3 py-2">
            <div className="text-[11px] font-bold uppercase tracking-widest text-monk-ink/75">Auto purge</div>
            <div className="mt-0.5">Next run {untilTime(status.nextScheduledAt)} (03:15 UTC).</div>
            <div className="mt-0.5 text-xs text-monk-ink/75">
              Last run:{" "}
              {status.lastRun
                ? `${relTime(status.lastRun.ranAt)}, removed ${status.lastRun.rowsDeleted.toLocaleString()} rows`
                : "never"}
              .
            </div>
          </div>
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => purge.mutate("older_than_7d")}
          disabled={purge.isPending}
          className="rounded-full border border-monk-ink/30 px-3 py-1.5 text-xs font-semibold text-monk-ink hover:bg-monk-paper/60 disabled:opacity-50"
        >
          {purge.isPending && purge.variables === "older_than_7d"
            ? "Aggregating."
            : "Aggregate older than 7 days"}
        </button>
        <button
          type="button"
          onClick={() => { setWipeOpen(true); setFeedback(null); }}
          disabled={purge.isPending}
          className="rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
          style={{
            background: "var(--riso-cherry, #e94560)",
            color: "white",
            border: "1.5px solid var(--riso-ink)",
          }}
        >
          Aggregate and wipe all raw rows now
        </button>
      </div>

      {feedback && (
        <p className="mt-2 text-xs text-monk-ink/75">{feedback}</p>
      )}

      {wipeOpen && (
        <div className="mt-3 rounded-lg border-2 p-3" style={{ borderColor: "var(--riso-cherry, #e94560)" }}>
          <p className="text-sm text-monk-ink">
            This deletes every individual rating right now and rolls them into the daily aggregates. The
            aggregates stay, but the raw rows (including device IDs and free-text notes) are gone for good.
          </p>
          <label className="mt-2 block text-xs font-semibold text-monk-ink">
            Type WIPE to confirm
            <input
              type="text"
              value={wipeText}
              onChange={(e) => setWipeText(e.target.value)}
              className="mt-1 w-full rounded-md border border-monk-ink/30 bg-white px-2.5 py-1.5 text-sm focus:border-monk-ink focus:outline-none"
              autoFocus
            />
          </label>
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => purge.mutate("all")}
              disabled={wipeText !== "WIPE" || purge.isPending}
              className="rounded-full px-3 py-1.5 text-xs font-semibold disabled:opacity-40"
              style={{
                background: "var(--riso-cherry, #e94560)",
                color: "white",
                border: "1.5px solid var(--riso-ink)",
              }}
            >
              {purge.isPending && purge.variables === "all" ? "Wiping." : "Wipe now"}
            </button>
            <button
              type="button"
              onClick={() => { setWipeOpen(false); setWipeText(""); }}
              className="rounded-full border border-monk-ink/30 px-3 py-1.5 text-xs font-semibold text-monk-ink hover:bg-monk-paper/60"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {log.length > 0 && (
        <details className="mt-3 text-sm text-monk-ink/80">
          <summary className="cursor-pointer text-xs font-semibold uppercase tracking-widest text-monk-ink/75">
            Recent runs ({log.length})
          </summary>
          <ul className="mt-2 space-y-1 text-xs">
            {log.slice(0, 10).map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-2 border-b border-monk-ink/5 pb-1">
                <span>{relTime(e.ran_at)}</span>
                <span className="text-monk-ink/75">{e.job_name}</span>
                <span className="font-semibold tabular-nums">{e.rows_deleted.toLocaleString()} rows</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

type Metric = "count" | "noise" | "light" | "crowd" | "temp";
const METRICS: { id: Metric; label: string }[] = [
  { id: "count", label: "Count" },
  { id: "noise", label: "Noise" },
  { id: "light", label: "Light" },
  { id: "crowd", label: "Crowd" },
  { id: "temp", label: "Temp" },
];
const TOP_N = 10;

function valueFor(r: Row, metric: Metric, windowKey: Window): number | null {
  if (metric === "count") {
    return windowKey === "7" ? r.last7 : windowKey === "30" ? r.last30 : r.total;
  }
  const v =
    metric === "noise" ? r.noiseAvg :
    metric === "light" ? r.lightAvg :
    metric === "crowd" ? r.crowdAvg :
    r.tempAvg;
  return v;
}

function formatValue(v: number | null, metric: Metric) {
  if (v == null) return ",";
  return metric === "count" ? v.toLocaleString() : v.toFixed(1);
}

function RatingsByRoom({ rows }: { rows: Row[] }) {
  const [windowKey, setWindowKey] = useState<Window>("30");
  const [metric, setMetric] = useState<Metric>("count");
  const [zone, setZone] = useState<string>("all");
  const [selected, setSelected] = useState<Set<string> | null>(null); // null = auto top-N
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const zones = useMemo(
    () => Array.from(new Set(rows.map((r) => r.zone))).sort(),
    [rows]
  );

  const inZone = useMemo(
    () => (zone === "all" ? rows : rows.filter((r) => r.zone === zone)),
    [rows, zone]
  );

  // Auto top-N by current metric within current zone, excluding rooms with no data.
  const autoTop = useMemo(() => {
    return [...inZone]
      .map((r) => ({ r, v: valueFor(r, metric, windowKey) }))
      .filter((x) => x.v != null && (metric !== "count" || (x.v as number) > 0))
      .sort((a, b) => (b.v as number) - (a.v as number))
      .slice(0, TOP_N)
      .map((x) => x.r.slug);
  }, [inZone, metric, windowKey]);

  const activeSet = selected ?? new Set(autoTop);
  const isAuto = selected === null;

  const ranked = inZone
    .filter((r) => activeSet.has(r.slug))
    .map((r) => ({ slug: r.slug, name: r.name, zone: r.zone, v: valueFor(r, metric, windowKey) }))
    .sort((a, b) => (b.v ?? -Infinity) - (a.v ?? -Infinity));
  const data = showAll ? ranked : ranked.slice(0, TOP_N);
  const hiddenCount = Math.max(0, ranked.length - data.length);
  const scaleMax = metric === "count"
    ? Math.max(1, ...data.map((d) => (d.v ?? 0)))
    : 5;

  function toggle(slug: string) {
    setSelected((prev) => {
      const base = prev ?? new Set(autoTop);
      const next = new Set(base);
      if (next.has(slug)) next.delete(slug); else next.add(slug);
      return next;
    });
  }
  function resetAuto() { setSelected(null); setSearch(""); }
  function selectAllInZone() { setSelected(new Set(inZone.map((r) => r.slug))); }
  function clearAll() { setSelected(new Set()); }

  const searchLower = search.trim().toLowerCase();
  const pickerRooms = searchLower
    ? inZone.filter((r) => r.name.toLowerCase().includes(searchLower))
    : inZone;

  const metricLabel = METRICS.find((m) => m.id === metric)?.label ?? "";
  const windowLabel = WINDOWS.find((w) => w.id === windowKey)?.label.toLowerCase() ?? "";

  return (
    <section className="mt-6 rounded-xl border border-monk-ink/10 bg-white p-4">
      <h2 className="font-display text-lg text-monk-ink">Ratings by room</h2>
      <p className="mt-0.5 text-xs text-monk-ink/75">
        {metric === "count"
          ? `${metricLabel} of ratings, ${windowLabel}.`
          : `Average ${metricLabel.toLowerCase()} rating (0 to 5), all time.`}
      </p>

      {/* Filter stack */}
      <div className="mt-3 space-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-widest text-monk-ink/75">Window</span>
          {WINDOWS.map((w) => (
            <FilterPill key={w.id} active={windowKey === w.id} onClick={() => setWindowKey(w.id)}>
              {w.label}
            </FilterPill>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-widest text-monk-ink/75">Metric</span>
          {METRICS.map((m) => (
            <FilterPill key={m.id} active={metric === m.id} onClick={() => setMetric(m.id)}>
              {m.label}
            </FilterPill>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-bold uppercase tracking-widest text-monk-ink/75">Level</span>
          <FilterPill active={zone === "all"} onClick={() => { setZone("all"); setSelected(null); }}>
            All
          </FilterPill>
          {zones.map((z) => (
            <FilterPill key={z} active={zone === z} onClick={() => { setZone(z); setSelected(null); }}>
              {z}
            </FilterPill>
          ))}
        </div>
      </div>

      {/* Selection summary + picker toggle */}
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-monk-ink/10 bg-monk-paper/40 px-3 py-2">
        <div className="min-w-0 text-xs text-monk-ink/75">
          <span className="font-semibold text-monk-ink">{activeSet.size}</span>
          <span> of {inZone.length} rooms</span>
          {isAuto && <span className="ml-1 text-monk-ink/75">(auto top {Math.min(TOP_N, autoTop.length)})</span>}
        </div>
        <div className="flex shrink-0 gap-2">
          {!isAuto && (
            <button onClick={resetAuto} className="text-xs underline text-monk-ink/75">Auto</button>
          )}
          <button
            onClick={() => setPickerOpen((v) => !v)}
            className="rounded-full border border-monk-ink/30 px-2.5 py-1 text-xs font-semibold text-monk-ink"
          >
            {pickerOpen ? "Done" : "Edit rooms"}
          </button>
        </div>
      </div>

      {/* Picker sheet */}
      {pickerOpen && (
        <div className="mt-2 rounded-lg border border-monk-ink/10 bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search rooms"
              className="min-w-0 flex-1 rounded-md border border-monk-ink/20 bg-white px-2.5 py-1.5 text-sm text-monk-ink placeholder:text-monk-ink/75 focus:border-monk-ink focus:outline-none"
            />
            <div className="flex shrink-0 gap-3 text-xs">
              <button onClick={selectAllInZone} className="underline text-monk-ink/75">All</button>
              <button onClick={clearAll} className="underline text-monk-ink/75">Clear</button>
            </div>
          </div>
          <ul className="mt-2 max-h-72 divide-y divide-monk-ink/5 overflow-y-auto rounded-md border border-monk-ink/10">
            {pickerRooms.length === 0 && (
              <li className="px-3 py-2 text-xs text-monk-ink/75">No rooms match "{search}".</li>
            )}
            {pickerRooms.map((r) => {
              const on = activeSet.has(r.slug);
              const v = valueFor(r, metric, windowKey);
              const noData = v == null || (metric === "count" && v === 0);
              return (
                <li key={r.slug}>
                  <button
                    type="button"
                    onClick={() => toggle(r.slug)}
                    className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2 text-left hover:bg-monk-paper/40"
                  >
                    <span
                      className="grid h-4 w-4 shrink-0 place-items-center rounded border text-[10px] font-bold"
                      style={{
                        borderColor: "var(--riso-ink)",
                        background: on ? "var(--riso-tangerine)" : "transparent",
                        color: "var(--riso-ink)",
                      }}
                    >
                      {on ? "✓" : ""}
                    </span>
                    <span className="min-w-0 truncate text-sm text-monk-ink">
                      {r.name}
                      <span className="ml-1.5 text-[11px] text-monk-ink/75">{r.zone}</span>
                    </span>
                    <span className={`shrink-0 text-xs tabular-nums ${noData ? "text-monk-ink/30" : "text-monk-ink/75"}`}>
                      {noData ? "no data" : formatValue(v, metric)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Bars */}
      <div className="mt-4">
        {data.length === 0 ? (
          <p className="rounded-lg border border-dashed border-monk-ink/20 p-4 text-sm text-monk-ink/75">
            Pick rooms to compare.
          </p>
        ) : (
          <ul className="space-y-2">
            {data.map((d) => {
              const raw = d.v ?? 0;
              const pct = scaleMax > 0 ? (raw / scaleMax) * 100 : 0;
              return (
                <li
                  key={d.slug}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[minmax(0,11rem)_1fr_3rem]"
                >
                  <Link
                    to="/admin/spaces/$slug"
                    params={{ slug: d.slug }}
                    className="min-w-0 truncate text-sm font-semibold text-monk-ink underline-offset-2 hover:underline"
                    title={d.name}
                  >
                    {d.name}
                  </Link>
                  <span className="shrink-0 text-right font-display text-base text-monk-ink tabular-nums sm:order-3">
                    {formatValue(d.v, metric)}
                  </span>
                  <div
                    className="relative col-span-2 h-5 overflow-hidden rounded-full sm:col-span-1 sm:order-2 sm:h-6"
                    style={{
                      background: "color-mix(in oklab, var(--color-monk-paper) 70%, white)",
                      border: "1.5px solid var(--riso-ink)",
                    }}
                    aria-label={`${formatValue(d.v, metric)} ${metricLabel}`}
                  >
                    <div
                      className="absolute inset-y-0 left-0"
                      style={{
                        width: `${Math.max(pct, raw > 0 ? 4 : 0)}%`,
                        background:
                          "color-mix(in oklab, var(--riso-tangerine) 80%, var(--color-monk-paper))",
                        backgroundImage:
                          "radial-gradient(rgba(26,22,19,0.18) 0.8px, transparent 1.1px)",
                        backgroundSize: "6px 6px",
                        borderRight: raw > 0 ? "1.5px solid var(--riso-ink)" : "none",
                        transition: "width 250ms ease",
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {hiddenCount > 0 && !showAll && (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="rounded-full border border-monk-ink/30 px-3 py-1 text-xs font-semibold text-monk-ink hover:bg-monk-paper/60"
            >
              Show all {ranked.length}
            </button>
          </div>
        )}
        {showAll && ranked.length > TOP_N && (
          <div className="mt-3 flex justify-center">
            <button
              type="button"
              onClick={() => setShowAll(false)}
              className="rounded-full border border-monk-ink/30 px-3 py-1 text-xs font-semibold text-monk-ink hover:bg-monk-paper/60"
            >
              Show top {TOP_N}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}