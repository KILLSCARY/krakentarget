// ====================================================================
//  INPUT
// ====================================================================
const keys = {};
addEventListener('keydown', e => {
  if (e.target && e.target.tagName === 'INPUT') return;
  keys[e.code] = true;
  if (!code || modalOpen) { if (e.code === 'Escape' && modalOpen) closeTask(); return; }
  if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); doUse(); }
  if (e.code === 'KeyQ') doKill();
  if (e.code === 'KeyF') doSab();
});
addEventListener('keyup', e => { keys[e.code] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
let joy = { x: 0, y: 0 }, stickId = null;
const stick = $('stick'), knob = $('knob');
function stickMove(t) {
  const r = stick.getBoundingClientRect(); let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2);
  const m = Math.hypot(dx, dy), max = r.width / 2; if (m > max) { dx = dx / m * max; dy = dy / m * max; }
  joy.x = dx / max; joy.y = dy / max; knob.style.transform = `translate(${dx}px,${dy}px)`;
}
stick.addEventListener('touchstart', e => { e.preventDefault(); const t = e.changedTouches[0]; stickId = t.identifier; stickMove(t); }, { passive: false });
stick.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) if (t.identifier === stickId) stickMove(t); }, { passive: false });
const endStick = () => { joy.x = joy.y = 0; knob.style.transform = ''; stickId = null; };
stick.addEventListener('touchend', endStick); stick.addEventListener('touchcancel', endStick);

