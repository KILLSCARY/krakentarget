// ====================================================================
//  CLIENT: follow the host's state
// ====================================================================
const zone = p => `«${roomAt(p.x, p.y)}»`;
const isCrewSide = () => role === 'crew' || role === 'jest';

async function onState(g) {
  const old = prevG; prevG = g; G = g;
  if (typeof g.map === 'number' && g.map !== mapIndex) { setMap(g.map); if (g.ph === 'lobby') { const p = spawnPos(Math.floor(Math.random() * 8), 8); me.x = p.x; me.y = p.y; } }
  if (!old || old.ph !== g.ph || old.ep !== g.ep) {
    if (g.ph === 'lobby') {
      role = null; spec = null; myInf = 0; statusStr = ''; $('endScr').hidden = true; $('meet').hidden = true; showHud(false); showLobbyUI(!botMode()); closeTask();
      setPres({ v: null, b: null });
    }
    if (g.ph === 'play' && (!old || old.ep !== g.ep)) beginRound(g);
    if (g.ph === 'meet') openMeeting(g);
    if (g.ph === 'eject') startEject(g);
    if (g.ph === 'play' && old && old.ph === 'eject') { $('meet').hidden = true; respawn(g); }
    if (g.ph === 'end') showEnd(g);
  }
  if (g.ph !== 'lobby' && g.ps) {
    const mi = meIdx(), s = mi >= 0 ? g.ps[mi] : '';
    if (s && s !== statusStr) { statusStr = s; readStatus(g, s); }
  }
  if (g.ph === 'play' && old && old.ep === g.ep) {
    if (g.ix && (!old.ix || old.ix[2] !== g.ix[2])) {
      const p = { x: g.ix[0], y: g.ix[1] };
      if (iAmOut() || dist(me, p) < visionR() + 30) { fx.push({ x: p.x, y: p.y, t: 0, k: 'inf' }); sfx.infect(); }
    }
    if (g.sx && (!old.sx || old.sx[2] !== g.sx[2])) {
      const p = { x: g.sx[0], y: g.sx[1] };
      if (iAmOut() || dist(me, p) < visionR() + 30) { fx.push({ x: p.x, y: p.y, t: 0, k: g.sx[3] === 'v' ? 'vac' : 'shield' }); sfx.shield(); }
    }
    if ((g.hints || []).length > (old.hints || []).length) { toast('🃏 Улика проанализирована: проверь досье', '#5dff8a'); sfx.clue(); }
    if ((g.sb || 0) > 0 && !(old.sb > 0)) { toast(role === 'tr' ? 'Свет выключен. Действуй!' : `Агент Джокера вырубил свет! Почини щиток ⚡ в зоне ${zone(FIXPT)}.`, '#ffd21f'); tone(200, .5, 'sawtooth', .05, -120); }
    if (!(g.sb > 0) && old.sb > 0) toast('Свет снова есть', '#5dff8a');
  }
  if (g.ph === 'meet') renderMeeting();
  renderHud();
}
async function readStatus(g, s) {
  try {
    const st = await unseal(g.hk, s);
    if (st.ep !== g.ep) return;
    const was = role, wasInf = myInf > 0, wasBlocked = blockedSeen;
    role = st.r; spec = st.s || st.r; mates = st.m || []; myInf = st.inf || 0; infList = st.x || []; teamTraps = st.tp || []; myUses = st.u | 0; blockedSeen = st.bl | 0;
    if (was && was !== 'tr' && role === 'tr') { splash('ТЫ ОБРАТИЛСЯ', 'Антидот не успел. Теперь ты <b style="color:#b46cff">агент Джокера</b>: заражай агентов и не выдай себя. Твои задания больше не считаются.', '#b46cff', 5500); sfx.laugh(); closeTask(); }
    else if (!wasInf && myInf > 0) { splash('ТЫ ЗАРАЖЁН', `У тебя ${myInf} секунд. Беги к антидоту в зоне <b>${esc(zone(ANTI))}</b>, иначе перейдёшь на сторону Джокера.`, '#5dff8a', 4500); sfx.infect(); }
    else if (wasInf && myInf === 0 && role !== 'tr') { toast('Антидот сработал. Ты здоров!', '#5dff8a'); sfx.win(); }
    if (role === 'tr' && blockedSeen > wasBlocked && wasBlocked >= 0 && was === 'tr') toast('Не вышло: агент был привит вакциной', '#5aa8ff');
    renderHud();
  } catch (e) { console.warn('status', e); }
}
function beginRound(g) {
  const mi = meIdx();
  $('endScr').hidden = true; showLobbyUI(false); closeTask();
  myTasks = mi >= 0 ? (g.tk[mi] || []).slice() : []; doneTasks = [];
  blob = { ep: g.ep, t: [], kn: 0, kt: 0, em: 0, sb: 0, fx: 0, pk: 0, pc: 0, an: 0, cu: 0, vc: 0, vt: 0, tp: 0, rf: 0 };
  infCdLocal = 12; sabCdLocal = 20; abilCd = 15; chatSeq = 0; seenChat.clear(); myVoteMn = -1; myInf = 0; teamTraps = []; blockedSeen = 0;
  if (mi < 0) { role = 'spec'; spec = 'spec'; showHud(true); toast('Игра уже идёт. Ты смотришь как зритель.'); return; }
  role = null; spec = null; respawn(g); showHud(true);
  // wait for the private status, then greet with the role card
  const greet = () => {
    if (!G || G.ep !== g.ep) return;
    if (!role) return setTimeout(greet, 150);
    const R0 = ROLES[spec] || ROLES.crew;
    let extra = '';
    if (role === 'tr') extra = mates.length ? ` Напарник: <b>${mates.map(j => esc(nameI(j))).join(', ')}</b>.` : ' Ты действуешь один.';
    if (role === 'crew') extra = ` Среди ${g.pl.length} агентов прячется предатель.`;
    splash(`${R0.icon} ${R0.name.toUpperCase()}`, esc(R0.desc).replace(/&lt;b&gt;|&lt;\/b&gt;/g, '') + extra, R0.color, 6000);
    role === 'tr' ? sfx.laugh() : sfx.win();
    sendBlob();
  };
  greet();
}
function respawn(g) { const i = Math.max(0, meIdx()); const p = spawnPos(i, g.pl.length); me.x = p.x; me.y = p.y; sendPos(true); }
async function sendBlob() {
  if (!G || !G.hk || !blob || role === 'spec') return;
  if (botMode()) { hostAct(myPeer(), blob); return; }
  try { setPres({ b: await seal(G.hk, blob, 190) }); } catch (e) { console.warn('blob', e); }
}

