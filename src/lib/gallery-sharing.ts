type ShareGallery = { slug: string; active?: boolean; has_photos?: boolean; cover_path?: string | null; updated_at?: string; dropbox_path?: string; film_image_paths?: string[]; films?: unknown };

export function galleryShareBlock(gallery: ShareGallery, dirty: boolean): string | null {
  if (dirty) return "Bitte zuerst speichern, damit der Link das gewählte Titelbild zeigt.";
  if (gallery.active === false) return "Diese Galerie ist noch ein Entwurf. Bitte zuerst Galerie live aktivieren und speichern, dann den Link teilen.";
  return null;
}

/** A new cover gets a new share URL so previously fetched previews aren't reused. */
export function galleryShareUrl(gallery: ShareGallery, section?: "video" | "photos"): string {
  const source = ["preview-2", gallery.cover_path?.trim(), gallery.dropbox_path, gallery.updated_at, gallery.films ? JSON.stringify(gallery.films) : "", ...(gallery.film_image_paths || [])].filter(Boolean).join("|");
  const version = Array.from(source)
    .reduce((hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0, 2166136261)
    .toString(36);
  const needsGalleryPreview = gallery.has_photos === false || /^https:\/\//i.test(gallery.cover_path?.trim() ?? "");
  if (section || needsGalleryPreview) return `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/gallery-share?g=${encodeURIComponent(gallery.slug)}${section ? `&view=${section}` : ""}&v=${version}`;
  return `https://gallery.hugo-nanny.de/${encodeURIComponent(gallery.slug)}?v=${version}`;
}

/** Never let asynchronous photo loading replace an explicitly chosen title image. */
export function galleryTitlePhoto(cover: string | null | undefined, firstPhoto?: string, filmPhoto?: string): string | undefined {
  return cover?.trim() || firstPhoto || filmPhoto || undefined;
}

/** An unreachable cover cannot provide a gallery or social preview. */
export async function galleryCoverAvailable(url: string, request: typeof fetch = fetch): Promise<boolean> {
  try {
    const response = await request(url);
    return response.ok && Boolean(response.headers.get("content-type")?.startsWith("image/"));
  } catch { return false; }
}
