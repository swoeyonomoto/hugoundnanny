type GalleryConfig = Record<string, unknown>;
type Entry = { '.tag'?: string; name?: string; path_lower?: string; path_display?: string };
type Page = { entries?: Entry[]; has_more?: boolean; cursor?: string };
type Dependencies = {
  mediaUrl: (path: string) => string;
  available: (url: string) => Promise<boolean>;
  list: (path: string, body: unknown) => Promise<Page>;
};
const isImage = (path: string) => /\.(jpe?g|png|webp)$/i.test(path);

/** Prefer the selected cover, then gallery photos (including subfolders), then film photos. */
export async function pickGalleryImage(config: GalleryConfig, deps: Dependencies): Promise<string | null> {
  const checked = new Set<string>();
  async function usable(path: unknown): Promise<string | null> {
    const value = typeof path === 'string' ? path.trim() : '';
    const remote = /^https:\/\//i.test(value);
    if (!value || (!remote && !value.startsWith('/')) || !isImage(value.split('?')[0]) || checked.has(value)) return null;
    checked.add(value);
    const url = deps.mediaUrl(value);
    try { return await deps.available(url) ? url : null; } catch { return null; }
  }
  const cover = await usable(config.cover_path);
  if (cover) return cover;

  const folder = typeof config.dropbox_path === 'string' ? config.dropbox_path.trim() : '';
  if (folder) {
    try {
      let page = await deps.list('/files/list_folder', { path: folder, recursive: true, limit: 2000 });
      const entries = [...(page.entries ?? [])];
      const cursors = new Set<string>();
      while (page.has_more && page.cursor && !cursors.has(page.cursor)) {
        cursors.add(page.cursor);
        page = await deps.list('/files/list_folder/continue', { cursor: page.cursor });
        entries.push(...(page.entries ?? []));
      }
      const photos = entries.filter((entry) => entry['.tag'] === 'file' && isImage(entry.name ?? ''))
        .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? '', undefined, { numeric: true, sensitivity: 'base' }));
      for (const entry of photos) {
        const image = await usable(entry.path_lower || entry.path_display);
        if (image) return image;
      }
    } catch { /* Film photos remain available when folder loading fails. */ }
  }
  const filmImages = Array.isArray(config.film_image_paths) ? config.film_image_paths : [];
  for (const path of filmImages) {
    const image = await usable(path);
    if (image) return image;
  }
  const films = Array.isArray(config.films) ? config.films : [];
  for (const film of films) {
    const poster = film && typeof film === 'object' && 'poster' in film ? film.poster : null;
    const image = await usable(poster);
    if (image) return image;
  }
  return null;
}
