import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(_supabase: unknown, userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (error) throw new Error("Could not verify role");
  if (!data) throw new Error("Forbidden");
}

export const checkIsAdmin = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (error) throw new Error("Could not verify role");
    return { isAdmin: !!data };
  });

type SpaceRow = { id: string; slug: string; name: string; zone: string; display_order: number };
type AggRow = {
  space_id: string; day: string; ratings_count: number; partial_count: number;
  noise_sum: number; noise_n: number; light_sum: number; light_n: number;
  crowd_sum: number; crowd_n: number; temp_sum: number; temp_n: number;
  flag_counts: Record<string, number>;
};
type RawRow = {
  space_id: string; created_at: string; noise: number | null; light: number | null;
  crowd: number | null; temp: number | null; flags: string[] | null; partial: boolean;
};

function mean(sum: number, n: number) { return n > 0 ? sum / n : null; }

function reduceRaw(rows: RawRow[], since: string) {
  const out = new Map<string, { count: number; partial: number; noiseS: number; noiseN: number; lightS: number; lightN: number; crowdS: number; crowdN: number; tempS: number; tempN: number; flags: Record<string, number> }>();
  for (const r of rows) {
    if (r.created_at < since) continue;
    const cur = out.get(r.space_id) ?? { count: 0, partial: 0, noiseS: 0, noiseN: 0, lightS: 0, lightN: 0, crowdS: 0, crowdN: 0, tempS: 0, tempN: 0, flags: {} };
    cur.count++;
    if (r.partial) cur.partial++;
    if (typeof r.noise === "number") { cur.noiseS += r.noise; cur.noiseN++; }
    if (typeof r.light === "number") { cur.lightS += r.light; cur.lightN++; }
    if (typeof r.crowd === "number") { cur.crowdS += r.crowd; cur.crowdN++; }
    if (typeof r.temp === "number") { cur.tempS += r.temp; cur.tempN++; }
    for (const f of r.flags ?? []) cur.flags[f] = (cur.flags[f] ?? 0) + 1;
    out.set(r.space_id, cur);
  }
  return out;
}

function reduceAgg(rows: AggRow[], sinceDay: string | null) {
  const out = new Map<string, { count: number; partial: number; noiseS: number; noiseN: number; lightS: number; lightN: number; crowdS: number; crowdN: number; tempS: number; tempN: number; flags: Record<string, number> }>();
  for (const r of rows) {
    if (sinceDay && r.day < sinceDay) continue;
    const cur = out.get(r.space_id) ?? { count: 0, partial: 0, noiseS: 0, noiseN: 0, lightS: 0, lightN: 0, crowdS: 0, crowdN: 0, tempS: 0, tempN: 0, flags: {} };
    cur.count += r.ratings_count;
    cur.partial += r.partial_count;
    cur.noiseS += r.noise_sum; cur.noiseN += r.noise_n;
    cur.lightS += r.light_sum; cur.lightN += r.light_n;
    cur.crowdS += r.crowd_sum; cur.crowdN += r.crowd_n;
    cur.tempS += r.temp_sum; cur.tempN += r.temp_n;
    for (const [k, v] of Object.entries(r.flag_counts ?? {})) {
      cur.flags[k] = (cur.flags[k] ?? 0) + (v as number);
    }
    out.set(r.space_id, cur);
  }
  return out;
}

function combine(a: ReturnType<typeof reduceRaw>, b: ReturnType<typeof reduceAgg>) {
  const keys = new Set<string>([...a.keys(), ...b.keys()]);
  const out = new Map<string, ReturnType<typeof reduceRaw> extends Map<string, infer V> ? V : never>();
  for (const k of keys) {
    const x = a.get(k); const y = b.get(k);
    if (x && y) {
      out.set(k, {
        count: x.count + y.count, partial: x.partial + y.partial,
        noiseS: x.noiseS + y.noiseS, noiseN: x.noiseN + y.noiseN,
        lightS: x.lightS + y.lightS, lightN: x.lightN + y.lightN,
        crowdS: x.crowdS + y.crowdS, crowdN: x.crowdN + y.crowdN,
        tempS: x.tempS + y.tempS, tempN: x.tempN + y.tempN,
        flags: Object.entries(y.flags).reduce((acc, [k, v]) => { acc[k] = (acc[k] ?? 0) + v; return acc; }, { ...x.flags }),
      });
    } else {
      out.set(k, (x ?? y)!);
    }
  }
  return out;
}

