// Marginal value of ElyesDer vs vehiclesdb + gor3a (case-insensitive)
'use strict';
const fs = require('fs');

function loadElyesder() {
  const lines = fs.readFileSync('vehicle-db/raw/github/elyesder_csvdata.csv', 'utf8').split(/\r?\n/).filter(Boolean);
  const recs = lines.map(l => l.split(',').map(c => c.replace(/^"|"$/g, '')));
  const pairs = new Set(recs.map(r => (r[1] + '|' + r[2]).toLowerCase().replace(/\s+/g, ' ').trim()));
  return pairs;
}
function loadVehiclesdb() {
  const lines = fs.readFileSync('vehicle-db/raw/github/vehiclesdb_vehicles.csv', 'utf8').split(/\r?\n/).filter(Boolean);
  const pairs = new Set();
  for (const l of lines.slice(1)) {
    const c = l.split(',');
    if (c.length < 5) continue;
    pairs.add((c[2] + '|' + c[4]).toLowerCase().replace(/\s+/g, ' ').trim());
  }
  return pairs;
}
function loadGor3a() {
  const lines = fs.readFileSync('vehicle-db/raw/github/gor3a_makes-models.csv', 'utf8').split(/\r?\n/).filter(Boolean);
  const pairs = new Set();
  for (const l of lines.slice(1)) {
    const c = l.split(',');
    if (c.length < 3) continue;
    pairs.add((c[1] + '|' + c[2]).toLowerCase().replace(/\s+/g, ' ').trim());
  }
  return pairs;
}

const el = loadElyesder(), vd = loadVehiclesdb(), g3 = loadGor3a();
console.log('elyesder pairs:', el.size, '| vehiclesdb pairs:', vd.size, '| gor3a pairs:', g3.size);
const base = new Set([...vd, ...g3]);
let extra = 0;
for (const p of el) if (!base.has(p)) extra++;
console.log('elyesder marginal pairs (not in vehiclesdb nor gor3a):', extra);

// case-insensitive presence checks
const lines = fs.readFileSync('vehicle-db/raw/github/elyesder_csvdata.csv', 'utf8').split(/\r?\n/).filter(Boolean);
const recs = lines.map(l => l.split(',').map(c => c.replace(/^"|"$/g, '')));
for (const [mk, md] of [['RENAULT', 'CLIO'], ['VOLKSWAGEN', 'GOLF'], ['DACIA', 'SANDERO'], ['DACIA', 'LOGAN'], ['SKODA', 'OCTAVIA'], ['FIAT', 'DOBLO'], ['KIA', 'PICANTO'], ['TOYOTA', 'HILUX']]) {
  const f = recs.filter(r => r[1].toUpperCase() === mk && r[2].toUpperCase().includes(md));
  console.log(mk + '/' + md, '->', f.length, f.slice(0, 2).map(r => r[2]).join(' | '));
}
