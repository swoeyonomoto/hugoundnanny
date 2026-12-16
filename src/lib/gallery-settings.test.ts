import { describe, expect, it } from "vitest";
import { toGalleryLanguage } from "./gallery-settings";

describe("gallery language", () => {
  it("is German only when German was chosen", () => {
    expect(toGalleryLanguage("de")).toBe("de");
    expect(toGalleryLanguage("en")).toBe("en");
  });
  it("defaults to English when nothing is set", () => {
    expect(toGalleryLanguage(undefined)).toBe("en");
    expect(toGalleryLanguage("fr")).toBe("en");
  });
});
