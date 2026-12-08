// Build vehicles_master.csv (all collected data, with a `market` column) and
// vehicles_dz.csv (the Algeria-priority subset) from all open sources.
//
// Sources (canonical order used in the `source` column):
//   nhtsa      — NHTSA vPIC (US public domain)       — make/model, no years
//   epa        — fueleconomy.gov vehicles.csv (US)   — make/model/year 1984-2026
//   gor3a      — github gor3a/vehicle-makes-models (ODbL 1.0) — make/model/years
//   vehiclesdb — github vehiclesdb/vehiclesdb v2026.11.16 (CC-BY 4.0) — make/model (+years)
//   elyesder   — github ElyesDer/Vehicule-data-DB (GPL-3.0) — maker/model/years (historical)
//   wikidata   — query.wikidata.org SPARQL (CC0 1.0) — model/years for DZ-priority brands
//   wikipedia  — EN/FR Wikipedia model lists (CC BY-SA 4.0) — curated extraction, DZ gaps only
//
// Rules:
//   - dedup key: normalize(make)+'|'+normalize(model); normalize = trim + collapse whitespace
//     + lowercase + strip diacritics (case- and space-insensitive).
//   - display name priority: epa > vehiclesdb > gor3a > wikipedia > elyesder > wikidata > nhtsa
//   - years priority:      epa > vehiclesdb > gor3a > wikipedia > elyesder > wikidata > nhtsa
//   - years format: "1993" or "1993-1996" (open ranges use the start year only).
//   - source column: semicolon-joined list of every source that contains the pair.
//   - market column ('dz'/'other'): dz when the make matches the Algeria brand list
//     (see DZ_ALIASES; 'Fiat Professional' maps to Fiat, 'Cowin Auto' maps to Kaiyi).
//   - output: UTF-8 (BOM), comma-separated, RFC4180 quoting, sorted by make then model
//     (case-insensitive).
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..'); // vehicle-db/
const RAW = path.join(ROOT, 'raw');

// ---------------------------------------------------------------- RFC4180 CSV
function parseCsv(text) {
  const rows = [];
  let row = [], field = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\r') { /* skip */ }
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else field += c;
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}
function readCsv(file) { return parseCsv(fs.readFileSync(file, 'utf8')); }

