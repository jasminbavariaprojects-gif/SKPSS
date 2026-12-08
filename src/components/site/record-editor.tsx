import { formText } from "@/lib/cms/forms";
import { useState } from "react";
import { Upload, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { recordSchema, type RecordInput } from "@/lib/cms/validation";
import { uploadImage } from "@/lib/cms/media";
import type { CmsRecord } from "@/lib/cms/functions";
export function RecordEditor({
  record,
  kind,
  records,
  onSave,
  onClose,
}: {
  record: CmsRecord | null;
  kind: string;
  records: CmsRecord[];
  onSave: (r: RecordInput) => Promise<void>;
  onClose: () => void;
}) {
  const [image, setImage] = useState(record?.image ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <form
      className="admin-editor"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        try {
          const input = recordSchema.parse({
            ...record,
            kind,
            slug: formText(f, "slug"),
            title: formText(f, "title"),
            body: formText(f, "body"),
            image,
            category: formText(f, "category"),
            amount: f.get("amount") ? Number(f.get("amount")) : null,
            details: formText(f, "details"),
            position: Number(f.get("position") ?? 0),
            published: f.get("published") === "on",
            parent_id: f.get("parent_id") ? formText(f, "parent_id") : null,
          });
          await onSave(input);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Unable to save.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="flex items-center justify-between mb-6">
        <h2>
          {record ? "Edit" : "Add"} {kind}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          type="button"
          aria-label="Close editor"
          onClick={onClose}
        >
          <X />
        </Button>
      </div>
      <div className="form-grid">
        <label className="field">
          Title
          <input name="title" defaultValue={record?.title ?? ""} required maxLength={200} />
        </label>
        <label className="field">
          URL name
          <input
            name="slug"
            defaultValue={record?.slug ?? ""}
            required
            pattern="[a-z0-9-]+"
            readOnly={kind === "menu"}
          />
        </label>
        <label className="field full">
          Content
          <textarea name="body" defaultValue={record?.body ?? ""} rows={6} />
        </label>
        <label className="field">
          Category / email
          <input name="category" defaultValue={record?.category ?? ""} />
        </label>
        <label className="field">
          Display order
          <input type="number" name="position" defaultValue={record?.position ?? 0} />
        </label>
        {kind === "tariff" && (
          <label className="field">
            Tariff amount (₹)
            <input type="number" min={0} name="amount" defaultValue={record?.amount ?? ""} />
          </label>
        )}
        <label className="field full">
          Additional details / phone
          <textarea name="details" defaultValue={record?.details ?? ""} rows={2} />
        </label>
        <label className="field full">
          Image
          <input value={image} onChange={(e) => setImage(e.target.value)} />
        </label>
        <label className="field full">
          <span className="flex gap-2 items-center">
            <Upload size={16} />
            Upload image
          </span>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              try {
                setImage(await uploadImage(file));
              } catch (err) {
                setError(err instanceof Error ? err.message : "Upload failed.");
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        {kind === "image" && (
          <label className="field full">
            Album
            <select name="parent_id" defaultValue={record?.parent_id ?? ""} required>
              <option value="">Choose an album</option>
              {records
                .filter((r) => r.kind === "album")
                .map((r) => (
                  <option value={r.id} key={r.id}>
                    {r.title}
                  </option>
                ))}
            </select>
          </label>
        )}
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="published" defaultChecked={record?.published ?? true} />{" "}
          {kind === "menu" ? "Show in navigation" : "Published / active"}
        </label>
        {error && (
          <p role="alert" className="notice full">
            {error}
          </p>
        )}
        <div className="full flex gap-2">
          <Button type="submit" disabled={busy}>
            <Save />
            {busy ? "Saving…" : "Save changes"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
        </div>
      </div>
    </form>
  );
}
