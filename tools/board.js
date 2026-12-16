/* ASCEND board builder. Run by .github/workflows/board.yml every 15 minutes, on GitHub only.
   It finds the registry gist ("ASCEND registry") on the game owner's account, reads every fork of it (one per player),
   keeps only the allowed public fields after checking their types and ranges, notes who has messages waiting for whom,
   and writes players.json, which the workflow publishes on the "data" branch for the app to read.
   Usage: node tools/board.js <previous players.json> <output players.json>
   Needs OWNER. GITHUB_TOKEN is optional: public gists can be read without one (60 requests an hour);
   a classic key with no scopes saved as the GIST_READ_TOKEN secret raises the limit. */
const FIELDS = ['pid', 'name', 'level', 'rank', 'title', 'streak', 'weekMissions', 'familiar', 'board', 'updatedAt'];
const RANKS = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'NATIONAL'];
const PID = /^ASC-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/, GIST = /^[0-9a-f]{20,40}$/i, WEEK = /^\d{4}-W\d{2}$/;
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const str = (v, max) => typeof v === 'string' && v.length <= max;

// Returns a clean public profile or null. Anything unexpected is dropped, so a player cannot publish other data.
function sanitize(gist, file, now, keepDays = 7) {
  const f = gist && gist.files && gist.files[file];
  if (!f || f.truncated || typeof f.content !== 'string' || f.content.length > 200000) return null;
  let d; try { d = JSON.parse(f.content); } catch (e) { return null; }
  const p = d && d.profile; if (!p || typeof p !== 'object') return null;
  if (!PID.test(p.pid) || !str(p.name, 24) || !p.name.trim() || !int(p.level, 1, 999) || !RANKS.includes(p.rank)) return null;
  if (!str(p.title || '', 40) || !int(p.streak, 0, 5000) || !int(p.weekMissions, 0, 300) || !str(p.familiar || '', 40) || typeof p.board !== 'boolean') return null;
  if (!WEEK.test(p.week || '')) return null;
  const cut = now - keepDays * 864e5, pending = new Set();
  if (Array.isArray(d.out)) for (const m of d.out) if (m && GIST.test(String(m.to)) && Date.parse(m.at) > cut && pending.size < 50) pending.add(m.to);
  const out = { uid: gist.id };
  for (const k of FIELDS) out[k] = p[k] === undefined ? '' : p[k];
  out.title = p.title || ''; out.familiar = p.familiar || ''; out.updatedAt = str(p.updatedAt, 40) ? p.updatedAt : '';
  out.week = p.week; out.pending = [...pending].filter(x => x !== gist.id);
  return out;
}

async function crawl({ fetch, token, owner, prev = {}, registry = 'ASCEND registry', file = 'ascend.json', now = Date.now() }) {
  // The workflow's own token cannot read gists (GitHub returns 403 for it), so a 403 switches to reading without a token:
  // public gists need none, at up to 60 requests an hour. A GIST_READ_TOKEN secret raises that to 5,000.
  let auth = token || null;
  const api = async path => {
    const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'ascend-board' };
    if (auth) headers.Authorization = 'Bearer ' + auth;
    let r = await fetch('https://api.github.com' + path, { headers });
    if ((r.status === 403 || r.status === 401) && auth) { auth = null; delete headers.Authorization; r = await fetch('https://api.github.com' + path, { headers }); }
    if (r.status === 404) return null;
    if (!r.ok) { let why = ''; try { why = (await r.text()).slice(0, 200); } catch (e) {} throw new Error(`${path}: ${r.status} ${why} (requests left: ${r.headers && r.headers.get ? r.headers.get('x-ratelimit-remaining') : '?'})`); }
    return r.json();
  };
  const result = { v: 1, registry: null, updated: new Date(now).toISOString(), players: [] };
  const mineList = await api(`/users/${encodeURIComponent(owner)}/gists?per_page=100`) || [];
  const regGist = mineList.find(g => g.description === registry && g.files && g.files[file]);
  if (!regGist) return result;
  const reg = result.registry = regGist.id, forks = [];
  for (let page = 1; page <= 30; page++) { const f = await api(`/gists/${reg}/forks?per_page=100&page=${page}`) || []; forks.push(...f); if (f.length < 100) break; }
  const cache = new Map((prev && prev.registry === reg && Array.isArray(prev.players) ? prev.players : []).map(p => [p.uid, p]));
  const seenPid = new Set();
  for (const g of [{ id: reg, updated_at: regGist.updated_at }, ...forks.map(x => ({ id: x.id, updated_at: x.updated_at }))]) {
    if (!GIST.test(g.id)) continue;
    let p = cache.get(g.id);
    if (!p || p._u !== g.updated_at) {
      const full = await api(`/gists/${g.id}`); if (!full) continue;
      if (full.id !== reg && !(full.fork_of && full.fork_of.id === reg)) continue;
      p = sanitize(full, file, now); if (!p) continue; p._u = g.updated_at;
    }
    if (seenPid.has(p.pid)) continue; // the first page to claim an ID keeps it (the owner's registry comes first)
    seenPid.add(p.pid); result.players.push(p);
  }
  return result;
}

module.exports = { crawl, sanitize };

if (require.main === module) {
  const fs = require('fs'), path = require('path');
  const [prevFile, outFile] = process.argv.slice(2);
  let prev = {}; try { prev = JSON.parse(fs.readFileSync(prevFile, 'utf8')); } catch (e) {}
  crawl({ fetch, token: process.env.GITHUB_TOKEN, owner: process.env.OWNER, prev }).then(r => {
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(r));
    console.log(`registry ${r.registry || 'not created yet'}, ${r.players.length} players`);
  }).catch(e => { console.error(e.message); process.exit(1); });
}
