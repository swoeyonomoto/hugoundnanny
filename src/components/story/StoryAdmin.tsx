import { ReactNode, useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ExternalLink, Plus, RotateCcw, Save, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { DEFAULT_CONTENT, filmLabel, filmSource, loadSiteContent, saveSiteContent, SiteContent, StoryFilm, StoryQuote } from "@/lib/site-content";
import "@/styles/story-admin.css";

const MAX_VIDEO_MB = 45;

/** Photos are scaled to a web size in the browser, so camera originals can be dropped in directly. */
async function webPhoto(file: File): Promise<Blob> {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 2200 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale); canvas.height = Math.round(image.height * scale);
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("Bild konnte nicht verkleinert werden"))), "image/jpeg", 0.86));
}

async function uploadMedia(file: File, kind: "photo" | "video"): Promise<string> {
  let body: Blob = file;
  if (kind === "photo") {
    if (!file.type.startsWith("image/")) throw new Error("Bitte ein Bild wählen (JPG oder PNG)");
    try { body = await webPhoto(file); } catch { throw new Error("Dieses Bild kann der Browser nicht lesen. Bitte als JPG speichern"); }
  } else {
    if (file.type !== "video/mp4") throw new Error("Bitte ein MP4-Video (H.264) wählen");
    if (file.size > MAX_VIDEO_MB * 1024 * 1024) throw new Error(`Das Video ist größer als ${MAX_VIDEO_MB} MB. Bitte kürzer oder kleiner exportieren`);
  }
  // The existing storage rules allow admin uploads below client-applications/
  const path = `client-applications/website/${crypto.randomUUID()}.${kind === "photo" ? "jpg" : "mp4"}`;
  const { error } = await supabase.storage.from("hugoundnanny").upload(path, body, { contentType: kind === "photo" ? "image/jpeg" : "video/mp4", cacheControl: "31536000" });
  if (error) throw new Error(error.message);
  return supabase.storage.from("hugoundnanny").getPublicUrl(path).data.publicUrl;
}

interface SlotProps { label: string; kind?: "photo" | "video"; shape?: string; value: string; original?: string; onChange: (url: string) => void; onError: (m: string) => void; onBusy: (by: number) => void }

function Slot({ label, kind = "photo", shape = "", value, original, onChange, onError, onBusy }: SlotProps) {
  const [busy, setBusy] = useState(false);
  const pick = async (file?: File) => {
    if (!file) return;
    setBusy(true); onBusy(1);
    try { onChange(await uploadMedia(file, kind)); } catch (e) { onError(`${label}: ${(e as Error).message}.`); }
    setBusy(false); onBusy(-1);
  };
  return (
    <figure className={`sa-slot ${shape}`}>
      <div>{busy ? <span>Lädt hoch …</span> : !value ? <span>Leer</span> : kind === "video" ? <video src={value} muted loop autoPlay playsInline /> : <img src={value} alt="" loading="lazy" />}</div>
      <figcaption>{label}</figcaption>
      <div className="sa-actions">
        <label className="ga-upload-button"><Upload size={14} />{value ? "Tauschen" : "Hochladen"}<input type="file" accept={kind === "video" ? "video/mp4" : "image/*"} disabled={busy} aria-label={`${label} tauschen`} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} /></label>
        {original !== undefined && value !== original && <Button type="button" variant="ghost" size="icon" title="Zurück zum Original" aria-label={`${label}: zurück zum Original`} onClick={() => onChange(original)}><RotateCcw size={15} /></Button>}
      </div>
    </figure>
  );
}

const Block = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => <section className="ga-block"><h2>{title}</h2>{hint && <p className="ga-editor-hint sa-hint">{hint}</p>}{children}</section>;

function Tools({ index, count, onMove, onRemove, name }: { index: number; count: number; onMove: (by: number) => void; onRemove: () => void; name: string }) {
  return <div className="sa-tools">
    <Button type="button" variant="ghost" size="icon" disabled={index === 0} title="Nach oben" aria-label={`${name} nach oben`} onClick={() => onMove(-1)}><ArrowUp size={16} /></Button>
    <Button type="button" variant="ghost" size="icon" disabled={index === count - 1} title="Nach unten" aria-label={`${name} nach unten`} onClick={() => onMove(1)}><ArrowDown size={16} /></Button>
    <Button type="button" variant="ghost" size="icon" title="Entfernen" aria-label={`${name} entfernen`} onClick={onRemove}><Trash2 size={16} /></Button>
  </div>;
}

