import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, Check, ChevronsUpDown, Copy, ExternalLink, Film as FilmIcon, Images, LayoutGrid, MoreHorizontal, Pencil, Plus, Save, Search, Share2, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Film, parseFilms } from "@/components/gallery/FilmView";
import FilmTypeField from "@/components/gallery/FilmTypeField";
import FilmPosterField from "@/components/gallery/FilmPosterField";
import NewGalleryForm from "@/components/gallery/NewGalleryForm";
import FilmExtrasEditor from "@/components/gallery/FilmExtrasEditor";
import { parseFilmExtras, withFilmExtras } from "@/lib/gallery-extras";
import { filmTypeLabel } from "@/lib/gallery-films";
import { dropboxVideoUrl, validGalleryFilm, validGalleryFolder } from "@/lib/gallery-media";
import { GalleryPresentation, parseGalleryPresentation, withGalleryPresentation } from "@/lib/gallery-presentation";
import { GalleryLanguage, loadGalleryLanguages, saveGalleryLanguage } from "@/lib/gallery-settings";
import { galleryCoverAvailable, galleryShareBlock, galleryShareUrl } from "@/lib/gallery-sharing";
import { filmPosterUrl, firstFilmPosterUrl } from "@/lib/gallery-posters";

type Entry = { tag: string; name: string; path: string };
type GalleryConfig = {
  id: string; slug: string; dropbox_path: string; couple_name: string; wedding_date: string; location: string;
  cover_path: string | null; highlight_paths: string[]; story_label_de: string; story_label_en: string;
  story_heading_de: string; story_heading_en: string; active: boolean;
  has_photos?: boolean; films?: unknown; film_image_paths?: string[];
};
type Size = { label: string; price: number };
type Product = { id: string; slug: string; title: string; description_de: string; description_en: string; image_url: string; sizes: unknown; coming_soon: boolean; active: boolean; sort_index: number };
type PickMode = "cover" | "highlight" | "film";

