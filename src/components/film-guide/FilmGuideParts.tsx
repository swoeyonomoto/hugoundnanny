import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { GuideRichText } from './FilmGuideCopy';
import { GUESTS, LABELS, SENT_STEPS, UI, type L, type Question } from '@/lib/film-guide/content';
import { MAX_EXTRA_HOURS, contactKeys, coverageHours, dayCount, discountAmount, estimate, filmPrice, isAvailable, isIncluded, optionCost, photoDays, contentDays, socialCount, type ExtraCounter, priceLines, recommend, statementsPrice, subtotal, type ContactKey, type ContactProblem, type Crew, type Days, type GuideAnswers, type Language } from '@/lib/film-guide/logic';
import type { GuideSettings } from '@/lib/film-guide/settings';
import { contactLabels, formattedDate, guestsLabel, lineLabel, planRows, recommendation, splitText, tr } from '@/lib/film-guide/summary';
import type { GuideCurrency } from '@/lib/film-guide/currency';

export type Money = ((eur: number) => string) | null;
export interface Ctx { a: GuideAnswers; lang: Language; settings: GuideSettings; money: Money }
const de = (lang: Language) => lang === 'de';

export function priceTag({ a, lang, settings, money }: Ctx, key: string, id: string) {
  if (!money || !['shootLen', 'shootWhen', 'extras'].includes(key)) return '';
  const cost = optionCost(a, key, id, settings);
  if (isIncluded(a, key, id) && cost) return tr(key === 'shootLen' ? UI.included : UI.withThree, lang);
  return cost ? `+ ${money(cost)}` : tr(UI.included, lang);
}

function Stepper({ value, less, more, lang }: { value: string; less?: () => void; more?: () => void; lang: Language }) {
  return <div className="stepper-ctl">
    <button type="button" aria-label={de(lang) ? 'Weniger' : 'Less'} onClick={less}>−</button>
    <span className="stepper-val">{value}</span>
    <button type="button" aria-label={de(lang) ? 'Mehr' : 'More'} onClick={more}>+</button>
  </div>;
}
export function MoreTime({ ctx, title, onStep }: { ctx: Ctx; title: string; onStep: (dir: 1 | -1) => void }) {
  const { a, lang, settings, money } = ctx, per = settings.prices.extraHour[a.crew];
  return <div className="more"><div><b>{title}</b><small>{money ? `${money(per)} ${de(lang) ? 'pro Stunde' : 'per hour'} · ` : ''}{coverageHours(a, settings)} {de(lang) ? 'Std. gesamt' : 'h in total'}</small></div>
    <Stepper lang={lang} value={`${a.extraHours}${de(lang) ? ' Std.' : ' h'}`} less={() => onStep(-1)} more={() => { if (a.extraHours < MAX_EXTRA_HOURS) onStep(1); }} /></div>;
}

