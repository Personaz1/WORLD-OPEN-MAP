import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {buildGraph,filterGraph} from './world-graph.mjs';
function fixture(){
  const read=name=>JSON.parse(readFileSync(new URL('./samples/'+name+'.json',import.meta.url)));
  return {ratioDoc:read('energy-per-person-minimal'),urbanDoc:read('urban-internet-minimal'),flowDoc:read('electricity-integral-minimal')};
}
test('real fixtures give seven distinct nodes and four valid edges',()=>{
  const graph=buildGraph(fixture());const ids=new Set(graph.nodes.map(n=>n.id));
  assert.equal(ids.size,7);assert.equal(graph.edges.length,4);
  assert.ok(graph.edges.every(e=>ids.has(e.from)&&ids.has(e.to)&&e.provenance.attribution.length));
});
test('formula input edges are not attributed invented numeric inputs',()=>{
  const graph=buildGraph(fixture());assert.equal(graph.nodes.find(n=>n.id==='derived:ESP:2024:ratio').value,5750.843);
  assert.ok(graph.edges.filter(e=>e.kind==='formula_input').every(e=>e.directed&&e.value===null));
  assert.equal(graph.nodes.find(n=>n.id==='wdi:ESP:2024:population').value,null);
});
test('descriptive percentages do not become causal links',()=>{
  const graph=filterGraph(buildGraph(fixture()),'digital');assert.equal(graph.nodes.length,2);
  assert.equal(graph.edges[0].directed,false);assert.equal(graph.edges[0].value,null);
});
test('flow modes are alternatives; namespaces stay separate',()=>{
  const a=filterGraph(buildGraph(fixture(),'cbpf'),'flow'),b=filterGraph(buildGraph(fixture(),'cbet'),'flow');
  assert.equal(a.edges.length,1);assert.equal(b.edges.length,1);
  assert.equal(a.edges[0].value,3.54775);assert.equal(b.edges[0].value,3.753);
  assert.equal(a.edges[0].from,'energy-charts:FR');assert.equal(a.edges[0].to,'energy-charts:ES');
});
test('reject invalid percentage, year, license and incompatible mode',()=>{
  let d=fixture();d.urbanDoc.rows[0].internet_pct=105;assert.throws(()=>buildGraph(d));
  d=fixture();d.ratioDoc.rows[0].year=2025;assert.throws(()=>buildGraph(d));
  d=fixture();d.ratioDoc.license_url='unknown';assert.throws(()=>buildGraph(d));
  assert.throws(()=>buildGraph(fixture(),'both'));
});
test('no trade or transport edges invented',()=>{
  const g=buildGraph(fixture());assert.ok(g.edges.every(e=>['ratio','digital','flow'].includes(e.group)));
});
