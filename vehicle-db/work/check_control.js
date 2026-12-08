// Verify the required DZ control sample + classic models against already-collected sources
'use strict';
const fs = require('fs');
const path = require('path');
const RAW = path.join(__dirname, '..', 'raw');

function parseCsv(text) {
  const rows = []; let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else {
      if (c === '"') q = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\r') {}
      else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
      else field += c;
    }
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}
const normA = s => String(s).trim().replace(/\s+/g, ' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// merged pair -> sources
const pairs = new Map();
function add(make, model, source) {
  const k = normA(make) + '|' + normA(model);
  if (!k.includes('|') || normA(model) === '') return;
  let e = pairs.get(k);
  if (!e) { e = { make, model, sources: new Set() }; pairs.set(k, e); }
  e.sources.add(source);
}
{
  const dir = path.join(RAW, 'nhtsa', 'models');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const r of d.Results) add(r.Make_Name, r.Model_Name, 'nhtsa');
  }
  const rows = parseCsv(fs.readFileSync(path.join(RAW, 'epa', 'vehicles.csv'), 'utf8'));
  const h = rows[0]; const mi = h.indexOf('make'), mo = h.indexOf('model');
  for (let i = 1; i < rows.length; i++) add(rows[i][mi], rows[i][mo], 'epa');
  const g = parseCsv(fs.readFileSync(path.join(RAW, 'github', 'gor3a_makes-models.csv'), 'utf8'));
  for (let i = 1; i < g.length; i++) add(g[i][1], g[i][2], 'gor3a');
  const v = parseCsv(fs.readFileSync(path.join(RAW, 'github', 'vehiclesdb_vehicles.csv'), 'utf8'));
  const vh = v[0]; const vk = vh.indexOf('kind'), vm = vh.indexOf('make_name'), vo = vh.indexOf('model_name');
  for (let i = 1; i < v.length; i++) {
    if (['motorcycle', 'moped', 'bus'].includes(v[i][vk])) continue;
    add(v[i][vm], v[i][vo], 'vehiclesdb');
  }
  const e = parseCsv(fs.readFileSync(path.join(RAW, 'github', 'elyesder_csvdata.csv'), 'utf8'));
  for (const r of e) add(r[1], r[2], 'elyesder');
}

function check(make, model) {
  const key = normA(make) + '|' + normA(model);
  let e = pairs.get(key);
  if (!e) { // prefix variant search
    for (const [k, v] of pairs) {
      if (k.startsWith(key + ' ') || k === key) { e = v; break; }
    }
  }
  return e ? [...e.sources].join('+') : 'MISSING';
}

const control = [
  ['Renault', 'Clio'], ['Renault', 'Symbol'], ['Renault', 'Kangoo'],
  ['Peugeot', '205'], ['Peugeot', '206'], ['Peugeot', '207'], ['Peugeot', '208'],
  ['Peugeot', '301'], ['Peugeot', 'Partner'],
  ['Dacia', 'Sandero'], ['Dacia', 'Logan'], ['Dacia', 'Duster'],
  ['Fiat', 'Doblo'], ['Fiat', 'Fiorino'],
  ['Volkswagen', 'Golf'], ['Volkswagen', 'Polo'], ['Volkswagen', 'Caddy'],
  ['Skoda', 'Octavia'], ['Skoda', 'Fabia'],
  ['Toyota', 'Hilux'], ['Toyota', 'Corolla'], ['Toyota', 'Hiace'],
  ['Kia', 'Picanto'], ['Kia', 'Rio'], ['Kia', 'Sportage'],
  ['Hyundai', 'Atos'], ['Hyundai', 'i10'], ['Hyundai', 'Accent'], ['Hyundai', 'Tucson'], ['Hyundai', 'H1'],
  ['Chevrolet', 'Spark'], ['Chevrolet', 'Aveo'], ['Chevrolet', 'Optra'],
  ['Chery', 'Tiggo'], ['Chery', 'QQ'],
  ['MG', 'MG3'], ['MG', 'ZS']
];
console.log('=== CONTROL SAMPLE ===');
for (const [mk, md] of control) console.log(mk + '\t' + md + '\t' + check(mk, md));

const classics = [
  ['Peugeot', '305'], ['Peugeot', '404'], ['Peugeot', '405'], ['Peugeot', '504'], ['Peugeot', '505'],
  ['Renault', '4'], ['Renault', '5'], ['Renault', '9'], ['Renault', '12'], ['Renault', '19'],
  ['Renault', '21'], ['Renault', 'Express'],
  ['Fiat', 'Uno'], ['Fiat', '128'],
  ['Seat', 'Ibiza'], ['Kia', 'Pride'],
  ['Hyundai', 'Getz'], ['Toyota', 'Corolla'], ['Volkswagen', 'Golf']
];
console.log('=== CLASSICS ===');
for (const [mk, md] of classics) console.log(mk + '\t' + md + '\t' + check(mk, md));
