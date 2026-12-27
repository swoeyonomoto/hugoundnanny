import { createClient } from 'npm:@supabase/supabase-js@2';
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors';
import { z } from 'npm:zod@3';
import { buildUpdate, isRecord } from './handler.ts';
import { checkOffer, completionUpdate, finalizing as needsReceipt, notifyCompletion, offerAccepted, readyToFinish } from './completion.ts';
import { serverEstimate } from './pricing.ts';
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const Body = z.object({ token: z.string().regex(/^[A-Za-z0-9+_-]{8,64}$/), patch: z.record(z.unknown()), complete: z.boolean().optional(), accept_offer: z.boolean().optional() });
const FIELDS = 'status,furthest_step,answers,sent_at,sent_via,names,wedding_date,location,contact,contact_via,estimate_eur,package_hint,last_step,custom_offer';
Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  try {
    const reader = req.body?.getReader(); if (!reader) return json({ error: 'bad request' }, 400);
    const chunks: Uint8Array[] = []; let size = 0;
    while (true) { const { done, value } = await reader.read(); if (done) break; size += value.byteLength; if (size > 65536) { await reader.cancel(); return json({ error: 'body too large' }, 413); } chunks.push(value); }
    const bytes = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const parsed = Body.safeParse(JSON.parse(new TextDecoder().decode(bytes)));
    if (!parsed.success) return json({ error: 'Please check your request.', fields: parsed.error.flatten().fieldErrors }, 400);
    const { token, patch, complete, accept_offer } = parsed.data;
    const url = Deno.env.get('SUPABASE_URL'), key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'); if (!url || !key) throw new Error('Missing server configuration');
    const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data: settings } = await client.from('film_guide_settings').select('data').eq('id', 1).maybeSingle();
    // Compare the answers on each write: if the admin changes a discount or first currency concurrently, reload and keep it.
    for (let attempt = 0; attempt < 4; attempt++) {
      const { data: lead, error: lookupError } = await client.from('film_guide_leads').select(FIELDS).eq('token', token).maybeSingle();
      if (lookupError) throw lookupError;
      if (!lead) return json({ error: 'not found' }, 404);
      if (accept_offer && offerAccepted(lead)) return json({ ok: true, accepted: true });
      if (complete && !accept_offer && lead.sent_at) return json({ ok: true, completed: true });
      const update = buildUpdate(patch, lead);
      if (isRecord(update.answers)) update.estimate_eur = serverEstimate(update.answers, settings?.data);
      const prospective = { ...lead, ...update } as typeof lead;
      const checked = accept_offer ? checkOffer(prospective) : null;
      if (checked && 'code' in checked) return json(checked, 400);
      if (complete && !readyToFinish(prospective)) return json({ error: 'Please complete your details and reach the final chapter first.' }, 400);
      const finalizing = needsReceipt(lead, complete === true, accept_offer === true);
      if (finalizing) Object.assign(update, completionUpdate(lead, new Date().toISOString()), ...(accept_offer ? [{ sent_via: 'offer' }] : []));
      // One conditional write records answers and receipt together. Only its winner may send the notification.
      let query = client.from('film_guide_leads').update(update).eq('token', token).eq('answers', JSON.stringify(lead.answers ?? {}));
      // The receipt state must still be the one just read, so of two clicks at the same moment only one write succeeds.
      if (finalizing) query = lead.sent_at ? query.eq('sent_at', lead.sent_at) : query.is('sent_at', null);
      if (finalizing) query = lead.sent_via === null ? query.is('sent_via', null) : query.eq('sent_via', lead.sent_via);
      if (accept_offer) query = query.eq('custom_offer', JSON.stringify(lead.custom_offer));
      const { data: saved, error } = await query.select(FIELDS).maybeSingle();
      if (error) throw error;
      if (!saved) continue;
      if (complete || accept_offer) {
        let notified = false;
        if (finalizing) try { notified = await notifyCompletion(saved, fetch, checked && 'receipt' in checked ? checked.receipt : undefined); } catch { console.error('[film-guide-finish] inbox notification unavailable'); }
        return json({ ok: true, ...(accept_offer ? { accepted: true } : { completed: true }), notified });
      }
      return json({ ok: true });
    }
    return json({ error: 'Your plan changed while saving. Please try again.' }, 409);
  } catch { console.error('[film-guide-save] could not save'); return json({ error: 'Could not save. Please try again.' }, 400); }
});
