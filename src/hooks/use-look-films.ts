import { useCallback, useEffect, useRef, useState } from 'react';

const savesData = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/** One download at a time, only on You/Look. A choice owns the connection until it plays. */
export function useLookFilms(active: boolean, urls: string[], chosen = '') {
  const [ready, setReady] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState<Record<string, boolean>>({});
  const [playing, setPlaying] = useState('');
  const selection = useRef({ url: '', n: 0 });
  if (selection.current.url !== chosen) selection.current = { url: chosen, n: selection.current.n + 1 };
  const selectionKey = `${selection.current.n}:${chosen}`;
  const made = useRef<Record<string, string>>({});
  const busy = useRef<{ url: string; control: AbortController } | null>(null);
  const key = urls.join('\n');
  const enabled = active && !savesData() && typeof fetch === 'function' && typeof URL.createObjectURL === 'function';
  const managed = enabled && urls.includes(chosen);
  const waiting = managed && !ready[chosen] && !failed[chosen];

  useEffect(() => {
    const stop = () => { busy.current?.control.abort(); busy.current = null; };
    if (!enabled) { stop(); return; }
    // Cancel any unrelated preload immediately. Keep an in-flight chosen download rather than starting it twice.
    const priority = chosen && playing !== selectionKey;
    if (priority && busy.current?.url !== chosen) stop();
    if (busy.current) return;
    const url = priority
      ? (key.split('\n').includes(chosen) && !made.current[chosen] && !failed[chosen] ? chosen : '')
      : key.split('\n').find(item => item && !made.current[item] && !failed[item]);
    if (!url) return;
    const task = { url, control: new AbortController() }; busy.current = task;
    fetch(url, { signal: task.control.signal })
      .then(response => response.ok ? response.blob() : Promise.reject(new Error('unavailable')))
      .then(blob => {
        if (task.control.signal.aborted) return;
        made.current[url] = URL.createObjectURL(blob.type.startsWith('video/') ? blob : new Blob([blob], { type: 'video/mp4' }));
        if (busy.current === task) busy.current = null;
        setReady({ ...made.current });
      })
      .catch(() => {
        if (task.control.signal.aborted) return;
        if (busy.current === task) busy.current = null;
        setFailed(old => ({ ...old, [url]: true })); // Direct playback/fallback is still available.
      });
  }, [enabled, key, chosen, selectionKey, playing, ready, failed]);
  useEffect(() => () => {
    busy.current?.control.abort(); busy.current = null;
    for (const local of Object.values(made.current)) URL.revokeObjectURL(local);
    made.current = {};
  }, []);
  const onPlaying = useCallback((url: string) => { if (url === selection.current.url) setPlaying(`${selection.current.n}:${url}`); }, []);
  return { ready, waiting, onPlaying };
}
