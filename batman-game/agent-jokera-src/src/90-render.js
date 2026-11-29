// ====================================================================
//  RENDER
// ====================================================================
let dpr = 1, viewScale = 1;
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  // fill the whole screen in any orientation; phones zoom in so agents stay big
  const sw = innerWidth, sh = innerHeight, short = Math.min(sw, sh);
  viewScale = short / (short < 560 ? 420 : 600);
  W = Math.round(sw / viewScale); H = Math.round(sh / viewScale);
  canvas.style.width = sw + 'px'; canvas.style.height = sh + 'px';
  canvas.width = Math.round(sw * dpr); canvas.height = Math.round(sh * dpr);
  document.body.classList.toggle('small', sw < 700);
}
addEventListener('resize', resize);
function visionR() {
  if (!G || G.ph === 'lobby' || iAmOut()) return 9999;
  if (role === 'tr') return VIS.tr;
  return G.sb > 0 && spec !== 'eng' ? VIS.dark : VIS.crew;
}
function render() {
  const s = viewScale * dpr;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  ctx.fillStyle = '#05060b'; ctx.fillRect(0, 0, W, H);
  if (!code) { menuBackdrop(); return; }
  const tx = clamp(me.x - W / 2, -40, MW - W + 40), ty = clamp(me.y - H / 2, -40, MH - H + 40);
  camX += (tx - camX) * .2; camY += (ty - camY) * .2;
  ctx.save(); ctx.translate(-Math.round(camX), -Math.round(camY));
  ctx.drawImage(mapCv, 0, 0, MW, MH);
  drawWorld();
  ctx.restore();
  const vr = visionR();
  if (vr < 9999) {
    const cx = me.x - camX, cy = me.y - camY;
    const gr = ctx.createRadialGradient(cx, cy, vr * .55, cx, cy, vr);
    gr.addColorStop(0, 'rgba(3,4,10,0)'); gr.addColorStop(1, 'rgba(3,4,10,.94)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(3,4,10,.94)'; ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, vr, 0, TAU, true); ctx.fill();
  }
  if (G && G.sb > 0 && isCrewSide()) { ctx.fillStyle = `rgba(255,210,31,${.05 + Math.sin(time * 6) * .03})`; ctx.fillRect(0, 0, W, H); }
  if (G && G.ph === 'play' && isCrewSide() && myInf > 0) {
    const a = .12 + (1 - myInf / INF_TIME) * .25 + Math.sin(time * (3 + (1 - myInf / INF_TIME) * 6)) * .06;
    const v = ctx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .85);
    v.addColorStop(0, 'rgba(60,255,90,0)'); v.addColorStop(1, `rgba(60,255,90,${a})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  if (G && G.ph === 'eject' && ejectAnim) drawEject();
}
function drawWorld() {
  const mi = meIdx(), out = iAmOut(), vr = visionR();
  const seeable = o => out || dist(me, o) < vr + 20;
  if (G && G.ph === 'play') {
    for (const i of myTasks) {
      if (doneTasks.includes(i)) continue;
      const s = ST[i], p = .5 + Math.sin(time * 4 + i) * .5;
      ctx.strokeStyle = role === 'tr' ? `rgba(180,108,255,${.3 + p * .3})` : `rgba(255,210,31,${.5 + p * .5})`; ctx.lineWidth = 3;
      rr(ctx, s.x - 18, s.y - 18, 36, 36, 8); ctx.stroke();
      ctx.fillStyle = role === 'tr' ? '#b46cff' : '#ffd21f'; ctx.font = '18px "Russo One", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', s.x, s.y + 7);
    }
    if (G.sb > 0 && isCrewSide()) { const p = .5 + Math.sin(time * 8) * .5; ctx.strokeStyle = `rgba(255,210,31,${p})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(FIXPT.x, FIXPT.y - 8, 30, 0, TAU); ctx.stroke(); }
    if (isCrewSide() && myInf > 0) { const p = .5 + Math.sin(time * 8) * .5; ctx.strokeStyle = `rgba(93,255,138,${p})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(ANTI.x, ANTI.y - 10, 34, 0, TAU); ctx.stroke(); }
    if (myCard()) { const p = .5 + Math.sin(time * 6) * .5; ctx.strokeStyle = `rgba(93,255,138,${p})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(LAB.x, LAB.y, 40, 0, TAU); ctx.stroke(); }
    const used = (G.em || []).includes(mi);
    ctx.fillStyle = used ? '#3a3410' : `rgba(255,210,31,${.75 + Math.sin(time * 3) * .25})`; ctx.beginPath(); ctx.arc(TABLE.x, TABLE.y - 4, 18, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#111'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(TABLE.x, TABLE.y - 4); batLogo(ctx, 26, '#111'); ctx.restore();
    // little status lights that make each map feel alive
    for (const [x, y, c] of MAP.blinks) { const on = Math.sin(time * 3 + x * .07 + y * .03) > 0; ctx.fillStyle = on ? c : 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(x, y, 3, 0, TAU); ctx.fill(); if (on) { ctx.fillStyle = c + '33'; ctx.beginPath(); ctx.arc(x, y, 9, 0, TAU); ctx.fill(); } }
    // clue cards on the floor
    for (const c of G.cards || []) if (c[3] < 0 && seeable({ x: c[0], y: c[1] })) drawCard(ctx, c[0], c[1] + Math.sin(time * 3 + c[2]) * 2, (c[2] * 1.7) % 1 - .5);
  }
  for (const f of fx) {
    const k = f.t / 1.4, c = f.k === 'inf' ? '93,255,138' : '90,168,255';
    ctx.strokeStyle = `rgba(${c},${1 - k})`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(f.x, f.y - 10, 10 + k * 70, 0, TAU); ctx.stroke();
    ctx.fillStyle = `rgba(${c},${(1 - k) * .35})`; ctx.beginPath(); ctx.arc(f.x, f.y - 10, 20 + k * 40, 0, TAU); ctx.fill();
    if (f.k !== 'inf') { ctx.globalAlpha = 1 - k; ctx.font = '22px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(f.k === 'vac' ? '💉' : '🛡', f.x, f.y - 40 - k * 20); ctx.globalAlpha = 1; }
  }
  if (role === 'tr' && G && G.ph === 'play') for (const [x, y] of teamTraps) drawTrap(ctx, x, y, time);
  const carriers = G && G.cards ? G.cards.filter(c => c[3] >= 0).map(c => c[3]) : [];
  const list = [];
  for (const [peer, o] of others) {
    const j = idxOf(peer), jailed = j >= 0 && arrested(j) && G.ph !== 'lobby';
    if (jailed && !out) continue;
    if (!seeable(o)) continue;
    list.push({ y: o.y, j, o, jailed });
  }
  list.push({ y: me.y, j: mi, o: me, jailed: arrested(mi) && G && G.ph !== 'lobby', self: true });
  list.sort((a, b) => a.y - b.y);
  for (const a of list) {
    const ci = a.self ? myColor : a.o.ci;
    const sick = a.self && isCrewSide() && myInf > 0;
    const grin = role === 'tr' && G && G.ph !== 'lobby' && (a.self || mates.includes(a.j));
    drawAgent(ctx, a.o.x, a.o.y, ci, { facing: a.o.facing, wp: a.o.wp, moving: a.o.moving, t: time, ghost: a.jailed, jail: a.jailed, sick, grin });
    if (role === 'tr' && infList.includes(a.j) && G && G.ph === 'play') { ctx.fillStyle = '#5dff8a'; ctx.font = '16px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('☣', a.o.x - 14, a.o.y - 50); }
    if (carriers.includes(a.j) && G && G.ph === 'play') drawCard(ctx, a.o.x + 14, a.o.y - 52 + Math.sin(time * 4) * 2, .25, .8);
    const nm = a.self ? myName : (a.o.n || nameI(a.j));
    ctx.font = '600 12px Inter, sans-serif'; ctx.textAlign = 'center';
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)'; ctx.strokeText(nm, a.o.x, a.o.y - 44);
    ctx.fillStyle = grin ? '#d59aff' : a.jailed ? '#aab' : '#fff';
    ctx.fillText(nm, a.o.x, a.o.y - 44);
  }
  const u = useTarget();
  if (u && G && G.ph === 'play') {
    const t = 'E — ' + u.t;
    ctx.font = '600 13px Inter, sans-serif'; const w = ctx.measureText(t).width + 18;
    ctx.fillStyle = 'rgba(10,12,24,.85)'; rr(ctx, me.x - w / 2, me.y + 20, w, 24, 8); ctx.fill();
    ctx.fillStyle = '#ffd21f'; ctx.textAlign = 'center'; ctx.fillText(t, me.x, me.y + 37);
  }
}
const stars = Array.from({ length: 220 }, () => ({ x: Math.random() * 2400, y: Math.random() * 1600, s: Math.random() * 1.6 + .3 }));
function menuBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0b0820'); g.addColorStop(1, '#05060b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of stars) { ctx.fillStyle = `rgba(255,255,255,${.3 + Math.sin(time * 2 + s.x) * .2})`; ctx.fillRect(s.x % W, s.y % H, s.s, s.s); }
  const gap = Math.min(107, W / 7.5);
  for (let i = 0; i < 7; i++) {
    const x = W / 2 + (i - 3) * gap, y = H - 70 + Math.sin(time * 2 + i) * 3;
    drawAgent(ctx, x, y, [0, 1, 2, 3, 6, 7, 8][i], { scale: Math.min(1.9, gap / 56), t: time + i, facing: i < 4 ? 1 : -1, grin: i === 4 && Math.sin(time * 1.3) > .6, sick: i === 2 });
  }
}
function drawEject() {
  const a = ejectAnim, t = a.t, gy = H * .72;
  ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, W, H);
  for (const s of stars) { const x = ((s.x - t * 60 * s.s) % W + W) % W; ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fillRect(x, s.y % H, s.s, s.s); }
  // Arkham on the horizon
  ctx.fillStyle = '#0e1020'; ctx.fillRect(0, gy, W, H - gy);
  ctx.fillStyle = '#161a30'; for (let x = 20, i = 0; x < W; x += 100, i++) ctx.fillRect(x, gy - 50 - (i % 3) * 30, 70, H);
  ctx.strokeStyle = '#2a3050'; ctx.lineWidth = 6; for (let x = 0; x < W; x += 24) { ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x, gy + 90); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,210,31,.8)'; ctx.font = '22px "Russo One", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('АРКХЭМ', W / 2, gy - 95);
  const bx = W * .78, by = H * .16;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const sg = ctx.createRadialGradient(bx, by, 10, bx, by, 100); sg.addColorStop(0, 'rgba(255,236,170,.35)'); sg.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(bx, by, 100, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(bx, by); batLogo(ctx, 100, 'rgba(8,8,16,.8)'); ctx.restore();
  if (a.who >= 0) {
    const k = Math.min(1, t / 3.5), x = W * .12 + k * (W * .38), y = gy + 40;
    drawAgent(ctx, x, y, a.ci, { scale: 2.2, t, moving: k < 1, wp: t * 10, jail: k >= 1 });
    if (k >= 1) { ctx.strokeStyle = '#8a90a8'; ctx.lineWidth = 4; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 14, gy - 50); ctx.lineTo(W / 2 + i * 14, gy + 70); ctx.stroke(); } }
  }
  const n = Math.min(a.text.length, Math.floor(t * 22)), fs = Math.min(30, W / 16);
  ctx.textAlign = 'center'; ctx.font = `${fs}px "Russo One", sans-serif`; ctx.fillStyle = '#fff';
  ctx.fillText(a.text.slice(0, n), W / 2, H * .36);
  if (t > a.text.length / 22 + .3) { ctx.font = '600 15px Inter, sans-serif'; ctx.fillStyle = '#9aa3c0'; ctx.fillText(a.sub, W / 2, H * .36 + 34); }
}

