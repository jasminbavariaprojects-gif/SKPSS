import { describe, expect, it } from "vitest";
import { canOpenSection, guardStaffChange, highestRole, newStaffSchema } from "@/lib/cms/access";
describe("User access rules", () => {
  it("lets a user be created as Administrator or Content editor only", () => {
    const base = { email: "member@example.com", password: "a-long-password" };
    expect(newStaffSchema.safeParse({ ...base, role: "admin" }).success).toBe(true);
    expect(newStaffSchema.safeParse({ ...base, role: "editor" }).success).toBe(true);
    expect(newStaffSchema.safeParse({ ...base, role: "owner" }).success).toBe(false);
  });
  it("keeps users, enquiries and the activity log for administrators", () => {
    for (const section of ["users", "enquiries", "activity"]) {
      expect(canOpenSection("editor", section)).toBe(false);
      expect(canOpenSection("admin", section)).toBe(true);
    }
    for (const section of ["page", "news", "album", "image", "tariff"])
      expect(canOpenSection("editor", section)).toBe(true);
  });
  it("gives no access to an account without a level", () => {
    expect(highestRole([])).toBeNull();
    expect(highestRole(["editor", "admin"])).toBe("admin");
  });
  it("stops an administrator removing or lowering their own access", () => {
    const self = { actorId: "a", targetId: "a", targetRole: "admin" as const, adminCount: 3 };
    expect(() => guardStaffChange({ ...self, nextRole: null })).toThrow();
    expect(() => guardStaffChange({ ...self, nextRole: "editor" })).toThrow();
  });
  it("always keeps at least one administrator", () => {
    const last = { actorId: "a", targetId: "b", targetRole: "admin" as const, adminCount: 1 };
    expect(() => guardStaffChange({ ...last, nextRole: "editor" })).toThrow();
    expect(() => guardStaffChange({ ...last, nextRole: null })).toThrow();
    expect(() => guardStaffChange({ ...last, adminCount: 2, nextRole: null })).not.toThrow();
  });
});
