import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import SEO from '@/components/SEO';
import FilmGuideOffer from '@/components/film-guide/FilmGuideOffer';
import FilmGuidePlayer from '@/components/film-guide/FilmGuidePlayer';
import { GuideRichText } from '@/components/film-guide/FilmGuideCopy';
import { AboutForm, Amount, Breakdown, CheckModal, CurrencySwitch, GuideQuestion, IntroFields, PlanCopy, PlanPanel, RecCopy, RecPanel, Saving, SentCopy, SentPanel, problemText, type Ctx } from '@/components/film-guide/FilmGuideParts';
import { currencyMoney, referenceRate, type GuideCurrency } from '@/lib/film-guide/currency';
import { CH, UI, findOpt } from '@/lib/film-guide/content';
import { chapterIds, chapterNumber, chooseCoverage, contactKeys, contactProblem, contactValue, discountAmount, estimate, missingAnswers, pickOption, recStep, stepExtraHours, stepPhotoDays, stepExtraCount, type ContactKey, type GuideAnswers } from '@/lib/film-guide/logic';
import { lookFilms, pageClip } from '@/lib/film-guide/clips';
import { useLookFilms } from '@/hooks/use-look-films';
import lookStart from '@/assets/film-guide-look-start.jpg.asset.json';
import { WIDE_QUERY, fitScreen, isWide } from '@/lib/film-guide/fit-screen';
import { glitter } from '@/lib/film-guide/glitter';
import { contactLabels, tr } from '@/lib/film-guide/summary';
import '@/styles/film-guide.css';
import { useGuideConfig, useGuideSession } from '@/hooks/use-film-guide';
import { guideEvent, useGuideClarity } from '@/lib/film-guide/clarity';

const TYPING = /INPUT|TEXTAREA|SELECT/;