let last = performance.now();
function frame(t) {
  const dt = Math.min(.05, (t - last) / 1000); last = t;
  try { update(dt); render(); drawMiniMap(); } catch (e) { console.error(e); }
  requestAnimationFrame(frame);
}


// ---- full-screen map overlay (M or the map button)
function drawMiniMap() {
  const box = $('miniMap'); if (box.hidden) return;
  const cv = $('mmCan'), g = cv.getContext('2d');
  const maxW = Math.min(innerWidth - 32, 900), maxH = innerHeight - 120, s = Math.min(maxW / MW, maxH / MH);
  const w = Math.round(MW * s), h = Math.round(MH * s), d = Math.min(2, devicePixelRatio || 1);
  if (cv.width !== Math.round(w * d)) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
  g.setTransform(d, 0, 0, d, 0, 0); g.drawImage(mapCv, 0, 0, w, h);
  g.fillStyle = 'rgba(5,6,12,.35)'; g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  for (const r of ROOMS) { g.font = `${Math.max(10, 15 * s * 1.6)}px "Russo One", sans-serif`; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(r.name, (r.x + r.w / 2) * s, (r.y + r.h / 2) * s); }
  const mark = (p, txt, col) => { g.font = '16px sans-serif'; g.fillStyle = col; g.beginPath(); g.arc(p.x * s, p.y * s, 11, 0, TAU); g.fill(); g.fillStyle = '#000'; g.fillText(txt, p.x * s, p.y * s + 5); };
  mark(ANTI, '💉', '#5dff8a'); mark(LAB, '🔬', '#5aa8ff'); mark(FIXPT, '⚡', '#ffd21f'); mark(TABLE, '🦇', '#ffd21f');
  if (G && G.ph === 'play') for (const i of myTasks) if (!doneTasks.includes(i)) { g.fillStyle = role === 'tr' || role === 'jest' ? '#b46cff' : '#ffd21f'; g.font = '15px "Russo One", sans-serif'; g.fillText('!', ST[i].x * s, ST[i].y * s + 5); }
  const p = .5 + Math.sin(time * 6) * .5;
  g.strokeStyle = `rgba(255,255,255,${.5 + p * .5})`; g.lineWidth = 2; g.beginPath(); g.arc(me.x * s, me.y * s, 8 + p * 4, 0, TAU); g.stroke();
  g.fillStyle = COLORS[myColor][1]; g.beginPath(); g.arc(me.x * s, me.y * s, 6, 0, TAU); g.fill();
}
