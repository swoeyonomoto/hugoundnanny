import { MouseEvent, useEffect, useState } from "react";

// Large photos that are fully loaded and decoded in this visit; these show directly.
const loadedLarge = new Set<string>();
const pending = new Map<string, Promise<void>>();

function loadLarge(url: string): Promise<void> {
  if (loadedLarge.has(url)) return Promise.resolve();
  let job = pending.get(url);
  if (!job) {
    const image = new Image();
    image.src = url;
    job = image.decode().then(() => { loadedLarge.add(url); }).finally(() => pending.delete(url));
    pending.set(url, job);
  }
  return job;
}

type Props = { small: string; large: string; preload?: string[] };

/** Shows the cached grid image at once, then swaps to the large one only when it is ready. */
export default function LightboxImage({ small, large, preload = [] }: Props) {
  const [ready, setReady] = useState<string | null>(null);
  const showLarge = loadedLarge.has(large) || ready === large;

  useEffect(() => {
    if (loadedLarge.has(large)) return;
    let cancelled = false;
    // If the large photo fails, the small one simply stays.
    loadLarge(large).then(() => { if (!cancelled) setReady(large); }).catch(() => {});
    return () => { cancelled = true; };
  }, [large]);

  const preloadKey = preload.join("|");
  useEffect(() => {
    preload.forEach((url) => { loadLarge(url).catch(() => {}); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preloadKey]);

  // The element fills the lightbox, so only clicks on the photo itself keep it open.
  const onClick = (event: MouseEvent<HTMLImageElement>) => {
    const el = event.currentTarget;
    const box = el.getBoundingClientRect();
    if (!el.naturalWidth || !el.naturalHeight) return;
    const scale = Math.min(box.width / el.naturalWidth, box.height / el.naturalHeight);
    const w = el.naturalWidth * scale, h = el.naturalHeight * scale;
    const x = event.clientX - box.left - (box.width - w) / 2, y = event.clientY - box.top - (box.height - h) / 2;
    if (x >= 0 && x <= w && y >= 0 && y <= h) event.stopPropagation();
  };

  return <img className="gal-lb-photo" src={showLarge ? large : small} alt="" onClick={onClick} />;
}
