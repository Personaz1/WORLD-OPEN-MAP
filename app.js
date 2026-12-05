import * as THREE from 'three';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const ROMAN = { 1: 'I', 2: 'II', 3: 'III', 4: 'IV', 5: 'V', 6: 'VI' };
const SCALE = {
  pop: 'log', gdp: 'log', gdp_pc: 'log', elec_kwh: 'log', co2: 'log',
  urban: 'linear', elec_access: 'linear', internet: 'linear', life: 'linear', renew: 'linear',
};

const state = {
  map: null,
  geo: null,
  sources: [],
  era: 5,
  mode: 'measure',
  indicator: 'pop',
  selected: null,
  hovered: null,
  reg: { query: '', family: '', domain: '', grade: '', access: '' },
  ready: false,
};

const ERAS = {
  1: { name: 'Enumeration', desc: 'Counting people, drawing borders, mapping land. The state becomes an instrument of measurement.' },
  2: { name: 'Infrastructure', desc: 'Railways, telegraphs, ports and colonial mapping move the world’s information faster than its borders.' },
  3: { name: 'International statistics', desc: 'UN, ILO, FAO and IMF harmonize definitions. Indicators become comparable across countries.' },
  4: { name: 'Space & computation', desc: 'Satellites, GIS, the internet and microdata make the planet legible in layers.' },
  5: { name: 'Open & real-time', desc: 'Open data, APIs, satellite constellations and event feeds turn annual snapshots into near real time.' },
  6: { name: 'Digital twin', desc: 'Sensors, models and forecasts fuse into a continuously updated model of the planet.' },
};

const world = {
  scene: null, camera: null, renderer: null, raf: 0,
  worldGroup: null, barGroup: null, pointGroup: null, marker: null,
  countryPick: [], countryOutlines: [], dotTex: null,
  cam: { theta: 0.4, phi: 1.42, r: 4.6 },
  camT: { theta: 0.4, phi: 1.42, r: 4.6 },
  dragging: false, dragMove: 0, lastX: 0, lastY: 0,
  selectedMarker: null,
};

const el = {};

// ---------------------------------------------------------------------------
// utils
// ---------------------------------------------------------------------------
const fmt = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });
const fmt1 = new Intl.NumberFormat('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function num(v) {
  return typeof v === 'number' && isFinite(v) ? v : null;
}

function fmtValue(key, v) {
  const n = num(v);
  if (n === null) return '—';
  if (key === 'pop' || key === 'gdp' || key === 'gdp_pc' || key === 'elec_kwh') return fmt.format(n);
  if (key === 'co2') return n.toFixed(2);
  if (key === 'life') return fmt1.format(n);
  if (key === 'urban' || key === 'elec_access' || key === 'internet' || key === 'renew') return n.toFixed(1) + '%';
  return fmt.format(n);
}

