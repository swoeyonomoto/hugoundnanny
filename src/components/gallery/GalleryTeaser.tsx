import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import { teaserRange } from "@/lib/gallery-presentation";

export default function GalleryTeaser({ src, poster, start, end, t }: { src: string; poster?: string; start: number; end: number; t: (de: string, en: string) => string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const manualPause = useRef(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);
  const [failed, setFailed] = useState(false);
  const play = () => { const video = ref.current; if (video) void video.play().catch(() => setPaused(true)); };
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let visible = true;
    const sync = () => { if (visible && !document.hidden && !manualPause.current) play(); else video.pause(); };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .1 });
    observer.observe(video);
    document.addEventListener("visibilitychange", sync);
    return () => { observer.disconnect(); document.removeEventListener("visibilitychange", sync); video.pause(); };
  }, [src]);
  if (failed) return null;
  return <>
    <video ref={ref} className={`gal-teaser${ready ? " is-ready" : ""}`} src={src} poster={poster} autoPlay muted playsInline preload="metadata" aria-label={t("Stumme Filmvorschau", "Muted film teaser")}
      onLoadedMetadata={(event) => { const video = event.currentTarget; video.muted = true; video.currentTime = teaserRange(start, end, video.duration)[0]; play(); }}
      onPlaying={() => { setReady(true); setPaused(false); }} onPause={() => setPaused(true)} onError={() => setFailed(true)}
      onTimeUpdate={(event) => { const video = event.currentTarget; if (video.seeking) return; const [from, to] = teaserRange(start, end, video.duration); if (video.currentTime >= to || video.currentTime < from - .25) video.currentTime = from; }}
      onEnded={(event) => { event.currentTarget.currentTime = teaserRange(start, end, event.currentTarget.duration)[0]; if (!manualPause.current) play(); }} />
    <button type="button" className="gal-teaser-toggle" aria-label={paused ? t("Vorschau abspielen", "Play teaser") : t("Vorschau pausieren", "Pause teaser")} onClick={() => { manualPause.current = !paused; if (paused) play(); else ref.current?.pause(); }}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>
  </>;
}