import { useEffect, useRef, useState } from 'react';
import reel from '@/assets/film-guide-reel.mp4.asset.json';
import poster from '@/assets/film-guide-poster.jpg.asset.json';
import type { Language } from '@/lib/film-guide/logic';

interface Props {
  /** False on pages without a video: the element stays mounted, hidden and paused. */
  active: boolean; src: string; start: number; end: number | null;
  /** Nothing chosen yet: a still picture with a short note, no video. */
  hold: boolean; holdLabel: string; caption: string; whole: boolean; lang: Language;
}

/**
 * The guide's one video element. It stays mounted from page to page, so a page that uses the same file only seeks
 * and never loads it again. A segment (start/end in seconds) loops; the slider scrubs inside it.
 */
export default function FilmGuidePlayer({ active, src, start, end, hold, holdLabel, caption, whole, lang }: Props) {
  const video = useRef<HTMLVideoElement>(null), box = useRef<HTMLDivElement>(null), bar = useRef<HTMLInputElement>(null);
  const [muted, setMuted] = useState(true), [ready, setReady] = useState(false), [swap, setSwap] = useState(false), [failed, setFailed] = useState('');
  const url = failed === src ? reel.url : src;
  const seg = useRef({ start, end }), visible = useRef(true), scrubbing = useRef(false);
  const wanted = useRef(false); wanted.current = active && !hold;
  const range = () => { const v = video.current; return [seg.current.start, seg.current.end || v?.duration || 0]; };
  const play = () => { const v = video.current; if (v && wanted.current && visible.current && !document.hidden) void v.play().catch(() => {}); };
  const seek = (time: number) => { try { if (video.current) video.current.currentTime = time; } catch { /* not seekable yet */ } };

  useEffect(() => {
    const v = video.current; if (!v || !active) return;
    seg.current = { start, end };
    if (v.dataset.url !== url) { v.dataset.url = url; setReady(false); setSwap(false); v.src = url; return; }
    // Same file: only seek. A quick second choice cancels the first, so only the last chosen clip ever plays.
    setSwap(true);
    const timer = setTimeout(() => { seek(start); setSwap(false); play(); }, 180);
    return () => clearTimeout(timer);
  }, [url, start, end, active]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (active && !hold) play(); else video.current?.pause(); }, [active, hold]); // eslint-disable-line react-hooks/exhaustive-deps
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

  const sound = muted ? (lang === 'de' ? 'Ton an' : 'Sound on') : (lang === 'de' ? 'Ton aus' : 'Sound off');
  return <div className={`media${active ? '' : ' off'}`} hidden={!active}>
    <div ref={box} className={`player framed${ready ? ' ready' : ''}${swap ? ' swap' : ''}${hold ? ' hold' : ''}${whole ? ' whole' : ''}`}>
      <div className="vid"><video ref={video} playsInline muted={muted} preload="metadata" data-testid="fg-video"
        onLoadedMetadata={() => { seek(seg.current.start); play(); }}
        onTimeUpdate={e => { const v = e.currentTarget, s = seg.current; if ((s.end && v.currentTime > s.end) || v.currentTime >= v.duration - 0.2 || v.currentTime < s.start - 0.5) seek(s.start); }}
        onSeeked={() => setReady(true)} onPlaying={() => setReady(true)}
        onError={() => { if (url !== reel.url) setFailed(src); }} /></div>
      {hold && <div className="still" style={{ backgroundImage: `url(${poster.url})` }}><span>{holdLabel}</span></div>}
      <div className="cap"><span>{caption}</span></div>
      <button className="snd" type="button" onClick={() => { setMuted(m => !m); play(); }}>{sound}</button>
      <input ref={bar} className="scrub" type="range" min={0} max={1000} defaultValue={0} aria-label={lang === 'de' ? 'Spulen' : 'Seek'}
        onInput={e => { scrubbing.current = true; const [s0, s1] = range(), value = Number(e.currentTarget.value); if (s1 > s0) seek(s0 + value / 1000 * (s1 - s0)); box.current?.style.setProperty('--p', `${value / 10}%`); }}
        onChange={() => { scrubbing.current = false; }} onPointerUp={() => { scrubbing.current = false; }} />
    </div>
  </div>;
}
