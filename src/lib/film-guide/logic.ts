import { defaultSettings, type GuideSettings } from './settings';

export type Language = 'en' | 'de';
export type Days = 'one' | 'two' | 'three';
export type Crew = 'one' | 'two';
export type ContactVia = 'whatsapp' | 'email' | 'both';
export type ContactKey = 'email' | 'wa1' | 'wa2';
export interface GuideAnswers {
  guide_version: 2;
  feel: string[]; feelNote: string; people: string; nervous: string[]; nervousNote: string;
  style: string; moments: string[]; custom: boolean; days: Days; crew: Crew; extraHours: number; socialCount: number; photoDays: number; daysNote: string;
  shootLen: 'h1' | 'h15' | 'h2'; shootWhen: string; extras: string[];
  names: string; date: string; place: string; guests: string; contactVia: ContactVia; wa1: string; wa2: string; email: string; story: string;
  contentDays: number; discount: number; currency: 'EUR' | 'HKD';
}
export const initialAnswers: GuideAnswers = {
  guide_version: 2,
  feel: [], feelNote: '', people: '', nervous: [], nervousNote: '',
  style: '', moments: [], custom: false, days: 'one', crew: 'one', extraHours: 0, socialCount: 1, photoDays: 0, daysNote: '',
  shootLen: 'h1', shootWhen: '', extras: [],
  names: '', date: '', place: '', guests: '', contactVia: 'whatsapp', wa1: '', wa2: '', email: '', story: '',
  contentDays: 0, discount: 0, currency: 'HKD',
};
export const chapterIds = ['intro', 'you', 'style', 'moments', 'rec', 'shoot', 'extras', 'about', 'plan', 'sent'] as const;
export type Chapter = typeof chapterIds[number];
/** Page number shown as "01 / 08"; intro and sent have none. */
export const chapterNumber = (id: Chapter) => (id === 'intro' || id === 'sent' ? 0 : chapterIds.indexOf(id));
export const LAST_NUMBER = 8;
export const planStep = chapterIds.indexOf('plan');
export const recStep = chapterIds.indexOf('rec');
export const MOMENTS = ['both', 'story', 'details', 'around'] as const;
export const EXTRAS = ['feature', 'speeches', 'ceremony', 'social', 'letters', 'super8', 'vhs', 'photo', 'content'] as const;
const RANK = { one: 1, two: 2, three: 3 } as const;
export const dayCount = (days: Days) => RANK[days];
export const round50 = (amount: number) => Math.round(amount / 50) * 50;
export function startingLanguage(search: string, _browser?: string): Language {
  const query = new URLSearchParams(search).get('lang');
  return query === 'en' || query === 'de' ? query : 'en';
}
export function formatMoney(amount: number, lang: Language) { return `€ ${amount.toLocaleString(lang === 'de' ? 'de-DE' : 'en-US')}`; }