export const listSpacesOverview = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: spaces } = await supabaseAdmin
      .from("spaces")
      .select("id, slug, name, zone, display_order")
      .order("display_order");
    const spaceList = (spaces ?? []) as SpaceRow[];

    const now = new Date();
    const since7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const since30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const day7 = since7.slice(0, 10);
    const day30 = since30.slice(0, 10);

    const { data: rawRows } = await supabaseAdmin
      .from("ratings")
      .select("space_id, created_at, noise, light, crowd, temp, flags, partial")
      .eq("included_in_public", true);
    const { data: aggRows } = await supabaseAdmin
      .from("space_aggregates_daily")
      .select("space_id, day, ratings_count, partial_count, noise_sum, noise_n, light_sum, light_n, crowd_sum, crowd_n, temp_sum, temp_n, flag_counts");

    const raw = (rawRows ?? []) as RawRow[];
    const agg = (aggRows ?? []) as unknown as AggRow[];

    const all = combine(reduceRaw(raw, "0000-01-01T00:00:00Z"), reduceAgg(agg, null));
    const last30 = combine(reduceRaw(raw, since30), reduceAgg(agg, day30));
    const last7 = combine(reduceRaw(raw, since7), reduceAgg(agg, day7));

    // Daily series for the last 14 days (raw rows + aggregate rows merged).
    const dayCounts = new Map<string, number>();
    const since14 = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
    const day14 = since14.toISOString().slice(0, 10);
    for (let i = 0; i < 14; i++) {
      const d = new Date(since14.getTime() + i * 24 * 60 * 60 * 1000)
        .toISOString().slice(0, 10);
      dayCounts.set(d, 0);
    }
    for (const r of raw) {
      const d = r.created_at.slice(0, 10);
      if (dayCounts.has(d)) dayCounts.set(d, (dayCounts.get(d) ?? 0) + 1);
    }
    for (const r of agg) {
      if (r.day < day14) continue;
      if (dayCounts.has(r.day)) dayCounts.set(r.day, (dayCounts.get(r.day) ?? 0) + r.ratings_count);
    }
    const daily = [...dayCounts.entries()].map(([day, count]) => ({ day, count }));

    // Distinct spaces with any rating in the last 7 days.
    const activeSpaces = new Set<string>();
    for (const [sid, v] of last7.entries()) if (v.count > 0) activeSpaces.add(sid);

    // Global top flags across all time.
    const globalFlags: Record<string, number> = {};
    for (const v of all.values()) {
      for (const [k, n] of Object.entries(v.flags)) {
        globalFlags[k] = (globalFlags[k] ?? 0) + n;
      }
    }
    const topFlags = Object.entries(globalFlags)
      .map(([flag, count]) => ({ flag, count }))
      .sort((a, b) => b.count - a.count);

    return {
      spaces: spaceList.map((s) => {
        const a = all.get(s.id);
        const b = last30.get(s.id);
        const c = last7.get(s.id);
        return {
          slug: s.slug, name: s.name, zone: s.zone,
          total: a?.count ?? 0,
          last30: b?.count ?? 0,
          last7: c?.count ?? 0,
          noiseAvg: a ? mean(a.noiseS, a.noiseN) : null,
          lightAvg: a ? mean(a.lightS, a.lightN) : null,
          crowdAvg: a ? mean(a.crowdS, a.crowdN) : null,
          tempAvg: a ? mean(a.tempS, a.tempN) : null,
        };
      }),
      daily,
      activeSpaces7d: activeSpaces.size,
      topFlags,
    };
  });

