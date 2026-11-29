// ====================================================================
//  NETWORK: the artifact `room` capability, a BroadcastChannel stand-in
//  across tabs, or a local room full of bots.
// ====================================================================
function mockRoom() {
  const bc = new BroadcastChannel('agent-jokera-local');
  const me = 'p' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 9);
  let mine = {}; const others = new Map(); let snap = []; let timer = 0;
  const rebuild = () => {
    snap = [{ peer: me, isMe: true, sameTab: true, presence: mine },
      ...[...others].map(([peer, o]) => ({ peer, isMe: false, sameTab: false, presence: o.p }))];
  };
  const send = () => bc.postMessage({ t: 'p', peer: me, p: mine });
  bc.onmessage = e => {
    const m = e.data || {};
    if (m.t === 'p') { const isNew = !others.has(m.peer); others.set(m.peer, { p: m.p, seen: Date.now() }); rebuild(); if (isNew) send(); }
    else if (m.t === 'bye') { others.delete(m.peer); rebuild(); }
  };
  setInterval(() => { send(); const now = Date.now(); for (const [k, o] of others) if (now - o.seen > 4000) others.delete(k); rebuild(); }, 1000);
  addEventListener('pagehide', () => bc.postMessage({ t: 'bye', peer: me }));
  rebuild(); send();
  return {
    kind: 'tabs',
    presence(patch) {
      mine = { ...mine }; for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; }
      rebuild(); if (!timer) timer = setTimeout(() => { timer = 0; send(); }, 40);
      return Promise.resolve();
    },
    peers: () => snap, myPeer: () => me,
  };
}
function botRoom() {
  const me = 'me' + Math.random().toString(36).slice(2, 10);
  let mine = {};
  const room = {
    kind: 'bots', bots: [],
    presence(patch) { mine = { ...mine }; for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; } return Promise.resolve(); },
    peers: () => [{ peer: me, isMe: true, sameTab: true, presence: mine }, ...room.bots.map(b => ({ peer: b.peer, isMe: false, sameTab: false, presence: b.pres }))],
    myPeer: () => me,
  };
  return room;
}
const Net = { room: null, online: null, real: false };
async function initNet() {
  let room = null;
  try { room = window.claude && window.claude.use ? await window.claude.use('room') : null; } catch (e) { room = null; }
  Net.real = !!room;
  Net.online = room || mockRoom();
  if (!Net.room) Net.room = Net.online;
}
function myPeer() {
  if (!Net.room) return null;
  if (Net.room.myPeer) return Net.room.myPeer();
  const p = Net.room.peers().find(p => p.sameTab);
  return p ? p.peer : null;
}
let presQueue = {}, presTimer = 0;
function setPres(patch) {
  Object.assign(presQueue, patch);
  if (presTimer) return;
  const flush = () => {
    if (!Net.room) { presTimer = setTimeout(flush, 150); return; }
    presTimer = 0; const p = presQueue; presQueue = {};
    Net.room.presence(p).catch(err => console.warn('presence', err && err.message));
  };
  presTimer = setTimeout(flush, 0);
}
const peersAll = () => (Net.room ? Net.room.peers() : []);
const botMode = () => Net.room && Net.room.kind === 'bots';

// ====================================================================
//  CRYPTO: private status (role, infection) and private actions are sealed
//  per player with ECDH + AES-GCM, so nobody can read them off the wire.
// ====================================================================
const te = new TextEncoder(), td = new TextDecoder();
const b64 = buf => { let s = ''; const a = new Uint8Array(buf); for (let i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); };
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
let keyPair = null, myPub = '';
const keyCache = new Map();
async function initKeys() {
  keyPair = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveKey']);
  myPub = b64(await crypto.subtle.exportKey('raw', keyPair.publicKey));
}
function sharedKey(pub) {
  if (keyCache.has(pub)) return keyCache.get(pub);
  const p = (async () => {
    const pk = await crypto.subtle.importKey('raw', unb64(pub), { name: 'ECDH', namedCurve: 'P-256' }, false, []);
    return crypto.subtle.deriveKey({ name: 'ECDH', public: pk }, keyPair.privateKey, { name: 'AES-GCM', length: 128 }, false, ['encrypt', 'decrypt']);
  })();
  keyCache.set(pub, p); return p;
}
async function seal(pub, obj, padTo = 0) {
  let s = JSON.stringify(obj); if (padTo && s.length < padTo) s += ' '.repeat(padTo - s.length);
  const key = await sharedKey(pub), iv = crypto.getRandomValues(new Uint8Array(12));
  return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(s)));
}
async function unseal(pub, str) {
  const [a, b] = String(str).split('.');
  const key = await sharedKey(pub);
  return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(a) }, key, unb64(b))));
}

