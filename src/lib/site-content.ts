import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

/** Editable content of the "Story" landing page and the choice of start page. */
export type StartPage = "current" | "story";
export interface StoryFilm { names: string; film: string; preview: string; still: string }
export interface StoryQuote { names: string; en: string; de: string }
export interface SiteContent {
  startPage: StartPage;
  heroBackground: string;
  heroPhoto: string;
  heroVideo: string;
  floating: string[];
  films: StoryFilm[];
  grid: string[];
  about: string;
  quotes: StoryQuote[];
}

const p = (name: string) => `/story/${name}`;

export const DEFAULT_CONTENT: SiteContent = {
  startPage: "current",
  heroBackground: p("bg.jpg"),
  heroPhoto: p("lm6.jpg"),
  heroVideo: p("hero.mp4"),
  floating: ["lm9", "lm32", "em388", "lm16", "em278", "lm49", "em295", "em7"].map((n) => p(`${n}.jpg`)),
  films: [
    { names: "Eddie + Mel", film: "https://fast.wistia.net/embed/iframe/1tt9dtcb3n", preview: p("film-em.mp4"), still: p("film-em.jpg") },
    { names: "Dario + Marie", film: "https://fast.wistia.net/embed/iframe/ejclzzj2uc", preview: p("film-dm.mp4"), still: p("film-dm.jpg") },
    { names: "Toni + Freddi", film: "https://fast.wistia.net/embed/iframe/shthso9t3v", preview: p("film-tf.mp4"), still: p("film-tf.jpg") },
  ],
  grid: ["lm36", "em368", "lm5", "lm8", "em374", "lm52", "tf02", "lm22", "lm29", "lm30", "em394", "lm40"].map((n) => p(`${n}.jpg`)),
  about: p("about.jpg"),
  quotes: [
    { names: "Juliana + Stephan", en: "At first we wondered whether we even needed a wedding film - thank god we didn't skip it. A film captures emotions, voices and movement in a way photos alone never could.", de: "Anfangs haben wir überlegt, ob wir auf ein Hochzeitsvideo verzichten können - zum Glück haben wir es nicht getan! Denn ein Video fängt Emotionen, Stimmen und Bewegungen ein, wie es Fotos allein niemals könnten." },
    { names: "Eddie + Mel", en: "They gave everything and truly took the time to get to know us, our relationship and our special week. The quality of the photos and videos is authentic and unique.", de: "Sie haben alles gegeben und sich wirklich Zeit genommen, uns, unsere Beziehung und unsere besondere Woche kennenzulernen. Die Qualität der Fotos und Videos ist authentisch und einzigartig." },
    { names: "Isabel + Peter", en: "The first look at our photos was one of our favourite moments, and the emotions were priceless.", de: "Der First Look mit unseren Bildern war einer unserer Lieblingsmomente und die Emotionen dabei unbezahlbar." },
  ],
};

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
/** Only site paths and https addresses may be used as media. */
export const safeMedia = (value: unknown, fallback = "") => {
  const v = text(value);
  return /^https:\/\//i.test(v) || /^\/(?!\/)/.test(v) ? v : fallback;
};
const list = (value: unknown): Record<string, unknown>[] => (Array.isArray(value) ? value.filter((x) => x && typeof x === "object") : []);

/** Fills every gap with the built-in picture, so an empty or broken record never breaks the page. */
export function toSiteContent(raw: unknown): SiteContent {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const d = DEFAULT_CONTENT;
  const slots = (value: unknown, base: string[]) => base.map((b, i) => safeMedia(Array.isArray(value) ? value[i] : "", b));
  const films = list(r.films).map((f) => ({ names: text(f.names), film: text(f.film), preview: safeMedia(f.preview), still: safeMedia(f.still) }));
  const quotes = list(r.quotes).map((q) => ({ names: text(q.names), en: text(q.en), de: text(q.de) })).filter((q) => q.en || q.de);
  return {
    startPage: r.startPage === "story" ? "story" : "current",
    heroBackground: safeMedia(r.heroBackground, d.heroBackground),
    heroPhoto: safeMedia(r.heroPhoto, d.heroPhoto),
    heroVideo: safeMedia(r.heroVideo, d.heroVideo),
    floating: slots(r.floating, d.floating),
    films: Array.isArray(r.films) ? films : d.films,
    grid: slots(r.grid, d.grid),
    about: safeMedia(r.about, d.about),
    quotes: Array.isArray(r.quotes) ? quotes : d.quotes,
  };
}

