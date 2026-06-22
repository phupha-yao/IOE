import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const submitSchema = z.object({
  kind: z.enum(["bug", "suggestion"]),
  message: z.string().trim().min(1).max(4000),
  contact: z.string().trim().max(200).optional().nullable(),
  path: z.string().max(500).optional().nullable(),
  userAgent: z.string().max(500).optional().nullable(),
  deviceId: z.string().max(100).optional().nullable(),
});

export const submitFeedback = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => submitSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("feedback").insert({
      kind: data.kind,
      message: data.message,
      contact: data.contact || null,
      path: data.path || null,
      user_agent: data.userAgent || null,
      device_id: data.deviceId || null,
    });
    if (error) throw new Error("Could not save feedback");
    return { ok: true as const };
  });

export const listFeedback = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { data, error } = await supabaseAdmin
      .from("feedback")
      .select("id, kind, message, contact, path, user_agent, device_id, status, created_at")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) throw new Error("Could not load feedback");
    return { items: data ?? [] };
  });

const statusSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["new", "triaged", "resolved", "wontfix"]),
});

export const updateFeedbackStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => statusSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: isAdmin } = await supabaseAdmin.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!isAdmin) throw new Error("Forbidden");
    const { error } = await supabaseAdmin
      .from("feedback")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error("Could not update");
    return { ok: true as const };
  });