// ---------------------------------------------------------------- helpers
const normKey = s => String(s).trim().replace(/\s+/g, ' ').toLowerCase();
const normA = s => normKey(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const clean = s => String(s).trim().replace(/\s+/g, ' ');
function fmtYears(start, end) {
  if (!start) return '';
  if (!end || String(start) === String(end)) return String(start);
  return start + '-' + end;
}
const isYear = y => { const n = +y; return Number.isFinite(n) && n >= 1900 && n <= 2035; };

const SOURCES = ['nhtsa', 'epa', 'gor3a', 'vehiclesdb', 'elyesder', 'wikidata', 'wikipedia'];
const NAME_PRIORITY = ['epa', 'vehiclesdb', 'gor3a', 'wikipedia', 'elyesder', 'wikidata', 'nhtsa'];
const YEARS_PRIORITY = ['epa', 'vehiclesdb', 'gor3a', 'wikipedia', 'elyesder', 'wikidata', 'nhtsa'];

const map = new Map(); // key -> { sources:Set, yearsBySource:{}, namesBySource:{} }
function addPair(make, model, source, years) {
  const mk = canonicalMake(clean(make)), mo = clean(model);
  if (!mk || !mo) return;
  const key = normA(mk) + '|' + normA(mo);
  let e = map.get(key);
  if (!e) { e = { sources: new Set(), yearsBySource: {}, namesBySource: {} }; map.set(key, e); }
  e.sources.add(source);
  if (!e.namesBySource[source]) e.namesBySource[source] = { make: mk, model: mo };
  if (years && !e.yearsBySource[source]) e.yearsBySource[source] = years;
}
function mapCount(source) {
  let n = 0;
  for (const e of map.values()) if (e.sources.has(source)) n++;
  return n;
}

// ---------------------------------------------------------------- DZ brands
const DZ_BRANDS = [
  ['Renault', ['renault']], ['Peugeot', ['peugeot']], ['Citroën', ['citroen']],
  ['Dacia', ['dacia']], ['Fiat', ['fiat', 'fiat professional']], ['Volkswagen', ['volkswagen', 'vw']],
  ['SEAT', ['seat']], ['Škoda', ['skoda']], ['Opel', ['opel']], ['Ford', ['ford']],
  ['Toyota', ['toyota']], ['Nissan', ['nissan']], ['Hyundai', ['hyundai']], ['Kia', ['kia']],
  ['Suzuki', ['suzuki']], ['Mitsubishi', ['mitsubishi']], ['Isuzu', ['isuzu']], ['Mazda', ['mazda']],
  ['SsangYong', ['ssangyong', 'ssang yong', 'ssangyong motor', 'kg mobility']],
  ['BYD', ['byd']], ['Geely', ['geely']], ['Higer', ['higer']],
  ['Chery', ['chery']], ['MG', ['mg', 'mg motor', 'morris garages']],
  ['JAC', ['jac', 'jac motors']], ['BAIC', ['baic']], ['Soueast', ['soueast', 'south east']],
  ['DFSK', ['dfsk', 'dongfeng sokon']], ['Kaiyi', ['kaiyi', 'cowin auto', 'cowin']],
  ['Jetour', ['jetour']], ['Lifan', ['lifan']], ['Gonow', ['gonow']], ['FAW', ['faw']],
  ['Chevrolet', ['chevrolet', 'chevy']], ['GMC', ['gmc']], ['Jeep', ['jeep']], ['Dodge', ['dodge']],
  ['Piaggio', ['piaggio']], ['SNVI', ['snvi', 'societe nationale des vehicules industriels']]
];
function dzBrandOf(make) {
  const m = normA(make);
  for (const [brand, aliases] of DZ_BRANDS) {
    if (aliases.some(a => m === a || m.startsWith(a + ' ') || m.startsWith(a + '-') || m.startsWith(a + '/'))) return brand;
  }
  return null;
}
// compound/quirky make names explicitly folded into their DZ brand
const DZ_MAKE_FIX = {
  'kia motors': 'Kia', 'dodge brothers': 'Dodge', 'chevrolet gmc': 'Chevrolet',
  'vw-porsche': 'Volkswagen', 'citroen-ds': 'Citroën', 'jac 427': 'JAC',
  'faw jiaxing happy messenger': 'FAW', 'cowin auto': 'Kaiyi', 'cowin': 'Kaiyi'
};
function canonicalMake(make) {
  const n = normA(make);
  if (DZ_MAKE_FIX[n]) return DZ_MAKE_FIX[n];
  const brand = dzBrandOf(make);
  if (!brand) return make;
  // pure case/diacritic variants of the brand name → canonical spelling
  if (n === normA(brand)) return brand;
  return make; // meaningful compounds kept as-is (e.g. "Mitsubishi Fuso", "Fiat Professional")
}
function marketOf(make) {
  return dzBrandOf(make) ? 'dz' : 'other';
}

// ---------------------------------------------------------------- loaders
const stats = {};

function loadNhtsa() {
  const dir = path.join(RAW, 'nhtsa', 'models');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'));
  let rows = 0;
  for (const f of files) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const r of d.Results) { addPair(r.Make_Name, r.Model_Name, 'nhtsa', ''); rows++; }
  }
  return { pairs: mapCount('nhtsa'), rawRows: rows, makesFetched: files.length };
}

function loadEpa() {
  const rows = readCsv(path.join(RAW, 'epa', 'vehicles.csv'));
  const h = rows[0];
  const mi = h.indexOf('make'), mo = h.indexOf('model'), yi = h.indexOf('year');
  if (mi < 0 || mo < 0 || yi < 0) throw new Error('EPA: make/model/year columns not found');
  const agg = new Map();
  let raw = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length !== h.length) continue;
    const make = clean(r[mi]), model = clean(r[mo]), y = +r[yi];
    raw++;
    if (!make || !model || !Number.isFinite(y) || y < 1900 || y > 2035) continue;
    const key = normA(make) + '|' + normA(model);
    let a = agg.get(key);
    if (!a) { a = { make, model, min: y, max: y }; agg.set(key, a); }
    else { if (y < a.min) a.min = y; if (y > a.max) a.max = y; }
  }
  for (const a of agg.values()) addPair(a.make, a.model, 'epa', fmtYears(a.min, a.max === a.min ? '' : a.max));
  return { pairs: mapCount('epa'), rawRows: raw, uniquePairs: agg.size };
}

