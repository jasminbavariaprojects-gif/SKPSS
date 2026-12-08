import { formText } from "@/lib/cms/forms";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Plus,
  Pencil,
  Trash2,
  LogOut,
  LayoutDashboard,
  FileText,
  Images,
  Newspaper,
  BedDouble,
  MapPin,
  Settings,
  Mail,
  Menu,
  Upload,
  ArrowUpRight,
  Check,
  Users,
  History,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import {
  getAdminContent,
  saveRecord,
  deleteRecord,
  updateEnquiry,
  type CmsRecord,
} from "@/lib/cms/functions";
import { uploadImage } from "@/lib/cms/media";
import { RecordEditor } from "./record-editor";
import { AdminUsers } from "./admin-users";
import { AdminActivity } from "./admin-activity";
import { canOpenSection, roleLabels } from "@/lib/cms/access";
import { getUsersAndActivity, createStaffUser, changeStaffUser } from "@/lib/cms/users.functions";
const sections = [
  { kind: "dashboard", label: "Overview", icon: LayoutDashboard },
  { kind: "page", label: "Pages & sections", icon: FileText },
  { kind: "service", label: "Activities", icon: FileText },
  { kind: "album", label: "Gallery albums", icon: Images },
  { kind: "image", label: "Gallery images", icon: Images },
  { kind: "news", label: "News", icon: Newspaper },
  { kind: "tariff", label: "Tariffs", icon: BedDouble },
  { kind: "location", label: "Contact locations", icon: MapPin },
  { kind: "enquiries", label: "Enquiries", icon: Mail },
  { kind: "menu", label: "Menu visibility", icon: Menu },
  { kind: "settings", label: "Website & SEO", icon: Settings },
  { kind: "users", label: "Users", icon: Users },
  { kind: "activity", label: "Activity log", icon: History },
  { kind: "account", label: "Account", icon: Settings },
];
export function AdminDashboard({ email, onLogout }: { email: string; onLogout: () => void }) {
  const [kind, setKind] = useState("dashboard");
  const [editing, setEditing] = useState<CmsRecord | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [uploadBusy, setUploadBusy] = useState(false);
  const queryClient = useQueryClient();
  const getData = useServerFn(getAdminContent);
  const save = useServerFn(saveRecord);
  const remove = useServerFn(deleteRecord);
  const enquiryAction = useServerFn(updateEnquiry);
  const getPeople = useServerFn(getUsersAndActivity);
  const createUser = useServerFn(createStaffUser);
  const changeUser = useServerFn(changeStaffUser);
  const { data, error, isPending } = useQuery({
    queryKey: ["admin-content"],
    queryFn: () => getData(),
  });
  const people = useQuery({
    queryKey: ["admin-people"],
    queryFn: () => getPeople(),
    enabled: data?.role === "admin",
  });
  async function refresh() {
    await queryClient.invalidateQueries({ queryKey: ["admin-content"] });
    await queryClient.invalidateQueries({ queryKey: ["admin-people"] });
    await queryClient.invalidateQueries({ queryKey: ["public-content"] });
  }
  async function actEnquiry(id: string, action: "read" | "resolved" | "delete") {
    try {
      await enquiryAction({ data: { id, action } });
      await refresh();
      toast.success("Enquiry updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Unable to update.");
    }
  }
  if (error)
    return (
      <div className="auth-screen">
        <div className="auth-panel">
          <h1>Administrator access required</h1>
          <p>{error.message}</p>
          <Button
            onClick={async () => {
              await supabase.auth.signOut();
              onLogout();
            }}
          >
            Sign out
          </Button>
        </div>
      </div>
    );
  if (isPending || !data) return <div className="auth-screen">Loading management dashboard…</div>;
  const counts = [
    ["Published news", data.records.filter((r) => r.kind === "news" && r.published).length],
    ["Gallery albums", data.records.filter((r) => r.kind === "album").length],
    ["Gallery images", data.records.filter((r) => r.kind === "image").length],
    ["Enquiries", data.enquiries.length],
  ];
  const visible = sections.filter((s) => canOpenSection(data.role, s.kind));
  const selected = visible.find((s) => s.kind === kind);
  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <h2>Samaj administration</h2>
        {visible.map((s) => (
          <Button
            key={s.kind}
            variant={kind === s.kind ? "secondary" : "ghost"}
            onClick={() => {
              setKind(s.kind);
              setEditorOpen(false);
            }}
          >
            <s.icon />
            {s.label}
          </Button>
        ))}
        <Button
          variant="ghost"
          onClick={async () => {
            await supabase.auth.signOut();
            queryClient.removeQueries({ queryKey: ["admin-content"] });
            queryClient.removeQueries({ queryKey: ["admin-people"] });
            onLogout();
          }}
        >
          <LogOut />
          Sign out
        </Button>
      </aside>
      <main className="admin-main">
        <div className="admin-header">
          <div>
            <span className="eyebrow">SHREE PATIDAR SEVA SAMAJ</span>
            <h1>{selected?.label}</h1>
          </div>
          <Button asChild variant="outline">
            <a href="/" target="_blank" rel="noreferrer">
              View website <ArrowUpRight />
            </a>
          </Button>
        </div>
        {kind === "dashboard" && (
          <>
            <div className="admin-counts">
              {counts.map(([label, count]) => (
                <div className="admin-stat" key={label}>
                  <strong>{count}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
            <div className="filter-row">
              {visible
                .filter((s) =>
                  ["page", "album", "news", "tariff", "enquiries", "users", "activity"].includes(
                    s.kind,
                  ),
                )
                .map((s) => (
                  <Button key={s.kind} variant="outline" onClick={() => setKind(s.kind)}>
                    <s.icon />
                    {s.label}
                  </Button>
                ))}
            </div>
            <p className="text-sm text-muted-foreground">
              Signed in as {email} · {roleLabels[data.role]}
            </p>
          </>
        )}
        {kind === "enquiries" && (
          <>
            {data.enquiries.map((e) => (
              <article className="enquiry-body" key={e.id}>
                <div className="flex justify-between gap-4">
                  <h3>{e.subject}</h3>
                  <span className="text-xs text-primary">{e.status}</span>
                </div>
                <small>
                  {e.name} · {e.email} · {e.mobile} ·{" "}
                  {new Date(e.created_at).toLocaleDateString("en-IN")}
                </small>
                <p>{e.message}</p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => actEnquiry(e.id, "read")}>
                    Mark read
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => actEnquiry(e.id, "resolved")}>
                    <Check />
                    Resolve
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete enquiry"
                    onClick={async () => {
                      if (window.confirm("Delete this enquiry permanently?"))
                        await actEnquiry(e.id, "delete");
                    }}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </article>
            ))}
            {!data.enquiries.length && <p className="empty-state">No enquiries yet.</p>}
          </>
        )}
        {kind === "account" && <PasswordForm email={email} />}
        {(kind === "users" || kind === "activity") && people.isPending && (
          <p className="empty-state">Loading…</p>
        )}
        {(kind === "users" || kind === "activity") && people.error && (
          <p role="alert" className="notice">
            {people.error.message}
          </p>
        )}
        {kind === "users" && people.data && (
          <AdminUsers
            users={people.data.users}
            currentEmail={email}
            onCreate={async (input) => {
              await createUser({ data: input });
              await refresh();
            }}
            onChange={async (id, role) => {
              await changeUser({ data: { id, role } });
              await refresh();
            }}
          />
        )}
        {kind === "activity" && people.data && <AdminActivity entries={people.data.activity} />}
        {!["dashboard", "enquiries", "account", "users", "activity"].includes(kind) && (
          <>
            <div className="flex justify-between items-center gap-4 mb-5">
              <span className="text-sm text-muted-foreground">
                {data.records.filter((r) => r.kind === kind).length} entries
              </span>
              {kind !== "menu" && (
                <Button
                  onClick={() => {
                    setEditing(null);
                    setEditorOpen(true);
                  }}
                >
                  <Plus />
                  Add {kind === "image" ? "image" : kind}
                </Button>
              )}
            </div>
            {kind === "album" && (
              <div className="mb-5">
                <label className="field">
                  Upload multiple photos to an album
                  <select id="bulk-album">
                    <option value="">Select album</option>
                    {data.records
                      .filter((r) => r.kind === "album")
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title}
                        </option>
                      ))}
                  </select>
                  <span className="flex items-center gap-2">
                    <Upload size={16} />
                    {uploadBusy ? "Uploading…" : "Choose images"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    disabled={uploadBusy}
                    onChange={async (e) => {
                      const element = document.getElementById("bulk-album");
                      if (!(element instanceof HTMLSelectElement) || !element.value) {
                        toast.error("Choose an album first.");
                        return;
                      }
                      const files = Array.from(e.target.files ?? []);
                      setUploadBusy(true);
                      try {
                        for (const file of files) {
                          const image = await uploadImage(file);
                          const slug = crypto.randomUUID();
                          await save({
                            data: {
                              kind: "image",
                              slug,
                              title: file.name,
                              body: "",
                              image,
                              category: "",
                              amount: null,
                              details: "",
                              position: data.records.filter((r) => r.parent_id === element.value)
                                .length,
                              published: true,
                              parent_id: element.value,
                            },
                          });
                        }
                        await refresh();
                        toast.success("Photos uploaded");
                      } catch (err) {
                        toast.error(err instanceof Error ? err.message : "Upload failed.");
                      } finally {
                        setUploadBusy(false);
                      }
                    }}
                  />
                </label>
              </div>
            )}
            {data.records
              .filter((r) => r.kind === kind)
              .map((r) => (
                <div key={r.id} className="admin-row">
                  <div>
                    <h3>{r.title}</h3>
                    <p>
                      {r.slug} · {r.published ? "Published" : "Hidden / draft"}
                    </p>
                  </div>
                  <div className="admin-row-actions">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Edit ${r.title}`}
                      onClick={() => {
                        setEditing(r);
                        setEditorOpen(true);
                      }}
                    >
                      <Pencil />
                    </Button>
                    {kind !== "menu" && (
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${r.title}`}
                        onClick={async () => {
                          if (
                            !window.confirm(
                              `Delete ${r.title}?${kind === "album" ? " Photos in this album will also be removed." : ""}`,
                            )
                          )
                            return;
                          try {
                            await remove({ data: r.id });
                            await refresh();
                            toast.success("Entry deleted");
                          } catch (err) {
                            toast.error(err instanceof Error ? err.message : "Unable to delete.");
                          }
                        }}
                      >
                        <Trash2 />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            {editorOpen && (
              <RecordEditor
                key={editing?.id ?? kind}
                record={editing}
                kind={kind}
                records={data.records}
                onClose={() => setEditorOpen(false)}
                onSave={async (r) => {
                  await save({ data: r });
                  await refresh();
                  setEditorOpen(false);
                  toast.success("Changes saved");
                }}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
function PasswordForm({ email }: { email: string }) {
  const [status, setStatus] = useState("");
  return (
    <form
      className="admin-editor"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const { error } = await supabase.auth.updateUser({
          password: formText(f, "password"),
          current_password: formText(f, "current"),
        });
        setStatus(error ? error.message : "Password updated successfully.");
      }}
    >
      <h2>{email}</h2>
      <div className="form-grid">
        <label className="field full">
          Current password
          <input type="password" name="current" autoComplete="current-password" required />
        </label>
        <label className="field full">
          New password
          <input
            type="password"
            name="password"
            autoComplete="new-password"
            minLength={12}
            required
          />
        </label>
        <Button type="submit">Change password</Button>
        {status && (
          <p role="status" className="notice">
            {status}
          </p>
        )}
      </div>
    </form>
  );
}
