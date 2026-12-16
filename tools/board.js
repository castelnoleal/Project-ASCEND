/* ASCEND board builder. Run by .github/workflows/board.yml every 15 minutes, on GitHub only.
   Players have no GitHub account: each player's app keeps one signed file, p/<id>.json, in the public ASCEND-Online
   repository. This script reads a copy of that repository, keeps only files whose signature matches the player's own
   key (a player's ID is made from that key, so nobody can write a valid file for someone else), keeps only the
   allowed public fields after checking their types and ranges, notes who has messages waiting for whom, and writes
   players.json, which the workflow publishes on the "data" branch for the app to read.
   It also names the game's admin: the ID in the ASCEND_ADMIN_ID setting when the owner set one, otherwise the admin
   already named in the last players.json, otherwise the first valid signed admin/admin.json. Once named, an admin
   stays until the owner changes ASCEND_ADMIN_ID. The app trusts announcements only from that ID, and the board
   hides players listed in admin/mod.json only when that file is signed by that ID.
   Usage: node tools/board.js <previous players.json> <output players.json> <folder with a copy of ASCEND-Online> [admin ID] */
const { webcrypto } = require('crypto');
const subtle = webcrypto.subtle;
const FIELDS = ['pid', 'name', 'level', 'rank', 'title', 'streak', 'weekMissions', 'familiar', 'board', 'updatedAt'];
const RANKS = ['E', 'D', 'C', 'B', 'A', 'S', 'SS', 'SSS', 'NATIONAL'];
const PID = /^ASC-[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/, UID = /^a[0-9a-f]{24}$/, WEEK = /^\d{4}-W\d{2}$/, B64U = /^[A-Za-z0-9_-]{43}$/;
const int = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
const str = (v, max) => typeof v === 'string' && v.length <= max;

// The same check the app makes: the ID is the first 24 hex digits of SHA-256 of the public key, and the signature must match.
async function idFor(pub) { const h = await subtle.digest('SHA-256', new TextEncoder().encode(pub.x + '.' + pub.y)); return 'a' + Buffer.from(h).toString('hex').slice(0, 24); }
async function open(doc, expectUid) {
  try {
    if (!doc || doc.v !== 2 || typeof doc.body !== 'string' || typeof doc.sig !== 'string' || doc.body.length > 200000) return null;
    const b = JSON.parse(doc.body); if (!b || !b.pub || !B64U.test(b.pub.x) || !B64U.test(b.pub.y) || !UID.test(b.uid)) return null;
    if ((await idFor(b.pub)) !== b.uid || (expectUid && b.uid !== expectUid)) return null;
    const k = await subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: b.pub.x, y: b.pub.y, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return (await subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, k, Buffer.from(doc.sig, 'base64'), new TextEncoder().encode(doc.body))) ? b : null;
  } catch (e) { return null; }
}

// Returns a clean public profile or null. Anything unexpected is dropped, so a player cannot publish other data.
function sanitize(b, now, keepDays = 7) {
  const p = b && b.profile; if (!p || typeof p !== 'object') return null;
  if (!PID.test(p.pid) || !str(p.name, 24) || !p.name.trim() || !int(p.level, 1, 999) || !RANKS.includes(p.rank)) return null;
  if (!str(p.title || '', 40) || !int(p.streak, 0, 5000) || !int(p.weekMissions, 0, 300) || !str(p.familiar || '', 40) || typeof p.board !== 'boolean') return null;
  if (!WEEK.test(p.week || '')) return null;
  const cut = now - keepDays * 864e5, pending = new Set();
  if (Array.isArray(b.out)) for (const m of b.out) if (m && UID.test(String(m.to)) && Date.parse(m.at) > cut && pending.size < 50) pending.add(m.to);
  const out = { uid: b.uid };
  for (const k of FIELDS) out[k] = p[k] === undefined ? '' : p[k];
  out.title = p.title || ''; out.familiar = p.familiar || ''; out.updatedAt = str(p.updatedAt, 40) ? p.updatedAt : '';
  out.week = p.week; out.pending = [...pending].filter(x => x !== b.uid);
  return out;
}

