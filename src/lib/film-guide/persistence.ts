import { dropboxFrameUrl } from '@/lib/gallery-media';
import { EXTRAS, LAST_NUMBER, MOMENTS, chapterIds, chapterNumber, contactValue, dayCount, estimate, initialAnswers, normalize, packageFor, planStep, recommend, type GuideAnswers, type Language } from './logic';
import { defaultSettings, type GuideSettings } from './settings';
export const leadStatuses = ['new','in progress','sent','contacted','call booked','booked','lost'] as const;
export const linkSources = ['link','facebook','whatsapp','manual'] as const;
export const clipLimit = 15 * 1024 * 1024;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz23456789';
function randomCode(length: number) {
  let code = '';
  while (code.length < length) for (const n of crypto.getRandomValues(new Uint8Array(32))) { if (n < 240 && code.length < length) code += ALPHABET[n % ALPHABET.length]; }
  return code;
}
export const newLeadToken = () => randomCode(24);
export const linkSuffix = () => randomCode(6);
// Admin-chosen readable link names, e.g. "mira_+_jonas_k7Rw2x"; same rules as the database check.
export function customLeadToken(raw: string) {
  const slug = raw.trim().replace(/\s+/g, '_').replace(/[^A-Za-z0-9+_-]/g, '').replace(/([_+-])\1+/g, '$1');
  return /^[A-Za-z0-9+_-]{8,64}$/.test(slug) ? slug : null;
}
// Suggests a readable link name ending in six random characters, so links cannot be guessed from the names.
export function suggestLeadSlug(names: string, suffix = linkSuffix()) {
  const base = names.trim().toLowerCase().replace(/\s*&\s*/g, ' + ').replace(/\s+und\s+/g, ' + ').replace(/\s+and\s+/g, ' + ');
  return (base && customLeadToken(`${base}_${suffix}`)) || '';
}
export function validClip(file: Pick<File,'name'|'size'>) { return /\.(mp4|webm)$/i.test(file.name) && file.size <= clipLimit; }

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export const isV2 = (answers: unknown) => isRecord(answers) && answers.guide_version === 2;
/** Which guide a lead was filled in with: 2 = the eight-page guide, 1 = the earlier eleven chapters. */
export function leadVersion(lead: { answers?: unknown; furthest_step?: number | null }): 1 | 2 {
  return isV2(lead.answers) ? 2 : Number(lead.furthest_step) > 0 ? 1 : 2;
}
export const progressTotal = (lead: { answers?: unknown; furthest_step?: number | null }) => (leadVersion(lead) === 2 ? LAST_NUMBER : 11);
/** Email and numbers as separate values; older leads only have the joined contact. */
export function leadContacts(lead: { answers?: unknown; contact?: string | null }) {
  const a = isRecord(lead.answers) ? lead.answers : {};
  const text = (key: string) => (typeof a[key] === 'string' ? (a[key] as string).trim() : '');
  const email = text('email'), wa1 = text('wa1'), wa2 = text('wa2');
  return { email, wa1, wa2, fallback: email || wa1 || wa2 ? '' : (lead.contact || '').trim() };
}
export function followUp(lead: { sent_at: string | null; contact: string | null; names: string | null; updated_at: string; answers?: unknown }, now = Date.now()) {
  return !lead.sent_at && Boolean(lead.contact || lead.names || leadContacts(lead).email) && now - Date.parse(lead.updated_at) > 86400000;
}

