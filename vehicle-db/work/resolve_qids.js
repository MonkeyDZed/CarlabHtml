// Resolve Wikidata QIDs for the DZ brands missing from all other sources.
// Uses the public wbsearchentities API (no key, no account). Wikidata data is CC0.
'use strict';
const https = require('https');
const fs = require('fs');
const path = require('path');

const TARGETS = ['Higer', 'Soueast', 'Lifan', 'Gonow', 'SNVI', 'Kaiyi', 'Jetour', 'JAC Motors'];

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': 'carlab-vehicle-db/1.0 (open data collection; contact: local)' } }, res => {
      let d = '';
      res.setEncoding('utf8');
      res.on('data', c => d += c);
      res.on('end', () => res.statusCode === 200 ? resolve(d) : reject(new Error('HTTP ' + res.statusCode + ' ' + url)));
    }).on('error', reject);
  });
}

(async () => {
  const out = {};
  for (const name of TARGETS) {
    const url = 'https://www.wikidata.org/w/api.php?action=wbsearchentities&search=' +
      encodeURIComponent(name) + '&language=en&format=json&limit=5';
    try {
      const j = JSON.parse(await get(url));
      out[name] = (j.search || []).map(s => ({ id: s.id, label: s.label, desc: s.description }));
    } catch (e) { out[name] = { error: String(e.message) }; }
  }
  fs.writeFileSync(path.join(__dirname, 'wikidata_qids.json'), JSON.stringify(out, null, 2));
  for (const [k, v] of Object.entries(out)) {
    console.log(k, '=>', Array.isArray(v) ? v.map(x => x.id + ' (' + (x.desc || '') + ')').join(' ; ') : JSON.stringify(v));
  }
})();
