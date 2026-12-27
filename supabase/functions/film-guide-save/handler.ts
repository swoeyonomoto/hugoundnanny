export const TOKEN_RE = /^[A-Za-z0-9+_-]{8,64}$/;
export function validToken(value: unknown): value is string { return typeof value === 'string' && TOKEN_RE.test(value); }
export function isRecord(value: unknown): value is Record<string, unknown> { return typeof value === 'object' && value !== null && !Array.isArray(value); }
const TEXT = { lang: 5, names: 200, location: 300, guests: 20, contact_via: 20, contact: 200, story: 5000, package_hint: 60, last_step: 30 };
export interface SavedLead { status: string | null; furthest_step: number | null; answers?: unknown }
export const version2 = (answers: unknown) => isRecord(answers) && answers.guide_version === 2;
/** Same writable fields as the published guide; keep the admin's discount and first currency, never client values. */
export function buildUpdate(patch: Record<string, unknown>, lead: SavedLead) {
  const update: Record<string, unknown> = {};
  for (const [key, max] of Object.entries(TEXT)) if (key in patch) update[key] = patch[key] == null ? null : String(patch[key]).slice(0, max);
  if ('wedding_date' in patch) update.wedding_date = typeof patch.wedding_date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(patch.wedding_date) ? patch.wedding_date : null;
  const saved = isRecord(lead.answers) ? lead.answers : {};
  if ('answers' in patch && isRecord(patch.answers)) {
    update.answers = { ...patch.answers, discount: saved.discount ?? 0, currency: saved.currency ?? 'HKD' };
    // Version 2 contact is always derived from its own bounded fields, email first.
    if (version2(update.answers)) {
      const a = update.answers as Record<string, unknown>;
      const value = (key: string) => typeof a[key] === 'string' ? (a[key] as string).trim().slice(0, 200) : '';
      const via = ['email', 'both', 'whatsapp'].includes(String(a.contactVia)) ? String(a.contactVia) : 'whatsapp';
      a.email = value('email'); a.wa1 = value('wa1'); a.wa2 = value('wa2');
      update.contact_via = via;
      update.contact = [a.email, ...(via !== 'email' ? [a.wa1, a.wa2] : [])].filter(Boolean).join(' · ').slice(0, 200);
    }
  }
  if ('step_times' in patch && isRecord(patch.step_times)) update.step_times = Object.fromEntries(Object.entries(patch.step_times).filter(([k,v]) => k.length <= 30 && typeof v === 'number' && Number.isFinite(v) && v >= 0).slice(0, 30));
  if ('estimate_eur' in patch) update.estimate_eur = Number.isFinite(Number(patch.estimate_eur)) ? Math.round(Number(patch.estimate_eur)) : null;
  if ('furthest_step' in patch && Number.isFinite(Number(patch.furthest_step))) {
    const v2 = version2(update.answers ?? lead.answers);
    const previous = v2 && !version2(lead.answers) ? 0 : lead.furthest_step ?? 0;
    update.furthest_step = Math.min(v2 ? 8 : 11, Math.max(previous, Math.round(Number(patch.furthest_step)), 0));
  }
  if (lead.status === 'new') update.status = 'in progress';
  return update;
}
