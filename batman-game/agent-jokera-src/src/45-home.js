// ====================================================================
//  HOME
// ====================================================================
function buildSwatches() {
  const box = $('swatches'); box.innerHTML = '';
  COLORS.forEach(([nm, c], i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'sw' + (i === myColor ? ' on' : '');
    b.style.background = c; b.title = nm; b.setAttribute('aria-label', nm);
    b.onclick = () => { myColor = i; store.set('aj_color', i); buildSwatches(); if (code) setPres({ c: i }); };
    box.appendChild(b);
  });
}
$('nick').value = myName;
$('nick').addEventListener('input', () => { myName = cleanName($('nick').value); store.set('aj_name', myName); });
function needName() {
  myName = cleanName($('nick').value);
  if (!myName) { $('nick').focus(); $('nick').classList.add('shake'); setTimeout(() => $('nick').classList.remove('shake'), 300); toast('Сначала введи имя'); return false; }
  return true;
}
// ---- match setup editor: map, number of Joker agents, special roles.
// Shared by the bot game on the home screen and the online host's lobby.
function setupEditor(el, cfg, onChange) {
  const desc = el.dataset.desc || '';
  el.innerHTML = `<div class="label">Карта</div>
    <div class="maps">${MAPS.map((m, i) => `<button type="button" class="mapc ${cfg.map === i ? 'on' : ''}" data-map="${i}"><img src="${mapThumb(i)}" alt=""><b>${esc(m.name)}</b><span>${esc(m.blurb)}</span></button>`).join('')}</div>
    <div class="row" style="justify-content:space-between"><span class="label">Агентов Джокера</span><div class="seg">${[1, 2].map(n => `<button type="button" data-tr="${n}" class="${cfg.tr === n ? 'on' : ''}">${n}</button>`).join('')}</div></div>
    <div class="label">Особые роли</div>
    <div class="rchips">${SPECIALS.map(r => `<button type="button" class="rchip ${ROLES[r].team} ${cfg.roles.includes(r) ? 'on' : ''}" data-role="${r}" aria-pressed="${cfg.roles.includes(r)}"><span>${ROLES[r].icon}</span>${esc(ROLES[r].name)}</button>`).join('')}</div>
    <div class="rdesc">${desc ? esc(desc) : 'Нажми на роль, чтобы включить или выключить её. Шутник появляется от 6 игроков, второй агент Джокера — от 7.'}</div>`;
  el.onclick = e => {
    const m = e.target.closest('[data-map]'), t = e.target.closest('[data-tr]'), r = e.target.closest('[data-role]');
    if (!m && !t && !r) return;
    if (m) cfg.map = +m.dataset.map;
    if (t) cfg.tr = +t.dataset.tr;
    if (r) { const id = r.dataset.role; cfg.roles = cfg.roles.includes(id) ? cfg.roles.filter(x => x !== id) : [...cfg.roles, id]; el.dataset.desc = `${ROLES[id].icon} ${ROLES[id].name}: ${ROLES[id].desc}`; }
    sfx.click(); onChange(cfg); setupEditor(el, cfg, onChange);
  };
}
function setupSummary(cfg) {
  const m = MAPS[cfg.map | 0];
  return `<div class="row" style="gap:8px"><img class="mini" src="${mapThumb(cfg.map | 0)}" alt=""><div><b>${esc(m.name)}</b><div class="empty">Агентов Джокера: ${cfg.tr} · ${cfg.roles.length ? cfg.roles.map(r => ROLES[r].icon + ' ' + ROLES[r].name).join(', ') : 'без особых ролей'}</div></div></div>`;
}
function segInit(id, attr, set) {
  const box = $(id);
  box.onclick = e => { const b = e.target.closest('button'); if (!b) return; box.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); set(+b.dataset[attr]); sfx.click(); };
}
segInit('botSeg', 'n', v => { botCount = v; });
setupEditor($('botSetup'), setup, cfg => { setup = cfg; saveSetup(); });
$('create').onclick = () => {
  audio(); if (!needName()) return;
  Net.room = Net.online;
  const taken = new Set(peersAll().filter(p => p.presence && p.presence.gm).map(p => p.presence.gm));
  let c; do { c = String(Math.floor(1000 + Math.random() * 9000)); } while (taken.has(c));
  enterGame(c, true);
};
$('joinCode').onclick = () => { audio(); if (!needName()) return; const c = ($('codeIn').value || '').replace(/\D/g, ''); if (c.length !== 4) { toast('Код — это 4 цифры'); return; } Net.room = Net.online; enterGame(c, false); };
$('games').addEventListener('click', e => { const b = e.target.closest('[data-join]'); if (!b) return; audio(); if (!needName()) return; Net.room = Net.online; enterGame(b.dataset.join, false); });
$('playBots').onclick = () => {
  audio(); if (!needName()) return;
  setMap(setup.map);
  Net.room = botRoom(); enterGame('bots', true, JSON.parse(JSON.stringify(setup)));
  spawnBots(botCount);
  setTimeout(hostStart, 300);
};
function renderGamesList() {
  if (!Net.online) return;
  const hosts = Net.online.peers().filter(p => p.presence && p.presence.h === 1 && /^\d{4}$/.test(p.presence.gm || '') && p.presence.g);
  const box = $('games');
  const html = !hosts.length ? '<div class="empty">Пока никто не создал игру. Создай свою и позови друзей.</div>' : hosts.map(h => {
    const g = h.presence.g, n = (g.pl || []).length, open = g.ph === 'lobby';
    return `<div class="game"><div><b>${esc(h.presence.gm)}</b> <span>· хост ${esc(cleanName(h.presence.n))} · игроков: ${n}${open ? '' : ' · идёт игра'}</span></div>
      ${open && n < 10 ? `<button class="btn ghost" data-join="${esc(h.presence.gm)}" style="font-size:14px;padding:7px 14px">Войти</button>` : '<span>занято</span>'}</div>`;
  }).join('');
  if (box.dataset.h !== html) { box.innerHTML = html; box.dataset.h = html; }
}

