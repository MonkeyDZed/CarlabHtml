// NHTSA vPIC — fetch models for every relevant make (union of Passenger Car / MPV / Truck makes).
// Public domain data (US Government). No API key required.
//
// Usage: node fetch_models.js <relevant_makes.json> <output_dir>
//   - relevant_makes.json : [{id, name}, ...]  (built from GetMakesForVehicleType car/multipurpose/truck)
//   - output_dir          : where raw per-make API responses are written as {MakeId}.json
//
// Behavior: concurrency 8, up to 3 attempts per make with exponential backoff on
// HTTP 429/5xx / network errors / invalid JSON. Resumable: existing {MakeId}.json files are skipped.
// Also writes models_combined.jsonl (derived convenience file) next to the output dir.

'use strict';
const fs = require('fs');
const path = require('path');
const https = require('https');

const INPUT = process.argv[2] || 'C:/Temp/opencode/relevant_makes.json';
const OUT_DIR = process.argv[3] || path.join(__dirname, 'models');
const CONCURRENCY = 2;           // vPIC automated traffic control returns HTTP 403 when pushed harder
const MAX_ATTEMPTS = 6;
const REQUEST_PACING_MS = 700;   // stagger between request starts across all workers

const RELEVANT = JSON.parse(fs.readFileSync(INPUT, 'utf8'));
fs.mkdirSync(OUT_DIR, { recursive: true });

function fetchJson(url, attempt) {
  attempt = attempt || 1;
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { 'User-Agent': 'carlab-vehicle-db/1.0 (open data collection)' } }, res => {
      const status = res.statusCode;
      if (status === 403 || status === 429 || status >= 500) {
        res.resume();
        if (attempt < MAX_ATTEMPTS) {
          // vPIC rate control: long escalating backoff — 20s, 60s, 180s, 300s, 420s
          const delay = status === 403 ? Math.min(20000 * Math.pow(3, attempt - 1), 420000) : attempt * attempt * 1500;
          setTimeout(() => fetchJson(url, attempt + 1).then(resolve, reject), delay);
        } else reject(new Error('HTTP ' + status + ' (rate limited) after ' + MAX_ATTEMPTS + ' attempts'));
        return;
      }
      if (status !== 200) { res.resume(); reject(new Error('HTTP ' + status)); return; }
      let data = '';
      res.setEncoding('utf8');
      res.on('data', c => { data += c; });
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch (e) {
          if (attempt < MAX_ATTEMPTS) {
            setTimeout(() => fetchJson(url, attempt + 1).then(resolve, reject), attempt * attempt * 1500);
          } else reject(new Error('invalid JSON: ' + e.message));
        }
      });
    });
    req.on('error', e => {
      if (attempt < MAX_ATTEMPTS) {
        setTimeout(() => fetchJson(url, attempt + 1).then(resolve, reject), attempt * attempt * 1500);
      } else reject(e);
    });
    req.setTimeout(30000, () => req.destroy(new Error('timeout after 30s')));
  });
}

(async () => {
  const todo = RELEVANT.filter(mk => !fs.existsSync(path.join(OUT_DIR, mk.id + '.json')));
  console.log('makes to fetch:', todo.length, '(skipping', RELEVANT.length - todo.length, 'already present)');
  const queue = todo.slice();
  const combined = [];
  const errors = [];
  let done = 0;

  // also collect models from files already present (resumability)
  for (const mk of RELEVANT) {
    if (fs.existsSync(path.join(OUT_DIR, mk.id + '.json'))) {
      try {
        const d = JSON.parse(fs.readFileSync(path.join(OUT_DIR, mk.id + '.json'), 'utf8'));
        for (const r of d.Results) combined.push({ make_id: Number(mk.id), make: mk.name, model_id: r.Model_ID, model: r.Model_Name });
      } catch (e) { errors.push({ make: mk.name, error: 'read-existing: ' + e.message }); }
    }
  }

  async function worker() {
    let mk;
    while ((mk = queue.shift()) !== undefined) {
      const url = 'https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeId/' + mk.id + '?format=json';
      try {
        await new Promise(r => setTimeout(r, REQUEST_PACING_MS)); // gentle pacing
        const d = await fetchJson(url);
        fs.writeFileSync(path.join(OUT_DIR, mk.id + '.json'), JSON.stringify(d));
        for (const r of d.Results) combined.push({ make_id: Number(mk.id), make: mk.name, model_id: r.Model_ID, model: r.Model_Name });
      } catch (e) {
        errors.push({ make: mk.name, id: mk.id, error: String(e.message) });
      }
      done++;
      if (done % 25 === 0 || done === todo.length) console.log('progress:', done, '/', todo.length);
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

  const jsonl = combined.map(r => JSON.stringify(r)).join('\n') + '\n';
  fs.writeFileSync(path.join(path.dirname(OUT_DIR), 'models_combined.jsonl'), jsonl);
  console.log('TOTAL models rows:', combined.length);
  console.log('errors:', errors.length);
  if (errors.length) { console.log(JSON.stringify(errors, null, 1)); process.exitCode = 2; }
})();
