// ====================================================================
//  MAPS
//  A map is plain data: rooms + halls (the walkable union), the meeting
//  table, three service points (antidote, clue analyser, light switch),
//  twelve task stations, a palette and a function that draws its props.
//  tests/maps.test.js checks every map for reachability.
// ====================================================================
const MAPS = [
  {
    id: 'cave', name: 'Бэт-пещера', blurb: 'Сырые своды, бэт-компьютер и гараж с бэтмобилем.',
    w: 1800, h: 1200, rock: '#0a0b12', wall: '#3a3f55', hall: '#1b1f2e', accent: '#ffd21f',
    rooms: [
      { name: 'Зал совещаний', x: 700, y: 450, w: 400, h: 300, floor: '#271f31', tile: '#2f2540' },
      { name: 'Бэт-компьютер', x: 150, y: 120, w: 400, h: 300, floor: '#141f36', tile: '#192744' },
      { name: 'Арсенал', x: 750, y: 70, w: 300, h: 230, floor: '#22262f', tile: '#2a2f3a' },
      { name: 'Лаборатория', x: 1250, y: 120, w: 400, h: 300, floor: '#122b29', tile: '#173633' },
      { name: 'Гараж', x: 150, y: 780, w: 400, h: 300, floor: '#1f2127', tile: '#26282f' },
      { name: 'Медблок', x: 750, y: 900, w: 300, h: 230, floor: '#1a2836', tile: '#203242' },
      { name: 'Генераторная', x: 1250, y: 780, w: 400, h: 300, floor: '#2e2217', tile: '#382a1c' },
    ],
    halls: [
      { x: 500, y: 220, w: 800, h: 80 }, { x: 500, y: 900, w: 800, h: 80 },
      { x: 860, y: 280, w: 80, h: 210 }, { x: 860, y: 720, w: 80, h: 200 },
      { x: 300, y: 390, w: 80, h: 420 }, { x: 1420, y: 390, w: 80, h: 420 },
      { x: 360, y: 560, w: 370, h: 80 }, { x: 1070, y: 560, w: 370, h: 80 },
    ],
    table: { x: 900, y: 600, r: 70 }, fix: { x: 1600, y: 820 }, anti: { x: 1020, y: 1010 }, lab: { x: 400, y: 300 },
    stations: [
      ['Загрузить данные', 220, 240, 'hold'], ['Взломать шифр Джокера', 500, 380, 'code'], ['Зарядить бэтаранги', 900, 105, 'hold'],
      ['Синтез антидота', 1320, 165, 'wires'], ['Уничтожить вирусы', 1600, 380, 'virus'], ['Соединить провода', 1300, 1040, 'wires'],
      ['Перезапуск генератора', 1520, 1040, 'code'], ['Заправить бэтмобиль', 210, 1040, 'hold'], ['Настроить радар', 500, 820, 'virus'],
      ['Сканирование', 790, 1095, 'hold'], ['Сортировка лекарств', 930, 1095, 'wires'], ['Откалибровать бэт-сигнал', 1060, 485, 'virus'],
    ],
    blinks: [[200, 160, '#5aa8ff'], [260, 160, '#5aa8ff'], [400, 170, '#5dff8a'], [1460, 905, '#ffb02a'], [1330, 316, '#b46cff']],
    props(g, sr) {
      g.fillStyle = '#0a1a3a'; rr(g, 180, 140, 140, 60, 6); g.fill(); g.strokeStyle = '#3e7bff'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#0a1a3a'; rr(g, 330, 150, 90, 50, 6); g.fill(); g.stroke();
      for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(90,168,255,.5)'; g.fillRect(190, 150 + i * 8, 40 + sr() * 80, 3); }
      for (let i = 0; i < 4; i++) { g.fillStyle = '#3a3f4c'; g.fillRect(780 + i * 70, 250, 50, 30); g.save(); g.translate(805 + i * 70, 265); batLogo(g, 22, '#ffd21f'); g.restore(); }
      for (const [x, y] of [[1300, 300], [1460, 300], [1560, 200]]) {
        g.fillStyle = '#2a4a48'; rr(g, x, y, 90, 34, 5); g.fill();
        for (let k = 0; k < 3; k++) { g.fillStyle = ['#5dff8a', '#b46cff', '#5aa8ff'][k]; g.beginPath(); g.arc(x + 18 + k * 26, y + 17, 7, 0, TAU); g.fill(); }
      }
      g.save(); g.translate(350, 950);
      g.fillStyle = 'rgba(0,0,0,.5)'; rr(g, -88, -26, 182, 62, 24); g.fill();
      g.fillStyle = '#111219'; g.beginPath(); g.moveTo(-90, 0); g.lineTo(-60, -24); g.lineTo(60, -24); g.lineTo(96, -6); g.lineTo(96, 6); g.lineTo(60, 24); g.lineTo(-60, 24); g.closePath(); g.fill();
      g.fillStyle = '#2a3a5a'; rr(g, -10, -14, 40, 28, 8); g.fill();
      g.fillStyle = '#ffd21f'; g.fillRect(90, -14, 6, 8); g.fillRect(90, 6, 6, 8); g.fillStyle = '#ff5a1f'; g.fillRect(-96, -10, 8, 20);
      g.restore();
      for (let i = 0; i < 3; i++) { g.fillStyle = '#d8e4ef'; rr(g, 790 + i * 80, 960, 50, 80, 8); g.fill(); g.fillStyle = '#5aa8ff'; rr(g, 790 + i * 80, 960, 50, 20, 8); g.fill(); }
      g.fillStyle = '#4a3a24'; rr(g, 1380, 850, 160, 110, 10); g.fill(); g.strokeStyle = '#ffb02a'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#1a1208'; g.beginPath(); g.arc(1460, 905, 34, 0, TAU); g.fill();
      // stalactite shadows along the cave walls
      for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(0,0,0,.35)'; const x = sr() * 1800; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 18, 0); g.lineTo(x + 9, 30 + sr() * 50); g.fill(); }
    },
  },
  {
    id: 'arkham', name: 'Лечебница Аркхэм', blurb: 'Камеры, лазарет и двор под прожекторами. Длинные коридоры.',
    w: 2000, h: 1300, rock: '#0b0f0d', wall: '#3d4a44', hall: '#1a211e', accent: '#7dff9a',
    rooms: [
      { name: 'Холл', x: 800, y: 500, w: 400, h: 300, floor: '#1f2a26', tile: '#26332e' },
      { name: 'Камеры', x: 120, y: 120, w: 480, h: 300, floor: '#202423', tile: '#272c2a' },
      { name: 'Столовая', x: 800, y: 100, w: 400, h: 260, floor: '#2a2419', tile: '#332b1e' },
      { name: 'Лазарет', x: 1400, y: 120, w: 460, h: 300, floor: '#1b2a30', tile: '#21343b' },
      { name: 'Котельная', x: 120, y: 880, w: 480, h: 300, floor: '#2b1d17', tile: '#35241c' },
      { name: 'Видеонаблюдение', x: 1400, y: 880, w: 460, h: 300, floor: '#161c2c', tile: '#1c2336' },
      { name: 'Двор', x: 800, y: 960, w: 400, h: 260, floor: '#18261a', tile: '#1d2e20' },
    ],
    halls: [
      { x: 560, y: 230, w: 880, h: 80 }, { x: 560, y: 1000, w: 880, h: 80 },
      { x: 320, y: 400, w: 80, h: 500 }, { x: 1600, y: 400, w: 80, h: 500 },
      { x: 960, y: 340, w: 80, h: 180 }, { x: 960, y: 780, w: 80, h: 200 },
      { x: 380, y: 610, w: 440, h: 80 }, { x: 1180, y: 610, w: 440, h: 80 },
    ],
    table: { x: 1000, y: 650, r: 66 }, fix: { x: 560, y: 1140 }, anti: { x: 1800, y: 380 }, lab: { x: 1620, y: 950 },
    stations: [
      ['Проверить замки камер', 200, 200, 'hold'], ['Пересчитать заключённых', 540, 380, 'code'],
      ['Проверить еду на яд', 880, 170, 'virus'], ['Отдраить котлы', 1130, 300, 'hold'],
      ['Сортировка лекарств', 1480, 200, 'wires'], ['Стерилизация', 1790, 190, 'hold'],
      ['Сбросить давление', 200, 1110, 'hold'], ['Починить трубы', 520, 940, 'wires'],
      ['Перемотать записи', 1480, 1110, 'code'], ['Настроить камеры', 1790, 1120, 'virus'],
      ['Закрыть ворота', 860, 1160, 'code'], ['Проверить прожектор', 1140, 1160, 'hold'],
    ],
    blinks: [[1450, 930, '#ff4d5e'], [1500, 930, '#5aa8ff'], [1550, 930, '#5dff8a'], [300, 1000, '#ffb02a'], [1000, 1000, '#ffd21f']],
    props(g, sr) {
      // cell doors with bars
      for (let i = 0; i < 6; i++) { const x = 140 + i * 76; g.fillStyle = '#161918'; g.fillRect(x, 130, 60, 70); g.strokeStyle = '#5a6a62'; g.lineWidth = 3; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(x + 8 + k * 11, 132); g.lineTo(x + 8 + k * 11, 198); g.stroke(); } }
      // dining tables
      for (let i = 0; i < 3; i++) { g.fillStyle = '#4a3a24'; rr(g, 860 + i * 110, 210, 80, 26, 5); g.fill(); g.fillStyle = '#3a2e1c'; g.fillRect(860 + i * 110, 240, 80, 6); g.fillRect(860 + i * 110, 202, 80, 6); }
      // infirmary beds
      for (let i = 0; i < 4; i++) { g.fillStyle = '#d8e4ef'; rr(g, 1440 + i * 95, 260, 56, 90, 8); g.fill(); g.fillStyle = '#7dff9a'; rr(g, 1440 + i * 95, 260, 56, 20, 8); g.fill(); }
      // boiler and pipes
      g.fillStyle = '#5a3a24'; g.beginPath(); g.arc(330, 1030, 70, 0, TAU); g.fill(); g.strokeStyle = '#ff8a3a'; g.lineWidth = 4; g.stroke();
      g.fillStyle = '#2a1208'; g.beginPath(); g.arc(330, 1030, 40, 0, TAU); g.fill();
      g.strokeStyle = '#6a4a34'; g.lineWidth = 10; g.beginPath(); g.moveTo(400, 1030); g.lineTo(580, 1030); g.moveTo(330, 960); g.lineTo(330, 900); g.stroke();
      // surveillance wall of monitors
      for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) { g.fillStyle = '#0a1430'; rr(g, 1430 + i * 70, 900 + k * 48, 60, 40, 4); g.fill(); g.strokeStyle = '#3e7bff'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = 'rgba(90,168,255,.25)'; g.fillRect(1436 + i * 70, 906 + k * 48, 48, 26); }
      // yard: grass, fence, spotlight
      for (let i = 0; i < 400; i++) { g.fillStyle = sr() < .5 ? '#1f3424' : '#142218'; g.fillRect(800 + sr() * 400, 960 + sr() * 260, 2, 4); }
      g.strokeStyle = '#4a5a52'; g.lineWidth = 2; for (let x = 806; x < 1200; x += 14) { g.beginPath(); g.moveTo(x, 1212); g.lineTo(x, 1190); g.stroke(); }
      g.fillStyle = '#3a4a42'; g.beginPath(); g.arc(1000, 1090, 16, 0, TAU); g.fill();
      // hall checkerboard emblem
      g.strokeStyle = 'rgba(125,255,154,.18)'; g.lineWidth = 4; g.beginPath(); g.arc(1000, 650, 120, 0, TAU); g.stroke();
    },
  },
  {
    id: 'tower', name: 'Башня Уэйн', blurb: 'Стекло и сталь: серверная, R&D и вертолётная площадка на крыше.',
    w: 1900, h: 1250, rock: '#070a14', wall: '#4a5878', hall: '#1a2236', accent: '#5aa8ff',
    rooms: [
      { name: 'Переговорная', x: 750, y: 480, w: 400, h: 290, floor: '#1c2438', tile: '#222c44' },
      { name: 'Серверная', x: 120, y: 100, w: 420, h: 280, floor: '#0f1a2a', tile: '#142236' },
      { name: 'Кабинет директора', x: 750, y: 80, w: 400, h: 260, floor: '#2a2018', tile: '#33271d' },
      { name: 'R&D', x: 1360, y: 100, w: 420, h: 280, floor: '#132a2a', tile: '#183434' },
      { name: 'Ресепшен', x: 120, y: 480, w: 420, h: 290, floor: '#262836', tile: '#2d3040' },
      { name: 'Офис', x: 1360, y: 480, w: 420, h: 290, floor: '#20263a', tile: '#262d44' },
      { name: 'Вертолётная', x: 120, y: 880, w: 420, h: 280, floor: '#1c1e24', tile: '#22252c' },
      { name: 'Кафе', x: 750, y: 920, w: 400, h: 250, floor: '#2c2219', tile: '#352a1f' },
      { name: 'Энергоблок', x: 1360, y: 880, w: 420, h: 280, floor: '#2a2414', tile: '#332c18' },
    ],
    halls: [
      { x: 500, y: 200, w: 900, h: 80 }, { x: 500, y: 990, w: 900, h: 80 },
      { x: 500, y: 590, w: 290, h: 80 }, { x: 1110, y: 590, w: 290, h: 80 },
      { x: 290, y: 340, w: 80, h: 180 }, { x: 290, y: 730, w: 80, h: 190 },
      { x: 1530, y: 340, w: 80, h: 180 }, { x: 1530, y: 730, w: 80, h: 190 },
      { x: 910, y: 300, w: 80, h: 220 }, { x: 910, y: 730, w: 80, h: 230 },
    ],
    table: { x: 950, y: 625, r: 66 }, fix: { x: 1720, y: 940 }, anti: { x: 1720, y: 330 }, lab: { x: 330, y: 250 },
    stations: [
      ['Перезагрузить сервер', 200, 170, 'hold'], ['Взломать файрвол Джокера', 470, 330, 'code'],
      ['Открыть сейф', 820, 140, 'code'], ['Проверить почту', 1080, 290, 'wires'],
      ['Собрать прототип', 1440, 170, 'wires'], ['Синтез вакцины', 1700, 170, 'virus'],
      ['Проверить пропуска', 200, 720, 'hold'], ['Отправить отчёт', 1440, 540, 'wires'], ['Распечатать документы', 1720, 720, 'hold'],
      ['Заправить вертолёт', 330, 1100, 'hold'], ['Перезапуск реактора', 1440, 1100, 'code'], ['Почистить кофемашину', 950, 1110, 'virus'],
    ],
    blinks: [[160, 120, '#5dff8a'], [180, 120, '#5dff8a'], [200, 120, '#ffd21f'], [1500, 960, '#ffd21f'], [1700, 140, '#b46cff']],
    props(g, sr) {
      // server racks
      for (let i = 0; i < 5; i++) { g.fillStyle = '#0a0f1a'; rr(g, 140 + i * 70, 112, 50, 110, 4); g.fill(); g.strokeStyle = '#2a3a5a'; g.lineWidth = 2; g.stroke(); for (let k = 0; k < 8; k++) { g.fillStyle = sr() < .5 ? '#5dff8a' : '#5aa8ff'; g.fillRect(146 + i * 70, 120 + k * 12, 4, 3); } }
      // director's desk + city window
      g.fillStyle = 'rgba(90,168,255,.12)'; g.fillRect(760, 84, 380, 30); for (let x = 770; x < 1140; x += 22) { g.fillStyle = 'rgba(255,214,110,.4)'; g.fillRect(x, 92 + sr() * 14, 6, 6); }
      g.fillStyle = '#4a3220'; rr(g, 880, 200, 140, 50, 6); g.fill(); g.fillStyle = '#1a1a1a'; rr(g, 920, 208, 60, 26, 3); g.fill();
      // R&D: prototype suit on a stand
      g.fillStyle = '#1a3a3a'; g.beginPath(); g.arc(1570, 240, 46, 0, TAU); g.fill(); g.strokeStyle = '#5dff8a'; g.lineWidth = 3; g.stroke();
      g.save(); g.translate(1570, 245); batLogo(g, 56, '#0a1414'); g.restore();
      // reception desk & plants
      g.fillStyle = '#3a3e52'; rr(g, 200, 560, 220, 40, 18); g.fill(); g.fillStyle = '#5aa8ff'; g.fillRect(210, 566, 200, 4);
      for (const [x, y] of [[150, 510], [500, 740], [1390, 510], [1750, 740]]) { g.fillStyle = '#1e4a2a'; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill(); g.fillStyle = '#2e6b3c'; g.beginPath(); g.arc(x - 4, y - 4, 9, 0, TAU); g.fill(); }
      // office desks
      for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) { g.fillStyle = '#2e364e'; rr(g, 1430 + i * 110, 590 + k * 80, 80, 40, 4); g.fill(); g.fillStyle = '#5aa8ff'; g.fillRect(1460 + i * 110, 598 + k * 80, 20, 12); }
      // helipad
      g.strokeStyle = '#ffd21f'; g.lineWidth = 6; g.beginPath(); g.arc(330, 1020, 95, 0, TAU); g.stroke();
      g.fillStyle = '#ffd21f'; g.font = '80px "Russo One", sans-serif'; g.textAlign = 'center'; g.fillText('H', 330, 1050);
      // cafe tables
      for (let i = 0; i < 3; i++) { g.fillStyle = '#5a4030'; g.beginPath(); g.arc(820 + i * 120, 990, 22, 0, TAU); g.fill(); }
      g.fillStyle = '#3a3a44'; rr(g, 900, 1130, 100, 30, 6); g.fill();
      // reactor
      g.fillStyle = '#2a2410'; g.beginPath(); g.arc(1570, 1020, 64, 0, TAU); g.fill(); g.strokeStyle = '#ffd21f'; g.lineWidth = 4; g.stroke();
      g.fillStyle = 'rgba(255,210,31,.35)'; g.beginPath(); g.arc(1570, 1020, 30, 0, TAU); g.fill();
      // glass walls glint
      g.strokeStyle = 'rgba(160,200,255,.08)'; g.lineWidth = 2; for (let i = 0; i < 60; i++) { const x = sr() * 1900, y = sr() * 1250; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 30, y - 30); g.stroke(); }
    },
  },
];

