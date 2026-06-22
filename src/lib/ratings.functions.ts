import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { FLAGS } from "@/lib/dimensions";
import { getKindQuestion } from "@/lib/space-kinds";
import {
  LANDMARK_SLUGS,
  SECRET_SLUGS,
  MASTER_SETS,
  philatelistTierFor,
  PHILATELIST_TIERS,
} from "@/lib/stickers";

const RATINGS_PER_STAMP = 1;
const REPEAT_WINDOW_MS = 2 * 60 * 60 * 1000;
const BURST_WINDOW_MS = 60 * 60 * 1000;
const MIN_COMPLETION_MS = 3_000;

const submitRatingSchema = z.object({
  spaceSlug: z.string().min(1).max(64),
  deviceId: z.string().uuid(),
  noise: z.number().int().min(1).max(5).nullable(),
  light: z.number().int().min(1).max(5).nullable(),
  crowd: z.number().int().min(1).max(5).nullable(),
  temp: z.number().int().min(1).max(5).nullable(),
  flags: z.array(z.string().max(64)).max(24).default([]),
  note: z.string().trim().max(280).nullable(),
  partial: z.boolean(),
  elapsedMs: z.number().int().min(MIN_COMPLETION_MS).max(60 * 60 * 1000),
  layout: z.enum(["chips", "slider", "wheel", "swipe", "pad"]),
});

export const submitRating = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => submitRatingSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    if ([data.noise, data.light, data.crowd, data.temp].every((value) => value === null)) {
      throw new Error("Answer at least one rating question");
    }

    const allowedFlags = new Set([
      ...FLAGS.map((flag) => flag.id),
      ...(getKindQuestion(data.spaceSlug)?.chips.map((chip) => chip.flag) ?? []),
    ]);
    if (new Set(data.flags).size !== data.flags.length || data.flags.some((flag) => !allowedFlags.has(flag))) {
      throw new Error("Rating contains an unknown option");
    }

    const { data: space, error: spaceErr } = await supabaseAdmin
      .from("spaces")
      .select("id")
      .eq("slug", data.spaceSlug)
      .maybeSingle();
    if (spaceErr) throw new Error("Could not look up space");
    if (!space) throw new Error("Unknown space");

    const now = Date.now();
    const repeatSince = new Date(now - REPEAT_WINDOW_MS).toISOString();
    const burstSince = new Date(now - BURST_WINDOW_MS).toISOString();
    const normalizedNote = data.note?.trim() || null;

    const [recentSameRes, recentDeviceRes, duplicateNoteRes] = await Promise.all([
      supabaseAdmin
        .from("ratings")
        .select("id", { count: "exact", head: true })
        .eq("space_id", space.id)
        .eq("device_id", data.deviceId)
        .gte("created_at", repeatSince),
      supabaseAdmin
        .from("ratings")
        .select("id", { count: "exact", head: true })
        .eq("device_id", data.deviceId)
        .gte("created_at", burstSince),
      normalizedNote && normalizedNote.length >= 20
        ? supabaseAdmin
            .from("ratings")
            .select("id", { count: "exact", head: true })
            .eq("note", normalizedNote)
            .gte("created_at", new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString())
        : Promise.resolve({ count: 0, error: null }),
    ]);

    if (recentSameRes.error || recentDeviceRes.error || duplicateNoteRes.error) {
      throw new Error("Could not check rating frequency");
    }

    const reasons: string[] = [];
    const repeated = (recentSameRes.count ?? 0) > 0;
    const burst = (recentDeviceRes.count ?? 0) >= 5;
    const duplicateNote = (duplicateNoteRes.count ?? 0) > 0;
    if (repeated) reasons.push("repeat within two hours");
    if (burst) reasons.push("rapid submission burst");
    if (duplicateNote) reasons.push("duplicate note");

    const includedInPublic = !repeated && !burst;
    const noteVisible = includedInPublic && !duplicateNote;

    const { error: insertErr } = await supabaseAdmin.from("ratings").insert({
      space_id: space.id,
      device_id: data.deviceId,
      noise: data.noise,
      light: data.light,
      crowd: data.crowd,
      temp: data.temp,
      flags: data.flags,
      note: normalizedNote,
      partial: data.partial,
      elapsed_ms: data.elapsedMs,
      layout: data.layout,
      included_in_public: includedInPublic,
      note_visible: noteVisible,
      review_reason: reasons.length > 0 ? reasons.join(", ") : null,
    });
    if (insertErr) throw new Error("Could not save rating");

    // Upsert device + bump rating_count
    const { data: existing } = await supabaseAdmin
      .from("devices")
      .select("rating_count")
      .eq("device_id", data.deviceId)
      .maybeSingle();

    if (existing) {
      await supabaseAdmin
        .from("devices")
        .update({
          last_seen_at: new Date().toISOString(),
          rating_count: (existing.rating_count ?? 0) + 1,
        })
        .eq("device_id", data.deviceId);
    } else {
      await supabaseAdmin.from("devices").insert({
        device_id: data.deviceId,
        rating_count: 1,
      });
    }

    return { ok: true as const, countedPublicly: includedInPublic };
  });

