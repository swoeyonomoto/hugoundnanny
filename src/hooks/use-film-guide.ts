import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { LAST_NUMBER, chapterIds, chapterNumber, contactValue, initialAnswers, planStep, startingLanguage, type GuideAnswers, type Language } from '@/lib/film-guide/logic';
import { defaultSettings } from '@/lib/film-guide/settings';
import { parseOffer, type CustomOffer } from '@/lib/film-guide/offer';
import { isV2, leadPatch, mergeSettings, restoreSessionAnswers, withLeadDiscount } from '@/lib/film-guide/persistence';
export type GuideClip = {key:string;video_path:string;start_s:number;end_s:number};
export function useGuideConfig() {
  const [settings,setSettings] = useState(defaultSettings);
  const [clips,setClips] = useState<Record<string,GuideClip>>({});
  useEffect(() => { let live = true; Promise.all([supabase.from('film_guide_settings').select('data').eq('id',1).maybeSingle(),supabase.from('film_guide_clips').select('*')]).then(([s,c]) => { if (!live) return; if (s.data) setSettings(mergeSettings(s.data.data)); if (c.data) setClips(Object.fromEntries(c.data.map(x => [x.key,x]))); }); return () => {live=false;}; },[]);
  return {settings,clips};
}
// Only a plan this browser started itself from the plain link is remembered; a personal link never is.
export const OWN_PLAN_KEY = 'hn-fg2-own-plan';
// The earlier guide remembered the last opened couple under this key, which made the plain link jump to them.
export const OLD_TOKEN_KEY = 'hn-film-guide-token';
const draftKey = (token: string) => `hn-fg2-draft:${token}`;
const store = {
  get: (key: string) => { try { return localStorage.getItem(key); } catch { return null; } },
  set: (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* browser storage unavailable */ } },
  remove: (key: string) => { try { localStorage.removeItem(key); } catch { /* browser storage unavailable */ } },
};
function readDraft(token: string) { try { const draft = JSON.parse(store.get(draftKey(token)) || 'null'); return draft?.pending && isV2(draft?.patch?.answers) ? draft : null; } catch { return null; } }
const SOURCES = ['link','website','facebook','whatsapp','manual'];
export type Confirmed = Partial<Record<'email'|'wa1'|'wa2',string>>;

