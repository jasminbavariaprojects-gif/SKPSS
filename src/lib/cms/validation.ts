import { z } from "zod";
export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(100),
  mobile: z
    .string()
    .trim()
    .regex(/^\+?[\d\s()-]{10,20}$/, "Enter a valid mobile number"),
  email: z.email().max(254),
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(10).max(3000),
  website: z.string().max(0, "Unable to submit enquiry"),
});
export const recordSchema = z.object({
  id: z.uuid().optional(),
  kind: z.enum([
    "page",
    "service",
    "location",
    "tariff",
    "menu",
    "settings",
    "album",
    "image",
    "news",
  ]),
  slug: z
    .string()
    .regex(/^[a-z0-9-]+$/)
    .max(120),
  title: z.string().trim().min(1).max(200),
  body: z.string().max(20000),
  image: z
    .string()
    .max(2000)
    .refine(
      (v) => !v || v.startsWith("/__l5e/") || v.startsWith("media:") || v.startsWith("https://"),
      "Use an uploaded image or HTTPS image URL",
    ),
  category: z.string().max(200),
  amount: z.number().nonnegative().nullable(),
  details: z.string().max(5000),
  position: z.number().int(),
  published: z.boolean(),
  parent_id: z.uuid().nullable(),
});
export type RecordInput = z.infer<typeof recordSchema>;
export const menuSlugs = ["home", "about-us", "gallery", "news", "tariffs", "contact"];
export function validateMenu(kind: string, slug: string) {
  if (kind === "menu" && !menuSlugs.includes(slug))
    throw new Error("Only the six approved navigation items are allowed.");
}
