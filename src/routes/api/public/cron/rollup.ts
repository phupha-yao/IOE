import { createFileRoute } from "@tanstack/react-router";

// Nightly rollup: for every fully-completed UTC day with raw ratings,
// upsert into space_aggregates_daily and delete the raw rows. Records
// each run in deletion_log.
export const Route = createFileRoute("/api/public/cron/rollup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // Authenticate the caller with a server-only secret. Never accept the
        // Supabase publishable/anon key here — it ships in the client bundle
        // and is trivially recoverable, so using it would let any visitor
        // trigger raw-rating deletion.
        const provided =
          request.headers.get("x-cron-secret") ??
          request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
          request.headers.get("apikey");
        const expected = process.env.CRON_SECRET;
        if (!expected || !provided || provided !== expected) {
          return new Response("Unauthorized", { status: 401 });
        }

        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

        // Today's UTC date (don't roll up today's still-collecting day).
        const today = new Date().toISOString().slice(0, 10);

        const { data: rows, error: readErr } = await supabaseAdmin
          .from("ratings")
          .select("space_id, created_at, noise, light, crowd, temp, flags, partial, included_in_public")
          .lt("created_at", today);
        if (readErr) return Response.json({ error: readErr.message }, { status: 500 });

        type Bucket = { space_id: string; day: string; count: number; partial: number;
          noiseS: number; noiseN: number; lightS: number; lightN: number;
          crowdS: number; crowdN: number; tempS: number; tempN: number;
          flags: Record<string, number> };
        const buckets = new Map<string, Bucket>();

        for (const r of (rows ?? []) as any[]) {
          if (!r.included_in_public) continue;
          const day = (r.created_at as string).slice(0, 10);
          const key = `${r.space_id}|${day}`;
          const b = buckets.get(key) ?? {
            space_id: r.space_id, day, count: 0, partial: 0,
            noiseS: 0, noiseN: 0, lightS: 0, lightN: 0, crowdS: 0, crowdN: 0,
            tempS: 0, tempN: 0, flags: {},
          };
          b.count++;
          if (r.partial) b.partial++;
          if (typeof r.noise === "number") { b.noiseS += r.noise; b.noiseN++; }
          if (typeof r.light === "number") { b.lightS += r.light; b.lightN++; }
          if (typeof r.crowd === "number") { b.crowdS += r.crowd; b.crowdN++; }
          if (typeof r.temp === "number") { b.tempS += r.temp; b.tempN++; }
          for (const f of (r.flags ?? []) as string[]) {
            const flags = b.flags as Record<string, number>;
            flags[f] = (flags[f] ?? 0) + 1;
          }
          buckets.set(key, b);
        }

        let periodStart = today;
        let periodEnd = today;
        for (const b of buckets.values()) {
          if (b.day < periodStart) periodStart = b.day;
          if (b.day > periodEnd) periodEnd = b.day;

          // Merge with existing aggregate row (if any).
          const { data: existing } = await supabaseAdmin
            .from("space_aggregates_daily")
            .select("*")
            .eq("space_id", b.space_id)
            .eq("day", b.day)
            .maybeSingle();

          const mergedFlags: Record<string, number> = { ...((existing?.flag_counts as any) ?? {}) };
          for (const [k, v] of Object.entries(b.flags)) mergedFlags[k] = (mergedFlags[k] ?? 0) + v;

          const payload = {
            space_id: b.space_id,
            day: b.day,
            ratings_count: (existing?.ratings_count ?? 0) + b.count,
            partial_count: (existing?.partial_count ?? 0) + b.partial,
            noise_sum: (existing?.noise_sum ?? 0) + b.noiseS,
            noise_n: (existing?.noise_n ?? 0) + b.noiseN,
            light_sum: (existing?.light_sum ?? 0) + b.lightS,
            light_n: (existing?.light_n ?? 0) + b.lightN,
            crowd_sum: (existing?.crowd_sum ?? 0) + b.crowdS,
            crowd_n: (existing?.crowd_n ?? 0) + b.crowdN,
            temp_sum: (existing?.temp_sum ?? 0) + b.tempS,
            temp_n: (existing?.temp_n ?? 0) + b.tempN,
            flag_counts: mergedFlags,
          };

          await supabaseAdmin
            .from("space_aggregates_daily")
            .upsert(payload, { onConflict: "space_id,day" });
        }

        const { error: delErr, count } = await supabaseAdmin
          .from("ratings")
          .delete({ count: "exact" })
          .lt("created_at", today);
        if (delErr) return Response.json({ error: delErr.message }, { status: 500 });

        await supabaseAdmin.from("deletion_log").insert({
          job_name: "nightly_rollup",
          period_start: periodStart,
          period_end: periodEnd,
          rows_deleted: count ?? 0,
          notes: `Aggregated ${buckets.size} space-day bucket(s).`,
        });

        return Response.json({ ok: true, rowsDeleted: count ?? 0, buckets: buckets.size });
      },
    },
  },
});