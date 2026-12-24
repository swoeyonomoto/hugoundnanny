import { describe, expect, it } from "vitest";
import { gallerySectionUrl, initialGalleryMode, parseGalleryPresentation, teaserRange, withGalleryPresentation } from "./gallery-presentation";
import { withFilmExtras } from "./gallery-extras";
describe("gallery teaser and section priority", () => {
  it("keeps existing galleries photo-first with the teaser off", () => {
    expect(parseGalleryPresentation([])).toEqual({ first: "photos", teaser: false, filmId: "", start: 0, end: 12 });
  });
  it("lets video and photos links override the saved first section", () => {
    expect(initialGalleryMode("video", "photos", true, true)).toBe("film");
    expect(initialGalleryMode("photos", "film", true, true)).toBe("photos");
    expect(initialGalleryMode(undefined, "film", true, true)).toBe("film");
  });
  it("never opens an unavailable section", () => {
    expect(initialGalleryMode("photos", "photos", false, true)).toBe("film");
    expect(initialGalleryMode("video", "film", true, false)).toBe("photos");
  });
  it("preserves films and booking extras when changing presentation", () => {
    const film = { id: "f1", url: "x", poster: "photo" };
    const p = { first: "film" as const, teaser: true, filmId: "f1", start: 20, end: 32 };
    const saved = withFilmExtras(withGalleryPresentation([film], p), []);
    expect(parseGalleryPresentation(saved)).toEqual(p);
    expect(withGalleryPresentation(saved, p)).toEqual(saved);
    expect(saved).toContainEqual(film);
  });
  it("bounds a teaser to a short valid segment and the actual film duration", () => {
    expect(parseGalleryPresentation([{ gallery_presentation: { start: 20, end: 500 } }]).end).toBe(80);
    expect(teaserRange(20, 32, 25)).toEqual([20, 25]);
    expect(teaserRange(100, 112, 25)).toEqual([0, 12]);
  });
  it("provides separate film-first and photo-first links", () => {
    expect(gallerySectionUrl("karo-amir", "video")).toBe("https://hugo-nanny.de/gallery/karo-amir/video");
    expect(gallerySectionUrl("karo-amir", "photos")).toBe("https://hugo-nanny.de/gallery/karo-amir/photos");
  });
});