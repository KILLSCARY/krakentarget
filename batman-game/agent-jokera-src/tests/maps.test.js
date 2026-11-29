// Checks every map: all task stations, service points and spawn spots must be
// reachable on foot from the meeting table. Run: node tests/maps.test.js
const fs = require('fs'), vm = require('vm'), path = require('path');
const src = f => fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8');
const ctx = { console, Math, Array, Uint8Array, Int32Array, Map, Set, String, JSON, Object };
vm.createContext(ctx);
vm.runInContext(src('00-core.js') + '\n' + src('20-maps.js') + '\nthis.api = { MAPS, setMap, walkable, findPath, spawnPos, get ST() { return ST; }, get MAP() { return MAP; } };', ctx);
const { api } = ctx;
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('  FAIL', msg); } };
api.MAPS.forEach((m, i) => {
  api.setMap(i, false);
  console.log(`${m.name}:`);
  const from = api.spawnPos(0, 8);
  check(api.walkable(from.x, from.y), 'spawn 0 is inside a wall');
  for (let k = 0; k < 10; k++) { const p = api.spawnPos(k, 10); check(api.walkable(p.x, p.y), `spawn ${k}/10 blocked at ${Math.round(p.x)},${Math.round(p.y)}`); }
  const reach = (p, label) => {
    // the target point itself may sit on a prop; look for a walkable spot within 60px
    let best = null;
    for (let r = 0; r <= 60 && !best; r += 6) for (let a = 0; a < 16 && !best; a++) { const x = p.x + Math.cos(a / 16 * Math.PI * 2) * r, y = p.y + Math.sin(a / 16 * Math.PI * 2) * r; if (api.walkable(x, y)) best = { x, y }; }
    check(!!best, `${label} has no walkable floor nearby`);
    if (best) check(api.findPath(from.x, from.y, best.x, best.y).length > 0, `${label} is unreachable`);
  };
  api.ST.forEach(s => { reach(s, 'station «' + s.n + '»'); check(m.rooms[s.room] && s.x >= m.rooms[s.room].x, `station «${s.n}» is outside every room`); });
  reach(m.anti, 'antidote'); reach(m.lab, 'clue analyser'); reach(m.fix, 'light switch');
  m.rooms.forEach(r => reach({ x: r.x + r.w / 2, y: r.y + r.h / 2 + 30 }, 'room «' + r.name + '»'));
  check(api.ST.length === 12, 'expected 12 stations');
});
console.log(fails ? `${fails} problem(s)` : 'all maps OK');
process.exit(fails ? 1 : 0);