export default function FilmGuide() {
  const { settings, clips } = useGuideConfig();
  const { offer, offerAccepted, showOffer, acceptOffer, a, setAnswers, lang, setLang, step, setStep, sent, ready, loadError, token, touch, begin, finish, viewOnly, ownPlan, confirmed } = useGuideSession(settings);
  const [sending, setSending] = useState(false);
  const [fullGuide, setFullGuide] = useState(false);
  const [offerError, setOfferError] = useState('');
  const needsDetails = useRef(false);
  const offerView = Boolean(offer) && !fullGuide;
  useEffect(() => { if (ready && !loadError) showOffer(offerView); }, [ready, loadError, offerView]); // eslint-disable-line react-hooks/exhaustive-deps
  const [currency, setCurrency] = useState<GuideCurrency>('HKD');
  const currencyInit = useRef(false);
  useEffect(() => {
    if (!ready || currencyInit.current) return;
    currencyInit.current = true;
    if (a.currency === 'EUR' || a.currency === 'HKD') setCurrency(a.currency);
  }, [ready, a.currency]);
  const [exchange, setExchange] = useState(referenceRate);
  useEffect(() => {
    const controller = new AbortController();
    fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=HKD', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(data => { if (typeof data?.rates?.HKD === 'number' && data.rates.HKD > 0 && typeof data.date === 'string') setExchange({ rate: data.rates.HKD, date: data.date }); })
      .catch(() => { /* Retain the dated reference rate when offline. */ });
    return () => controller.abort();
  }, []);
  const [breakdown, setBreakdown] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [check, setCheck] = useState<ContactKey[] | null>(null);
  const [toast, setToast] = useState('');
  const [lastPick, setLastPick] = useState<[string, string] | null>(null);
  const [wide, setWide] = useState(isWide);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const root = useRef<HTMLDivElement>(null);
  const t = (en: string, de: string) => lang === 'en' ? en : de;
  const id = chapterIds[step];
  const chapter = CH[step];
  const n = chapterNumber(id);
  const showPrices = settings.show_price_to_client;
  const money = showPrices ? (value: number) => currencyMoney(value, lang, currency, exchange.rate) : null;
  const ctx: Ctx = { a, lang, settings, money };
  const total = estimate(a, settings);
  const off = discountAmount(a, settings);
  const missing = missingAnswers(id, a);
  useGuideClarity(token, offerView ? 'offer' : id, a, total, !viewOnly);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const say = (message: string) => { setToast(message); if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => setToast(''), 3200); };

  /* ── the one video ── */
  const clip = offerView ? null : pageClip(id, a, clips, clips['chapter.intro']?.video_path && id === 'intro' ? clips['chapter.intro'].video_path : settings.reel_url, lastPick);
  const showVideo = Boolean(clip) && (wide || !clip?.desk);
  const lastClip = useRef(clip); if (clip) lastClip.current = clip;
  const shown = clip ?? lastClip.current;
  // Prepare looks on You and Look, sequentially; a selected film gets the whole connection.
  const films = useMemo(() => lookFilms(clips), [clips]);
  const look = useLookFilms(ready && !loadError && !offerView && (id === 'you' || id === 'style'), films, id === 'style' && !clip?.hold ? clip?.src : '');

  /* ── no page may scroll ── */
  const big = Boolean(clip?.big);
  const fit = () => { if (root.current && !offerView && ready && !loadError) fitScreen(root.current, big); };
  useLayoutEffect(() => {
    // On a phone the keyboard is open while typing: fitting then would jump the page away from the field.
    if (!isWide() && TYPING.test(document.activeElement?.tagName || '')) return;
    fit();
  });
  useEffect(() => {
    const query = typeof matchMedia === 'function' ? matchMedia(WIDE_QUERY) : null;
    const change = () => setWide(isWide());
    let wait: ReturnType<typeof setTimeout>;
    const resize = () => { if (TYPING.test(document.activeElement?.tagName || '')) return; clearTimeout(wait); wait = setTimeout(fit, 80); };
    query?.addEventListener('change', change); window.addEventListener('resize', resize);
    void document.fonts?.ready.then(fit);
    return () => { query?.removeEventListener('change', change); window.removeEventListener('resize', resize); clearTimeout(wait); };
  }); // eslint-disable-line react-hooks/exhaustive-deps
  const locked = ready && !loadError && !offerView;
  useEffect(() => { document.documentElement.classList.toggle('fg-lock', locked); return () => document.documentElement.classList.remove('fg-lock'); }, [locked]);
  useEffect(() => { if (!breakdown) return; const close = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest?.('#fg-breakdown, .est')) setBreakdown(false); }; document.addEventListener('click', close); return () => document.removeEventListener('click', close); }, [breakdown]);

  /* ── answers ── */
  const update = (change: (current: GuideAnswers) => GuideAnswers) => { touch(); setAnswers(change); };
  const onText = (key: string, value: string) => { update(current => ({ ...current, [key]: value })); setErrors(current => { const { [key]: _gone, ...rest } = current; return rest; }); };
  const onPick = (key: string, option: string) => {
    const next = pickOption(a, key as Parameters<typeof pickOption>[1], option);
    const value = (next as unknown as Record<string, unknown>)[key];
    setLastPick(Array.isArray(value) ? (value.includes(option) ? [key, option] : null) : [key, option]);
    update(current => pickOption(current, key as Parameters<typeof pickOption>[1], option));
  };
  const pageKeys = (): ContactKey[] => (id === 'intro' ? ['email'] : id === 'about' ? contactKeys(a) : []);
  const unchecked = () => pageKeys().filter(key => confirmed.current[key] !== a[key].trim());
  const move = (next: number) => { setStep(next); setBreakdown(false); setErrors({}); setToast(''); setLastPick(null); setCheck(null); window.scrollTo(0, 0); };
  const advance = async () => {
    if (id === 'intro') {
      // Only now, with a confirmed email, is a new couple created on the server.
      setSending(true);
      const started = await begin().finally(() => setSending(false));
      if (!started) { say(t('We could not start your plan. Please check your connection and try again.', 'Euer Plan konnte nicht gestartet werden. Bitte prüft eure Verbindung und versucht es noch einmal.')); return; }
    }
    move(step + 1);
  };
  const complete = async () => {
    if (sending) return;
    setSending(true);
    try {
      const done = await finish();
      if (done === 'view') { say(t('Preview, nothing is saved', 'Vorschau, es wird nichts gespeichert')); return; }
      // The confirmation page only ever follows the server's confirmation; on an error every answer stays as it is.
      if (!done) { say(t('Your plan could not be sent yet. Your answers are kept, please try again.', 'Euer Plan konnte noch nicht gesendet werden. Eure Antworten bleiben erhalten, bitte versucht es noch einmal.')); return; }
      guideEvent('guide_finished');
      move(chapterIds.indexOf('sent'));
      glitter();
    } catch { say(t('Your plan could not be sent yet. Your answers are kept, please try again.', 'Euer Plan konnte noch nicht gesendet werden. Eure Antworten bleiben erhalten, bitte versucht es noch einmal.')); }
    finally { setSending(false); }
  };
  const go = (direction: 1 | -1) => {
    if (sending) return;
    if (direction === -1) { move(Math.max(0, step - 1)); return; }
    if (missing.length) {
      say(id === 'intro' ? t('Please add your email', 'Bitte tragt eure E-Mail ein') : id === 'about' ? t('Please check the marked fields', 'Bitte prüft die markierten Felder') : tr(UI.pick, lang));
      if (id === 'intro' || id === 'about') setErrors(Object.fromEntries([
        ...(id === 'about' ? [['names', a.names.trim() ? '' : ' '], ['date', a.date ? '' : ' ']] : []),
        ...pageKeys().map(key => [key, problemText(contactProblem(a, key), lang)]),
      ].filter(([, message]) => message)));
      return;
    }
    // asks once per typed contact
    if ((id === 'intro' || id === 'about') && unchecked().length) { setToast(''); setCheck(unchecked()); return; }
    if (id === 'plan') { void complete(); return; }
    void advance();
  };
  const accept = async () => {
    if (sending) return;
    if (!a.names.trim() || !contactValue(a)) { setOfferError(t('Please add your names and WhatsApp or email.', 'Bitte ergänzt eure Namen und WhatsApp oder E-Mail.')); return; }
    setSending(true); setOfferError('');
    try {
      const result = await acceptOffer();
      if (result === true) guideEvent('guide_offer_accepted');
      else setOfferError(result === 'view' ? t('Preview, nothing is saved', 'Vorschau, es wird nichts gespeichert')
        : result === 'offer_expired' ? t('This offer has expired. Please write to us and we will send you a new one.', 'Dieses Angebot ist abgelaufen. Schreibt uns bitte, dann schicken wir euch ein neues.')
        : result === 'offer_details' ? t('Please add your names and WhatsApp or email.', 'Bitte ergänzt eure Namen und WhatsApp oder E-Mail.')
        : result === 'offer_unavailable' ? t('This offer is no longer available. Please write to us.', 'Dieses Angebot ist nicht mehr verfügbar. Schreibt uns bitte.')
        : t('Could not send. Please try again.', 'Senden fehlgeschlagen. Bitte erneut versuchen.'));
    } finally { setSending(false); }
  };

  const fonts = <Helmet><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;1,400&family=Inter:wght@300;400;500&display=swap" /><meta name="twitter:card" content="summary" /></Helmet>;
  if (!ready) return <div className="film-guide-page fg-public">{fonts}<main className="page-msg"><p role="status">{t('Loading your guide…', 'Euer Guide lädt…')}</p></main></div>;
  if (loadError) return <div className="film-guide-page fg-public">{fonts}<main className="page-msg"><h1>{t('Your personal guide could not be loaded.', 'Euer persönlicher Guide konnte nicht geladen werden.')}</h1><p role="alert" className="lead">{t('Please ask Hugo + Nanny to check your link. Your saved names, currency and discount have not been changed.', 'Bitte fragt Hugo + Nanny, euren Link zu prüfen. Eure gespeicherten Namen, Währung und Rabatt wurden nicht geändert.')}</p><button type="button" className="btn ghost" onClick={() => window.location.reload()}>{t('Try again', 'Erneut versuchen')}</button></main></div>;

  const fieldState = { errors, marked: check ?? [], onText };
  const labels = contactLabels(a, lang);
  const hkdNote = showPrices && currency === 'HKD' ? t(`Indicative HKD conversion, final quote in EUR. 1 EUR = ${exchange.rate} HKD · ${exchange.date}`, `Unverbindliche HKD-Umrechnung, finales Angebot in EUR. 1 EUR = ${exchange.rate} HKD · ${exchange.date}`) : undefined;
  const showEstimate = showPrices && step >= recStep && id !== 'plan';
  const offerContact = a.contactVia === 'email' ? a.email : a.wa1 || a.email;
  return <div className={`film-guide-page fg-public${id === 'sent' && !offerView ? ' done' : ''}`} ref={root}>
    {fonts}
    <SEO title="Film Guide | hugo + nanny" description="Explore your wedding film with Hugo + Nanny, one page at a time." path="/film-guide" />
    <header className="top"><div className="top-inner">
      <Link className="wordmark" to="/">hugo + nanny</Link>
      <div className="top-step label">{offerView ? '' : n ? `${String(n).padStart(2, '0')} / 08 · ${tr(chapter.label, lang)}` : ''}</div>
      {offer && fullGuide && <button type="button" className="offer-back" onClick={() => { setFullGuide(false); window.scrollTo({ top: 0 }); }}>← {t('Back to your offer', 'Zurück zu eurem Angebot')}</button>}
      <div className="lang">{(['de', 'en'] as const).map(language => <button type="button" key={language} className={language === lang ? 'on' : ''} aria-pressed={language === lang} onClick={() => { touch(); setLang(language); }}>{language.toUpperCase()}</button>)}</div>
    </div><div className="progress"><i style={{ width: `${offerView ? 0 : step / (CH.length - 1) * 100}%` }} /></div>
      {viewOnly && <p className="view-note" role="note">{t('Preview, nothing is saved', 'Vorschau, es wird nichts gespeichert')}</p>}
    </header>
    {offerView && offer ? <main className="stage offer-stage"><FilmGuideOffer offer={offer} lang={lang} names={a.names} date={a.date} place={a.place} contact={offerContact} needsDetails={!a.names.trim() || !contactValue(a) || needsDetails.current} sent={offerAccepted} sending={sending} error={offerError} whatsapp={settings.whatsapp}
      onNames={value => { needsDetails.current = true; onText('names', value); }}
      onContact={value => { needsDetails.current = true; update(current => value.includes('@') ? { ...current, email: value, contactVia: 'email' } : { ...current, wa1: value, contactVia: 'whatsapp' }); }}
      onAccept={() => void accept()} onFullGuide={() => { setFullGuide(true); window.scrollTo({ top: 0 }); }} /></main> : <>
      <main className="stage"><section className="chapter" id={`screen-${id}`}>
        <div className="copy" key={id}>
          {id === 'rec' ? <RecCopy ctx={ctx} /> : id === 'plan' ? <PlanCopy ctx={ctx} /> : id === 'sent' ? <SentCopy lang={lang} />
            : chapter.h1 ? <h1><GuideRichText text={tr(chapter.title, lang)} /></h1> : <h2><GuideRichText text={tr(chapter.title, lang)} /></h2>}
          {(chapter.lead || []).map((paragraph, index) => <p className="lead" key={index}><GuideRichText text={tr(paragraph, lang)} /></p>)}
          {chapter.names && <IntroFields ctx={ctx} state={fieldState} resume={!token && !viewOnly ? ownPlan : null} />}
          {(chapter.qs || []).map(q => <GuideQuestion key={q.key} q={q} ctx={ctx} onPick={onPick} onText={onText} onHours={dir => update(current => stepExtraHours(current, dir))} onPhoto={dir => update(current => stepPhotoDays(current, dir))} onCount={(key, dir) => update(current => stepExtraCount(current, key, dir))} />)}
          {chapter.hint && <p className={`hint${a.extras.includes('speeches') && a.crew !== 'two' ? ' show' : ''}`}>{tr(chapter.hint, lang)}</p>}
          {chapter.form && <AboutForm ctx={ctx} state={fieldState} onVia={via => update(current => ({ ...current, contactVia: via }))} />}
        </div>
        {chapter.panel && <div className="panel" key={`panel-${id}`}><div className="panel-in">
          {id === 'rec' ? <RecPanel ctx={ctx} onChoose={(days, crew) => update(current => chooseCoverage(current, days, crew))} onHours={dir => update(current => stepExtraHours(current, dir))} onNote={value => onText('daysNote', value)} />
            : id === 'plan' ? <><PlanPanel ctx={ctx} note={hkdNote} />{showPrices && <CurrencySwitch currency={currency} onChange={setCurrency} lang={lang} />}</> : <SentPanel lang={lang} />}
        </div></div>}
        {shown && <FilmGuidePlayer key="player" active={showVideo} src={shown.src} start={shown.start} end={shown.end} hold={Boolean(clip?.hold)} holdLabel={t('Choose one to watch it', 'Wählt eins aus und seht es euch an')}
          caption={clip?.option ? tr(findOpt(clip.option[0], clip.option[1])?.t, lang) : ''} whole={big} lang={lang}
          page={id} still={id === 'style' ? lookStart.url : undefined} preloaded={look.ready[shown.src]} waiting={id === 'style' && look.waiting} onPlaying={look.onPlaying} fallback={shown.fallback} silent={Boolean(clip?.silent)} />}
      </section></main>
      <Breakdown ctx={ctx} open={breakdown && showEstimate} currency={currency} onCurrency={setCurrency} note={hkdNote} />
      <nav className="dock"><div className="dock-inner">
        <button type="button" className="back" hidden={step === 0} onClick={() => go(-1)}>← <span>{tr(UI.back, lang)}</span></button>
        {showEstimate ? <div className="est" aria-live="polite" aria-atomic="true">
          <button type="button" className="est-open" aria-expanded={breakdown} aria-controls="fg-breakdown" onClick={() => { if (!breakdown) guideEvent('guide_breakdown_open'); setBreakdown(value => !value); }}>
            <span className="label">{tr(UI.estimate, lang)}</span>
            <span className="num"><Amount ctx={ctx} /><small>{tr(UI.net, lang)}</small></span>
            {off > 0 && <Saving ctx={ctx} />}
          </button>
          <CurrencySwitch currency={currency} onChange={setCurrency} lang={lang} />
        </div> : showPrices && a.discount > 0 && id !== 'plan' ? <div className="est est-quiet"><span className="label">{t('Your discount', 'Euer Rabatt')}</span><span className="save">{a.discount}%</span></div>
          : <div className="est" hidden />}
        <button type="button" className={`btn${missing.length ? ' off' : ''}`} disabled={sending} title={missing.length && id !== 'intro' ? tr(UI.pick, lang) : undefined} onClick={() => go(1)}>
          {step === 0 ? tr(UI.begin, lang) : id === 'about' ? tr(UI.toPlan, lang) : id === 'plan' ? tr(UI.send, lang) : tr(UI.next, lang)}</button>
      </div></nav>
    </>}
    <div className={`toast${toast ? ' show' : ''}`} role="status">{toast}</div>
    {check && <CheckModal lang={lang} items={check.map(key => ({ label: labels[key], value: a[key].trim() }))}
      onYes={() => { for (const key of pageKeys()) confirmed.current[key] = a[key].trim(); setCheck(null); if (id === 'plan') void complete(); else void advance(); }}
      onChange={() => { const first = check[0]; setCheck(null); requestAnimationFrame(() => document.getElementById(`fg-${first}`)?.focus()); }}
      onClose={() => setCheck(null)} />}
  </div>;
}
