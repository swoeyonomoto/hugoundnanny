import { describe, expect, it } from "vitest";
import { parseFilms } from "@/components/gallery/FilmView";
import { filmTypeChoice, filmTypeLabel } from "./gallery-films";

const de = (a: string) => a;
const en = (_: string, b: string) => b;

describe("film types", () => {
  it("keeps films without a type exactly as before", () => {
    const [film] = parseFilms([{ id: "a", kind: "reel", title: "T", url: "x" }, { booking_extras: [] }]);
    expect(film).toEqual({ id: "a", kind: "reel", title: "T", url: "x" });
    expect(filmTypeLabel(film, de)).toBe("");
  });

  it("keeps the type label stored with a film", () => {
    expect(parseFilms([{ id: "a", kind: "film", title: "", url: "x", label: "8mm-Film" }])[0].label).toBe("8mm-Film");
  });

  it("shows the matching option for films without a type, and a neutral one for plain films", () => {
    expect(filmTypeChoice({ kind: "highlight" })).toBe("highlight");
    expect(filmTypeChoice({ kind: "reel" })).toBe("reel");
    expect(filmTypeChoice({ kind: "film" })).toBe("legacy");
  });

  it("recognises presets and treats anything else as a custom type", () => {
    expect(filmTypeChoice({ kind: "film", label: "Dokumentarversion" })).toBe("documentary");
    expect(filmTypeChoice({ kind: "reel", label: "Highlight-Reel" })).toBe("highlight-reel");
    expect(filmTypeChoice({ kind: "film", label: "Highlight-Clip" })).toBe("highlight-clip");
    expect(filmTypeChoice({ kind: "film", label: "Foto-Slideshow" })).toBe("slideshow");
    expect(filmTypeChoice({ kind: "reel", label: "Drohnenflug" })).toBe("custom");
  });

  it("translates preset labels by gallery language and shows custom labels as typed", () => {
    expect(filmTypeLabel({ kind: "film", label: "Dokumentarversion" }, de)).toBe("Dokumentarversion");
    expect(filmTypeLabel({ kind: "film", label: "Dokumentarversion" }, en)).toBe("Documentary edit");
    expect(filmTypeLabel({ kind: "highlight", label: "Highlightfilm" }, en)).toBe("Highlight film");
    expect(filmTypeLabel({ kind: "film", label: "Foto-Slideshow" }, en)).toBe("Photo slideshow");
    expect(filmTypeLabel({ kind: "film", label: "8mm-Film" }, en)).toBe("8mm film");
    expect(filmTypeLabel({ kind: "reel", label: "Highlight-Reel" }, en)).toBe("Highlight reel");
    expect(filmTypeLabel({ kind: "film", label: "Highlight-Clip" }, en)).toBe("Highlight clip");
    expect(filmTypeLabel({ kind: "reel", label: "Reel" }, en)).toBe("Reel");
    expect(filmTypeLabel({ kind: "film", label: "Drohnenflug" }, en)).toBe("Drohnenflug");
  });
});
