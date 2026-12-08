import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {loadCarrierEnergy,decodeCarrierEnergy,carrierAccount,carrierSubstitution,attachCarrierEnergy} from './carrier-energy.mjs';
import {loadSectorEnergy,attachSectorEnergy} from './sector-energy.mjs';
import {normalizeLegacyBoundaries} from './globe-geo.mjs';
import {buildWorldTopology,buildWorldState} from './connected-world.mjs';
import {composeWorldLayers} from './world-layers.mjs';
const fetcher=async url=>new Response(await readFile(url));
const c=await loadCarrierEnergy(fetcher),s=await loadSectorEnergy(fetcher);
const a=carrierAccount(c,'ES',2023);
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-8,x+' != '+y);
test('publisher energy balance retains all stages and statistical difference',()=>{
 assert.equal(c.counts.numeric,99960);assert.equal(c.counts.flag_m,8505);assert.equal(c.areas.size,28);
 near(a.primaryResidual,0);near(a.netSupply,1307.0982441666667);near(a.transformationDifference,233.3100411111111);
 near(a.finalResidual,-4.25981083333329);near(a.flows.FC_E.value,906.0170075);
 assert.equal(a.sectors.FC_E.N900H.status,'source_flag_m');
 assert.equal(a.sectors.FC_E.N900H.value,null);
 assert.equal(a.sectors.FC_E.H8000.status,'published_zero_ambiguous');
 assert.equal(a.sectors.FC_E.H8000.value,0);
 assert.equal(carrierAccount(c,'ES',2025),null);assert.equal(carrierAccount(c,'US',2023),null);
});
test('cross-archive check: same source totals and electric subsets, exact units',()=>{
 let compared=0;
 for(const [code,area] of c.areas)for(let y=1990;y<=2024;y++){
  const r=carrierAccount(c,code,y);const ix=y-1990;
  Object.values(r.sectors).forEach((mix,j)=>{near(mix.TOTAL.rawTJ,s.areas.get(code).total[ix][j]);assert.ok(Math.abs(mix.E7000.value-s.areas.get(code).electricity[ix][j]/1000)<.0000013);compared++;});
 }
 assert.equal(compared,7840);
});
test('equal-energy hypothetical substitution preserves sector total and baseline',()=>{
 const orig=JSON.stringify(a),r=carrierSubstitution(a,'FC_TRA_E',10);
 near(r.transfer,34.38742858333333);near(r.oilAfter,309.48685725);near(r.electricAfter,38.702088583333335);
 near(r.oilAfter+r.electricAfter,r.oilBefore+r.electricBefore);
 assert.equal(JSON.stringify(a),orig);
 assert.throws(()=>carrierSubstitution(a,'FC_E',10));
 const broken={...a,sectors:{...a.sectors,FC_TRA_E:{...a.sectors.FC_TRA_E,E7000:{value:0,status:'published_zero_ambiguous'}}}};
 assert.equal(carrierSubstitution(broken,'FC_TRA_E',10),null);
});
test('same world identity and independent presentation',async()=>{
 const b=normalizeLegacyBoundaries(JSON.parse(await readFile(new URL('../data/ne110.countries.json',import.meta.url))));
 const w=attachCarrierEnergy(attachSectorEnergy(buildWorldState(buildWorldTopology(b),{year:2023}),s),c);
 const id=w.topology.byCode.get('ESP'),r=composeWorldLayers(w,{metrics:['oilFinal','gasFinal','primaryEnergy'],selectedId:id});
 near(w.territories.get(id).carrierEnergy.sectors.FC_E.O4000XBIO.value,431.9168005555556);
 assert.equal(r.symbols.filter(s=>s.territory===id).length,3);
 assert.equal(w.territories.get(w.topology.byCode.get('USA')).carrierEnergy,null);
});
test('changed source and schema rejected',async()=>{
 await assert.rejects(loadCarrierEnergy(async u=>{const b=await readFile(u);b[0]=0;return new Response(b);}),/checksum/);
 const raw=JSON.parse(await readFile(new URL('./samples/carrier-energy.json',import.meta.url)));raw.areas[0].sectors[0][0]=-1;assert.throws(()=>decodeCarrierEnergy(raw),/Invalid energy value/);
});