function fmtRaw(key, v) {
  const n = num(v);
  if (n === null) return '—';
  if (key === 'pop' || key === 'gdp' || key === 'gdp_pc' || key === 'elec_kwh') return fmt.format(n);
  return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function latLonToVec(lon, lat, r = 1) {
  const la = (lat * Math.PI) / 180;
  const lo = (lon * Math.PI) / 180;
  return new THREE.Vector3(Math.cos(la) * Math.cos(lo), Math.sin(la), Math.cos(la) * Math.sin(lo));
}

function ringCentroid(ring) {
  let x = 0, y = 0;
  const n = Math.min(ring.length, 200);
  for (let i = 0; i < n; i++) {
    x += ring[i][0];
    y += ring[i][1];
  }
  return [x / n, y / n];
}

function countryPoint(feature) {
  const p = feature.properties;
  const lab = p.LABEL_X != null && p.LABEL_Y != null ? [p.LABEL_X, p.LABEL_Y] : null;
  if (lab && Math.abs(lab[0]) + Math.abs(lab[1]) > 1) return lab;
  const polys = feature.geometry?.type === 'Polygon' ? feature.geometry.coordinates : feature.geometry?.type === 'MultiPolygon' ? feature.geometry.coordinates.map(c => c[0]) : [];
  if (!polys.length) return null;
  let best = polys[0];
  for (const poly of polys) if (poly.length > best.length) best = poly;
  return ringCentroid(best[0]);
}

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.85)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ---------------------------------------------------------------------------
// data
// ---------------------------------------------------------------------------
async function loadJSON(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} → ${r.status}`);
  return r.json();
}

async function loadData() {
  const [map, geo, sources] = await Promise.all([
    loadJSON('./data/map.json'),
    loadJSON('./data/ne110.countries.json'),
    loadJSON('./data/sources.json').catch(() => []),
  ]);
  state.map = map;
  state.geo = geo;
  state.sources = Array.isArray(sources) ? sources : [];
  el.regCount.textContent = state.sources.length.toLocaleString();
  el.regCount2.textContent = `${state.sources.length.toLocaleString()} sources`;
  el.statUnits.textContent = `${map.meta.units_ok}/${map.meta.units_total} units`;
  el.statSources.textContent = `${state.sources.length.toLocaleString()} sources`;
  el.statCountries.textContent = `${map.meta.countries} countries`;
  el.statIndicators.textContent = `${Object.keys(map.indicators).length} indicators`;
  populateFilters();
  buildCountries(geo);
  buildEraUI();
  buildLayers();
  setEra(state.era, true);
  renderInspector(null);
  updateStats();
}

function populateFilters() {
  const families = [...new Set(state.sources.map(s => s.family).filter(Boolean))].sort();
  const domains = [...new Set(state.sources.map(s => s.domain).filter(Boolean))].sort();
  for (const f of families) {
    el.famFilter.add(new Option(f, f));
    el.regFam.add(new Option(f, f));
  }
  for (const d of domains) {
    el.regDomain.add(new Option(d, d));
  }
}

// ---------------------------------------------------------------------------
// globe
// ---------------------------------------------------------------------------
function initGlobe() {
  const canvas = el.scene;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x040706);

  const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, 0.05, 400);
  camera.position.set(2.4, 1.05, 2.6);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  const barGroup = new THREE.Group();
  const pointGroup = new THREE.Group();
  worldGroup.add(barGroup, pointGroup);

  const amb = new THREE.AmbientLight(0xffffff, 1.9);
  scene.add(amb);
  const dir = new THREE.DirectionalLight(0xffffff, 1.9);
  dir.position.set(3, 4, 5);
  scene.add(dir);
  const rim = new THREE.DirectionalLight(0x74f6d4, 0.55);
  rim.position.set(-4, -2, -3);
  scene.add(rim);

  // stars
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(4200 * 3);
  for (let i = 0; i < 4200; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(35 + Math.random() * 45);
    starPos.set([v.x, v.y, v.z], i * 3);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbfd8d0, size: 0.055, sizeAttenuation: true, transparent: true, opacity: 0.8, depthWrite: false }));
  scene.add(stars);

  // earth
  const tex = new THREE.TextureLoader().load('./vendor/earth.jpg?v=3');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const earth = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.MeshPhongMaterial({ map: tex, shininess: 6, specular: 0x111111 })
  );
  worldGroup.add(earth);

  // atmosphere sprite
  const ac = document.createElement('canvas');
  ac.width = ac.height = 256;
  const ag = ac.getContext('2d');
  const grad = ag.createRadialGradient(128, 128, 40, 128, 128, 126);
  grad.addColorStop(0, 'rgba(116,246,212,0)');
  grad.addColorStop(0.62, 'rgba(116,246,212,0.10)');
  grad.addColorStop(0.86, 'rgba(140,230,255,0.22)');
  grad.addColorStop(1, 'rgba(140,230,255,0)');
  ag.fillStyle = grad;
  ag.fillRect(0, 0, 256, 256);
  const atm = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(ac), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  atm.scale.set(1.55, 1.55, 1);
  worldGroup.add(atm);

  // graticule
  const grat = new THREE.Group();
  const gMat = new THREE.LineBasicMaterial({ color: 0x27413c, transparent: true, opacity: 0.55 });
  for (let lat = -60; lat <= 60; lat += 30) {
    const pts = [];
    for (let lon = -180; lon <= 180.1; lon += 10) pts.push(latLonToVec(lon, lat, 1.004));
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    grat.add(new THREE.Line(g, gMat));
  }
  for (let lon = -150; lon <= 180; lon += 30) {
    const pts = [];
    for (let lat = -90; lat <= 90.1; lat += 10) pts.push(latLonToVec(lon, lat, 1.004));
    const g = new THREE.BufferGeometry().setFromPoints(pts);
    grat.add(new THREE.Line(g, gMat));
  }
  worldGroup.add(grat);

  // dot texture for points
  const dotTex = dotTexture();

  world.scene = scene;
  world.camera = camera;
  world.renderer = renderer;
  world.worldGroup = worldGroup;
  world.barGroup = barGroup;
  world.pointGroup = pointGroup;
  world.dotTex = dotTex;
  world.stars = stars;

  // resize
  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // pointer controls
  canvas.addEventListener('pointerdown', e => {
    world.dragging = true;
    world.dragMove = 0;
    world.lastX = e.clientX;
    world.lastY = e.clientY;
    canvas.setPointerCapture?.(e.pointerId);
  });
  canvas.addEventListener('pointerup', e => {
    world.dragging = false;
    if (world.dragMove < 5) {
      const hit = pickAt(e.clientX, e.clientY);
      if (hit) selectCountry(hit.iso);
      else renderInspector(state.selected);
    }
  });
  canvas.addEventListener('pointercancel', () => { world.dragging = false; });
  canvas.addEventListener('pointermove', e => {
    if (world.dragging) {
      const dx = e.clientX - world.lastX;
      const dy = e.clientY - world.lastY;
      world.dragMove += Math.abs(dx) + Math.abs(dy);
      world.camT.theta -= dx * 0.0055;
      world.camT.phi = THREE.MathUtils.clamp(world.camT.phi - dy * 0.0045, 0.18, 1.48);
      world.lastX = e.clientX;
      world.lastY = e.clientY;
    }
    const hit = pickAt(e.clientX, e.clientY);
    state.hovered = hit ? hit.iso : null;
    if (hit) {
      el.tooltip.textContent = state.map.countries[hit.iso]?.name || hit.iso;
      el.tooltip.style.left = `${e.clientX}px`;
      el.tooltip.style.top = `${e.clientY}px`;
      el.tooltip.classList.add('show');
      canvas.style.cursor = 'pointer';
    } else {
      el.tooltip.classList.remove('show');
      canvas.style.cursor = world.dragging ? 'grabbing' : 'grab';
    }
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    world.camT.r = THREE.MathUtils.clamp(world.camT.r * (1 + Math.sign(e.deltaY) * 0.06), 1.55, 7);
  }, { passive: false });
  canvas.style.cursor = 'grab';

  updateCamera();
}

function updateCamera() {
  const { theta, phi, r } = world.cam;
  world.camera.position.set(
    r * Math.sin(phi) * Math.sin(theta),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.cos(theta)
  );
  world.camera.lookAt(0, 0, 0);
}

function buildCountries(geo) {
  const outlines = new THREE.Group();
  const outlineMat = new THREE.LineBasicMaterial({ color: 0x2d4540, transparent: true, opacity: 0.55 });

  const largestPolygon = (f) => {
    const g = f.geometry;
    if (!g) return null;
    if (g.type === 'Polygon') return g.coordinates;
    if (g.type === 'MultiPolygon') return g.coordinates.reduce((a, b) => (b[0].length > a[0].length ? b : a));
    return null;
  };

  for (const f of geo.features) {
    const iso = f.properties?.ISO_A3;
    if (!iso || iso === '-99' || iso === 'NA') continue;
    if (!state.map.countries[iso]) continue;

    const polys = f.geometry?.type === 'MultiPolygon'
      ? f.geometry.coordinates
      : f.geometry?.type === 'Polygon' ? [f.geometry.coordinates] : [];

    // outlines: every ring
    for (const poly of polys) {
      for (const ring of poly) {
        if (ring.length < 4) continue;
        const lons = ring.map(p => p[0]);
        if (Math.max(...lons) - Math.min(...lons) > 180) continue;
        const pts = ring.map(([lon, lat]) => latLonToVec(lon, lat, 1.004));
        outlines.add(new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), outlineMat));
      }
    }

    // picking mesh: largest polygon, projected onto the sphere
    const poly = largestPolygon(f);
    if (!poly?.length) continue;
    try {
      const shape = new THREE.Shape();
      const addRing = (path, ring) => {
        path.moveTo(ring[0][0], ring[0][1]);
        for (let i = 1; i < ring.length; i++) path.lineTo(ring[i][0], ring[i][1]);
        path.closePath();
      };
      addRing(shape, poly[0]);
      for (let i = 1; i < poly.length; i++) {
        const hole = new THREE.Path();
        addRing(hole, poly[i]);
        shape.holes.push(hole);
      }
      const geo2 = new THREE.ShapeGeometry(shape, 0);
      const pos = geo2.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const v = latLonToVec(pos.getX(i), pos.getY(i), 1.003);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      pos.needsUpdate = true;
      geo2.computeVertexNormals();
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(geo2, mat);
      mesh.userData.iso = iso;
      world.countryPick.push({ iso, mesh });
      world.worldGroup.add(mesh);
    } catch (e) {
      // skip unparsable geometry
    }
  }

  world.worldGroup.add(outlines);
}

// ---------------------------------------------------------------------------
// layers
// ---------------------------------------------------------------------------
function activeIndicator() {
  return state.map.indicators[state.indicator] ? state.indicator : 'pop';
}

function isLocked(key) {
  const ind = state.map.indicators[key];
  return !ind || state.era < ind.era;
}

function buildLayers() {
  const wrap = el.layers;
  wrap.innerHTML = '';
  const order = Object.keys(state.map.indicators);
  for (const key of order) {
    const ind = state.map.indicators[key];
    const locked = isLocked(key);
    const row = document.createElement('div');
    row.className = `layer${key === state.indicator ? ' on' : ''}${locked ? ' locked' : ''}`;
    row.dataset.key = key;
    const color = ind.color || '#7ef0d0';
    row.innerHTML = `
      <span class="dot" style="color:${color}; background:${color}"></span>
      <span class="name">${escapeHtml(ind.name)}</span>
      <span class="meta">${locked ? '<span class="lock">●</span> E' + ind.era : 'E' + ind.era}</span>
    `;
    row.addEventListener('click', () => {
      if (locked) {
        showEraCard(state.era + 1 > 6 ? 6 : state.era, `Layer unlocks in era ${ROMAN[ind.era]}.`);
        return;
      }
      selectIndicator(key);
    });
    wrap.appendChild(row);
  }
}

function updateReadout() {
  const key = activeIndicator();
  const ind = state.map.indicators[key];
  if (!ind) return;
  const c = state.selected ? state.map.countries[state.selected] : null;
  if (c) {
    const v = c.values?.[key];
    if (state.mode === 'measure' && v) {
      el.rName.textContent = `${c.name} · ${ind.name}`;
      el.rMeta.textContent = `${fmtValue(key, v.value)} ${ind.unit} · ${v.year}`;
      el.rSub.textContent = 'Drag to orbit · scroll to zoom · click a country or a chip to change the view';
    } else {
      el.rName.textContent = `${c.name} · measurement coverage`;
      el.rMeta.textContent = `${c.available} of 10 indicators with data`;
      el.rSub.textContent = 'Inventory counts presence, not accuracy. Click a chip to switch the globe.';
    }
    return;
  }
  const years = Object.values(state.map.countries).map(x => x.values?.[key]?.year).filter(y => typeof y === 'number');
  const latest = years.length ? Math.max(...years) : null;
  const src = key === 'co2' ? 'Our World in Data / Global Carbon Project' : 'World Bank WDI';
  el.rName.textContent = ind.name;
  el.rMeta.textContent = `${src} · latest ${latest ?? '—'}`;
  const scale = SCALE[key] === 'log' ? 'log-scaled' : 'linear scale';
  el.rSub.textContent = `${scale} · height proportional to value · click a country for the exact figure · ${ind.family}`;
}

function selectIndicator(key) {
  if (isLocked(key)) return;
  state.indicator = key;
  if (state.mode === 'inventory') setMode('measure');
  buildLayers();
  buildBars();
  updateReadout();
  renderInspector(state.selected);
}

function setMode(mode) {
  state.mode = mode;
  $$('#modeSeg button').forEach(b => b.classList.toggle('on', b.dataset.mode === mode));
  el.modeHint.textContent = mode;
  el.statMode.textContent = mode === 'measure'
    ? `Measure · ${Object.keys(state.map.indicators).length} indicators`
    : 'Inventory · measurement coverage (0–10)';
  if (mode === 'measure') {
    world.barGroup.visible = true;
    world.pointGroup.visible = false;
    if (!state.map.indicators[state.indicator] || isLocked(state.indicator)) selectIndicator(firstUnlocked());
    buildBars();
  } else {
    world.barGroup.visible = false;
    world.pointGroup.visible = true;
    buildInventory();
    updateReadout();
  }
}

function firstUnlocked() {
  return Object.keys(state.map.indicators).find(k => !isLocked(k)) || 'pop';
}

function barHeight(key, v, min, max) {
  const n = num(v);
  if (n === null) return 0;
  if (SCALE[key] === 'log') {
    const lo = Math.log10(Math.max(min, 1e-9));
    const hi = Math.log10(Math.max(max, min + 1));
    const t = (Math.log10(Math.max(n, 1e-9)) - lo) / (hi - lo || 1);
    return 0.06 + 1.35 * Math.pow(THREE.MathUtils.clamp(t, 0, 1), 0.85);
  }
  const t = (n - min) / (max - min || 1);
  return 0.06 + 1.35 * Math.pow(THREE.MathUtils.clamp(t, 0, 1), 0.9);
}

function buildBars() {
  while (world.barGroup.children.length) {
    const m = world.barGroup.children.pop();
    m.geometry?.dispose?.();
    if (Array.isArray(m.material)) m.material.forEach(x => x.dispose?.()); else m.material?.dispose?.();
  }
  const key = activeIndicator();
  const ind = state.map.indicators[key];
  if (!ind) return;

  const entries = Object.entries(state.map.countries)
    .map(([iso, c]) => ({ iso, c, v: num(c.values?.[key]?.value) }))
    .filter(d => d.v !== null);
  if (!entries.length) return;

  const vals = entries.map(d => d.v);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const baseColor = new THREE.Color(ind.color || '#7ef0d0');

  for (const { iso, c, v } of entries) {
    const pt = countryPointByIso(iso);
    if (!pt) continue;
    const normal = latLonToVec(pt[0], pt[1], 1);
    const h = barHeight(key, v, min, max);
    const mat = new THREE.MeshStandardMaterial({
      color: baseColor.clone().lerp(new THREE.Color(0xffffff), 0.12),
      roughness: 0.45,
      metalness: 0.05,
      flatShading: true,
      emissive: baseColor.clone().multiplyScalar(0.12),
    });
    const mesh = new THREE.Mesh(barGeometry(), mat);
    mesh.position.copy(normal).multiplyScalar(1.004);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
    mesh.scale.set(1, h, 1);
    mesh.userData.iso = iso;
    world.barGroup.add(mesh);
  }
}

let _barGeo = null;
function barGeometry() {
  if (!_barGeo) {
    _barGeo = new THREE.CylinderGeometry(0.012, 0.018, 1, 6, 1, true);
    _barGeo.translate(0, 0.5, 0);
  }
  return _barGeo;
}

function countryPointByIso(iso) {
  const c = state.map.countries[iso];
  if (c?.label && (c.label[0] || c.label[1])) return c.label;
  const f = state.geo.features.find(x => x.properties?.ISO_A3 === iso);
  return f ? countryPoint(f) : null;
}

function buildInventory() {
  while (world.pointGroup.children.length) {
    const m = world.pointGroup.children.pop();
    m.geometry?.dispose?.();
    m.material?.dispose?.();
  }
  const positions = [];
  const colors = [];
  const sizes = [];
  const cLow = new THREE.Color(0xff7b7b);
  const cMid = new THREE.Color(0xffdf7a);
  const cHigh = new THREE.Color(0x74f6d4);

  for (const [iso, c] of Object.entries(state.map.countries)) {
    const pt = countryPointByIso(iso);
    if (!pt) continue;
    const n = Math.max(0, Math.min(10, c.available | 0));
    positions.push(pt[0] * 1.008, pt[1] * 1.008, pt[2] * 1.008);
    const t = n / 10;
    const col = new THREE.Color().lerpColors(cLow, cHigh, t);
    if (n < 3) col.lerp(cMid, 0.25);
    colors.push(col.r, col.g, col.b);
    sizes.push(0.012 + n * 0.006);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.12,
    map: world.dotTex,
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    sizeAttenuation: true,
  });
  world.pointGroup.add(new THREE.Points(geo, mat));

  // highlight dense countries
  const pos2 = [];
  const col2 = [];
  for (const [iso, c] of Object.entries(state.map.countries)) {
    if ((c.available | 0) >= 8) {
      const pt = countryPointByIso(iso);
      if (!pt) continue;
      pos2.push(pt[0] * 1.012, pt[1] * 1.012, pt[2] * 1.012);
      col2.push(0.55, 1, 0.85);
    }
  }
  if (pos2.length) {
    const g2 = new THREE.BufferGeometry();
    g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3));
    g2.setAttribute('color', new THREE.Float32BufferAttribute(col2, 3));
    world.pointGroup.add(new THREE.Points(g2, new THREE.PointsMaterial({
      size: 0.18, map: world.dotTex, vertexColors: true, transparent: true, opacity: 0.5,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
    })));
  }

  // gap rings for zero coverage
  for (const [iso, c] of Object.entries(state.map.countries)) {
    if ((c.available | 0) !== 0) continue;
    const pt = countryPointByIso(iso);
    if (!pt) continue;
    const n = latLonToVec(pt[0], pt[1], 1);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.018, 0.03, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xff7b7b, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.position.copy(n).multiplyScalar(1.02);
    ring.quaternion.copy(normalQuaternion(n));
    ring.userData.iso = iso;
    world.pointGroup.add(ring);
  }
}

function normalQuaternion(n) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n.clone().normalize());
  return q;
}

function pickAt(clientX, clientY) {
  const rect = el.scene.getBoundingClientRect();
  const ndc = new THREE.Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1
  );
  const ray = new THREE.Raycaster();
  ray.setFromCamera(ndc, world.camera);
  const hits = ray.intersectObjects(world.countryPick.map(p => p.mesh), false);
  if (!hits.length) return null;
  return world.countryPick.find(p => p.mesh === hits[0].object) || null;
}

// ---------------------------------------------------------------------------
// selection / inspector
// ---------------------------------------------------------------------------
function selectCountry(iso) {
  state.selected = iso;
  const c = state.map.countries[iso];
  if (!c) return;
  showMarker(iso);
  renderInspector(iso);
}

function showMarker(iso) {
  if (world.selectedMarker) {
    world.worldGroup.remove(world.selectedMarker);
    world.selectedMarker.traverse(o => { if (o.geometry) o.geometry.dispose(); if (Array.isArray(o.material)) o.material.forEach(m => m.dispose()); else o.material?.dispose?.(); });
    world.selectedMarker = null;
  }
  const c = state.map.countries[iso];
  const pt = countryPointByIso(iso);
  if (!pt) return;
  const n = latLonToVec(pt[0], pt[1], 1);
  const g = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.035, 0.05, 40).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.quaternion.copy(normalQuaternion(n));
  g.add(ring);
  const dot = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 12, 8),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  dot.position.copy(n).multiplyScalar(1.03);
  g.add(dot);
  g.position.copy(n).multiplyScalar(1.015);
  world.worldGroup.add(g);
  world.selectedMarker = g;
}

function renderInspector(iso) {
  const c = iso ? state.map.countries[iso] : null;
  if (!c) {
    el.inspector.innerHTML = `
      <div class="eyebrow">The atlas</div>
      <div class="countryName">What is knowable.</div>
      <div class="countryMeta">Click a country, or switch from Measure to Inventory.</div>
      <div class="rule"></div>
      <div class="kv">
        <k>Measure</k><v>Real values for real countries. Bars are scaled; the inspector gives the source, year and definition.</v>
        <k>Inventory</k><v>How many of the ten open indicators exist for each country. Zero is a gap, not a zero.</v>
        <k>Registry</k><v>${state.sources.length.toLocaleString()} sources across ${Object.keys(state.map.domains).length} domains, each with resolution, cadence, access, license and gaps.</v>
      </div>
      <div class="rule"></div>
      <div class="eyebrow">The four questions</div>
      <div class="note">1. Can it be measured openly? 2. At what spatial, temporal and definitional resolution? 3. How often, and how stale? 4. What does it miss?</div>
      <div class="rule"></div>
      <div class="eyebrow">Ten indicators</div>
      <div class="chips">${Object.entries(state.map.indicators).map(([k, i]) => `<span class="chip">${escapeHtml(i.name)}</span>`).join('')}</div>
      <div class="note">Coverage is presence, not accuracy. A source can be open and still be model-based, lagged, aggregated or biased.</div>
    `;
    return;
  }

  const key = activeIndicator();
  const ind = state.map.indicators[key];
  const v = c.values?.[key];
  const missing = c.missing || [];
  const familySources = state.sources.filter(s => s.family === ind.family).sort((a, b) => (a.quality_grade === 'A' ? -1 : 1) - (b.quality_grade === 'A' ? -1 : 1)).slice(0, 4);

  const availabilityChips = Object.entries(state.map.indicators).map(([k, i]) => {
    const d = c.values?.[k];
    return `<span class="chip ${d ? 'on' : 'off'}" data-ind-key="${k}" title="${escapeHtml(i.name)}">${d ? fmtValue(k, d.value) : '—'}</span>`;
  }).join('');

  const sourceRows = familySources.map(s => `
    <div class="srcRow">
      <div class="t">${escapeHtml(s.source_name)}</div>
      <div class="m">${escapeHtml(s.publisher)} · ${escapeHtml(s.quality_grade)} · ${escapeHtml(s.spatial_level)} · ${escapeHtml(s.temporal_frequency)}</div>
    </div>
  `).join('') || '<div class="note">No registry entries in this family yet.</div>';

  el.inspector.innerHTML = `
    <div class="eyebrow">${escapeHtml(c.continent || 'Territory')}</div>
    <div class="countryName">${escapeHtml(c.name)}</div>
    <div class="countryMeta">${c.available} of 10 indicators with data · ${missing.length} missing in this extract</div>

    ${state.mode === 'measure' && v ? `
      <div class="bigValue" style="color:${ind.color || '#7ef0d0'}">${fmtValue(key, v.value)}<span class="bigUnit">${escapeHtml(ind.unit)}</span></div>
      <div class="bigYear">${ind.name} · ${v.year}</div>
      <div class="rule"></div>
      <div class="kv">
        <k>Definition</k><v>${escapeHtml(ind.description)}</v>
        <k>Source</k><v>${key === 'co2' ? 'Our World in Data / Global Carbon Project' : 'World Bank WDI'} · ${escapeHtml(ind.code)}</v>
        <k>Missing</k><v>${missing.length ? missing.map(m => escapeHtml(state.map.indicators[m]?.name || m)).join('; ') : 'none in this extract'}</v>
      </div>
      <div class="rule"></div>
      <div class="eyebrow">What it misses</div>
      <div class="note">${escapeHtml(ind.what_it_misses)}</div>
    ` : `
      <div class="bigValue" style="color:#74f6d4">${c.available}<span class="bigUnit">/ 10</span></div>
      <div class="bigYear">measurement coverage in this extract</div>
      <div class="rule"></div>
      <div class="kv">
        <k>Present</k><v>${Object.keys(c.values || {}).length} indicators</v>
        <k>Missing</k><v>${missing.length ? missing.map(m => escapeHtml(state.map.indicators[m]?.name || m)).join('; ') : 'none'}</v>
      </div>
    `}

    <div class="rule"></div>
    <div class="eyebrow">Measurement availability</div>
    <div class="chips" style="margin-top:8px">${availabilityChips}</div>
    <div class="note">Each chip is the latest non-null value in 2015–2025; — means no open value in this extract. Click a chip to switch the globe.</div>

    <div class="rule"></div>
    <div class="eyebrow">Registry · ${escapeHtml(ind.family)}</div>
    <div class="srcList">${sourceRows}</div>
    <div class="note" style="margin-top:8px">
      <button class="btnTiny" data-reg-family="${escapeHtml(ind.family)}">Open registry in this family</button>
    </div>
    <div class="rule"></div>
    <div class="eyebrow">Provenance note</div>
    <div class="note">The globe shows presence of open data, not a completeness score. A country can have a value and still be represented by a model, a survey from a decade ago, or a definition that differs from its neighbours.</div>
  `;

  el.inspector.querySelectorAll('[data-ind-key]').forEach(ch => {
    ch.addEventListener('click', () => selectIndicator(ch.dataset.indKey));
  });
  el.inspector.querySelectorAll('[data-reg-family]').forEach(b => {
    b.addEventListener('click', () => {
      openRegistry();
      state.reg.family = b.dataset.regFamily;
      el.regFam.value = state.reg.family;
      renderRegistry();
    });
  });
  updateReadout();
}

// ---------------------------------------------------------------------------
// eras / UI
// ---------------------------------------------------------------------------
function buildEraUI() {
  el.eras.innerHTML = '';
  for (let n = 1; n <= 6; n++) {
    const b = document.createElement('button');
    b.className = 'era' + (n === state.era ? ' on' : '');
    b.dataset.era = n;
    b.innerHTML = `${ROMAN[n]}<small>${ERAS[n].name}</small>`;
    b.addEventListener('click', () => setEra(n));
    el.eras.appendChild(b);
  }
}

function setEra(n, silent = false) {
  state.era = n;
  $$('.era').forEach(b => b.classList.toggle('on', Number(b.dataset.era) === n));
  buildLayers();
  const first = firstUnlocked();
  if (isLocked(state.indicator)) {
    state.indicator = first;
    buildBars();
  }
  if (state.mode === 'measure') buildBars();
  updateReadout();
  if (!silent) showEraCard(n);
  renderInspector(state.selected);
}

function showEraCard(n) {
  const e = ERAS[n];
  const unlocks = Object.entries(state.map.indicators).filter(([, i]) => i.era === n).map(([k, i]) => i.name.split(',')[0]);
  el.eraCard.querySelector('.eName').textContent = `Era ${ROMAN[n]} — ${e.name}`;
  el.eraCard.querySelector('.eDesc').textContent = e.desc;
  el.eraCard.querySelector('.eUnlock').textContent = unlocks.length ? `Unlocks: ${unlocks.join(' · ')}` : 'No new layers in this era.';
  el.eraCard.classList.add('show');
  clearTimeout(showEraCard._t);
  showEraCard._t = setTimeout(() => el.eraCard.classList.remove('show'), 6500);
}

function updateStats() {
  const m = state.map.meta;
  el.statUnits.textContent = `${m.units_ok}/${m.units_total} units`;
  el.statSources.textContent = `${state.sources.length.toLocaleString()} sources`;
  el.statCountries.textContent = `${m.countries} countries`;
  el.statIndicators.textContent = `${Object.keys(state.map.indicators).length} indicators`;
}

// ---------------------------------------------------------------------------
// registry
// ---------------------------------------------------------------------------
function openRegistry() {
  el.registry.classList.add('show');
  state.registryOpen = true;
  renderRegistry();
}
function closeRegistry() {
  el.registry.classList.remove('show');
  state.registryOpen = false;
}

function filteredSources() {
  const q = state.reg.query.trim().toLowerCase();
  return state.sources.filter(s => {
    if (state.reg.family && s.family !== state.reg.family) return false;
    if (state.reg.domain && s.domain !== state.reg.domain) return false;
    if (state.reg.grade && s.quality_grade !== state.reg.grade) return false;
    if (state.reg.access && !String(s.access).toLowerCase().includes(state.reg.access)) return false;
    if (q) {
      const hay = `${s.source_name} ${s.publisher} ${s.indicator} ${s.domain} ${s.license} ${s.method}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

