import {test} from 'node:test';
import assert from 'node:assert/strict';
import {countrySystem,scenario,eventFeed} from './systems.mjs';
const energy = new Map([['ESP',{year:2024,unit:'TWh',metric:'total_electricity_generation',value:10}]]);
const population = {entries:{ESP:{kind:'publisher_economy'}},index:new Map([['ESP',new Map([[2024,{value:10000000,observation_kind:'midyear_de_facto_estimate'}]])]])};
test('compatible year and unit produce conditional ratio',()=>assert.equal(countrySystem('ESP',energy,population).kwhPerPerson,1000));
test('missing or mismatched year not imputed',()=>assert.equal(countrySystem('ESP',energy,population,2025).kwhPerPerson,null));
test('held geography rejected',()=>assert.equal(countrySystem('FRA',energy,population).kwhPerPerson,null));
test('aggregate cannot be treated as economy',()=>assert.equal(countrySystem('ESP',energy,{...population,entries:{ESP:{kind:'publisher_aggregate'}}}).kwhPerPerson,null));
test('scenario computes both changes without mutating baseline',()=>{const s=countrySystem('ESP',energy,population);assert.equal(scenario(s,20,20).kwhPerPerson,1000);assert.equal(s.kwhPerPerson,1000);});
test('zero output is not missing; invalid denominator rejected',()=>{const e=new Map([['ESP',{...energy.get('ESP'),value:0}]]);const s=countrySystem('ESP',e,population);assert.equal(s.kwhPerPerson,0);assert.equal(scenario(s,0,-100),null);});
test('event ranking uses normalized magnitude',()=>assert.equal(eventFeed([{properties:{magnitude:3}},{properties:{magnitude:6}},{properties:{magnitude:null}}],1)[0].properties.magnitude,6));

test('unreviewed economy remains withheld even when both codes match',()=>{const e=new Map([['USA',energy.get('ESP')]]);const p={entries:{USA:{kind:'publisher_economy'}},index:new Map([['USA',population.index.get('ESP')]])};const s=countrySystem('USA',e,p);assert.equal(s.twh,10);assert.equal(s.population,10000000);assert.equal(s.kwhPerPerson,null);});
test('unreviewed year remains withheld even with numeric data',()=>{const e=new Map([['ESP',{...energy.get('ESP'),year:2025}]]);const p={...population,index:new Map([['ESP',new Map([[2025,population.index.get('ESP').get(2024)]])]])};assert.equal(countrySystem('ESP',e,p,2025).kwhPerPerson,null);});
