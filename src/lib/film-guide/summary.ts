import { CREW_LINE, DAYS_LINE, LOSS, UI, WHY, findOpt, type L } from './content';
import { SHOOT_HOURS, contactKeys, coverageHours, discountAmount, estimate, extrasAll, filmPrice, formatMoney, hoursText, isIncluded, optionCharge, partnerNames, photoDays, contentDays, socialCount, priceLines, recommend, statementsPrice, subtotal, type ContactKey, type GuideAnswers, type Language, type PriceLine } from './logic';
import { defaultSettings, type GuideSettings } from './settings';
import { currencyMoney, referenceRate, type GuideCurrency } from './currency';

export const tr = (text: L | undefined, lang: Language) => (text ? text[lang] ?? text.en : '');
export function optionLabel(key: string, id: string, lang: Language) { return tr(findOpt(key, id)?.t, lang) || id; }
export const optionTitle = optionLabel;
export function formattedDate(value: string, lang: Language) {
  if (!value) return '';
  const date = new Date(`${value}T12:00:00`);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString(lang === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
}
export const guestsLabel = (guests: string, lang: Language) => (!guests ? '' : `${guests === '<40' || guests === 'under40' ? (lang === 'de' ? 'unter 40' : 'under 40') : guests} ${lang === 'de' ? 'Gäste' : 'guests'}`);
export const photoText = (n: number, lang: Language) => (lang === 'de' ? `${n} ${n > 1 ? 'Fototage' : 'Fototag'}` : `${n} photo day${n > 1 ? 's' : ''}`);
const contentText = (n: number, lang: Language) => (lang === 'de' ? `Content Creation (${n} ${n > 1 ? 'Tage' : 'Tag'})` : `Content creation (${n} day${n > 1 ? 's' : ''})`);
const num = (v: number, lang: Language) => String(v).replace('.', lang === 'de' ? ',' : '.');

/** Label of one line of the estimate. */
export function lineLabel(line: PriceLine, a: GuideAnswers, lang: Language): string {
  const de = lang === 'de';
  if (line.key === 'film') return `Film · ${optionLabel('days', a.days, lang)} · ${optionLabel('crew', a.crew, lang)}`;
  if (line.key === 'extraHours') return de ? `${a.extraHours} Zusatzstunde${a.extraHours > 1 ? 'n' : ''}` : `${a.extraHours} extra hour${a.extraHours > 1 ? 's' : ''}`;
  if (line.key === 'statements') return de ? 'Freunde und Familie erzählen' : 'Friends and family statements';
  if (line.key === 'contentDays') return contentText(a.contentDays, lang);
  const [key, id] = line.key.split('.');
  if (key === 'shootLen') return `${de ? 'Paarshooting' : 'Couple shoot'} ${optionLabel('shootLen', id, lang)}`;
  if (key === 'extras' && id === 'social') return `${optionLabel(key, id, lang)} × ${socialCount(a)}`;
  if (key === 'extras' && id === 'content') { const n = contentDays(a); return de ? `Content Creation · ${n} ${n > 1 ? 'Tage' : 'Tag'}` : `Content creation · ${n} day${n > 1 ? 's' : ''}`; }
  if (key === 'extras' && id === 'photo') { const n = photoDays(a); return de ? `Fotografie · ${n} ${n > 1 ? 'Tage' : 'Tag'}` : `Photography · ${n} day${n > 1 ? 's' : ''}`; }
  return optionLabel(key, id, lang);
}
/** How the booked hours split between the couple shoot and the rest of the day (with ** markers). */
export function splitText(a: GuideAnswers, lang: Language, settings: GuideSettings = defaultSettings) {
  const de = lang === 'de', all = coverageHours(a, settings), shoot = SHOOT_HOURS[a.shootLen] ?? 1;
  const hrs = (n: number) => num(n, lang) + (de ? (n === 1 ? ' Stunde' : ' Stunden') : (n === 1 ? ' hour' : ' hours'));
  return de ? `Das Shooting gehört zu euren ${all} Stunden: **${hrs(shoot)} für euch zwei, ${hrs(all - shoot)} für alles andere.**`
    : `The shoot is part of your ${all} hours: **${hrs(shoot)} for the two of you, ${hrs(all - shoot)} for everything else.**`;
}
/** What the current choice means, in at most three lines. Lost wishes come before general facts. */
export function choiceLines(a: GuideAnswers, lang: Language) {
  const crewLost = a.crew === 'one' ? ['both', 'story'].filter(m => a.moments.includes(m)) : [], dayLost = a.days === 'one' && a.moments.includes('around');
  return [...(crewLost.length ? crewLost.map(m => tr(LOSS[m], lang)) : [tr(CREW_LINE[a.crew], lang)]), dayLost ? tr(LOSS.around, lang) : tr(DAYS_LINE[a.days], lang)];
}
export function recommendation(a: GuideAnswers, lang: Language, settings: GuideSettings = defaultSettings) {
  const de = lang === 'de', r = recommend(a), same = r.days === a.days && r.crew === a.crew;
  const words = de
    ? `${{ one: 'ein Tag', two: 'zwei Tage', three: 'drei Tage' }[a.days]} mit ${a.crew === 'two' ? 'zwei Kameras' : 'einer Kamera'}.`
    : `${{ one: 'one day', two: 'two days', three: 'three days' }[a.days]} with ${a.crew === 'two' ? 'two cinematographers' : 'one cinematographer'}.`;
  const why = same && a.moments.some(m => WHY[m]) ? ['both', 'story', 'around'].filter(m => a.moments.includes(m)).map(m => tr(WHY[m], lang)) : choiceLines(a, lang);
  const included = [
    `${coverageHours(a, settings)} ${de ? 'Stunden' : 'hours'}`, de ? 'Highlight-Film 7-10 Min.' : 'highlight film 7-10 min',
    ...(a.days === 'three' ? [de ? 'Doku-Edit 30 Min.' : 'documentary edit 30 min', 'Social Shorts'] : []),
    de ? 'Paarshooting' : 'couple shoot', ...(a.moments.includes('story') ? [de ? 'Freunde und Familie' : 'friends and family'] : []), de ? 'Drohne, Musik, Farblook' : 'drone, music, colour',
  ].join(', ');
  return { recommended: r, same, heading: same ? (de ? 'Unsere Empfehlung:' : 'We recommend') : (de ? 'Eure Wahl:' : 'Your choice:'), words, why, included };
}

export interface PlanRow { key: string; label: string; value: string; small: string; price: string }
/** Rows of the plan page. `money` formats an EUR amount; pass null to hide every price. */
export function planRows(a: GuideAnswers, lang: Language, settings: GuideSettings = defaultSettings, money: ((eur: number) => string) | null = v => formatMoney(v, lang)): PlanRow[] {
  const de = lang === 'de';
  const pr = (v: number) => (!money ? '' : v ? `+ ${money(v)}` : tr(UI.included, lang));
  const shoot = optionCharge(a, 'shootLen', a.shootLen, settings) + (a.shootWhen ? optionCharge(a, 'shootWhen', a.shootWhen, settings) : 0);
  const ex = extrasAll(a);
  const extras = ex.map(x => (x === 'photo' ? `${de ? 'Fotografie' : 'Photography'} (${photoText(photoDays(a), lang)})` : x === 'social' ? `${optionLabel('extras', x, lang)} × ${socialCount(a)}` : x === 'content' ? contentText(contentDays(a), lang) : optionLabel('extras', x, lang)) + (isIncluded(a, 'extras', x) ? (de ? ' (inkl.)' : ' (incl.)') : ''));
  const extrasSum = ex.reduce((sum, x) => sum + optionCharge(a, 'extras', x, settings), 0);
  const hours = coverageHours(a, settings);
  return [
    ...(a.feel.length ? [{ key: 'you', label: de ? 'Ihr zwei' : 'You two', value: a.feel.map(v => (v === 'other' && a.feelNote.trim() ? a.feelNote.trim() : optionLabel('feel', v, lang))).join(', '), small: a.people.trim() ? (de ? 'Unbedingt im Film: ' : 'Must be in the film: ') + a.people.trim() : '', price: '' }] : []),
    { key: 'look', label: 'Look', value: a.style ? optionLabel('style', a.style, lang) : '', small: '', price: '' },
    { key: 'moments', label: de ? 'Momente' : 'Moments', value: a.moments.map(m => optionLabel('moments', m, lang)).join(', ') || (de ? 'Der Hochzeitstag' : 'The wedding day'), small: '', price: '' },
    { key: 'film', label: 'Film', value: `${optionLabel('days', a.days, lang)} · ${optionLabel('crew', a.crew, lang)}`, small: `${hours} ${de ? 'Stunden, Highlight-Film 7-10 Min., Drohne, Musik' : 'hours, highlight film 7-10 min, drone, music'}`, price: money ? money(filmPrice(a.days, a.crew, settings) + (a.extraHours || 0) * settings.prices.extraHour[a.crew]) : '' },
    ...(a.moments.includes('story') ? [{ key: 'voices', label: de ? 'Stimmen' : 'Voices', value: de ? 'Freunde und Familie erzählen' : 'Friends and family statements', small: '', price: pr(statementsPrice(a, settings)) }] : []),
    { key: 'shoot', label: de ? 'Paarshooting' : 'Couple shoot', value: optionLabel('shootLen', a.shootLen, lang) + (a.shootWhen ? ` · ${optionLabel('shootWhen', a.shootWhen, lang)}` : ''), small: a.shootWhen === 'dayafter' ? (de ? 'zusätzlich zu euren Stunden' : 'on top of your hours') : (de ? `in euren ${hours} Stunden enthalten` : `part of your ${hours} hours`), price: pr(shoot) },
    { key: 'extras', label: 'Extras', value: extras.join(', ') || '-', small: '', price: extras.length ? pr(extrasSum) : '' },
  ];
}
/** Labels of the contact fields: the partners' own names on the two number fields. */
export function contactLabels(a: Pick<GuideAnswers, 'names'>, lang: Language): Record<ContactKey, string> {
  const names = partnerNames(a.names);
  const [wa1, wa2] = names ? names.map(x => `WhatsApp ${x}`) : lang === 'de' ? ['Deine WhatsApp', 'WhatsApp Partner:in'] : ['Your WhatsApp', 'Partner’s WhatsApp'];
  return { wa1, wa2, email: lang === 'de' ? 'E-Mail' : 'Email' };
}
export function planMessage(a: GuideAnswers, lang: Language, showPrices = defaultSettings.show_price_to_client, settings: GuideSettings = defaultSettings, currency: GuideCurrency = 'EUR', rate = referenceRate.rate) {
  const de = lang === 'de', t = (en: string, d: string) => (de ? d : en);
  const rows = planRows(a, lang, settings, null).filter(r => r.value && r.value !== '-').map(r => `• ${r.label}: ${r.value}`);
  const labels = contactLabels(a, lang);
  const reach = [...contactKeys(a), ...(a.contactVia === 'whatsapp' && a.email.trim() ? ['email' as const] : [])].filter(key => a[key].trim()).map(key => `• ${labels[key]}: ${a[key].trim()}`);
  const total = estimate(a, settings);
  return [
    t('Hi Hugo + Nanny! Here is our film plan:', 'Hallo Hugo + Nanny! Hier ist unser Filmplan:'), '', a.names,
    [a.date, a.place, guestsLabel(a.guests, lang)].filter(Boolean).join(' · '), '',
    ...rows,
    a.people.trim() ? `• ${t('Must be in the film', 'Unbedingt im Film')}: ${a.people.trim()}` : '',
    a.nervous.length ? `• ${t('Makes us nervous', 'Macht uns nervös')}: ${a.nervous.map(v => (v === 'other' && a.nervousNote.trim() ? a.nervousNote.trim() : optionLabel('nervous', v, lang))).join(', ')}` : '',
    a.days !== 'one' && a.daysNote.trim() ? `• ${t('Plan for the extra days', 'Plan für die Zusatztage')}: ${a.daysNote.trim()}` : '',
    `• ${t('Hours', 'Stunden')}: ${hoursText(a, lang, settings)}`,
    showPrices ? `\n${t('Estimate', 'Schätzung')}: ${currencyMoney(total, lang, currency, rate)} ${t('net', 'netto')}${a.discount > 0 ? ` ${t('(after', '(nach')} ${a.discount}% ${t('discount', 'Rabatt')}: ${formatMoney(subtotal(a, settings), lang)} - ${formatMoney(discountAmount(a, settings), lang)})` : ''}${currency === 'HKD' ? ` (${formatMoney(total, lang)}; 1 EUR = ${rate} HKD; ${t('indicative conversion, final quote in EUR', 'unverbindliche Umrechnung, finales Angebot in EUR')})` : ''}` : '',
    a.story ? `\n${a.story}` : '',
    reach.length ? `\n${t('How to reach us', 'So erreicht ihr uns')}:\n${reach.join('\n')}` : '',
  ].filter(x => x !== '').join('\n');
}
export { priceLines };