interface QuestionProps { q: Question; ctx: Ctx; onPick: (key: string, id: string) => void; onText: (key: string, value: string) => void; onHours: (dir: 1 | -1) => void; onPhoto: (dir: 1 | -1) => void; onCount: (key: ExtraCounter, dir: 1 | -1) => void }
export function GuideQuestion({ q, ctx, onPick, onText, onHours, onPhoto, onCount }: QuestionProps) {
  const { a, lang, settings, money } = ctx;
  if (q.showIf && !q.showIf(a)) return null;
  if (q.counts) {
    const counters = [
      { key: 'social' as const, title: 'Reels', value: socialCount(a), show: a.extras.includes('social') && a.days !== 'three', price: settings.prices.extras.social, per: de(lang) ? 'pro Reel' : 'each' },
      { key: 'photo' as const, title: de(lang) ? 'Fototage' : 'Photo days', value: photoDays(a), show: a.extras.includes('photo') && a.days !== 'one', price: settings.prices.photographer.day, per: de(lang) ? 'pro Tag' : 'per day' },
      { key: 'content' as const, title: de(lang) ? 'Creator-Tage' : 'Creator days', value: contentDays(a), show: a.extras.includes('content') && a.days !== 'one', price: settings.prices.contentCreator.day, per: de(lang) ? 'pro Tag' : 'per day' },
    ].filter(c => c.show);
    return counters.length ? <div className="q counts">{counters.map(c => <div className="count" role="group" aria-label={c.title} key={c.key}><b>{c.title}</b><small>{money ? `${money(c.price)} ${c.per}` : ''}</small><Stepper lang={lang} value={String(c.value)} less={() => onCount(c.key, -1)} more={() => onCount(c.key, 1)} /></div>)}</div> : null;
  }
  const value = (a as unknown as Record<string, unknown>)[q.key];
  if (q.photo) return <div className="q"><div className="more"><div><b>{de(lang) ? 'Wie viele Tage Fotografie?' : 'Photographer for how many days?'}</b><small>{money ? `${money(settings.prices.photographer.day)} ${de(lang) ? 'pro Tag' : 'per day'} · ` : ''}{de(lang) ? 'bis zu 10 Std. am Tag' : 'up to 10 hours a day'}</small></div>
    <Stepper lang={lang} value={String(photoDays(a))} less={() => onPhoto(-1)} more={() => { if (photoDays(a) < dayCount(a.days)) onPhoto(1); }} /></div></div>;
  if (q.time) return <div className="q"><p className="split"><GuideRichText text={splitText(a, lang, settings)} /></p><MoreTime ctx={ctx} title={de(lang) ? 'Lieber mehr Zeit für den Tag?' : 'Rather have a longer day?'} onStep={onHours} /></div>;
  if (q.line) return <p className="calm">{tr(q.label, lang)}</p>;
  if (q.note) return <div className="q note-q"><div className="field"><label htmlFor={`fg-${q.key}`}>{tr(q.label, lang)}</label>
    <textarea id={`fg-${q.key}`} value={String(value ?? '')} placeholder={tr(q.ph, lang)} onChange={e => onText(q.key, e.target.value)} /></div></div>;
  const selected = Array.isArray(value) ? value as string[] : [String(value || '')];
  const chosen = !q.multi && q.tell ? q.opts?.find(o => o.id === value) : undefined;
  return <div className="q" id={`fg-q-${q.key}`}>
    {q.label && <span className="label">{tr(q.label, lang)}</span>}
    {q.multi && q.hint !== false && <p className="multi-hint">{tr((q.hint || UI.multi) as L, lang)}</p>}
    <div className={`opts${q.multi ? ' multi' : ''}${q.chips ? ' chips' : ''}${q.plain ? ' plain' : ''}${q.compact ? ' compact' : ''}`}>
      {(q.opts || []).map(o => {
        const included = Boolean(q.multi) && isIncluded(a, q.key, o.id), on = included || selected.includes(o.id);
        return <button type="button" key={o.id} className={`opt${on ? ' on' : ''}${included ? ' locked' : ''}`} hidden={!isAvailable(a, q.key, o.id)} aria-pressed={on} aria-disabled={included || undefined}
          onClick={() => { if (!included) onPick(q.key, o.id); }}>
          <div className="opt-head"><span className="opt-title">{tr(o.t, lang)}</span><span className="opt-price">{priceTag(ctx, q.key, o.id)}</span></div>
          {o.d && <div className="opt-desc">{tr(o.d, lang)}</div>}
        </button>;
      })}
    </div>
    {q.tell && <p className="tell">{chosen ? tr(chosen.d, lang) : ''}</p>}
  </div>;
}

/* ── recommendation + price grid ── */
export function RecCopy({ ctx }: { ctx: Ctx }) {
  const { a, lang, settings } = ctx, r = recommendation(a, lang, settings);
  return <>
    <h2>{r.heading} <em>{r.words}</em></h2>
    <ul className="points">{r.why.map((line, i) => <li key={i}><span><GuideRichText text={line} /></span></li>)}</ul>
    <p className="fine"><b>{de(lang) ? 'Enthalten' : 'Included'}:</b> {r.included}.</p>
  </>;
}
export function RecPanel({ ctx, onChoose, onHours, onNote }: { ctx: Ctx; onChoose: (days: Days, crew: Crew) => void; onHours: (dir: 1 | -1) => void; onNote: (value: string) => void }) {
  const { a, lang, settings, money } = ctx, r = recommend(a), D: Days[] = ['one', 'two', 'three'];
  const cell = (d: Days, c: Crew) => { const on = a.days === d && a.crew === c; return <button type="button" key={d} className={`cell${on ? ' on' : ''}`} aria-pressed={on} aria-label={`${tr(LABELS.days[d], lang)}, ${tr(LABELS.crew[c], lang)}`} onClick={() => onChoose(d, c)}>
    <b>{money ? money(filmPrice(d, c, settings) + statementsPrice(a, settings, c)) : on ? '✓' : '·'}</b>{r.days === d && r.crew === c && <small>{de(lang) ? 'Empfohlen' : 'Our pick'}</small>}</button>; };
  return <>
    <span className="label">{de(lang) ? 'Mehr oder weniger? Tippt auf ein Feld.' : 'More or less? Tap a box to change it.'}</span>
    <div className="grid"><div className="corner" />
      {D.map((d, i) => <div className="gh" key={d}>{tr(LABELS.days[d], lang)}<small>{settings.hours.first + i * settings.hours.extra} {de(lang) ? 'Std.' : 'h'}</small></div>)}
      {(['one', 'two'] as Crew[]).map(c => [<div className="gr" key={c}>{tr(LABELS.crew[c], lang)}</div>, ...D.map(d => cell(d, c))])}
    </div>
    <MoreTime ctx={ctx} title={de(lang) ? 'Mehr Zeit nötig?' : 'Need more time?'} onStep={onHours} />
    {a.days !== 'one' && <div className="field idea"><label htmlFor="fg-daysNote">{de(lang) ? 'Ideen für die Zusatzzeit? (optional)' : 'Ideas for the extra time? (optional)'}</label><input id="fg-daysNote" value={a.daysNote} placeholder={de(lang) ? 'z. B. Paarshooting am Strand' : 'e.g. couple shoot at the beach'} onChange={e => onNote(e.target.value)} /></div>}
  </>;
}

