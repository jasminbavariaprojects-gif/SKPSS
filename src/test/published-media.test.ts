import { describe, expect, it, vi } from "vitest";
import { resolvePublishedMedia } from "@/lib/cms/published-media";

describe("published website media access", () => {
  it("signs only files attached to published content", async () => {
    const sign = vi.fn().mockResolvedValue("https://example.com/temporary-photo");
    const result = await resolvePublishedMedia([
      { published: true, image: "media:gallery/published.webp" },
      { published: false, image: "media:gallery/private.webp" },
    ], sign);
    expect(sign).toHaveBeenCalledExactlyOnceWith("gallery/published.webp");
    expect(result).toEqual([
      { published: true, image: "https://example.com/temporary-photo" },
    ]);
  });

  it("does not sign ordinary website image URLs", async () => {
    const sign = vi.fn();
    const records = [{ published: true, image: "https://example.com/photo.webp" }];
    expect(await resolvePublishedMedia(records, sign)).toEqual(records);
    expect(sign).not.toHaveBeenCalled();
  });
});