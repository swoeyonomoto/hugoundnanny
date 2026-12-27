// No screen may scroll. Desktop: two halves fill the window, the text grows with it and only shrinks if it has to.
// Phones: if a screen is too tall, first the video goes, then the text gets a little smaller.
export const WIDE_QUERY = '(min-width: 861px)';
export const isWide = () => typeof matchMedia === 'function' && matchMedia(WIDE_QUERY).matches;
type Zoomable = CSSStyleDeclaration & { zoom: string };
export function fitScreen(root: HTMLElement, big: boolean) {
  const sec = root.querySelector<HTMLElement>('.chapter'), top = root.querySelector<HTMLElement>('.top'), dockEl = root.querySelector<HTMLElement>('.dock');
  if (!sec || !top || !dockEl) return;
  const parts = [...sec.querySelectorAll<HTMLElement>('.copy, .panel-in')], dock = dockEl.getBoundingClientRect();
  const end = dock.height ? dock.top : innerHeight, H = end - top.getBoundingClientRect().bottom;
  sec.classList.remove('novid', 'tight');
  (sec.style as Zoomable).zoom = ''; sec.style.height = ''; parts.forEach(p => { (p.style as Zoomable).zoom = ''; });
  // pages that show our filming: the video gets as much of its full 3:2 picture as the screen allows
  const pl = sec.querySelector<HTMLElement>('.media:not([hidden]) .player');
  if (pl) pl.style.height = '';
  sec.style.gridTemplateColumns = big && isWide() ? `minmax(0, 1fr) ${Math.round(Math.min(innerWidth * 0.64, H * 1.5))}px` : '';
  scrollTo(0, 0);
  if (isWide()) {
    sec.style.height = `${H}px`;
    const start = Math.max(1, Math.min(1.5, innerWidth / 1240, H / 600));
    parts.forEach(p => {
      if (p.getBoundingClientRect().height > H - 48) sec.classList.add('tight');
      for (let z = start; z >= 0.6; z -= 0.02) { (p.style as Zoomable).zoom = String(z); if (p.getBoundingClientRect().height <= H - 48) break; } });
    return;
  }
  if (!parts.length) return;
  const room = () => end - 8 - Math.max(...parts.map(p => p.getBoundingClientRect().bottom));
  // The look page must always keep its still/selected clip visible: compact it before fitting the copy.
  if (room() < 0 && big && pl) pl.style.height = `${Math.max(80, Math.min(pl.offsetHeight, 100))}px`;
  if (room() < 0 && !big) sec.classList.add('novid');
  if (room() < 0) sec.classList.add('tight');
  for (let z = 0.97; room() < 0 && z >= 0.66; z -= 0.03) (sec.style as Zoomable).zoom = String(z);
  if (big && pl && pl.offsetHeight && !(sec.style as Zoomable).zoom) { const h = pl.offsetHeight; pl.style.height = `${Math.max(h, Math.min(innerWidth / 1.5, h + room()))}px`; }
}
