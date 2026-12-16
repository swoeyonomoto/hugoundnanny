import { describe, expect, it } from "vitest";
import { balanceColumns, dropboxVideoUrl, gallerySlug, sortByName, validGalleryFilm, validGalleryFolder } from "./gallery-media";

describe("client gallery sources", () => {
  it("plays Dropbox shared files directly, preserving their access parameter", () => {
    expect(dropboxVideoUrl("https://www.dropbox.com/scl/fi/abc/film.mp4?rlkey=publickey&dl=0")).toBe("https://www.dropbox.com/scl/fi/abc/film.mp4?rlkey=publickey&raw=1");
  });
  it("supports older Dropbox file links", () => {
    expect(dropboxVideoUrl("https://www.dropbox.com/s/abc/film.mp4?dl=1")).toBe("https://www.dropbox.com/s/abc/film.mp4?raw=1");
  });
  it("does not treat folder links or lookalike hosts as playable files", () => {
    expect(dropboxVideoUrl("https://www.dropbox.com/scl/fo/abc/folder?dl=0")).toBeNull();
    expect(dropboxVideoUrl("https://www.dropbox.com.evil.test/s/abc/film.mp4")).toBeNull();
    expect(validGalleryFilm("javascript:alert(1)")).toBe(false);
  });
  it("retains existing Wistia films", () => {
    expect(validGalleryFilm("https://hugo.wistia.com/medias/abc123")).toBe(true);
    expect(validGalleryFilm("abc123")).toBe(true);
  });
  it("accepts photo folders supported by the existing photo service", () => {
    expect(validGalleryFolder("/2026/Karo_Amir")).toBe(true);
    expect(validGalleryFolder("https://www.dropbox.com/scl/fo/abc")).toBe(false);
  });
  it("creates readable gallery names", () => {
    expect(gallerySlug("Karo + Amir")).toBe("karo-amir");
  });
});
describe("sortByName", () => {
  it("keeps photos chronological by file name, numbers counted naturally", () => {
    const names = ["HN_0010.jpg", "HN_0002.jpg", "hn_0001.JPG", "HN_100.jpg", "HN_9.jpg"].map((name) => ({ name }));
    expect(sortByName(names).map((e) => e.name)).toEqual(["hn_0001.JPG", "HN_0002.jpg", "HN_9.jpg", "HN_0010.jpg", "HN_100.jpg"]);
  });
});

describe("balanceColumns", () => {
  it("reads left to right with original indexes while ratios are unknown", () => {
    const cols = balanceColumns(["1", "2", "3", "4", "5"], 3, () => undefined);
    expect(cols.map((c) => c.map((e) => e.item))).toEqual([["1", "4"], ["2", "5"], ["3"]]);
    expect(cols[1][1].index).toBe(4);
  });
  it("places each photo in the shortest column, leftmost on a tie", () => {
    const ratios: Record<string, number> = { a: 1.5, b: 0.667, c: 0.667, d: 0.667, e: 0.667, f: 0.667 };
    const cols = balanceColumns(Object.keys(ratios), 3, (k) => ratios[k]);
    expect(cols.map((c) => c.map((e) => e.item))).toEqual([["a"], ["b", "d", "f"], ["c", "e"]]);
    expect(cols[1][2].index).toBe(5);
  });
  it("keeps column heights close over a long mixed folder", () => {
    const items = Array.from({ length: 300 }, (_, i) => i);
    const ratio = (i: number) => (i % 3 === 0 ? 1.5 : 0.667);
    const heights = balanceColumns(items, 3, ratio).map((c) => c.reduce((sum, e) => sum + ratio(e.item), 0));
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(1.5);
  });
});
