import type { Chapter, GuideAnswers } from './logic';

// Wording taken word for word from the approved preview. *italic* and **bold** are the only markers, "\n" is a line break.
export type L = { en: string; de: string };
export interface Opt { id: string; t: L; d?: L }
export interface Question {
  key: string; opts?: Opt[]; multi?: boolean; chips?: boolean; plain?: boolean; compact?: boolean; tell?: boolean; optional?: boolean;
  note?: boolean; line?: boolean; time?: boolean; photo?: boolean; counts?: boolean; label?: L; hint?: L | false; ph?: L; showIf?: (a: GuideAnswers) => boolean;
}
export interface ChapterDef { id: Chapter; label: L; h1?: boolean; names?: boolean; form?: boolean; panel?: boolean; title?: L; lead?: L[]; qs?: Question[]; hint?: L }

export const UI = {
  back: { en: 'Back', de: 'Zurück' },
  next: { en: 'Continue', de: 'Weiter' },
  begin: { en: "Let's begin", de: 'Los geht’s' },
  toPlan: { en: 'See our plan', de: 'Unser Plan' },
  estimate: { en: 'Your estimate', de: 'Eure Schätzung' },
  included: { en: 'included', de: 'inklusive' },
  withThree: { en: 'included with 3 days', de: 'inkl. bei 3 Tagen' },
  net: { en: 'net', de: 'netto' },
  send: { en: 'Send our plan', de: 'Plan abschicken' },
  multi: { en: 'Pick as many as you like', de: 'Mehrere Antworten möglich' },
  pick: { en: 'Pick at least one option to continue', de: 'Wählt mindestens eine Option, um weiterzugehen' },
} satisfies Record<string, L>;

export const LABELS: Record<'days' | 'crew', Record<string, L>> = {
  days: { one: { en: 'One day', de: 'Ein Tag' }, two: { en: 'Two days', de: 'Zwei Tage' }, three: { en: 'Three days', de: 'Drei Tage' } },
  crew: { one: { en: 'One cinematographer', de: 'Eine Kamera' }, two: { en: 'Two cinematographers', de: 'Zwei Kameras' } },
};

