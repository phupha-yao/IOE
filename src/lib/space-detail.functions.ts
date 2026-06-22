import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const WINDOW_DAYS = 30;
const MIN_N_FOR_LABEL = 5;
const DISAGREE_STDEV = 0.9;
const DISAGREE_SPREAD = 3;
const MIN_N_PER_BUCKET = 3;
const PEAK_DELTA = 0.4;

export type DimKey = "noise" | "light" | "crowd" | "temp";

const LABELS: Record<DimKey, [string, string, string, string, string]> = {
  noise: ["silent", "hushed", "chatty", "loud", "deafening"],
  light: ["dim", "moody", "comfortable", "bright", "harsh"],
  crowd: ["empty", "sparse", "steady", "busy", "packed"],
  temp:  ["freezing", "cool", "just-right", "warm", "hot"],
};

export type DaypartKey = "morning" | "midday" | "afternoon" | "evening";
export const DAYPART_ORDER: DaypartKey[] = ["morning", "midday", "afternoon", "evening"];

function bucketOf(hour: number): DaypartKey | null {
  if (hour >= 8 && hour < 12) return "morning";
  if (hour >= 12 && hour < 15) return "midday";
  if (hour >= 15 && hour < 18) return "afternoon";
  if (hour >= 18 && hour < 22) return "evening";
  return null;
}

export type Aggregate = {
  key: DimKey;
  n: number;
  mean: number | null;
  stdev: number | null;
  histogram: [number, number, number, number, number];
  label: string | null;
  disagree: boolean;
  dayparts: Record<DaypartKey, {
    n: number;
    mean: number | null;
    histogram: [number, number, number, number, number];
  }>;
  peakDaypart: DaypartKey | null;
  peakDayparts: DaypartKey[];
};

export type SpaceFact = {
  key: string;
  label: string;
  icon: string | null;
  display_order: number;
};

export type SpaceDetail = {
  space: {
    slug: string;
    name: string;
    zone: string;
    accentHue: number;
    imageUrl: string | null;
  };
  facts: SpaceFact[];
  aggregates: Aggregate[];
  recentNotes: { note: string; createdAt: string }[];
  totalRatings: number;
  windowDays: number;
  flagCounts: { id: string; count: number }[];
};

