import { isRecord, version2 } from './handler.ts';
export const RESPONSE_HOURS = 48;
export function completionUpdate(lead: { status: string | null; sent_at: string | null }, now: string) {
  return { sent_at: lead.sent_at || now, ...(['new', 'in progress', 'sent'].includes(lead.status || '') ? { status: 'sent' } : {}) };
}
export function readyToFinish(lead: { names?: string | null; wedding_date?: string | null; contact?: string | null; last_step?: string | null; furthest_step?: number | null; answers?: unknown }) {
  return Boolean(lead.names?.trim() && lead.wedding_date && lead.contact?.trim() && lead.last_step === 'plan' && Number(lead.furthest_step) >= (version2(lead.answers) ? 8 : 11));
}
/** A sent plan is not an accepted offer: only its own acceptance counts. */
export const offerAccepted = (lead: { sent_at?: string | null; sent_via?: string | null }) => Boolean(lead.sent_at) && lead.sent_via === 'offer';
/** What still has to be recorded. Accepting after a sent plan keeps the first receipt time and adds the acceptance. */
export function finalizing(lead: { sent_at?: string | null; sent_via?: string | null }, complete: boolean, acceptOffer: boolean) {
  return acceptOffer ? !offerAccepted(lead) : complete && !lead.sent_at;
}
export interface OfferReceipt { title: string; final: number; currency: string }
/** Terms come only from the stored offer, not from the patch. */
export function checkOffer(lead: { custom_offer?: unknown; names?: string | null; contact?: string | null; sent_at?: string | null; sent_via?: string | null }, now = new Date()): { receipt: OfferReceipt } | { code: string; error: string } {
  const o = lead.custom_offer;
  if (!isRecord(o) || o.enabled !== true || !Number.isFinite(Number(o.price)) || Number(o.price) < 0) return { code: 'offer_unavailable', error: 'This offer is no longer available. Please write to us.' };
  const pct = Number.isFinite(Number(o.discount_pct)) ? Math.min(100, Math.max(0, Number(o.discount_pct))) : 0;
  const receipt = { title: typeof o.title === 'string' ? o.title : 'Custom offer', final: Math.round(Number(o.price) * (1 - pct / 100)), currency: o.currency === 'EUR' ? 'EUR' : 'HKD' };
  // A receipt already confirmed remains a receipt, even after the offer's valid-until date.
  if (offerAccepted(lead)) return { receipt };
  if (typeof o.valid_until === 'string' && o.valid_until && (!/^\d{4}-\d{2}-\d{2}$/.test(o.valid_until) || o.valid_until < now.toISOString().slice(0, 10))) return { code: 'offer_expired', error: 'This offer has expired. Please write to us and we will send you a new one.' };
  if (!lead.names?.trim() || !lead.contact?.trim()) return { code: 'offer_details', error: 'Please add your names and WhatsApp or email.' };
  return { receipt };
}
export interface NotificationLead { names: string | null; wedding_date: string | null; location: string | null; contact: string | null; contact_via: string | null; estimate_eur: number | null; package_hint: string | null }
export async function notifyCompletion(lead: NotificationLead, request: typeof fetch = fetch, offer?: OfferReceipt) {
  // Reuse the existing inquiry inbox. Never send the personal token or admin notes.
  const response = await request('https://formspree.io/f/xgopaaqa', {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      _subject: `${offer ? 'Film Guide offer accepted' : 'Film Guide finished'} - ${lead.names || 'Couple'}`,
      names: lead.names, wedding_date: lead.wedding_date, location: lead.location,
      contact: lead.contact, contact_via: lead.contact_via,
      saved_estimate_eur: lead.estimate_eur, package: lead.package_hint,
      ...(offer ? { offer_title: offer.title, offer_final_price: offer.final, offer_currency: offer.currency } : {}),
      message: `This couple has ${offer ? 'accepted their stored offer' : 'finished their Film Guide'}. Reply within ${RESPONSE_HOURS} hours. Their complete choices and saved price are in your admin.`,
      admin: 'https://hugo-nanny.de/admin',
    }), signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) { await response.text(); console.error(`[film-guide-finish] inbox notification failed (${response.status})`); return false; }
  const result = await response.json();
  return result.ok === true;
}
