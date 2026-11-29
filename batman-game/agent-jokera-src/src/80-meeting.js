// ====================================================================
//  MEETING
// ====================================================================
const QUICK = ['Я делал задания', 'У кого улика?', 'Почему ты не несёшь карту?', 'Подозрительно…', 'Я был рядом с ним', 'Пропускаем'];
$('quick').innerHTML = QUICK.map(q => `<button type="button">${esc(q)}</button>`).join('');
$('quick').onclick = e => { const b = e.target.closest('button'); if (b) sendChat(b.textContent); };
$('chatSend').onclick = () => { sendChat($('chatIn').value); $('chatIn').value = ''; };
$('chatIn').addEventListener('keydown', e => { if (e.key === 'Enter') { sendChat($('chatIn').value); $('chatIn').value = ''; } e.stopPropagation(); });
let lastChatAt = 0;
function sendChat(text) {
  text = strip(text).trim().slice(0, 80);
  if (!text || !G || G.ph !== 'meet' || iAmOut()) return;
  const now = Date.now(); if (now - lastChatAt < 900) { toast('Не так быстро'); return; }
  lastChatAt = now; chatSeq++; setPres({ ch: { s: chatSeq, m: G.mn, t: text } });
}
function collectChat() {
  if (!G || G.ph !== 'meet') return;
  for (const p of gamePeers()) {
    const c = p.presence.ch; if (!c || c.m !== G.mn || typeof c.t !== 'string') continue;
    const seen = seenChat.get(p.peer) || 0;
    if (c.s > seen) {
      seenChat.set(p.peer, c.s);
      const text = strip(c.t).slice(0, 80);
      const line = document.createElement('p'), b = document.createElement('b');
      const ci = p.presence.c | 0; b.style.color = COLORS[ci] ? COLORS[ci][1] : '#fff'; b.textContent = cleanName(p.presence.n) + ':';
      line.appendChild(b); line.appendChild(document.createTextNode(text));
      $('log').appendChild(line); $('log').scrollTop = $('log').scrollHeight;
      if (!p.isMe) tone(1000, .03, 'triangle', .02);
      if (amHost()) botHear(p.peer, text);
    }
  }
}
function openMeeting(g) {
  closeTask(); $('meet').hidden = false; $('log').innerHTML = ''; seenChat.clear();
  setPres({ v: null, ch: null }); myVoteMn = -1;
  $('meetTitle').textContent = '🦇 Бэт-сигнал: совещание';
  $('meetInfo').textContent = `${nameI(g.mt.by)} зажёг бэт-сигнал. Обсудите улики и решите, кого отправить в Аркхэм.`;
  sfx.siren(); renderMeeting();
}
const miniCache = new Map();
function miniAvatar(ci, out) {
  const key = ci + ':' + (out ? 1 : 0); if (miniCache.has(key)) return miniCache.get(key);
  const c = document.createElement('canvas'); c.width = 88; c.height = 88; const g = c.getContext('2d');
  g.translate(44, 66); g.scale(1.8, 1.8); drawAgent(g, 0, 0, ci, { t: 0, jail: out });
  const url = c.toDataURL(); miniCache.set(key, url); return url;
}
function renderMeeting() {
  if (!G || (G.ph !== 'meet' && G.ph !== 'eject')) return;
  const mi = meIdx(), out = iAmOut(), voted = myVoteMn === G.mn;
  const votesBy = {};
  for (const p of gamePeers()) { const v = p.presence.v; if (typeof v === 'string' && v.startsWith(G.mn + ':')) votesBy[idxOf(p.peer)] = true; }
  const showRes = G.ph === 'eject' && G.rs;
  const carriers = (G.cards || []).filter(c => c[3] >= 0).map(c => c[3]);
  const html = G.pl.map((peer, j) => {
    const dead = arrested(j) && !(showRes && G.rs.who === j);
    const can = !out && !voted && !dead && G.ph === 'meet';
    const cnt = showRes ? (G.rs.v[j] || 0) : 0;
    const tags = (carriers.includes(j) ? ' 🃏' : '') + (role === 'tr' && mates.includes(j) ? ' 😈' : '') + (role === 'tr' && infList.includes(j) ? ' ☣' : '');
    return `<button type="button" class="vote ${dead ? 'dead' : ''} ${j === mi ? 'mine' : ''}" data-v="${j}" ${can ? '' : 'disabled'}>
      <img src="${miniAvatar(colorI(j), dead)}" width="44" height="44" alt="">
      <span style="min-width:0"><span class="nm">${esc(nameI(j))}${j === mi ? ' (ты)' : ''}${tags}</span>
      <span class="st">${dead ? 'в Аркхэме' : votesBy[j] ? '✓ проголосовал' : 'думает…'}</span></span>
      ${cnt ? `<span class="cnt">${cnt}</span>` : ''}</button>`;
  }).join('');
  if ($('votes').dataset.h !== html) { $('votes').innerHTML = html; $('votes').dataset.h = html; }
  const dh = dossierHTML(); $('meetDos').hidden = !dh; if ($('meetDos').dataset.h !== dh) { $('meetDos').innerHTML = dh ? '<div class="label">Досье улик</div>' + dh : ''; $('meetDos').dataset.h = dh; }
  $('skip').disabled = out || voted || G.ph !== 'meet';
  $('voteState').textContent = showRes ? `Пропустили: ${G.rs.sk}` : out ? 'Из Аркхэма голосовать нельзя' : voted ? 'Голос принят' : '';
  $('chatIn').disabled = out; $('chatSend').disabled = out;
}
$('votes').onclick = e => { const b = e.target.closest('[data-v]'); if (!b || b.disabled) return; vote(b.dataset.v); };
$('skip').onclick = () => vote('skip');
function vote(target) {
  if (!G || G.ph !== 'meet' || iAmOut() || myVoteMn === G.mn) return;
  audio(); myVoteMn = G.mn; setPres({ v: G.mn + ':' + target }); sfx.vote(); renderMeeting();
}
function startEject(g) {
  const r = g.rs || {};
  let text, sub;
  if (r.who < 0) { text = 'Никого не арестовали.'; sub = r.sk ? 'Большинство пропустило голос.' : 'Голоса разделились.'; }
  else {
    const n = nameI(r.who);
    if (r.jest) { text = `${n} был Шутником!`; sub = 'Его арестовали, а значит, он победил. Розыгрыш удался.'; }
    else if (r.tr) { text = `${n} был агентом Джокера.`; sub = r.cv ? 'Его обратили: он был заражён и не успел к антидоту.' : `Агентов Джокера на свободе: ${r.left}`; }
    else { text = `${n} не был агентом Джокера.`; sub = r.inf ? 'Но он был заражён. Арест его спас.' : `В Аркхэме под замком. Агентов Джокера на свободе: ${r.left}`; }
  }
  ejectAnim = { t: 0, who: r.who, ci: r.who >= 0 ? colorI(r.who) : 0, text, sub, jest: !!r.jest };
  renderMeeting();
  setTimeout(() => { if (G && G.ph === 'eject') { $('meet').hidden = true; sfx.eject(); } }, 2200);
}