function renderRegistry() {
  const rows = filteredSources();
  el.regCount2.textContent = `${rows.length.toLocaleString()} of ${state.sources.length.toLocaleString()} sources`;
  el.regSummary.textContent = `${rows.length} shown · grades ${countGrades(rows).join(' ')}`;
  el.regBody.innerHTML = rows.slice(0, 600).map(s => `
    <tr data-sid="${escapeHtml(s.source_id)}">
      <td><b>${escapeHtml(s.source_name)}</b><br><span style="color:var(--dim)">${escapeHtml(s.indicator)}</span></td>
      <td>${escapeHtml(s.publisher)}</td>
      <td>${escapeHtml(s.domain)}<br><span style="color:var(--dim)">${escapeHtml(s.family)}</span></td>
      <td>${escapeHtml(s.spatial_level)}<br><span style="color:var(--dim)">${escapeHtml(s.temporal_frequency)}</span></td>
      <td><span class="g ${s.quality_grade}">${s.quality_grade}</span></td>
      <td>${s.verified ? 'yes' : '<span style="color:var(--gold)">open?</span>'}<br><span style="color:var(--dim)">${escapeHtml(s.confidence)}</span></td>
    </tr>
  `).join('') || '<tr><td colspan="7" style="color:var(--muted);padding:24px">No sources match the current filters.</td></tr>';

  el.regBody.querySelectorAll('tr').forEach(tr => {
    tr.addEventListener('click', () => {
      el.regBody.querySelectorAll('tr').forEach(r => r.classList.remove('sel'));
      tr.classList.add('sel');
      showSourceDetail(tr.dataset.sid);
    });
  });
}

