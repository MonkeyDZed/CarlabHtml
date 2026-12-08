// Quick coverage analysis of ElyesDer/Vehicule-data-DB csvdata.csv
'use strict';
const fs = require('fs');
const lines = fs.readFileSync('vehicle-db/raw/github/elyesder_csvdata.csv', 'utf8').split(/\r?\n/).filter(Boolean);
const recs = lines.map(l => l.split(',').map(c => c.replace(/^"|"$/g, '')));
const makers = new Set(recs.map(r => r[1]));
const pairs = new Set(recs.map(r => r[1].toLowerCase() + '|' + r[2].toLowerCase()));
console.log('elyesder rows:', recs.length, 'unique makers:', makers.size, 'unique make+model:', pairs.size);
const years = recs.map(r => +r[0]).filter(Number.isFinite);
console.log('year col min/max:', Math.min(...years), Math.max(...years));
const prodEnd = recs.map(r => +r[4]).filter(Number.isFinite);
console.log('prod_end min/max:', Math.min(...prodEnd), Math.max(...prodEnd));
const want = [['DACIA', ''], ['RENAULT', 'CLIO'], ['RENAULT', 'KANGOO'], ['SKODA', 'OCTAVIA'], ['PEUGEOT', '301'],
  ['FIAT', 'DOBLO'], ['TOYOTA', 'HILUX'], ['KIA', 'PICANTO'], ['CHERY', ''], ['SEAT', 'IBIZA'], ['HYUNDAI', ''],
  ['CHEVROLET', ''], ['DACIA', 'SANDERO'], ['DACIA', 'LOGAN'], ['VOLKSWAGEN', 'GOLF'], ['ALFA ROMEO', '']];
for (const [mk, md] of want) {
  const f = recs.filter(r => r[1] === mk && (!md || r[2].includes(md)));
  console.log(mk + (md ? '/' + md : ''), '->', f.length, f.slice(0, 2).map(r => r[2]).join(' | '));
}