// ---- the active map (module-wide, swapped by setMap)
let MAP = MAPS[0], MW = 0, MH = 0, ROOMS = [], HALLS = [], WALK = [], TABLE = null, FIXPT = null, ANTI = null, LAB = null, ST = [];
let mapIndex = -1;
function setMap(i, paint = true) {
  i = clamp(i | 0, 0, MAPS.length - 1);
  if (i === mapIndex) return;
  mapIndex = i; MAP = MAPS[i];
  MW = MAP.w; MH = MAP.h; ROOMS = MAP.rooms; HALLS = MAP.halls; WALK = [...ROOMS, ...HALLS];
  TABLE = MAP.table; FIXPT = MAP.fix; ANTI = MAP.anti; LAB = MAP.lab;
  ST = MAP.stations.map(([n, x, y, k]) => ({ n, x, y, k, room: Math.max(0, ROOMS.findIndex(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h)) }));
  buildNav();
  if (paint) renderMap();
}
const roomAt = (x, y) => { const r = ROOMS.find(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h); return r ? r.name : 'Коридор'; };

// ---- collision: the agent's body (a circle) must lie inside the union of
// rooms and halls; sampling the rim lets it pass where a hall meets a room
function inAny(x, y) { for (const q of WALK) if (x >= q.x && x <= q.x + q.w && y >= q.y && y <= q.y + q.h) return true; return false; }
const RING = Array.from({ length: 12 }, (_, k) => [Math.cos(k / 12 * TAU) * R, Math.sin(k / 12 * TAU) * R]);
function walkable(x, y) {
  if (Math.hypot(x - TABLE.x, y - TABLE.y) < TABLE.r + R) return false;
  if (!inAny(x, y)) return false;
  for (const [dx, dy] of RING) if (!inAny(x + dx, y + dy)) return false;
  return true;
}
function spawnPos(i, n) { const a = (i / Math.max(1, n)) * TAU - Math.PI / 2; return { x: TABLE.x + Math.cos(a) * (TABLE.r + 45), y: TABLE.y + Math.sin(a) * (TABLE.r + 45) }; }

