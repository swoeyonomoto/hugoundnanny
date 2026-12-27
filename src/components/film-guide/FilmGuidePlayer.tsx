import { useEffect, useMemo, useRef, useState } from 'react';
import reel from '@/assets/film-guide-reel.mp4.asset.json';
import type { Language } from '@/lib/film-guide/logic';
import type { Segment } from '@/lib/film-guide/clips';

interface Props {
  /** False on pages without a video: the element stays mounted, hidden and paused. */
  active: boolean; src: string; start: number; end: number | null;
  /** Nothing chosen yet: a still picture with a short note, no video. */
  hold: boolean; holdLabel: string; caption: string; whole: boolean; lang: Language;
  /** The page the video is on. */
  page: string;
  /** Still picture of a page that waits for a choice. It stays until the chosen film really plays. */
  still?: string;
  /** The same film, already loaded in the background. */
  preloaded?: string;
  /** Wait for the single managed download, rather than downloading the chosen film again. */
  waiting?: boolean; onPlaying?: (src: string) => void;
  /** What plays instead when the film cannot be loaded: the option's own piece of the bundled reel. */
  fallback?: Segment | null;
  /** Films without sound get no sound button. */
  silent?: boolean;
}

/**
 * The guide's one video element. It stays mounted from page to page, so a page that uses the same file only seeks
 * and never loads it again. A segment (start/end in seconds) loops; the slider scrubs inside it.
 */
