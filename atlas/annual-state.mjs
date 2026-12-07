import {emberJoin} from './ember-yearly.mjs';
import {populationJoin} from './population-map.mjs';
import {gdpJoin} from './gdp-reference.mjs';
import {realGdpJoin} from './real-gdp-reference.mjs';

// A shared calendar-year query, not a reconstruction of past borders or a common release vintage.
export function annualExtent(catalogs){
  const available=Object.values(catalogs).filter(d=>d&&Number.isInteger(d.first)&&Number.isInteger(d.last)&&d.first<=d.last);
  return available.length?[Math.min(...available.map(d=>d.first)),Math.max(...available.map(d=>d.last))]:null;
}
export function annualSnapshot(boundaries,{population,nominalGdp,realGdp,electricity},year){
  if(!Number.isInteger(year))throw Error('Expected integer calendar year');
  return {year,population:populationJoin(boundaries,population,year),
    nominalGdp:gdpJoin(boundaries,nominalGdp,year),realGdp:realGdpJoin(boundaries,realGdp,year),electricity:emberJoin(boundaries,electricity,year)};
}
