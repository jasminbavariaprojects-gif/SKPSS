import { formText } from "@/lib/cms/forms";
import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Phone, Mail, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageIntro } from "@/components/site/layout";
import { contentQuery, sendEnquiry } from "@/lib/cms/functions";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/contact")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  head: ({ loaderData }) =>
    pageHead(
      "Contact Us",
      "Contact Shree Patidar Seva Samaj offices in Borivali, Mumbai Central, Nathdwara and Lonavala, or send an enquiry.",
      loaderData,
      "contact",
    ),
  component: Contact,
});
function Contact() {
  const { data: rows } = useSuspenseQuery(contentQuery);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const locations = rows.filter((r) => r.kind === "location");
  const address = locations.find((r) => r.slug === "borivali")?.body ?? "";
  return (
    <SiteLayout>
      <PageIntro
        eyebrow="WE’RE HERE FOR YOU"
        title="Let’s connect."
        body="For accommodation, community activities or any other enquiry, our team will be happy to help."
      />
      <section className="section container-wide contact-layout">
        <div>
          {locations.map((r) => (
            <article key={r.id} className="contact-location">
              <h3>{r.title}</h3>
              <p>{r.body}</p>
              <a href={`tel:${r.details}`}>
                <Phone size={14} />
                {r.details}
              </a>
              <a href={`mailto:${r.category}`}>
                <Mail size={14} />
                {r.category}
              </a>
            </article>
          ))}
          <iframe
            sandbox="allow-scripts allow-popups"
            className="map"
            title="Borivali Samaj location"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(address)}&output=embed`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
        <form
          className="contact-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setStatus("");
            const form = e.currentTarget;
            const f = new FormData(form);
            try {
              await sendEnquiry({
                data: {
                  name: formText(f, "name"),
                  mobile: formText(f, "mobile"),
                  email: formText(f, "email"),
                  subject: formText(f, "subject"),
                  message: formText(f, "message"),
                  website: formText(f, "website"),
                },
              });
              setStatus("Thank you. Your enquiry has been sent to the Samaj office.");
              form.reset();
            } catch (err) {
              setStatus(err instanceof Error ? err.message : "Unable to send your enquiry.");
            } finally {
              setBusy(false);
            }
          }}
        >
          <h2>Send an enquiry</h2>
          <div className="form-grid">
            <label className="field">
              Your name
              <input name="name" required minLength={2} maxLength={100} autoComplete="name" />
            </label>
            <label className="field">
              Mobile number
              <input
                name="mobile"
                type="tel"
                required
                minLength={10}
                maxLength={20}
                autoComplete="tel"
              />
            </label>
            <label className="field full">
              Email address
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <label className="field full">
              Subject
              <input name="subject" required minLength={3} maxLength={150} />
            </label>
            <label className="field full">
              Message
              <textarea name="message" required minLength={10} maxLength={3000} rows={6} />
            </label>
            <label className="hidden-field" aria-hidden="true">
              Website
              <input name="website" tabIndex={-1} autoComplete="off" />
            </label>
            <div className="field full">
              <Button type="submit" disabled={busy} size="lg">
                {busy ? "Sending…" : "Send enquiry"}
                <ArrowUpRight />
              </Button>
            </div>
            {status && (
              <p role="status" className="notice field full">
                {status}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              Your details will only be used to respond to your enquiry.
            </p>
          </div>
        </form>
      </section>
    </SiteLayout>
  );
}
