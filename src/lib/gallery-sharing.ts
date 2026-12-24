type ShareGallery = { slug: string; cover_path?: string | null; updated_at?: string; dropbox_path?: string; film_image_paths?: string[] };

/** A new cover gets a new share URL so previously fetched previews aren't reused. */
export function galleryShareUrl(gallery: ShareGallery): string {
  const source = gallery.cover_path?.trim() || [gallery.dropbox_path, gallery.updated_at, ...(gallery.film_image_paths || [])].filter(Boolean).join("|") || "gallery";
  const version = Array.from(source)
    .reduce((hash, character) => Math.imul(hash ^ character.charCodeAt(0), 16777619) >>> 0, 2166136261)
    .toString(36);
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