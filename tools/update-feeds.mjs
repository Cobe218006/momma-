// Builds articles.json from the RSS or Atom feeds listed in feeds.json.
// YouTube channel feeds work too: https://www.youtube.com/feeds/videos.xml?channel_id=ID
// Stores a title, a short plain-text snippet, the date and the link. It never copies full articles.
import { readFileSync, writeFileSync } from 'node:fs';

const MAX_PER_FEED = 8, MAX_TOTAL = 40;
const ents = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'", '&apos;': "'", '&nbsp;': ' ' };
export const text = (s) => String(s || '')
  .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&(amp|lt|gt|quot|apos|nbsp|#39);/g, (m) => ents[m] || m)
  .replace(/\s+/g, ' ').trim();
const tag = (block, name) => { const m = block.match(new RegExp('<' + name + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + name + '>', 'i')); return m ? m[1] : ''; };
const https = (u) => { u = text(u); return /^https:\/\/[^\s<>"']+$/i.test(u) ? u : ''; };

export function parseFeed(xml, name, kind) {
  const blocks = String(xml || '').match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  return blocks.slice(0, MAX_PER_FEED).map((b) => {
    let link = https(tag(b, 'link'));
    if (!link) { const m = b.match(/<link[^>]*?href="([^"]+)"/i); link = m ? https(m[1].replace(/&amp;/g, '&')) : ''; }
    const date = text(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date'));
    const snip = text(tag(b, 'media:description') || tag(b, 'description') || tag(b, 'summary') || tag(b, 'content')).slice(0, 220);
    const isVideo = kind === 'video' || /youtube\.com\/watch|youtu\.be\//i.test(link);
    return { title: text(tag(b, 'title')).slice(0, 160), snippet: snip, date, url: link, source: name, kind: isVideo ? 'video' : 'article' };
  }).filter((i) => i.title && i.url);
}

const ts = (d) => { const t = Date.parse(d); return Number.isNaN(t) ? 0 : t; };

async function main() {
  let feeds = [];
  try { feeds = JSON.parse(readFileSync('feeds.json', 'utf8')); } catch (e) {}
  feeds = feeds.filter((f) => f && /^https:\/\//.test(f.url || '')).slice(0, 20);
  if (!feeds.length) { console.log('No feeds listed in feeds.json'); return; }
  let all = [];
  for (const f of feeds) {
    try {
      const res = await fetch(f.url, { headers: { 'user-agent': 'momma-mindframe-feed/1.0' } });
      if (!res.ok) { console.error(f.name + ': ' + res.status); continue; }
      all = all.concat(parseFeed(await res.text(), String(f.name || 'Feed').slice(0, 60), f.kind));
    } catch (e) { console.error((f.name || f.url) + ': ' + e.message); }
  }
  const seen = new Set();
  all = all.filter((i) => !seen.has(i.url) && seen.add(i.url)).sort((a, b) => ts(b.date) - ts(a.date)).slice(0, MAX_TOTAL);
  if (!all.length) { console.log('No items fetched, keeping the existing file'); return; }
  writeFileSync('articles.json', JSON.stringify({ generatedAt: new Date().toISOString(), items: all }, null, 1) + '\n');
  console.log('Wrote ' + all.length + ' items');
}
if (process.argv[1] && process.argv[1].endsWith('update-feeds.mjs')) main().catch((e) => { console.error(e.message); process.exit(1); });
