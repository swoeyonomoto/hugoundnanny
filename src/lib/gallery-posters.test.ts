import { describe, expect, it, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
import { filmPosterUrl, firstFilmPosterUrl, posterSize } from "./gallery-posters";

describe("film preview images", () => {
  it("turns a chosen gallery photo into a compressed preview", () => {
    const url = filmPosterUrl("/2026/Karo_Amir/a b.jpg");
    expect(url).toContain("mode=thumb");
    expect(url).toContain("size=w1024h768");
    expect(url).toContain(encodeURIComponent("/2026/Karo_Amir/a b.jpg"));
  });
  it("keeps an uploaded image link and ignores anything else", () => {
    expect(filmPosterUrl("https://example.test/p.jpg")).toBe("https://example.test/p.jpg");
    expect(filmPosterUrl("javascript:alert(1)")).toBeNull();
    expect(filmPosterUrl("")).toBeNull();
    expect(filmPosterUrl(undefined)).toBeNull();
  });
  it("shrinks large frames to 1600px wide and never enlarges", () => {
    expect(posterSize(3840, 2160)).toEqual({ width: 1600, height: 900 });
    expect(posterSize(1080, 1920)).toEqual({ width: 1080, height: 1920 });
    expect(posterSize(0, 0)).toEqual({ width: 0, height: 0 });
  });
  it("uses the first available film thumbnail for a gallery without photos", () => {
    expect(firstFilmPosterUrl([{ poster: "" }, { poster: "https://example.test/frame.jpg" }])).toBe("https://example.test/frame.jpg");
    expect(firstFilmPosterUrl([{ poster: "/gallery/cover.jpg" }])).toContain("size=w1024h768");
    expect(firstFilmPosterUrl([])).toBeNull();
  });
});
