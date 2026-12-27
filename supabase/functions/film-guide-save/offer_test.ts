import { checkOffer, completionUpdate, finalizing, offerAccepted } from './completion.ts';
function equal(a:unknown,b:unknown){if(JSON.stringify(a)!==JSON.stringify(b))throw new Error(`Expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);}
const lead={names:'Mira + Jonas',contact:'mira@example.com',sent_at:null,sent_via:null,custom_offer:{enabled:true,title:'A special film',price:10000,currency:'EUR',discount_pct:20,valid_until:'2027-06-18'}};
Deno.test('offer acceptance uses the stored title and final price',()=>equal(checkOffer(lead,new Date('2026-12-26')), {receipt:{title:'A special film',final:8000,currency:'EUR'}}));
Deno.test('an already accepted offer remains accepted on a second click',()=>equal(checkOffer({...lead,sent_at:'2026-12-26',sent_via:'offer'},new Date('2028-01-01')),{receipt:{title:'A special film',final:8000,currency:'EUR'}}));
Deno.test('an expired offer returns a readable error',()=>{const r=checkOffer(lead,new Date('2028-01-01'));if(!('code' in r)||r.code!=='offer_expired'||!r.error.includes('expired'))throw new Error('Expired offer not rejected');});
Deno.test('offers require saved enabled terms, names and contact',()=>{for(const l of [{...lead,names:''},{...lead,contact:''},{...lead,custom_offer:{...lead.custom_offer,enabled:false}}])if(!('code' in checkOffer(l)))throw new Error('Invalid offer accepted');});

const sentPlan={...lead,sent_at:'2026-12-20T10:00:00.000Z',sent_via:'whatsapp',status:'sent'};
Deno.test('a sent plan is not an accepted offer, and accepting it afterwards is recorded once',()=>{
  equal(offerAccepted(sentPlan),false);
  equal(checkOffer(sentPlan,new Date('2026-12-26')),{receipt:{title:'A special film',final:8000,currency:'EUR'}});
  equal(finalizing(sentPlan,false,true),true);
  // the first receipt time stays
  equal(completionUpdate(sentPlan,'2026-12-27T08:00:00.000Z'),{sent_at:'2026-12-20T10:00:00.000Z',status:'sent'});
  const accepted={...sentPlan,sent_via:'offer'};
  equal(offerAccepted(accepted),true);
  equal(finalizing(accepted,false,true),false);
});
Deno.test('an expired offer cannot be accepted after a sent plan either',()=>{const r=checkOffer(sentPlan,new Date('2028-01-01'));if(!('code' in r)||r.code!=='offer_expired')throw new Error('Expired offer accepted after a sent plan');});
Deno.test('accepting without a sent plan records the receipt once',()=>{
  equal(finalizing(lead,false,true),true);
  equal(completionUpdate({status:'in progress',sent_at:null},'2026-12-27T08:00:00.000Z'),{sent_at:'2026-12-27T08:00:00.000Z',status:'sent'});
  equal(finalizing({...lead,sent_at:'2026-12-27T08:00:00.000Z',sent_via:'offer'},false,true),false);
});
Deno.test('a plain completion is recorded once and never by a sent plan again',()=>{equal(finalizing(lead,true,false),true);equal(finalizing(sentPlan,true,false),false);});