export const CH: ChapterDef[] = [
  { id: 'intro', h1: true, names: true,
    label: { en: 'The film guide', de: 'Der Film-Guide' },
    title: { en: 'Your wedding film.\n*Explained in five minutes.*', de: 'Euer Hochzeitsfilm.\n*In fünf Minuten erklärt.*' },
    lead: [
      { en: 'See what we do, how it feels and what really matters. Just pick what feels right.', de: 'Seht, was wir machen, wie es sich anfühlt und worauf es ankommt. Wählt einfach, was sich richtig anfühlt.' },
      { en: 'Once you have your film plan and a clear estimate, let’s find a date to share some time and see how we can fine-tune it together.', de: 'Sobald ihr euren Filmplan und eine klare Schätzung habt, finden wir einen Termin, nehmen uns Zeit füreinander und verfeinern alles gemeinsam.' },
    ] },
  { id: 'you', label: { en: 'You two', de: 'Ihr zwei' },
    title: { en: 'First, *you two.*', de: 'Erst mal *ihr zwei.*' },
    lead: [{ en: 'What do you want to feel when you watch your film in 20 years?', de: 'Was wollt ihr fühlen, wenn ihr euren Film in 20 Jahren anschaut?' }],
    qs: [
      { key: 'feel', multi: true, chips: true, label: { en: 'Pick as many as you like', de: 'Mehrere Antworten möglich' }, hint: false, opts: [
        { id: 'warm', t: { en: 'Warmth', de: 'Wärme' } },
        { id: 'joy', t: { en: 'Pure joy', de: 'Pure Freude' } },
        { id: 'moved', t: { en: 'Moved to tears', de: 'Zu Tränen gerührt' } },
        { id: 'calm', t: { en: 'Calm', de: 'Ruhe' } },
        { id: 'wild', t: { en: 'The wild party', de: 'Die wilde Party' } },
        { id: 'other', t: { en: 'Something else', de: 'Etwas anderes' } },
      ] },
      { key: 'feelNote', note: true, optional: true, showIf: a => a.feel.includes('other'),
        label: { en: 'Tell us in your own words', de: 'Erzählt es uns in euren Worten' }, ph: { en: 'e.g. like that summer in Lisbon', de: 'z. B. wie damals der Sommer in Lissabon' } },
      { key: 'people', note: true, optional: true,
        label: { en: 'Who has to be in this film, and why? (optional)', de: 'Wer muss in diesen Film, und warum? (optional)' }, ph: { en: 'e.g. Grandma Inge, who taught Mira to dance', de: 'z. B. Oma Inge, die Mira das Tanzen beigebracht hat' } },
      { key: 'nervous', multi: true, chips: true, hint: false, optional: true, label: { en: 'What makes you nervous about being filmed? (optional)', de: 'Was macht euch vor der Kamera nervös? (optional)' }, opts: [
        { id: 'posing', t: { en: 'Posing', de: 'Posieren' } },
        { id: 'watched', t: { en: 'Being watched', de: 'Alle schauen zu' } },
        { id: 'speaking', t: { en: 'Speaking', de: 'Sprechen' } },
        { id: 'looks', t: { en: 'How we look', de: 'Wie wir aussehen' } },
        { id: 'none', t: { en: 'Nothing at all', de: 'Gar nichts' } },
        { id: 'other', t: { en: 'Something else', de: 'Etwas anderes' } },
      ] },
      { key: 'nervousNote', note: true, optional: true, showIf: a => a.nervous.includes('other'),
        label: { en: 'What is it?', de: 'Was ist es?' }, ph: { en: 'e.g. crying in front of everyone', de: 'z. B. vor allen zu weinen' } },
      { key: 'calmLine', line: true, optional: true, showIf: a => a.nervous.some(x => x !== 'none'),
        label: { en: 'Good to know. We’ll plan around it.', de: 'Gut zu wissen. Darauf nehmen wir Rücksicht.' } },
    ] },
  { id: 'style', label: { en: 'The look', de: 'Der Look' },
    title: { en: 'How should your film *look?*', de: 'Wie soll euer Film *aussehen?*' },
    lead: [{ en: 'We never stage your day. But how we hold the camera changes how it feels.', de: 'Wir stellen an eurem Tag nichts nach. Aber wie wir die Kamera führen, verändert das Gefühl.' }],
    qs: [{ key: 'style', opts: [
      { id: 'natural', t: { en: 'Close and lively', de: 'Nah und lebendig' }, d: { en: 'The camera is in our hands and moves with you. It feels like being there again.', de: 'Die Kamera ist in unserer Hand und bewegt sich mit euch. Als wärt ihr wieder mittendrin.' } },
      { id: 'composed', t: { en: 'Calm and elegant', de: 'Ruhig und elegant' }, d: { en: 'The camera stands still on a tripod or glides slowly. It feels like cinema.', de: 'Die Kamera steht still auf dem Stativ oder gleitet langsam. Es fühlt sich an wie Kino.' } },
      { id: 'mix', t: { en: 'A mix of both', de: 'Eine Mischung aus beidem' }, d: { en: 'Calm for the ceremony, lively for the party. Most couples choose this.', de: 'Ruhig bei der Trauung, lebendig bei der Party. Die meisten Paare wählen das.' } },
    ] }] },
  { id: 'moments', label: { en: 'Your moments', de: 'Eure Momente' },
    title: { en: 'What would you *hate to miss?*', de: 'Was dürfen wir *nicht verpassen?*' },
    lead: [{ en: 'Your wedding day is always covered. What else matters to you?', de: 'Euer Hochzeitstag ist immer dabei. Was ist euch noch wichtig?' }],
    qs: [{ key: 'moments', multi: true, optional: true, hint: { en: 'Pick any, or just continue', de: 'Mehrere möglich, oder einfach weiter' }, opts: [
      { id: 'both', t: { en: 'Both of you getting ready', de: 'Ihr beide beim Getting Ready' }, d: { en: 'You in one room, your partner in another. We film both.', de: 'Du in einem Zimmer, dein Lieblingsmensch im anderen. Wir filmen beide.' } },
      { id: 'story', t: { en: 'Friends and family', de: 'Freunde und Familie' }, d: { en: 'Your favourite people tell your story.', de: 'Lieblingsmenschen erzählen von euch.' } },
      { id: 'details', t: { en: 'Place and details', de: 'Ort und Details' }, d: { en: 'The setting, decoration and flowers.', de: 'Umgebung, Deko und Blumen.' } },
      { id: 'around', t: { en: 'Day before or after', de: 'Tag davor oder danach' }, d: { en: 'Welcome evening, or brunch.', de: 'Welcome-Abend oder Brunch.' } },
    ] }] },
  { id: 'rec', panel: true, label: { en: 'Your coverage', de: 'Eure Begleitung' } },
  { id: 'shoot', label: { en: 'Couple shoot', de: 'Paarshooting' },
    title: { en: 'The couple *shoot.*', de: 'Das *Paarshooting.*' },
    lead: [{ en: 'Your most intimate images come from here. After twenty minutes you forget the camera, so we plan **at least one hour**.', de: 'Hier entstehen eure intimsten Bilder. Nach zwanzig Minuten vergesst ihr die Kamera, deshalb planen wir **mindestens eine Stunde**.' }],
    qs: [
      { key: 'shootLen', chips: true, plain: true, label: { en: 'How long?', de: 'Wie lange?' }, opts: [
        { id: 'h1', t: { en: '1 hour', de: '1 Std.' } },
        { id: 'h15', t: { en: '1.5 hours', de: '1,5 Std.' } },
        { id: 'h2', t: { en: '2 hours', de: '2 Std.' } },
      ] },
      { key: 'shootTime', time: true, optional: true },
      { key: 'shootWhen', chips: true, tell: true, label: { en: 'When?', de: 'Wann?' }, opts: [
        { id: 'golden', t: { en: 'Golden hour', de: 'Goldene Stunde' }, d: { en: 'On the day, in the softest light, usually during dinner.', de: 'Am Hochzeitstag, im weichsten Licht, meist beim Dinner.' } },
        { id: 'firstlook', t: { en: 'First look', de: 'First Look' }, d: { en: 'You see each other alone, before the ceremony.', de: 'Ihr seht euch allein, noch vor der Trauung.' } },
        { id: 'both', t: { en: 'Golden hour + first look', de: 'Goldene Stunde + First Look' }, d: { en: 'Your time, split across the two.', de: 'Eure Zeit, auf beides verteilt.' } },
        { id: 'daybefore', t: { en: 'The day before', de: 'Am Vortag' }, d: { en: 'Golden hour, no wedding-day schedule.', de: 'Goldene Stunde, ohne Zeitplan.' } },
        { id: 'dayafter', t: { en: 'A separate day', de: 'Ein eigener Tag' }, d: { en: 'On top of your hours. No guests waiting.', de: 'Zusätzlich zu euren Stunden. Keine wartenden Gäste.' } },
      ] },
    ] },
  { id: 'extras', label: { en: 'Extras', de: 'Extras' },
    title: { en: 'Something *extra?*', de: 'Noch etwas *dazu?*' },
    lead: [{ en: 'Your 7-10 minute highlight film is already included. Pick any, or just continue.', de: 'Euer Highlight-Film (7-10 Minuten) ist schon enthalten. Wählt etwas dazu oder geht einfach weiter.' }],
    qs: [
      { key: 'extras', multi: true, optional: true, hint: false, compact: true, opts: [
        { id: 'feature', t: { en: 'Documentary edit, 30 min', de: 'Doku-Edit, 30 Min.' }, d: { en: 'Your whole day as it happened, with the real voices.', de: 'Euer ganzer Tag, wie er war, mit den echten Stimmen.' } },
        { id: 'speeches', t: { en: 'Full speeches film', de: 'Kompletter Reden-Film' }, d: { en: 'Every speech, uncut.', de: 'Jede Rede, ungeschnitten.' } },
        { id: 'ceremony', t: { en: 'Full ceremony film', de: 'Komplette Trauung' }, d: { en: 'Your ceremony, uncut.', de: 'Eure Trauung, ungeschnitten.' } },
        { id: 'social', t: { en: 'Social shorts', de: 'Social Shorts' }, d: { en: 'Vertical reels, ready to post.', de: 'Vertikale Reels, fertig zum Posten.' } },
        { id: 'letters', t: { en: 'Letters to each other', de: 'Briefe aneinander' }, d: { en: 'You first hear them in the film.', de: 'Ihr hört sie zum ersten Mal im Film.' } },
        { id: 'super8', t: { en: 'Super 8', de: 'Super 8' }, d: { en: 'A short film on real analogue film.', de: 'Ein kurzer Film, echt analog gedreht.' } },
        { id: 'vhs', t: { en: 'VHS nostalgia film', de: 'VHS-Nostalgiefilm' }, d: { en: 'The party, like your parents’ video.', de: 'Die Party, wie im Video eurer Eltern.' } },
        { id: 'photo', t: { en: 'Photography too', de: 'Auch Fotografie' }, d: { en: 'Someone from our team, same eye.', de: 'Jemand aus unserem Team, gleicher Blick.' } },
        { id: 'content', t: { en: 'Content creation', de: 'Content Creation' }, d: { en: 'A young creator with an iPhone, fluent in TikTok and Instagram.', de: 'Junge Creator mit iPhone, zu Hause auf TikTok und Instagram.' } },
      ] },
      { key: 'counts', counts: true, optional: true },
    ],
    hint: { en: 'With one cinematographer, speeches are filmed from one angle only.', de: 'Mit einer Kamera werden Reden nur aus einer Perspektive gefilmt.' } },
  { id: 'about', form: true, label: { en: 'About you', de: 'Über euch' },
    title: { en: 'Tell us *about you.*', de: 'Erzählt uns *von euch.*' } },
  { id: 'plan', panel: true, label: { en: 'Your film plan', de: 'Euer Filmplan' } },
  { id: 'sent', panel: true, label: { en: '', de: '' } },
];