/* ── coverage ── */
export function filmPrice(days: Days, crew: Crew, settings: GuideSettings = defaultSettings) {
  return crew === 'one' ? settings.coverage_one_cam[days] : round50(settings.coverage_one_cam[days] * settings.second_cam_factor[days]);
}
const has = (a: GuideAnswers, moment: string) => a.moments.includes(moment);
/** The moments decide what we recommend. Small wishes get a small recommendation. */
export function recommend(a: Pick<GuideAnswers, 'moments'>): { days: Days; crew: Crew } {
  return { days: a.moments.includes('around') ? 'two' : 'one', crew: a.moments.includes('both') || a.moments.includes('story') ? 'two' : 'one' };
}
/** Things the chosen coverage already contains - never charged twice. */
export function isIncluded(a: GuideAnswers, key: string, id: string) {
  const three = a.days === 'three';
  if (three && key === 'extras' && (id === 'feature' || id === 'social')) return true;
  if (three && key === 'shootWhen' && id === 'dayafter') return true;
  if (three && key === 'shootLen' && a.shootWhen === 'dayafter') return true;
  return false;
}
export function isAvailable(a: GuideAnswers, key: string, id: string) {
  if (key === 'shootWhen' && id === 'daybefore') return a.days !== 'one';
  return true;
}
/** Keeps dependent answers consistent after the days change. */
export function normalize(a: GuideAnswers, prevDays?: Days): GuideAnswers {
  const next = { ...a };
  // Only a coverage change by the couple adjusts creator days; opening older answers must preserve them.
  if (prevDays && prevDays !== next.days && next.extras.includes('content') && next.contentDays > RANK[next.days]) next.contentDays = 0;
  if (next.shootWhen && !isAvailable(next, 'shootWhen', next.shootWhen)) next.shootWhen = '';
  if (prevDays === 'three' && next.days !== 'three' && next.shootWhen === 'dayafter') next.shootWhen = '';
  if (next.days === 'three' && !next.shootWhen) next.shootWhen = 'dayafter';
  return next;
}
export function toggleMulti(values: string[], value: string) {
  if (values.includes(value)) return values.filter(x => x !== value);
  return value === 'none' ? ['none'] : [...values.filter(x => x !== 'none'), value];
}
type ListKey = 'feel' | 'nervous' | 'moments' | 'extras';
export function pickOption(a: GuideAnswers, key: ListKey | 'style' | 'shootLen' | 'shootWhen', id: string): GuideAnswers {
  if (key === 'style' || key === 'shootLen' || key === 'shootWhen') return normalize({ ...a, [key]: id } as GuideAnswers);
  if (isIncluded(a, key, id)) return a;
  let next: GuideAnswers = { ...a, [key]: toggleMulti(a[key], id) };
  if (key === 'extras' && id === 'content' && !next.extras.includes('content')) next.contentDays = 0;
  const prev = a.days;
  if (key === 'moments' && !next.custom) next = { ...next, ...recommend(next) };
  return normalize(next, prev);
}
export function chooseCoverage(a: GuideAnswers, days: Days, crew: Crew): GuideAnswers {
  const r = recommend(a);
  return normalize({ ...a, days, crew, custom: !(r.days === days && r.crew === crew) }, a.days);
}
export const MAX_EXTRA_HOURS = 6;
export const stepExtraHours = (a: GuideAnswers, dir: 1 | -1): GuideAnswers => ({ ...a, extraHours: Math.max(0, Math.min(Math.max(MAX_EXTRA_HOURS, a.extraHours || 0), (a.extraHours || 0) + dir)) });
/** Photography follows the booked film days by default (stored 0) and can be lowered. */
export const photoDays = (a: Pick<GuideAnswers, 'photoDays' | 'days'>) => Math.max(1, Math.min(a.photoDays || 9, RANK[a.days]));
export function stepPhotoDays(a: GuideAnswers, dir: 1 | -1): GuideAnswers {
  const n = Math.max(1, Math.min(RANK[a.days], photoDays(a) + dir));
  return { ...a, photoDays: n === RANK[a.days] ? 0 : n };
}
/** Saved counts above three remain intact; only new increments stop at three. */
export const socialCount = (a: Pick<GuideAnswers, 'days' | 'socialCount'>) => a.days === 'three' ? 3 : Math.max(1, a.socialCount || 1);
export const contentDays = (a: Pick<GuideAnswers, 'days' | 'contentDays'>) => Math.max(1, a.contentDays || RANK[a.days]);
export type ExtraCounter = 'social' | 'photo' | 'content';
export function stepExtraCount(a: GuideAnswers, key: ExtraCounter, dir: 1 | -1): GuideAnswers {
  if (key === 'photo') return stepPhotoDays(a, dir);
  const value = key === 'social' ? socialCount(a) : contentDays(a), max = key === 'social' ? 3 : RANK[a.days];
  if (dir === 1 && value >= max) return a;
  const n = Math.max(1, value + dir);
  return key === 'social' ? { ...a, socialCount: n } : { ...a, contentDays: n === max ? 0 : n };
}
export const extrasAll = (a: GuideAnswers) => EXTRAS.filter(x => a.extras.includes(x) || isIncluded(a, 'extras', x) || (x === 'content' && a.contentDays > 0));

/* ── prices ── */
export const statementsPrice = (a: GuideAnswers, settings: GuideSettings = defaultSettings, crew: Crew = a.crew) => (has(a, 'story') && crew === 'one' ? settings.prices.voices.interviews : 0);
/** Price of an option before inclusions. The couple shoot length is part of the booked hours and never charged. */
export function optionCost(a: GuideAnswers, key: string, id: string, settings: GuideSettings = defaultSettings): number {
  const p = settings.prices;
  if (key === 'shootWhen') return id === 'dayafter' ? p.shootWhen.dayafter : 0;
  if (key !== 'extras') return 0;
  if (id === 'social') return p.extras.social * socialCount(a);
  if (id === 'content') return p.contentCreator.day * contentDays(a);
  if (id === 'photo') return p.photographer.day * photoDays(a);
  if (id === 'speeches') return p.speechesFilm;
  if (id === 'letters') return p.voices.letters;
  if (id === 'feature' || id === 'ceremony' || id === 'super8' || id === 'vhs') return p.extras[id];
  return 0;
}
export const optionCharge = (a: GuideAnswers, key: string, id: string, settings: GuideSettings = defaultSettings) => (isIncluded(a, key, id) ? 0 : optionCost(a, key, id, settings));
export interface PriceLine { key: string; amount: number; }
export function priceLines(a: GuideAnswers, settings: GuideSettings = defaultSettings): PriceLine[] {
  const lines: PriceLine[] = [{ key: 'film', amount: filmPrice(a.days, a.crew, settings) }];
  if (a.extraHours) lines.push({ key: 'extraHours', amount: a.extraHours * settings.prices.extraHour[a.crew] });
  const add = (key: string, id: string) => {
    if (isIncluded(a, key, id)) lines.push({ key: `${key}.${id}`, amount: 0 });
    else if (optionCost(a, key, id, settings)) lines.push({ key: `${key}.${id}`, amount: optionCost(a, key, id, settings) });
  };
  add('shootLen', a.shootLen);
  if (a.shootWhen) add('shootWhen', a.shootWhen);
  if (has(a, 'story')) lines.push({ key: 'statements', amount: statementsPrice(a, settings) });
  for (const extra of extrasAll(a)) add('extras', extra);
  return lines;
}
export function subtotal(a: GuideAnswers, settings: GuideSettings = defaultSettings) { return round50(priceLines(a, settings).reduce((sum, line) => sum + line.amount, 0)); }
export function discountAmount(a: GuideAnswers, settings: GuideSettings = defaultSettings) { return round50(subtotal(a, settings) * Math.min(100, Math.max(0, Number(a.discount) || 0)) / 100); }
export function estimate(a: GuideAnswers, settings: GuideSettings = defaultSettings) { return round50(subtotal(a, settings) - discountAmount(a, settings)); }
export function packageFor(amount: number, settings: GuideSettings = defaultSettings) { return [...settings.packages].sort((a, b) => b.from - a.from).find(p => amount >= p.from); }

