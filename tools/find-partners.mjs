// Finds new local referral partners from the CMS NPI Registry (official public API).
// Writes leads/new-YYYY-MM-DD.csv in the 11 CRM columns and remembers who it has already listed.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const API = 'https://npiregistry.cms.hhs.gov/api/?version=2.1';
const PER_DAY = 25;
const PLACES = [['Las Vegas', 'NV', 'Las Vegas'], ['Henderson', 'NV', 'Las Vegas'], ['Phoenix', 'AZ', 'Phoenix AZ'], ['Salt Lake City', 'UT', 'Utah'], ['Los Angeles', 'CA', 'California']];
const KINDS = [
  ['NPI-2', 'Obstetrics & Gynecology', 'OB/GYN practice'],
  ['NPI-2', 'Birth Center', 'Birth center'],
  ['NPI-1', 'Midwife', 'Midwife'],
  ['NPI-1', 'Lactation Consultant', 'Lactation consultant'],
];
export const COLS = ['Contact Name', 'Business', 'Category', 'Phone', 'Email', 'Website', 'City', 'Market', 'Fit Type', 'Why It Fits / Notes', 'Source'];

const clean = (v) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim();
export function guard(v) { v = clean(v); return /^[=+\-@]/.test(v) ? "'" + v : v; } // stop spreadsheet formulas
export function csvLine(a) { return a.map((v) => '"' + guard(v).replace(/"/g, '""') + '"').join(','); }

export function toRow(rec, kindLabel, market) {
  const b = rec.basic || {};
  const loc = (rec.addresses || []).find((a) => a.address_purpose === 'LOCATION') || (rec.addresses || [])[0] || {};
  const org = clean(b.organization_name);
  const person = [b.first_name, b.last_name].filter(Boolean).map(clean).join(' ');
  const tax = ((rec.taxonomies || []).find((t) => t.primary) || (rec.taxonomies || [])[0] || {}).desc || '';
  const name = org || person;
  if (!name) return null;
  const phone = clean(loc.telephone_number);
  return [org ? (person || 'Front desk') : person, org, 'Referral partner \u2013 ' + kindLabel, phone, '', '', clean(loc.city), market,
    'Partner \u2013 registry listing', 'Listed in the CMS NPI Registry' + (tax ? ' as ' + clean(tax) : '') + ' in ' + clean(loc.city) + ', ' + clean(loc.state) + '. No email or website on record. Confirm fit and contact details before outreach. NPI ' + clean(rec.number) + '.',
    'CMS NPI Registry daily feed'];
}

async function fetchKind(type, tax, city, state) {
  const url = API + '&enumeration_type=' + type + '&taxonomy_description=' + encodeURIComponent(tax) + '&city=' + encodeURIComponent(city) + '&state=' + state + '&limit=50';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Registry request failed: ' + res.status);
  const j = await res.json();
  return Array.isArray(j.results) ? j.results : [];
}

async function main() {
  const day = new Date().toISOString().slice(0, 10);
  mkdirSync('leads', { recursive: true });
  let seen = [];
  try { seen = JSON.parse(readFileSync('leads/seen.json', 'utf8')); } catch (e) {}
  const have = new Set(seen);
  const rows = [], fresh = [];
  outer: for (const [city, state, market] of PLACES) {
    for (const [type, tax, label] of KINDS) {
      let recs = [];
      try { recs = await fetchKind(type, tax, city, state); } catch (e) { console.error(e.message); continue; }
      for (const r of recs) {
        const id = String(r.number || '');
        if (!id || have.has(id)) continue;
        const row = toRow(r, label, market);
        if (!row) continue;
        have.add(id); fresh.push(id); rows.push(row);
        if (rows.length >= PER_DAY) break outer;
      }
    }
  }
  if (!rows.length) { console.log('No new partners today'); return; }
  writeFileSync('leads/new-' + day + '.csv', [csvLine(COLS)].concat(rows.map(csvLine)).join('\n') + '\n');
  writeFileSync('leads/seen.json', JSON.stringify(Array.from(have)));
  console.log('Wrote ' + rows.length + ' new partner leads');
}

if (process.argv[1] && process.argv[1].endsWith('find-partners.mjs')) main().catch((e) => { console.error(e.message); process.exit(1); });
