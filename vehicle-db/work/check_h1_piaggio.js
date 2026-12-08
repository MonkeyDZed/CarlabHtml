'use strict';
const fs = require('fs');
const rows = fs.readFileSync('vehicle-db/raw/github/vehiclesdb_vehicles.csv', 'utf8').split(/\r?\n/).filter(Boolean);
console.log('PIAGGIO vehiclesdb (all kinds):');
for (const r of rows) {
  const c = r.split(',');
  if (/piaggio/i.test(c[2])) console.log(' ', c[0], '|', c[2], '|', c[4]);
}
console.log('HYUNDAI H1 variants vehiclesdb:');
for (const r of rows) {
  const c = r.split(',');
  if (c[2] === 'Hyundai' && /h-?1$|i800|starex/i.test(c[4])) console.log(' ', c[0], '|', c[4]);
}
const el = fs.readFileSync('vehicle-db/raw/github/elyesder_csvdata.csv', 'utf8').split(/\r?\n/).filter(Boolean)
  .map(l => l.split(',').map(c => c.replace(/^"|"$/g, '')));
const ehy = el.filter(r => r[1] === 'HYUNDAI' && /H-?1$|I800|STAREX/i.test(r[2]));
console.log('HYUNDAI H1 variants elyesder:', ehy.map(r => r[2]).join(', '));