/* ── price with the couple's discount ── */
export function Amount({ ctx }: { ctx: Ctx }) {
  const { a, settings, money } = ctx;
  if (!money) return null;
  const gross = subtotal(a, settings), off = discountAmount(a, settings);
  return <>{off > 0 && <s className="gross">{money(gross)}</s>}<span>{money(estimate(a, settings))}</span></>;
}
export function Saving({ ctx }: { ctx: Ctx }) {
  const { a, lang, settings, money } = ctx, off = discountAmount(a, settings);
  if (!money || off <= 0) return null;
  return <span className="save">{de(lang) ? 'Ihr spart' : 'You save'} {money(off)} · {a.discount}%</span>;
}
export function CurrencySwitch({ currency, onChange, lang }: { currency: GuideCurrency; onChange: (c: GuideCurrency) => void; lang: Language }) {
  return <span className="cur" role="group" aria-label={de(lang) ? 'Währung' : 'Currency'}>{(['HKD', 'EUR'] as const).map(unit => <button type="button" key={unit} className={currency === unit ? 'on' : ''} aria-pressed={currency === unit} onClick={e => { e.stopPropagation(); onChange(unit); }}>{unit}</button>)}</span>;
}

/* ── plan ── */
export function PlanCopy({ ctx }: { ctx: Ctx }) {
  const { a, lang } = ctx;
  return <>
    <h2>{de(lang) ? 'Der Film von' : 'The film of'} <em data-clarity-mask="true">{a.names.trim() || (de(lang) ? 'euch beiden' : 'the two of you')}</em></h2>
    <div className="meta" data-clarity-mask="true">{[formattedDate(a.date, lang), a.place, guestsLabel(a.guests, lang)].filter(Boolean).join(' · ')}</div>
    <p className="lead">{de(lang) ? 'Schaut noch einmal drüber und schickt uns euren Plan. Es ist noch keine Buchung.' : 'Take a last look, then send us your plan. It’s not a booking yet.'}</p>
  </>;
}
export function PlanPanel({ ctx, note }: { ctx: Ctx; note?: string }) {
  const { a, lang, settings, money } = ctx;
  return <div className="plan" data-clarity-mask="true">
    <div className="plan-rows">{planRows(a, lang, settings, money).map(row => <div className="plan-row" key={row.key}><span className="k">{row.label}</span><span className="v">{row.value}{row.small && <small>{row.small}</small>}</span><span className="p">{row.price}</span></div>)}</div>
    {money && <>
      <div className="total"><span className="label">{tr(UI.estimate, lang)}{a.discount > 0 && discountAmount(a, settings) > 0 ? ` · ${a.discount}% ${de(lang) ? 'Rabatt' : 'off'}` : ''}</span><span className="amt"><Amount ctx={ctx} /></span></div>
      <p className="fine"><Saving ctx={ctx} /> {de(lang) ? 'Netto, zzgl. MwSt.' : 'Net, excl. VAT.'} <span>{de(lang) ? 'Ist eines unserer Pakete günstiger, bekommt ihr das.' : 'If one of our packages is cheaper for you, you get that one.'}</span>{note && <span> {note}</span>}</p>
    </>}
  </div>;
}
export function SentCopy({ lang }: { lang: Language }) {
  return <div role="status"><h1>{de(lang) ? 'Juhu!' : 'Woohoo!'}<br /><em>{de(lang) ? 'Herzlichen Glückwunsch.' : 'Congratulations.'}</em></h1>
    <p className="lead big">{de(lang) ? 'Euer Plan ist bei uns angekommen. Wir melden uns in den nächsten 48 Stunden und sagen euch, ob euer Datum frei ist.' : 'We received your plan. We’ll get back to you in the next 48 hours and tell you whether your date is free.'}</p></div>;
}
export function SentPanel({ lang }: { lang: Language }) {
  return <div className="next"><span className="label">{de(lang) ? 'So geht es weiter' : 'Here’s what to expect next'}</span><ol>{SENT_STEPS.map((step, i) => <li key={i}><span><GuideRichText text={tr(step, lang)} /></span></li>)}</ol></div>;
}

