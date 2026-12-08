import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { SiteLayout, PageIntro } from "@/components/site/layout";
import { contentQuery } from "@/lib/cms/functions";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/news/$slug")({
  loader: async ({ context, params }) => {
    const rows = await context.queryClient.ensureQueryData(contentQuery);
    const article = rows.find((r) => r.kind === "news" && r.slug === params.slug);
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData }) =>
    pageHead(
      loaderData?.title ?? "News article",
      loaderData?.body.slice(0, 155) ?? "Samaj community news.",
    ),
  component: NewsArticle,
});
function NewsArticle() {
  const r = Route.useLoaderData();
  return (
    <SiteLayout>
      <PageIntro
        eyebrow={r.category || "COMMUNITY NEWS"}
        title={r.title}
        body={new Date(r.created_at).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
        })}
      />
      <article className="section container-wide">
        {r.image && <img className="about-image" src={r.image} alt={r.title} />}
        <p className="max-w-3xl whitespace-pre-line text-sm text-muted-foreground">{r.body}</p>
        <Link className="welcome-link" to="/news">
          Back to all news
        </Link>
      </article>
    </SiteLayout>
  );
}
