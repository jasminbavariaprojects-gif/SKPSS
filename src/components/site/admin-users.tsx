import { useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { formText } from "@/lib/cms/forms";
import { newStaffSchema, roleLabels, staffRoleSchema, type StaffRole } from "@/lib/cms/access";
import type { StaffUser } from "@/lib/cms/users.functions";

export function AdminUsers({
  users,
  currentEmail,
  onCreate,
  onChange,
}: {
  users: StaffUser[];
  currentEmail: string;
  onCreate: (input: { email: string; password: string; role: StaffRole }) => Promise<void>;
  onChange: (id: string, role: StaffRole | null) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  async function run(task: () => Promise<void>, done: string) {
    setBusy(true);
    try {
      await task();
      toast.success(done);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to save.");
      return false;
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form
        className="admin-editor mb-6"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const f = new FormData(form);
          const parsed = newStaffSchema.safeParse({
            email: formText(f, "email"),
            password: formText(f, "password"),
            role: formText(f, "role"),
          });
          if (!parsed.success) {
            toast.error(parsed.error.issues[0]?.message ?? "Check the details and try again.");
            return;
          }
          if (await run(() => onCreate(parsed.data), "User created")) form.reset();
        }}
      >
        <h2>Add a user</h2>
        <div className="form-grid">
          <label className="field">
            Email address
            <input type="email" name="email" required autoComplete="off" />
          </label>
          <label className="field">
            Password (at least 12 characters)
            <input type="text" name="password" required minLength={12} autoComplete="off" />
          </label>
          <label className="field full">
            Access level
            <select name="role" defaultValue="editor">
              <option value="editor">Content editor — edits website content and photos</option>
              <option value="admin">
                Administrator — everything, including users, enquiries and the activity log
              </option>
            </select>
          </label>
          <Button type="submit" disabled={busy}>
            <UserPlus />
            Create user
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          Share the email address and password with the person privately. They can change the
          password after signing in, under Account.
        </p>
      </form>
      {users.map((u) => (
        <div key={u.id} className="admin-row">
          <div className="min-w-0">
            <h3 className="truncate">
              {u.email}
              {u.email === currentEmail ? " (you)" : ""}
            </h3>
            <p>
              {u.role ? roleLabels[u.role] : "No access"} ·{" "}
              {u.last_sign_in_at
                ? `Last signed in ${new Date(u.last_sign_in_at).toLocaleString("en-IN")}`
                : "Never signed in"}
            </p>
          </div>
          <div className="admin-row-actions items-center">
            <select
              className="admin-select"
              aria-label={`Access level for ${u.email}`}
              value={u.role ?? ""}
              disabled={busy}
              onChange={async (e) => {
                const next = staffRoleSchema.safeParse(e.target.value);
                if (next.success)
                  await run(() => onChange(u.id, next.data), "Access level updated");
              }}
            >
              {!u.role && <option value="">No access</option>}
              <option value="editor">{roleLabels.editor}</option>
              <option value="admin">{roleLabels.admin}</option>
            </select>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Remove ${u.email}`}
              disabled={busy}
              onClick={async () => {
                if (window.confirm(`Remove ${u.email}? They will no longer be able to sign in.`))
                  await run(() => onChange(u.id, null), "User removed");
              }}
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      ))}
    </>
  );
}
