/** Only supported section names can change the public destination. */
export function galleryShareTarget(slug: string, view: string | null): string {
  const section = view === 'video' || view === 'photos' ? `/${view}` : '';
  return `https://hugo-nanny.de/gallery/${encodeURIComponent(slug)}${section}`;
}