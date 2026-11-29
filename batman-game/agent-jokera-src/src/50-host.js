// ====================================================================
//  HOST: authoritative rules. Everything public goes into HG (published as
//  the host's presence field `g`, using player indices to stay small);
//  secrets stay in HS on the host's machine and reach each player sealed.
// ====================================================================
let HG = null;
const HS = {};
function resetHost() {
  Object.assign(HS, {
    last: new Map(), pending: new Set(), blobs: new Map(), keys: new Map(),
    team: new Map(), role: new Map(), orig: new Map(),          // peer -> 'crew'|'tr'|'jest', role id, starting role id
    inf: new Map(), immune: new Set(), vac: new Map(), blocked: new Map(),
    traps: new Map(), trapCd: new Map(), kcd: new Map(), sabCd: 0,
    done: new Map(), cards: new Map(), cardId: 0, fxId: 0, psVer: 0,
    dirty: false, sendT: 0, tlShown: -1,
  });
}
resetHost();
function hostPublish() { HS.dirty = false; setPres({ g: JSON.parse(JSON.stringify(HG)) }); }
const hIdx = peer => HG.pl.indexOf(peer);
const hAlive = peer => !(HG && HG.dd || []).includes(hIdx(peer));
const hTeam = peer => HS.team.get(peer);
const canCatch = peer => { const t = hTeam(peer); return (t === 'crew' || t === 'jest') && hAlive(peer) && !HS.inf.has(peer); };
function defaultCfg() { return { tr: 1, map: 0, roles: ['det', 'med', 'eng', 'bomb'] }; }
function lobbyState(cfg) { return { ph: 'lobby', code, pl: [], nm: [], cl: [], cfg: cfg || defaultCfg(), ep: 0, map: (cfg || defaultCfg()).map }; }

function hostStart() {
  if (!amHost() || !HG) return;
  const ps = gamePeers().filter(p => p.presence.k || p.presence.bot);
  if (ps.length < 4) { toast('Нужно минимум 4 игрока'); return; }
  const cfg = HG.cfg;
  setMap(cfg.map);
  const pl = shuffle(ps.map(p => p.peer)).slice(0, 10);
  const nTr = Math.min(cfg.tr, pl.length >= 7 ? 2 : 1);
  resetHost();
  const roles = assignRoles(pl, nTr, cfg.roles || []);
  for (const p of pl) {
    const r = roles.get(p);
    HS.role.set(p, r); HS.orig.set(p, r); HS.team.set(p, teamOf(r));
    HS.keys.set(p, ps.find(x => x.peer === p).presence.k || '');
    if (r === 'med') HS.vac.set(p, 1);
    if (teamOf(r) === 'tr') { HS.kcd.set(p, 12); HS.trapCd.set(p, 15); }
  }
  HS.sabCd = 20;
  const info = p => ps.find(x => x.peer === p).presence;
  HG = { ph: 'play', code, ep: Math.floor(Math.random() * 1e9), map: cfg.map | 0, pl,
    nm: pl.map(p => cleanName(info(p).n)), cl: pl.map(p => info(p).c | 0),
    tk: pl.map(() => shuffle([...ST.keys()]).slice(0, TASKS_PER)), tot: 0, dn: 0, dd: [], cards: [], hints: [], ix: null, sx: null,
    tl: 0, mn: 0, sb: 0, em: [], cfg, hk: myPub, ps: pl.map(() => ''), bots: botMode() ? 1 : 0 };
  hostTasks();
  hostSealAll().then(() => { HS.dirty = true; hostPublish(); });
}

