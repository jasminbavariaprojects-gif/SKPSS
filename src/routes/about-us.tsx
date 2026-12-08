import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SiteLayout, PageIntro, ContentBlock, SectionHeading } from "@/components/site/layout";
import { contentQuery } from "@/lib/cms/functions";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/about-us")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  head: ({ loaderData }) =>
    pageHead(
      "About Us",
      "Explore the history, mission, community activities and committee of Shree Patidar Seva Samaj, established in 1964.",
      loaderData,
      "about-us",
    ),
  component: About,
});
function About() {
  const { data: rows } = useSuspenseQuery(contentQuery);
  const history = rows.find((r) => r.slug === "history");
  return (
    <SiteLayout>
      <PageIntro
        eyebrow="OUR STORY"
        title="A heritage of care. A future together."
        body="Rooted in the values of the Patidar community, our journey is one of service, unity and belonging."
      />
      <div className="container-wide section">
        {history?.image && (
          <img
            className="about-image"
            src={history.image}
            alt="Shree Patidar Seva Samaj Borivali building"
          />
        )}
        <ContentBlock record={history} />
        <div className="about-columns">
          <ContentBlock record={rows.find((r) => r.slug === "mission")} />
          <ContentBlock record={rows.find((r) => r.slug === "vision")} />
        </div>
        <SectionHeading eyebrow="COMMUNITY & SERVICE" title="Our objectives and activities" />
        <div className="services-grid">
          {rows
            .filter((r) => r.kind === "service")
            .map((r) => (
              <article className="service" key={r.id}>
                <h3>{r.title}</h3>
                <p>{r.body}</p>
              </article>
            ))}
        </div>
        <ContentBlock record={rows.find((r) => r.slug === "committee")} />
        <SectionHeading eyebrow="OUR LOCATIONS" title="Four places. One shared purpose." />
        <div className="about-columns">
          {rows
            .filter((r) => r.kind === "location")
            .map((r) => (
              <ContentBlock key={r.id} record={r} />
            ))}
        </div>
      </div>
    </SiteLayout>
  );
}
