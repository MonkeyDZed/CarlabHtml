// Coverage per DZ brand across already-downloaded sources (nhtsa models dir, epa, gor3a, vehiclesdb, elyesder)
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
// trim + collapse spaces + lowercase + strip diacritics
const normA = s => String(s).trim().replace(/\s+/g, ' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ---- load all sources into arrays of {make, model}
const src = { nhtsa: [], epa: [], gor3a: [], vehiclesdb: [], elyesder: [] };
{
  const dir = path.join(RAW, 'nhtsa', 'models');
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    for (const r of d.Results) src.nhtsa.push({ make: r.Make_Name, model: r.Model_Name });
  }
  const rows = parseCsv(fs.readFileSync(path.join(RAW, 'epa', 'vehicles.csv'), 'utf8'));
  const h = rows[0]; const mi = h.indexOf('make'), mo = h.indexOf('model');
  for (let i = 1; i < rows.length; i++) src.epa.push({ make: rows[i][mi], model: rows[i][mo] });
  const g = parseCsv(fs.readFileSync(path.join(RAW, 'github', 'gor3a_makes-models.csv'), 'utf8'));
  for (let i = 1; i < g.length; i++) src.gor3a.push({ make: g[i][1], model: g[i][2] });
  const v = parseCsv(fs.readFileSync(path.join(RAW, 'github', 'vehiclesdb_vehicles.csv'), 'utf8'));
  const vh = v[0]; const vk = vh.indexOf('kind'), vm = vh.indexOf('make_name'), vo = vh.indexOf('model_name');
  for (let i = 1; i < v.length; i++) {
    if (['motorcycle', 'moped', 'bus'].includes(v[i][vk])) continue;
    src.vehiclesdb.push({ make: v[i][vm], model: v[i][vo] });
  }
  const e = parseCsv(fs.readFileSync(path.join(RAW, 'github', 'elyesder_csvdata.csv'), 'utf8'));
  for (const r of e) src.elyesder.push({ make: r[1], model: r[2] });
}

const DZ_BRANDS = [
  ['Renault', ['renault']], ['Peugeot', ['peugeot']], ['Citroën', ['citroen']],
  ['Dacia', ['dacia']], ['Fiat', ['fiat', 'fiat professional']], ['Volkswagen', ['volkswagen', 'vw']],
  ['Seat', ['seat']], ['Skoda', ['skoda']], ['Opel', ['opel']], ['Ford', ['ford']],
  ['Toyota', ['toyota']], ['Nissan', ['nissan']], ['Hyundai', ['hyundai']], ['Kia', ['kia']],
  ['Suzuki', ['suzuki']], ['Mitsubishi', ['mitsubishi']], ['Isuzu', ['isuzu']], ['Mazda', ['mazda']],
  ['SsangYong', ['ssangyong', 'ssang yong', 'ssangyong motor', 'kGM']], ['BYD', ['byd']],
  ['Geely', ['geely']], ['Higer', ['higer']],
  ['Chery', ['chery']], ['MG', ['mg', 'mg motor', 'morris garages']],
  ['JAC', ['jac', 'jac motors']], ['BAIC', ['baic']], ['Soueast', ['soueast', 'south east']],
  ['DFSK', ['dfsk', 'dongfeng sokon']], ['Kaiyi', ['kaiyi']], ['Jetour', ['jetour']],
  ['Lifan', ['lifan']], ['Gonow', ['gonow']], ['FAW', ['faw']],
  ['Chevrolet', ['chevrolet', 'chevy']], ['GMC', ['gmc']], ['Jeep', ['jeep']], ['Dodge', ['dodge']],
  ['Piaggio', ['piaggio', 'piaggio commercial vehicles', 'apel']], ['SNVI', ['snvi', 'societe nationale des vehicules industriels']]
];

function makeMatches(make, aliases) {
  const m = normA(make);
  return aliases.some(a => m === a || m.startsWith(a + ' ') || m.startsWith(a + '-') || m.startsWith(a + '/'));
}

console.log('brand\tnhtsa\tepa\tgor3a\tvehiclesdb\telyesder\ttotal');
for (const [brand, aliases] of DZ_BRANDS) {
  const counts = {};
  const models = new Set();
  for (const s of Object.keys(src)) {
    const hits = src[s].filter(r => makeMatches(r.make, aliases));
    counts[s] = new Set(hits.map(r => normA(r.model))).size;
    for (const h of hits) models.add(normA(h.model));
  }
  console.log([brand, counts.nhtsa, counts.epa, counts.gor3a, counts.vehiclesdb, counts.elyesder, models.size].join('\t'));
}
