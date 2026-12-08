import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { SiteLayout, PageIntro, ContentBlock } from "@/components/site/layout";
import { contentQuery } from "@/lib/cms/functions";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/terms-and-conditions")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  head: () =>
    pageHead("Terms & Conditions", "Terms & Conditions for the Shree Patidar Seva Samaj website."),
  component: Page,
});
function Page() {
  const { data: rows } = useSuspenseQuery(contentQuery);
  return (
    <SiteLayout>
      <PageIntro
        eyebrow="SAMAJ INFORMATION"
        title="Terms & Conditions"
        body="Shree Patidar Seva Samaj, Mumbai"
      />
      <div className="section container-wide">
        <ContentBlock record={rows.find((r) => r.slug === "terms")} />
      </div>
    </SiteLayout>
  );
}
