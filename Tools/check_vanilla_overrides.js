// Check that BBB prefabs which inherit vanilla prefabs still line up with the current game data.
//
// A scenario's depots/helipads (Prefabs/BBB/StaticServices) and HQs (Prefabs/BBB/StaticBases) are child
// prefabs of vanilla compositions. Their overrides (storage limits, nudged props) target vanilla child IDs.
// If a game update renames or removes one of those children, the override silently stops applying.
// The same is true for world-layer overrides on placements of these prefabs.
//
// Run after every game update (read-only):
//   1. Extract vanilla prefab text from the game data, e.g. in PowerShell:
//        foreach ($p in Get-ChildItem "<Arma Reforger>\addons\data\data*.pak") {
//          .\Tools\extract_pak_text.ps1 -Pak $p.FullName -OutDir "<vanilla dir>" -Extensions '.et' }
//   2. node Tools/check_vanilla_overrides.js "<vanilla dir>" "<scenario addon folder>"
// Exit code 0 = every override target exists; 1 = something to fix (listed).
const fs = require('fs'), path = require('path');
const [vanDir, addonDir] = process.argv.slice(2);
if (!vanDir || !addonDir) { console.error('usage: node check_vanilla_overrides.js <vanilla extract dir> <addon dir>'); process.exit(2); }

function parse(text) {
  const root = { h: null, items: [] }, st = [root];
  for (const raw of text.split('\n')) {
    const l = raw.trim(); if (!l) continue;
    if (l === '}') { st.pop(); continue; }
    if (l.endsWith('{')) { const n = { h: l.slice(0, -1).trim(), items: [] }; st[st.length - 1].items.push(n); st.push(n); continue; }
    st[st.length - 1].items.push(l);
  }
  return root.items;
}
const idOf = n => { for (const it of n.items) if (typeof it === 'string') { const m = it.match(/^ID "([0-9A-F]+)"$/); if (m) return m[1]; } return null; };
const refOf = h => { const m = h && h.match(/:\s*"\{[0-9A-F]+\}([^"]+)"/); return m ? m[1] : null; };

// Resolve a resource path to a file: the addon first (it may hold its own child prefabs), then vanilla.
const fileFor = p => [path.join(addonDir, p), path.join(vanDir, p)].find(f => fs.existsSync(f));
const cache = new Map();
// All entity IDs that exist anywhere in the prefab tree of `p` (own file, its parents, nested prefabs).
function treeIds(p, seen = new Set()) {
  if (cache.has(p)) return cache.get(p);
  const ids = new Set(); if (seen.has(p)) return ids; seen.add(p);
  const f = fileFor(p); if (!f) { cache.set(p, null); return null; }
  const walk = items => { for (const it of items) { if (typeof it === 'string') continue; const id = idOf(it); if (id) ids.add(id);
    const r = refOf(it.h); if (r) { const sub = treeIds(r, seen); if (sub) sub.forEach(x => ids.add(x)); } walk(it.items); } };
  const top = parse(fs.readFileSync(f, 'utf8'));
  for (const n of top) { const r = refOf(n.h); if (r) { const sub = treeIds(r, seen); if (sub) sub.forEach(x => ids.add(x)); } walk(n.items); }
  cache.set(p, ids); return ids;
}
// Override blocks: entity blocks with an ID and no prefab reference (they refer to an inherited child).
function overrideIds(items, out = []) {
  for (const it of items) { if (typeof it === 'string') continue; const id = idOf(it);
    if (id && !refOf(it.h) && /Entity$|^\w+$/.test(it.h || '')) out.push(id);
    if (!refOf(it.h)) overrideIds(it.items, out); }
  return out;
}

const problems = []; let checked = 0;
// 1. BBB prefabs that inherit a vanilla prefab
for (const dir of ['Prefabs/BBB/StaticServices', 'Prefabs/BBB/StaticBases']) {
  const d = path.join(addonDir, dir); if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d).filter(x => x.endsWith('.et'))) {
    const top = parse(fs.readFileSync(path.join(d, f), 'utf8'))[0]; const parent = refOf(top.h);
    if (!parent || !fs.existsSync(path.join(vanDir, parent))) continue;
    const ids = treeIds(parent);
    for (const id of overrideIds(top.items)) { checked++; if (!ids.has(id)) problems.push(`${dir}/${f}: override target ${id} not found in vanilla ${parent}`); }
  }
}
// 2. World-layer overrides on placements of BBB prefabs
const worlds = path.join(addonDir, 'Worlds');
const layers = []; (function w(p) { if (!fs.existsSync(p)) return; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const f = path.join(p, e.name); if (e.isDirectory()) w(f); else if (/\.layer$/.test(e.name)) layers.push(f); } })(worlds);
for (const lf of layers) {
  for (const n of parse(fs.readFileSync(lf, 'utf8'))) {
    const r = refOf(n.h); if (!r || !r.startsWith('Prefabs/BBB/')) continue;
    const ids = treeIds(r); if (!ids) { problems.push(`${path.basename(lf)}: cannot resolve ${r}`); continue; }
    for (const id of overrideIds(n.items)) { checked++; if (!ids.has(id)) problems.push(`${path.basename(lf)}: override on ${path.basename(r)} targets ${id}, which no longer exists`); }
  }
}
console.log(`checked ${checked} override targets`);
problems.forEach(p => console.log('  ' + p));
console.log(problems.length ? `${problems.length} problem(s)` : 'all override targets exist');
process.exit(problems.length ? 1 : 0);