export default function FilmGuidePlayer({ active, src, start, end, hold, holdLabel, caption, whole, lang, page, still, preloaded, waiting = false, onPlaying, fallback, silent }: Props) {
  const video = useRef<HTMLVideoElement>(null), box = useRef<HTMLDivElement>(null), bar = useRef<HTMLInputElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [muted, setMuted] = useState(true), [ready, setReady] = useState(false), [swap, setSwap] = useState(false), [fail, setFail] = useState({ src: '', n: 0 });
  // Per page: whether a chosen film has really played, and whether its last picture is kept under the next one.
  const [seen, setSeen] = useState({ page: '', played: false, frame: false });
  const played = seen.page === page && seen.played, frame = seen.page === page && seen.frame;
  const fadeTimer = useRef<ReturnType<typeof setTimeout>>();
  // What to try, in order: the film loaded in the background, the film itself, then the bundled reel.
  const first = preloaded || src;
  const list = useMemo(() => {
    const all = [{ src: first, start, end }, { src, start, end }, fallback ?? { src: reel.url, start, end }];
    return all.filter((item, i) => item.src && all.findIndex(other => other.src === item.src) === i);
  }, [first, src, start, end, fallback?.src, fallback?.start, fallback?.end]); // eslint-disable-line react-hooks/exhaustive-deps
  const tries = fail.src === src ? Math.min(fail.n, list.length - 1) : 0;
  const current = list[tries] ?? { src: reel.url, start, end };
  const url = current.src;
  const seg = useRef({ start: current.start, end: current.end }), visible = useRef(true), scrubbing = useRef(false);
  const wanted = useRef(false); wanted.current = active && !hold && !waiting;
  const range = () => { const v = video.current; return [seg.current.start, seg.current.end || v?.duration || 0]; };
  const play = () => { const v = video.current; if (v && wanted.current && visible.current && !document.hidden) void v.play().catch(() => {}); };
  const seek = (time: number) => { try { if (video.current) video.current.currentTime = time; } catch { /* not seekable yet */ } };

  useEffect(() => {
    // Nothing is loaded or played before a choice.
    const v = video.current; if (!v || !active || hold) return;
    seg.current = { start: current.start, end: current.end };
    if (v.dataset.url !== url || waiting) {
      // Keep the picture of the film that played until the next one really plays, never an empty box.
      const c = canvas.current;
      if (still && c && seen.page === page && played && v.readyState >= 2 && v.videoWidth) {
        try { c.width = v.videoWidth; c.height = v.videoHeight; c.getContext('2d')?.drawImage(v, 0, 0); setSeen(old => ({ ...old, page, frame: true })); } catch { /* keep the still instead */ }
      }
      clearTimeout(fadeTimer.current);
      v.pause(); setReady(false); setSwap(false);
      if (waiting) return;
      v.dataset.url = url; v.src = url; return;
    }
    // Same file: only seek. A quick second choice cancels the first, so only the last chosen clip ever plays.
    setSwap(true);
    const timer = setTimeout(() => { seek(current.start); setSwap(false); play(); }, 180);
    return () => clearTimeout(timer);
  }, [url, current.start, current.end, active, hold, waiting]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (active && !hold && !waiting) play(); else video.current?.pause(); }, [active, hold, waiting]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const el = box.current, v = video.current; if (!el || !v) return;
    const observer = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => entries.forEach(e => {
      visible.current = e.isIntersecting && e.intersectionRatio >= 0.5;
      if (visible.current) play(); else v.pause();
    }), { threshold: [0, 0.5, 1] }) : null;
    observer?.observe(el);
    // browsers sometimes refuse the first autoplay (e.g. tab in background) - keep nudging while on screen
    const tick = setInterval(() => {
      if (v.paused && !scrubbing.current) play();
      if (scrubbing.current || !bar.current) return;
      const [s0, s1] = range();
      if (s1 > s0) { bar.current.value = String(Math.round(Math.min(1, Math.max(0, (v.currentTime - s0) / (s1 - s0))) * 1000)); el.style.setProperty('--p', `${Number(bar.current.value) / 10}%`); }
    }, 250);
    const hidden = () => { if (document.hidden) v.pause(); else play(); };
    document.addEventListener('visibilitychange', hidden);
    return () => { observer?.disconnect(); clearInterval(tick); document.removeEventListener('visibilitychange', hidden); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => () => clearTimeout(fadeTimer.current), []);
  const sound = muted ? (lang === 'de' ? 'Ton an' : 'Sound on') : (lang === 'de' ? 'Ton aus' : 'Sound off');
  return <div className={`media${active ? '' : ' off'}`} hidden={!active}>
    <div ref={box} className={`player framed${ready ? ' ready' : ''}${swap ? ' swap' : ''}${hold ? ' hold' : ''}${whole ? ' whole' : ''}`}>
      <div className="vid"><canvas ref={canvas} className="keep" data-testid="fg-keep" hidden={!frame || hold} aria-hidden="true" /><video ref={video} playsInline muted={muted || Boolean(silent)} preload={still ? 'auto' : 'metadata'} data-testid="fg-video"
        onLoadedMetadata={() => { seek(seg.current.start); play(); }}
        onTimeUpdate={e => { const v = e.currentTarget, s = seg.current; if ((s.end && v.currentTime > s.end) || v.currentTime >= v.duration - 0.2 || v.currentTime < s.start - 0.5) seek(s.start); }}
        onSeeked={() => { if (!still) setReady(true); }} onPlaying={() => {
          if (!wanted.current || video.current?.dataset.url !== url) return;
          setReady(true); setSeen(old => ({ page, played: true, frame: old.page === page && old.frame }));
          onPlaying?.(src);
          clearTimeout(fadeTimer.current);
          fadeTimer.current = setTimeout(() => setSeen(old => ({ ...old, frame: false })), 500);
        }}
        onError={() => { if (tries < list.length - 1) setFail({ src, n: tries + 1 }); }} /></div>
      {still && <div className={`still${hold || !played || (!ready && !frame) ? '' : ' gone'}`} data-testid="fg-still" style={{ backgroundImage: `url(${still})` }}>{hold && <span>{holdLabel}</span>}</div>}
      <div className="cap"><span>{caption}</span></div>
      {!silent && <button className="snd" type="button" onClick={() => { setMuted(m => !m); play(); }}>{sound}</button>}
      <input ref={bar} className="scrub" type="range" min={0} max={1000} defaultValue={0} aria-label={lang === 'de' ? 'Spulen' : 'Seek'}
        onInput={e => { scrubbing.current = true; const [s0, s1] = range(), value = Number(e.currentTarget.value); if (s1 > s0) seek(s0 + value / 1000 * (s1 - s0)); box.current?.style.setProperty('--p', `${value / 10}%`); }}
        onChange={() => { scrubbing.current = false; }} onPointerUp={() => { scrubbing.current = false; }} />
    </div>
  </div>;
}