export const getSpaceBySlug = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ slug: z.string().min(1).max(64) }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: space, error } = await supabaseAdmin
      .from("spaces")
      .select("id, slug, name, zone, accent_hue")
      .eq("slug", data.slug)
      .maybeSingle();
    if (error) throw new Error("Could not load space");
    return space;
  });

export const getStampProgress = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ deviceId: z.string().min(8).max(64) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: spaces, error: spacesErr } = await supabaseAdmin
      .from("spaces")
      .select("id, slug, name, zone, accent_hue, display_order")
      .order("display_order");
    if (spacesErr) throw new Error("Could not load spaces");

    const { data: ratings, error: ratingsErr } = await supabaseAdmin
      .from("ratings")
      .select("space_id, flags, noise, created_at")
      .eq("device_id", data.deviceId)
      .eq("included_in_public", true);
    if (ratingsErr) throw new Error("Could not load progress");

    const counts = new Map<string, number>();
    let accessibleHits = 0;
    const lastStampedAt = new Map<string, string>();
    const noiseSum = new Map<string, { sum: number; n: number }>();
    for (const r of ratings ?? []) {
      counts.set(r.space_id, (counts.get(r.space_id) ?? 0) + 1);
      if (
        (r.flags ?? []).some(
          (f: string) => f === "step-free-ok" || f === "accessible-wc-locked",
        )
      ) {
        accessibleHits++;
      }
      const prev = lastStampedAt.get(r.space_id);
      if (!prev || (r.created_at as string) > prev) {
        lastStampedAt.set(r.space_id, r.created_at as string);
      }
      if (typeof r.noise === "number") {
        const cur = noiseSum.get(r.space_id) ?? { sum: 0, n: 0 };
        cur.sum += r.noise;
        cur.n += 1;
        noiseSum.set(r.space_id, cur);
      }
    }

    // Per-space device ranking: first appearance order of each unique device.
    const { data: firstRows } = await supabaseAdmin
      .from("ratings")
      .select("space_id, device_id, created_at")
      .eq("included_in_public", true)
      .order("created_at", { ascending: true });
    const rankBySpace = new Map<string, Map<string, number>>();
    for (const row of firstRows ?? []) {
      let m = rankBySpace.get(row.space_id);
      if (!m) {
        m = new Map<string, number>();
        rankBySpace.set(row.space_id, m);
      }
      if (!m.has(row.device_id)) {
        m.set(row.device_id, m.size + 1);
      }
    }

    const slugById = new Map<string, string>();
    for (const s of spaces ?? []) slugById.set(s.id, s.slug);

    const stamps = (spaces ?? []).map((s) => {
      const isAccessible = s.slug === "accessible";
      const progress = isAccessible ? accessibleHits : (counts.get(s.id) ?? 0);
      const unlocked = progress >= RATINGS_PER_STAMP;
      const myRank = rankBySpace.get(s.id)?.get(data.deviceId);
      const firstRater = unlocked && myRank === 1;
      const explorer = unlocked && typeof myRank === "number" && myRank >= 2 && myRank <= 10;
      const landmark = unlocked && LANDMARK_SLUGS.has(s.slug);
      const secretFind = unlocked && SECRET_SLUGS.has(s.slug);
      return {
        slug: s.slug,
        name: s.name,
        zone: s.zone,
        accentHue: Number(s.accent_hue),
        progress,
        unlocked,
        count: counts.get(s.id) ?? 0,
        lastStampedAt: lastStampedAt.get(s.id) ?? null,
        firstRater,
        explorer,
        landmark,
        secretFind,
      };
    });

    const unlockedSlugs = new Set(stamps.filter((s) => s.unlocked).map((s) => s.slug));
    const masterSets = MASTER_SETS.filter((set) =>
      set.slugs.every((slug) => unlockedSlugs.has(slug)),
    ).map((s) => ({ key: s.key, name: s.name }));
    const philatelistTier = philatelistTierFor(unlockedSlugs.size);

    // Attach philatelist sticker to the actual milestone stamp (the Nth
    // unlocked, in chronological order). Attach master stickers to the
    // last-unlocked stamp in each completed set.
    const unlockedInOrder = stamps
      .filter((s) => s.unlocked && s.lastStampedAt)
      .sort((a, b) => (a.lastStampedAt ?? "").localeCompare(b.lastStampedAt ?? ""));
    const philatelistBySlug = new Map<string, (typeof PHILATELIST_TIERS)[number]>();
    for (const tier of PHILATELIST_TIERS) {
      const milestone = unlockedInOrder[tier - 1];
      if (milestone) philatelistBySlug.set(milestone.slug, tier);
    }
    const masterBySlug = new Map<string, string>();
    for (const set of MASTER_SETS) {
      if (!set.slugs.every((slug) => unlockedSlugs.has(slug))) continue;
      const inSet = unlockedInOrder.filter((s) => set.slugs.includes(s.slug));
      const last = inSet[inSet.length - 1];
      if (last) masterBySlug.set(last.slug, set.name);
    }
    const stampsWithMilestones = stamps.map((s) => ({
      ...s,
      philatelist: philatelistBySlug.get(s.slug) ?? null,
      master: masterBySlug.get(s.slug) ? { setName: masterBySlug.get(s.slug)! } : null,
    }));

    return {
      ratingsPerStamp: RATINGS_PER_STAMP,
      totalRatings: ratings?.length ?? 0,
      stamps: stampsWithMilestones,
      philatelistTier,
      masterSets,
    };
  });