export const getSpaceAggregates = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(64) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: space } = await supabaseAdmin
      .from("spaces")
      .select("id, slug, name, zone")
      .eq("slug", data.slug)
      .maybeSingle();
    if (!space) throw new Error("Unknown space");

    const { data: rawRows } = await supabaseAdmin
      .from("ratings")
      .select("space_id, created_at, noise, light, crowd, temp, flags, partial, note")
      .eq("space_id", space.id)
      .eq("included_in_public", true)
      .eq("note_visible", true)
      .order("created_at", { ascending: false });
    const { data: aggRows } = await supabaseAdmin
      .from("space_aggregates_daily")
      .select("space_id, day, ratings_count, partial_count, noise_sum, noise_n, light_sum, light_n, crowd_sum, crowd_n, temp_sum, temp_n, flag_counts")
      .eq("space_id", space.id)
      .order("day", { ascending: false });

    const raw = (rawRows ?? []) as Array<RawRow & { note: string | null }>;
    const agg = (aggRows ?? []) as unknown as AggRow[];

    const all = combine(reduceRaw(raw, "0000-01-01T00:00:00Z"), reduceAgg(agg, null)).get(space.id);
    const flags = Object.entries(all?.flags ?? {})
      .map(([flag, count]) => ({ flag, count }))
      .sort((a, b) => b.count - a.count);

    const notes = raw
      .filter((r) => r.note && r.note.trim().length > 0)
      .slice(0, 30)
      .map((r) => ({ note: r.note as string, createdAt: r.created_at }));

    return {
      space: { slug: space.slug, name: space.name, zone: space.zone },
      total: all?.count ?? 0,
      partial: all?.partial ?? 0,
      noiseAvg: all ? mean(all.noiseS, all.noiseN) : null,
      lightAvg: all ? mean(all.lightS, all.lightN) : null,
      crowdAvg: all ? mean(all.crowdS, all.crowdN) : null,
      tempAvg: all ? mean(all.tempS, all.tempN) : null,
      flags,
      notes,
      rawCount: raw.length,
      aggregateDays: agg.length,
      daily: (() => {
        const now = new Date();
        const since = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
        const sinceDay = since.toISOString().slice(0, 10);
        const m = new Map<string, number>();
        for (let i = 0; i < 14; i++) {
          const d = new Date(since.getTime() + i * 24 * 60 * 60 * 1000)
            .toISOString().slice(0, 10);
          m.set(d, 0);
        }
        for (const r of raw) {
          const d = r.created_at.slice(0, 10);
          if (m.has(d)) m.set(d, (m.get(d) ?? 0) + 1);
        }
        for (const r of agg) {
          if (r.day < sinceDay) continue;
          if (m.has(r.day)) m.set(r.day, (m.get(r.day) ?? 0) + r.ratings_count);
        }
        return [...m.entries()].map(([day, count]) => ({ day, count }));
      })(),
    };
  });

export const listAdmins = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roles } = await supabaseAdmin
      .from("user_roles")
      .select("user_id, created_at")
      .eq("role", "admin");
    const list = (roles ?? []) as Array<{ user_id: string; created_at: string }>;
    const out: Array<{ userId: string; email: string | null; createdAt: string }> = [];
    for (const r of list) {
      const { data } = await supabaseAdmin.auth.admin.getUserById(r.user_id);
      out.push({ userId: r.user_id, email: data?.user?.email ?? null, createdAt: r.created_at });
    }
    return { admins: out, selfUserId: context.userId };
  });

export const inviteAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ email: z.string().email().max(254) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // See if a user already exists
    const { data: list } = await supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 200 });
    let user = list?.users.find((u) => u.email?.toLowerCase() === data.email.toLowerCase()) ?? null;

    if (!user) {
      const { data: invited, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email);
      if (error) throw new Error(error.message);
      user = invited.user;
    }
    if (!user) throw new Error("Could not create or find user");

    const { error: roleErr } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: user.id, role: "admin" });
    if (roleErr && !roleErr.message.includes("duplicate")) throw new Error(roleErr.message);

    return { ok: true as const };
  });

