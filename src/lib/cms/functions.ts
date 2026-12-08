import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { enquirySchema, recordSchema, validateMenu } from "./validation";
import { resolvePublishedMedia } from "./published-media";
export type CmsRecord = Database["public"]["Tables"]["cms_records"]["Row"];
export const getPublicContent = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const client = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`)
          h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const { data, error } = await client
    .from("cms_records")
    .select("*")
    .eq("published", true)
    .order("position")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw new Error("Website content could not be loaded.");
  return resolvePublishedMedia(data ?? [], async (path) => {
    // The anonymous query above determines which records are public before
    // privileged storage access is used. Never accept a caller-supplied path.
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: signed } = await supabaseAdmin.storage
      .from("samaj-media")
      .createSignedUrl(path, 3600);
    return signed?.signedUrl ?? "";
  });
});
export const contentQuery = queryOptions({
  queryKey: ["public-content"],
  queryFn: () => getPublicContent(),
  staleTime: 60000,
});
export const getAdminContent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!admin) throw new Error("This account does not have administrator access.");
    const [records, enquiries] = await Promise.all([
      context.supabase.from("cms_records").select("*").order("position").limit(1000),
      context.supabase
        .from("contact_enquiries")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);
    if (records.error || enquiries.error) throw new Error("Unable to load management data.");
    return { records: records.data ?? [], enquiries: enquiries.data ?? [] };
  });
export const saveRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(recordSchema)
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!admin) throw new Error("Administrator access required.");
    validateMenu(data.kind, data.slug);
    const { id, ...fields } = data;
    const payload = id ? { ...fields, id } : fields;
    const { error } = await context.supabase.from("cms_records").upsert(payload);
    if (error) throw new Error(error.message);
    return { success: true };
  });
export const deleteRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.uuid())
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!admin) throw new Error("Administrator access required.");
    const { error } = await context.supabase.from("cms_records").delete().eq("id", data);
    if (error) throw new Error(error.message);
    return { success: true };
  });
export const updateEnquiry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid(), action: z.enum(["read", "resolved", "delete"]) }))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!admin) throw new Error("Administrator access required.");
    const query = context.supabase.from("contact_enquiries");
    const { error } =
      data.action === "delete"
        ? await query.delete().eq("id", data.id)
        : await query.update({ status: data.action }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { success: true };
  });
export const sendEnquiry = createServerFn({ method: "POST" })
  .inputValidator(enquirySchema)
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const normalized = data.email.trim().toLowerCase();
    const buffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
    const key = Array.from(new Uint8Array(buffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    const { data: allowed, error: rateError } = await supabaseAdmin.rpc("check_enquiry_rate", {
      _key: key,
    });
    if (rateError) throw new Error("Unable to send your enquiry.");
    if (!allowed) throw new Error("Please wait two minutes before sending another enquiry.");
    const { website, ...fields } = data;
    const { error } = await supabaseAdmin
      .from("contact_enquiries")
      .insert({ ...fields, email: normalized });
    if (error) throw new Error("Your enquiry could not be sent. Please try again.");
    return { success: true };
  });