export const markPassportSeen = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ deviceId: z.string().min(8).max(64) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: existing } = await supabaseAdmin
      .from("devices")
      .select("device_id")
      .eq("device_id", data.deviceId)
      .maybeSingle();
    if (existing) {
      await supabaseAdmin
        .from("devices")
        .update({ has_seen_passport: true, last_seen_at: new Date().toISOString() })
        .eq("device_id", data.deviceId);
    } else {
      await supabaseAdmin.from("devices").insert({
        device_id: data.deviceId,
        has_seen_passport: true,
      });
    }
    return { ok: true as const };
  });

export const getSpaceRatingCount = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({
      spaceSlug: z.string().min(1).max(64),
      deviceId: z.string().min(8).max(64),
    }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: space } = await supabaseAdmin
      .from("spaces")
      .select("id")
      .eq("slug", data.spaceSlug)
      .maybeSingle();
    if (!space) return { count: 0 };
    const { count } = await supabaseAdmin
      .from("ratings")
      .select("id", { count: "exact", head: true })
      .eq("space_id", space.id)
      .eq("device_id", data.deviceId)
      .eq("included_in_public", true);
    return { count: count ?? 0 };
  });

export type MyRatingRow = {
  noise: number | null;
  light: number | null;
  crowd: number | null;
  temp: number | null;
  note: string | null;
  flags: string[];
  createdAt: string;
};

export const getMyRatingsForSpace = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({
      spaceSlug: z.string().min(1).max(64),
      deviceId: z.string().min(8).max(64),
    }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: space } = await supabaseAdmin
      .from("spaces")
      .select("id, slug, name, zone, accent_hue")
      .eq("slug", data.spaceSlug)
      .maybeSingle();
    if (!space) return { space: null, ratings: [] as MyRatingRow[] };
    const { data: rows, error } = await supabaseAdmin
      .from("ratings")
      .select("noise, light, crowd, temp, note, flags, created_at")
      .eq("space_id", space.id)
      .eq("device_id", data.deviceId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error("Could not load your ratings");
    return {
      space: {
        slug: space.slug,
        name: space.name,
        zone: space.zone,
        accentHue: Number(space.accent_hue),
      },
      ratings: (rows ?? []).map((r) => ({
        noise: r.noise,
        light: r.light,
        crowd: r.crowd,
        temp: r.temp,
        note: r.note,
        flags: (r.flags ?? []) as string[],
        createdAt: r.created_at as string,
      })) as MyRatingRow[],
    };
  });