export default function StoryAdmin({ onMessage }: { onMessage: (m: string) => void }) {
  const [content, setContent] = useState<SiteContent | null>(null);
  const [saved, setSaved] = useState("");
  const [failed, setFailed] = useState(false);
  const [uploads, setUploads] = useState(0);
  const [saving, setSaving] = useState(false);

  const load = () => { setFailed(false); loadSiteContent().then((c) => { setContent(c); setSaved(JSON.stringify(c)); }).catch(() => setFailed(true)); };
  useEffect(load, []);

  const dirty = Boolean(content) && JSON.stringify(content) !== saved;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Never show the editor with default values after a failed load: saving would overwrite the real content
  if (failed) return <div className="ga-empty"><p>Die Website-Inhalte konnten nicht geladen werden.</p><Button onClick={load}>Nochmal versuchen</Button></div>;
  if (!content) return <p className="ga-loading">Lädt …</p>;

  const d = DEFAULT_CONTENT;
  // Uploads finish later than other edits, so every change starts from the latest state
  const edit = (change: (c: SiteContent) => Partial<SiteContent>) => setContent((c) => (c ? { ...c, ...change(c) } : c));
  const swap = <T,>(items: T[], i: number, next: T) => items.map((x, n) => (n === i ? next : x));
  const move = <T,>(items: T[], i: number, by: number) => { const a = [...items]; [a[i], a[i + by]] = [a[i + by], a[i]]; return a; };
  const film = (i: number, change: Partial<StoryFilm>) => edit((c) => ({ films: c.films.map((f, n) => (n === i ? { ...f, ...change } : f)) }));
  const quote = (i: number, change: Partial<StoryQuote>) => edit((c) => ({ quotes: c.quotes.map((q, n) => (n === i ? { ...q, ...change } : q)) }));
  const common = { onError: onMessage, onBusy: (by: number) => setUploads((n) => n + by) };

  const save = async () => {
    const wrong = content.films.find((f) => !f.names || !filmSource(f.film));
    if (wrong) return onMessage(`Film „${wrong.names || "ohne Namen"}“: Bitte Namen und einen gültigen Film-Link eintragen.`);
    if (content.quotes.some((q) => !q.names || (!q.en && !q.de))) return onMessage("Bitte bei jedem Zitat die Namen und den Text eintragen.");
    setSaving(true);
    const error = await saveSiteContent(content);
    setSaving(false);
    if (error) return onMessage(`Nicht gespeichert: ${error}`);
    setSaved(JSON.stringify(content));
    onMessage("Gespeichert. Die Website zeigt jetzt den neuen Stand.");
  };

  return (
    <div className="sa">
      <div className="ga-section-head"><div><p>hugo-nanny.de</p><h1>Website</h1></div></div>
      <div className="sa-bar">
        <span>{uploads > 0 ? "Lädt hoch …" : dirty ? "Noch nicht gespeichert" : "Alles gespeichert"}</span>
        <a className="ga-link" href="/home" target="_blank" rel="noreferrer">Neue Seite ansehen<ExternalLink size={13} /></a>
        <Button type="button" disabled={!dirty || uploads > 0 || saving} onClick={save}><Save size={16} /> {saving ? "Speichert …" : "Speichern"}</Button>
      </div>

      <Block title="Startseite" hint="Diese Seite sehen Besucher zuerst auf hugo-nanny.de. Gilt sofort nach dem Speichern.">
        <div className="sa-choice" role="radiogroup" aria-label="Startseite">
          {([["current", "Open Dates", "Die bisherige Startseite. Immer erreichbar unter /open-dates."], ["story", "Home", "Die neue Seite in Beige. Immer erreichbar unter /home."]] as const).map(([key, name, note]) => (
            <label key={key}><input type="radio" name="start-page" checked={content.startPage === key} onChange={() => edit(() => ({ startPage: key }))} /><span><strong>{name}</strong><small>{note}</small></span></label>
          ))}
        </div>
      </Block>

      <Block title="Header" hint="Links ein Foto im Hochformat, rechts ein kurzes Video ohne Ton (MP4), dahinter ein ruhiges Hintergrundbild.">
        <div className="sa-slots">
          <Slot {...common} label="Hintergrund" shape="is-wide" value={content.heroBackground} original={d.heroBackground} onChange={(v) => edit(() => ({ heroBackground: v }))} />
          <Slot {...common} label="Foto links" value={content.heroPhoto} original={d.heroPhoto} onChange={(v) => edit(() => ({ heroPhoto: v }))} />
          <Slot {...common} label="Video rechts" kind="video" value={content.heroVideo} original={d.heroVideo} onChange={(v) => edit(() => ({ heroVideo: v }))} />
        </div>
      </Block>

      <Block title="Schwebende Fotos" hint="In der Reihenfolge, in der sie beim Scrollen erscheinen. Nummer 3 und 7 sind Querformat.">
        <div className="sa-slots">{content.floating.map((src, i) => <Slot {...common} key={i} label={`Foto ${i + 1}`} shape={i === 2 || i === 6 ? "is-wide" : ""} value={src} original={d.floating[i]} onChange={(v) => edit((c) => ({ floating: swap(c.floating, i, v) }))} />)}</div>
      </Block>

      <Block title="Filme" hint="Film-Link: den normalen Link zum Film einfügen, von Wistia, YouTube, Vimeo oder ein Dropbox-Freigabelink. Die Vorschau ist ein kurzes MP4 ohne Ton, das beim Scrollen läuft.">
        {content.films.map((f, i) => (
          <article className="sa-row" key={i}>
            <header><strong>{f.names || "Neuer Film"}</strong><Tools name={f.names || "Film"} index={i} count={content.films.length} onMove={(by) => edit((c) => ({ films: move(c.films, i, by) }))} onRemove={() => edit((c) => ({ films: c.films.filter((_, n) => n !== i) }))} /></header>
            <div className="sa-fields">
              <label>Namen des Paares<input value={f.names} placeholder="Eddie + Mel" onChange={(e) => film(i, { names: e.target.value })} /></label>
              <label>Film-Link<input value={f.film} placeholder="https://…" onChange={(e) => film(i, { film: e.target.value })} /><small>{filmLabel(f.film)}</small></label>
            </div>
            <div className="sa-slots">
              <Slot {...common} label="Vorschau-Video" kind="video" shape="is-film" value={f.preview} onChange={(v) => film(i, { preview: v })} />
              <Slot {...common} label="Standbild" shape="is-film" value={f.still} onChange={(v) => film(i, { still: v })} />
            </div>
          </article>
        ))}
        <Button type="button" variant="ghost" className="ga-add" onClick={() => edit((c) => ({ films: [...c.films, { names: "", film: "", preview: "", still: "" }] }))}><Plus size={16} /> Film hinzufügen</Button>
      </Block>

      <Block title="Foto-Raster" hint="Zwölf Fotos im Hochformat.">
        <div className="sa-slots">{content.grid.map((src, i) => <Slot {...common} key={i} label={`Foto ${i + 1}`} value={src} original={d.grid[i]} onChange={(v) => edit((c) => ({ grid: swap(c.grid, i, v) }))} />)}</div>
      </Block>

      <Block title="Wer wir sind" hint="Ein breites Bild im Format 9:4.">
        <div className="sa-slots"><Slot {...common} label="Bild von euch" shape="is-pano" value={content.about} original={d.about} onChange={(v) => edit(() => ({ about: v }))} /></div>
      </Block>

      <Block title="Zitate unserer Paare" hint="Besucher sehen zuerst Englisch und können auf Deutsch wechseln. Bitte beide Texte eintragen, es wird nicht automatisch übersetzt. Fehlt einer, zeigt die Seite den anderen.">
        {content.quotes.map((q, i) => (
          <article className="sa-row" key={i}>
            <header><strong>{q.names || "Neues Zitat"}</strong><Tools name={q.names || "Zitat"} index={i} count={content.quotes.length} onMove={(by) => edit((c) => ({ quotes: move(c.quotes, i, by) }))} onRemove={() => edit((c) => ({ quotes: c.quotes.filter((_, n) => n !== i) }))} /></header>
            <div className="sa-fields">
              <label className="sa-full">Namen des Paares<input value={q.names} placeholder="Eddie + Mel" onChange={(e) => quote(i, { names: e.target.value })} /></label>
              <label>Englisch<textarea rows={4} value={q.en} onChange={(e) => quote(i, { en: e.target.value })} /></label>
              <label>Deutsch<textarea rows={4} value={q.de} onChange={(e) => quote(i, { de: e.target.value })} /></label>
            </div>
          </article>
        ))}
        <Button type="button" variant="ghost" className="ga-add" onClick={() => edit((c) => ({ quotes: [...c.quotes, { names: "", en: "", de: "" }] }))}><Plus size={16} /> Zitat hinzufügen</Button>
      </Block>
    </div>
  );
}