// ---- navigation grid for bots (BFS over 20px cells)
const NC = 20;
let NX = 0, NY = 0, nav = null, navQ = null, navFrom = null;
function buildNav() {
  NX = Math.ceil(MW / NC); NY = Math.ceil(MH / NC);
  nav = new Uint8Array(NX * NY); navQ = new Int32Array(NX * NY); navFrom = new Int32Array(NX * NY);
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) nav[y * NX + x] = walkable(x * NC + NC / 2, y * NC + NC / 2) ? 1 : 0;
}
function nearestCell(x, y) {
  const cx = clamp(Math.floor(x / NC), 0, NX - 1), cy = clamp(Math.floor(y / NC), 0, NY - 1);
  if (nav[cy * NX + cx]) return cy * NX + cx;
  for (let r = 1; r < 8; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const nx = cx + dx, ny = cy + dy; if (nx >= 0 && ny >= 0 && nx < NX && ny < NY && nav[ny * NX + nx]) return ny * NX + nx;
  }
  return -1;
}
function findPath(sx, sy, tx, ty) {
  const s = nearestCell(sx, sy), t = nearestCell(tx, ty); if (s < 0 || t < 0) return [];
  navFrom.fill(-1); navFrom[s] = s; let h = 0, q = 0; navQ[q++] = s;
  while (h < q) {
    const i = navQ[h++]; if (i === t) break;
    const x = i % NX, y = (i - x) / NX;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= NX || ny >= NY) continue;
      const j = ny * NX + nx; if (!nav[j] || navFrom[j] >= 0) continue; navFrom[j] = i; navQ[q++] = j;
    }
  }
  if (navFrom[t] < 0) return [];
  const pts = []; for (let i = t; i !== s; i = navFrom[i]) pts.push({ x: (i % NX) * NC + NC / 2, y: Math.floor(i / NX) * NC + NC / 2 });
  pts.reverse();
  const out = []; for (let i = 0; i < pts.length; i++) {
    const a = out[out.length - 1], b = pts[i], c = pts[i + 1];
    if (a && c && ((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y))) continue; out.push(b);
  }
  if (out.length) out[out.length - 1] = { x: tx, y: ty };
  return out;
}