export const revokeAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ userId: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    if (data.userId === context.userId) throw new Error("You cannot remove yourself");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("user_roles")
      .delete()
      .eq("user_id", data.userId)
      .eq("role", "admin");
    if (error) throw new Error(error.message);
    return { ok: true as const };
  });

export const getDeletionLog = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data } = await supabaseAdmin
      .from("deletion_log")
      .select("id, job_name, ran_at, period_start, period_end, rows_deleted, notes")
      .order("ran_at", { ascending: false })
      .limit(60);
    return { entries: data ?? [] };
  });

export const getRetentionStatus = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const [rawRes, oldestRes, lastLogRes, olderRes] = await Promise.all([
      supabaseAdmin.from("ratings").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("ratings").select("created_at").order("created_at", { ascending: true }).limit(1).maybeSingle(),
      supabaseAdmin
        .from("deletion_log")
        .select("ran_at, rows_deleted, period_start, period_end")
        .eq("job_name", "aggregate_and_purge_ratings")
        .order("ran_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabaseAdmin
        .from("ratings")
        .select("id", { count: "exact", head: true })
        .lt("created_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()),
    ]);

    // Next scheduled run: 03:15 UTC daily.
    const now = new Date();
    const next = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 3, 15, 0));
    if (next.getTime() <= now.getTime()) next.setUTCDate(next.getUTCDate() + 1);

    return {
      rawCount: rawRes.count ?? 0,
      olderThan7Count: olderRes.count ?? 0,
      oldestRawAt: oldestRes.data?.created_at ?? null,
      lastRun: lastLogRes.data
        ? { ranAt: lastLogRes.data.ran_at, rowsDeleted: lastLogRes.data.rows_deleted }
        : null,
      nextScheduledAt: next.toISOString(),
    };
  });

export const runPurgeNow = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z.object({ mode: z.enum(["older_than_7d", "all"]) }).parse(d)
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cutoff =
      data.mode === "all"
        ? new Date().toISOString()
        : new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const { data: result, error } = await supabaseAdmin.rpc("aggregate_and_purge_ratings", { cutoff });
    if (error) throw new Error(error.message);
    return { rowsDeleted: (result as number) ?? 0 };
  });

export const listFlaggedRatings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("ratings")
      .select("id, created_at, device_id, noise, light, crowd, temp, note, included_in_public, note_visible, review_reason, spaces(name, zone)")
      .or("review_reason.not.is.null,included_in_public.eq.false,note_visible.eq.false")
      .is("moderated_at", null)
      .order("created_at", { ascending: false })
      .limit(100);
    if (error) throw new Error("Could not load flagged ratings");
    return {
      ratings: (data ?? []).map((row) => ({
        ...row,
        device_id: `${row.device_id.slice(0, 8)}…`,
      })),
    };
  });

export const moderateRating = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) =>
    z.object({
      ratingId: z.string().uuid(),
      includedInPublic: z.boolean(),
      noteVisible: z.boolean(),
      reason: z.string().trim().min(1).max(280),
    }).parse(data),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    const { error: updateError } = await supabaseAdmin
      .from("ratings")
      .update({
        included_in_public: data.includedInPublic,
        note_visible: data.noteVisible && data.includedInPublic,
        review_reason: data.reason,
        moderated_at: now,
        moderated_by: context.userId,
      })
      .eq("id", data.ratingId);
    if (updateError) throw new Error("Could not update rating");

    const { error: logError } = await supabaseAdmin.from("rating_moderation_log").insert({
      rating_id: data.ratingId,
      actor_id: context.userId,
      included_in_public: data.includedInPublic,
      note_visible: data.noteVisible && data.includedInPublic,
      reason: data.reason,
    });
    if (logError) throw new Error("Rating updated, but the audit log could not be saved");
    return { ok: true as const };
  });