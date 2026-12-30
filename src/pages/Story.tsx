import { FormEvent, useEffect, useRef, useState } from "react";
import { LanguageProvider, useLang } from "@/contexts/LanguageContext";
import SEO from "@/components/SEO";
import StoryPackages from "@/components/story/StoryPackages";
import { filmSource, SiteContent, StoryFilm, useSiteContent } from "@/lib/site-content";
import { blurOf, lightFile, photoProps } from "@/lib/story-photos";
import { Helmet } from "react-helmet-async";
import "@/styles/story.css";

const INSTAGRAM = "https://www.instagram.com/hugoundnanny";
const WHATSAPP = "https://wa.me/4916097813272";
/* Tells the browser to fetch the opening pictures first (React 18 only knows the lowercase name). */
const FIRST = { fetchpriority: "high" } as Record<string, string>;
const phone = () => window.matchMedia("(max-width:760px)").matches;
/* Desktop only: how much faster (+) or slower (-) each floating photo moves than the page. */
const SPEED = [0.18, -0.12, 0.34, 0.26, 0.12, -0.1, 0.32, 0.2];
const reduced = () => window.matchMedia("(prefers-reduced-motion:reduce)").matches;

function Film({ film }: { film: StoryFilm }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const [mid, setMid] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const source = filmSource(film.film);

  useEffect(() => {
    if (open || !button.current) return;
    const seen = new IntersectionObserver(([e]) => {
      const v = video.current;
      if (!v) return;
      v.muted = true;
      if (e.isIntersecting && !reduced()) v.play()?.catch(() => {}); else v.pause();
    }, { threshold: 0.15 });
    seen.observe(button.current);
    // Without a mouse the play button fills while the film passes the middle of the screen
    const centre = new IntersectionObserver(([e]) => setMid(e.isIntersecting), { rootMargin: "-42% 0px -42% 0px" });
    if (!window.matchMedia("(hover:hover)").matches) centre.observe(button.current);
    return () => { seen.disconnect(); centre.disconnect(); };
  }, [open]);

  if (open && source) return (
    <div className="s-film s-on">
      {source.kind === "frame"
        ? <iframe title={film.names} allow="autoplay; fullscreen" allowFullScreen src={source.src} />
        : <video src={source.src} controls autoPlay playsInline />}
    </div>
  );
  return (
    <button ref={button} type="button" className={`s-film${mid ? " s-mid" : ""}`} disabled={!source} aria-label={`${t("Film ansehen:", "Play")} ${film.names}`} onClick={() => setOpen(true)}>
      {film.preview
        ? <video ref={video} src={film.preview} poster={film.still ? lightFile(film.still, phone()) : undefined} style={{ background: blurOf(film.still) }} muted loop playsInline preload="none" />
        : film.still && <img {...photoProps(film.still, "(max-width:760px) 100vw, 1240px")} alt="" loading="lazy" />}
      <span>{film.names}</span>{source && <i />}
    </button>
  );
}

