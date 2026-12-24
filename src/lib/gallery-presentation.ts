export type GalleryMode = "photos" | "film";
export type GalleryPresentation = { first: GalleryMode; teaser: boolean; filmId: string; start: number; end: number };
const seconds = (value: unknown, fallback: number) => typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.min(86400, value)) : fallback;

export function parseGalleryPresentation(value: unknown): GalleryPresentation {
  const record = Array.isArray(value) ? value.find((item) => item && typeof item === "object" && "gallery_presentation" in item) : null;
  const p = record?.gallery_presentation ?? {};
  const start = seconds(p.start, 0);
  return { first: p.first === "film" ? "film" : "photos", teaser: p.teaser === true, filmId: typeof p.filmId === "string" ? p.filmId : "", start, end: Math.max(start + .5, Math.min(start + 60, seconds(p.end, start + 12))) };
}

export function withGalleryPresentation(value: unknown, presentation: GalleryPresentation): unknown[] {
  const records = Array.isArray(value) ? value : [];
  const index = records.findIndex((item) => item && typeof item === "object" && "gallery_presentation" in item);
  const cleaned = records.filter((item, i) => i === index || !(item && typeof item === "object" && "gallery_presentation" in item));
  if (index < 0) return [...cleaned, { gallery_presentation: presentation }];
  return cleaned.map((item, i) => i === index ? { gallery_presentation: presentation } : item);
}

export function initialGalleryMode(requested: string | undefined, preferred: GalleryMode, hasPhotos: boolean, hasFilm: boolean): GalleryMode {
  if (!hasPhotos && hasFilm) return "film";
  if (!hasFilm) return "photos";
  if (requested === "video") return "film";
  if (requested === "photos") return "photos";
  return preferred;
}

export function teaserRange(start: number, end: number, duration: number): [number, number] {
  if (!Number.isFinite(duration) || duration <= 0) return [start, end];
  return start >= duration ? [0, Math.min(12, duration)] : [start, Math.min(end, duration)];
}

export function gallerySectionUrl(slug: string, section: "video" | "photos") {
  return `https://hugo-nanny.de/gallery/${encodeURIComponent(slug)}/${section}`;
}