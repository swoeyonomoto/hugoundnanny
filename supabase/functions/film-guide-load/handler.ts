export const TOKEN_RE = /^[A-Za-z0-9+_-]{8,64}$/;
export const PUBLIC_FIELDS = 'names, wedding_date, location, guests, contact_via, contact, story, answers, last_step, furthest_step, lang, sent_at';
export function validToken(value: unknown): value is string { return typeof value === 'string' && TOKEN_RE.test(value); }
export function publicOffer(value: unknown) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || (value as Record<string, unknown>).enabled !== true) return null;
  const allowed = ['enabled','title','intro','hours','crew','includes','price','currency','discount_pct','valid_until','allow_full_guide'];
  return Object.fromEntries(Object.entries(value).filter(([key]) => allowed.includes(key)));
}
export const shouldMarkOpened = (view: boolean, opened: unknown) => !view && !opened;
