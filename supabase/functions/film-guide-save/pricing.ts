import { isRecord, version2 } from './handler.ts';
// Server-side counterpart of the guide's pure pricing rules. Legacy payloads retain their published calculation.
const defaults = {
  coverage_one_cam: { one: 5050, two: 6100, three: 8050 }, second_cam_factor: { one: 1.8, two: 1.7, three: 1.6 },
  prices: { extraHour: { one: 260, two: 420 }, shootWhen: { dayafter: 600 }, voices: { interviews: 450, letters: 0, vows: 0, none: 0 }, speechesFilm: 800, photographer: { day: 2500 }, contentCreator: { day: 1200 }, extras: { none: 0, feature: 1150, social: 250, ceremony: 500, super8: 650, vhs: 350, photo: 2450 } },
};
function merge(base: Record<string, unknown>, incoming: unknown): Record<string, unknown> {
  const source = isRecord(incoming) ? incoming : {};
  return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, isRecord(v) ? merge(v, source[k]) : typeof source[k] === typeof v ? source[k] : v]));
}
const number = (v: unknown, fallback = 0) => Number.isFinite(Number(v)) ? Number(v) : fallback;
const list = (v: unknown) => Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
const round = (v: number) => Math.round(v / 50) * 50;
export function serverEstimate(answers: unknown, storedSettings: unknown): number {
  const a = isRecord(answers) ? answers : {}, v2 = version2(a), s = merge(defaults, storedSettings) as unknown as typeof defaults;
  const days = a.days === 'one' || a.days === 'three' ? a.days : a.days === 'two' ? 'two' : v2 ? 'one' : 'two';
  const crew = a.crew === 'one' ? 'one' : a.crew === 'two' ? 'two' : v2 ? 'one' : 'two';
  const three = days === 'three', p = s.prices;
  let total = crew === 'one' ? s.coverage_one_cam[days] : round(s.coverage_one_cam[days] * s.second_cam_factor[days]);
  total += Math.max(0, number(a.extraHours)) * p.extraHour[crew];
  if (a.shootWhen === 'dayafter' && !three) total += p.shootWhen.dayafter;
  if (v2) {
    if (list(a.moments).includes('story') && crew === 'one') total += p.voices.interviews;
  } else {
    const voices = list(a.voices);
    for (const v of voices) total += number(p.voices[v as keyof typeof p.voices]);
    if (!voices.includes('none') && list(a.speechesFilm).length) total += p.speechesFilm;
  }
  const extras = [...new Set(list(a.extras))];
  for (const x of extras) {
    if (three && ['feature', 'social'].includes(x)) continue;
    if (x === 'photo') {
      const n = v2 ? Math.max(1, Math.min(number(a.photoDays) || 9, { one: 1, two: 2, three: 3 }[days])) : Math.max(1, number(a.photoDays));
      total += n * p.photographer.day;
    } else if (x === 'content') continue; // contentDays is charged once below, for old and new guides.
    else if (v2 && x === 'speeches') total += p.speechesFilm;
    else if (v2 && x === 'letters') total += p.voices.letters;
    else total += number(p.extras[x as keyof typeof p.extras]) * (x === 'social' ? Math.max(1, number(a.socialCount, 1)) : 1);
  }
  const creatorDays = Math.max(0, number(a.contentDays)) || (v2 && extras.includes('content') ? { one: 1, two: 2, three: 3 }[days] : 0);
  total += creatorDays * p.contentCreator.day;
  const gross = round(total), discount = Math.max(0, Math.min(100, number(a.discount)));
  return round(gross - round(gross * discount / 100));
}
