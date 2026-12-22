// Builds data/cards.json from data/data.sql so the app and the database share one source.
// Usage: node scripts/build-cards-json.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sql = fs.readFileSync(path.join(root, 'data/data.sql'), 'utf8');

const COLUMNS = [
  'id', 'game', 'set_name', 'card_name', 'card_number', 'year', 'variety', 'grader',
  'cert_number', 'grade', 'rarity', 'price_cents', 'population', 'story', 'image_url', 'price_history',
];

// Reads one SQL literal starting at i. Returns [value, nextIndex].
function readLiteral(s, i) {
  if (s[i] === "'") {
    let out = '';
    i++;
    for (;;) {
      if (s[i] === "'" && s[i + 1] === "'") { out += "'"; i += 2; continue; }
      if (s[i] === "'") { i++; break; }
      out += s[i++];
    }
    if (s.startsWith('::jsonb', i)) { i += 7; return [JSON.parse(out), i]; }
    return [out, i];
  }
  let j = i;
  while (s[j] !== ',' && s[j] !== ')') j++;
  const raw = s.slice(i, j).trim();
  return [raw === 'null' ? null : Number(raw), j];
}

function toCard(r) {
  return {
    id: r.id,
    game: r.game,
    setName: r.set_name,
    cardName: r.card_name,
    cardNumber: r.card_number,
    year: r.year,
    variety: r.variety,
    grader: r.grader,
    certNumber: r.cert_number,
    grade: r.grade,
    rarity: r.rarity,
    priceCents: r.price_cents,
    population: r.population,
    story: r.story,
    imageUrl: r.image_url,
    priceHistory: r.price_history.map((p) => ({ date: p.date, priceCents: p.price_cents })),
  };
}

const rows = [];
const chunks = sql.split(/insert into cards \([^)]*\) values/).slice(1);
for (const chunk of chunks) {
  let i = 0;
  for (;;) {
    while (i < chunk.length && chunk[i] !== '(' && chunk[i] !== ';') i++;
    if (i >= chunk.length || chunk[i] === ';') break;
    i++;
    const values = [];
    while (chunk[i] !== ')') {
      while (chunk[i] === ' ' || chunk[i] === ',') i++;
      const [v, next] = readLiteral(chunk, i);
      values.push(v);
      i = next;
      while (chunk[i] === ' ') i++;
    }
    i++;
    if (values.length !== COLUMNS.length) throw new Error(`row ${rows.length + 1}: ${values.length} values`);
    rows.push(toCard(Object.fromEntries(COLUMNS.map((c, k) => [c, values[k]]))));
  }
}

rows.sort((a, b) => (a.id < b.id ? -1 : 1));
fs.writeFileSync(path.join(root, 'data/cards.json'), JSON.stringify(rows, null, 2) + '\n');
console.log(`cards=${rows.length}`);