// ====================================================================
//  HUD & ACTIONS
// ====================================================================
function setColl(panel, tog, c) { panel.classList.toggle('coll', c); tog.setAttribute('aria-expanded', String(!c)); }
$('taskTog').onclick = () => setColl($('taskPanel'), $('taskTog'), !$('taskPanel').classList.contains('coll'));
$('dosTog').onclick = () => setColl($('dosPanel'), $('dosTog'), !$('dosPanel').classList.contains('coll'));
$('roleBadge').onclick = () => { const c = $('roleCard'); c.hidden = !c.hidden; };
$('roleCard').onclick = () => { $('roleCard').hidden = true; };
function showHud(on) {
  if (on && $('hudTL').hidden) { const small = innerWidth < 700; setColl($('taskPanel'), $('taskTog'), small); setColl($('dosPanel'), $('dosTog'), small); }
  $('hudTL').hidden = !on; $('hudTR').hidden = !on; $('actions').hidden = !on; $('mapBtn').hidden = !on;
  $('stick').hidden = !(isTouch && (on || !$('lobbyPanel').hidden));
  if (!on) { $('infBanner').hidden = true; $('roleCard').hidden = true; }
}
function pnHTML(j) { return `<span class="pn ${arrested(j) ? 'arr' : ''}"><i style="background:${COLORS[colorI(j)][1]}"></i>${esc(nameI(j))}</span>`; }
function dossierHTML() {
  const hs = (G && G.hints) || [];
  const carriers = ((G && G.cards) || []).filter(c => c[3] >= 0).map(c => c[3]);
  let h = hs.map((s, k) => `<div class="h"><span>Улика ${k + 1}:</span>${s.map(pnHTML).join('')}</div>`).join('');
  if (carriers.length) h += `<div class="h"><span style="color:#9aa3c0">Несут улику:</span>${carriers.map(pnHTML).join('')}</div>`;
  return h;
}
function setHTML(el, html) { if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; } }
function renderHud() {
  if (!G || G.ph === 'lobby' || $('hudTL').hidden) return;
  const pct = G.tot ? Math.min(100, Math.round(G.dn / G.tot * 100)) : 0;
  $('taskBar').style.width = pct + '%';
  const fake = role === 'tr' || role === 'jest';
  const items = myTasks.map(i => `<li class="${fake ? 'fake' : doneTasks.includes(i) ? 'done' : ''}">${esc(ROOMS[ST[i].room].name)}: ${esc(ST[i].n)}</li>`);
  if (role === 'tr') items.unshift('<li style="color:var(--joker)">Для отвода глаз: эти задания не считаются.</li>');
  if (role === 'jest') items.unshift('<li style="color:#ffb02a">Твои задания не считаются. Делай вид, что работаешь.</li>');
  if (G.sb > 0 && role !== 'tr') items.unshift(`<li class="urgent" style="color:var(--gold)">⚡ Почини свет: ${esc(zone(FIXPT))} (${Math.ceil(G.sb)} с)</li>`);
  if (G.cards && G.cards.some(c => c[3] === meIdx())) items.unshift(`<li class="urgent" style="color:var(--green)">🃏 Отнеси улику на анализ: ${esc(zone(LAB))}</li>`);
  const cnt = fake ? 'для вида' : `${myTasks.filter(i => doneTasks.includes(i)).length}/${myTasks.length}`;
  if ($('taskCnt').textContent !== cnt) $('taskCnt').textContent = cnt;
  const dc = String(((G && G.hints) || []).length || ''); if ($('dosCnt').textContent !== dc) $('dosCnt').textContent = dc;
  setHTML($('taskList'), items.join(''));
  const dh = dossierHTML(); $('dosPanel').hidden = !dh; setHTML($('dossier'), dh);
  const out = arrested(meIdx()), badge = $('roleBadge'), R0 = ROLES[spec];
  let cls = 'ghost', txt = 'Получаю роль…';
  if (role === 'spec') txt = 'Зритель';
  else if (out) txt = `🔒 В Аркхэме${R0 ? ' · ' + R0.name : ''}`;
  else if (R0) { cls = role === 'tr' ? 'tr' : role === 'jest' ? 'jest' : 'crew'; txt = `${R0.icon} ${R0.name}`; }
  badge.className = 'role ' + cls; if (badge.textContent !== txt) badge.textContent = txt;
  if (R0) setHTML($('roleCard'), `<b style="color:${R0.color}">${R0.icon} ${esc(R0.name)}</b><p>${esc(R0.desc)}</p>${spec === 'med' ? `<p class="muted">Вакцин осталось: ${myUses}</p>` : ''}<p class="muted">Нажми, чтобы закрыть</p>`);
  $('codeBadge').textContent = `${MAP.name} · ${botMode() ? 'с ботами' : 'игра ' + code + (Net.real ? '' : ' · локально')}`;
  $('aKill').hidden = role !== 'tr'; $('aSab').hidden = role !== 'tr';
  const ab = R0 && R0.ability; $('aAbil').hidden = !ab || out;
}
function myCard() { return G && G.cards ? G.cards.find(c => c[3] === meIdx()) : null; }
function useTarget() {
  if (!G || G.ph !== 'play' || role === 'spec' || !role) return null;
  const out = arrested(meIdx());
  if (!out) {
    if (G.sb > 0 && role !== 'tr' && dist(me, FIXPT) < 85) return { k: 'fix', t: 'Починить свет' };
    if (dist(me, ANTI) < 75) return { k: 'cure', t: 'Принять антидот' };
    if (myCard() && dist(me, LAB) < 85) return { k: 'an', t: 'Анализ улики' };
    if (!myCard()) { const c = (G.cards || []).find(c => c[3] < 0 && dist(me, { x: c[0], y: c[1] }) < 60); if (c) return { k: 'pk', id: c[2], t: 'Подобрать улику' }; }
  }
  let best = null, bd = 70;
  for (const i of myTasks) { if (doneTasks.includes(i)) continue; const d = dist(me, ST[i]); if (d < bd) { bd = d; best = i; } }
  if (best !== null) return { k: 'task', i: best, t: ST[best].n };
  if (!out && dist(me, TABLE) < TABLE.r + 60 && !(G.em || []).includes(meIdx())) return { k: 'em', t: 'Зажечь бэт-сигнал' };
  return null;
}
function nearestOther(range, ok) {
  let best = null, bd = range;
  for (const [peer, o] of others) { const j = idxOf(peer); if (j < 0 || arrested(j) || !ok(j)) continue; const d = dist(me, o); if (d < bd) { bd = d; best = j; } }
  return best;
}
function killTarget() {
  if (!G || G.ph !== 'play' || role !== 'tr' || arrested(meIdx())) return null;
  return nearestOther(INF_RANGE, j => !mates.includes(j) && !infList.includes(j));
}
// what the special-ability button would do right now
function abilityState() {
  const R0 = ROLES[spec]; if (!R0 || !R0.ability || !G || G.ph !== 'play' || arrested(meIdx())) return null;
  if (R0.ability === 'vac') {
    const t = nearestOther(VAC_RANGE, () => true);
    return { ic: '💉', label: myUses ? (t !== null ? 'Привить' : 'Привить себя') : 'Вакцина', ok: myUses > 0, target: t === null ? meIdx() : t, cd: 0 };
  }
  if (R0.ability === 'rfix') return { ic: '🔧', label: 'Свет', ok: G.sb > 0, cd: 0 };
  if (R0.ability === 'trap') return { ic: '💣', label: 'Ловушка', ok: abilCd <= 0, cd: abilCd };
  return null;
}
function updateButtons() {
  if ($('actions').hidden) return;
  const u = useTarget(), k = killTarget(), a = abilityState();
  $('aUse').classList.toggle('on', !!u); $('aUse').disabled = !u;
  $('aUse').querySelector('.ic').textContent = u ? ({ em: '🦇', fix: '⚡', cure: '💉', an: '🔬', pk: '🃏', task: '🛠' })[u.k] : '✋';
  const ut = u ? ({ em: 'Бэт-сигнал', fix: 'Свет', cure: 'Антидот', an: 'Анализ', pk: 'Улика', task: 'Задание' })[u.k] : 'Действие'; if ($('aUseT').textContent !== ut) $('aUseT').textContent = ut;
  if (role === 'tr') {
    setCd($('aKill'), infCdLocal); $('aKill').classList.toggle('on', k !== null && infCdLocal <= 0); $('aKill').disabled = k === null || infCdLocal > 0;
    const sabOk = G && G.ph === 'play' && !(G.sb > 0) && sabCdLocal <= 0 && !arrested(meIdx());
    setCd($('aSab'), sabCdLocal); $('aSab').disabled = !sabOk; $('aSab').classList.toggle('on', sabOk);
  }
  if (a) {
    const b = $('aAbil'); b.querySelector('.ic').textContent = a.ic; if ($('aAbilT').textContent !== a.label) $('aAbilT').textContent = a.label;
    setCd(b, a.cd); b.disabled = !a.ok; b.classList.toggle('on', a.ok);
  }
}
function setCd(btn, v) {
  let el = btn.querySelector('.cd');
  if (v > 0) { if (!el) { el = document.createElement('span'); el.className = 'cd'; btn.appendChild(el); } el.textContent = Math.ceil(v); }
  else if (el) el.remove();
}
function doUse() {
  const u = useTarget(); if (!u) return; audio();
  if (u.k === 'em') { blob.em++; sendBlob(); sfx.siren(); }
  else if (u.k === 'task') openTask(u.i);
  else if (u.k === 'fix') openTask('fix');
  else if (u.k === 'cure') openTask('cure');
  else if (u.k === 'an') openTask('an');
  else if (u.k === 'pk') { blob.pk++; blob.pc = u.id; sendBlob(); sfx.card(); toast(`Улика у тебя. Отнеси её на анализ: ${zone(LAB)}`, '#5dff8a'); }
}
function doKill() {
  const k = killTarget(); if (k === null || infCdLocal > 0) return; audio();
  blob.kn++; blob.kt = k; sendBlob(); infCdLocal = INF_CD;
}
function doSab() { if (role !== 'tr' || sabCdLocal > 0 || !G || G.sb > 0 || arrested(meIdx())) return; audio(); blob.sb++; sendBlob(); sabCdLocal = SAB_CD; }
function doAbility() {
  const a = abilityState(); if (!a || !a.ok) return; audio();
  const ab = ROLES[spec].ability;
  if (ab === 'vac') { blob.vc++; blob.vt = a.target; myUses = 0; toast(a.target === meIdx() ? 'Ты привит. Следующее заражение тебя не возьмёт' : `Привит: ${nameI(a.target)}`, '#5aa8ff'); }
  if (ab === 'rfix') { blob.rf++; toast('Свет восстановлен удалённо', '#5dff8a'); }
  if (ab === 'trap') { blob.tp++; abilCd = TRAP_CD; toast('Ловушка поставлена. Её видят только агенты Джокера', '#b46cff'); }
  sendBlob(); sfx.click();
}
$('aUse').onclick = doUse; $('aKill').onclick = doKill; $('aSab').onclick = doSab; $('aAbil').onclick = doAbility;
