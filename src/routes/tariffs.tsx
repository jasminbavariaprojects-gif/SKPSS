import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageIntro, ContentBlock } from "@/components/site/layout";
import { contentQuery } from "@/lib/cms/functions";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/tariffs")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  head: ({ loaderData }) =>
    pageHead(
      "Accommodation Tariffs",
      "View member and non-member accommodation charges, facilities and stay conditions at Shree Patidar Seva Samaj.",
      loaderData,
      "tariffs",
    ),
  component: Tariffs,
});
function Tariffs() {
  const { data: rows } = useSuspenseQuery(contentQuery);
  const [cat, setCat] = useState("Members");
  const tariffs = rows.filter((r) => r.kind === "tariff");
  const cats = [...new Set(tariffs.map((r) => r.category))];
  return (
    <SiteLayout>
      <PageIntro
        eyebrow="A COMFORTABLE STAY"
        title="Accommodation & tariffs."
        body="Welcoming accommodation for our community. Explore our published charges and contact the office to plan your visit."
      />
      <section className="section container-wide">
        <div className="filter-row">
          {cats.map((c) => (
            <Button key={c} variant={c === cat ? "default" : "outline"} onClick={() => setCat(c)}>
              {c}
            </Button>
          ))}
        </div>
        <table className="tariff-table">
          <thead>
            <tr>
              <th>Facility & days</th>
              <th>Tariff / night</th>
              <th>Additional guest</th>
            </tr>
          </thead>
          <tbody>
            {tariffs
              .filter((r) => r.category === cat)
              .map((r) => (
                <tr key={r.id}>
                  <td>
                    {r.title}
                    <small>{r.body}</small>
                  </td>
                  <td className="price">
                    ₹{r.amount?.toLocaleString("en-IN")}
                    <small>For 2 guests</small>
                    <small className="md:hidden">{r.details}</small>
                  </td>
                  <td>{r.details}</td>
                </tr>
              ))}
          </tbody>
        </table>
        <ContentBlock record={rows.find((r) => r.slug === "tariff-notes")} />
        <Button asChild variant="outline">
          <Link to="/contact">
            Enquire with the office <ArrowUpRight />
          </Link>
        </Button>
      </section>
    </SiteLayout>
  );
}
