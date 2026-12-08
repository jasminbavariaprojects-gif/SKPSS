import type { CmsRecord } from "./functions";
export function pageHead(title: string, description: string, rows?: CmsRecord[], slug?: string) {
  const editable = rows?.find((r) => r.kind === "settings" && r.slug === `seo-${slug}`);
  const pageTitle = editable?.title ?? `${title} | Shree Patidar Seva Samaj, Mumbai`;
  const desc = editable?.body ?? description;
  return {
    meta: [
      { title: pageTitle },
      { name: "description", content: desc },
      { property: "og:title", content: pageTitle },
      { property: "og:description", content: desc },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