function aggregate(
  key: DimKey,
  samples: { value: number; at: string }[],
): Aggregate {
  const filtered = samples.filter((s) => typeof s.value === "number");
  const n = filtered.length;
  const histogram: [number, number, number, number, number] = [0, 0, 0, 0, 0];
  for (const { value: v } of filtered) {
    const i = Math.max(1, Math.min(5, Math.round(v))) - 1;
    histogram[i]++;
  }
  const emptyDayparts: Aggregate["dayparts"] = {
    morning: { n: 0, mean: null, histogram: [0,0,0,0,0] },
    midday: { n: 0, mean: null, histogram: [0,0,0,0,0] },
    afternoon: { n: 0, mean: null, histogram: [0,0,0,0,0] },
    evening: { n: 0, mean: null, histogram: [0,0,0,0,0] },
  };
  if (n === 0) {
    return {
      key, n, mean: null, stdev: null, histogram, label: null, disagree: false,
      dayparts: emptyDayparts, peakDaypart: null, peakDayparts: [],
    };
  }
  const mean = filtered.reduce((a, b) => a + b.value, 0) / n;
  const variance = filtered.reduce((acc, s) => acc + (s.value - mean) ** 2, 0) / n;
  const stdev = Math.sqrt(variance);
  const values = filtered.map((s) => s.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const disagree = n >= MIN_N_FOR_LABEL && (stdev > DISAGREE_STDEV || max - min >= DISAGREE_SPREAD);
  const label = n < MIN_N_FOR_LABEL || disagree
    ? null
    : LABELS[key][Math.max(0, Math.min(4, Math.round(mean) - 1))];

  // Daypart buckets (UTC ~= London, close enough for an indicator).
  const buckets: Record<DaypartKey, number[]> = {
    morning: [], midday: [], afternoon: [], evening: [],
  };
  const bucketHistos: Record<DaypartKey, [number, number, number, number, number]> = {
    morning: [0,0,0,0,0], midday: [0,0,0,0,0], afternoon: [0,0,0,0,0], evening: [0,0,0,0,0],
  };
  for (const s of filtered) {
    const hr = new Date(s.at).getUTCHours();
    const b = bucketOf(hr);
    if (b) {
      buckets[b].push(s.value);
      const i = Math.max(1, Math.min(5, Math.round(s.value))) - 1;
      bucketHistos[b][i]++;
    }
  }
  const dayparts: Aggregate["dayparts"] = {
    morning: { n: 0, mean: null, histogram: bucketHistos.morning },
    midday: { n: 0, mean: null, histogram: bucketHistos.midday },
    afternoon: { n: 0, mean: null, histogram: bucketHistos.afternoon },
    evening: { n: 0, mean: null, histogram: bucketHistos.evening },
  };
  let peakDaypart: DaypartKey | null = null;
  let peakMean = -Infinity;
  for (const b of DAYPART_ORDER) {
    const vs = buckets[b];
    if (vs.length === 0) continue;
    const bm = vs.reduce((a, v) => a + v, 0) / vs.length;
    dayparts[b] = { n: vs.length, mean: bm, histogram: bucketHistos[b] };
    if (vs.length >= MIN_N_PER_BUCKET && bm > peakMean) {
      peakMean = bm;
      peakDaypart = b;
    }
  }
  // Only flag a peak if it actually stands out vs. the overall mean.
  if (peakDaypart && peakMean - mean < PEAK_DELTA) peakDaypart = null;

  // All dayparts that meaningfully exceed the overall mean (ordered by mean desc).
  const peakDayparts: DaypartKey[] = DAYPART_ORDER
    .filter((b) => {
      const dp = dayparts[b];
      return dp.n >= MIN_N_PER_BUCKET && dp.mean !== null && dp.mean - mean >= PEAK_DELTA;
    })
    .sort((a, z) => (dayparts[z].mean! - dayparts[a].mean!));

  return { key, n, mean, stdev, histogram, label, disagree, dayparts, peakDaypart, peakDayparts };
}

export const getSpaceDetail = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ spaceSlug: z.string().min(1).max(64) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: space, error: spaceErr } = await supabaseAdmin
      .from("spaces")
      .select("id, slug, name, zone, accent_hue, image_url")
      .eq("slug", data.spaceSlug)
      .maybeSingle();
    if (spaceErr) throw new Error("Could not load space");
    if (!space) throw new Error("Unknown space");

    const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();

    const [factsRes, ratingsRes] = await Promise.all([
      supabaseAdmin
        .from("space_facts")
        .select("key, label, icon, display_order")
        .eq("space_id", space.id)
        .order("display_order"),
      supabaseAdmin
        .from("ratings")
        .select("noise, light, crowd, temp, note, flags, created_at, note_visible")
        .eq("space_id", space.id)
        .eq("included_in_public", true)
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .limit(200),
    ]);

    if (factsRes.error) throw new Error("Could not load facts");
    if (ratingsRes.error) throw new Error("Could not load ratings");

    const rows = ratingsRes.data ?? [];
    const aggregates: Aggregate[] = (["noise", "light", "crowd", "temp"] as DimKey[]).map((k) =>
      aggregate(
        k,
        rows
          .filter((r) => r[k] != null)
          .map((r) => ({ value: r[k] as number, at: r.created_at as string })),
      ),
    );
    const recentNotes = rows
      .filter((r) => r.note_visible && r.note && r.note.trim().length > 0)
      .slice(0, 3)
      .map((r) => ({ note: r.note as string, createdAt: r.created_at as string }));

    const flagTally = new Map<string, number>();
    for (const r of rows) {
      const fs = (r as { flags?: string[] | null }).flags ?? [];
      for (const f of fs) flagTally.set(f, (flagTally.get(f) ?? 0) + 1);
    }
    const flagCounts = Array.from(flagTally.entries())
      .map(([id, count]) => ({ id, count }))
      .sort((a, b) => b.count - a.count);

    const detail: SpaceDetail = {
      space: {
        slug: space.slug,
        name: space.name,
        zone: space.zone,
        accentHue: Number(space.accent_hue),
        imageUrl: space.image_url ?? null,
      },
      facts: (factsRes.data ?? []) as SpaceFact[],
      aggregates,
      recentNotes,
      totalRatings: rows.length,
      windowDays: WINDOW_DAYS,
      flagCounts,
    };
    return detail;
  });