export function useGuideSession(settings: typeof defaultSettings) {
  const {token:routeToken} = useParams();
  const navigate = useNavigate();
  // ?view=1 is the admin's look at a couple link: it can be clicked through but never writes anything.
  const viewOnly = useRef(Boolean(routeToken) && new URLSearchParams(location.search).get('view') === '1').current;
  const [lang,setLang] = useState<Language>(() => startingLanguage(location.search,navigator.language));
  const [a,setAnswers] = useState<GuideAnswers>({...initialAnswers});
  const [step,setStep] = useState(0);
  const [sent,setSent] = useState(false);
  const [ready,setReady] = useState(false);
  const [loadError,setLoadError] = useState(false);
  const [token,setToken] = useState<string|null>(null);
  const [revision,bump] = useState(0);
  const [offer,setOffer] = useState<CustomOffer|null>(null);
  // An offer counts as accepted only when the server says so; a plan sent earlier is not an acceptance.
  const [offerAccepted,setOfferAccepted] = useState(false);
  const [ownPlan,setOwnPlan] = useState<string|null>(null);
  // Contact details the couple already confirmed in the "no typo?" pop-up, or that were saved before.
  const confirmed = useRef<Confirmed>({});
  const offerMode = useRef(false);
  const active = useRef(false), tokenRef = useRef<string|null>(null), startPromise = useRef<Promise<string|null>|null>(null);
  const furthest = useRef(0), times = useRef<Record<string,number>>({}), entered = useRef(Date.now());
  const latest = useRef({a,lang,step,settings}); latest.current={a,lang,step,settings};
  // One payload for the queued save, the page-hide save and completion, so they can never disagree.
  const buildPatch = (answers: GuideAnswers = latest.current.a) => {
    const s=latest.current, id=chapterIds[Math.min(s.step,planStep)];
    const out=leadPatch(answers,s.lang,s.step,furthest.current,{...times.current,[id]:(times.current[id] || 0)+(Date.now()-entered.current)/1000},s.settings);
    return offerMode.current ? {...out,last_step:'offer'} : out;
  };
  const cache = () => { if(viewOnly || !tokenRef.current) return; store.set(draftKey(tokenRef.current),JSON.stringify({patch:buildPatch(),pending:true})); };
  const saveChain = useRef(Promise.resolve(true));
  const save = () => {
    if (viewOnly || !tokenRef.current) return Promise.resolve(false);
    cache();
    const work = async () => { try {
      const t=tokenRef.current; if (!t) return false;
      // The discount belongs to the admin: read the stored one before the estimate is calculated and saved.
      const loaded=await supabase.functions.invoke('film-guide-load',{body:{token:t}});
      if(loaded.error || !loaded.data?.lead) return false;
      const at=latest.current;
      const answers=withLeadDiscount(at.a,loaded.data.lead);
      const current=buildPatch(answers);
      if(answers.discount !== at.a.discount) setAnswers(old=>({...old,discount:answers.discount}));
      const {error}=await supabase.functions.invoke('film-guide-save',{body:{token:t,patch:current}});
      if (!error && latest.current.a === at.a && latest.current.step === at.step && latest.current.lang === at.lang) store.set(draftKey(t),JSON.stringify({patch:current,pending:false}));
      return !error;
    } catch { return false; } };
    saveChain.current = saveChain.current.then(work,work); return saveChain.current;
  };
  useEffect(() => {
    let live=true;
    store.remove(OLD_TOKEN_KEY); store.remove('hn-film-guide-draft:new');
    if (!routeToken) {
      // The plain link always opens a blank guide and never jumps to a couple by itself.
      tokenRef.current=null; setToken(null); active.current=false; furthest.current=0; times.current={}; confirmed.current={};
      setAnswers({...initialAnswers}); setStep(0); setSent(false); setOffer(null); setOfferAccepted(false); setLoadError(false);
      setOwnPlan(store.get(OWN_PLAN_KEY)); setReady(true);
      return;
    }
    if (routeToken === tokenRef.current) { setReady(true); return; }
    setReady(false); setLoadError(false); active.current=false; tokenRef.current=null; setToken(null);
    (async () => {
      const {data,error}=await supabase.functions.invoke('film-guide-load',{body:viewOnly ? {token:routeToken,view:true} : {token:routeToken}});
      if (!live) return;
      // A personal link must never silently become a blank guide or a different couple record.
      if (error || !data?.lead) {
        if (error && 'context' in error && (error.context as Response)?.status === 404 && store.get(OWN_PLAN_KEY) === routeToken) store.remove(OWN_PLAN_KEY);
        setLoadError(true); setReady(true); return;
      }
      const lead=data.lead, local=viewOnly ? null : readDraft(routeToken);
      const p=local ? local.patch : lead, fresh=isV2(p.answers);
      const answers=restoreSessionAnswers(lead,local?.patch);
      setAnswers(answers);
      // Positions of the earlier eleven-chapter guide do not exist any more: those couples start again at the first page.
      setStep(lead.sent_at ? chapterIds.indexOf('sent') : fresh ? Math.max(0,Math.min(planStep,chapterIds.indexOf(p.last_step))) : 0);
      setSent(Boolean(lead.sent_at)); setOffer(parseOffer(lead.custom_offer)); setOfferAccepted(lead.offer_accepted === true);
      if (!new URLSearchParams(location.search).has('lang')) setLang(p.lang === 'de' ? 'de' : 'en');
      furthest.current=fresh ? Math.min(LAST_NUMBER,Math.max(Number(p.furthest_step) || 0,isV2(lead.answers) ? Number(lead.furthest_step) || 0 : 0)) : 0;
      times.current=fresh && p.step_times && typeof p.step_times === 'object' ? {...p.step_times} : {};
      entered.current=Date.now();
      confirmed.current=local ? {} : {email:answers.email.trim(),wa1:answers.wa1.trim(),wa2:answers.wa2.trim()};
      tokenRef.current=routeToken; setToken(routeToken);
      // Opening alone saves nothing; only an interrupted save of this browser is sent again.
      active.current=Boolean(local);
      setReady(true); if (local) bump(x=>x+1);
    })().catch(()=>{ if(live){ setLoadError(true); setReady(true); } });
    return () => {live=false;};
  },[routeToken]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {if(!ready || !active.current || viewOnly) return; cache();const timer=setTimeout(() => {void save();},800);return () => clearTimeout(timer);},[a,lang,step,settings,ready,revision]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (viewOnly) return;
    const flush=()=>{if(!active.current) return;cache();const t=tokenRef.current;if(!t) return;
      const headers={'Content-Type':'application/json',apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,Authorization:`Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`};
      // The server keeps the stored discount, so this last-second save needs no extra round trip.
      void fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/film-guide-save`,{method:'POST',keepalive:true,headers,body:JSON.stringify({token:t,patch:buildPatch()})}).catch(()=>{});
    };
    const hidden=()=>{if(document.visibilityState === 'hidden') flush();}; const retry=()=>{if(active.current) bump(x=>x+1);};
    document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',flush);window.addEventListener('online',retry);
    return()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',flush);window.removeEventListener('online',retry);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  // Answers of a couple who has no record yet stay in the page until "Let's begin" creates one.
  const touch=()=>{if(viewOnly || !tokenRef.current) return;active.current=true;bump(x=>x+1);};
  const go=(next:number)=>{const old=chapterIds[Math.min(latest.current.step,planStep)];times.current[old]=(times.current[old] || 0)+(Date.now()-entered.current)/1000;entered.current=Date.now();furthest.current=Math.min(LAST_NUMBER,Math.max(furthest.current,chapterNumber(chapterIds[next])));setStep(next);};
  /** Called once the email on the first page is confirmed: only now is a new couple created on the server. */
  const begin=async():Promise<boolean>=>{
    if (viewOnly) return true;
    if (tokenRef.current) { active.current=true; bump(x=>x+1); return true; }
    if (routeToken) return false;
    if (!startPromise.current) startPromise.current=(async()=>{
      const source=new URLSearchParams(location.search).get('source');
      const {data,error}=await supabase.functions.invoke('film-guide-start',{body:{lang:latest.current.lang,...(source && SOURCES.includes(source) ? {source} : {})}});
      if (error || typeof data?.token !== 'string') return null;
      return data.token as string;
    })().catch(()=>null).finally(()=>{startPromise.current=null;});
    const created=await startPromise.current;
    if (!created) return false;
    tokenRef.current=created; setToken(created); active.current=true;
    store.set(OWN_PLAN_KEY,created); setOwnPlan(created);
    cache();
    navigate(`/film-guide/${created}${location.search}`,{replace:true});
    bump(x=>x+1);
    return true;
  };
  /** Sends the plan. True only after the server confirmed it. */
  const finish=async():Promise<boolean|'view'>=>{
    if (viewOnly) return 'view';
    active.current=true;if(!await save()) return false;const t=tokenRef.current;if(!t)return false;
    const {data,error}=await supabase.functions.invoke('film-guide-save',{body:{token:t,patch:buildPatch(),complete:true}});
    if(error || data?.completed !== true)return false;
    setSent(true);store.remove(draftKey(t));if(store.get(OWN_PLAN_KEY)===t){store.remove(OWN_PLAN_KEY);setOwnPlan(null);}return true;
  };
  // Showing the offer is not an answer: it must not write to the lead.
  const showOffer=(on:boolean)=>{offerMode.current=on;};
  const acceptOffer=async():Promise<true|string>=>{
    if (viewOnly) return 'view';
    active.current=true;const t=tokenRef.current;if(!t)return 'missing';
    // A plan that was already sent stays exactly as it was received; only the acceptance is added.
    if(!sent) await save();const c=latest.current.a;
    const {data,error}=await supabase.functions.invoke('film-guide-save',{body:{token:t,patch:{names:c.names,contact:contactValue(c),contact_via:c.contactVia},accept_offer:true}});
    if(!error && data?.accepted===true){setSent(true);setOfferAccepted(true);return true;}
    let code=typeof data?.code==='string'?data.code:typeof data?.error==='string'?data.error:'';
    if(!code && error && 'context' in error){try{const body=await (error.context as Response).json();code=typeof body?.code==='string'?body.code:typeof body?.error==='string'?body.error:'';}catch{/* no body */}}
    return code || 'error';};
  return {offer,offerAccepted,showOffer,acceptOffer,a,setAnswers,lang,setLang,step,setStep:go,sent,ready,loadError,token,touch,begin,finish,viewOnly,ownPlan,confirmed};
}
