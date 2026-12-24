import { useRef, useState } from "react";
import { Camera, Check, ImageIcon, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { dropboxFrameUrl } from "@/lib/gallery-media";
import { galleryPreview } from "@/lib/gallery-extras";
import { drawPoster, filmPosterUrl, uploadFilmPoster } from "@/lib/gallery-posters";
import type { Film } from "./FilmView";

type Props = {
  film: Film; galleryId: string; photos: { name: string; path: string }[];
  onChange: (poster: string | undefined) => void; onMessage: (message: string) => void;
  onUseAsCover: (poster: string) => void; isCover: boolean;
};

export default function FilmPosterField({ film, galleryId, photos, onChange, onMessage, onUseAsCover, isCover }: Props) {
  const [mode, setMode] = useState<null | "frame" | "photos">(null);
  const [busy, setBusy] = useState(false);
  const [frameFailed, setFrameFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const videoUrl = dropboxFrameUrl(film.url);
  const preview = filmPosterUrl(film.poster, "w640h480");

  const store = async (make: () => Promise<Blob>, failure: string) => {
    setBusy(true);
    try {
      onChange(await uploadFilmPoster(galleryId, film.id, await make()));
      setMode(null);
      onMessage("Vorschaubild gesetzt. Zum Übernehmen speichern.");
    } catch (error) {
      const message = error && typeof error === "object" && "message" in error ? String(error.message) : "";
      onMessage(/row.level security|not authorized|access.?denied|unauthorized/i.test(message)
        ? "Das Vorschaubild wurde erstellt, aber dein Konto darf es noch nicht hochladen. Die Upload-Berechtigung für Galerie-Admins muss freigeschaltet werden. Du kannst weiterhin ein Galeriefoto auswählen."
        : failure);
    } finally { setBusy(false); }
  };

  const useFrame = () => {
    const el = video.current;
    if (!el) return;
    void store(() => drawPoster(el, el.videoWidth, el.videoHeight), "Das Bild aus dem Film konnte nicht gespeichert werden. Bitte ein Foto wählen oder hochladen.");
  };

  const useFile = (file: File) => void store(async () => {
    const bitmap = await createImageBitmap(file);
    return drawPoster(bitmap, bitmap.width, bitmap.height);
  }, "Das Bild konnte nicht hochgeladen werden.");

  return <div className="ga-poster ga-wide">
    <div className={`ga-poster-thumb${film.kind === "reel" ? " is-vertical" : ""}`}>{preview ? <img src={preview} alt="Vorschaubild" /> : <span>Kein Vorschaubild</span>}</div>
    <div className="ga-poster-body">
      <strong>Vorschaubild</strong>
      <p>{preview ? "Wird gezeigt, bevor der Film startet." : "Ohne eigenes Bild zeigt die Galerie das Titelbild."}</p>
      <div className="ga-poster-actions">
        {videoUrl && <Button type="button" size="sm" variant={mode === "frame" ? "secondary" : "outline"} onClick={() => { setFrameFailed(false); setMode(mode === "frame" ? null : "frame"); }}><Camera size={15} />Moment aus dem Film</Button>}
        {photos.length > 0 && <Button type="button" size="sm" variant={mode === "photos" ? "secondary" : "outline"} onClick={() => setMode(mode === "photos" ? null : "photos")}><ImageIcon size={15} />Aus den Fotos</Button>}
        <label className="ga-upload-button"><Upload size={15} />Bild hochladen<input type="file" accept="image/*" aria-label={`Vorschaubild hochladen${film.title ? ` für ${film.title}` : ""}`} disabled={busy} onChange={(e) => { const file = e.target.files?.[0]; if (file) useFile(file); e.target.value = ""; }} /></label>
        {film.poster && <Button type="button" size="sm" variant={isCover ? "secondary" : "outline"} disabled={isCover} title="Dieses Bild oben in der Galerie und in der Link-Vorschau verwenden" onClick={() => { onUseAsCover(film.poster!); setMode(null); }}>{isCover ? <Check size={15} /> : <ImageIcon size={15} />}{isCover ? "Titel- & Vorschaubild aktiv" : "Als Titel- & Vorschaubild"}</Button>}
        {film.poster && <Button type="button" size="sm" variant="ghost" onClick={() => onChange(undefined)}><Trash2 size={15} />Entfernen</Button>}
      </div>
    </div>
    {mode === "frame" && videoUrl && <div className="ga-poster-panel">
      {frameFailed ? <p role="alert">Aus diesem Film kann hier kein Bild entnommen werden. Bitte ein Foto wählen oder ein Bild hochladen.</p> : <>
        <video ref={video} src={videoUrl} crossOrigin="anonymous" controls playsInline muted preload="metadata" onError={() => setFrameFailed(true)} />
        <div><p>Film an die gewünschte Stelle ziehen und pausieren.</p><Button type="button" size="sm" disabled={busy} onClick={useFrame}><Camera size={15} />{busy ? "Wird gespeichert …" : "Diesen Moment verwenden"}</Button></div>
      </>}
    </div>}
    {mode === "photos" && <div className="ga-poster-panel"><div className="ga-poster-photos">{photos.map((photo) => <button key={photo.path} type="button" aria-label={`${photo.name} als Vorschaubild`} aria-pressed={film.poster === photo.path} onClick={() => { onChange(photo.path); setMode(null); }}><img src={galleryPreview(photo.path, "w480h320")} alt="" loading="lazy" /></button>)}</div></div>}
  </div>;
}
