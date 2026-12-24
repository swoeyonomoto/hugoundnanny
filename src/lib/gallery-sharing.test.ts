import { describe, expect, it } from "vitest";
import { galleryCoverAvailable, galleryShareBlock, galleryShareUrl, galleryTitlePhoto } from "./gallery-sharing";
import { galleryShareTarget } from "../../supabase/functions/gallery-share/share-target";
import { galleryShareSlug } from "../../supabase/functions/gallery-share/share-slug";

const BRANDED = "https://gallery.hugo-nanny.de/";

describe("gallery title-image sharing", () => {
  it("blocks all sharing of drafts and unsaved title images", () => {
    expect(galleryShareBlock({ slug: "david-yassi", active: false }, false)).toContain("Entwurf");
    expect(galleryShareBlock({ slug: "couple", active: true }, true)).toContain("zuerst speichern");
    expect(galleryShareBlock({ slug: "couple", active: true }, false)).toBeNull();
  });
  it("always copies the branded gallery link, never a Supabase address", () => {
    const galleries = [
      { slug: "couple", active: true, cover_path: "/cover.jpg" },
      { slug: "film-only", active: true, has_photos: false, cover_path: null, films: [{ id: "f1", poster: "https://storage.test/one.jpg" }] },
      { slug: "stored-cover", active: true, cover_path: "https://storage.test/cover.jpg" },
    ];
    for (const gallery of galleries) {
      for (const section of [undefined, "video", "photos"] as const) {
        const link = galleryShareUrl(gallery, section);
        expect(link.startsWith(BRANDED)).toBe(true);
        expect(link).not.toContain("supabase");
        expect(new URL(link).pathname).toBe(`/${gallery.slug}`);
      }
    }
  });
  it("gives section links crawler-readable previews and preserves the chosen section", () => {
    const link = new URL(galleryShareUrl({ slug: "couple", active: true }, "video"));
    expect(link.origin + link.pathname).toBe("https://gallery.hugo-nanny.de/couple");
    expect(link.searchParams.get("view")).toBe("video");
    expect(galleryShareTarget("couple", "video")).toBe("https://hugo-nanny.de/gallery/couple/video");
    expect(galleryShareTarget("couple", "photos")).toBe("https://hugo-nanny.de/gallery/couple/photos");
    expect(galleryShareTarget("couple", "https://evil.test")).toBe("https://hugo-nanny.de/gallery/couple");
  });
  it("reads the gallery from the branded host's query or path", () => {
    expect(galleryShareSlug("https://x.supabase.co/functions/v1/gallery-share?g=karo-amir&view=video")).toBe("karo-amir");
    expect(galleryShareSlug("https://x.supabase.co/functions/v1/gallery-share/karo-amir?view=video")).toBe("karo-amir");
    expect(galleryShareSlug("https://x.supabase.co/functions/v1/gallery-share")).toBe("");
  });
  it("refreshes even a selected cover link when the gallery changes", () => {
    const gallery = { slug: "couple", cover_path: "/cover.jpg", updated_at: "today" };
    expect(galleryShareUrl(gallery)).not.toBe(galleryShareUrl({ ...gallery, updated_at: "tomorrow" }));
  });
  it("changes the WhatsApp URL when the selected title image changes", () => {
    const original = { slug: "laurin-meredith", cover_path: "/2026/laurin_meredith/first.jpg" };
    const changed = { ...original, cover_path: "/2026/laurin_meredith/fotodokumentation/selected.jpg" };
    expect(galleryShareUrl(original)).toMatch(/^https:\/\/gallery\.hugo-nanny\.de\/laurin-meredith\?v=[a-z0-9]+$/);
    expect(galleryShareUrl(changed)).not.toBe(galleryShareUrl(original));
    expect(galleryShareUrl(changed)).toBe(galleryShareUrl({ ...changed }));
  });
  it("uses the chosen cover before loaded gallery photos or film thumbnails", () => {
    expect(galleryTitlePhoto("/selected.jpg", "/first.jpg", "/film.jpg")).toBe("/selected.jpg");
    expect(galleryTitlePhoto("/selected.jpg")).toBe("/selected.jpg");
  });
  it("only falls back to gallery or film photos when no title image is selected", () => {
    expect(galleryTitlePhoto(null, "/first.jpg", "/film.jpg")).toBe("/first.jpg");
    expect(galleryTitlePhoto("", undefined, "/film.jpg")).toBe("/film.jpg");
    expect(galleryTitlePhoto(null)).toBeUndefined();
  });
  it("refreshes automatic-photo sharing links when an uncovered gallery changes", () => {
    const gallery = { slug: "couple", cover_path: null, dropbox_path: "/gallery", updated_at: "2026-12-24" };
    expect(galleryShareUrl(gallery)).not.toBe(galleryShareUrl({ ...gallery, dropbox_path: "/gallery/photos" }));
    expect(galleryShareUrl(gallery)).not.toBe(galleryShareUrl({ ...gallery, updated_at: "2026-12-25" }));
  });
  it("refreshes a film-only preview when its film thumbnail changes", () => {
    const gallery = { slug: "film-only", has_photos: false, cover_path: null, films: [{ id: "f1", poster: "https://storage.test/one.jpg" }] };
    expect(galleryShareUrl(gallery)).not.toBe(galleryShareUrl({ ...gallery, films: [{ id: "f1", poster: "https://storage.test/two.jpg" }] }));
    const link = new URL(galleryShareUrl(gallery));
    expect(link.origin + link.pathname).toBe("https://gallery.hugo-nanny.de/film-only");
    expect(link.searchParams.get("view")).toBeNull();
  });
  it("rejects missing covers, error payloads and network failures before saving", async () => {
    const request = (response: Response) => (async () => response) as typeof fetch;
    expect(await galleryCoverAvailable("cover", request(new Response("image", { headers: { "content-type": "image/jpeg" } })))).toBe(true);
    expect(await galleryCoverAvailable("cover", request(new Response("missing", { status: 500 })))).toBe(false);
    expect(await galleryCoverAvailable("cover", request(new Response("{}", { headers: { "content-type": "application/json" } })))).toBe(false);
    expect(await galleryCoverAvailable("cover", (async () => { throw new Error("offline"); }) as typeof fetch)).toBe(false);
  });
});
