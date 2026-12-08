import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  MapPin,
  BedDouble,
  GraduationCap,
  HeartHandshake,
  Flower2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteLayout, SectionHeading } from "@/components/site/layout";
import { contentQuery } from "@/lib/cms/functions";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  head: ({ loaderData }) =>
    pageHead(
      "Home",
      "Discover Shree Patidar Seva Samaj, Mumbai. Serving the Patidar community since 1964 through accommodation, education and community welfare.",
      loaderData,
      "home",
    ),
  component: Home,
});
const serviceIcons = [BedDouble, GraduationCap, Flower2, HeartHandshake];
function Home() {
  const { data: rows } = useSuspenseQuery(contentQuery);
  const hero = rows.find((r) => r.slug === "hero");
  const welcome = rows.find((r) => r.slug === "welcome");
  const locations = rows.filter((r) => r.kind === "location").slice(0, 3);
  const albums = rows.filter((r) => r.kind === "album").slice(0, 3);
  const news = rows.filter((r) => r.kind === "news").slice(0, 3);
  return (
    <SiteLayout>
      <section className="hero">
        {hero?.image && (
          <img
            src={hero.image}
            alt="Shree Patidar Seva Samaj accommodation at Lonavala"
            fetchPriority="high"
          />
        )}
        <div className="container-wide hero-inner">
          <span className="eyebrow">HERITAGE · UNITY · SEVA</span>
          <h1>{hero?.title}</h1>
          <p className="hero-tagline">{hero?.body}</p>
          <p>{hero?.details}</p>
          <div className="hero-actions">
            <Button asChild size="lg">
              <Link to="/about-us">
                Discover our Samaj <ArrowUpRight />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="hero-secondary">
              <Link to="/tariffs">
                Our accommodation <ArrowRight />
              </Link>
            </Button>
          </div>
        </div>
        <span className="hero-caption">
          <MapPin size={12} />
          Our Lonavala Samaj
        </span>
      </section>
      <div className="hero-bottom">
        <div className="container-wide stat-grid">
          <div className="stat">
            <strong>1964</strong>
            <span>Established with a purpose</span>
          </div>
          <div className="stat">
            <strong>60+</strong>
            <span>Years of community service</span>
          </div>
          <div className="stat">
            <strong>{rows.filter((r) => r.kind === "location").length}</strong>
            <span>Locations, one community</span>
          </div>
          <div className="stat">
            <HeartHandshake className="text-primary" size={30} />
            <span>Generations connected by seva</span>
          </div>
        </div>
      </div>
      <section className="section">
        <div className="container-wide welcome-grid">
          <div>
            <span className="eyebrow">WELCOME TO OUR SAMAJ</span>
            <h2>{welcome?.title}</h2>
            <p>{welcome?.body}</p>
            <Link className="welcome-link" to="/about-us">
              Our story & our purpose <ArrowUpRight size={15} />
            </Link>
          </div>
          <div className="welcome-photo">
            {welcome?.image && (
              <img
                src={welcome.image}
                alt="Patidar wedding traditions bringing families together"
                loading="lazy"
              />
            )}
            <div className="legacy-tag">
              <strong>60+</strong>
              <span>years of service & belonging</span>
            </div>
          </div>
        </div>
      </section>
      <section className="section services-section">
        <div className="container-wide">
          <SectionHeading eyebrow="OUR PURPOSE" title="Service at the heart of everything." />
          <div className="services-grid">
            {rows
              .filter((r) => r.kind === "service")
              .map((r, i) => {
                const Icon = serviceIcons[i] ?? HeartHandshake;
                return (
                  <article key={r.id} className="service">
                    <Icon />
                    <h3>{r.title}</h3>
                    <p>{r.body}</p>
                  </article>
                );
              })}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container-wide">
          <SectionHeading
            eyebrow="A HOME AWAY FROM HOME"
            title="Welcoming spaces. Lasting connections."
          >
            <Link to="/tariffs">
              View facilities & tariffs <ArrowUpRight size={15} />
            </Link>
          </SectionHeading>
          <div className="locations-grid">
            {locations.map((r) => (
              <article key={r.id} className="location-card">
                {r.image && (
                  <img src={r.image} alt={`${r.title} Samaj facilities`} loading="lazy" />
                )}
                <div className="card-body">
                  <h3>{r.title}</h3>
                  <p>{r.body}</p>
                  <Link to="/contact">
                    Contact this location <ArrowUpRight size={15} />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section gallery-band">
        <div className="container-wide">
          <SectionHeading eyebrow="MOMENTS THAT BRING US TOGETHER" title="Life at our Samaj.">
            <Link to="/gallery">
              Explore the gallery <ArrowUpRight size={15} />
            </Link>
          </SectionHeading>
          <div className="photo-grid">
            {albums.map((r) => (
              <Link key={r.id} className="album-tile" to="/gallery">
                <img src={r.image} alt={r.title} loading="lazy" />
                <div className="album-caption">
                  <h3>{r.title}</h3>
                  <ArrowUpRight size={15} />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container-wide">
          <SectionHeading eyebrow="STAY CONNECTED" title="News & community updates.">
            <Link to="/news">
              All announcements <ArrowUpRight size={15} />
            </Link>
          </SectionHeading>
          {news.length ? (
            <div className="photo-grid">
              {news.map((r) => (
                <Link to="/news/$slug" params={{ slug: r.slug }} key={r.id} className="news-card">
                  <div className="news-meta">{r.category}</div>
                  <h3>{r.title}</h3>
                  <p>{r.body.slice(0, 130)}…</p>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              There are no new announcements at the moment. Please contact the Samaj office for the
              latest community updates.
            </p>
          )}
        </div>
      </section>
    </SiteLayout>
  );
}
