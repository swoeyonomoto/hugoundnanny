import { describe,it,expect } from 'vitest';
import { followUp, leadPatch, leadContacts, leadVersion, mergeSettings, restoreAnswers, restoreSessionAnswers, suggestLeadSlug } from './persistence';
import { initialAnswers } from './logic';
describe('Film Guide version and recovery',()=>{
  it('restores old details, choices, discount and currency',()=>{const a=restoreAnswers({names:'Mira + Jonas',wedding_date:'2027-05-20',location:'Invented venue',contact:'mira@example.com',contact_via:'email',furthest_step:6,answers:{days:'three',crew:'one',extraHours:2,style:'natural',shootLen:'h2',shootWhen:'golden',extras:['photo','social'],photoDays:2,voices:['interviews','letters'],speechesFilm:['yes'],discount:35,currency:'EUR',contentDays:1}});expect(a).toMatchObject({guide_version:2,names:'Mira + Jonas',date:'2027-05-20',place:'Invented venue',email:'mira@example.com',days:'three',crew:'one',custom:true,extraHours:2,style:'natural',discount:35,currency:'EUR',contentDays:1});expect(a.moments).toEqual(['story']);expect(a.extras).toContain('letters');expect(a.extras).toContain('speeches');});
  it.each([0,1,2,3])('restores older creator days %i without changing the source lead',contentDays=>{const lead={answers:{days:'three',contentDays,socialCount:5,extras:['social']},estimate_eur:12345};const original=JSON.stringify(lead);const a=restoreAnswers(lead);expect(a.contentDays).toBe(contentDays);expect(a.extras.includes('content')).toBe(contentDays>0);expect(a.socialCount).toBe(5);expect(JSON.stringify(lead)).toBe(original);expect(lead.estimate_eur).toBe(12345);});
  it('restores previous version-2 creator selections and reel counts',()=>{const a=restoreAnswers({answers:{guide_version:2,contentDays:2,socialCount:4,extras:['social']}});expect(a.extras).toContain('content');expect(a.contentDays).toBe(2);expect(a.socialCount).toBe(4);});
  it('restores legacy WhatsApp into the matching field',()=>expect(restoreAnswers({contact:'+491701234567',contact_via:'whatsapp'}).wa1).toBe('+491701234567'));
  it('never crashes on missing arrays or unknown choices',()=>expect(restoreAnswers({answers:{feel:null,extras:42,voices:null,days:'bad',crew:null,discount:'nope'}})).toMatchObject({days:'one',crew:'one',extras:[],feel:[],discount:0}));
  it('recovering a browser draft never overrides the admin discount/currency',()=>expect(restoreSessionAnswers({answers:{guide_version:2,discount:40,currency:'EUR'}},{answers:{guide_version:2,days:'three',discount:0,currency:'HKD'}})).toMatchObject({days:'three',discount:40,currency:'EUR'}));
  it('version2 progress stays bounded at 8',()=>{const p=leadPatch(initialAnswers,'en',8,11,{});expect(p.last_step).toBe('plan');expect(p.furthest_step).toBe(8);expect(p.answers.guide_version).toBe(2);});
  it('admin versions distinguish older progress from new',()=>{expect(leadVersion({answers:{},furthest_step:5})).toBe(1);expect(leadVersion({answers:{guide_version:2},furthest_step:5})).toBe(2);});
  it('follow-up catches an email-only couple stopped halfway',()=>expect(followUp({names:null,contact:null,sent_at:null,answers:{email:'mira@example.com'},updated_at:'2026-12-20T00:00:00Z'},Date.parse('2026-12-26T00:00:00Z'))).toBe(true));
  it('admin contacts stay separate, with fallback for earlier leads',()=>{expect(leadContacts({answers:{email:'mira@example.com',wa1:'+491701234567',wa2:'+491709876543'}})).toMatchObject({email:'mira@example.com',wa1:'+491701234567',wa2:'+491709876543',fallback:''});expect(leadContacts({contact:'old@example.com'}).fallback).toBe('old@example.com');});
  it('suggested names end in 6 random characters, never v01',()=>{expect(suggestLeadSlug('Mira + Jonas')).toMatch(/^mira_\+_jonas_[A-Za-z2-9]{6}$/);});
  it('stored settings fill defaults and drive prices',()=>expect(mergeSettings({prices:{photographer:{day:2700}}}).prices.photographer.day).toBe(2700));
});

import { clipVideoPath, sortClips, clipTitleKey } from './persistence';
it('a pasted Dropbox share link is saved in its direct form, other addresses stay',()=>{
  expect(clipVideoPath('https://www.dropbox.com/scl/fi/abc123/look.mp4?rlkey=k1&st=x&dl=0')).toBe('https://dl.dropboxusercontent.com/scl/fi/abc123/look.mp4?rlkey=k1&st=x');
  expect(clipVideoPath(' https://example.com/film.mp4 ')).toBe('https://example.com/film.mp4');
  expect(clipVideoPath('https://dl.dropboxusercontent.com/scl/fi/abc123/look.mp4?rlkey=k1')).toBe('https://dl.dropboxusercontent.com/scl/fi/abc123/look.mp4?rlkey=k1');
  expect(clipVideoPath('client-applications/clips/extras.vhs.mp4')).toBe('client-applications/clips/extras.vhs.mp4');
});
it('the clips tab lists the three look films first, titled like their options',()=>{
  expect(sortClips([{key:'chapter.how'},{key:'look.mix'},{key:'extras.vhs'},{key:'look.natural'},{key:'look.composed'}]).map(c=>c.key)).toEqual(['look.natural','look.composed','look.mix','chapter.how','extras.vhs']);
  expect(clipTitleKey('look.mix')).toEqual(['style','mix']);expect(clipTitleKey('extras.vhs')).toEqual(['extras','vhs']);
});
