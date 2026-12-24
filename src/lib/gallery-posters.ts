import { supabase } from "@/integrations/supabase/client";
import { galleryPreview } from "@/lib/gallery-extras";

const BUCKET = "hugoundnanny";
const MAX_WIDTH = 1600;

/** A film preview is either a gallery photo (Dropbox path) or an uploaded image (https URL). */
export function filmPosterUrl(poster?: string | null, size = "w1024h768"): string | null {
  const value = poster?.trim();
  if (!value) return null;
  if (value.startsWith("/")) return galleryPreview(value, size);
  return /^https:\/\//i.test(value) ? value : null;
}

export function firstFilmPosterUrl(films: { poster?: string | null }[], size = "w1024h768"): string | null {
  for (const film of films) {
    const url = filmPosterUrl(film.poster, size);
    if (url) return url;
  }
  return null;
}

/** Scale down to at most 1600px wide, never up, keeping the aspect ratio. */
export function posterSize(width: number, height: number): { width: number; height: number } {
  if (!(width > 0) || !(height > 0)) return { width: 0, height: 0 };
  const scale = Math.min(1, MAX_WIDTH / width);
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

export function drawPoster(source: CanvasImageSource, width: number, height: number): Promise<Blob> {
  const size = posterSize(width, height);
  if (!size.width) return Promise.reject(new Error("empty"));
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  canvas.getContext("2d")!.drawImage(source, 0, 0, size.width, size.height);
  return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("empty"))), "image/jpeg", 0.86));
}

export async function uploadFilmPoster(galleryId: string, filmId: string, blob: Blob): Promise<string> {
  const path = `gallery-posters/${galleryId}/${filmId.replace(/[^a-z0-9-]/gi, "")}-${Date.now()}.jpg`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