// ====================================================================
//  MAIN LOOP
// ====================================================================
function canMove() {
  if (!code || modalOpen || !G) return false;
  if (G.ph === 'lobby') return true;
  return G.ph === 'play' && role !== 'spec' && !!role;
}
function sendPos(force) {
  const x = Math.round(me.x), y = Math.round(me.y), mv = me.moving ? 1 : 0;
  if (force || x !== lastSent.x || y !== lastSent.y || me.facing !== lastSent.f || mv !== lastSent.mv) { lastSent = { x, y, f: me.facing, mv }; setPres({ x, y, f: me.facing, mv }); }
}
function update(dt) {
  time += dt;
  if (infCdLocal > 0 && G && G.ph === 'play') infCdLocal -= dt;
  if (sabCdLocal > 0 && G && G.ph === 'play') sabCdLocal -= dt;
  if (myInf > 0 && G && G.ph === 'play') myInf = Math.max(0, myInf - dt);
  if (code) {
    const h = hostPeer();
    if (h && h.presence.g) {
      hostMissing = 0;
      const g = h.presence.g;
      if (g !== G && JSON.stringify(g) !== JSON.stringify(G)) onState(g);
    } else if (!amHost()) { hostMissing += dt; if (hostMissing > 6) leaveGame(G ? 'Хост покинул игру' : 'Игра с кодом ' + code + ' не найдена'); }
    if (amHost()) { botsTick(dt); hostTick(dt); }
  }
  me.moving = false;
  if (canMove()) {
    let mx = joy.x, my = joy.y;
    if (keys.KeyA || keys.ArrowLeft) mx -= 1; if (keys.KeyD || keys.ArrowRight) mx += 1;
    if (keys.KeyW || keys.ArrowUp) my -= 1; if (keys.KeyS || keys.ArrowDown) my += 1;
    const m = Math.hypot(mx, my);
    if (m > .1) {
      const ghost = arrested(meIdx()), sp = ghost ? 260 : 210, k = Math.min(1, m) / m;
      const nx = me.x + mx * k * sp * dt, ny = me.y + my * k * sp * dt;
      if (ghost) { me.x = clamp(nx, 20, MW - 20); me.y = clamp(ny, 20, MH - 20); }
      else if (walkable(nx, ny)) { me.x = nx; me.y = ny; }
      else if (Math.abs(nx - me.x) > .05 && walkable(nx, me.y)) me.x = nx;
      else if (Math.abs(ny - me.y) > .05 && walkable(me.x, ny)) me.y = ny;
      else {
        // corner assist: slide sideways toward a nearby opening
        const vx = mx * k, vy = my * k, step = sp * dt;
        const along = Math.abs(vy) >= Math.abs(vx);
        for (let d = 4; d <= 34; d += 3) {
          let moved = false;
          for (const sgn of [1, -1]) {
            const px = along ? me.x + sgn * d : me.x, py = along ? me.y : me.y + sgn * d;
            const qx = along ? px : px + Math.sign(vx) * step, qy = along ? py + Math.sign(vy) * step : py;
            if (walkable(qx, qy)) {
              const sx = along ? me.x + sgn * Math.min(step, d) : me.x, sy = along ? me.y : me.y + sgn * Math.min(step, d);
              if (walkable(sx, sy)) { me.x = sx; me.y = sy; moved = true; break; }
            }
          }
          if (moved) break;
        }
      }
      if (Math.abs(mx) > .1) me.facing = mx > 0 ? 1 : -1;
      me.moving = true; me.wp += dt * 14;
    }
  }
  sendTimer -= dt;
  if (code && sendTimer <= 0) { sendTimer = 1 / 15; sendPos(); }
  const mp = myPeer(), seen = new Set();
  for (const p of gamePeers()) {
    if (p.peer === mp) continue; seen.add(p.peer);
    const pr = p.presence; let o = others.get(p.peer);
    if (!o) { o = { x: +pr.x || 0, y: +pr.y || 0, wp: 0, facing: 1 }; others.set(p.peer, o); }
    const tx = +pr.x || 0, ty = +pr.y || 0;
    if (Math.hypot(tx - o.x, ty - o.y) > 220) { o.x = tx; o.y = ty; }
    const k = pr.bot ? 1 : Math.min(1, dt * 12);
    o.x += (tx - o.x) * k; o.y += (ty - o.y) * k;
    o.facing = pr.f === -1 ? -1 : 1; o.moving = !!pr.mv; if (o.moving) o.wp += dt * 14;
    o.ci = pr.c | 0; o.n = cleanName(pr.n);
  }
  for (const k of [...others.keys()]) if (!seen.has(k)) others.delete(k);
  for (const f of fx) f.t += dt; fx = fx.filter(f => f.t < 1.4);
  if (ejectAnim) ejectAnim.t += dt;
  document.body.classList.toggle('ejecting', !!(G && G.ph === 'eject' && $('meet').hidden));
  if (G && G.ph === 'meet') { collectChat(); renderMeeting(); $('meetTimer').textContent = Math.max(0, Math.ceil(G.tl || 0)) + ' с'; }
  updateButtons();
  if (!code) renderGamesList(); else renderLobby();
  // infection banner
  const ib = $('infBanner'), showInf = G && G.ph === 'play' && isCrewSide() && myInf > 0 && !arrested(meIdx());
  ib.hidden = !showInf;
  if (showInf) { const t = `<b>☣ ${Math.ceil(myInf)} с</b>Ты заражён! Прими антидот в медблоке 💉`; if (ib.innerHTML !== t) ib.innerHTML = t; }
  if (G && G.ph === 'play') renderHud();
}

// ====================================================================
//  BOOT
// ====================================================================
buildSwatches(); resize(); renderMap();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(renderMap);
(async () => {
  await initKeys();
  requestAnimationFrame(frame);
  await initNet();
  $('net').innerHTML = Net.real
    ? '<span class="dot"></span><span>Онлайн. Друзья, открывшие эту страницу, увидят твою игру.</span>'
    : '<span class="dot off"></span><span>Онлайн недоступен здесь: игры видны только во вкладках этого браузера.</span>';
  if (Net.real && Net.online.onConnection) Net.online.onConnection(c => { if (!c && code && !botMode()) toast('Связь потеряна, переподключаемся…'); }, () => {});
})();
