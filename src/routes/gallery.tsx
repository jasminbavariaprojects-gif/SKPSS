import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { SiteLayout, PageIntro } from "@/components/site/layout";
import { contentQuery, type CmsRecord } from "@/lib/cms/functions";
import { pageHead } from "@/lib/cms/seo";
export const Route = createFileRoute("/gallery")({
  loader: ({ context }) => context.queryClient.ensureQueryData(contentQuery),
  head: ({ loaderData }) =>
    pageHead(
      "Gallery",
      "Community celebrations, medical camps and memories from the Shree Patidar Seva Samaj photo archives.",
      loaderData,
      "gallery",
    ),
  component: Gallery,
});
function Gallery() {
  const { data: rows } = useSuspenseQuery(contentQuery);
  const [category, setCategory] = useState("All");
  const [album, setAlbum] = useState<CmsRecord | null>(null);
  const [index, setIndex] = useState(0);
  const [limit, setLimit] = useState(9);
  const albums = rows.filter((r) => r.kind === "album");
  const filtered = albums.filter((r) => category === "All" || r.category === category);
  const photos = album ? rows.filter((r) => r.kind === "image" && r.parent_id === album.id) : [];
  const images = photos.length ? photos : album ? [album] : [];
  const current = images[index];
  return (
    <SiteLayout>
      <PageIntro
        eyebrow="OUR SHARED MEMORIES"
        title="Moments of togetherness."
        body="Celebrations, service and everyday connections. Explore the people and moments that make our Samaj."
      />
      <section className="section container-wide">
        <div className="filter-row">
          {["All", ...new Set(albums.map((r) => r.category).filter(Boolean))].map((c) => (
            <Button
              key={c}
              variant={category === c ? "default" : "outline"}
              onClick={() => {
                setCategory(c);
                setLimit(9);
              }}
            >
              {c}
            </Button>
          ))}
        </div>
        <div className="photo-grid">
          {filtered.slice(0, limit).map((r) => (
            <div key={r.id} className="album-tile">
              <Button
                className="h-auto w-full p-0"
                variant="ghost"
                aria-label={`Open ${r.title} album`}
                onClick={() => {
                  setAlbum(r);
                  setIndex(0);
                }}
              >
                <img src={r.image} alt={r.title} loading="lazy" />
              </Button>
              <div className="album-caption">
                <h3>{r.title}</h3>
                <span>{r.category}</span>
              </div>
            </div>
          ))}
        </div>
        {filtered.length > limit && (
          <Button variant="outline" className="mt-8" onClick={() => setLimit(limit + 9)}>
            Load more albums
          </Button>
        )}
        {!filtered.length && <p className="empty-state">No albums in this category yet.</p>}
      </section>
      <Dialog
        open={Boolean(album)}
        onOpenChange={(v) => {
          if (!v) setAlbum(null);
        }}
      >
        <DialogContent className="max-w-4xl">
          <DialogTitle>{album?.title}</DialogTitle>
          <DialogDescription>{album?.body}</DialogDescription>
          {current && <img className="lightbox-image" src={current.image} alt={current.title} />}
          <div className="flex items-center justify-between">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous photo"
              disabled={index === 0}
              onClick={() => setIndex(index - 1)}
            >
              <ArrowLeft />
            </Button>
            <span className="text-sm text-muted-foreground">
              {index + 1} / {images.length}
            </span>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next photo"
              disabled={index >= images.length - 1}
              onClick={() => setIndex(index + 1)}
            >
              <ArrowRight />
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </SiteLayout>
  );
}
