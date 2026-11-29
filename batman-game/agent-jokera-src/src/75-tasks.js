// ====================================================================
//  TASK MINI-GAMES
// ====================================================================
function openTask(i) {
  modalOpen = true; $('task').hidden = false;
  const body = $('taskBody'); body.innerHTML = '';
  const special = { fix: ['Починить щиток', 'hold'], cure: ['Принять антидот', 'hold'], an: ['Анализ улики', 'hold'] }[i];
  const kind = special ? special[1] : ST[i].k;
  $('taskTitle').textContent = special ? special[0] : ST[i].n;
  const done = () => {
    if (i === 'fix') { blob.fx++; sendBlob(); toast('Щиток починен', '#5dff8a'); }
    else if (i === 'cure') { blob.cu++; sendBlob(); if (myInf <= 0) toast('Ты здоров, антидот не понадобился'); }
    else if (i === 'an') { blob.an++; sendBlob(); }
    else if (!doneTasks.includes(i)) { doneTasks.push(i); if (role === 'crew') { blob.t = doneTasks.slice(); sendBlob(); } toast('Задание выполнено: ' + ST[i].n, '#5dff8a'); }
    sfx.task(); setTimeout(closeTask, 350); renderHud();
  };
  ({ hold: taskHold, code: taskCode, wires: taskWires, virus: taskVirus })[kind](body, done, i);
}
function closeTask() { modalOpen = false; $('task').hidden = true; $('taskBody').innerHTML = ''; }
$('taskX').onclick = closeTask;
function taskHold(box, done, i) {
  const txt = { fix: 'Держи, чтобы восстановить питание', cure: 'Держи, пока антидот не введётся полностью', an: 'Держи, пока Бэт-компьютер сверяет отпечатки на карте' }[i] || 'Держи кнопку, пока шкала не заполнится';
  const secs = i === 'cure' ? 4 : i === 'an' ? 3 : 2.6;
  box.innerHTML = `<p class="sub" style="margin:0 0 10px;text-align:left">${txt}</p><button class="hold ${i === 'cure' || i === 'an' ? 'green' : ''}" id="holdB" type="button">ДЕРЖИ</button><div class="prog"><i id="holdP"></i></div>`;
  let p = 0, down = false, last = performance.now(), fin = false;
  const b = $('holdB');
  const on = e => { e.preventDefault(); down = true; }, off = () => { down = false; };
  b.addEventListener('pointerdown', on); addEventListener('pointerup', off); b.addEventListener('pointerleave', off);
  const kd = e => { if (e.code === 'Space' || e.code === 'KeyE') down = true; }, ku = e => { if (e.code === 'Space' || e.code === 'KeyE') down = false; };
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const step = t => {
    if (!$('holdP') || fin) { removeEventListener('pointerup', off); removeEventListener('keydown', kd); removeEventListener('keyup', ku); return; }
    const dt = (t - last) / 1000; last = t;
    p = clamp(p + (down ? dt / secs : -dt / 6), 0, 1); $('holdP').style.width = (p * 100) + '%';
    b.textContent = down ? 'ИДЁТ…' : 'ДЕРЖИ';
    if (down && Math.random() < .2) tone(300 + p * 600, .04, 'sine', .015);
    if (p >= 1) { fin = true; done(); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function taskCode(box, done) {
  const target = String(Math.floor(1000 + Math.random() * 9000)); let cur = '';
  box.innerHTML = `<div class="screen"><small>Шифр с экрана:</small>${target}</div><div class="screen" id="cIn" style="margin-top:8px;min-height:34px">____</div>
    <div class="pad" id="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map(k => `<button type="button" data-k="${k}">${k}</button>`).join('')}</div>`;
  const show = () => { $('cIn').textContent = (cur + '____').slice(0, 4); };
  const press = k => {
    if (k === '⌫') cur = cur.slice(0, -1);
    else if (k === '✓') { if (cur === target) return done(); $('cIn').classList.add('shake'); tone(150, .2, 'square', .04); setTimeout(() => { if ($('cIn')) $('cIn').classList.remove('shake'); }, 300); cur = ''; }
    else if (cur.length < 4) { cur += k; tone(700 + +k * 30, .04, 'triangle', .03); if (cur === target) { show(); return done(); } }
    show();
  };
  $('pad').onclick = e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); };
  const kd = e => { if (!$('pad')) return removeEventListener('keydown', kd); if (/^\d$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); else if (e.key === 'Enter') press('✓'); };
  addEventListener('keydown', kd);
}
function taskWires(box, done) {
  const cols = ['#ff4d5e', '#ffd21f', '#5aa8ff', '#b46cff'];
  const right = shuffle([0, 1, 2, 3]);
  box.innerHTML = `<p class="sub" style="margin:0 0 10px;text-align:left">Соедини провода одного цвета: нажми слева, потом справа.</p>
    <div class="wires" id="wb"><svg id="wsvg"></svg><div class="wcol">${cols.map((c, i) => `<button type="button" class="wire" data-l="${i}" style="background:${c}" aria-label="Провод слева ${i + 1}"></button>`).join('')}</div>
    <div class="wcol">${right.map(i => `<button type="button" class="wire" data-r="${i}" style="background:${cols[i]}" aria-label="Провод справа"></button>`).join('')}</div></div>`;
  let sel = null, ok = 0;
  $('wb').onclick = e => {
    const l = e.target.closest('[data-l]'), r = e.target.closest('[data-r]');
    if (l && !l.classList.contains('ok')) { document.querySelectorAll('.wire.sel').forEach(x => x.classList.remove('sel')); sel = l; l.classList.add('sel'); tone(500, .04, 'triangle', .03); }
    else if (r && sel && !r.classList.contains('ok')) {
      if (r.dataset.r === sel.dataset.l) {
        const wb = $('wb').getBoundingClientRect(), a = sel.getBoundingClientRect(), b = r.getBoundingClientRect();
        const ln = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        ln.setAttribute('x1', a.right - wb.left); ln.setAttribute('y1', a.top + a.height / 2 - wb.top);
        ln.setAttribute('x2', b.left - wb.left); ln.setAttribute('y2', b.top + b.height / 2 - wb.top);
        ln.setAttribute('stroke', cols[+sel.dataset.l]); ln.setAttribute('stroke-width', '7'); ln.setAttribute('stroke-linecap', 'round');
        $('wsvg').appendChild(ln); sel.classList.remove('sel'); sel.classList.add('ok'); r.classList.add('ok'); sel = null; ok++;
        tone(800, .06, 'triangle', .04); if (ok === 4) done();
      } else { tone(150, .15, 'square', .04); sel.classList.remove('sel'); sel = null; }
    }
  };
}
function taskVirus(box, done) {
  box.innerHTML = `<p class="sub" style="margin:0 0 10px;text-align:left">Кликай по вирусам, пока не уничтожишь все.</p><canvas id="vcan" width="600" height="400"></canvas>`;
  const cv = $('vcan'), g = cv.getContext('2d');
  const vs = Array.from({ length: 6 }, () => ({ x: rand(60, 540), y: rand(60, 340), vx: rand(-140, 140), vy: rand(-140, 140), r: 26, a: rand(0, 6) }));
  let pops = [], last = performance.now();
  cv.onpointerdown = e => {
    const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) * cv.width / b.width, y = (e.clientY - b.top) * cv.height / b.height;
    for (const v of vs) if (!v.dead && Math.hypot(v.x - x, v.y - y) < v.r + 12) { v.dead = true; pops.push({ x: v.x, y: v.y, t: 0 }); tone(1200, .06, 'sine', .04, -800); break; }
    if (vs.every(v => v.dead)) setTimeout(done, 250);
  };
  const step = t => {
    if (!$('vcan')) return;
    const dt = Math.min(.05, (t - last) / 1000); last = t;
    g.fillStyle = '#071510'; g.fillRect(0, 0, 600, 400);
    g.strokeStyle = 'rgba(93,255,138,.08)'; for (let x = 0; x < 600; x += 30) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 400); g.stroke(); } for (let y = 0; y < 400; y += 30) { g.beginPath(); g.moveTo(0, y); g.lineTo(600, y); g.stroke(); }
    for (const v of vs) {
      if (v.dead) continue;
      v.x += v.vx * dt; v.y += v.vy * dt; v.a += dt * 2;
      if (v.x < v.r || v.x > 600 - v.r) v.vx *= -1; if (v.y < v.r || v.y > 400 - v.r) v.vy *= -1;
      g.save(); g.translate(v.x, v.y); g.rotate(v.a);
      g.strokeStyle = '#5fd13a'; g.lineWidth = 4;
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.beginPath(); g.moveTo(Math.cos(a) * v.r, Math.sin(a) * v.r); g.lineTo(Math.cos(a) * (v.r + 10), Math.sin(a) * (v.r + 10)); g.stroke(); }
      g.fillStyle = '#3fae25'; g.shadowColor = '#7dff4d'; g.shadowBlur = 16; g.beginPath(); g.arc(0, 0, v.r, 0, TAU); g.fill(); g.shadowBlur = 0;
      g.fillStyle = '#fff'; g.beginPath(); g.arc(-8, -3, 5, 0, TAU); g.arc(8, -3, 5, 0, TAU); g.fill();
      g.fillStyle = '#111'; g.beginPath(); g.arc(-7, -2, 2.5, 0, TAU); g.arc(9, -2, 2.5, 0, TAU); g.fill();
      g.restore();
    }
    for (const p of pops) { p.t += dt; g.strokeStyle = `rgba(125,255,77,${1 - p.t * 2})`; g.lineWidth = 4; g.beginPath(); g.arc(p.x, p.y, 20 + p.t * 120, 0, TAU); g.stroke(); }
    pops = pops.filter(p => p.t < .5);
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