function StoryContent({ content }: { content: SiteContent }) {
  const { t, lang, setLang } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [quote, setQuote] = useState(0);
  // The opening comes first: loose photos and the short video wait until its two pictures are there
  const [opened, setOpened] = useState(false);
  const [background] = useState(() => lightFile(content.heroBackground, phone()));
  const hero = useRef<HTMLElement>(null);
  const float = useRef<HTMLElement>(null);
  const heroVideo = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const still = reduced();
    let frame = 0;
    const move = () => {
      const box = float.current;
      if (still || !box) return;
      const flat = window.matchMedia("(max-width:760px)").matches;
      box.querySelectorAll<HTMLElement>("[data-s]").forEach((f) => {
        if (flat) { f.style.transform = ""; return; }
        const y = f.offsetTop + box.offsetTop + f.offsetHeight / 2 - window.scrollY - window.innerHeight / 2;
        if (Math.abs(y) < window.innerHeight * 1.6) f.style.transform = `translate3d(0,${(y * Number(f.dataset.s)).toFixed(1)}px,0)`;
      });
    };
    const onScroll = () => {
      setScrolled(window.scrollY > window.innerHeight - 70);
      cancelAnimationFrame(frame); frame = requestAnimationFrame(move);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { window.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    let live = true;
    const go = () => { if (live) setOpened(true); };
    const timer = window.setTimeout(go, 5000);
    const pictures = [...(hero.current?.querySelectorAll("img") ?? [])];
    Promise.all(pictures.map((img) => img.complete ? null : new Promise((done) => { img.addEventListener("load", done, { once: true }); img.addEventListener("error", done, { once: true }); }))).then(go);
    return () => { live = false; window.clearTimeout(timer); };
  }, []);
  useEffect(() => {
    const v = heroVideo.current;
    if (!opened || !v || reduced()) return;
    v.muted = true;
    v.play()?.catch(() => {});
  }, [opened]);

  const quotes = content.quotes;
  const current = quotes[quote % Math.max(quotes.length, 1)];
  const step = (by: number) => setQuote((q) => (q + by + quotes.length) % quotes.length);

  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const d = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const optional = (label: string, value: string) => (value ? [`${label}: ${value}`] : []);
    const lines = [
      "Hi Hugo + Nanny!", "",
      `${t("Namen", "Names")}: ${[d.a, d.b].filter(Boolean).join(" + ")}`,
      `${t("E-Mail", "Email")}: ${d.mail}`,
      ...optional(t("Datum", "Date"), d.date),
      ...optional(t("Ort", "Place"), d.place),
      ...(d.msg ? ["", d.msg] : []),
    ];
    window.open(`${WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener");
  };

  const photo = (src: string, label: string, className?: string, speed?: number) => (
    <a key={label} href={INSTAGRAM} target="_blank" rel="noopener noreferrer" className={className} data-s={speed} aria-label={`Instagram, ${label}`}>
      {speed === undefined
        ? <img {...photoProps(src, "(max-width:760px) 50vw, 33vw")} alt="" decoding="async" loading="lazy" />
        : opened ? <img {...photoProps(src, "(max-width:760px) 40vw, 26vw")} alt="" decoding="async" />
          : <img alt="" style={{ background: blurOf(src) }} />}
    </a>
  );

  return (
    <div className="story-page" id="story-top">
      <header className={`s-bar${scrolled ? " s-on" : ""}`}>
        <a className="s-logo" href="#story-top" aria-label="hugo + nanny"><img src="/story/logo-white.png" alt="" /><span /></a>
        <nav>
          <a href="#story-films">{t("Filme", "Films")}</a>
          <a href="#story-photos">{t("Fotos", "Photos")}</a>
          <a href="#story-packages">{t("Pakete", "Packages")}</a>
          <a href="#story-date">{t("Termin anfragen", "Check your date")}</a>
          <a className="s-keep" href="/film-guide">{t("Euer Preis", "Get your price")}</a>
          <span className="s-lang">
            <button type="button" aria-pressed={lang === "de"} onClick={() => setLang("de")}>DE</button>
            <button type="button" aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
          </span>
        </nav>
      </header>

      <main>
        <section className="s-hero" ref={hero} style={{ background: blurOf(content.heroBackground) }}>
          <div className="s-back"><img src={background} alt="" {...FIRST} /></div>
          <div className="s-pair">
            <figure><img {...photoProps(content.heroPhoto, "(max-width:760px) 40vw, 26vw")} alt="" {...FIRST} /></figure>
            <figure><video ref={heroVideo} src={content.heroVideo} poster={content.heroVideo === "/story/hero.mp4" ? "/story/w/hero-640.webp" : undefined} style={{ background: blurOf(content.heroVideo) }} preload="none" muted loop playsInline aria-label={t("Kurze Momente aus einem Hochzeitsfilm", "Short moments from a wedding film")} /></figure>
          </div>
          <h1 aria-label="Hugo + Nanny"><span>Hugo +</span><span><em>Nanny</em></span></h1>
          <p className="s-sub">{t("Hochzeitsfilm + Fotografie.", "Wedding film + photography.")}<br />{t("Immer zusammen.", "Always together.")}</p>
        </section>

        <section className="s-float" ref={float}>
          <div className="s-stick">
            <h2>{lang === "de" ? <>Wir halten fest,<br />was man <em>nicht<br />planen kann.</em></> : <>We capture<br />what <em>cannot<br />be planned.</em></>}</h2>
            <div className="s-two"><a className="s-btn s-k" href="/film-guide">{t("Euren Preis sehen", "Get your price")}</a><a className="s-btn" href="#story-films">{t("Arbeiten ansehen", "See our work")}</a></div>
          </div>
          <div className="s-layer">
            {content.floating.map((src, i) => photo(src, `${t("schwebendes Foto", "floating photo")} ${i + 1}`, `s-f${i + 1}${i === 2 || i === 6 ? " s-wide" : ""}`, SPEED[i]))}
          </div>
        </section>

        {content.films.length > 0 && <section id="story-films">
          <div className="s-head"><span className="s-lab">Film</span><h2>{t("Echte", "Real")} <em>{t("Geschichten", "stories")}</em></h2></div>
          <div className="s-films">{content.films.map((film, i) => <Film key={`${i}-${film.film}`} film={film} />)}</div>
        </section>}

        <section id="story-photos" className="s-flush">
          <div className="s-head"><span className="s-lab">{t("Fotografie", "Photography")}</span><h2>{t("Echte", "Real")} <em>{t("Momente", "moments")}</em></h2></div>
          <div className="s-grid">{content.grid.map((src, i) => photo(src, `${t("Foto", "photo")} ${i + 1}`))}</div>
        </section>

        <section className="s-flush">
          <div className="s-about">
            <figure><img loading="lazy" {...photoProps(content.about, "(max-width:1000px) 100vw, 50vw")} alt={t("Die Menschen hinter Hugo + Nanny", "The people behind Hugo + Nanny")} /></figure>
            <div>
              <span className="s-lab">{t("Wer wir sind", "Who we are")}</span>
              <h2>{t("Wir erzählen", "We tell")} <em>{t("eure Geschichten.", "your stories.")}</em></h2>
              <p>{t("Wir sind kein Studio. Wir sind zwei Menschen, die sich unsterblich in Hochzeiten verliebt haben - nicht wegen des Glamours, sondern wegen der Ehrlichkeit.", "We're not a studio. We're two people who fell deeply in love with weddings - not for the glamour, but for the honesty.")}</p>
              <p>{t("Unsere Aufgabe ist einfach: Wir sind dabei. Leise, aufmerksam - damit kein Moment verloren geht. Keine gestellten Fotos, keine starren Posen.", "Our job is simple: we're there. Quiet, attentive - so no moment gets lost. No posed shots, no stiff directions.")}</p>
              <a className="s-btn" href="/gang">{t("Lernt uns kennen", "Get to know us")}</a>
            </div>
          </div>
        </section>

        <section className="s-guide" aria-labelledby="story-guide">
          <img src={background} alt="" loading="lazy" style={{ background: blurOf(content.heroBackground) }} />
          <span className="s-lab">Film Guide</span>
          <h2 id="story-guide"><span>{t("Was kostet", "What does")}</span><span><em>{t("euer Tag?", "your day cost?")}</em></span></h2>
          <p>{t("Beantwortet ein paar Fragen und seht euren Preis sofort. In 5 Minuten, für Film und Foto.", "Answer a few questions and see your price right away. 5 minutes, for film and photo.")}</p>
          <a className="s-btn s-white" href="/film-guide">{t("Euren Preis sehen", "Get your price")}</a>
        </section>

        <StoryPackages />

        {current && <section className="s-words">
          <div className="s-head"><h2>{t("Was Paare", "What")} <em>{t("über uns sagen", "couples say")}</em></h2></div>
          <div aria-live="polite"><blockquote>{t(current.de || current.en, current.en || current.de)}</blockquote><cite className="s-lab">{current.names}</cite></div>
          {quotes.length > 1 && <div className="s-arr">
            <button type="button" aria-label={t("Vorheriges Zitat", "Previous quote")} onClick={() => step(-1)}>←</button>
            <button type="button" aria-label={t("Nächstes Zitat", "Next quote")} onClick={() => step(1)}>→</button>
          </div>}
        </section>}

        <section id="story-date">
          <div className="s-contact">
            <div>
              <span className="s-lab">{t("Offene Termine 2027", "Open dates 2027")}</span>
              <h2>{t("Erzählt uns von", "Tell us about")} <em>{t("eurem Tag", "your day")}</em></h2>
              <p>{t("Wir sagen euch, ob euer Termin frei ist, und melden uns persönlich bei euch.", "We'll tell you if your date is free and get back to you personally.")}</p>
              <p><a href="/film-guide">{t("Lieber zuerst den Preis sehen? Zum Film Guide", "Rather see your price first? Open the film guide")}</a></p>
            </div>
            <form onSubmit={send}>
              <label><span>{t("Dein Name", "Your name")}</span><input name="a" autoComplete="name" required /></label>
              <label><span>{t("Name deines Partners / deiner Partnerin", "Your partner's name")}</span><input name="b" /></label>
              <label><span>{t("E-Mail", "Email")}</span><input name="mail" type="email" autoComplete="email" required /></label>
              <label><span>{t("Hochzeitsdatum", "Wedding date")}</span><input name="date" type="date" /></label>
              <label className="s-w"><span>{t("Ort", "Place")}</span><input name="place" /></label>
              <label className="s-w"><span>{t("Was sollten wir über euch wissen?", "What should we know about you two?")}</span><textarea name="msg" /></label>
              <div className="s-w">
                <button type="submit" className="s-btn s-k">{t("Per WhatsApp senden", "Send via WhatsApp")}</button>
                <small>{t("WhatsApp öffnet sich. Ihr könnt alles noch einmal lesen, bevor ihr sendet.", "WhatsApp opens, so you can read everything again before you send it.")}</small>
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer>
        <b>Hugo +<br /><em>Nanny</em></b>
        <div><a href={INSTAGRAM}>Instagram</a><a href={WHATSAPP}>WhatsApp</a><a href="/imprint">{t("Impressum", "Imprint")}</a><a href="/privacy">{t("Datenschutz", "Privacy")}</a></div>
      </footer>
    </div>
  );
}

/** English first on every visit. */
export default function Story({ content }: { content: SiteContent }) {
  return (
    <LanguageProvider>
      <SEO title="Hugo + Nanny - Wedding Film & Photography" description="Wedding film and photography, always together. Real moments, real stories by Hugo + Nanny." path="/" />
      <StoryContent content={content} />
    </LanguageProvider>
  );
}

/** Fixed address /home, also while another start page is chosen. Hidden from search engines until it is the start page. */
export function StoryRoute() {
  const content = useSiteContent();
  if (!content) return <div className="hn-pre" />;
  return <>{content.startPage !== "story" && <Helmet><meta name="robots" content="noindex" /></Helmet>}<Story content={content} /></>;
}
