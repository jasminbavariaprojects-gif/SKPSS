import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SiteLayout, PageIntro } from "@/components/site/layout";
import { contentQuery } from "@/lib/cms/functions";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/news/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  head: ({ loaderData }) =>
    pageHead(
      "News",
      "Latest news and community announcements from Shree Patidar Seva Samaj, Mumbai.",
      loaderData,
      "news",
    ),
  component: News,
});
function News() {
  const { data: rows } = useSuspenseQuery(contentQuery);
  const news = rows.filter((r) => r.kind === "news");
  return (
    <SiteLayout>
      <PageIntro
        eyebrow="FROM OUR COMMUNITY"
        title="News & announcements."
        body="The latest from our Samaj, including community events, service initiatives and important notices."
      />
      <section className="container-wide section">
        <div className="photo-grid">
          {news.map((r) => (
            <Link to="/news/$slug" params={{ slug: r.slug }} key={r.id} className="news-card">
              {r.image && <img src={r.image} alt={r.title} loading="lazy" />}
              <div className="news-meta">
                {r.category} ·{" "}
                {new Date(r.created_at).toLocaleDateString("en-IN", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </div>
              <h3>{r.title}</h3>
              <p>{r.body.slice(0, 180)}</p>
            </Link>
          ))}
        </div>
        {!news.length && (
          <p className="empty-state">No new announcements at the moment. Please check back soon.</p>
        )}
      </section>
    </SiteLayout>
  );
}
