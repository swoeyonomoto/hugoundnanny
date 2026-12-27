import { useEffect, useRef, useState } from 'react';

const savesData = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * Gets the look films ready in the background while the couple is on the look page, so a choice starts at once.
 * Returns ready-to-play local addresses by film address. Nothing loads on other pages or when the browser saves data.
 */
export function useLookFilms(active: boolean, urls: string[]) {
  const [ready, setReady] = useState<Record<string, string>>({});
  const made = useRef<Record<string, string>>({}), busy = useRef<Record<string, AbortController>>({});
  const key = urls.join('\n');
  useEffect(() => {
    if (!active || !key || savesData() || typeof fetch !== 'function' || typeof URL.createObjectURL !== 'function') return;
    const mine: string[] = [];
    for (const url of key.split('\n')) {
      if (made.current[url] || busy.current[url]) continue;
      const control = new AbortController();
      busy.current[url] = control; mine.push(url);
      fetch(url, { signal: control.signal })
        .then(response => response.ok ? response.blob() : Promise.reject(new Error('unavailable')))
        .then(blob => {
          made.current[url] = URL.createObjectURL(blob.type.startsWith('video/') ? blob : new Blob([blob], { type: 'video/mp4' }));
          setReady({ ...made.current });
        })
        .catch(() => { /* the film then loads directly when chosen, or falls back to the reel */ })
        .finally(() => { if (busy.current[url] === control) delete busy.current[url]; });
    }
    // Leaving the look page stops what is still loading; finished films stay ready.
    return () => { for (const url of mine) busy.current[url]?.abort(); };
  }, [active, key]);
  useEffect(() => () => { for (const local of Object.values(made.current)) URL.revokeObjectURL(local); made.current = {}; }, []);
  return ready;
}