// Re-seal every player's private status: team, role, mates, infection
// timer, ability charges, and what the Joker's team needs to know.
async function hostSealAll() {
  if (!HG || !HG.pl) return;
  const v = ++HS.psVer, ep = HG.ep;
  const trIdx = HG.pl.filter(p => hTeam(p) === 'tr').map(hIdx);
  const traps = [...HS.traps.values()].map(t => [Math.round(t.x), Math.round(t.y)]);
  await Promise.all(HG.pl.map(async (peer, i) => {
    const k = HS.keys.get(peer); if (!k) return;
    const r = hTeam(peer), st = { ep, v, r, s: HS.role.get(peer), m: r === 'tr' ? trIdx.filter(j => j !== i) : [], inf: Math.ceil(HS.inf.get(peer) || 0) };
    if (HS.vac.has(peer)) st.u = HS.vac.get(peer);
    if (r === 'tr') { st.x = [...HS.inf.keys()].map(hIdx); st.tp = traps; st.bl = HS.blocked.get(peer) || 0; }
    const sealed = await seal(k, st, 110);
    if (HG && HG.ep === ep && HS.psVer === v) HG.ps[i] = sealed;
  }));
  HS.dirty = true;
}
function hostTasks() {
  let dn = 0, tot = 0;
  HG.pl.forEach(p => { if (hTeam(p) === 'crew') { tot += TASKS_PER; dn += HS.done.get(p) || 0; } });
  if (dn !== HG.dn || tot !== HG.tot) { HG.dn = dn; HG.tot = tot; HS.dirty = true; }
}

function hostTick(dt) {
  if (!HG) return;
  const ps = gamePeers();
  if (HG.ph === 'lobby') {
    const pl = ps.map(p => p.peer), nm = ps.map(p => cleanName(p.presence.n)), cl = ps.map(p => p.presence.c | 0);
    if (JSON.stringify([pl, nm, cl]) !== JSON.stringify([HG.pl, HG.nm, HG.cl])) { HG.pl = pl; HG.nm = nm; HG.cl = cl; HS.dirty = true; }
  } else if (HG.ph === 'play' || HG.ph === 'meet' || HG.ph === 'eject') {
    const here = new Set(ps.map(p => p.peer));
    HG.pl.forEach((peer, i) => { if (!here.has(peer) && !HG.dd.includes(i)) { HG.dd.push(i); HS.inf.delete(peer); HS.traps.delete(peer); HS.dirty = true; } });
    hostBlobs(ps);
  }
  if (HG.ph === 'play') {
    for (const m of [HS.kcd, HS.trapCd]) for (const [p, v] of m) if (v > 0) m.set(p, v - dt);
    if (HS.sabCd > 0) HS.sabCd -= dt;
    if (HG.sb > 0) { HG.sb = Math.max(0, HG.sb - dt); if (Math.ceil(HG.sb) !== HS.tlShown) { HS.tlShown = Math.ceil(HG.sb); HS.dirty = true; } }
    hostTraps();
    // infections run out: the agent quietly switches sides
    let turned = false;
    for (const [p, t] of HS.inf) {
      const nt = t - dt;
      if (nt > 0) { HS.inf.set(p, nt); continue; }
      HS.inf.delete(p); HS.team.set(p, 'tr'); HS.role.set(p, 'tr'); HS.kcd.set(p, 10); turned = true;
      botEvent({ type: 'turn', peer: p });
    }
    if (turned) { hostTasks(); hostSealAll(); }
    hostWin();
  } else if (HG.ph === 'meet') {
    HG.tl -= dt;
    if (Math.ceil(HG.tl) !== HS.tlShown) { HS.tlShown = Math.ceil(HG.tl); HS.dirty = true; }
    const alive = HG.pl.map((p, i) => i).filter(i => !HG.dd.includes(i));
    const votes = {};
    for (const p of ps) { const i = hIdx(p.peer); if (!alive.includes(i)) continue; const v = p.presence.v; if (typeof v === 'string' && v.startsWith(HG.mn + ':')) votes[i] = v.slice(String(HG.mn).length + 1); }
    if (Object.keys(votes).length >= alive.length || HG.tl <= 0) hostTally(votes);
  } else if (HG.ph === 'eject') {
    HG.tl -= dt;
    if (HG.tl <= 0) {
      if (HG.rs && HG.rs.jest) return hostEnd('jest');
      HG.ph = 'play'; HG.tl = 0; for (const [p] of HS.kcd) HS.kcd.set(p, 15); HS.dirty = true; hostWin();
    }
  }
  HS.sendT -= dt;
  if (HS.dirty && HS.sendT <= 0) { HS.sendT = .1; hostPublish(); }
}
// a hidden gas trap goes off under the first agent who steps on it
function hostTraps() {
  for (const [owner, t] of HS.traps) {
    if (!hAlive(owner)) { HS.traps.delete(owner); hostSealAll(); continue; }
    const victim = HG.pl.find(p => canCatch(p) && dist(posOf(p) || { x: 1e9, y: 0 }, t) < TRAP_R);
    if (victim) { HS.traps.delete(owner); hostInfect(owner, victim, true); }
  }
}
function hostBlobs(ps) {
  for (const p of ps) {
    if (p.presence.bot || !HG.pl.includes(p.peer)) continue;
    const b = p.presence.b, k = p.presence.k;
    if (!b || !k || HS.blobs.get(p.peer) === b || HS.pending.has(p.peer)) continue;
    HS.pending.add(p.peer);
    const peer = p.peer;
    unseal(k, b).then(obj => { HS.blobs.set(peer, b); hostAct(peer, obj); }).catch(() => HS.blobs.set(peer, b)).finally(() => HS.pending.delete(peer));
  }
}
function posOf(peer) { const p = peersAll().find(x => x.peer === peer); return p && p.presence ? { x: +p.presence.x || 0, y: +p.presence.y || 0 } : null; }