function countGrades(rows) {
  const c = {};
  for (const s of rows) c[s.quality_grade] = (c[s.quality_grade] || 0) + 1;
  return ['A', 'B', 'C', 'D'].filter(g => c[g]).map(g => `${g}:${c[g]}`);
}

function showSourceDetail(sid) {
  const s = state.sources.find(x => x.source_id === sid);
  if (!s) return;
  el.regDetail.innerHTML = `
    <div class="eyebrow">${escapeHtml(s.family)} · ${escapeHtml(s.domain)} · unit ${escapeHtml(s.unit_id)}</div>
    <h4>${escapeHtml(s.source_name)}</h4>
    <div class="sub2">${escapeHtml(s.publisher)} · grade ${s.quality_grade} · confidence ${s.confidence} · ${s.verified ? 'verified' : 'not verified in session'}</div>
    <div class="section"><b>Indicator</b><p>${escapeHtml(s.indicator)}</p><p><i>${escapeHtml(s.indicator_definition)}</i></p></div>
    <div class="section"><b>Source</b><p>${escapeHtml(s.source_name)}<br><a href="${escapeHtml(s.url)}" target="_blank" rel="noreferrer">${escapeHtml(s.url)}</a></p></div>
    <div class="section"><b>Access</b><p>${escapeHtml(s.access)}${s.auth_required ? ' · authentication required' : ''} · ${escapeHtml(s.license)} · ${escapeHtml(s.cost)}</p></div>
    <div class="section"><b>Coverage</b><p>${escapeHtml(s.spatial_level)} — ${escapeHtml(s.spatial_coverage)}</p><p>Temporal: ${escapeHtml(s.temporal_frequency)} from ${s.temporal_start ?? '?'} · latest: ${escapeHtml(s.latest_period)} · lag: ${escapeHtml(s.update_lag)}</p></div>
    <div class="section"><b>Method</b><p>${escapeHtml(s.method)}</p></div>
    <div class="section"><b>Known gaps</b><p>${escapeHtml(s.known_gaps)}</p></div>
    ${s.caveat ? `<div class="section"><b>Caveat</b><p>${escapeHtml(s.caveat)}</p></div>` : ''}
    <div class="section"><b>Researcher note</b><p style="color:var(--dim)">${escapeHtml(s.researcher_note || 'No per-source note.')}</p></div>
  `;
}

