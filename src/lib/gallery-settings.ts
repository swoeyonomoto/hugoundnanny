import { supabase } from "@/integrations/supabase/client";

export type GalleryLanguage = "de" | "en";

// hn_gallery_settings is this site's own table and is not in the generated types.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const table = () => (supabase as any).from("hn_gallery_settings");

export const toGalleryLanguage = (value: unknown): GalleryLanguage => (value === "de" ? "de" : "en");

/** Language of one gallery; English when no setting exists or it cannot be read. */
export async function loadGalleryLanguage(galleryId: string): Promise<GalleryLanguage> {
  try {
    const { data } = await table().select("language").eq("gallery_id", galleryId).maybeSingle();
    return toGalleryLanguage(data?.language);
  } catch { return "en"; }
}

export async function loadGalleryLanguages(): Promise<Record<string, GalleryLanguage>> {
  try {
    const { data } = await table().select("gallery_id, language");
    return Object.fromEntries(((data ?? []) as { gallery_id: string; language: string }[]).map((row) => [row.gallery_id, toGalleryLanguage(row.language)]));
  } catch { return {}; }
}

/** Returns true when the language was saved. */
export async function saveGalleryLanguage(galleryId: string, language: GalleryLanguage): Promise<boolean> {
  try {
    const { error } = await table().upsert({ gallery_id: galleryId, language, updated_at: new Date().toISOString() }, { onConflict: "gallery_id" });
    return !error;
  } catch { return false; }
}
