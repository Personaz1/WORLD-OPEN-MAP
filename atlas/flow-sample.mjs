// Pinned, attributed two-hour example from Dot Issue #7. The anchors are
// illustrative country-level labels, not a geographic crosswalk or grid route.
export const anchors={FR:[2.5,46.6],ES:[-3.7,40.4]};
export function sampleFlow(doc,mode){
  if(!['cbpf','cbet'].includes(mode))return null;
  if(doc?.attribution!=='Energy-Charts.info / Fraunhofer ISE'||doc.licence!=='CC BY 4.0'||doc.license_url!=='https://creativecommons.org/licenses/by/4.0/'||!Array.isArray(doc.rows))throw Error('Unsupported flow sample provenance');
  const rows=doc.rows.filter(r=>r.endpoint===mode&&r.reporter==='ES'&&r.neighbour==='FR');
  if(rows.length!==1)throw Error('Missing or ambiguous example');
  const r=rows[0],expected=mode==='cbpf'?'provider_observed_physical_power':'provider_scheduled_commercial_exchange';
  if(r.kind!=='derived'||r.underlying!==expected||r.time_rule!=='half_open'||JSON.stringify(r.time_window_utc)!==JSON.stringify(['2025-01-15T00:00:00Z','2025-01-15T02:00:00Z'])||r.expected_intervals!==8||r.numeric_intervals!==8||r.observed_coverage_fraction!==1||r.missing_intervals!==0||r.null_intervals!==0)throw Error('Incomplete or incompatible sample');
  const inbound=r.window_gwh_neighbour_to_reporter,outbound=r.window_gwh_reporter_to_neighbour;
  if(!Number.isFinite(inbound)||inbound<0||!Number.isFinite(outbound)||outbound!==0)throw Error('Unsupported directional components');
  return {from:'FR',to:'ES',start:anchors.FR,end:anchors.ES,gwh:inbound,mode,window:r.time_window_utc,attribution:doc.attribution,license:doc.license_url};
}