type LeadLike = { answers?: unknown; names?: string | null; wedding_date?: string | null; location?: string | null; guests?: string | null; contact_via?: string | null; contact?: string | null; story?: string | null; furthest_step?: number | null };
const text = (v: unknown, fallback = '') => (typeof v === 'string' ? v : fallback);
const list = (v: unknown, allowed?: readonly string[]) => (Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string' && (!allowed || allowed.includes(x))))] : []);
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? v as T : fallback);
const int = (v: unknown, min: number, max: number) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : min; };
const pct = (v: unknown) => { const n = Number(v); return Number.isFinite(n) ? Math.min(100, Math.max(0, n)) : 0; };
const SHOOT_WHEN = ['golden', 'firstlook', 'both', 'daybefore', 'dayafter'] as const;
/** Reads stored answers defensively: unknown or missing fields fall back to the defaults. */
function sanitize(raw: Record<string, unknown>): GuideAnswers {
  const d = initialAnswers;
  return {
    guide_version: 2,
    feel: list(raw.feel), feelNote: text(raw.feelNote), people: text(raw.people), nervous: list(raw.nervous), nervousNote: text(raw.nervousNote),
    style: pick(raw.style, ['natural', 'composed', 'mix', ''] as const, ''), moments: list(raw.moments, MOMENTS), custom: raw.custom === true,
    days: pick(raw.days, ['one', 'two', 'three'] as const, d.days), crew: pick(raw.crew, ['one', 'two'] as const, d.crew),
    extraHours: int(raw.extraHours, 0, 12), socialCount: int(raw.socialCount ?? 1, 1, Number.MAX_SAFE_INTEGER), photoDays: int(raw.photoDays, 0, 3), daysNote: text(raw.daysNote),
    shootLen: pick(raw.shootLen, ['h1', 'h15', 'h2'] as const, d.shootLen), shootWhen: pick(raw.shootWhen, [...SHOOT_WHEN, ''] as const, ''), extras: list([...list(raw.extras), ...(Number(raw.contentDays) > 0 ? ['content'] : [])], EXTRAS),
    names: text(raw.names), date: text(raw.date), place: text(raw.place), guests: text(raw.guests) === 'under40' ? '<40' : text(raw.guests),
    contactVia: pick(raw.contactVia, ['whatsapp', 'email', 'both'] as const, d.contactVia), wa1: text(raw.wa1), wa2: text(raw.wa2), email: text(raw.email), story: text(raw.story),
    contentDays: int(raw.contentDays, 0, 3), discount: pct(raw.discount), currency: raw.currency === 'EUR' ? 'EUR' : 'HKD',
  };
}
/** Carries answers of the earlier eleven-chapter guide over into the new one. */
function migrate(old: Record<string, unknown>, lead: LeadLike): GuideAnswers {
  const voices = list(old.voices), contact = text(lead.contact ?? old.contact).trim(), mail = contact.includes('@');
  const next = sanitize({
    ...old, moments: voices.includes('interviews') ? ['story'] : [],
    extras: [...list(old.extras), ...(voices.includes('letters') ? ['letters'] : []), ...(list(old.speechesFilm).length ? ['speeches'] : [])],
    contactVia: (lead.contact_via ?? old.contactVia) === 'email' || (mail && !lead.contact_via && !old.contactVia) ? 'email' : 'whatsapp',
    email: mail ? contact : '', wa1: mail ? '' : contact, wa2: '',
  });
  // Days and crew the couple picked themselves stay their own choice; untouched defaults follow the new recommendation.
  const chosen = ['one', 'two', 'three'].includes(String(old.days)) || ['one', 'two'].includes(String(old.crew));
  const coverage = chosen ? { custom: true } : { custom: false, ...recommend(next) };
  const merged = { ...next, ...coverage };
  if (merged.photoDays >= dayCount(merged.days)) merged.photoDays = 0;
  return normalize(merged);
}
export function restoreAnswers(lead: LeadLike): GuideAnswers {
  const raw = isRecord(lead.answers) ? lead.answers : {};
  const a = isV2(raw) ? normalize(sanitize(raw)) : migrate(raw, lead);
  return {
    ...a, names: lead.names ?? a.names, date: lead.wedding_date ?? a.date, place: lead.location ?? a.place,
    guests: lead.guests === 'under40' ? '<40' : lead.guests ?? a.guests, story: lead.story ?? a.story,
    contactVia: isV2(raw) && (lead.contact_via === 'email' || lead.contact_via === 'both' || lead.contact_via === 'whatsapp') ? lead.contact_via : a.contactVia,
  };
}
// Couple choices can be recovered locally; the discount always belongs to the saved admin configuration.
export function withLeadDiscount(answers: GuideAnswers, lead: { answers?: unknown }): GuideAnswers {
  const raw = isRecord(lead.answers) ? lead.answers : {};
  return { ...answers, discount: pct(raw.discount) };
}
export function restoreSessionAnswers(lead: LeadLike, draft?: LeadLike): GuideAnswers {
  const saved = restoreAnswers(lead);
  const recovered = draft && isV2(draft.answers) ? restoreAnswers(draft) : saved;
  return withLeadDiscount({ ...recovered, names: recovered.names.trim() ? recovered.names : saved.names, currency: saved.currency }, lead);
}
export function leadPatch(a: GuideAnswers, lang: Language, step: number, furthest: number, times: Record<string, number>, settings: GuideSettings = defaultSettings) {
  const total = estimate(a, settings), id = chapterIds[Math.max(0, Math.min(step, planStep))];
  return {
    lang, names: a.names, wedding_date: a.date || null, location: a.place, guests: a.guests, contact_via: a.contactVia, contact: contactValue(a), story: a.story,
    answers: { ...a, guide_version: 2 as const }, estimate_eur: total, package_hint: packageFor(total, settings)?.name ?? null,
    last_step: id as string, furthest_step: Math.min(LAST_NUMBER, Math.max(chapterNumber(id), furthest, 0)), step_times: times,
  };
}
export function mergeSettings(value: unknown): GuideSettings {
  const merge = (base: unknown, incoming: unknown): unknown => {
    if (Array.isArray(base)) return Array.isArray(incoming) ? incoming : base;
    if (base && typeof base === 'object') return Object.fromEntries(Object.entries(base).map(([k,v]) => [k,merge(v,incoming && typeof incoming === 'object' ? (incoming as Record<string,unknown>)[k] : undefined)]));
    return typeof incoming === typeof base ? incoming : base;
  };
  return merge(defaultSettings,value) as GuideSettings;
}

/** A pasted Dropbox share link becomes the direct file address the guide can play; anything else stays as typed. */
export function clipVideoPath(value: string) { return dropboxFrameUrl(value) ?? value.trim(); }
const LOOKS = ['look.natural', 'look.composed', 'look.mix'];
/** Clips tab order: the three look films first, in the order of the options. */
export function sortClips<T extends { key: string }>(clips: T[]): T[] {
  const rank = (key: string) => (LOOKS.includes(key) ? LOOKS.indexOf(key) : LOOKS.length);
  return [...clips].sort((a, b) => rank(a.key) - rank(b.key));
}
/** The look films are titled with their option names. */
export const clipTitleKey = (key: string): [string, string] => { const [group, id] = key.split('.'); return [group === 'look' ? 'style' : group, id]; };
