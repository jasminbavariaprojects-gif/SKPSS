import { supabase } from "@/integrations/supabase/client";
export async function uploadImage(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Only JPG, PNG and WebP images are accepted.");
  if (file.size > 10 * 1024 * 1024) throw new Error("Images must be smaller than 10 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to prepare image.");
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("Unable to optimize image."))),
      "image/webp",
      0.85,
    ),
  );
  const path = `${crypto.randomUUID()}.webp`;
  const { error } = await supabase.storage
    .from("samaj-media")
    .upload(path, blob, { contentType: "image/webp" });
  if (error) throw new Error(error.message);
  return `media:${path}`;
}