/* ── hours ── */
export function coverageHours(a: Pick<GuideAnswers, 'days' | 'extraHours'>, settings: GuideSettings = defaultSettings) {
  return settings.hours.first + (RANK[a.days] - 1) * settings.hours.extra + (a.extraHours || 0);
}
export function hoursText(a: GuideAnswers, lang: Language, settings: GuideSettings = defaultSettings) {
  const de = lang === 'de', n = RANK[a.days] - 1, u = de ? ' Std.' : ' h';
  let s = (de ? 'Hochzeitstag ' : 'Wedding day ') + settings.hours.first + u;
  if (n) s += ` + ${n} × ${settings.hours.extra}${u}`;
  if (a.extraHours) s += ` + ${a.extraHours}${u} extra`;
  return `${s} = ${coverageHours(a, settings)}${u}`;
}
export const SHOOT_HOURS = { h1: 1, h15: 1.5, h2: 2 } as const;

/* ── contact ── */
/** The contact fields that belong to the chosen way. */
export function contactKeys(a: Pick<GuideAnswers, 'contactVia'>): ContactKey[] {
  return [...(a.contactVia !== 'email' ? ['wa1', 'wa2'] as const : []), ...(a.contactVia !== 'whatsapp' ? ['email'] as const : [])];
}
export type ContactProblem = '' | 'empty' | 'email' | 'number' | 'same';
export function contactProblem(a: Pick<GuideAnswers, ContactKey>, key: ContactKey): ContactProblem {
  const v = String(a[key] || '').trim(), digits = v.replace(/\D/g, '');
  if (!v) return 'empty';
  if (key === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'email';
  if (!/^[+\d\s()/.-]+$/.test(v) || digits.length < 8 || digits.length > 15) return 'number';
  if (key === 'wa2' && digits === String(a.wa1 || '').replace(/\D/g, '')) return 'same';
  return '';
}
export const contactOk = (a: GuideAnswers) => contactKeys(a).every(key => !contactProblem(a, key));
/** What is stored in the lead's contact column: email first, then the numbers that belong to the chosen way. */
export function contactValue(a: Pick<GuideAnswers, ContactKey | 'contactVia'>) {
  return [a.email, ...(a.contactVia !== 'email' ? [a.wa1, a.wa2] : [])].map(x => String(x || '').trim()).filter(Boolean).join(' · ').slice(0, 200);
}
/** "Mira + Jonas" -> the two names, for the labels of the number fields. */
export function partnerNames(names: string): [string, string] | null {
  const n = names.split(/\s*(?:\+|&|,|\bund\b|\band\b)\s*/i).map(x => x.trim()).filter(Boolean);
  return n.length === 2 ? [n[0], n[1]] : null;
}

/* ── navigation ── */
export function missingAnswers(chapter: Chapter, a: GuideAnswers): string[] {
  switch (chapter) {
    case 'intro': return contactProblem(a, 'email') ? ['email'] : [];
    case 'you': return a.feel.length ? [] : ['feel'];
    case 'style': return a.style ? [] : ['style'];
    case 'shoot': return [!a.shootLen && 'shootLen', !a.shootWhen && 'shootWhen'].filter((x): x is string => Boolean(x));
    case 'about': return [!a.names.trim() && 'names', !a.date && 'date', ...contactKeys(a).filter(key => contactProblem(a, key))].filter((x): x is string => Boolean(x));
    default: return [];
  }
}
