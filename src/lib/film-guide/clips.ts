import { chapterDef } from './content';
import { isIncluded, type Chapter, type GuideAnswers } from './logic';
import { chapterMedia, optionClips } from './settings';

export interface StoredClip { key: string; video_path: string; start_s: number; end_s: number }
export interface PageClip { src: string; start: number; end: number | null; hold: boolean; option: [string, string] | null; big: boolean; desk: boolean }
const publicUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/hugoundnanny/${path}`);
const hasClip = (clips: Record<string, StoredClip>, key: string) => Boolean(clips[key] || optionClips[key]);

/** The option whose clip belongs to the current answers of this page: the one picked last, else the last selected. */
export function currentOption(chapter: Chapter, a: GuideAnswers, clips: Record<string, StoredClip>, lastPick: [string, string] | null): [string, string] | null {
  let hit: [string, string] | null = null;
  for (const q of chapterDef(chapter).qs || []) {
    if (!q.opts) continue;
    const value = (a as unknown as Record<string, unknown>)[q.key];
    const ids = q.multi ? [...(Array.isArray(value) ? value as string[] : []), ...q.opts.filter(o => isIncluded(a, q.key, o.id)).map(o => o.id)] : [String(value || '')];
    for (const id of ids) if (id && hasClip(clips, `${q.key}.${id}`)) hit = [q.key, id];
    if (lastPick && lastPick[0] === q.key && ids.includes(lastPick[1]) && hasClip(clips, `${q.key}.${lastPick[1]}`)) return lastPick;
  }
  return hit;
}
/**
 * What the one video shows on a page. Only the selected option's clip plays, never a preview of another one.
 * Clips come from the admin's stored clips; bundled segments of the reel are the fallback.
 */
export function pageClip(chapter: Chapter, a: GuideAnswers, clips: Record<string, StoredClip>, reel: string, lastPick: [string, string] | null = null): PageClip | null {
  const media = chapterMedia[chapter];
  if (!media) return null;
  const stored = clips[`chapter.${chapter}`];
  const base = { big: Boolean(media.big), desk: Boolean(media.desk) };
  const option = currentOption(chapter, a, clips, lastPick);
  const pick = (key: string) => { const s = clips[key], b = optionClips[key]; return s ? { src: publicUrl(s.video_path), start: Number(s.start_s) || 0, end: Number(s.end_s) || null } : { src: reel, start: b.start, end: b.end }; };
  if (option) return { ...pick(`${option[0]}.${option[1]}`), hold: false, option, ...base };
  // A page that compares looks shows a still picture until the couple picks one.
  if (media.clip && hasClip(clips, media.clip)) return { ...pick(media.clip), hold: true, option: null, ...base };
  return { src: stored ? publicUrl(stored.video_path) : reel, start: stored ? Number(stored.start_s) || 0 : media.start, end: stored ? Number(stored.end_s) || null : media.end, hold: false, option: null, ...base };
}
