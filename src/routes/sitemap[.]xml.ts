import { createFileRoute } from "@tanstack/react-router";
import { getPublicContent } from "@/lib/cms/functions";
export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const rows = await getPublicContent();
        const configured = rows.find(
          (r) => r.kind === "settings" && r.slug === "canonical-url",
        )?.body;
        const origin = configured?.startsWith("https://")
          ? new URL(configured).origin
          : new URL(request.url).origin;
        const paths = [
          "/",
          "/about-us",
          "/gallery",
          "/news",
          "/tariffs",
          "/contact",
          "/privacy-policy",
          "/terms-and-conditions",
          ...rows
            .filter((r) => r.kind === "news")
            .map((r) => `/news/${encodeURIComponent(r.slug)}`),
        ];
        const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<url><loc>${origin.replaceAll("&", "&amp;")}${path}</loc></url>`).join("")}</urlset>`;
        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});