function exportCSV() {
  const rows = filteredSources();
  const cols = ['source_id', 'unit_id', 'family', 'domain', 'indicator', 'publisher', 'source_name', 'url', 'access', 'license', 'spatial_level', 'spatial_coverage', 'temporal_frequency', 'latest_period', 'quality_grade', 'confidence', 'verified', 'known_gaps'];
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.map(esc).join(','), ...rows.map(s => cols.map(c => esc(s[c])).join(','))].join('\n');
  const blob = new Blob(["\ufeff" + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'world-open-map-sources.csv';
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------------------------------------------------------------------------
// wiring
// ---------------------------------------------------------------------------
function bind() {
  el.modeSeg.addEventListener('click', e => {
    const b = e.target.closest('button[data-mode]');
    if (b) setMode(b.dataset.mode);
  });

  el.regSearch.addEventListener('input', () => {
    state.reg.query = el.regSearch.value;
    if (!state.registryOpen) openRegistry();
    el.regSearch2.value = state.reg.query;
    renderRegistry();
  });
  el.regSearch2.addEventListener('input', () => {
    state.reg.query = el.regSearch2.value;
    el.regSearch.value = state.reg.query;
    renderRegistry();
  });
  el.regFam.addEventListener('change', () => { state.reg.family = el.regFam.value; renderRegistry(); });
  el.regDomain.addEventListener('change', () => { state.reg.domain = el.regDomain.value; renderRegistry(); });
  el.regGrade.addEventListener('change', () => { state.reg.grade = el.regGrade.value; renderRegistry(); });
  el.regAccess.addEventListener('change', () => { state.reg.access = el.regAccess.value; renderRegistry(); });
  el.regExport.addEventListener('click', exportCSV);

  el.btnRegistry.addEventListener('click', openRegistry);
  el.btnAbout.addEventListener('click', () => el.about.classList.add('show'));
  $$('[data-close]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.close === 'registry') closeRegistry();
    if (b.dataset.close === 'about') el.about.classList.remove('show');
  }));
  el.about.addEventListener('click', e => { if (e.target === el.about) el.about.classList.remove('show'); });
  el.registry.addEventListener('click', e => { if (e.target === el.registry) closeRegistry(); });

  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (state.registryOpen) closeRegistry();
      else el.about.classList.remove('show');
    }
  });

  // small-screen panel toggles
  if (matchMedia('(max-width: 900px)').matches) {
    // panels are bottom sheets on mobile; keep them accessible
    el.left.style.display = 'block';
  }
}