const FN = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/dropbox-media`;
const thumb = (path: string) => `${FN}?mode=thumb&size=w480h320&path=${encodeURIComponent(path)}`;
const isImage = (name: string) => /\.(jpe?g|png|webp|heic)$/i.test(name);
const SECTIONS = [["overview", "Übersicht", LayoutGrid], ["photos", "Fotos", Images], ["films", "Filme", FilmIcon], ["share", "Teilen", Share2]] as const;
const snapshot = (gallery: GalleryConfig, language: GalleryLanguage) => JSON.stringify([gallery, language]);
const initials = (name: string) => name.split(/[^\p{L}]+/u).filter(Boolean).slice(0, 2).map((part) => part[0]).join(" + ").toUpperCase();
const matches = (item: GalleryConfig, query: string) => `${item.couple_name} ${item.location} ${item.wedding_date} ${item.slug}`.toLowerCase().includes(query.trim().toLowerCase());

async function listDropbox(path: string) {
  const output: Entry[] = [];
  let cursor: string | null = null;
  do {
    const { data, error } = await supabase.functions.invoke("dropbox-list", { body: cursor ? { cursor } : { path } });
    if (error) throw error;
    output.push(...data.entries);
    cursor = data.hasMore ? data.cursor : null;
  } while (cursor);
  return output;
}

const Cover = ({ item }: { item: GalleryConfig }) => {
  const image = filmPosterUrl(item.cover_path, "w480h320") ?? firstFilmPosterUrl(parseFilms(item.films), "w480h320");
  return <span className="ga-cover">{image ? <img src={image} alt="" loading="lazy" /> : <span>{initials(item.couple_name) || "?"}</span>}</span>;
};

const Toggle = ({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (value: boolean) => void }) => (
  <label className="ga-toggle"><span><strong>{label}</strong><small>{hint}</small></span><input type="checkbox" role="switch" className="ga-switch" checked={checked} onChange={(e) => onChange(e.target.checked)} /></label>
);

export default function GalleryWorkspace({ onMessage }: { onMessage: (message: string) => void }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const section = SECTIONS.some(([id]) => id === searchParams.get("section")) ? searchParams.get("section")! : "overview";
  const setSection = (next: string) => setSearchParams((previous) => { const params = new URLSearchParams(previous); params.set("section", next); return params; }, { replace: true });
  const [loaded, setLoaded] = useState(false);
  const [galleries, setGalleries] = useState<GalleryConfig[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [languages, setLanguages] = useState<Record<string, GalleryLanguage>>({});
  const [saved, setSaved] = useState<Record<string, string>>({});
  const [activeId, setActiveId] = useState("");
  const [creating, setCreating] = useState(false);
  const [photos, setPhotos] = useState<Entry[]>([]);
  const [query, setQuery] = useState("");
  const [switching, setSwitching] = useState(false);
  const [pickMode, setPickMode] = useState<PickMode>("cover");
  const [saving, setSaving] = useState(false);
  const gallery = galleries.find((item) => item.id === activeId);
  const language = (id: string) => languages[id] ?? "en";
  const isDirty = (item: GalleryConfig) => saved[item.id] !== undefined && saved[item.id] !== snapshot(item, language(item.id));
  const dirty = gallery ? isDirty(gallery) : false;
  const anyDirty = galleries.some(isDirty);

  const load = async () => {
    const [{ data: galleryData }, { data: productData }, languageData] = await Promise.all([
      supabase.from("gallery_configs").select("*").order("created_at"),
      supabase.from("gallery_products").select("*").order("sort_index"),
      loadGalleryLanguages(),
    ]);
    const items = (galleryData ?? []) as GalleryConfig[];
    setGalleries(items);
    setProducts(productData ?? []);
    setLanguages(languageData);
    setSaved(Object.fromEntries(items.map((item) => [item.id, snapshot(item, languageData[item.id] ?? "en")])));
    setLoaded(true);
  };

  useEffect(() => { void load(); }, []);

  useEffect(() => {
    if (!anyDirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [anyDirty]);

  useEffect(() => {
    setPhotos([]);
    if (!gallery?.dropbox_path) return;
    let cancelled = false;
    listDropbox(gallery.dropbox_path).then(async (items) => {
      const groups = await Promise.all(items.filter((item) => item.tag === "folder").map((folder) => listDropbox(folder.path)));
      return [...items, ...groups.flat()];
    })
      .then((items) => { if (!cancelled) setPhotos(items.filter((item) => item.tag === "file" && isImage(item.name))); })
      .catch(() => setPhotos([]));
    return () => { cancelled = true; };
  }, [gallery?.id, gallery?.dropbox_path]);

  const update = (field: keyof GalleryConfig, value: string | boolean | string[] | Film[] | null) => {
    if (!gallery) return;
    setGalleries((items) => items.map((item) => item.id === gallery.id ? { ...item, [field]: field === "films" ? withGalleryPresentation(withFilmExtras(value, parseFilmExtras(item.films)), parseGalleryPresentation(item.films)) : value } : item));
  };

  const open = (id: string) => { setActiveId(id); setCreating(false); setSwitching(false); setQuery(""); onMessage(""); window.scrollTo({ top: 0 }); };
  const toLibrary = () => { setActiveId(""); setCreating(false); setSwitching(false); setQuery(""); };

  const shareUrl = galleryShareUrl;
  const directUrl = (item: GalleryConfig) => `https://hugo-nanny.de/gallery/${encodeURIComponent(item.slug)}`;
  const copyLink = async (item: GalleryConfig, direct = false) => {
    const blocked = galleryShareBlock(item, isDirty(item));
    if (blocked) return onMessage(blocked);
    try {
      await navigator.clipboard.writeText(shareUrl(item));
      onMessage(direct ? "Direkter Galerie-Link kopiert." : "WhatsApp-Link kopiert – zeigt Namen, Datum und Headerfoto in der Vorschau.");
    } catch { onMessage("Link konnte nicht kopiert werden."); }
  };
  const shareGallery = async (item: GalleryConfig) => {
    const blocked = galleryShareBlock(item, isDirty(item));
    if (blocked) return onMessage(blocked);
    if (!navigator.share) return copyLink(item);
    try {
      await navigator.share({ title: item.couple_name, url: shareUrl(item) });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) onMessage("Teilen nicht verfügbar. Bitte den Link kopieren.");
    }
  };
  const copySectionLink = async (item: GalleryConfig, section: "video" | "photos") => {
    const blocked = galleryShareBlock(item, isDirty(item));
    if (blocked) return onMessage(blocked);
    try { await navigator.clipboard.writeText(shareUrl(item, section)); onMessage(section === "video" ? "Film-zuerst-Link kopiert." : "Fotos-zuerst-Link kopiert."); }
    catch { onMessage("Link konnte nicht kopiert werden."); }
  };
  const view = (item: GalleryConfig) => window.open(`/gallery/${encodeURIComponent(item.slug)}`, "_blank", "noopener,noreferrer");

  const save = async () => {
    if (!gallery || saving) return;
    if (gallery.has_photos !== false && !validGalleryFolder(gallery.dropbox_path)) return onMessage("Bitte einen Dropbox-Ordnerpfad eingeben, z. B. /2026/Karo_Amir.");
    if (parseFilms(gallery.films).some((film) => !validGalleryFilm(film.url))) return onMessage("Bitte gültige Dropbox-Dateilinks oder Wistia-Links für die Filme eingeben.");
    const header = parseGalleryPresentation(gallery.films);
    if (header.teaser && !parseFilms(gallery.films).some((film) => film.id === header.filmId && dropboxVideoUrl(film.url))) return onMessage("Bitte einen Dropbox-Film für den Teaser auswählen oder den Teaser ausschalten.");
    setSaving(true);
    const coverUrl = filmPosterUrl(gallery.cover_path, "w640h480");
    if (gallery.cover_path && (!coverUrl || !await galleryCoverAvailable(coverUrl))) {
      setSaving(false);
      return onMessage("Das Titelbild ist nicht erreichbar. Bitte wählt es erneut – als Foto oder über ein Film-Vorschaubild.");
    }
    const { id, ...changes } = gallery;
    const { error } = await supabase.from("gallery_configs").update(changes as never).eq("id", id);
    if (error) { setSaving(false); return onMessage("Galerie konnte nicht gespeichert werden."); }
    const languageSaved = await saveGalleryLanguage(id, language(id));
    setSaved((items) => ({ ...items, [id]: snapshot(gallery, language(id)) }));
    setSaving(false);
    onMessage(languageSaved ? "Galerie gespeichert." : "Galerie gespeichert, aber die Sprache konnte nicht gespeichert werden.");
  };

  const saveProduct = async (product: Product) => {
    const { id, sizes, ...rest } = product;
    const { error } = await supabase.from("gallery_products").update({ ...rest, sizes: sizes as never }).eq("id", id);
    onMessage(error ? "Produkt konnte nicht gespeichert werden." : `${product.title} gespeichert.`);
  };
  const setProduct = (id: string, patch: (item: Product) => Partial<Product>) => setProducts((items) => items.map((item) => item.id === id ? { ...item, ...patch(item) } : item));
  const parsedSizes = (value: unknown): Size[] => Array.isArray(value) ? value.filter((item): item is Size => Boolean(item) && typeof item === "object" && "label" in item && "price" in item) : [];

  const filtered = useMemo(() => galleries.filter((item) => matches(item, query)), [galleries, query]);
  const films = gallery ? parseFilms(gallery.films) : [];
  const presentation = parseGalleryPresentation(gallery?.films);
  const teaserFilms = films.filter((film) => dropboxVideoUrl(film.url));
  const setPresentation = (patch: Partial<GalleryPresentation>) => {
    if (!gallery) return;
    setGalleries((items) => items.map((item) => item.id === gallery.id ? { ...item, films: withGalleryPresentation(item.films, parseGalleryPresentation([{ gallery_presentation: { ...parseGalleryPresentation(item.films), ...patch } }])) } : item));
  };
  const setFilms = (next: Film[]) => update("films", next);
  const filmImages = gallery?.film_image_paths ?? [];

  const pick = (path: string) => {
    if (!gallery) return;
    if (pickMode === "cover") return update("cover_path", gallery.cover_path === path ? null : path);
    if (pickMode === "highlight") return update("highlight_paths", gallery.highlight_paths.includes(path) ? gallery.highlight_paths.filter((item) => item !== path) : [...gallery.highlight_paths, path]);
    update("film_image_paths", filmImages.includes(path) ? filmImages.filter((item) => item !== path) : [...filmImages, path]);
  };

  if (!loaded) return <p className="ga-loading">Galerien werden geladen …</p>;

  if (creating) return <>
    <Button variant="ghost" size="sm" className="ga-back" onClick={toLibrary}><ArrowLeft size={16} />Alle Galerien</Button>
    <NewGalleryForm onCancel={toLibrary} onCreated={async (id) => { await load(); open(id); onMessage("Galerie erstellt. Sobald alles passt, oben auf Live schalten und speichern."); }} />
  </>;

  if (!gallery) return <section className="ga-library">
    <div className="ga-library-head">
      <div><h1>Galerien</h1><p>{galleries.length} {galleries.length === 1 ? "Galerie" : "Galerien"} · {galleries.filter((item) => item.active).length} live</p></div>
      <Button onClick={() => setCreating(true)}><Plus size={16} />Neue Galerie</Button>
    </div>
    {galleries.length > 3 && <div className="ga-search"><Search size={16} aria-hidden /><input type="search" aria-label="Galerien durchsuchen" placeholder="Paar, Ort oder Datum suchen" value={query} onChange={(e) => setQuery(e.target.value)} /></div>}
    {!galleries.length && <p className="ga-empty">Noch keine Galerie. Mit „Neue Galerie“ legt ihr die erste an.</p>}
    {galleries.length > 0 && !filtered.length && <p className="ga-empty">Keine Galerie gefunden.</p>}
    <div className="ga-cards">{filtered.map((item) => { const count = parseFilms(item.films).length; return <article key={item.id} className="ga-card">
      <button type="button" className="ga-card-open" aria-label={`${item.couple_name} bearbeiten`} onClick={() => open(item.id)}>
        <Cover item={item} />
        <span className="ga-card-body">
          <strong>{item.couple_name}</strong>
          <small>{[item.wedding_date, item.location].filter(Boolean).join(" · ") || "Ohne Datum"}</small>
          <span className="ga-chips">
            <span className={item.active ? "is-live" : "is-draft"}>{item.active ? "Live" : "Entwurf"}</span>
            <span>{item.has_photos === false ? "Nur Film" : "Fotos"}</span>
            {count > 0 && <span>{count} {count === 1 ? "Film" : "Filme"}</span>}
            {isDirty(item) && <span className="is-dirty">Ungespeichert</span>}
          </span>
        </span>
      </button>
      <div className="ga-card-actions">
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" title="Galerie-Aktionen" aria-label={`Aktionen für ${item.couple_name}`}><MoreHorizontal size={20} /></Button></DropdownMenuTrigger>
          <DropdownMenuContent className="ga-gallery-menu" align="end" sideOffset={8} collisionPadding={12}>
            <DropdownMenuLabel>{item.couple_name}</DropdownMenuLabel>
            {!item.active && <p className="ga-menu-note">Entwurf – vor dem Verschicken live schalten.</p>}
            <DropdownMenuItem onSelect={() => open(item.id)}><Pencil size={16} />Galerie bearbeiten</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => view(item)}><ExternalLink size={16} />Galerie ansehen</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuLabel>Teilen</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => { void copyLink(item); }}><Copy size={16} />WhatsApp-Link kopieren</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => { void copyLink(item, true); }}><Copy size={16} />Direkten Link kopieren</DropdownMenuItem>
            {count > 0 && <DropdownMenuItem onSelect={() => { void copySectionLink(item, "video"); }}><FilmIcon size={16} />Film zuerst – Link kopieren</DropdownMenuItem>}
            {item.has_photos !== false && <DropdownMenuItem onSelect={() => { void copySectionLink(item, "photos"); }}><Images size={16} />Fotos zuerst – Link kopieren</DropdownMenuItem>}
            {typeof navigator.share === "function" && <DropdownMenuItem onSelect={() => { void shareGallery(item); }}><Share2 size={16} />Über andere App teilen</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </article>; })}</div>
    <details className="ga-shop-details"><summary>Shop-Produkte verwalten</summary><div className="ga-product-list">{products.map((product) => <article key={product.id}><div className="ga-product-fields">
      <label>Name<input value={product.title} onChange={(e) => setProduct(product.id, () => ({ title: e.target.value }))} /></label>
      <label>Bild-URL<input value={product.image_url} onChange={(e) => setProduct(product.id, () => ({ image_url: e.target.value }))} /></label>
      <label className="ga-wide">Beschreibung Deutsch<textarea rows={2} value={product.description_de} onChange={(e) => setProduct(product.id, () => ({ description_de: e.target.value }))} /></label>
      <label className="ga-wide">Beschreibung Englisch<textarea rows={2} value={product.description_en} onChange={(e) => setProduct(product.id, () => ({ description_en: e.target.value }))} /></label>
    </div><div className="ga-sizes">{parsedSizes(product.sizes).map((size, index) => <div key={index}>
      <input aria-label="Größe" value={size.label} onChange={(e) => setProduct(product.id, (item) => ({ sizes: parsedSizes(item.sizes).map((old, i) => i === index ? { ...old, label: e.target.value } : old) }))} />
      <input aria-label="Preis" type="number" value={size.price} onChange={(e) => setProduct(product.id, (item) => ({ sizes: parsedSizes(item.sizes).map((old, i) => i === index ? { ...old, price: Number(e.target.value) } : old) }))} />
    </div>)}</div><div className="ga-product-actions"><label><input type="checkbox" checked={product.coming_soon} onChange={(e) => setProduct(product.id, () => ({ coming_soon: e.target.checked }))} /> Coming soon</label><Button onClick={() => saveProduct(product)}><Save /> Speichern</Button></div></article>)}</div></details>
  </section>;

  return <section className="ga-editor" key={gallery.id}>
    <div className="ga-editor-bar">
      <Button variant="ghost" size="icon" title="Alle Galerien" aria-label="Alle Galerien" onClick={toLibrary}><ArrowLeft size={18} /></Button>
      <div className="ga-current-wrap">
        <button type="button" className="ga-current" aria-label="Galerie wechseln" aria-expanded={switching} onClick={() => setSwitching((value) => !value)}>
          <Cover item={gallery} />
          <span><strong>{gallery.couple_name || "Ohne Namen"}</strong><small>{dirty ? "Ungespeicherte Änderungen" : gallery.active ? "Live" : "Entwurf"}</small></span>
          <ChevronsUpDown size={16} aria-hidden />
        </button>
        {switching && <>
          <button type="button" className="ga-switch-backdrop" aria-label="Schließen" onClick={() => setSwitching(false)} />
          <div className="ga-switch-panel">
            <div className="ga-search"><Search size={16} aria-hidden /><input autoFocus type="search" aria-label="Galerien durchsuchen" placeholder="Galerie suchen" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
            <ul>{filtered.map((item) => <li key={item.id}><button type="button" aria-current={item.id === gallery.id ? "true" : undefined} onClick={() => open(item.id)}><Cover item={item} /><span><strong>{item.couple_name}</strong><small>{[item.wedding_date, item.active ? "Live" : "Entwurf"].filter(Boolean).join(" · ")}</small></span>{item.id === gallery.id && <Check size={16} aria-hidden />}</button></li>)}</ul>
            <button type="button" className="ga-switch-new" onClick={() => { setSwitching(false); setCreating(true); }}><Plus size={16} />Neue Galerie</button>
          </div>
        </>}
      </div>
      <div className="ga-bar-actions">
        <Button variant="ghost" size="icon" title="WhatsApp-Link kopieren" aria-label="WhatsApp-Link kopieren" onClick={() => copyLink(gallery)}><Copy size={17} /></Button>
        <Button variant="ghost" size="icon" title="Galerie ansehen" aria-label="Galerie ansehen" onClick={() => view(gallery)}><ExternalLink size={17} /></Button>
        <Button className="ga-save" disabled={saving || !dirty} onClick={save}>{dirty ? <Save size={16} /> : <Check size={16} />}{saving ? "Speichert …" : dirty ? "Speichern" : "Gespeichert"}</Button>
      </div>
    </div>

    <nav className="ga-editor-tabs" aria-label="Galerie bearbeiten">
      {SECTIONS.map(([id, title, Icon]) => <button key={id} type="button" aria-current={section === id ? "page" : undefined} onClick={() => setSection(id)}><Icon size={16} aria-hidden />{title}</button>)}
    </nav>

    <div hidden={section !== "overview"} className="ga-editor-panel">
      <div className="ga-block ga-toggles">
        <Toggle label="Galerie live" hint={gallery.active ? "Das Paar kann die Galerie über den Link öffnen." : "Entwurf: nur ihr seht die Galerie."} checked={gallery.active} onChange={(value) => update("active", value)} />
        <Toggle label="Fotos in der Galerie anzeigen" hint="Ausgeschaltet zeigt die Galerie nur Filme. Eure Fotos bleiben erhalten." checked={gallery.has_photos !== false} onChange={(value) => update("has_photos", value)} />
      </div>
      <div className="ga-block">
        <h2>Start der Galerie</h2>
        <label>Zuerst anzeigen<select value={presentation.first} onChange={(e) => setPresentation({ first: e.target.value as GalleryPresentation["first"] })}><option value="photos">Fotos zuerst</option><option value="film">Film zuerst</option></select></label>
        <p className="ga-editor-hint">Links mit /video oder /photos öffnen direkt die gewünschte Ansicht. Die andere Ansicht bleibt verfügbar.</p>
      </div>
      <div className="ga-block">
        <h2>Paar & Hochzeit</h2>
        <div className="ga-form-grid">
          <label>Name<input value={gallery.couple_name} onChange={(e) => update("couple_name", e.target.value)} /></label>
          <label>Datum<input value={gallery.wedding_date} onChange={(e) => update("wedding_date", e.target.value)} /></label>
          <label>Ort<input value={gallery.location} onChange={(e) => update("location", e.target.value)} /></label>
          <label>Sprache der Galerie<select value={language(gallery.id)} onChange={(e) => setLanguages((items) => ({ ...items, [gallery.id]: e.target.value as GalleryLanguage }))}><option value="de">Deutsch</option><option value="en">English</option></select></label>
        </div>
      </div>
      <details className="ga-block ga-editor-details"><summary>Texte & Link-Name</summary><div className="ga-form-grid">
        <label className="ga-wide">URL-Name<input value={gallery.slug} onChange={(e) => update("slug", e.target.value)} /></label>
        <label>Label Deutsch<input value={gallery.story_label_de} onChange={(e) => update("story_label_de", e.target.value)} /></label>
        <label>Label Englisch<input value={gallery.story_label_en} onChange={(e) => update("story_label_en", e.target.value)} /></label>
        <label className="ga-wide">Überschrift Deutsch<input value={gallery.story_heading_de} onChange={(e) => update("story_heading_de", e.target.value)} /></label>
        <label className="ga-wide">Überschrift Englisch<input value={gallery.story_heading_en} onChange={(e) => update("story_heading_en", e.target.value)} /></label>
      </div></details>
    </div>

    <div hidden={section !== "photos"} className="ga-editor-panel">
      <div className="ga-block">
        <h2>Foto-Ordner</h2>
        <label>Dropbox-Ordner für Fotos<input value={gallery.dropbox_path} placeholder="/2026/Karo_Amir" onChange={(e) => update("dropbox_path", e.target.value)} /></label>
        {gallery.has_photos === false && <p className="ga-editor-hint">Fotos sind öffentlich ausgeblendet. Unter Übersicht könnt ihr sie wieder einschalten.</p>}
      </div>
      <div className="ga-block">
        <h2>Bildauswahl</h2>
        <div className="ga-pick-modes" role="group" aria-label="Was möchtet ihr auswählen?">
          {([["cover", "Titelbild", gallery.cover_path ? 1 : 0], ["highlight", "Highlights", gallery.highlight_paths.length], ["film", "Film-Bilder", filmImages.length]] as const).map(([id, title, count]) => <button key={id} type="button" aria-pressed={pickMode === id} onClick={() => setPickMode(id)}>{title}<small>{count}</small></button>)}
        </div>
        <p className="ga-editor-hint">{pickMode === "cover" ? "Tippt auf das Foto, das oben in der Galerie und in der Link-Vorschau erscheint." : pickMode === "highlight" ? "Tippt auf alle Fotos, die als Highlights gezeigt werden." : "Tippt auf Fotos, die zwischen den Filmen erscheinen."}</p>
        {!photos.length && <p className="ga-empty">{gallery.dropbox_path ? "Fotos werden geladen …" : "Noch kein Foto-Ordner hinterlegt."}</p>}
        <div className="ga-pick-grid">{photos.map((photo) => { const isCover = gallery.cover_path === photo.path; const isHighlight = gallery.highlight_paths.includes(photo.path); const isFilm = filmImages.includes(photo.path); const on = pickMode === "cover" ? isCover : pickMode === "highlight" ? isHighlight : isFilm; return <button key={photo.path} type="button" aria-pressed={on} aria-label={photo.name} onClick={() => pick(photo.path)}>
          <img src={thumb(photo.path)} alt="" loading="lazy" />
          <span className="ga-pick-tags">{isCover && <i>Titel</i>}{isHighlight && <i>Highlight</i>}{isFilm && <i>Film</i>}</span>
          {on && <span className="ga-pick-check"><Check size={14} /></span>}
        </button>; })}</div>
      </div>
    </div>

    <div hidden={section !== "films"} className="ga-editor-panel">
      <div className="ga-block">
        <h2>Filmvorschau im Header</h2>
        <Toggle label="Stummen Teaser aktivieren" hint="Ein kurzer Ausschnitt läuft oben automatisch, sobald die Filmansicht geöffnet wird." checked={presentation.teaser} onChange={(teaser) => setPresentation({ teaser, filmId: presentation.filmId || teaserFilms[0]?.id || "" })} />
        <p className="ga-editor-hint">Für Dropbox-Filme. Wistia-Filme behalten ihre normalen Vorschaubilder. Bei reduzierter Bewegung oder blockierter Wiedergabe bleibt das Foto sichtbar.</p>
        {presentation.teaser && <div className="ga-form-grid">
          <label className="ga-wide">Film für den Teaser<select value={presentation.filmId} onChange={(e) => setPresentation({ filmId: e.target.value })}><option value="">Film auswählen</option>{teaserFilms.map((film) => <option key={film.id} value={film.id}>{film.title || "Ohne Überschrift"}</option>)}</select></label>
          <label>Start (Sekunden)<input type="number" min="0" max="86400" step="0.5" value={presentation.start} onChange={(e) => setPresentation({ start: Number(e.target.value) })} /></label>
          <label>Ende (Sekunden)<input type="number" min={presentation.start + .5} max={presentation.start + 60} step="0.5" value={presentation.end} onChange={(e) => setPresentation({ end: Number(e.target.value) })} /></label>
          <p className="ga-editor-hint ga-wide">Der Ausschnitt wiederholt sich ohne Ton (max. 60 Sekunden). Den ganzen Film startet das Paar weiterhin selbst.</p>
        </div>}
      </div>
      {!films.length && <p className="ga-empty">Noch kein Film in dieser Galerie.</p>}
      {films.map((film, index) => { const set = (patch: Partial<Film>) => setFilms(films.map((item, i) => i === index ? { ...item, ...patch } : item)); const move = (to: number) => { const next = [...films]; next.splice(to, 0, next.splice(index, 1)[0]); setFilms(next); }; return <article key={film.id} className="ga-block ga-film">
        <header><div><small>{filmTypeLabel(film, (de) => de) || "Film"}</small><h2>{film.title || "Ohne Überschrift"}</h2></div><div>
          <Button variant="ghost" size="icon" title="Nach oben" aria-label="Film nach oben" disabled={index === 0} onClick={() => move(index - 1)}><ArrowUp size={16} /></Button>
          <Button variant="ghost" size="icon" title="Nach unten" aria-label="Film nach unten" disabled={index === films.length - 1} onClick={() => move(index + 1)}><ArrowDown size={16} /></Button>
          <Button variant="ghost" size="icon" title="Film entfernen" aria-label="Film entfernen" onClick={() => setFilms(films.filter((_, i) => i !== index))}><Trash2 size={16} /></Button>
        </div></header>
        <div className="ga-form-grid">
          <label className="ga-wide">Dropbox-Dateilink oder Wistia-Link / ID<input value={film.url} placeholder="https://www.dropbox.com/scl/fi/…/film.mp4?…" onChange={(e) => set({ url: e.target.value })} /></label>
          <FilmTypeField value={film} onChange={set} />
          <label>Eigene Überschrift<input placeholder="z. B. Eure Geschichte in 30 Minuten" value={film.title} onChange={(e) => set({ title: e.target.value })} /></label>
          <FilmPosterField film={film} galleryId={gallery.id} photos={photos} onChange={(poster) => set({ poster })} onMessage={onMessage} isCover={Boolean(film.poster && gallery.cover_path === film.poster)} onUseAsCover={(poster) => { update("cover_path", poster); onMessage("Titelbild und Link-Vorschau gesetzt. Zum Übernehmen speichern."); }} />
        </div>
      </article>; })}
      <button type="button" className="ga-add" onClick={() => setFilms([...films, { id: `f${Date.now()}`, kind: "highlight", label: "Highlightfilm", title: "", url: "" }])}><Plus size={16} />Film hinzufügen</button>
      {films.length > 0 && <div className="ga-block"><FilmExtrasEditor extras={parseFilmExtras(gallery.films)} onChange={(extras) => setGalleries((items) => items.map((item) => item.id === gallery.id ? { ...item, films: withFilmExtras(item.films, extras) } : item))} /></div>}
    </div>

    <div hidden={section !== "share"} className="ga-editor-panel">
      <div className="ga-block">
        <h2>Galerie teilen</h2>
        {!gallery.active && <p className="ga-editor-hint">Die Galerie ist noch ein Entwurf. Unter Übersicht live schalten, bevor ihr den Link verschickt.</p>}
        <div className="ga-form-grid">
          <label className="ga-wide">Link zum Teilen (mit Vorschau)<input readOnly value={shareUrl(gallery)} /></label>
          <label className="ga-wide">Direkter Link<input aria-label="Gallery share link" readOnly value={`https://hugo-nanny.de/gallery/${encodeURIComponent(gallery.slug)}`} /></label>
          {films.length > 0 && <label className="ga-wide">Film zuerst<input readOnly value={shareUrl(gallery, "video")} /></label>}
          {gallery.has_photos !== false && <label className="ga-wide">Fotos zuerst<input readOnly value={shareUrl(gallery, "photos")} /></label>}
        </div>
        <div className="ga-share"><Button variant="outline" onClick={() => copyLink(gallery)}><Copy size={16} />WhatsApp-Link kopieren</Button><Button variant="ghost" onClick={() => view(gallery)}><ExternalLink size={16} />Galerie öffnen</Button></div>
        <div className="ga-share">{films.length > 0 && <Button variant="outline" onClick={() => copySectionLink(gallery, "video")}><FilmIcon size={16} />Film-zuerst-Link kopieren</Button>}{gallery.has_photos !== false && <Button variant="outline" onClick={() => copySectionLink(gallery, "photos")}><Images size={16} />Fotos-zuerst-Link kopieren</Button>}</div>
        {!gallery.cover_path && <p className="text-xs text-muted-foreground">Kein Titelbild gewählt – die Link-Vorschau nutzt ein Galeriefoto oder bei einer reinen Filmgalerie ein Film-Vorschaubild.</p>}
      </div>
    </div>

    {dirty && <div className="ga-savebar"><span>Ungespeicherte Änderungen</span><Button disabled={saving} onClick={save}><Save size={16} />{saving ? "Speichert …" : "Speichern"}</Button></div>}
  </section>;
}
