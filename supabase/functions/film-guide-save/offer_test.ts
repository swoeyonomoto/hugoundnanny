import { checkOffer } from './completion.ts';
function equal(a:unknown,b:unknown){if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);}
const lead={names:'Mira + Jonas',contact:'mira@example.com',sent_at:null,sent_via:null,custom_offer:{enabled:true,title:'A special film',price:10000,currency:'EUR',discount_pct:20,valid_until:'2027-06-18'}};
Deno.test('offer acceptance uses the stored title and final price',()=>equal(checkOffer(lead,new Date('2026-12-26')), {receipt:{title:'A special film',final:8000,currency:'EUR'}}));
Deno.test('an already accepted offer remains accepted on a second click',()=>equal(checkOffer({...lead,sent_at:'2026-12-26',sent_via:'offer'},new Date('2028-01-01')),{receipt:{title:'A special film',final:8000,currency:'EUR'}}));
Deno.test('an expired offer returns a readable error',()=>{const r=checkOffer(lead,new Date('2028-01-01'));if(!('code' in r)||r.code!=='offer_expired'||!r.error.includes('expired'))throw new Error('Expired offer not rejected');});
Deno.test('offers require saved enabled terms, names and contact',()=>{for(const l of [{...lead,names:''},{...lead,contact:''},{...lead,custom_offer:{...lead.custom_offer,enabled:false}}])if(!('code' in checkOffer(l)))throw new Error('Invalid offer accepted');});
