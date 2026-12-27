import { legacyRows } from '@/lib/film-guide/legacy';
import { isV2, restoreAnswers } from '@/lib/film-guide/persistence';
import { planMessage } from '@/lib/film-guide/summary';
import type { GuideSettings } from '@/lib/film-guide/settings';
import type { Language } from '@/lib/film-guide/logic';
import { PlanPanel } from './FilmGuideParts';
interface Lead { answers: unknown; names: string | null; wedding_date: string | null; location: string | null; guests: string | null; contact: string | null; contact_via: string | null; story: string | null; estimate_eur: number | null; furthest_step: number }
export function adminMessage(lead: Lead, lang: Language, settings: GuideSettings) {
  if (isV2(lead.answers)) return planMessage(restoreAnswers(lead), lang, settings.show_price_to_client, settings);
  return [lead.names, lead.wedding_date, lead.location, ...legacyRows(lead.answers, lang).map(r => `• ${r.label}: ${r.value}`), lead.story, lead.contact, lead.estimate_eur !== null ? `Saved estimate: € ${lead.estimate_eur}` : ''].filter(Boolean).join('\n');
}
export default function FilmGuideAdminSummary({ lead, lang, settings }: { lead: Lead; lang: Language; settings: GuideSettings }) {
  const v2 = isV2(lead.answers);
  return <div className="film-guide-page admin-summary">
    {v2 ? <><p className="fine">Current calculation with current settings. The saved estimate is shown separately above.</p><PlanPanel ctx={{ a: restoreAnswers(lead), lang, settings, money: n => `€ ${Math.round(n).toLocaleString(lang === 'de' ? 'de-DE' : 'en-GB')}` }} /></>
      : <><p className="fine">Earlier guide · saved choices, not recalculated.</p><div className="plan"><div className="plan-rows">{legacyRows(lead.answers, lang).map((row, i) => <div className="plan-row" key={i}><span className="k">{row.label}</span><span className="v">{row.value}</span></div>)}</div><p className="fine">Last saved estimate: {lead.estimate_eur !== null ? `€ ${lead.estimate_eur.toLocaleString('en-GB')}` : 'Not saved'}</p></div></>}
  </div>;
}