// ====================================================================
//  END
// ====================================================================
function showEnd(g) {
  $('splash').hidden = true; clearTimeout(splashT);
  closeTask(); $('meet').hidden = true; showHud(false); $('endScr').hidden = false; ejectAnim = null; $('miniMap').hidden = true;
  const mi = meIdx(), rv = g.rv || [];
  const myTeam = mi >= 0 && rv[mi] ? teamOf(rv[mi][1]) : null;
  const mine = myTeam === null ? null : myTeam === g.win;
  const title = { crew: 'ПОБЕДА <span style="color:var(--crew)">БЭТ-АГЕНТОВ</span>', tr: 'ПОБЕДА <span class="jk">АГЕНТОВ ДЖОКЕРА</span>', jest: 'ПОБЕДА <span style="color:#ffb02a">ШУТНИКА</span>' }[g.win];
  $('endTitle').innerHTML = title;
  const why = g.win === 'crew' ? (g.dn >= g.tot ? `Все задания выполнены, ${MAP.name} спасена.` : 'Все агенты Джокера в Аркхэме.')
    : g.win === 'tr' ? 'Зараза победила: агентов Джокера стало не меньше, чем остальных.' : 'Шутник добился ареста и посмеялся над всеми.';
  $('endSub').textContent = (mine === null ? '' : mine ? 'Ты победил! ' : 'Ты проиграл. ') + why;
  $('endList').innerHTML = g.pl.map((p, j) => {
    const [o, f, inf] = rv[j] || ['crew', 'crew', 0], R0 = ROLES[o] || ROLES.crew;
    let txt = `${R0.icon} ${esc(R0.name)}`;
    if (teamOf(o) !== 'tr' && teamOf(f) === 'tr') txt += ' → <b style="color:var(--joker)">обращён</b>';
    if (inf) txt += ' · <span style="color:var(--green)">заражён</span>';
    return `<span class="pchip ${teamOf(f)}"><i style="background:${COLORS[colorI(j)][1]}"></i>${esc(nameI(j))} — ${txt}</span>`;
  }).join('');
  $('again').hidden = !amHost();
  mine ? sfx.win() : sfx.lose();
}

