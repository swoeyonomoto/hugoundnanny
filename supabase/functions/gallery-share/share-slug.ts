/** The branded host hands the gallery over either as ?g= or as a path segment. */
export function galleryShareSlug(url: string): string {
  const parsed = new URL(url);
  const query = parsed.searchParams.get('g')?.trim();
  if (query) return query;
  const parts = parsed.pathname.split('/').filter(Boolean);
  const index = parts.lastIndexOf('gallery-share');
  return index >= 0 ? (parts[index + 1] ?? '').trim() : '';
}
