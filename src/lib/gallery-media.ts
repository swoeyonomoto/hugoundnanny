export function gallerySlug(names: string): string {
  return names.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

// Shared file URLs are public; only rewrite Dropbox's own file links, never credentials.
export function dropboxVideoUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" || !["dropbox.com", "www.dropbox.com"].includes(url.hostname)) return null;
    if (!/^\/(?:s\/[^/]+\/|scl\/fi\/[^/]+\/)[^/]+$/i.test(url.pathname)) return null;
    url.searchParams.delete("dl");
    url.searchParams.set("raw", "1");
    return url.toString();
  } catch {
    return null;
  }
}

/** Same film from Dropbox's file host, which lets the admin read a frame from it for a preview image. */
export function dropboxFrameUrl(value: string): string | null {
  const raw = dropboxVideoUrl(value);
  if (!raw) return null;
  const url = new URL(raw);
  url.hostname = "dl.dropboxusercontent.com";
  url.searchParams.delete("raw");
  return url.toString();
}

export function validGalleryFilm(value: string): boolean {
  return Boolean(dropboxVideoUrl(value)) || /^[a-z0-9]+$/i.test(value.trim()) || /^https:\/\/(?:[a-z0-9-]+\.)?(?:wistia\.com|wistia\.net)\//i.test(value.trim());
}

export function validGalleryFolder(value: string): boolean {
  return /^\/20\d\d\/[^\u0000-\u001f]+$/.test(value.trim());
}
const byName = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });

/** Chronological gallery order: file names sorted naturally, so IMG_2 comes before IMG_10. */
export function sortByName<T extends { name: string }>(entries: T[]): T[] {
  return [...entries].sort((a, b) => byName.compare(a.name, b.name));
}

/** Round-robin split into columns so a masonry grid reads left-to-right; each entry keeps its index in the original order. */

/** Height-balanced masonry that keeps reading order: each item goes to the shortest column so far (leftmost on a tie). */
/** Length of the leading run of items that are settled; only that prefix may be placed. */
export function readyPrefix<T>(items: T[], isKnown: (item: T) => boolean): number {
  let count = 0;
  while (count < items.length && isKnown(items[count])) count++;
  return count;
}

/**
 * Greedy shortest-column placement (leftmost on a tie). Each item's column depends only on the items before it,
 * so placing a longer prefix never moves an item already placed. Items without a usable ratio are left out.
 */
export function balanceColumns<T>(items: T[], columnCount: number, ratioOf: (item: T) => number | undefined): { item: T; index: number }[][] {
  const count = Math.max(1, Math.floor(columnCount));
  const columns: { item: T; index: number }[][] = Array.from({ length: count }, () => []);
  const heights = new Array(count).fill(0);
  items.forEach((item, index) => {
    const ratio = ratioOf(item);
    if (!ratio || ratio <= 0 || !Number.isFinite(ratio)) return;
    let target = 0;
    for (let c = 1; c < count; c++) if (heights[c] < heights[target] - 1e-9) target = c;
    heights[target] += ratio;
    columns[target].push({ item, index });
  });
  return columns;
}
