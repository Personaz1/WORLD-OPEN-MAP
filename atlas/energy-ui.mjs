import {annualBalance} from './grid-balance.mjs';
import {annualDemand, generationShare} from './energy-model.mjs';
const $ = id => document.getElementById(id);
const fmt = new Intl.NumberFormat('en', {maximumSignificantDigits: 8});
function required(id) {
  const input = $(id);
  if (input.value.trim() === '' || !input.validity.valid) throw new RangeError('Check ' + id);
  return Number(input.value);
}
function optional(id) {
  const input = $(id);
  if (!input.validity.valid) throw new RangeError('Check ' + id);
  return input.value.trim() === '' ? null : required(id);
}
function row(name, value, unit) {
  const el = document.createElement('div');
  el.className = 'readout';
  const label = document.createElement('span'), number = document.createElement('strong');
  label.textContent = name;
  number.textContent = value === null ? 'Not available' : fmt.format(value) + ' ' + unit;
  el.append(label, number);
  return el;
}
function update() {
  $('result').replaceChildren();
  $('error').textContent = '';
  try {
    const r = annualDemand({itCapacityMW:required('capacity'), utilization:required('util')/100,
      pue:required('pue'), hours:required('hours')});
    const reference = optional('reference');
    const share = generationShare(r.facilityTWh, reference);
    $('result').append(row('Mean IT load',r.averageITMW,'MW'),row('Mean facility load',r.averageFacilityMW,'MW'),
      row('IT energy',r.itTWh,'TWh'),row('Facility energy',r.facilityTWh,'TWh'),
      row('Non-IT energy',r.overheadTWh,'TWh'),row('Share of reference generation',share,'%'));
  } catch (error) {
    $('error').textContent = error.message;
  }
}
for (const id of ['capacity','util','pue','hours','reference']) $(id).addEventListener('input',update);
update();

const balanceKeys=["generationTWh","importsTWh","exportsTWh","finalDemandTWh","lossesTWh","storageChargeTWh","storageDischargeTWh"];
function updateBalance(){
  $('balanceResult').replaceChildren();$('balanceStatus').textContent='';
  try {
    const input=Object.fromEntries(balanceKeys.map(key=>{
      const id='balance-'+key;
      return [key,optional(id)];
    }));
    const r=annualBalance(input);
    $('balanceResult').append(row('Supply',r.supplyTWh,'TWh'),row('Uses',r.usesTWh,'TWh'),row('Accounting residual',r.residualTWh,'TWh'));
    $('balanceStatus').textContent=r.status==='incomplete'?'Incomplete: '+r.missing.join(', ') : 'Complete hypothetical inputs. No grid feasibility or forecast implied.';
  }catch(error){$('balanceStatus').textContent='Calculation rejected: '+error.message;}
}
for(const key of balanceKeys)$('balance-'+key).addEventListener('input',updateBalance);
updateBalance();
