import { useState } from "react";

export type ActivityEntry = {
  id: string;
  user_id: string | null;
  user_email: string;
  action: string;
  area: string;
  item_title: string;
  created_at: string;
  changes: { field: string; from: string; to: string }[];
};
const areaLabels: Record<string, string> = {
  page: "page section",
  service: "activity",
  album: "gallery album",
  image: "gallery image",
  news: "news item",
  tariff: "tariff",
  location: "contact location",
  menu: "menu item",
  settings: "website setting",
  enquiry: "enquiry",
  user: "user",
};
const fieldLabels: Record<string, string> = {
  title: "Title",
  body: "Text",
  image: "Photo",
  category: "Category",
  amount: "Amount",
  details: "Details",
  position: "Order",
  published: "Published",
  slug: "Web address",
  parent_id: "Album",
  status: "Status",
  role: "Access level",
  kind: "Type",
};
const actionLabels: Record<string, string> = {
  created: "Added",
  updated: "Changed",
  deleted: "Deleted",
};

export function AdminActivity({ entries }: { entries: ActivityEntry[] }) {
  const [who, setWho] = useState("");
  const people = Array.from(new Set(entries.map((e) => e.user_email).filter(Boolean))).toSorted();
  const shown = who ? entries.filter((e) => e.user_email === who) : entries;
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <label className="field">
          Show changes by
          <select value={who} onChange={(e) => setWho(e.target.value)}>
            <option value="">All users</option>
            {people.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <span className="text-sm text-muted-foreground">{shown.length} changes</span>
      </div>
      {shown.map((e) => (
        <article className="enquiry-body" key={e.id}>
          <div className="flex flex-wrap justify-between gap-x-4 gap-y-1">
            <h3>
              {actionLabels[e.action] ?? e.action} {areaLabels[e.area] ?? e.area}
              {e.item_title ? `: ${e.item_title}` : ""}
            </h3>
            <small>{new Date(e.created_at).toLocaleString("en-IN")}</small>
          </div>
          <small>{e.user_email || "Unknown user"}</small>
          {e.changes.length > 0 && (
            <ul className="activity-changes">
              {e.changes.map((c) => (
                <li key={c.field}>
                  <strong>{fieldLabels[c.field] ?? c.field}</strong>
                  <span className="activity-from">{c.from || "(empty)"}</span>
                  <span aria-hidden="true">→</span>
                  <span>{c.to || "(empty)"}</span>
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
      {!shown.length && <p className="empty-state">No changes recorded yet.</p>}
    </>
  );
}
