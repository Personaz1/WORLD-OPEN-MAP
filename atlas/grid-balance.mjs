// Accounting only. All energy terms use one explicitly harmonized scope and period.
const annualKeys=['generationTWh','importsTWh','exportsTWh','finalDemandTWh','lossesTWh','storageChargeTWh','storageDischargeTWh'];
const finite=v=>typeof v==='number'&&Number.isFinite(v);
function number(v,nonnegative=true){if(!finite(v)||(nonnegative&&v<0))throw new RangeError('Invalid energy quantity');return v;}
export function annualBalance(input){
  if(!input||Object.keys(input).sort().join()!==annualKeys.slice().sort().join())throw new TypeError('Expected seven explicit energy terms');
  const missing=annualKeys.filter(k=>input[k]===null);
  for(const key of annualKeys)if(input[key]!==null)number(input[key]);
  if(missing.length)return {kind:'hypothetical_annual_accounting',unit:'TWh/year',status:'incomplete',missing,supplyTWh:null,usesTWh:null,residualTWh:null};
  const supplyTWh=number(input.generationTWh+input.importsTWh+input.storageDischargeTWh);
  const usesTWh=number(input.finalDemandTWh+input.exportsTWh+input.lossesTWh+input.storageChargeTWh);
  return {kind:'hypothetical_annual_accounting',unit:'TWh/year',status:'complete',missing:[],supplyTWh,usesTWh,residualTWh:number(supplyTWh-usesTWh,false)};
}
// EIA-930 raw hourly values: positive interchange is net export, not net import.
// This consumer works on normalized historical aggregate rows, not live feeds.
const HOUR=3600000;
function utc(value){
  if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:00:00Z$/.test(value))throw new RangeError('Expected UTC hour boundary');
  const t=Date.parse(value);if(!finite(t)||new Date(t).toISOString().replace('.000Z','Z')!==value)throw new RangeError('Invalid UTC hour');return t;
}
export function historicalBalance(rows,{start,end,region,variant}={}){
  const a=utc(start),b=utc(end),expected=(b-a)/HOUR;
  if(expected<24||expected>24*366||expected%24!==0||a% (24*HOUR)!==0||b%(24*HOUR)!==0)throw new RangeError('Use complete UTC days, up to 366 days');
  if(typeof region!=='string'||!region.trim()||variant!=='raw')throw new Error('Expected one named aggregate region and raw series');
  if(!Array.isArray(rows)||rows.length>expected)throw new Error('Invalid row count');
  const seen=new Set(), totals={generationMWh:0,demandMWh:0,netImportMWh:0};let complete=0;
  for(const row of rows){
    const t=utc(row.periodEnd);if(t<=a||t>b||seen.has(t)||row.region!==region||row.variant!==variant)throw new Error('Duplicate, out-of-window or mixed scope row');seen.add(t);
    const values=[row.generationMW,row.demandMW,row.totalInterchangeMW];
    for(const v of values)if(v!==null)number(v,false); // signed reported values are retained
    if(values.some(v=>v===null))continue;
    complete++;totals.generationMWh+=values[0];totals.demandMWh+=values[1];totals.netImportMWh-=values[2];
  }
  const partial=complete?{...totals,residualMWh:totals.generationMWh+totals.netImportMWh-totals.demandMWh}:null;
  if(partial)for(const v of Object.values(partial))number(v,false);
  return {kind:'historical_aggregate_diagnostic',region,variant,start,end,expectedHours:expected,completeHours:complete,missingHours:expected-seen.size,incompleteHours:seen.size-complete,coverage:complete/expected,partial,totals:complete===expected?partial:null,limitations:['Only complete joint intervals are summed.','EIA demand may be derived from generation and interchange; residual is not independent validation.','Net interchange is not gross imports or exports, and no loss or storage decomposition is inferred.']};
}