export type SpaceSummary = {
  slug: string;
  name: string;
  zone: string;
  accentHue: number;
  imageUrl: string | null;
  totalRatings: number;
  lastRatedAt: string | null;
};

export const listSpaces = createServerFn({ method: "GET" })
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: spaces, error } = await supabaseAdmin
      .from("spaces")
      .select("id, slug, name, zone, accent_hue, image_url, display_order")
      .order("display_order");
    if (error) throw new Error("Could not load spaces");

    const since = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
    const { data: ratings, error: rErr } = await supabaseAdmin
      .from("ratings")
      .select("space_id, created_at")
      .gte("created_at", since)
      .eq("included_in_public", true);
    if (rErr) throw new Error("Could not load ratings");

    const counts = new Map<string, { n: number; last: string | null }>();
    for (const r of ratings ?? []) {
      const entry = counts.get(r.space_id as string) ?? { n: 0, last: null };
      entry.n++;
      const created = r.created_at as string;
      if (!entry.last || created > entry.last) entry.last = created;
      counts.set(r.space_id as string, entry);
    }

    const summaries: SpaceSummary[] = (spaces ?? []).map((s) => {
      const c = counts.get(s.id);
      return {
        slug: s.slug,
        name: s.name,
        zone: s.zone,
        accentHue: Number(s.accent_hue),
        imageUrl: s.image_url ?? null,
        totalRatings: c?.n ?? 0,
        lastRatedAt: c?.last ?? null,
      };
    });
    return summaries;
  });

export type AiSearchHit = { slug: string; reason: string };

export const searchSpaces = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ query: z.string().min(2).max(140) }).parse(data),
  )
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) throw new Error("AI search is unavailable right now.");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: spaces, error } = await supabaseAdmin
      .from("spaces")
      .select("id, slug, name, zone");
    if (error) throw new Error("Could not load spaces");

    const { data: facts } = await supabaseAdmin
      .from("space_facts")
      .select("space_id, label");
    const factsBySpace = new Map<string, string[]>();
    for (const f of facts ?? []) {
      const list = factsBySpace.get(f.space_id as string) ?? [];
      list.push(f.label as string);
      factsBySpace.set(f.space_id as string, list);
    }

    const catalog = (spaces ?? []).map((s) => ({
      slug: s.slug,
      name: s.name,
      floor: s.zone,
      facts: factsBySpace.get(s.id) ?? [],
    }));

    const system = `You help library visitors find the right space. You are given a JSON catalog of spaces in the IOE Library and a user query. Return the 1-5 best matches ranked by relevance. Each match must include the exact "slug" from the catalog and a short "reason" (max 90 chars, no marketing fluff). If nothing matches well, return an empty array. Reply with JSON only: {"matches":[{"slug":"...","reason":"..."}]}.`;

    const userPrompt = `Catalog:\n${JSON.stringify(catalog)}\n\nQuery: ${data.query}`;

    const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Lovable-API-Key": apiKey,
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: system },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (res.status === 429) throw new Error("Search is rate-limited. Try again in a moment.");
    if (res.status === 402) throw new Error("AI search credits exhausted.");
    if (!res.ok) throw new Error("Search failed.");
    const body = await res.json();
    const content = body?.choices?.[0]?.message?.content ?? "{}";
    let parsed: { matches?: AiSearchHit[] } = {};
    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = { matches: [] };
    }
    const validSlugs = new Set(catalog.map((c) => c.slug));
    const matches = (parsed.matches ?? [])
      .filter((m) => m && typeof m.slug === "string" && validSlugs.has(m.slug))
      .slice(0, 5)
      .map((m) => ({ slug: m.slug, reason: (m.reason ?? "").slice(0, 140) }));
    return { matches } as { matches: AiSearchHit[] };
  });