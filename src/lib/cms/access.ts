import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export type StaffRole = "admin" | "editor";
export const staffRoleSchema = z.enum(["admin", "editor"]);
export const roleLabels: Record<StaffRole, string> = {
  admin: "Administrator",
  editor: "Content editor",
};
export const newStaffSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(12, "Use at least 12 characters").max(72),
  role: staffRoleSchema,
});
/** Sections of the management dashboard only administrators may open. */
export const adminOnlySections = ["enquiries", "users", "activity"];
export function canOpenSection(role: StaffRole, section: string) {
  return role === "admin" || !adminOnlySections.includes(section);
}
export function highestRole(roles: readonly string[]): StaffRole | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("editor")) return "editor";
  return null;
}
/** nextRole null means the user is being removed. */
export function guardStaffChange(input: {
  actorId: string;
  targetId: string;
  targetRole: StaffRole | null;
  nextRole: StaffRole | null;
  adminCount: number;
}) {
  if (input.actorId === input.targetId && input.nextRole !== "admin")
    throw new Error("You cannot remove or lower your own administrator access.");
  if (input.targetRole === "admin" && input.nextRole !== "admin" && input.adminCount <= 1)
    throw new Error("At least one administrator must remain.");
}
export async function requireRole(
  client: SupabaseClient<Database>,
  userId: string,
  need: "staff" | "admin",
): Promise<StaffRole> {
  const { data } = await client.from("user_roles").select("role").eq("user_id", userId);
  const role = highestRole((data ?? []).map((r) => r.role));
  if (!role) throw new Error("This account does not have access to the management dashboard.");
  if (need === "admin" && role !== "admin") throw new Error("Administrator access required.");
  return role;
}
