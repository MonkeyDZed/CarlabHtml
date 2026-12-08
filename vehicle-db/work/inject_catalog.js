// Injecte le catalogue véhicules (make + model) dans carlab-atelier.html en référence de suggestion.
// Usage: node inject_catalog.js [--inject]
const fs = require('fs');

const DZ_CSV = 'vehicle-db/vehicles_dz.csv';
const HTML = 'carlab-atelier.html';
const OUT_JSON = 'vehicle-db/catalog_make_model.json';

function parseCSV(text) {
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQ) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else inQ = false; }
      else field += c;
    } else if (c === '"') inQ = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.length > 1 || row[0] !== '') rows.push(row);
      row = [];
    } else field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const norm = s => String(s == null ? '' : s).trim().toLowerCase().replace(/\s+/g, ' ');

const rows = parseCSV(fs.readFileSync(DZ_CSV, 'utf8'));
const header = rows[0].map(h => h.replace(/^\uFEFF/, '').trim());
const mi = header.indexOf('make'), oi = header.indexOf('model');
if (mi < 0 || oi < 0) { console.error('colonnes make/model introuvables:', header); process.exit(1); }

const seen = new Set();
const list = [];
let emptyModel = 0, motorStripped = 0, dropped = 0;
for (let r = 1; r < rows.length; r++) {
  const make = (rows[r][mi] || '').trim();
  let model = (rows[r][oi] || '').trim();
  if (!model) { emptyModel++; continue; }
  if (/^MOTOR\s+/i.test(model)) { model = model.replace(/^MOTOR\s+/i, ''); motorStripped++; }
  const s = (make + ' ' + model).replace(/\s+/g, ' ').trim();
  const k = norm(s);
  if (!k) { dropped++; continue; }
  if (seen.has(k)) { dropped++; continue; }
  seen.add(k);
  list.push(s);
}
list.sort((a, b) => a.localeCompare(b, 'fr'));

const json = JSON.stringify(list);
fs.writeFileSync(OUT_JSON, json, 'utf8');

console.log('=== STATS CATALOGUE ===');
console.log('lignes data CSV        :', rows.length - 1);
console.log('modeles vides ignores  :', emptyModel);
console.log('prefixes MOTOR retires :', motorStripped);
console.log('doublons ignores       :', dropped);
console.log('FINAL make+modele      :', list.length);
console.log('taille JSON (Ko)       :', (Buffer.byteLength(json, 'utf8') / 1024).toFixed(1));

const sample = s => list.filter(x => x.toLowerCase().includes(s)).slice(0, 6);
for (const q of ['renault clio', 'dacia', 'dobl', 'hilux', 'picanto', 'caddy', 'tiggo', 'mg3', 'sprinter']) {
  console.log('  ~"' + q + '" ->', sample(q).join(' | ') || '(aucun)');
}

if (process.argv.includes('--inject')) {
  let html = fs.readFileSync(HTML, 'utf8');
  const anchor = '<script>\nconst KEY="carlab_v1"';
  if (!html.includes(anchor)) { console.error('ancre introuvable dans le HTML'); process.exit(1); }
  // idempotent : retire tout bloc catalogue précédent avant de réinsérer
  html = html.replace(/<script>\s*\/\* ===== CATALOGUE VÉHICULES[\s\S]*?<\/script>\r?\n?/, '');
  const block = '<script>/* ===== CATALOGUE VÉHICULES (marché algérien) ===== */\nconst VEHICLE_CATALOG=' + json + ';\n</script>\n' + anchor;
  html = html.replace(anchor, block);
  fs.writeFileSync(HTML, html, 'utf8');
  console.log('=== INJECTION OK dans ' + HTML + ' ===');
} else {
  console.log('(dry-run : passe --inject pour modifier le HTML)');
}