function animate() {
  world.raf = requestAnimationFrame(animate);
  const k = 0.12;
  world.cam.theta += (world.camT.theta - world.cam.theta) * k;
  world.cam.phi += (world.camT.phi - world.cam.phi) * k;
  world.cam.r += (world.camT.r - world.cam.r) * k;
  if (!world.dragging) world.camT.theta += 0.00018;
  updateCamera();

  // pulse gap rings in inventory mode
  if (world.pointGroup.visible) {
    const t = performance.now() * 0.001;
    world.pointGroup.children.forEach((o, i) => {
      if (o.geometry?.type === 'RingGeometry') {
        o.scale.setScalar(1 + Math.sin(t * 1.6 + i) * 0.18);
        o.material.opacity = 0.55 + Math.sin(t * 1.6 + i) * 0.25;
      }
    });
  }

  world.renderer.render(world.scene, world.camera);
}

// ---------------------------------------------------------------------------
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function boot() {
  el.scene = document.getElementById('scene');
  el.top = document.getElementById('top');
  el.left = document.getElementById('left');
  el.right = document.getElementById('right');
  el.inspector = document.getElementById('inspector');
  el.eras = document.getElementById('eras');
  el.layers = document.getElementById('layers');
  el.modeSeg = document.getElementById('modeSeg');
  el.modeHint = document.getElementById('modeHint');
  el.statMode = document.getElementById('statMode');
  el.statUnits = document.getElementById('statUnits');
  el.statSources = document.getElementById('statSources');
  el.statCountries = document.getElementById('statCountries');
  el.statIndicators = document.getElementById('statIndicators');
  el.tooltip = document.getElementById('tooltip');
  el.eraCard = document.getElementById('eraCard');
  el.rName = document.getElementById('rName');
  el.rMeta = document.getElementById('rMeta');
  el.rSub = document.getElementById('rSub');
  el.registry = document.getElementById('registry');
  el.about = document.getElementById('about');
  el.regBody = document.getElementById('regBody');
  el.regDetail = document.getElementById('regDetail');
  el.regCount = document.getElementById('regCount');
  el.regCount2 = document.getElementById('regCount2');
  el.regSummary = document.getElementById('regSummary');
  el.btnRegistry = document.getElementById('btnRegistry');
  el.btnAbout = document.getElementById('btnAbout');
  el.regSearch = document.getElementById('regSearch');
  el.regSearch2 = document.getElementById('regSearch2');
  el.famFilter = document.getElementById('famFilter');
  el.regFam = document.getElementById('regFam');
  el.regDomain = document.getElementById('regDomain');
  el.regGrade = document.getElementById('regGrade');
  el.regAccess = document.getElementById('regAccess');
  el.regExport = document.getElementById('regExport');

  bind();
  try {
    initGlobe();
    loadData().then(() => { state.ready = true; }).catch(e => {
      console.error(e);
      el.inspector.innerHTML = `<div class="empty">Could not load the atlas data.<br><br>${escapeHtml(e && e.message ? e.message : e)}</div>`;
    });
  } catch (e) {
    console.error(e);
    window.__bootError = (e && e.stack) || String(e);
    el.inspector.innerHTML = `<div class="empty">Globe failed to start.<br><br><pre>${escapeHtml(window.__bootError)}</pre></div>`;
  }
  animate();
}

boot().catch(e => { window.__bootError = (e && e.stack) || String(e); });
window.__wom = { state, selectCountry, selectIndicator, setMode, setEra, openRegistry, closeRegistry, renderRegistry, world };

boot();