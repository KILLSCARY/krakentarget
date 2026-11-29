// ====================================================================
//  BOTS — they act through the same host rules as people do
// ====================================================================
const BOT_NAMES = ['Альфред', 'Гордон', 'Найтвинг', 'Оракул', 'Люциус', 'Буллок', 'Монтойя', 'Бэтгёрл', 'Робин', 'Лис'];
function spawnBots(n) {
  const room = Net.room; if (!room || room.kind !== 'bots') return;
  const freeColors = shuffle([...Array(10).keys()].filter(c => c !== myColor));
  const names = shuffle(BOT_NAMES.filter(x => x.toLowerCase() !== myName.toLowerCase()));
  room.bots = [];
  for (let i = 0; i < n; i++) {
    const sp = spawnPos(i + 1, n + 1);
    const b = { peer: 'bot' + i, name: names[i], c: freeColors[i], x: sp.x, y: sp.y, facing: 1, wp: 0, moving: false,
      path: [], goal: null, wait: 0, think: rand(0, .5), blob: null, sus: {}, chat: [], voteAt: 0, seq: 0, stuck: 0, lastPos: { x: sp.x, y: sp.y },
      brave: rand(.3, 1), cureMind: Math.random() < .85, pres: null };
    b.pres = { gm: code, n: b.name, c: b.c, x: Math.round(b.x), y: Math.round(b.y), f: 1, mv: 0, bot: 1 };
    room.bots.push(b);
  }
}
const bots = () => (botMode() ? Net.room.bots : []);
function botPub(b, patch) { b.pres = { ...b.pres, ...patch }; for (const k in patch) if (patch[k] === null) delete b.pres[k]; }
function botAct(b) { if (HG && b.blob) hostAct(b.peer, b.blob); }
function botSay(b, text) { b.seq++; botPub(b, { ch: { s: b.seq, m: HG.mn, t: text.slice(0, 80) } }); }
// world events the bots may notice
function botEvent(e) {
  if (!botMode()) return;
  const bs = bots();
  if (e.type === 'infect') {
    for (const b of bs) {
      if (b.peer === e.culprit || hTeam(b.peer) !== 'crew' || !hAlive(b.peer)) continue;
      const vr = HG.sb > 0 ? VIS.dark + 40 : VIS.crew;
      if (dist(b, e) > vr) continue;
      // who stood next to the victim?
      const near = gamePeers().filter(p => p.peer !== e.victim && p.peer !== b.peer && hAlive(p.peer) && dist(posOf(p.peer), e) < 130).map(p => p.peer);
      if (b.peer === e.victim) { for (const p of near) b.sus[p] = (b.sus[p] || 0) + .25; continue; }
      if (near.length === 1) { b.sus[near[0]] = Math.max(b.sus[near[0]] || 0, .95); b.witness = near[0]; b.witRoom = roomAt(e.x, e.y); }
      else for (const p of near) b.sus[p] = (b.sus[p] || 0) + .35;
    }
  } else if (e.type === 'hint') {
    for (const b of bs) {
      const self = hIdx(b.peer);
      HG.pl.forEach((p, j) => { if (j === self) return; if (e.hint.includes(j)) b.sus[p] = (b.sus[p] || 0) + (e.hint.includes(self) ? .5 : .34); else b.sus[p] = Math.max(0, (b.sus[p] || 0) - .25); });
    }
  } else if (e.type === 'meet') {
    for (const b of bs) botPlanMeeting(b);
  } else if (e.type === 'arrest') {
    for (const b of bs) { if (e.who >= 0) delete b.sus[HG.pl[e.who]]; if (b.witness && e.who >= 0 && HG.pl[e.who] === b.witness) b.witness = null; }
  }
}
function botHear(peer, text) {
  if (!botMode() || !HG) return;
  const low = text.toLowerCase();
  for (const b of bots()) {
    if (b.peer === peer) continue;
    HG.pl.forEach((p, j) => {
      if (p === b.peer || p === peer) return;
      const nm = (HG.nm[j] || '').toLowerCase(); if (nm.length < 2 || !low.includes(nm)) return;
      if (hTeam(b.peer) === 'crew') b.sus[p] = (b.sus[p] || 0) + .2;
    });
    if (low.includes(b.name.toLowerCase()) && /(он|она|это|подозр|видел|заразил|агент)/.test(low)) b.accused = (b.accused || 0) + 1;
  }
}
function botTopSuspect(b) {
  let best = null, bs = 0;
  for (const [p, s] of Object.entries(b.sus)) { const j = hIdx(p); if (j < 0 || HG.dd.includes(j) || p === b.peer) continue; if (s > bs) { bs = s; best = p; } }
  return { peer: best, s: bs };
}
function botPlanMeeting(b) {
  b.path = []; b.goal = null; b.wait = 0; b.voted = false; b.chat = [];
  if (!hAlive(b.peer)) return;
  const tr = hTeam(b.peer) === 'tr', jest = hTeam(b.peer) === 'jest', top = botTopSuspect(b), room = roomAt(b.x, b.y);
  const nm = p => HG.nm[hIdx(p)];
  const lines = [];
  if (!tr && b.witness && hAlive(b.witness)) lines.push(`Я видел, как ${nm(b.witness)} заразил агента в зоне «${b.witRoom}»!`);
  else if (!tr && top.peer && top.s >= .6) lines.push(pick([`По уликам больше всего подозреваю ${nm(top.peer)}.`, `${nm(top.peer)} есть почти во всех уликах.`]));
  else if (tr && Math.random() < .55) {
    const crew = HG.pl.filter(p => p !== b.peer && hAlive(p) && hTeam(p) === 'crew');
    if (crew.length) { const c = pick(crew), cp = posOf(c) || { x: 0, y: 0 }; lines.push(pick([`Мне кажется, ${nm(c)} странно себя ведёт.`, `${nm(c)} долго стоял без дела в зоне «${roomAt(cp.x, cp.y)}».`])); }
  }
  if (jest) lines.push(pick(['А может, это я? 😏', 'Арестуйте меня, если осмелитесь!', 'Я весь день носил улики. Совпадение?', 'Голосуйте за меня, мне не страшно.']));
  else lines.push(pick([`Я делал задания в зоне «${room}».`, 'Ничего подозрительного не видел.', 'Кто-нибудь находил карты Джокера?', 'Давайте не спешить с арестом.', `Был в зоне «${room}», там было тихо.`, 'Улик мало, может, пропустим?']));
  let t = rand(2, 6);
  for (const l of lines) { b.chat.push({ at: t, text: l }); t += rand(3, 9); }
  b.voteAt = rand(10, 30);
}
function botMeetingTick(b, dt) {
  if (!hAlive(b.peer) || b.voted) return;
  const el = MEET_TIME - HG.tl;
  while (b.chat.length && b.chat[0].at <= el) botSay(b, b.chat.shift().text);
  if (b.accused && !b.defended) { b.defended = true; botSay(b, pick([`Это не я! Я был в зоне «${roomAt(b.x, b.y)}».`, 'Почему сразу я? У меня нет улики.', 'Я чист, проверьте улики.'])); }
  if (el < b.voteAt && HG.tl > 6) return;
  b.voted = true; b.accused = 0; b.defended = false;
  const tr = hTeam(b.peer) === 'tr';
  let target = 'skip';
  if (hTeam(b.peer) === 'jest') {
    const others = HG.pl.map((p, j) => j).filter(j => !HG.dd.includes(j) && HG.pl[j] !== b.peer);
    if (Math.random() < .6 && others.length) target = String(pick(others));
  } else if (!tr) {
    const top = botTopSuspect(b);
    if (top.peer && (top.s >= .55 || (top.s >= .3 && Math.random() < .35))) target = String(hIdx(top.peer));
  } else {
    // follow the crowd onto a non-teammate, or pick someone at random
    const tally = {}; for (const p of gamePeers()) { const v = p.presence.v; if (typeof v === 'string' && v.startsWith(HG.mn + ':')) { const x = v.split(':')[1]; tally[x] = (tally[x] || 0) + 1; } }
    const opts = Object.entries(tally).filter(([x]) => x !== 'skip' && hTeam(HG.pl[+x]) !== 'tr').sort((a, c) => c[1] - a[1]);
    if (opts.length) target = opts[0][0];
    else if (Math.random() < .4) { const crew = HG.pl.map((p, j) => j).filter(j => !HG.dd.includes(j) && hTeam(HG.pl[j]) === 'crew'); if (crew.length) target = String(pick(crew)); }
  }
  botPub(b, { v: HG.mn + ':' + target });
}
function botGo(b, x, y, goal) {
  b.goal = goal; b.path = hAlive(b.peer) ? findPath(b.x, b.y, x, y) : [{ x, y }];
  if (!b.path.length) b.path = [{ x, y }];
}
function botThink(b) {
  const peer = b.peer, i = hIdx(peer), r = hTeam(peer), alive = hAlive(peer);
  b.blob = b.blob && b.blob.ep === HG.ep ? b.blob : { ep: HG.ep, t: [], kn: 0, kt: 0, em: 0, sb: 0, fx: 0, pk: 0, pc: 0, an: 0, cu: 0, vc: 0, vt: 0, tp: 0, rf: 0 };
  const carrying = HG.cards.some(c => c[3] === i);
  const vr = r === 'tr' ? VIS.tr : HG.sb > 0 ? VIS.dark + 40 : VIS.crew;
  const spec = HS.role.get(peer), far = { x: 1e9, y: 0 };
  const watched = (pt, rad) => HG.pl.some(q => q !== peer && hAlive(q) && hTeam(q) !== 'tr' && dist(posOf(q) || far, pt) < rad);
  // special abilities
  if (alive && spec === 'eng' && HG.sb > 0 && Math.random() < .3) { b.blob.rf++; botAct(b); }
  if (alive && spec === 'med' && (HS.vac.get(peer) || 0) > 0 && Math.random() < .06) {
    const near = HG.pl.filter(p => hAlive(p) && hTeam(p) !== 'tr' && dist(posOf(p) || far, b) <= VAC_RANGE);
    if (near.length) { b.blob.vc++; b.blob.vt = hIdx(pick(near)); botAct(b); }
  }
  if (alive && spec === 'bomb' && (HS.trapCd.get(peer) || 0) <= 0 && !HS.traps.has(peer) && roomAt(b.x, b.y) !== 'Коридор' && !watched(b, 260) && Math.random() < .25) { b.blob.tp++; botAct(b); }
  if (alive && r === 'jest') {
    // the Jester hoards evidence and loiters where it looks bad
    const card = HG.cards.find(c => c[3] < 0 && dist(b, { x: c[0], y: c[1] }) < vr + 40);
    if (card && !carrying && !b.goal) { botGo(b, card[0], card[1], { k: 'pick', id: card[2] }); return; }
  }
  if (r === 'tr' && alive) {
    // hunt: someone isolated, nobody else watching
    if ((HS.kcd.get(peer) || 0) <= 0) {
      let best = null, bd = 520;
      for (const p of HG.pl) {
        if (p === peer || !canCatch(p)) continue;
        const tp = posOf(p); if (!tp) continue; const d = dist(b, tp); if (d > bd) continue;
        const watchers = HG.pl.filter(q => q !== p && q !== peer && hAlive(q) && hTeam(q) !== 'tr' && dist(posOf(q) || { x: 1e9, y: 0 }, tp) < 260).length;
        if (watchers === 0) { bd = d; best = p; }
      }
      if (best) {
        const tp = posOf(best);
        if (dist(b, tp) <= INF_RANGE - 10) { b.blob.kn++; b.blob.kt = hIdx(best); botAct(b); b.path = []; b.goal = null; b.flee = 3; return; }
        if (b.brave > .2) { botGo(b, tp.x, tp.y, { k: 'hunt' }); return; }
      }
    }
    if (HS.sabCd <= 0 && !HG.sb && Math.random() < .05) { b.blob.sb++; botAct(b); }
    // hide evidence nobody is watching
    const card = HG.cards.find(c => c[3] < 0 && dist(b, { x: c[0], y: c[1] }) < 220);
    if (card && !carrying && Math.random() < .5 && !HG.pl.some(q => q !== peer && hAlive(q) && hTeam(q) !== 'tr' && dist(posOf(q) || { x: 1e9, y: 0 }, b) < 250)) { botGo(b, card[0], card[1], { k: 'pick', id: card[2] }); return; }
  }
  if (b.goal && b.path.length) return;
  if (!alive) {
    if (r === 'crew') { const t = (HG.tk[i] || []).find(t => !b.blob.t.includes(t)); if (t !== undefined) { botGo(b, ST[t].x, ST[t].y, { k: 'task', t }); return; } }
    botGo(b, rand(200, 1600), rand(150, 1050), { k: 'wander' }); return;
  }
  if (r === 'crew') {
    if (HS.inf.has(peer) && b.cureMind) { botGo(b, ANTI.x - 30, ANTI.y + 30, { k: 'cure' }); return; }
    if (b.witness && hAlive(b.witness) && !HG.em.includes(i)) { botGo(b, TABLE.x, TABLE.y + TABLE.r + 30, { k: 'em' }); return; }
    if (HG.sb > 0 && dist(b, FIXPT) < 800 && Math.random() < .6) { botGo(b, FIXPT.x - 20, FIXPT.y + 30, { k: 'fix' }); return; }
    if (carrying) { botGo(b, LAB.x, LAB.y + 40, { k: 'an' }); return; }
    const card = HG.cards.find(c => c[3] < 0 && dist(b, { x: c[0], y: c[1] }) < vr + 60);
    if (card) { botGo(b, card[0], card[1], { k: 'pick', id: card[2] }); return; }
    const top = botTopSuspect(b);
    if (top.peer && top.s >= 1.1 && !HG.em.includes(i)) { botGo(b, TABLE.x, TABLE.y + TABLE.r + 30, { k: 'em' }); return; }
  }
  // tasks (real for crew, pretend for the Joker's agents)
  const left = (HG.tk[i] || []).filter(t => !b.blob.t.includes(t));
  // people dawdle between jobs; so do bots, which gives the detective game time to unfold
  if (left.length && Math.random() < .35 && !b.idled) { b.idled = true; const room = pick(ROOMS); botGo(b, rand(room.x + 40, room.x + room.w - 40), rand(room.y + 50, room.y + room.h - 40), { k: 'wander' }); return; }
  b.idled = false;
  if (left.length) { const t = r === 'tr' ? pick(HG.tk[i]) : left[0]; botGo(b, ST[t].x, ST[t].y + 4, { k: 'task', t }); return; }
  const room = pick(ROOMS); botGo(b, rand(room.x + 40, room.x + room.w - 40), rand(room.y + 50, room.y + room.h - 40), { k: 'wander' });
}
function botArrive(b) {
  const g = b.goal; if (!g) return;
  const i = hIdx(b.peer);
  if (g.k === 'task') { b.wait = rand(7, 11); b.after = () => { if (hTeam(b.peer) === 'crew' && !b.blob.t.includes(g.t)) { b.blob.t.push(g.t); botAct(b); } }; }
  else if (g.k === 'cure') { b.wait = 4; b.after = () => { b.blob.cu++; botAct(b); }; }
  else if (g.k === 'fix') { b.wait = 2.5; b.after = () => { b.blob.fx++; botAct(b); }; }
  else if (g.k === 'em') { b.wait = .4; b.after = () => { b.blob.em++; botAct(b); b.witness = null; }; }
  else if (g.k === 'pick') { b.blob.pk++; b.blob.pc = g.id; botAct(b); }
  else if (g.k === 'an') { b.wait = 2; b.after = () => { b.blob.an++; botAct(b); }; }
  else if (g.k === 'wander') b.wait = rand(1, 3);
  b.goal = null;
}
function botsTick(dt) {
  if (!botMode() || !HG) return;
  const bs = bots();
  if (prevBotPh !== HG.ph) {
    if (prevBotPh === 'eject' && HG.ph === 'play') bs.forEach((b, k) => { const p = spawnPos(hIdx(b.peer), HG.pl.length); b.x = p.x; b.y = p.y; b.path = []; b.goal = null; b.wait = 0; botPub(b, { v: null }); });
    if (HG.ph === 'lobby') bs.forEach(b => botPub(b, { v: null, ch: null }));
    prevBotPh = HG.ph;
  }
  for (const b of bs) {
    if (HG.ph === 'meet') { botMeetingTick(b, dt); continue; }
    if (HG.ph !== 'play' && HG.ph !== 'lobby') continue;
    const alive = HG.ph === 'lobby' || hAlive(b.peer);
    if (HG.ph === 'play') {
      if (b.wait > 0) { b.wait -= dt; if (b.wait <= 0 && b.after) { const f = b.after; b.after = null; f(); } }
      b.think -= dt; if (b.flee > 0) b.flee -= dt;
      if (b.think <= 0 && b.wait <= 0) { b.think = rand(.25, .5); botThink(b); }
    } else if (!b.path.length && Math.random() < dt * .3) { botGo(b, rand(730, 1070), rand(480, 720), { k: 'wander' }); }
    // walk the path
    const ox = b.x, oy = b.y;
    if (b.path.length && b.wait <= 0) {
      const tgt = b.path[0], d = dist(b, tgt), sp = (alive ? 185 : 230) * (b.goal && b.goal.k === 'hunt' ? 1.08 : 1) * dt;
      if (d <= sp) { b.x = tgt.x; b.y = tgt.y; b.path.shift(); if (!b.path.length) botArrive(b); }
      else { b.x += (tgt.x - b.x) / d * sp; b.y += (tgt.y - b.y) / d * sp; }
    }
    const mv = Math.hypot(b.x - ox, b.y - oy);
    b.moving = mv > .1; if (b.moving) { b.wp += mv * .13; if (Math.abs(b.x - ox) > .05) b.facing = b.x > ox ? 1 : -1; }
    if (b.path.length && mv < .05 && b.wait <= 0) { b.stuck += dt; if (b.stuck > 1.5) { b.stuck = 0; b.path = []; b.goal = null; } } else b.stuck = 0;
    botPub(b, { x: Math.round(b.x), y: Math.round(b.y), f: b.facing, mv: b.moving ? 1 : 0 });
  }
}
let prevBotPh = null;

