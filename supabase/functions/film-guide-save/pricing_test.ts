import { serverEstimate } from './pricing.ts';
function equal(a:unknown,b:unknown){if(a!==b)throw new Error(`Expected ${b}, got ${a}`);}
Deno.test('server prices all six combinations identically to the guide',()=>{for(const [days,crew,total] of [['one','one',5050],['one','two',9100],['two','one',6100],['two','two',10350],['three','one',8050],['three','two',12900]])equal(serverEstimate({guide_version:2,days,crew},{}),total);});
Deno.test('server includes statements with two cameras, photographs by film days, and one social item',()=>{equal(serverEstimate({guide_version:2,days:'two',crew:'two',moments:['story'],extras:['photo','social'],socialCount:3},{}),15600);equal(serverEstimate({guide_version:2,days:'one',crew:'one',moments:['story']},{}),5500);});
Deno.test('published no-version answers keep their legacy voice and social-count prices',()=>equal(serverEstimate({days:'two',crew:'two',voices:['interviews'],extras:['social'],socialCount:3},{}),11550));
Deno.test('server preserves discounts and ignores legacy shoot length surcharges',()=>equal(serverEstimate({guide_version:2,days:'two',crew:'two',shootLen:'h2',discount:20},{prices:{shootLen:{h2:400}}}),8300));
