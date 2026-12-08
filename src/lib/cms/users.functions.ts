import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  guardStaffChange,
  highestRole,
  newStaffSchema,
  requireRole,
  staffRoleSchema,
  type StaffRole,
} from "./access";

export type StaffUser = {
  id: string;
  email: string;
  role: StaffRole | null;
  created_at: string;
  last_sign_in_at: string | null;
};

async function loadStaff(): Promise<StaffUser[]> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [users, roles] = await Promise.all([
    supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 500 }),
    supabaseAdmin.from("user_roles").select("user_id, role"),
  ]);
  if (users.error || roles.error) throw new Error("Unable to load users.");
  return users.data.users.map((u) => ({
    id: u.id,
    email: u.email ?? "",
    role: highestRole((roles.data ?? []).filter((r) => r.user_id === u.id).map((r) => r.role)),
    created_at: u.created_at,
    last_sign_in_at: u.last_sign_in_at ?? null,
  }));
}

async function record(
  actor: { id: string; email: string },
  action: string,
  target: { id: string; email: string },
  changes: Record<string, { from: string; to: string }>,
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  await supabaseAdmin.from("activity_log").insert({
    user_id: actor.id,
    user_email: actor.email,
    action,
    area: "user",
    item_id: target.id,
    item_title: target.email,
    changes,
  });
}

function actorEmail(claims: unknown) {
  if (claims && typeof claims === "object" && "email" in claims && typeof claims.email === "string")
    return claims.email;
  return "";
}

export const getUsersAndActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireRole(context.supabase, context.userId, "admin");
    const [users, log] = await Promise.all([
      loadStaff(),
      context.supabase
        .from("activity_log")
        .select("id, user_id, user_email, action, area, item_title, changes, created_at")
        .order("created_at", { ascending: false })
        .limit(1000),
    ]);
    if (log.error) throw new Error("Unable to load the activity log.");
    const activity = (log.data ?? []).map((row) => {
      const changes: { field: string; from: string; to: string }[] = [];
      if (row.changes && typeof row.changes === "object" && !Array.isArray(row.changes)) {
        for (const [field, value] of Object.entries(row.changes)) {
          if (value && typeof value === "object" && !Array.isArray(value))
            changes.push({
              field,
              from: typeof value["from"] === "string" ? value["from"] : "",
              to: typeof value["to"] === "string" ? value["to"] : "",
            });
        }
      }
      return {
        id: row.id,
        user_id: row.user_id,
        user_email: row.user_email,
        action: row.action,
        area: row.area,
        item_title: row.item_title,
        created_at: row.created_at,
        changes,
      };
    });
    return { users, activity };
  });

export const createStaffUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(newStaffSchema)
  .handler(async ({ data, context }) => {
    await requireRole(context.supabase, context.userId, "admin");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email.trim().toLowerCase();
    const created = await supabaseAdmin.auth.admin.createUser({
      email,
      password: data.password,
      email_confirm: true,
    });
    if (created.error || !created.data.user)
      throw new Error(
        created.error?.message.toLowerCase().includes("already")
          ? "A user with this email address already exists."
          : (created.error?.message ?? "Unable to create the user."),
      );
    const id = created.data.user.id;
    await supabaseAdmin.from("user_roles").delete().eq("user_id", id);
    const { error } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: id, role: data.role });
    if (error) throw new Error("The user was created but access could not be assigned.");
    await record(
      { id: context.userId, email: actorEmail(context.claims) },
      "created",
      { id, email },
      {
        role: { from: "", to: data.role },
      },
    );
    return { success: true };
  });

export const changeStaffUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.uuid(), role: staffRoleSchema.nullable() }))
  .handler(async ({ data, context }) => {
    await requireRole(context.supabase, context.userId, "admin");
    const staff = await loadStaff();
    const target = staff.find((u) => u.id === data.id);
    if (!target) throw new Error("This user no longer exists.");
    guardStaffChange({
      actorId: context.userId,
      targetId: target.id,
      targetRole: target.role,
      nextRole: data.role,
      adminCount: staff.filter((u) => u.role === "admin").length,
    });
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const actor = { id: context.userId, email: actorEmail(context.claims) };
    if (data.role === null) {
      const { error } = await supabaseAdmin.auth.admin.deleteUser(target.id);
      if (error) throw new Error("Unable to remove the user.");
      await record(actor, "deleted", target, {});
      return { success: true };
    }
    await supabaseAdmin.from("user_roles").delete().eq("user_id", target.id);
    const { error } = await supabaseAdmin
      .from("user_roles")
      .insert({ user_id: target.id, role: data.role });
    if (error) throw new Error("Unable to change access.");
    await record(actor, "updated", target, {
      role: { from: target.role ?? "", to: data.role },
    });
    return { success: true };
  });