function enterGame(c, host, cfg) {
  code = c; G = null; prevG = null; role = null; spec = null; HG = null; myInf = 0; statusStr = ''; lobbyEditorOn = false;
  others.clear(); seenChat.clear(); resetHost();
  const used = new Set(peersAll().filter(p => p.presence && p.presence.gm === c && !p.isMe).map(p => p.presence.c));
  if (used.has(myColor)) { for (let i = 0; i < 10; i++) if (!used.has(i)) { myColor = i; break; } }
  const sp = spawnPos(Math.floor(Math.random() * 8), 8); me.x = sp.x; me.y = sp.y;
  setPres({ gm: c, n: myName, c: myColor, k: myPub, x: Math.round(me.x), y: Math.round(me.y), f: 1, mv: 0, h: host ? 1 : null, hs: host ? Date.now() : null, g: null, b: null, v: null, ch: null });
  if (host) { HG = lobbyState(cfg || JSON.parse(JSON.stringify(setup))); HS.dirty = true; }
  $('home').hidden = true; hostMissing = 0;
  showLobbyUI(!botMode());
  if (!botMode()) toast(host ? 'Игра создана. Скажи друзьям код ' + c : 'Подключаемся к игре ' + c + '…');
}
function leaveGame(msg) {
  closeTask(); $('meet').hidden = true; $('endScr').hidden = true; showLobbyUI(false); showHud(false); $('infBanner').hidden = true;
  setPres({ gm: null, h: null, hs: null, g: null, b: null, v: null, ch: null });
  code = null; G = null; HG = null; role = null; spec = null; $('miniMap').hidden = true;
  if (botMode()) Net.room = Net.online;
  $('home').hidden = false;
  if (msg) toast(msg);
}
$('leave').onclick = () => leaveGame();
$('endLeave').onclick = () => leaveGame();

function toast(text, color) {
  const t = document.createElement('div'); t.className = 'toast'; t.textContent = text; if (color) t.style.color = color;
  $('toasts').appendChild(t); setTimeout(() => t.remove(), 3400);
  while ($('toasts').children.length > 4) $('toasts').firstChild.remove();
}
let splashT = 0;
function splash(title, html, color, ms = 3500) {
  const s = $('splash'); s.hidden = false;
  s.innerHTML = `<h1 style="color:${color}">${esc(title)}</h1>${html ? `<p>${html}</p>` : ''}`;
  clearTimeout(splashT); splashT = setTimeout(() => { s.hidden = true; }, ms);
}

function showLobbyUI(on) { $('lobbyPanel').hidden = !on; $('stick').hidden = !(isTouch && (on || !$('actions').hidden)); }
$('start').onclick = () => { audio(); hostStart(); };
let lobbyEditorOn = false;
function renderLobby() {
  if ($('lobbyPanel').hidden || !G) return;
  $('lpCode').textContent = code;
  const ps = gamePeers();
  const ph = ps.map(p => `<span class="pchip"><i style="background:${COLORS[p.presence.c] ? COLORS[p.presence.c][1] : '#888'}"></i>${esc(cleanName(p.presence.n))}${p.presence.h === 1 ? ' 👑' : ''}${p.isMe ? ' (ты)' : ''}</span>`).join('');
  if ($('lpPlayers').dataset.h !== ph) { $('lpPlayers').innerHTML = ph; $('lpPlayers').dataset.h = ph; }
  const host = amHost();
  $('lpHost').hidden = !host; $('lpWait').hidden = host;
  if (host && !lobbyEditorOn) { lobbyEditorOn = true; setupEditor($('lpSetup'), HG.cfg, cfg => { HG.cfg = cfg; HG.map = cfg.map; setup = JSON.parse(JSON.stringify(cfg)); saveSetup(); HS.dirty = true; }); }
  if (!host) { lobbyEditorOn = false; setHTML($('lpSetup'), G.cfg ? setupSummary(G.cfg) : ''); }
  $('start').disabled = ps.length < 4;
  $('lpHint').textContent = ps.length < 4 ? `Нужно минимум 4 игрока, сейчас ${ps.length}. Отправь друзьям ссылку и код ${code}.` : (Net.real ? '' : 'Локальный режим: игроки — это вкладки этого браузера.');
}