// hn_site_settings is this site's own table and is not in the generated types.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = () => (supabase as any).from("hn_site_settings");
const CACHE = "hn-site-content";

/** index.html already asks for the content while the code is still loading. Used once, then the table is read directly. */
type Early = Window & { __hnContent?: Promise<{ data: unknown }[]> | null };

async function firstContent(): Promise<SiteContent> {
  const early = (window as Early).__hnContent;
  (window as Early).__hnContent = null;
  if (early) {
    try { return toSiteContent((await early)[0]?.data); } catch { /* ask again below */ }
  }
  return loadSiteContent();
}

export async function loadSiteContent(): Promise<SiteContent> {
  const { data, error } = await table().select("data").eq("id", "landing").maybeSingle();
  if (error) throw error;
  return toSiteContent(data?.data);
}

export async function saveSiteContent(content: SiteContent): Promise<string | null> {
  const { data, error } = await table().upsert({ id: "landing", data: content, updated_at: new Date().toISOString() }).select("id");
  if (error) return error.message;
  return data?.length ? null : "Keine Berechtigung";
}

const cached = () => {
  try { const c = localStorage.getItem(CACHE); return c ? toSiteContent(JSON.parse(c)) : DEFAULT_CONTENT; } catch { return DEFAULT_CONTENT; }
};

/** null while loading. After 2 s without an answer the last known content is used, so the page always opens. */
export function useSiteContent(): SiteContent | null {
  const [content, setContent] = useState<SiteContent | null>(null);
  useEffect(() => {
    let live = true;
    const fallback = () => live && setContent((c) => c ?? cached());
    const timer = window.setTimeout(fallback, 2000);
    firstContent().then((c) => {
      try { localStorage.setItem(CACHE, JSON.stringify(c)); } catch { /* private mode */ }
      if (live) setContent((old) => old ?? c);
    }).catch(fallback).finally(() => window.clearTimeout(timer));
    return () => { live = false; window.clearTimeout(timer); };
  }, []);
  return content;
}

/** Turns a film link (Wistia, YouTube, Vimeo, Dropbox or a video file) into something the page can play. */
export function filmSource(value: string): { kind: "frame" | "file"; src: string } | null {
  const v = value.trim();
  const wistia = /^[a-z0-9]{10}$/i.test(v) ? v : v.match(/wistia\.(?:com|net)\/(?:medias|embed\/(?:iframe|medias))\/([a-z0-9]{10})/i)?.[1];
  if (wistia) return { kind: "frame", src: `https://fast.wistia.net/embed/iframe/${wistia}?autoPlay=true` };
  const yt = v.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/i)?.[1];
  if (yt) return { kind: "frame", src: `https://www.youtube-nocookie.com/embed/${yt}?autoplay=1&rel=0` };
  const vimeo = v.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/([a-z0-9]+))?/i);
  if (vimeo) return { kind: "frame", src: `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1${vimeo[2] ? `&h=${vimeo[2]}` : ""}` };
  if (!/^https:\/\//i.test(v) && !/^\/(?!\/)/.test(v)) return null;
  if (/^https:\/\/(www\.)?dropbox\.com\//i.test(v)) {
    const url = new URL(v); url.searchParams.delete("dl"); url.searchParams.set("raw", "1");
    return { kind: "file", src: url.toString() };
  }
  return { kind: "file", src: v };
}

/** Tells the admin which kind of link was recognised. */
export function filmLabel(value: string): string {
  if (!value.trim()) return "Noch kein Link";
  const source = filmSource(value);
  if (!source) return "Diesen Link kennt die Seite nicht. Bitte den ganzen Link mit https:// einfügen";
  if (source.src.includes("wistia")) return "Erkannt: Wistia";
  if (source.src.includes("youtube")) return "Erkannt: YouTube";
  if (source.src.includes("vimeo")) return "Erkannt: Vimeo";
  return source.src.includes("dropbox.com") ? "Erkannt: Dropbox" : "Erkannt: Videodatei";
}
