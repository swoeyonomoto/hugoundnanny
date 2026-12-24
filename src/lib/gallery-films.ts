export type FilmKind = "highlight" | "film" | "reel";
export type FilmType = { kind: FilmKind; label?: string };

// `kind` is the player layout; `label` is the film type shown to the couple.
export const FILM_TYPE_PRESETS: { id: string; option: string; label: string; en: string; kind: FilmKind }[] = [
  { id: "highlight", option: "Highlightfilm", label: "Highlightfilm", en: "Highlight film", kind: "highlight" },
  { id: "highlight-reel", option: "Highlight-Reel (hochkant)", label: "Highlight-Reel", en: "Highlight reel", kind: "reel" },
  { id: "highlight-clip", option: "Highlight-Clip (quer)", label: "Highlight-Clip", en: "Highlight clip", kind: "film" },
  { id: "documentary", option: "Dokumentarversion", label: "Dokumentarversion", en: "Documentary edit", kind: "film" },
  { id: "reel", option: "Reel (hochkant)", label: "Reel", en: "Reel", kind: "reel" },
  { id: "slideshow", option: "Foto-Slideshow", label: "Foto-Slideshow", en: "Photo slideshow", kind: "film" },
  { id: "8mm", option: "8mm-Film", label: "8mm-Film", en: "8mm film", kind: "film" },
];

export const FILM_FORMATS: { kind: FilmKind; option: string }[] = [
  { kind: "film", option: "Querformat" },
  { kind: "reel", option: "Hochformat" },
  { kind: "highlight", option: "Groß (Hauptfilm)" },
];

/** Which admin option a stored film shows: a preset id, "legacy" (plain film without a type) or "custom". */
export function filmTypeChoice(film: FilmType): string {
  const label = film.label?.trim();
  if (!label) return film.kind === "highlight" ? "highlight" : film.kind === "reel" ? "reel" : "legacy";
  return FILM_TYPE_PRESETS.find((preset) => preset.label === label && preset.kind === film.kind)?.id ?? "custom";
}

/** The type label shown above the player: presets follow the gallery language, custom labels stay as typed. */
export function filmTypeLabel(film: FilmType, t: (de: string, en: string) => string): string {
  const label = film.label?.trim();
  if (!label) return "";
  const preset = FILM_TYPE_PRESETS.find((item) => item.label === label);
  return preset ? t(preset.label, preset.en) : label;
}