// One player's cumulative action record arrived; apply whatever is new.
// Counters only grow, so a missed update never loses an action.
function hostAct(peer, o) {
  if (!HG || o.ep !== HG.ep) return;
  const L = HS.last.get(peer) || {};
  const fresh = k => (o[k] | 0) > (L[k] | 0);
  const i = hIdx(peer), alive = hAlive(peer), team = hTeam(peer), role = HS.role.get(peer), pos = posOf(peer);
  if (team === 'crew' && Array.isArray(o.t)) { HS.done.set(peer, new Set(o.t.filter(t => (HG.tk[i] || []).includes(t))).size); hostTasks(); }
  if (HG.ph === 'play' && pos && alive) {
    if (fresh('kn') && team === 'tr' && (HS.kcd.get(peer) || 0) <= 0) {
      const tg = HG.pl[o.kt | 0], tp = tg && posOf(tg);
      if (tp && dist(pos, tp) <= INF_RANGE + 30) hostInfect(peer, tg, false);
    }
    if (fresh('em') && !HG.em.includes(i) && dist(pos, TABLE) <= TABLE.r + 90) { HG.em.push(i); hostMeeting(i); }
    if (fresh('sb') && team === 'tr' && !HG.sb && HS.sabCd <= 0) { HG.sb = SAB_TIME; HS.sabCd = SAB_CD; HS.dirty = true; }
    if (fresh('fx') && HG.sb && dist(pos, FIXPT) <= 130) { HG.sb = 0; HS.dirty = true; }
    if (fresh('rf') && HG.sb && role === 'eng') { HG.sb = 0; HS.dirty = true; }
    if (fresh('pk') && !HG.cards.some(c => c[3] === i)) {
      const c = HG.cards.find(c => c[2] === (o.pc | 0) && c[3] < 0);
      if (c && dist(pos, { x: c[0], y: c[1] }) <= 80) { c[3] = i; HS.dirty = true; }
    }
    if (fresh('an') && dist(pos, LAB) <= 100) hostAnalyse(peer, i, role);
    if (fresh('cu') && HS.inf.has(peer) && dist(pos, ANTI) <= 100) { HS.inf.delete(peer); hostSealAll(); botEvent({ type: 'cure', peer }); }
    if (fresh('vc') && role === 'med' && (HS.vac.get(peer) || 0) > 0) {
      const tg = HG.pl[o.vt | 0], tp = tg && posOf(tg);
      if (tp && hAlive(tg) && dist(pos, tp) <= VAC_RANGE + 20) {
        HS.vac.set(peer, 0); HS.immune.add(tg); HG.sx = [Math.round(tp.x), Math.round(tp.y), ++HS.fxId, 'v']; hostSealAll();
      }
    }
    if (fresh('tp') && role === 'bomb' && (HS.trapCd.get(peer) || 0) <= 0) {
      HS.traps.set(peer, { x: pos.x, y: pos.y }); HS.trapCd.set(peer, TRAP_CD); hostSealAll();
    }
  }
  HS.last.set(peer, { ...o, t: undefined });
  hostWin();
}
function hostAnalyse(peer, i, role) {
  const k = HG.cards.findIndex(c => c[3] === i);
  if (k < 0) return;
  const card = HG.cards[k], culprit = HS.cards.get(card[2]); HG.cards.splice(k, 1);
  if (culprit) {
    const ci = hIdx(culprit);
    const pool = HG.pl.map((p, j) => j).filter(j => j !== ci && j !== i && !HG.dd.includes(j));
    const hint = shuffle([ci, ...shuffle(pool).slice(0, role === 'det' ? 1 : 2)]);
    HG.hints.push(hint); if (HG.hints.length > 5) HG.hints.shift();
    botEvent({ type: 'hint', hint });
  }
  HS.dirty = true;
}
function hostInfect(peer, tg, viaTrap) {
  if (!tg || !canCatch(tg)) return;
  const tp = posOf(tg); if (!tp) return;
  if (!viaTrap) HS.kcd.set(peer, INF_CD);
  if (HS.immune.has(tg)) {
    // the vaccine absorbs it: a blue flash, no infection, no card
    HS.immune.delete(tg); HS.blocked.set(peer, (HS.blocked.get(peer) || 0) + 1);
    HG.sx = [Math.round(tp.x), Math.round(tp.y), ++HS.fxId, 's'];
    hostSealAll(); return;
  }
  HS.inf.set(tg, INF_TIME);
  const id = ++HS.cardId; HS.cards.set(id, peer);
  HG.cards.push([Math.round(tp.x + rand(-14, 14)), Math.round(tp.y + rand(4, 14)), id, -1]);
  if (HG.cards.filter(c => c[3] < 0).length > 6) HG.cards.splice(HG.cards.findIndex(c => c[3] < 0), 1);
  HG.ix = [Math.round(tp.x), Math.round(tp.y), id];
  botEvent({ type: 'infect', culprit: peer, victim: tg, x: tp.x, y: tp.y, trap: viaTrap });
  hostSealAll();
}
function hostMeeting(by) { HG.ph = 'meet'; HG.mn++; HG.tl = MEET_TIME; HG.mt = { by }; HG.sb = 0; HG.rs = null; HS.dirty = true; botEvent({ type: 'meet' }); }
function hostTally(votes) {
  const cnt = {}; let sk = 0;
  for (const v of Object.values(votes)) { if (v === 'skip') sk++; else { const j = +v; if (j >= 0 && j < HG.pl.length) cnt[j] = (cnt[j] || 0) + 1; } }
  let top = -1, topN = sk, tie = false;
  for (const [j, n] of Object.entries(cnt)) { if (n > topN) { top = +j; topN = n; tie = false; } else if (n === topN) tie = true; }
  const who = tie ? -1 : top, p = who >= 0 ? HG.pl[who] : null;
  let inf = false;
  if (p) { inf = HS.inf.has(p); HS.inf.delete(p); HS.traps.delete(p); if (!HG.dd.includes(who)) HG.dd.push(who); }
  const leftTr = HG.pl.filter((q, j) => hTeam(q) === 'tr' && !HG.dd.includes(j)).length;
  HG.rs = { who, tr: p ? hTeam(p) === 'tr' : false, cv: p ? (hTeam(p) === 'tr' && teamOf(HS.orig.get(p)) !== 'tr') : false,
    jest: p ? hTeam(p) === 'jest' : false, inf, v: cnt, sk, left: leftTr };
  HG.ph = 'eject'; HG.tl = 7; HS.dirty = true;
  if (p) hostSealAll();
  botEvent({ type: 'arrest', who });
}
function hostWin() {
  if (!HG || HG.ph !== 'play') return;
  const alive = HG.pl.filter((p, i) => !HG.dd.includes(i));
  const tr = alive.filter(p => hTeam(p) === 'tr').length, others = alive.length - tr;
  if (tr === 0 && HS.inf.size === 0) hostEnd('crew');
  else if (tr >= others) hostEnd('tr');
  else if (HG.tot > 0 && HG.dn >= HG.tot) hostEnd('crew');
}
function hostEnd(win) {
  HG.ph = 'end'; HG.win = win; HG.sb = 0; HG.ps = HG.pl.map(() => '');
  // reveal: [starting role, final role, infected at the end]
  HG.rv = HG.pl.map(p => [HS.orig.get(p), HS.role.get(p), HS.inf.has(p) ? 1 : 0]);
  HS.dirty = true;
}
$('again').onclick = () => {
  if (!amHost()) return;
  HG = lobbyState(HG ? HG.cfg : null); HS.dirty = true;
  if (botMode()) setTimeout(hostStart, 400);
};
