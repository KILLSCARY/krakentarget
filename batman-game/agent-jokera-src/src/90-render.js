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
let shakeT = 0;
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
  if (G && G.ph === 'eject' && ejectAnim) {
    if (shakeT > 0) { shakeT -= 1 / 60; ctx.save(); ctx.translate(rand(-4, 4) * shakeT * 4, rand(-4, 4) * shakeT * 4); drawEject(); ctx.restore(); } else drawEject();
  }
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
// ---- the arrest scene: Arkham Asylum at night, a spotlight, bars, a stamp
function fitFont(text, maxW, size, family, weight = '') {
  for (; size > 13; size--) { ctx.font = `${weight}${size}px ${family}`; if (ctx.measureText(text).width <= maxW) break; }
  return size;
}
function wrapLines(text, maxW) {
  const out = []; let cur = '';
  for (const w of text.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && ctx.measureText(t).width > maxW) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
const ease = k => 1 - Math.pow(1 - clamp(k, 0, 1), 3);
const easeBack = k => { k = clamp(k, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); };
// Gothic asylum silhouette, origin at the bottom centre, s = scale
function drawArkham(cx, by, s, t) {
  ctx.save(); ctx.translate(cx, by); ctx.scale(s, s);
  // searchlights sweeping the sky
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const [x, ph] of [[-200, 0], [200, 2.1]]) {
    const a = -Math.PI / 2 + Math.sin(t * .6 + ph) * .55;
    const gr = ctx.createLinearGradient(x, -290, x + Math.cos(a) * 900, -290 + Math.sin(a) * 900);
    gr.addColorStop(0, 'rgba(255,240,190,.22)'); gr.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, -290);
    ctx.lineTo(x + Math.cos(a - .09) * 900, -290 + Math.sin(a - .09) * 900); ctx.lineTo(x + Math.cos(a + .09) * 900, -290 + Math.sin(a + .09) * 900); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  const body = '#0c0f20', rim = 'rgba(140,160,230,.22)';
  const shape = () => {
    ctx.beginPath();
    ctx.moveTo(-340, 0); ctx.lineTo(-340, -120);
    ctx.lineTo(-325, -120); ctx.lineTo(-325, -185); ctx.lineTo(-312, -228); ctx.lineTo(-299, -185); ctx.lineTo(-299, -140); // left spire
    ctx.lineTo(-240, -140); ctx.lineTo(-240, -225); ctx.lineTo(-200, -295); ctx.lineTo(-160, -225); ctx.lineTo(-160, -150); // left tower
    ctx.lineTo(-70, -150); ctx.lineTo(-70, -300); ctx.lineTo(-40, -300); ctx.lineTo(0, -395); ctx.lineTo(40, -300); ctx.lineTo(70, -300); ctx.lineTo(70, -150); // central tower
    ctx.lineTo(160, -150); ctx.lineTo(160, -225); ctx.lineTo(200, -295); ctx.lineTo(240, -225); ctx.lineTo(240, -140); // right tower
    ctx.lineTo(299, -140); ctx.lineTo(299, -185); ctx.lineTo(312, -228); ctx.lineTo(325, -185); ctx.lineTo(325, -120);
    ctx.lineTo(340, -120); ctx.lineTo(340, 0); ctx.closePath();
  };
  shape(); ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = rim; ctx.lineWidth = 3; ctx.stroke();
  // lit arched windows (some flicker)
  for (let row = 0; row < 2; row++) for (let i = 0; i < 12; i++) {
    const x = -315 + i * 57; if (Math.abs(x) < 90) continue;
    const y = -112 + row * 52, seed = Math.sin(i * 12.9 + row * 78.2) * 43758.5, r0 = seed - Math.floor(seed);
    if (r0 < .3) continue;
    const flick = r0 > .85 ? .55 + Math.sin(t * 9 + i) * .45 : 1;
    ctx.fillStyle = r0 > .7 ? `rgba(125,255,154,${.75 * flick})` : `rgba(255,214,120,${.8 * flick})`;
    ctx.beginPath(); ctx.moveTo(x - 9, y + 26); ctx.lineTo(x - 9, y + 6); ctx.arc(x, y + 6, 9, Math.PI, 0); ctx.lineTo(x + 9, y + 26); ctx.closePath(); ctx.fill();
  }
  for (const x of [-200, 200]) for (const y of [-200, -165]) { ctx.fillStyle = 'rgba(255,214,120,.7)'; ctx.fillRect(x - 6, y, 12, 20); }
  // glowing rose window in the central tower
  const pulse = .6 + Math.sin(t * 2) * .2;
  const rg = ctx.createRadialGradient(0, -245, 4, 0, -245, 60); rg.addColorStop(0, `rgba(125,255,154,${.55 * pulse})`); rg.addColorStop(1, 'rgba(125,255,154,0)');
  ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(0, -245, 60, 0, TAU); ctx.fill();
  ctx.fillStyle = `rgba(160,255,180,${.85 * pulse})`; ctx.beginPath(); ctx.arc(0, -245, 26, 0, TAU); ctx.fill();
  ctx.strokeStyle = body; ctx.lineWidth = 4; ctx.beginPath(); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; ctx.moveTo(Math.cos(a) * 26, -245 + Math.sin(a) * 26); ctx.lineTo(-Math.cos(a) * 26, -245 - Math.sin(a) * 26); } ctx.stroke();
  // the gate
  ctx.fillStyle = '#05060c'; ctx.beginPath(); ctx.moveTo(-48, 0); ctx.lineTo(-48, -70); ctx.arc(0, -70, 48, Math.PI, 0); ctx.lineTo(48, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#3a4266'; ctx.lineWidth = 4; ctx.beginPath(); for (let x = -36; x <= 36; x += 12) { ctx.moveTo(x, 0); ctx.lineTo(x, -100 + Math.abs(x) * .6); } ctx.stroke();
  ctx.fillStyle = 'rgba(255,210,31,.85)'; ctx.font = '24px "Russo One", sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ARKHAM', 0, -128);
  ctx.restore();
}
function drawEject() {
  const a = ejectAnim, t = a.t;
  // sky
  const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#04050d'); sky.addColorStop(.55, '#0f0b26'); sky.addColorStop(.7, '#1a1236'); sky.addColorStop(1, '#05060c');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (const s of stars) { const tw = .35 + Math.sin(time * 2 + s.x) * .3; ctx.fillStyle = `rgba(255,255,255,${tw})`; ctx.fillRect(s.x % W, (s.y % (H * .7)), s.s, s.s); }
  const s = Math.min(W * .92 / 700, H * .3 / 395), by = H * .66, cx = W / 2;
  // bat-signal moon behind the tower
  const mx = cx + 250 * s, my = by - 395 * s - 30 * s, mr = 70 * Math.max(.7, s * 1.2);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const mg = ctx.createRadialGradient(mx, my, 4, mx, my, mr * 2); mg.addColorStop(0, 'rgba(255,236,170,.45)'); mg.addColorStop(.5, 'rgba(255,236,170,.14)'); mg.addColorStop(1, 'rgba(255,236,170,0)');
  ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr * 2, 0, TAU); ctx.fill(); ctx.restore();
  ctx.save(); ctx.translate(mx, my); batLogo(ctx, mr * 1.3, 'rgba(6,6,14,.85)'); ctx.restore();
  drawArkham(cx, by, s, time);
  // ground and drifting fog
  const gr = ctx.createLinearGradient(0, by, 0, H); gr.addColorStop(0, '#0b0d1c'); gr.addColorStop(1, '#030408'); ctx.fillStyle = gr; ctx.fillRect(0, by, W, H - by);
  for (let i = 0; i < 4; i++) {
    const fx = ((time * (12 + i * 7) + i * 300) % (W + 600)) - 300, fy = by + (i - 1) * 18;
    ctx.save(); ctx.translate(fx, fy); ctx.scale(1, .28);
    const fg = ctx.createRadialGradient(0, 0, 10, 0, 0, 260); fg.addColorStop(0, 'rgba(150,160,210,.12)'); fg.addColorStop(1, 'rgba(150,160,210,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(0, 0, 260, 0, TAU); ctx.fill(); ctx.restore();
  }
  // the prisoner under a spotlight
  const k = Math.max(1.7, Math.min(3, Math.min(W, H) / 210)), ay = by + (H - by) * .5;
  {
    const walk = ease(t / 1.4), ax = -60 + walk * (cx + 60);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const cone = ctx.createLinearGradient(cx, ay - H, cx, ay + 20); cone.addColorStop(0, 'rgba(255,240,190,0)'); cone.addColorStop(1, 'rgba(255,240,190,.2)');
    ctx.fillStyle = cone; ctx.beginPath(); ctx.moveTo(cx - 20 * k, ay - H); ctx.lineTo(cx + 20 * k, ay - H); ctx.lineTo(cx + 34 * k, ay + 10); ctx.lineTo(cx - 34 * k, ay + 10); ctx.closePath(); ctx.fill();
    ctx.restore();
    const pool = ctx.createRadialGradient(cx, ay + 12 * k, 4, cx, ay + 12 * k, 44 * k); pool.addColorStop(0, 'rgba(255,240,190,.35)'); pool.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(cx, ay + 12 * k, 44 * k, 13 * k, 0, 0, TAU); ctx.fill();
    if (a.who >= 0) drawAgent(ctx, ax, ay, a.ci, { scale: k, t: time, moving: walk < 1, wp: t * 12, facing: 1, grin: a.jest && t > 2.4 });
    // bars slam down (an empty cell simply stands there)
    const drop = a.who >= 0 ? easeBack((t - 1.5) / .45) : 1;
    if (t > 1.5 || a.who < 0) {
      const top = ay - 52 * k, bottom = ay + 14 * k, h = bottom - top, yOff = (drop - 1) * (h + 120);
      ctx.save(); ctx.translate(0, yOff);
      ctx.fillStyle = '#2a3050'; ctx.fillRect(cx - 30 * k, top - 6 * k, 60 * k, 6 * k); ctx.fillRect(cx - 30 * k, bottom, 60 * k, 5 * k);
      for (let i = -2; i <= 2; i++) {
        const x = cx + i * 12 * k, bg = ctx.createLinearGradient(x - 2.5 * k, 0, x + 2.5 * k, 0);
        bg.addColorStop(0, '#5a6386'); bg.addColorStop(.5, '#c8d0ec'); bg.addColorStop(1, '#4a5274');
        ctx.fillStyle = bg; ctx.fillRect(x - 2.5 * k, top, 5 * k, h);
      }
      ctx.restore();
      if (!a.clank && a.who >= 0 && drop >= .98) { a.clank = true; tone(90, .25, 'square', .06, -30); tone(180, .12, 'square', .04, -60, .02); }
    }
  }
  // text block: name, verdict (typed), then the explanation
  const maxW = W * .88, big = W < 520 ? 34 : 44;
  let y = Math.max(54, H * .1);
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  if (a.name) {
    const fs = fitFont(a.name, maxW, big, '"Russo One", sans-serif');
    ctx.globalAlpha = clamp(t / .4, 0, 1);
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(a.name, W / 2, y + fs * .5);
    const nc = a.ci === 9 ? '#c8c8dc' : COLORS[a.ci][1];
    ctx.fillStyle = nc; ctx.shadowColor = nc; ctx.shadowBlur = 18; ctx.fillText(a.name, W / 2, y + fs * .5); ctx.shadowBlur = 0;
    ctx.globalAlpha = 1; y += fs * .5 + 14;
  }
  const vfs = fitFont(a.verdict, maxW, a.name ? (W < 520 ? 24 : 30) : big, '"Russo One", sans-serif');
  const typed = a.verdict.slice(0, Math.floor(clamp((t - .4) * 26, 0, a.verdict.length)));
  ctx.font = `${vfs}px "Russo One", sans-serif`; ctx.fillStyle = a.vcol; ctx.fillText(typed, W / 2, y + vfs);
  y += vfs + 16;
  if (t > .4 + a.verdict.length / 26 + .2) {
    ctx.font = '600 15px Inter, sans-serif'; ctx.fillStyle = 'rgba(207,212,232,.85)';
    for (const line of wrapLines(a.sub, maxW)) { ctx.fillText(line, W / 2, y + 15); y += 21; }
  }
  // rubber stamp
  if (a.stamp && t > 2.1) {
    const p = clamp((t - 2.1) / .18, 0, 1), sc = 1 + (1 - p) * 1.4;
    if (p >= 1 && !a.stamped) { a.stamped = true; tone(70, .18, 'sawtooth', .06, -20); shakeT = .25; }
    const fs = W < 520 ? 26 : 34; ctx.font = `${fs}px "Russo One", sans-serif`;
    const tw = ctx.measureText(a.stamp).width + 28, sx = clamp(cx + 46 * k, tw / 2 + 10, W - tw / 2 - 10), sy = ay - 62 * k;
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(-.18); ctx.scale(sc, sc); ctx.globalAlpha = p * .95;
    ctx.strokeStyle = a.scol; ctx.lineWidth = 4; rr(ctx, -tw / 2, -fs * .85, tw, fs * 1.3, 8); ctx.stroke();
    ctx.lineWidth = 1.5; rr(ctx, -tw / 2 + 5, -fs * .85 + 5, tw - 10, fs * 1.3 - 10, 5); ctx.stroke();
    ctx.fillStyle = a.scol; ctx.textAlign = 'center'; ctx.fillText(a.stamp, 0, fs * .32);
    ctx.restore();
  }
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
