// Coverage check for the Algerian/European mission sample using already-downloaded sources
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
const norm = s => String(s).trim().replace(/\s+/g, ' ').toLowerCase();

// EPA
const epa = new Set();
{
  const rows = parseCsv(fs.readFileSync(path.join(RAW, 'epa', 'vehicles.csv'), 'utf8'));
  const h = rows[0];
  const mi = h.indexOf('make'), mo = h.indexOf('model');
  for (let i = 1; i < rows.length; i++) epa.add(norm(rows[i][mi]) + '|' + norm(rows[i][mo]));
}
// gor3a
const g3 = new Set();
{
  const rows = parseCsv(fs.readFileSync(path.join(RAW, 'github', 'gor3a_makes-models.csv'), 'utf8'));
  for (let i = 1; i < rows.length; i++) g3.add(norm(rows[i][1]) + '|' + norm(rows[i][2]));
}
// vehiclesdb (car/van/truck only)
const vd = new Set();
{
  const rows = parseCsv(fs.readFileSync(path.join(RAW, 'github', 'vehiclesdb_vehicles.csv'), 'utf8'));
  const h = rows[0];
  const ki = h.indexOf('kind');
  for (let i = 1; i < rows.length; i++) {
    if (['motorcycle', 'moped', 'bus'].includes(rows[i][ki])) continue;
    vd.add(norm(rows[i][2]) + '|' + norm(rows[i][4]));
  }
}
// elyesder
const el = new Set();
{
  const rows = parseCsv(fs.readFileSync(path.join(RAW, 'github', 'elyesder_csvdata.csv'), 'utf8'));
  for (const r of rows) el.add(norm(r[1]) + '|' + norm(r[2]));
}
const all = new Set([...epa, ...g3, ...vd, ...el]);

const brands = ['renault', 'peugeot', 'dacia', 'chery', 'hyundai', 'kia', 'toyota', 'volkswagen', 'fiat',
  'chevrolet', 'seat', 'skoda', 'Škoda'.toLowerCase()];
console.log('--- brand coverage (any model) ---');
for (const b of brands) {
  let found = false;
  for (const k of all) if (k.startsWith(b + '|')) { found = true; break; }
  console.log(b, '->', found ? 'OK' : 'MISSING');
}
console.log('--- required model sample ---');
const sample = [
  ['renault', 'clio'], ['dacia', 'sandero'], ['dacia', 'logan'], ['renault', 'kangoo'],
  ['fiat', 'doblo'], ['peugeot', '208'], ['peugeot', '301'], ['toyota', 'hilux'],
  ['volkswagen', 'golf'], ['skoda', 'octavia'], ['kia', 'picanto']
];
for (const [mk, md] of sample) {
  const exact = all.has(mk + '|' + md);
  const starts = [...all].some(k => k.startsWith(mk + '|' + md));
  console.log(mk + ' ' + md, '->', exact ? 'EXACT' : (starts ? 'prefix-variant' : 'MISSING'));
}
