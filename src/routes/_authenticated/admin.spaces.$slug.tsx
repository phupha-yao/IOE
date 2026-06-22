import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { getSpaceAggregates } from "@/lib/admin.functions";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { FLAGS } from "@/lib/dimensions";

export const Route = createFileRoute("/_authenticated/admin/spaces/$slug")({
  component: SpaceDetail,
});

function fmt(n: number | null) { return n == null ? "," : n.toFixed(2); }
function shortDay(iso: string) {
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" });
}

function SpaceDetail() {
  const { slug } = Route.useParams();
  const fetcher = useServerFn(getSpaceAggregates);
  const q = useQuery({ queryKey: ["admin-space", slug], queryFn: () => fetcher({ data: { slug } }) });

  if (q.isLoading) return <p className="text-monk-ink/75">Loading.</p>;
  if (q.isError || !q.data) return <p className="text-red-700">Could not load space.</p>;

  const d = q.data;
  const dims = [
    { dim: "Noise", value: d.noiseAvg ?? 0, fill: "oklch(0.62 0.14 30)" },
    { dim: "Light", value: d.lightAvg ?? 0, fill: "oklch(0.62 0.14 80)" },
    { dim: "Crowd", value: d.crowdAvg ?? 0, fill: "oklch(0.62 0.14 145)" },
    { dim: "Temp",  value: d.tempAvg  ?? 0, fill: "oklch(0.62 0.14 250)" },
  ];
  return (
    <div>
      <Link to="/admin" className="text-sm text-monk-ink/75 underline">Back to overview</Link>
      <h1 className="mt-2 font-display text-3xl text-monk-ink">{d.space.name}</h1>
      <p className="text-sm text-monk-ink/75">{d.space.zone}</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { k: "Total ratings", v: String(d.total) },
          { k: "Partial", v: String(d.partial) },
          { k: "Noise avg", v: fmt(d.noiseAvg) },
          { k: "Light avg", v: fmt(d.lightAvg) },
          { k: "Crowd avg", v: fmt(d.crowdAvg) },
          { k: "Temp avg", v: fmt(d.tempAvg) },
          { k: "Raw rows", v: String(d.rawCount) },
          { k: "Aggregate days", v: String(d.aggregateDays) },
        ].map((s) => (
          <div key={s.k} className="rounded-xl border border-monk-ink/10 bg-white px-3 py-2">
            <div className="text-[11px] uppercase tracking-wide text-monk-ink/75">{s.k}</div>
            <div className="font-display text-xl text-monk-ink">{s.v}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-monk-ink/10 bg-white p-4">
          <h2 className="font-display text-lg text-monk-ink">Ratings per day, last 14 days</h2>
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer>
              <AreaChart data={d.daily ?? []} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="spaceDailyFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--riso-lime, #c8e85f)" stopOpacity={0.9} />
                    <stop offset="100%" stopColor="var(--riso-lime, #c8e85f)" stopOpacity={0.15} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,22,19,0.1)" />
                <XAxis dataKey="day" tickFormatter={shortDay} stroke="rgba(26,22,19,0.75)" fontSize={11} />
                <YAxis allowDecimals={false} stroke="rgba(26,22,19,0.75)" fontSize={11} width={28} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: "rgba(26,22,19,0.2)", fontSize: 12 }}
                  labelFormatter={(l) => shortDay(String(l))} />
                <Area type="monotone" dataKey="count" stroke="var(--riso-ink, #1a1613)" strokeWidth={2} fill="url(#spaceDailyFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-xl border border-monk-ink/10 bg-white p-4">
          <h2 className="font-display text-lg text-monk-ink">Sensory averages</h2>
          <p className="mt-1 text-xs text-monk-ink/75">Scale 1 to 5.</p>
          <div className="mt-3 h-56 w-full">
            <ResponsiveContainer>
              <BarChart data={dims} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(26,22,19,0.1)" />
                <XAxis dataKey="dim" stroke="rgba(26,22,19,0.75)" fontSize={11} />
                <YAxis domain={[0, 5]} stroke="rgba(26,22,19,0.75)" fontSize={11} width={28} />
                <Tooltip contentStyle={{ borderRadius: 8, borderColor: "rgba(26,22,19,0.2)", fontSize: 12 }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {dims.map((row, i) => (
                    <Cell key={i} fill={row.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <h2 className="mt-8 font-display text-xl text-monk-ink">Top flags</h2>
      <ul className="mt-2 divide-y divide-monk-ink/10 rounded-xl border border-monk-ink/10 bg-white">
        {d.flags.length === 0 && <li className="px-3 py-2 text-sm text-monk-ink/75">None yet.</li>}
        {d.flags.map((f) => {
          const meta = FLAGS.find((x) => x.id === f.flag);
          return (
            <li key={f.flag} className="flex justify-between px-3 py-2 text-sm">
              <span className="text-monk-ink">
                {meta?.glyph ? <span className="mr-2" aria-hidden="true">{meta.glyph}</span> : null}
                {meta?.label ?? f.flag}
              </span>
              <span className="text-monk-ink/75">{f.count}</span>
            </li>
          );
        })}
      </ul>

      <h2 className="mt-8 font-display text-xl text-monk-ink">Recent notes</h2>
      <p className="text-xs text-monk-ink/75">Anonymous, raw rows only. Cleared on nightly rollup.</p>
      <ul className="mt-2 space-y-2">
        {d.notes.length === 0 && <li className="text-sm text-monk-ink/75">No notes yet.</li>}
        {d.notes.map((n, i) => (
          <li key={i} className="rounded-xl border border-monk-ink/10 bg-white px-3 py-2 text-sm">
            <div className="text-monk-ink">{n.note}</div>
            <div className="mt-1 text-[11px] text-monk-ink/75">{new Date(n.createdAt).toLocaleString()}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}