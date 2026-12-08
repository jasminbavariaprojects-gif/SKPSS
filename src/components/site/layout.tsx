import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";
import { ArrowUpRight, MapPin, Phone, Mail, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { contentQuery, type CmsRecord } from "@/lib/cms/functions";
export const navigation = [
  { slug: "home", label: "Home", to: "/" },
  { slug: "about-us", label: "About Us", to: "/about-us" },
  { slug: "gallery", label: "Gallery", to: "/gallery" },
  { slug: "news", label: "News", to: "/news" },
  { slug: "tariffs", label: "Tariffs", to: "/tariffs" },
  { slug: "contact", label: "Contact Us", to: "/contact" },
] satisfies {
  slug: string;
  label: string;
  to: "/" | "/about-us" | "/gallery" | "/news" | "/tariffs" | "/contact";
}[];
export function SiteLayout({ children }: { children: ReactNode }) {
  const { data: rows } = useSuspenseQuery(contentQuery);
  const [open, setOpen] = useState(false);
  const footer = rows.find((r) => r.slug === "footer");
  const contact = rows.find((r) => r.kind === "location" && r.slug === "borivali");
  const menus = rows.filter((r) => r.kind === "menu");
  const links = navigation.filter((n) => menus.some((m) => m.slug === n.slug));
  return (
    <>
      <div className="topline">
        <div className="container-wide">
          <span>A tradition of service, since 1964</span>
          <a href={`tel:${contact?.details}`}>
            <Phone size={12} />
            {contact?.details}
          </a>
        </div>
      </div>
      <header className="site-header">
        <div className="container-wide header-inner">
          <Link to="/" className="brand">
            {footer?.image && <img src={footer.image} alt="Samaj emblem" />}
            <span>
              Shree Patidar
              <span>
                Seva Samaj <small>MUMBAI</small>
              </span>
            </span>
          </Link>
          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map((n) => (
              <Link
                key={n.slug}
                to={n.to}
                activeProps={{ className: "nav-active" }}
                activeOptions={{ exact: true }}
              >
                {n.label}
                {n.slug === "contact" && <ArrowUpRight size={14} />}
              </Link>
            ))}
          </nav>
          <Button
            className="mobile-menu"
            variant="ghost"
            size="icon"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
        {open && (
          <nav className="mobile-nav" aria-label="Mobile navigation">
            {links.map((n) => (
              <Link key={n.slug} to={n.to} onClick={() => setOpen(false)}>
                {n.label}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <main>{children}</main>
      <section className="contact-band">
        <div className="container-wide">
          <div>
            <span className="eyebrow">LET’S CONNECT</span>
            <h2>A community is stronger together.</h2>
          </div>
          <Button asChild variant="outline" size="lg">
            <Link to="/contact">
              Get in touch <ArrowUpRight />
            </Link>
          </Button>
        </div>
      </section>
      <footer className="site-footer">
        <div className="container-wide footer-grid">
          <div>
            <Link to="/" className="footer-brand">
              {footer?.title}
            </Link>
            <p>{footer?.body}</p>
            <span className="footer-established">EST. 1964 · MUMBAI</span>
          </div>
          <div>
            <h3>Explore</h3>
            {links.map((n) => (
              <Link key={n.slug} to={n.to}>
                {n.label}
              </Link>
            ))}
          </div>
          <div>
            <h3>Visit our Samaj</h3>
            <p>
              <MapPin size={16} />
              {contact?.body}
            </p>
            <a href={`tel:${contact?.details}`}>
              <Phone size={15} />
              {contact?.details}
            </a>
            <a href={`mailto:${contact?.category}`}>
              <Mail size={15} />
              {contact?.category}
            </a>
          </div>
        </div>
        <div className="container-wide footer-bottom">
          <span>© 2026 {footer?.title}. All rights reserved.</span>
          <div>
            <Link to="/privacy-policy">Privacy Policy</Link>
            <Link to="/terms-and-conditions">Terms & Conditions</Link>
          </div>
        </div>
      </footer>
    </>
  );
}
export function SectionHeading({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  const { data: rows } = useSuspenseQuery(contentQuery);
  const heading = rows.find(
    (r) =>
      r.kind === "settings" &&
      r.slug === `heading-${eyebrow.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  );
  return (
    <div className="section-heading">
      <div>
        <span className="eyebrow">{heading?.category || eyebrow}</span>
        <h2>{heading?.title || title}</h2>
      </div>
      {children}
    </div>
  );
}
export function PageIntro({
  eyebrow,
  title,
  body,
}: {
  eyebrow: string;
  title: string;
  body: string;
}) {
  const { data: rows } = useSuspenseQuery(contentQuery);
  const intro = rows.find(
    (r) =>
      r.kind === "settings" &&
      r.slug === `intro-${eyebrow.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
  );
  return (
    <section className="page-intro">
      <div className="container-wide">
        <span className="eyebrow">{intro?.category || eyebrow}</span>
        <h1>{intro?.title || title}</h1>
        <p>{intro?.body || body}</p>
      </div>
    </section>
  );
}
export function ContentBlock({ record }: { record: CmsRecord | undefined }) {
  if (!record) return null;
  return (
    <section className="content-block">
      <h2>{record.title}</h2>
      <p>{record.body}</p>
    </section>
  );
}
