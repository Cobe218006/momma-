// Builds research.json from PubMed using NCBI's official E-utilities API.
// Runs daily in GitHub Actions. Stores citations and links only, never abstracts.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const BASE = 'https://eutils.ncbi.nlm.nih.gov/entrez/eutils';
const TERM = '(doula[Title/Abstract] OR "continuous support"[Title/Abstract] AND labor[Title/Abstract]) OR "childbirth education"[Title/Abstract] OR "birth preparation"[Title/Abstract] OR "prenatal yoga"[Title/Abstract] OR "perinatal mental health"[Title/Abstract] OR "postpartum support"[Title/Abstract]';
const KEEP = 25;

export function parseSummary(json) {
  const r = json && json.result;
  if (!r || !Array.isArray(r.uids)) return [];
  return r.uids.map((id) => {
    const x = r[id] || {};
    const doi = ((x.articleids || []).find((a) => a.idtype === 'doi') || {}).value || '';
    return {
      pmid: String(id),
      title: String(x.title || '').replace(/\s+/g, ' ').trim(),
      journal: String(x.fulljournalname || x.source || '').trim(),
      date: String(x.pubdate || '').trim(),
      authors: (x.authors || []).slice(0, 3).map((a) => a.name).join(', '),
      doi,
      url: 'https://pubmed.ncbi.nlm.nih.gov/' + id + '/',
    };
  }).filter((i) => i.title);
}

export function build(items, now = new Date()) {
  const body = JSON.stringify(items);
  return { generatedAt: now.toISOString(), source: 'PubMed (NCBI E-utilities)', sha256: createHash('sha256').update(body).digest('hex'), items };
}

async function get(path) {
  const res = await fetch(BASE + path + '&tool=momma-mindframe&retmode=json');
  if (!res.ok) throw new Error('PubMed request failed: ' + res.status);
  return res.json();
}

async function main() {
  const search = await get('/esearch.fcgi?db=pubmed&sort=pub+date&retmax=' + KEEP + '&term=' + encodeURIComponent(TERM));
  const ids = (search.esearchresult && search.esearchresult.idlist) || [];
  if (!ids.length) throw new Error('No results, keeping the existing file');
  const sum = await get('/esummary.fcgi?db=pubmed&id=' + ids.join(','));
  sum.result.uids = ids; // keep newest-first order
  const out = build(parseSummary(sum));
  if (!out.items.length) throw new Error('Nothing parsed, keeping the existing file');
  let prev = {};
  try { prev = JSON.parse(readFileSync('research.json', 'utf8')); } catch (e) {}
  if (prev.sha256 === out.sha256) { console.log('No change'); return; }
  writeFileSync('research.json', JSON.stringify(out, null, 2) + '\n');
  console.log('Updated with ' + out.items.length + ' articles');
}

if (process.argv[1] && process.argv[1].endsWith('update-research.mjs')) main().catch((e) => { console.error(e.message); process.exit(1); });
