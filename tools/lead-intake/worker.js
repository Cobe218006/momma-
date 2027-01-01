// Lead intake Worker: receives the website's lead form and opens an issue in a PRIVATE GitHub repo.
// Free on Cloudflare Workers. The GitHub token lives only in Worker secrets, never in the page or this repo.
//
// Data minimizing rule: for families (category contains "expecting", "family" or "parent") the free-text
// notes are dropped and only the consent line is kept, so pregnancy details never reach GitHub.

const COLS = ['Contact Name', 'Business', 'Category', 'Phone', 'Email', 'Website', 'City', 'Market', 'Fit Type', 'Why It Fits / Notes', 'Source'];
const MAX = { 'Contact Name': 80, Business: 100, Category: 60, Phone: 30, Email: 120, Website: 200, City: 60, Market: 60, 'Fit Type': 100, 'Why It Fits / Notes': 600, Source: 100 };

const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
// Stop @mentions, issue references and markdown headings from doing anything inside the issue.
const safe = (v) => v.replace(/@/g, '@\u200b').replace(/#/g, '#\u200b').replace(/`/g, "'").replace(/</g, '&lt;');
const isFamily = (c) => /expecting|family|parent/i.test(c);

export function buildIssue(fields) {
  const f = {};
  for (const c of COLS) f[c] = clean(fields[c], MAX[c]);
  if (!f['Contact Name']) return { error: 'name' };
  if (f.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.Email)) f.Email = '';
  if (f.Phone && !/^[\d\s()+.\-]{7,30}$/.test(f.Phone)) f.Phone = '';
  if (!f.Email && !f.Phone) return { error: 'contact' };
  if (f.Website && !/^https:\/\/[^\s<>"']+$/i.test(f.Website)) f.Website = '';
  const test = f.Category === 'Test';
  const consent = /consent/i.test(f['Why It Fits / Notes']);
  if (!test && !consent) return { error: 'consent' };
  const family = isFamily(f.Category);
  if (family) {
    const ts = /\d{4}-\d{2}-\d{2}T[\d:.]+Z/.exec(f['Why It Fits / Notes']);
    f['Why It Fits / Notes'] = 'Consent to contact: ' + (ts ? ts[0] : 'recorded on the form');
  }
  const labels = ['lead', 'needs-review', test ? 'test' : family ? 'family-inquiry' : /applicant/i.test(f.Category) ? 'applicant' : 'partner-lead'];
  const body = COLS.map((c) => '### ' + c + '\n\n' + (f[c] ? safe(f[c]) : '_No response_')).join('\n\n') + '\n';
  return { title: 'Lead: ' + safe(f['Contact Name']) + (f.Category ? ' (' + safe(f.Category) + ')' : ''), body, labels };
}

export default {
  async fetch(req, env) {
    const fail = (s, m) => new Response(m, { status: s });
    if (req.method !== 'POST') return fail(405, 'POST only');
    const origin = req.headers.get('Origin') || '';
    if (!env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN) return fail(403, 'Not allowed');
    const text = await req.text();
    if (text.length > 8000) return fail(413, 'Too large');
    const p = new URLSearchParams(text);
    const fields = {}; for (const c of COLS) fields[c] = p.get(c);
    const issue = buildIssue(fields);
    if (issue.error) return fail(422, 'Missing ' + issue.error);
    if (!env.GH_TOKEN || !env.GH_REPO) return fail(500, 'Not set up');
    const r = await fetch('https://api.github.com/repos/' + env.GH_REPO + '/issues', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + env.GH_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'momma-lead-intake', 'Content-Type': 'application/json', 'X-GitHub-Api-Version': '2022-11-28' },
      body: JSON.stringify(issue),
    });
    return r.ok ? new Response('ok') : fail(502, 'Could not save');
  },
};
