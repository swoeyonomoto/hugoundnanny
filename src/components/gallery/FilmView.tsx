import { useState } from "react";
import { filmPosterUrl } from "@/lib/gallery-posters";
import { dropboxVideoUrl } from "@/lib/gallery-media";
import { filmTypeLabel } from "@/lib/gallery-films";

export type Film = { id: string; kind: "highlight" | "film" | "reel"; title: string; url: string; label?: string; poster?: string };

export const wistiaId = (value: string) => {
  const v = value.trim();
  const m = v.match(/(?:medias|iframe)\/([a-z0-9]+)/i) || v.match(/wvideo=([a-z0-9]+)/i);
  return m ? m[1] : v;
};

export const parseFilms = (value: unknown): Film[] =>
  Array.isArray(value)
    ? value.filter((f): f is Film => Boolean(f) && typeof f === "object" && "url" in f).map((f, i) => ({ id: f.id || `f${i}`, kind: f.kind || "film", title: f.title || "", url: String(f.url), ...(typeof f.label === "string" && f.label ? { label: f.label } : {}), ...(typeof f.poster === "string" && f.poster ? { poster: f.poster } : {}) }))
    : [];

const Player = ({ film, vertical, fallbackPoster, playLabel }: { film: Film; vertical?: boolean; fallbackPoster?: string | null; playLabel: string }) => {
  const [started, setStarted] = useState(false);
  const videoUrl = dropboxVideoUrl(film.url);
  const own = filmPosterUrl(film.poster);
  const poster = own ?? fallbackPoster ?? null;
  return (
  <div className={`gf-player${vertical ? " is-vertical" : ""}`}>
    {poster && !started && (videoUrl || own) ? <button type="button" className="gf-poster" aria-label={`${film.title || "Film"} - ${playLabel}`} onClick={() => setStarted(true)}><img src={poster} alt="" loading="lazy" /><span aria-hidden /></button>
    : videoUrl ? <video src={started ? videoUrl : `${videoUrl}#t=0.1`} autoPlay={started} controls playsInline preload="metadata" aria-label={film.title || "Film"} className="absolute inset-0 h-full w-full object-contain" />
    : <iframe
      src={`https://fast.wistia.net/embed/iframe/${wistiaId(film.url)}?videoFoam=false&playerColor=141414${started ? "&autoPlay=true" : ""}`}
      title={film.title || "Film"}
      allow="autoplay; fullscreen; picture-in-picture"
      allowFullScreen
      loading="lazy"
    />}
  </div>
  );
};

const Heading = ({ children }: { children: string }) => (
  <header className="gf-heading"><h2>{children}</h2><span aria-hidden /></header>
);

type Props = { films: Film[]; images: string[]; fallbackPoster?: string | null; t: (de: string, en: string) => string };

export default function FilmView({ films, images, fallbackPoster, t }: Props) {
  const play = { fallbackPoster, playLabel: t("abspielen", "play") };
  const highlight = films.filter((f) => f.kind === "highlight");
  const others = films.filter((f) => f.kind === "film");
  const reels = films.filter((f) => f.kind === "reel");
  const filmHeading = (f: Film) => { const label = filmTypeLabel(f, t); return <>{label && <p className="gal-label gf-type">{label}</p>}{f.title && <h3 className="gf-film-title">{f.title}</h3>}</>; };
  let imgIndex = 0;
  const nextImage = () => (images.length ? images[imgIndex++ % images.length] : null);
  const still = (key: string, side: "l" | "r") => {
    const src = imgIndex < images.length ? nextImage() : null;
    return src ? <figure key={key} className={`gf-still gf-still-${side}`}><img src={src} alt="" loading="lazy" /></figure> : null;
  };

  if (!films.length) return <p className="gf-empty">{t("Euer Film ist bald hier.", "Your film will be here soon.")}</p>;

  return (
    <div className="gal-film">
      {highlight.length > 0 && <section id="gf-film" className="gf-section">
        <Heading>{t("Der Film", "The Film")}</Heading>
        {highlight.map((f, i) => <div key={f.id} className="gf-highlight-item"><div className="gf-wide">{filmHeading(f)}<Player film={f} {...play} /></div>{still(`h${i}`, i % 2 ? "l" : "r")}</div>)}
      </section>}
      {others.length > 0 && <section id="gf-films" className="gf-section">
        <Heading>{highlight.length > 0 ? t("Weitere Filme", "More films") : t("Filme", "Films")}</Heading>
        {others.map((f, i) => <div key={f.id} className={`gf-offset gf-offset-${i % 2 ? "r" : "l"}`}>{filmHeading(f)}<Player film={f} {...play} />{i % 2 === 1 && still(`o${i}`, "l")}</div>)}
      </section>}
      {reels.length > 0 && <section id="gf-shorts" className="gf-section">
        <Heading>Shorts</Heading>
        <div className="gf-reels">{reels.map((f) => <div key={f.id} className="gf-reel">{filmHeading(f)}<Player film={f} vertical {...play} /></div>)}</div>
      </section>}
      {imgIndex < images.length && <section className="gf-section gf-closing">{images.slice(imgIndex).map((src, i) => <figure key={src} className={`gf-still gf-still-${i % 2 ? "l" : "r"}`}><img src={src} alt="" loading="lazy" /></figure>)}</section>}
    </div>
  );
}
