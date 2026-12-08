// Annual accounting and scenario increments on the observed world snapshot.
// No dispatch, plant-level assumptions, inferred grid topology or causal GDP response.
import {conditionalDemandPerRealGdp} from './annual-state.mjs';
import {METRICS} from './ember-yearly.mjs';
const number=v=>typeof v==='number'&&Number.isFinite(v);
const nonnegative=v=>number(v)&&v>=0;
const value=v=>number(v)?v:null;
const ratio=(a,b,factor=1)=>nonnegative(a)&&number(b)&&b>0?a/b*factor:null;
const fuels=Object.freeze(METRICS.slice(3));
const lowCarbon=Object.freeze(['Nuclear','Hydro','Wind','Solar','Bioenergy','Other renewables']);
const fossil=Object.freeze(['Coal','Gas','Other fossil']);
const sumComplete=(mix,keys)=>keys.every(k=>nonnegative(mix?.[k]))?keys.reduce((s,k)=>s+mix[k],0):null;
export const ENERGY_MEANING=Object.freeze({
 id:'ember:annual-electricity-account',stage:'reviewed_observational',domain:'Energy metabolism',
 entity:'publisher economy / calendar year',question:'How does electricity supply relate to demand and economic activity?',
 story:'Generation and reported net imports form an annual electricity account. Demand, fuel mix, access and output describe different aspects of the energy system. Annual totals cannot establish continuous service or a physically feasible dispatch.',
 source:'https://ember-energy.org/data/yearly-electricity-data/',dependsOn:['population','realGdp','electricityAccess','industry','compute'],
 limits:'Reported demand is not final end-use consumption. No losses, storage or hourly adequacy inferred. Bilateral Eurostat reports have a different scope and must not be added to Ember net imports.',
 scenario:'Compare explicitly assumed additional annual electricity demand and wind/solar generation against the observed annual account, holding net imports fixed.'
});
export function electricityAccount(world,territory){
 const e=territory?.observations?.electricity;
 if(!e||e.year!==world.year||e.unit!=='TWh'||!nonnegative(e.value)||!nonnegative(e.demand))return null;
 const generation=e.value,demand=e.demand,netImports=value(e.netImports);
 const mix=Object.fromEntries(fuels.map(k=>[k,nonnegative(e.mix?.[k])?e.mix[k]:null]));
 const mixSum=sumComplete(mix,fuels),lowCarbonTWh=sumComplete(mix,lowCarbon),fossilTWh=sumComplete(mix,fossil);
 const balance=netImports===null?null:generation+netImports-demand;
 const incoming=[],outgoing=[];
 for(const edge of world.incident.get(territory.id)??[]){
  if(edge.kind!=='electricity'||edge.year!==world.year||edge.unit!=='GWh')continue;
  if(edge.target===territory.id)incoming.push(edge);else if(edge.source===territory.id)outgoing.push(edge);
 }
 // Each reporter is kept in its own column. No zero filling or netting the partial network.
 const perspective=(rows,k)=>rows.length&&rows.every(r=>nonnegative(r.measures[k]))?rows.reduce((s,r)=>s+r.measures[k],0)/1000:null;
 return {year:world.year,kind:'observed_annual_electricity_account',generation,demand,netImports,balance,mix,mixSum,
  mixDifference:mixSum===null?null:mixSum-generation,lowCarbonTWh,fossilTWh,lowCarbonShare:ratio(lowCarbonTWh,generation,100),
  capacityGW:nonnegative(e.capacityGW)?e.capacityGW:null,emissionsMtCO2e:nonnegative(e.emissionsMtCO2e)?e.emissionsMtCO2e:null,carbonIntensity:nonnegative(e.carbonIntensity)?e.carbonIntensity:null,
  generationPerPersonKWh:ratio(generation,territory.metrics?.population,1e9),demandPerPersonKWh:ratio(demand,territory.metrics?.population,1e9),
  demandPerRealGdp:conditionalDemandPerRealGdp(e,territory.observations?.realGdp,world.year),
  bilateral:{incoming:incoming.length,outgoing:outgoing.length,
   incomingExporter:perspective(incoming,'exporter'),incomingImporter:perspective(incoming,'importer'),
   outgoingExporter:perspective(outgoing,'exporter'),outgoingImporter:perspective(outgoing,'importer')},
  scope:ENERGY_MEANING.limits};
}
export function attachEnergyAccounts(world){
 for(const t of world.territories.values())t.energyAccount=electricityAccount(world,t);
 return world;
}
export function energyExpansion(account,{additionalDemandTWh=0,additionalWindSolarTWh=0}={}){
 if(!account||!nonnegative(additionalDemandTWh)||!nonnegative(additionalWindSolarTWh)||additionalDemandTWh>1e6||additionalWindSolarTWh>1e6)throw Error('Invalid annual energy assumptions');
 const change=additionalWindSolarTWh-additionalDemandTWh,base=account.balance;
 // An incremental supply/use difference; no requirement that the publisher baseline residual is zero.
 const modeled=base===null?null:base+change;
 return {kind:'hypothetical_annual_increment',year:account.year,additionalDemandTWh,additionalWindSolarTWh,
  baselineResidualTWh:base,modeledResidualTWh:modeled,incrementalDifferenceTWh:change,
  generationTWh:account.generation+additionalWindSolarTWh,demandTWh:account.demand+additionalDemandTWh,netImportsTWh:account.netImports,
  incrementalSupplyRequiredTWh:Math.max(0,-change),incrementalExcessTWh:Math.max(0,change),
  lowCarbonShare:account.lowCarbonTWh===null?null:ratio(account.lowCarbonTWh+additionalWindSolarTWh,account.generation+additionalWindSolarTWh,100),
  scope:'Annual accounting under fixed reported net imports. Added generation is assumed delivered annual energy, not capacity. Incremental difference is not a forecast of shortage, prices, dispatch, or GDP.'};
}