/* ── contact details ── */
export const problemText = (problem: ContactProblem, lang: Language) => ({
  '': '', empty: de(lang) ? 'Bitte ausfüllen' : 'Please fill this in', email: de(lang) ? 'Diese E-Mail sieht unvollständig aus' : 'This email looks incomplete',
  number: de(lang) ? 'Diese Nummer sieht nicht richtig aus' : 'This number doesn’t look right', same: de(lang) ? 'Das ist zweimal dieselbe Nummer' : 'This is the same number twice',
}[problem]);
interface FieldState { errors: Record<string, string>; marked: string[]; onText: (key: string, value: string) => void }
export function IntroFields({ ctx, state, resume }: { ctx: Ctx; state: FieldState; resume: string | null }) {
  const { a, lang } = ctx;
  return <>
    <div className="fields">
      <div className="field"><label htmlFor="fg-names">{de(lang) ? 'Eure Namen (optional)' : 'Your names (optional)'}</label><input id="fg-names" value={a.names} placeholder="Mira + Jonas" autoComplete="off" onChange={e => state.onText('names', e.target.value)} /></div>
      <div className={`field${state.errors.email ? ' err' : ''}${state.marked.includes('email') ? ' mark' : ''}`}><label htmlFor="fg-email">{de(lang) ? 'Eure E-Mail *' : 'Your email *'}</label><input id="fg-email" value={a.email} type="email" inputMode="email" autoCapitalize="off" placeholder="mira@example.com" autoComplete="email" onChange={e => state.onText('email', e.target.value)} /><span className="msg" role="alert">{state.errors.email}</span></div>
    </div>
    <p className="fine-note">{de(lang) ? 'Wir speichern eure Antworten automatisch. Falls ihr zwischendurch aufhört, schreiben wir euch vielleicht eine E-Mail, um euch weiterzuhelfen.' : 'We store your answers as you go. If you stop halfway, we may email you to assist you further.'} <Link to="/privacy" target="_blank" rel="noopener">{de(lang) ? 'Datenschutz' : 'Privacy'}</Link></p>
    {resume && <p className="fine-note resume"><Link to={`/film-guide/${resume}`}>{de(lang) ? 'Euren Plan fortsetzen' : 'Continue your plan'}</Link></p>}
  </>;
}
export function AboutForm({ ctx, state, onVia }: { ctx: Ctx; state: FieldState; onVia: (via: GuideAnswers['contactVia']) => void }) {
  const { a, lang } = ctx, labels = contactLabels(a, lang);
  const T = de(lang)
    ? { names: 'Eure Namen *', date: 'Hochzeitsdatum *', place: 'Ort / Location', guests: 'Gäste', mail: 'E-Mail', both: 'Beides', reach: 'Wie erreichen wir euch?', story: 'Eure Geschichte (optional)' }
    : { names: 'Your names *', date: 'Wedding date *', place: 'Venue / location', guests: 'Guests', mail: 'Email', both: 'Both', reach: 'How do we reach you?', story: 'Your story (optional)' };
  const input = (key: ContactKey) => <div key={key} className={`field${key === 'email' ? ' wide' : ''}${state.errors[key] ? ' err' : ''}${state.marked.includes(key) ? ' mark' : ''}`}><label htmlFor={`fg-${key}`}><span>{labels[key]}</span> *</label>
    <input id={`fg-${key}`} value={a[key]} type={key === 'email' ? 'email' : 'tel'} placeholder={key === 'email' ? 'mira@example.com' : '+49 170 1234567'} autoComplete="off" onChange={e => state.onText(key, e.target.value)} /><span className="msg" role="alert">{state.errors[key]}</span></div>;
  return <div className="fields" id="fg-contact">
    <div className={`field${state.errors.names ? ' err' : ''}`}><label htmlFor="fg-names">{T.names}</label><input id="fg-names" value={a.names} placeholder="Mira + Jonas" autoComplete="off" onChange={e => state.onText('names', e.target.value)} /></div>
    <div className="two">
      <div className={`field${state.errors.date ? ' err' : ''}`}><label htmlFor="fg-date">{T.date}</label><input id="fg-date" type="date" value={a.date} onChange={e => state.onText('date', e.target.value)} /></div>
      <div className="field"><label htmlFor="fg-guests">{T.guests}</label><select id="fg-guests" value={a.guests} onChange={e => state.onText('guests', e.target.value)}>{GUESTS.map(([value, label]) => <option key={value} value={value}>{tr(label, lang)}</option>)}</select></div>
    </div>
    <div className="field"><label htmlFor="fg-place">{T.place}</label><input id="fg-place" value={a.place} placeholder="Köln, Toskana, ..." onChange={e => state.onText('place', e.target.value)} /></div>
    <div className="field"><label htmlFor="fg-story">{T.story}</label><input id="fg-story" value={a.story} onChange={e => state.onText('story', e.target.value)} /></div>
    <div className="field reach"><label>{T.reach}</label><div className="seg">{([['whatsapp', 'WhatsApp'], ['email', T.mail], ['both', T.both]] as const).map(([via, label]) => <button type="button" key={via} className={a.contactVia === via ? 'on' : ''} aria-pressed={a.contactVia === via} onClick={() => onVia(via)}>{label}</button>)}</div></div>
    <div className={a.contactVia === 'email' ? '' : 'two'}>{contactKeys(a).map(input)}</div>
  </div>;
}
/** The small "no typo?" pop-up: shows what was typed and asks once. */
export function CheckModal({ items, lang, onYes, onChange, onClose }: { items: { label: string; value: string }[]; lang: Language; onYes: () => void; onChange: () => void; onClose: () => void }) {
  const yes = useRef<HTMLButtonElement>(null), no = useRef<HTMLButtonElement>(null);
  useEffect(() => { yes.current?.focus(); }, []);
  return <div className="modal open" onClick={e => { if (e.target === e.currentTarget) onClose(); }} onKeyDown={e => {
    if (e.key === 'Escape') onChange();
    if (e.key === 'Tab') { e.preventDefault(); (document.activeElement === yes.current ? no.current : yes.current)?.focus(); }
  }}><div className="sheet" role="dialog" aria-modal="true" aria-label={de(lang) ? 'Stimmt alles?' : 'Is everything correct?'}>
    <h3>{de(lang) ? 'Alles richtig getippt?' : 'All good, no typo?'}</h3>
    <dl data-clarity-mask="true">{items.map(item => <div key={item.label}><dt>{item.label.replace('WhatsApp ', '')}</dt><dd><mark>{item.value}</mark></dd></div>)}</dl>
    <div className="check-btns"><button type="button" className="btn" ref={yes} onClick={onYes}>{de(lang) ? 'Ja, stimmt' : 'Yes'}</button><button type="button" className="btn ghost" ref={no} onClick={onChange}>{de(lang) ? 'Ändern' : 'Change'}</button></div>
  </div></div>;
}