function loadGor3a() {
  const rows = readCsv(path.join(RAW, 'github', 'gor3a_makes-models.csv'));
  const h = rows[0];
  const gi = h.indexOf('make'), mi = h.indexOf('model'), si = h.indexOf('year_start'), ei = h.indexOf('year_end');
  let raw = 0, bad = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length < 3) { bad++; continue; }
    raw++;
    const make = clean(r[gi]), model = clean(r[mi]);
    const start = isYear(r[si]) ? String(+r[si]) : '';
    const end = isYear(r[ei]) ? String(+r[ei]) : '';
    addPair(make, model, 'gor3a', start ? fmtYears(start, end && end !== start ? end : '') : '');
  }
  return { pairs: mapCount('gor3a'), rawRows: raw, bad };
}

function loadVehiclesdb() {
  const rows = readCsv(path.join(RAW, 'github', 'vehiclesdb_vehicles.csv'));
  const h = rows[0];
  const ki = h.indexOf('kind'), mni = h.indexOf('make_name'), moi = h.indexOf('model_name');
  const si = h.indexOf('year_start'), ei = h.indexOf('year_end');
  const keep = new Set(['car', 'van', 'truck']); // motorcycles/mopeds/buses excluded for a car-workshop catalog
  const skipped = {};
  let raw = 0;
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    if (r.length < 5) continue;
    const kind = r[ki];
    if (!keep.has(kind)) { skipped[kind] = (skipped[kind] || 0) + 1; continue; }
    raw++;
    const make = clean(r[mni]), model = clean(r[moi]);
    const start = isYear(r[si]) ? String(+r[si]) : '';
    const end = isYear(r[ei]) ? String(+r[ei]) : '';
    addPair(make, model, 'vehiclesdb', start ? fmtYears(start, end && end !== start ? end : '') : '');
  }
  return { pairs: mapCount('vehiclesdb'), rawRows: raw, skipped };
}

function loadElyesder() {
  const rows = readCsv(path.join(RAW, 'github', 'elyesder_csvdata.csv'));
  const agg = new Map();
  let raw = 0;
  for (const r of rows) {
    if (r.length < 5) continue;
    raw++;
    const y0 = +r[0], y1 = +r[4];
    if (!Number.isFinite(y0) || y0 < 1900 || y0 > 2035) continue;
    const make = clean(r[1]), model = clean(r[2]);
    if (!make || !model) continue;
    const key = normA(make) + '|' + normA(model);
    let a = agg.get(key);
    if (!a) { a = { make, model, min: y0, max: Number.isFinite(y1) && y1 >= y0 && y1 <= 2035 ? y1 : y0 }; agg.set(key, a); }
    else {
      if (y0 < a.min) a.min = y0;
      if (Number.isFinite(y1) && y1 >= y0 && y1 <= 2035 && y1 > a.max) a.max = y1;
    }
  }
  for (const a of agg.values()) addPair(a.make, a.model, 'elyesder', fmtYears(a.min, a.max === a.min ? '' : a.max));
  return { pairs: mapCount('elyesder'), rawRows: raw, uniquePairs: agg.size };
}

function loadWikidata() {
  const file = path.join(RAW, 'wikidata', 'wikidata_dz_missing_brands.json');
  const j = JSON.parse(fs.readFileSync(file, 'utf8'));
  const MAKE_MAP = {
    'higer bus': 'Higer', 'cowin auto': 'Kaiyi', 'dongnan qiche': 'Soueast',
    'jac': 'JAC', 'snvi': 'SNVI', 'lifan': 'Lifan', 'gonow': 'Gonow', 'jetour': 'Jetour'
  };
  let raw = 0, skipped = 0;
  for (const b of j.results.bindings) {
    const makeRaw = b.makeLabel ? b.makeLabel.value : b.make.value;
    const make = MAKE_MAP[normKey(makeRaw)] || clean(makeRaw);
    let model = b.modelLabel ? b.modelLabel.value : '';
    if (!model || /^[Qq][0-9]+$/.test(model)) { skipped++; continue; } // no usable label
    if (/^scania/i.test(model)) { skipped++; continue; }               // Scania-badged coaches
    if (make === 'Lifan' && normA(model) === 'lf110-s') { skipped++; continue; } // motorcycle
    // strip redundant leading make name from model label
    for (const p of ['JAC ', 'Lifan ', 'SNVI ', 'Gonow ', 'Kaiyi ', 'Cowin ', 'Jetour ', 'Higer ', 'Soueast ']) {
      if (normKey(model).startsWith(normKey(p))) { model = model.slice(p.length); break; }
    }
    model = clean(model);
    const inc = b.inception ? b.inception.value.slice(0, 4) : '';
    const disc = b.discontinued ? b.discontinued.value.slice(0, 4) : '';
    addPair(make, model, 'wikidata', isYear(inc) ? fmtYears(inc, isYear(disc) && disc !== inc ? disc : '') : '');
    raw++;
  }
  return { pairs: mapCount('wikidata'), rawRows: raw, skipped };
}

