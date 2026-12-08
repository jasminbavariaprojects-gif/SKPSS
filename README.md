# Shree Patidar Seva Samaj website

React 19, TanStack Start, Tailwind CSS and Lovable Cloud power the six public pages and `/admin` CMS. The platform does not host PHP or MySQL: this is a Cloud/PostgreSQL implementation, not the PHP deliverable described in the original brief.

## Development

Install with `bun install`, then run `bun run dev`. Run `bun run lint` and `bunx vitest run --maxWorkers=2` for checks. Cloud supplies the browser configuration in `.env` and server credentials through the hosting environment. Never put private credentials in browser code.

## Administrator activation

In Lovable, open **More → Users → Add user** and create the administrator account with the supplied email. Use a strong password, or send an invitation. The protected email allowlist grants its role only after email verification. Sign in at `/admin`; no public registration or login is linked from the website. Other accounts cannot edit content.

## Managing content

- **Pages & sections:** hero, welcome, history, mission, vision, committee, tariff notes and legal text.
- **Activities:** services and community activities.
- **Gallery albums / images:** album cover, category, captions, image order, multiple uploads and publish state.
- **News:** title, URL name, category, featured image, article content and draft/publish state. News appears on the homepage automatically.
- **Tariffs:** category, amount, days, additional-person charges and published status.
- **Contact locations:** address, email, phone and map address.
- **Menu visibility:** show or hide the six approved navigation items.
- **Website & SEO:** footer and logo; create `seo-home`, `seo-about-us`, `seo-gallery`, `seo-news`, `seo-tariffs` or `seo-contact` settings records with the full title and meta description.
- **Enquiries:** read, resolve or delete privately stored messages.
- **Account:** change password with current-password verification; password-reset links use `/reset-password`.

Image uploads accept JPG, PNG and WebP up to 10 MB, are resized to a maximum 1800 pixels and encoded as WebP. The private bucket uses signed URLs for published website content. Database RLS plus server role checks protect management operations. Enquiries use server validation, a honeypot and an atomic two-minute email-based throttle. Further bot protection may be needed for a high-traffic deployment.

The database structure and seed content are in tool-managed `drizzle/migrations`. Original organization history, contact details and published tariffs were preserved from skpss.org. Committee appointments and tariff accuracy must be reviewed by the office before publication. No invented news announcements are published.

## Deployment

Review content, confirm tariffs and committee appointments, activate the administrator account and test contact enquiries. Use Lovable **Publish**, then add a custom domain in project settings. Source commits do not publish automatically. Cloud credentials are managed by hosting; no separate PHP hosting or MySQL installation is required. The XML sitemap is available at `/sitemap.xml`; configure the canonical website URL in settings when adding a custom domain.

## Scope notes

The CMS uses plain-text editing rather than CKEditor/TinyMCE. Initial galleries preserve representative original photos, not a complete migration of every historical photo. Publication scheduling, a reusable media-library screen, activity-log UI and CMS favicon replacement are not implemented. The existing favicon remains. Page-section introductory copy has defaults and can be replaced through CMS intro records. Privacy and terms copy are draft guidance and should be approved by the organization before publication.
