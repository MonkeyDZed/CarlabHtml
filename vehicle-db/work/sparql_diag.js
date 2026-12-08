// Diagnostic: validate SPARQL property usage on a well-known brand (Toyota)
'use strict';
const https = require('https');

function get(url) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, {
      headers: { 'User-Agent': 'carlab-vehicle-db/1.0', 'Accept': 'application/sparql-results+json' }
    }, res => {
      let d = '';
      res.setEncoding('utf8');
      res.on('data', c => d += c);
      res.on('end', () => res.statusCode === 200 ? resolve(JSON.parse(d)) : reject(new Error('HTTP ' + res.statusCode + ' ' + d.slice(0, 200))));
    });
    req.on('error', reject);
    req.setTimeout(60000, () => req.destroy(new Error('timeout')));
  });
}

async function run(name, query) {
  const j = await get('https://query.wikidata.org/sparql?format=json&query=' + encodeURIComponent(query));
  console.log(name, '->', j.results.bindings.length, 'rows;',
    j.results.bindings.slice(0, 5).map(b => Object.values(b).map(v => v.value).join('=')).join(' ; '));
}

(async () => {
  await run('P178 manufacturer=Toyota', `SELECT ?m ?mL WHERE { ?m wdt:P178 wd:Q53268 . ?m rdfs:label ?mL . FILTER(LANG(?mL)='en') } LIMIT 10`);
  await run('P176 producer=Toyota', `SELECT ?m ?mL WHERE { ?m wdt:P176 wd:Q53268 . ?m rdfs:label ?mL . FILTER(LANG(?mL)='en') } LIMIT 10`);
  await run('P178 manufacturer=Lifan Q1465351', `SELECT ?m ?mL WHERE { ?m wdt:P178 wd:Q1465351 . ?m rdfs:label ?mL . FILTER(LANG(?mL)='en') } LIMIT 10`);
  await run('reverse: Lifan P1830? ', `SELECT ?p ?pL WHERE { wd:Q1465351 ?p ?m . ?pL <http://schema.org/about> ?p . } LIMIT 10`);
})().catch(e => console.error('ERR', e.message));
