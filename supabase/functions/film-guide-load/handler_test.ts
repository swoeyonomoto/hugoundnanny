import { validToken, PUBLIC_FIELDS } from './handler.ts';

Deno.test('allows Mira and Lena custom couple links', () => {
  for (const token of ['lena_+_theo_v01', 'mira_+_jonas_v01']) {
    if (!validToken(token)) throw new Error('Custom couple link rejected');
  }
});
Deno.test('retains existing random links and rejects malformed input', () => {
  if (!validToken('6KegTcKjLeKKA2A8e3XmGWFp')) throw new Error('Random link rejected');
  for (const token of [null, 42, {}, '', 'short', '../mira_+_jonas_v01', 'a'.repeat(65)]) {
    if (validToken(token)) throw new Error('Invalid token accepted');
  }
});
Deno.test('returns public settings but never admin notes or internal fields', () => {
  if (!PUBLIC_FIELDS.split(', ').includes('answers') || !PUBLIC_FIELDS.split(', ').includes('names')) throw new Error('Couple settings missing');
  for (const field of ['admin_note', 'created_by', 'token', 'id']) {
    if (PUBLIC_FIELDS.split(', ').includes(field)) throw new Error('Private field exposed');
  }
});Deno.test('view mode never marks a lead opened',async()=>{const {shouldMarkOpened}=await import('./handler.ts');if(shouldMarkOpened(true,null))throw new Error('Preview writes opened_at');if(!shouldMarkOpened(false,null))throw new Error('Normal opening lost');});

Deno.test('an offer is accepted only through its own acceptance',async()=>{const {offerAccepted}=await import('./handler.ts');
  if(offerAccepted({sent_at:'2026-12-20T10:00:00Z',sent_via:'whatsapp'})||offerAccepted({sent_at:'2026-12-20T10:00:00Z',sent_via:null})||offerAccepted({sent_at:null,sent_via:'offer'}))throw new Error('A sent plan counted as an accepted offer');
  if(!offerAccepted({sent_at:'2026-12-20T10:00:00Z',sent_via:'offer'}))throw new Error('Accepted offer lost');});
