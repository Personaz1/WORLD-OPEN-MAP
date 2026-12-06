import {test} from 'node:test';
import assert from 'node:assert/strict';
import {annualDemand, generationShare} from './energy-model.mjs';
const base = {itCapacityMW:100, utilization:0.8, pue:1.2, hours:8760};
test('unit conversion and facility overhead', () => {
  const r = annualDemand(base);
  assert.equal(r.averageITMW,80);
  assert.equal(r.averageFacilityMW,96);
  assert.equal(r.itTWh,0.7008);
  assert.equal(r.facilityTWh,0.84096);
  assert.ok(Math.abs(r.overheadTWh-0.14016)<1e-12);
});
test('zero load is not missing', () => assert.equal(annualDemand({...base,utilization:0}).facilityTWh,0));
test('ideal PUE has zero overhead', () => assert.equal(annualDemand({...base,pue:1}).overheadTWh,0));
test('leap year', () => assert.equal(annualDemand({...base,hours:8784}).facilityTWh,0.843264));
test('invalid inputs rejected', () => {
  for (const override of [{itCapacityMW:-1},{utilization:1.1},{pue:0.9},{hours:0},{itCapacityMW:Infinity},{pue:'1.2'},{utilization:NaN}]) {
    assert.throws(()=>annualDemand({...base,...override}),RangeError);
  }
});
test('overflow rejected', () => assert.throws(()=>annualDemand({...base,itCapacityMW:Number.MAX_VALUE,pue:2}),RangeError));
test('share preserves missing and zero denominators', () => {
  assert.equal(generationShare(1,null),null);
  assert.equal(generationShare(1,0),null);
  assert.equal(generationShare(0,100),0);
  assert.equal(generationShare(1,100),1);
  assert.equal(generationShare(2,1),200);
  assert.throws(()=>generationShare(1,-1),RangeError);
});