export const WHY: Record<string, L> = {
  both: { en: '**Getting ready:** one cinematographer with each of you.', de: '**Getting Ready:** bei jedem von euch ist eine Kamera.' },
  story: { en: '**Friends and family:** one films them, the other stays with you.', de: '**Freunde und Familie:** eine Kamera filmt sie, die andere bleibt bei euch.' },
  around: { en: '**Day before or after:** 4 extra hours of filming.', de: '**Tag davor oder danach:** 4 Stunden mehr Drehzeit.' },
};
export const LOSS: Record<string, L> = {
  both: { en: 'While you both get ready, we can only film one of you.', de: 'Beim Getting Ready können wir nur bei einem von euch filmen.' },
  story: { en: 'While we film your friends and family, nobody is filming the two of you.', de: 'Während wir Freunde und Familie filmen, filmt euch beide niemand.' },
  around: { en: 'We’re not there the day before or after.', de: 'Am Tag davor oder danach sind wir nicht dabei.' },
};
export const CREW_LINE: Record<string, L> = {
  one: { en: '**One cinematographer:** in one place at a time.', de: '**Eine Kamera:** immer nur an einem Ort.' },
  two: { en: '**Two cinematographers:** one films the speech, the other films your faces.', de: '**Zwei Kameras:** eine filmt die Rede, die andere eure Gesichter.' },
};
export const DAYS_LINE: Record<string, L> = {
  one: { en: '**One day:** from getting ready to the dance floor.', de: '**Ein Tag:** vom Getting Ready bis zur Tanzfläche.' },
  two: { en: '**Two days:** 4 more hours, and everyone gets used to us.', de: '**Zwei Tage:** 4 Stunden mehr, und alle gewöhnen sich an uns.' },
  three: { en: '**Three days:** the day before and after, plus the documentary edit (30 min) and social shorts.', de: '**Drei Tage:** Vortag und Tag danach, dazu Doku-Edit (30 Min.) und Social Shorts.' },
};
export const SENT_STEPS: L[] = [
  { en: '**30 minutes together:** we get to know each other and fine-tune your plan.', de: '**30 Minuten zusammen:** wir lernen uns kennen und verfeinern euren Plan.' },
  { en: '**Your final quote:** with contract and deposit, your date is reserved.', de: '**Euer finales Angebot:** mit Vertrag und Anzahlung ist euer Datum reserviert.' },
  { en: '**Planning in our app:** timeline, questions, references.', de: '**Planung in unserer App:** Zeitplan, Fragen, Referenzen.' },
  { en: '**Your film:** a sneak peek after 2 weeks, the full film after 6-10 weeks.', de: '**Euer Film:** Sneak Peek nach 2 Wochen, der ganze Film nach 6-10 Wochen.' },
];
export const GUESTS: [string, L][] = [['', { en: '-', de: '-' }], ['<40', { en: 'under 40', de: 'unter 40' }], ['40-80', { en: '40-80', de: '40-80' }], ['80-120', { en: '80-120', de: '80-120' }], ['120+', { en: '120+', de: '120+' }]];

export function findOpt(key: string, id: string): Opt | undefined {
  if (key === 'days' || key === 'crew') return LABELS[key][id] ? { id, t: LABELS[key][id] } : undefined;
  for (const chapter of CH) for (const q of chapter.qs || []) if (q.key === key && q.opts) { const o = q.opts.find(x => x.id === id); if (o) return o; }
  return undefined;
}
export const chapterDef = (id: Chapter) => CH.find(c => c.id === id)!;
