// Read-only summary of answers saved with the earlier eleven-chapter guide, so the admin still shows what those couples chose.
import type { Language } from './logic';

const CHOICES: Record<string, Record<string, [string, string]>> = {
  start: { recommended: ['Sounds like us', 'Klingt nach uns'], light: ['We need less', 'Wir brauchen weniger'], later: ['Let’s decide later', 'Entscheiden wir später'] },
  loved: { closeness: ['The closeness', 'Die Nähe'], voices: ['The voices', 'Die Stimmen'], music: ['Music & pacing', 'Musik & Rhythmus'], views: ['The wide views', 'Die Weite'], other: ['Something else', 'Etwas anderes'] },
  style: { natural: ['Natural & close', 'Natürlich & nah'], composed: ['Calm & composed', 'Ruhig & komponiert'], mix: ['The mix', 'Die Mischung'] },
  days: { one: ['One day', 'Ein Tag'], two: ['Two days', 'Zwei Tage'], three: ['Three days', 'Drei Tage'] },
  crew: { one: ['One cinematographer', 'Eine Kamera'], two: ['Two cinematographers', 'Zwei Kameras'] },
  shootLen: { h1: ['1 hour', '1 Stunde'], h15: ['1.5 hours', '1,5 Stunden'], h2: ['2 hours', '2 Stunden'] },
  shootWhen: { golden: ['Golden hour, on the day', 'Goldene Stunde, am Tag'], firstlook: ['First look, before the ceremony', 'First Look, vor der Trauung'], both: ['Golden hour + first look', 'Goldene Stunde + First Look'], daybefore: ['The day before, at golden hour', 'Am Vortag, zur goldenen Stunde'], dayafter: ['A separate day', 'Ein eigener Tag'] },
  voices: { interviews: ['Priceless statements from family & friends', 'Unbezahlbare Worte von Familie & Freunden'], letters: ['Letters to each other', 'Briefe aneinander'], vows: ['Your vows & speeches', 'Eure Gelübde & Reden'], none: ['Purely visual', 'Rein visuell'] },
  speechCount: { '0': ['None', 'Keine'], '1-2': ['1-2', '1-2'], '3-5': ['3-5', '3-5'], '6+': ['6+', '6+'] },
  extras: { none: ['Just the highlight film', 'Nur der Highlight-Film'], feature: ['Long film, about 30 min', 'Langer Film, ca. 30 Min.'], social: ['Social shorts', 'Social Shorts'], ceremony: ['Full ceremony film', 'Komplette Trauung'], super8: ['Super 8', 'Super 8'], vhs: ['VHS nostalgia film', 'VHS-Nostalgiefilm'], photo: ['Photography too', 'Auch Fotografie'] },
};
export const legacyChapters = ['intro', 'how', 'film', 'style', 'days', 'crew', 'shoot', 'voices', 'speeches', 'extras', 'about', 'plan'] as const;
export const legacyChapterNames = ['The film guide', 'How we like to work', 'What we do', 'Camera feel', 'Days', 'Both of us', 'Couple shoot', 'Voices', 'Speeches', 'Your films', 'About you', 'Your film plan'];
const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
export interface LegacyRow { label: string; value: string }
export function legacyRows(answers: unknown, lang: Language): LegacyRow[] {
  const a = isRecord(answers) ? answers : {};
  const t = (en: string, de: string) => (lang === 'de' ? de : en);
  const one = (key: string) => { const v = typeof a[key] === 'string' ? a[key] as string : ''; return v ? CHOICES[key]?.[v]?.[lang === 'de' ? 1 : 0] ?? v : ''; };
  const many = (key: string) => (Array.isArray(a[key]) ? (a[key] as unknown[]).filter((x): x is string => typeof x === 'string').map(v => CHOICES[key]?.[v]?.[lang === 'de' ? 1 : 0] ?? v).join(', ') : '');
  const n = (key: string) => Number(a[key]) || 0;
  const rows: LegacyRow[] = [
    { label: t('How they started', 'Einstieg'), value: one('start') },
    { label: t('Loved in the reel', 'Am Reel gefallen'), value: [many('loved'), typeof a.lovedNote === 'string' ? a.lovedNote : ''].filter(Boolean).join(' · ') },
    { label: 'Film', value: [one('days'), one('crew'), n('extraHours') ? `${n('extraHours')} ${t('extra hours', 'Zusatzstunden')}` : '', t('highlight film 7-10 min', 'Highlight-Film 7-10 Min.')].filter(Boolean).join(' · ') },
    { label: t('Plan for the extra days', 'Plan für die Zusatztage'), value: typeof a.daysNote === 'string' ? a.daysNote : '' },
    { label: t('Feel', 'Gefühl'), value: one('style') },
    { label: t('Couple shoot', 'Paarshooting'), value: [one('shootLen'), one('shootWhen')].filter(Boolean).join(' · ') },
    { label: t('Voices', 'Stimmen'), value: many('voices') },
    { label: t('Speeches', 'Reden'), value: [one('speechCount'), Array.isArray(a.speechesFilm) && a.speechesFilm.length ? t('Full speeches film', 'Kompletter Reden-Film') : ''].filter(Boolean).join(' · ') },
    { label: 'Extras', value: Array.isArray(a.extras) ? a.extras.filter((x): x is string => typeof x === 'string').map(x => x === 'social' ? `${t('Social shorts', 'Social Shorts')} × ${a.days === 'three' ? 3 : Math.max(1, n('socialCount'))}` : CHOICES.extras?.[x]?.[lang === 'de' ? 1 : 0] ?? x).join(', ') : '' },
    { label: t('Photographer', 'Fotograf'), value: Array.isArray(a.extras) && a.extras.includes('photo') ? `${Math.max(1, n('photoDays'))} ${t('day(s)', 'Tag(e)')}` : '' },
    { label: t('Content creation', 'Content Creation'), value: n('contentDays') ? `${n('contentDays')} ${t('day(s)', 'Tag(e)')}` : '' },
  ];
  return rows.filter(row => row.value);
}
