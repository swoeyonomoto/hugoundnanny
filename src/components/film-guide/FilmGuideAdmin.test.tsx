import { render,screen,fireEvent,waitFor,cleanup } from '@testing-library/react';
import { afterEach,expect,it,vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
const mocks=vi.hoisted(()=>({update:vi.fn(),rows:[] as unknown[]}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{rpc:()=>Promise.resolve({data:true,error:null}),from:(table:string)=>{const q:any={select:()=>q,order:()=>q,range:()=>Promise.resolve({data:mocks.rows,error:null}),eq:()=>q,single:()=>Promise.resolve({data:{data:{}},error:null}),update:(p:unknown)=>{mocks.update(p);return q;},then:(yes:any)=>Promise.resolve({data:table==='film_guide_clips'?[]:[],error:null}).then(yes)};return q;}}}));
import FilmGuideAdmin from './FilmGuideAdmin';
afterEach(()=>{cleanup();vi.clearAllMocks();});
it('admin keeps legacy choices and saved estimates separate from v2 progress and contacts',async()=>{
 const base={wedding_date:'2027-06-18',source:'manual',lang:'en',contact:null,status:'in progress',sent_at:null,sent_via:null,updated_at:'2026-12-20T00:00:00Z',step_times:{},custom_offer:null};
 mocks.rows=[{...base,id:'sample1',names:'Mira + Jonas',token:'mira_+_jonas_k7Rw2x',answers:{guide_version:2,email:'mira@example.com',wa1:'+491701234567',wa2:'+491709876543'},furthest_step:4,estimate_eur:5050},{...base,id:'sample2',names:'Lena + Theo',token:'lena_+_theo_q8Tr3y',answers:{days:'two',crew:'one',voices:['letters'],extras:['social'],socialCount:3},furthest_step:5,estimate_eur:7777}];
 render(<MemoryRouter><FilmGuideAdmin/></MemoryRouter>);
 await waitFor(()=>expect(screen.getByText('4 / 8')).toBeInTheDocument());expect(screen.getByText('5 / 11')).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Follow up'}));expect(screen.getByRole('button',{name:'Mira + Jonas'})).toBeInTheDocument();
 fireEvent.click(screen.getByRole('button',{name:'Lena + Theo'}));await waitFor(()=>expect(screen.getByText('Earlier guide · saved choices, not recalculated.')).toBeInTheDocument());expect(screen.getByText('Social shorts × 3', {exact:true})).toBeInTheDocument();expect(screen.getByText('Last saved estimate: € 7,777')).toBeInTheDocument();
 const open=vi.spyOn(window,'open').mockImplementation(()=>null);fireEvent.click(screen.getByRole('button',{name:'Open couple link'}));expect(open).toHaveBeenCalledWith('https://hugo-nanny.de/film-guide/lena_+_theo_q8Tr3y?view=1','_blank','noopener,noreferrer');open.mockRestore();
});

it('admin v2 summary shows reel quantities, creator days and the unchanged saved estimate',async()=>{
 mocks.rows=[{id:'sample3',names:'Nora + Felix',token:'nora_+_felix_j7Tr2y',answers:{guide_version:2,days:'two',crew:'one',extras:['social','content'],socialCount:2,contentDays:1},furthest_step:6,estimate_eur:9999,lang:'en',status:'in progress',sent_at:null,updated_at:'2026-12-20T00:00:00Z',step_times:{},custom_offer:null}];
 render(<MemoryRouter><FilmGuideAdmin/></MemoryRouter>);
 fireEvent.click(await screen.findByRole('button',{name:'Nora + Felix'}));
 await waitFor(()=>expect(screen.getByText('Social shorts × 2, Content creation (1 day)',{exact:true})).toBeInTheDocument());
 expect(mocks.update).not.toHaveBeenCalled();expect(mocks.rows[0]).toMatchObject({estimate_eur:9999});
});
