// Fetch raw wikitext of Wikipedia pages for DZ-relevant brands that are thin in other sources.
// Pages are saved unmodified as JSON (action API revisions content). Wikipedia text: CC BY-SA 4.0 (en).
'use strict';
const https = require('https');
const fs = require('fs');
const path = require('path');

const PAGES = [
  ['en', 'Gonow']
];

function get(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'carlab-vehicle-db/1.0 (open data collection)' } }, res => {
      let d = '';
      res.setEncoding('utf8');
      res.on('data', c => d += c);
      res.on('end', () => res.statusCode === 200 ? resolve(d) : reject(new Error('HTTP ' + res.statusCode)));
    });
    req.on('error', reject);
    req.setTimeout(60000, () => req.destroy(new Error('timeout')));
  });
}

(async () => {
  const outDir = path.join(__dirname, '..', 'raw', 'wikipedia');
  fs.mkdirSync(outDir, { recursive: true });
  for (const [lang, title] of PAGES) {
    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&format=json&titles=` +
      encodeURIComponent(title);
    try {
      const raw = await get(url);
      const file = title.replace(/[^\w]+/g, '_') + '_' + lang + '.json';
      fs.writeFileSync(path.join(outDir, file), raw);
      const j = JSON.parse(raw);
      const pages = j.query.pages;
      const pg = Object.values(pages)[0];
      const len = pg.revisions ? pg.revisions[0].slots.main['*'].length : 0;
      console.log(lang, title, '->', pg.missing !== undefined ? 'MISSING PAGE' : 'ok, wikitext ' + len + ' chars, saved to ' + file);
    } catch (e) { console.error(lang, title, 'FAILED', e.message); }
  }
})();