function loadWikipedia() {
  const curated = require('./wikipedia_curated.js');
  for (const r of curated.rows) addPair(r.make, r.model, 'wikipedia', r.years);
  return { pairs: mapCount('wikipedia'), rawRows: curated.rows.length };
}

// ---------------------------------------------------------------- build
stats.nhtsa = loadNhtsa();
stats.epa = loadEpa();
stats.gor3a = loadGor3a();
stats.vehiclesdb = loadVehiclesdb();
stats.elyesder = loadElyesder();
stats.wikidata = loadWikidata();
stats.wikipedia = loadWikipedia();

const out = [];
for (const e of map.values()) {
  let make = '', model = '';
  for (const s of NAME_PRIORITY) {
    if (e.namesBySource[s]) { make = e.namesBySource[s].make; model = e.namesBySource[s].model; break; }
  }
  if (!make) { make = Object.values(e.namesBySource)[0].make; model = Object.values(e.namesBySource)[0].model; }
  let years = '';
  for (const s of YEARS_PRIORITY) { if (e.yearsBySource[s]) { years = e.yearsBySource[s]; break; } }
  const src = SOURCES.filter(s => e.sources.has(s)).join(';');
  out.push({ make, model, years, source: src, market: marketOf(make) });
}

out.sort((a, b) =>
  normKey(a.make).localeCompare(normKey(b.make), 'en', { sensitivity: 'base' }) ||
  normKey(a.model).localeCompare(normKey(b.model), 'en', { sensitivity: 'base' })
);

function csvField(s) {
  s = String(s);
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}
function writeCsv(file, rows, header) {
  const lines = [header.join(',')];
  for (const r of rows) lines.push(r.map(csvField).join(','));
  fs.writeFileSync(file, '\ufeff' + lines.join('\r\n') + '\r\n', 'utf8');
}

// master (all) with market column
writeCsv(path.join(ROOT, 'vehicles_master.csv'), out.map(r => [r.make, r.model, r.years, r.source, r.market]),
  ['make', 'model', 'years', 'source', 'market']);
// DZ subset (Algeria-priority makes)
const dz = out.filter(r => r.market === 'dz');
writeCsv(path.join(ROOT, 'vehicles_dz.csv'), dz.map(r => [r.make, r.model, r.years, r.source]),
  ['make', 'model', 'years', 'source']);

// ---------------------------------------------------------------- stats
const makesAll = new Set(), makesDz = new Set();
for (const r of out) { makesAll.add(normKey(r.make)); if (r.market === 'dz') makesDz.add(normKey(r.make)); }
stats.totalRows = out.length;
stats.uniqueMakes = makesAll.size;
stats.dzRows = dz.length;
stats.dzMakes = makesDz.size;
stats.dzMakeNames = [...new Set(dz.map(r => r.make))].sort((a, b) => a.localeCompare(b));
stats.withYears = out.filter(r => r.years).length;
stats.multiSource = out.filter(r => r.source.includes(';')).length;
const bySource = {};
for (const s of SOURCES) bySource[s] = [...map.values()].filter(e => e.sources.has(s)).length;
stats.rowsBySource = bySource;
fs.writeFileSync(path.join(ROOT, 'work', 'build_stats.json'), JSON.stringify(stats, null, 2));
console.log(JSON.stringify({ ...stats, dzMakeNames: '(see build_stats.json)' }, null, 2));