const parse = t => { if (typeof t !== 'string' || t.length > 250000) return null; try { return JSON.parse(t); } catch (e) { return null; } };
// Works out who the admin is. adminId: the owner's setting, which always wins. adminDoc: the text of admin/admin.json.
async function pickAdmin({ prev, adminId, adminDoc }) {
  if (UID.test(String(adminId || ''))) return adminId;
  if (prev && UID.test(String(prev.admin || ''))) return prev.admin;
  const b = await open(parse(adminDoc)); return b ? b.uid : null;
}
// The list of players the admin hid from the board, only when admin/mod.json is signed by the admin.
async function hiddenBy(admin, modDoc) {
  if (!admin) return new Set();
  const b = await open(parse(modDoc), admin);
  return new Set(b && Array.isArray(b.hidden) ? b.hidden.filter(x => UID.test(String(x))).slice(0, 5000) : []);
}

// files: [{ name: 'a1b2….json', text }]. prev: the last players.json, so an ID claimed earlier stays with its first owner.
async function build({ files, prev = {}, now = Date.now(), adminId, adminDoc, modDoc }) {
  const result = { v: 2, updated: new Date(now).toISOString(), admin: null, players: [] };
  result.admin = await pickAdmin({ prev, adminId, adminDoc });
  const hidden = await hiddenBy(result.admin, modDoc);
  const owner = new Map((prev && Array.isArray(prev.players) ? prev.players : []).map(p => [p.pid, p.uid]));
  const rows = [];
  for (const f of files) {
    const m = /^(a[0-9a-f]{24})\.json$/.exec(f.name || ''); if (!m || typeof f.text !== 'string' || f.text.length > 250000) continue;
    let doc; try { doc = JSON.parse(f.text); } catch (e) { continue; }
    const b = await open(doc, m[1]); if (!b) continue;
    const p = sanitize(b, now); if (p) rows.push({ p, at: Date.parse(b.at) || 0 });
  }
  rows.sort((x, y) => x.at - y.at); // among new claims, the earliest file wins
  const seen = new Set();
  for (const { p } of rows) {
    const first = owner.get(p.pid);
    if (first && first !== p.uid && rows.some(r => r.p.uid === first)) continue; // the ID already belongs to someone else
    if (seen.has(p.pid)) continue;
    seen.add(p.pid); if (hidden.has(p.uid)) { p.board = false; p.hidden = true; } result.players.push(p);
  }
  return result;
}

module.exports = { build, sanitize, open, idFor, pickAdmin, hiddenBy };

if (require.main === module) {
  const fs = require('fs'), path = require('path');
  const [prevFile, outFile, dataDir, adminArg] = process.argv.slice(2);
  const readOr = f => { try { return fs.readFileSync(f, 'utf8'); } catch (e) { return null; } };
  let prev = {}; try { prev = JSON.parse(fs.readFileSync(prevFile, 'utf8')); } catch (e) {}
  const dir = path.join(dataDir || '.', 'p');
  let names = []; try { names = fs.readdirSync(dir).filter(n => n.endsWith('.json')); } catch (e) {}
  const files = names.map(n => ({ name: n, text: fs.readFileSync(path.join(dir, n), 'utf8') }));
  const adminDoc = readOr(path.join(dataDir || '.', 'admin', 'admin.json')), modDoc = readOr(path.join(dataDir || '.', 'admin', 'mod.json'));
  build({ files, prev, adminId: adminArg || process.env.ASCEND_ADMIN_ID, adminDoc, modDoc }).then(r => {
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    fs.writeFileSync(outFile, JSON.stringify(r));
    console.log(`${files.length} player files read, ${r.players.length} players listed, admin ${r.admin || 'not set yet'}`);
  }).catch(e => { console.error(e.message); process.exit(1); });
}