// ---- static map art, pre-rendered once per map
let mapCv = null;
function seeded(n) { let seed = n; return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
function paintMap(g, m, scale, labels = true) {
  const rooms = m.rooms, walk = [...m.rooms, ...m.halls], sr = seeded(7);
  g.setTransform(scale, 0, 0, scale, 0, 0);
  g.fillStyle = m.rock; g.fillRect(0, 0, m.w, m.h);
  for (let i = 0; i < 1600; i++) { g.fillStyle = sr() < .5 ? 'rgba(255,255,255,.025)' : 'rgba(0,0,0,.3)'; g.beginPath(); g.arc(sr() * m.w, sr() * m.h, 4 + sr() * 18, 0, TAU); g.fill(); }
  for (const q of walk) { g.fillStyle = m.wall; rr(g, q.x - 12, q.y - 12, q.w + 24, q.h + 24, 10); g.fill(); }
  for (const q of walk) { g.fillStyle = shade(m.hall, .06); rr(g, q.x - 6, q.y - 6, q.w + 12, q.h + 12, 8); g.fill(); }
  for (const q of m.halls) {
    g.fillStyle = m.hall; g.fillRect(q.x, q.y, q.w, q.h);
    g.strokeStyle = m.accent + '2a'; g.lineWidth = 2; g.setLineDash([14, 12]); g.beginPath();
    if (q.w > q.h) { g.moveTo(q.x, q.y + q.h / 2); g.lineTo(q.x + q.w, q.y + q.h / 2); } else { g.moveTo(q.x + q.w / 2, q.y); g.lineTo(q.x + q.w / 2, q.y + q.h); }
    g.stroke(); g.setLineDash([]);
  }
  for (const r of rooms) {
    g.fillStyle = r.floor; g.fillRect(r.x, r.y, r.w, r.h);
    g.fillStyle = r.tile;
    for (let x = r.x; x < r.x + r.w; x += 40) for (let y = r.y; y < r.y + r.h; y += 40) if ((Math.round((x - r.x) / 40) + Math.round((y - r.y) / 40)) % 2 === 0) g.fillRect(x, y, Math.min(40, r.x + r.w - x), Math.min(40, r.y + r.h - y));
    const lg = g.createLinearGradient(r.x, r.y, r.x, r.y + r.h); lg.addColorStop(0, 'rgba(255,255,255,.04)'); lg.addColorStop(1, 'rgba(0,0,0,.18)');
    g.fillStyle = lg; g.fillRect(r.x, r.y, r.w, r.h);
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; g.strokeRect(r.x + .5, r.y + .5, r.w - 1, r.h - 1);
  }
  for (const q of m.halls) { g.fillStyle = m.hall + '8c'; g.fillRect(q.x, q.y, q.w, q.h); }
  m.props(g, sr);
  // meeting table
  const T = m.table;
  g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.arc(T.x + 6, T.y + 8, T.r, 0, TAU); g.fill();
  const tg = g.createRadialGradient(T.x - 20, T.y - 20, 10, T.x, T.y, T.r);
  tg.addColorStop(0, '#4a3a5a'); tg.addColorStop(1, '#2a2036'); g.fillStyle = tg; g.beginPath(); g.arc(T.x, T.y, T.r, 0, TAU); g.fill();
  g.strokeStyle = '#ffd21f'; g.lineWidth = 3; g.stroke();
  // service points
  const A = m.anti, L = m.lab, F = m.fix;
  g.fillStyle = '#e8f8ee'; rr(g, A.x - 18, A.y - 30, 36, 40, 5); g.fill(); g.strokeStyle = '#30a46c'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#30a46c'; g.fillRect(A.x - 3, A.y - 24, 6, 20); g.fillRect(A.x - 10, A.y - 17, 20, 6);
  g.fillStyle = '#10204a'; rr(g, L.x - 30, L.y - 26, 60, 44, 8); g.fill(); g.strokeStyle = '#5dff8a'; g.lineWidth = 2.5; g.stroke();
  g.fillStyle = '#5dff8a'; g.font = '11px "Russo One", sans-serif'; g.textAlign = 'center'; g.fillText('АНАЛИЗ', L.x, L.y - 2); g.fillText('УЛИК', L.x, L.y + 11);
  g.fillStyle = '#2a2a33'; rr(g, F.x - 18, F.y - 24, 36, 30, 4); g.fill(); g.strokeStyle = '#ffd21f'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#ffd21f'; g.font = '16px sans-serif'; g.fillText('⚡', F.x, F.y - 3);
  for (const [, x, y] of m.stations) { g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, x - 16, y - 16, 32, 32, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 1.5; g.stroke(); }
  if (labels) for (const r of rooms) {
    g.fillStyle = 'rgba(255,255,255,.24)'; g.font = '15px "Russo One", sans-serif'; g.textAlign = 'center';
    g.fillText(r.name.toUpperCase(), r.x + r.w / 2, r.y + 24);
  }
}
function renderMap() {
  mapCv = mapCv || document.createElement('canvas');
  const ms = (devicePixelRatio > 1 && innerWidth > 700) ? 1.5 : 1;
  mapCv.width = Math.round(MW * ms); mapCv.height = Math.round(MH * ms);
  paintMap(mapCv.getContext('2d'), MAP, ms);
}
// small preview used by the map picker
const thumbCache = new Map();
function mapThumb(i) {
  if (thumbCache.has(i)) return thumbCache.get(i);
  const m = MAPS[i], c = document.createElement('canvas'), s = 220 / m.w;
  c.width = 220; c.height = Math.round(m.h * s);
  paintMap(c.getContext('2d'), m, s, false);
  const url = c.toDataURL(); thumbCache.set(i, url); return url;
}

setMap(0, false);