/* ── the estimate, line by line ── */
export function Breakdown({ ctx, open, currency, onCurrency, note }: { ctx: Ctx; open: boolean; currency: GuideCurrency; onCurrency: (c: GuideCurrency) => void; note?: string }) {
  const { a, lang, settings, money } = ctx;
  if (!money) return null;
  const off = discountAmount(a, settings);
  return <div className={`breakdown${open ? ' open' : ''}`} id="fg-breakdown" role="region" aria-label={tr(UI.estimate, lang)} aria-hidden={!open}>
    <p className="breakdown-head"><span className="label">{tr(UI.estimate, lang)}</span><CurrencySwitch currency={currency} onChange={onCurrency} lang={lang} /></p>
    {priceLines(a, settings).map(line => <div key={line.key}><span>{lineLabel(line, a, lang)}</span><span>{line.amount ? money(line.amount) : tr(UI.included, lang)}</span></div>)}
    {off > 0 && <>
      <div><span>{de(lang) ? 'Vor eurem Rabatt' : 'Before your discount'}</span><s>{money(subtotal(a, settings))}</s></div>
      <div><span>{de(lang) ? 'Euer Rabatt' : 'Your discount'} (-{a.discount}%)</span><span>- {money(off)}</span></div>
      <div className="sum"><span>{tr(UI.estimate, lang)}</span><span>{money(estimate(a, settings))}</span></div>
    </>}
    <p className="fine">{de(lang) ? 'Netto, zzgl. MwSt.' : 'Net, excl. VAT.'}{note ? ` ${note}` : ''}</p>
  </div>;
}
