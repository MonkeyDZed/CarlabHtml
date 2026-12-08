// Wikidata SPARQL: all models (P178 manufacturer) for the DZ-priority brands missing from other sources.
// Result saved raw to vehicle-db/raw/wikidata/. Wikidata data: CC0 1.0.
'use strict';
const https = require('https');
const fs = require('fs');
const path = require('path');

const QUERY = `SELECT ?make ?makeLabel ?model ?modelLabel ?inception ?discontinued WHERE {
  VALUES ?make { wd:Q1617677 wd:Q1855184 wd:Q1465351 wd:Q197541 wd:Q2381695 wd:Q50379347 wd:Q98145436 wd:Q545579 }
  ?model wdt:P176 ?make .
  OPTIONAL { ?model wdt:P571 ?inception. }
  OPTIONAL { ?model wdt:P2669 ?discontinued. }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en". }
}`;

function get(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: {
        'User-Agent': 'carlab-vehicle-db/1.0 (open data collection)',
        'Accept': 'application/sparql-results+json'
      }
    }, res => {
      let d = '';
      res.setEncoding('utf8');
      res.on('data', c => d += c);
      res.on('end', () => {
        if (res.statusCode === 200) resolve(d);
        else reject(new Error('HTTP ' + res.statusCode + ' — ' + d.slice(0, 300)));
      });
    });
    req.on('error', reject);
    req.setTimeout(120000, () => req.destroy(new Error('timeout')));
  });
}

(async () => {
  const url = 'https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(QUERY);
  const raw = await get(url);
  const outDir = path.join(__dirname, '..', 'raw', 'wikidata');
  fs.mkdirSync(outDir, { recursive: true });
  fs.writeFileSync(path.join(outDir, 'wikidata_dz_missing_brands.json'), raw);
  const j = JSON.parse(raw);
  const rows = j.results.bindings;
  console.log('SPARQL rows:', rows.length);
  const byMake = {};
  for (const r of rows) {
    const make = (r.makeLabel && r.makeLabel.value) || r.make.value;
    const model = (r.modelLabel && r.modelLabel.value) || r.model.value;
    const inc = r.inception ? r.inception.value.slice(0, 4) : '';
    const disc = r.discontinued ? r.discontinued.value.slice(0, 4) : '';
    (byMake[make] = byMake[make] || []).push(model + (inc ? ' [' + inc + (disc ? '-' + disc : '') + ']' : ''));
  }
  for (const [m, arr] of Object.entries(byMake)) console.log(m, '->', arr.length, ':', arr.slice(0, 12).join(' | '));
})().catch(e => { console.error('FAILED:', e.message); process.exit(1); });
