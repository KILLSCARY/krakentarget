// ====================================================================
//  DRAWING HELPERS
// ====================================================================
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  if (k < 0) { r *= 1 + k; g *= 1 + k; b *= 1 + k; } else { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function batLogo(g, s, color) {
  g.fillStyle = color; g.beginPath(); g.moveTo(0, -s * .18); g.lineTo(s * .08, -s * .32); g.lineTo(s * .12, -s * .14);
  g.quadraticCurveTo(s * .5, -s * .42, s * .95, -s * .12); g.quadraticCurveTo(s * .62, -s * .05, s * .6, s * .2);
  g.quadraticCurveTo(s * .4, s * .08, s * .22, s * .2); g.quadraticCurveTo(s * .1, s * .3, 0, s * .42);
  g.quadraticCurveTo(-s * .1, s * .3, -s * .22, s * .2); g.quadraticCurveTo(-s * .4, s * .08, -s * .6, s * .2);
  g.quadraticCurveTo(-s * .62, -s * .05, -s * .95, -s * .12); g.quadraticCurveTo(-s * .5, -s * .42, -s * .12, -s * .14);
  g.lineTo(-s * .08, -s * .32); g.closePath(); g.fill();
}
const OUT = '#0a0a12';
function sh(g, fill, fn, lw = 2.2) { g.beginPath(); fn(); g.fillStyle = fill; g.fill(); g.lineWidth = lw; g.strokeStyle = OUT; g.stroke(); }
function drawCard(g, x, y, rot, s = 1, glow = true) {
  g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s);
  if (glow) { g.shadowColor = '#5dff8a'; g.shadowBlur = 14; }
  sh(g, '#fbfbf6', () => rr(g, -7, -10, 14, 20, 2.5), 1.6); g.shadowBlur = 0;
  g.fillStyle = '#7a2ab8'; g.font = 'bold 11px sans-serif'; g.textAlign = 'center'; g.fillText('J', 0, 4);
  g.fillStyle = '#30a46c'; g.beginPath(); g.arc(-3.5, -6, 1.6, 0, TAU); g.arc(3.5, 7, 1.6, 0, TAU); g.fill();
  g.restore();
}

// A chibi "bat-agent": coloured suit and cowl with bat ears
function drawAgent(g, x, y, ci, o = {}) {
  const col = COLORS[ci] ? COLORS[ci][1] : '#888', dark = shade(col, -.38), t = o.t || 0;
  g.save(); g.translate(x, y);
  if (o.ghost) g.globalAlpha *= .45;
  if (!o.ghost) { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(0, 11, 14, 5, 0, 0, TAU); g.fill(); }
  const mv = o.moving, wp = o.wp || 0;
  const bob = o.ghost ? Math.sin(t * 3) * 3 - 4 : mv ? -Math.abs(Math.sin(wp)) * 2.2 : Math.sin(t * 2.5) * .6;
  g.scale((o.facing || 1) * (o.scale || 1), o.scale || 1);
  const wave = Math.sin(t * 9) * (mv ? 2.5 : 1), back = mv ? -7 : -2;
  sh(g, dark, () => { g.moveTo(-8, -22 + bob); g.quadraticCurveTo(-14 + back, -6, -13 + back + wave, 8); g.lineTo(-6 + back * .6, 4); g.lineTo(-2 + back * .5 + wave * .4, 10); g.lineTo(3 + back * .3, 5); g.quadraticCurveTo(10, -6, 7, -22 + bob); g.closePath(); });
  if (!o.ghost) {
    const s = mv ? Math.sin(wp) : 0, c = mv ? Math.cos(wp) : 0;
    sh(g, '#15151d', () => g.ellipse(-4 + s * 3, 9 - Math.max(0, c) * 2.5, 4.2, 3, 0, 0, TAU), 1.8);
    sh(g, '#15151d', () => g.ellipse(4 - s * 3, 9 - Math.max(0, -c) * 2.5, 4.2, 3, 0, 0, TAU), 1.8);
  } else {
    sh(g, col, () => { g.moveTo(-8, 2 + bob); g.quadraticCurveTo(-4, 14 + bob, 0, 8 + bob); g.quadraticCurveTo(4, 14 + bob, 8, 2 + bob); g.closePath(); });
  }
  g.translate(0, bob);
  sh(g, col, () => rr(g, -8.5, -15, 17, 19, 7));
  if (o.jail) { g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2.5; g.beginPath(); for (let k = -5; k <= 5; k += 5) { g.moveTo(k, -14); g.lineTo(k, 3); } g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.18)'; rr(g, -6, -13, 4.5, 13, 2.5); g.fill();
  sh(g, '#e8b82a', () => g.rect(-8.5, -1, 17, 3.5), 1.4);
  g.save(); g.translate(0, -8); batLogo(g, 10, ci === 9 ? '#c8c8d8' : '#111'); g.restore();
  sh(g, dark, () => g.ellipse(7.5, -5 + (mv ? Math.sin(wp) * 1.4 : 0), 3.4, 4.6, 0, 0, TAU), 1.8);
  sh(g, dark, () => { g.moveTo(-8, -26); g.lineTo(-7, -37); g.lineTo(-3, -30); g.lineTo(3, -30); g.lineTo(7, -37); g.lineTo(8, -26); g.closePath(); });
  sh(g, dark, () => g.ellipse(0, -23, 10.5, 9.5, 0, 0, TAU));
  g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.ellipse(-4, -27, 3.6, 2.3, 0, 0, TAU); g.fill();
  g.fillStyle = o.sick ? '#a8e09a' : '#f0c49a'; g.beginPath(); g.ellipse(3, -17.8, 6.2, 3.8, 0, 0, Math.PI); g.fill();
  if (o.grin) { g.strokeStyle = '#c8102e'; g.lineWidth = 1.6; g.beginPath(); g.arc(3, -18.5, 3.5, .2, Math.PI - .2); g.stroke(); }
  g.fillStyle = o.grin ? '#b46cff' : '#fff'; g.shadowColor = o.grin ? '#b46cff' : '#bfe0ff'; g.shadowBlur = 5;
  g.beginPath(); g.moveTo(0, -24.5); g.lineTo(5, -26); g.lineTo(4, -23); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(7, -26); g.lineTo(10.5, -25); g.lineTo(8, -23); g.closePath(); g.fill();
  g.shadowBlur = 0;
  g.restore();
}

// a Joker gas trap (only the Joker's team ever sees one)
function drawTrap(g, x, y, t) {
  g.save(); g.translate(x, y);
  const p = .5 + Math.sin(t * 4) * .5;
  g.strokeStyle = `rgba(180,108,255,${.35 + p * .4})`; g.lineWidth = 2; g.setLineDash([5, 5]);
  g.beginPath(); g.arc(0, 0, TRAP_R, 0, TAU); g.stroke(); g.setLineDash([]);
  sh(g, '#3a1a5a', () => g.arc(0, 0, 9, 0, TAU), 1.6);
  g.fillStyle = '#5dff8a'; g.beginPath(); g.arc(0, 0, 3 + p * 2, 0, TAU); g.fill();
  g.restore();
}
