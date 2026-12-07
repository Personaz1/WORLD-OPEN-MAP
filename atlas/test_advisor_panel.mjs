import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createBriefing,ADVISORS} from './advisor-panel.mjs';
import {decodePopulationReference} from './population-reference.mjs';
import {decodeRealGdpReference} from './real-gdp-reference.mjs';
import {decodeEmberYearly} from './ember-yearly.mjs';
import {decodeTrade} from './wdi-trade.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
const read=async p=>JSON.parse(await readFile(new URL(p,import.meta.url)));
const boundaries=normalizeLegacyBoundaries(await read('../data/ne110.countries.json'));
const catalogs={population:decodePopulationReference(await read('./samples/population-reference.json')),realGdp:decodeRealGdpReference(await read('./samples/real-gdp-reference.json')),electricity:decodeEmberYearly(await read('./samples/ember-yearly.json')),trade:decodeTrade(await read('./samples/wdi-trade.json'))};
const selected=boundaries.find(f=>f.properties.iso3==='ESP').properties;
const brief=createBriefing(),base={boundaries,catalogs,selected,year:2025,role:'chief'};
test('chief briefing draws exact real values with provenance',()=>{
 const r=brief(base);assert.equal(r.cards.length,4);assert.equal(r.cards[0].value,49355143);
 assert.equal(r.cards[0].kind,'Publisher estimate');assert.equal(r.cards[1].value,1468952188359.05);
 assert.equal(r.cards[2].value,288.315);assert.ok(r.cards.every(c=>c.provenance));
 assert.equal(r.cards[3].kind,'Derived difference');
});
test('calendar, territory and roles follow current map context',()=>{
 assert.equal(brief({...base,year:1960,role:'energy'}).cards[0].value,null);
 assert.equal(brief({...base,year:1960,role:'population'}).cards[0].value,30455000);
 const other=boundaries.find(f=>f.properties.iso3==='IND').properties;
 assert.equal(brief({...base,selected:other,role:'population'}).cards[0].value,1463865525);
 assert.equal(Object.keys(ADVISORS).length,7);
});
test('missing catalog and unselected or detached geometry stay missing',()=>{
 assert.equal(brief({...base,catalogs:{}}).cards[0].status,'source_unavailable');
 assert.equal(brief({...base,selected:null}),null);
 assert.equal(brief({...base,selected:{...selected}}),null);
 assert.equal(brief({...base,role:'compute'}).cards.length,0);
 assert.ok(brief({...base,role:'compute'}).gap);
});
test('held geometry never promoted',()=>{
 const held={iso3:'FRA',name:'Held fixture'};
 const r=brief({...base,boundaries:[{properties:held}],selected:held,role:'population'});
 assert.equal(r.cards[0].value,null);assert.equal(r.cards[0].status,'research_hold');
});
