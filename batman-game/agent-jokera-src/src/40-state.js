// ====================================================================
//  CLIENT STATE
// ====================================================================
let canvas = $('c'), ctx = canvas.getContext('2d');
let me = { x: TABLE.x, y: TABLE.y + 115, facing: 1, wp: 0, moving: false };
let myName = cleanName(store.get('aj_name')) || '', myColor = +(store.get('aj_color') || Math.floor(Math.random() * 10)) % 10;
let code = null, G = null, prevG = null;
let role = null, spec = null, mates = [], myInf = 0, statusStr = '', infList = [];   // role = team, spec = role id
let teamTraps = [], myUses = 0, blockedSeen = 0, abilCd = 0;
let myTasks = [], doneTasks = [];
let blob = null;
let infCdLocal = 0, sabCdLocal = 0;
let modalOpen = false;
let lastSent = { x: 0, y: 0, f: 1, mv: 0 }, sendTimer = 0;
let time = 0, camX = 0, camY = 0;
let chatSeq = 0, seenChat = new Map(), myVoteMn = -1;
let ejectAnim = null, fx = [];
const others = new Map();
let hostMissing = 0, botCount = 6;
let setup = (() => { try { return { ...defaultCfg(), ...JSON.parse(store.get('aj_setup') || '{}') }; } catch (e) { return defaultCfg(); } })();
const saveSetup = () => store.set('aj_setup', JSON.stringify(setup));

const meIdx = () => (G && G.pl ? G.pl.indexOf(myPeer()) : -1);
const idxOf = peer => (G && G.pl ? G.pl.indexOf(peer) : -1);
function gamePeers() { return peersAll().filter(p => p.presence && p.presence.gm === code && p.presence.n); }
function hostPeer() {
  const hs = peersAll().filter(p => p.presence && p.presence.gm === code && p.presence.h === 1);
  if (!hs.length) return null;
  hs.sort((a, b) => (a.presence.hs || 0) - (b.presence.hs || 0) || (a.peer < b.peer ? -1 : 1));
  return hs[0];
}
const amHost = () => { const h = hostPeer(); return !!h && h.peer === myPeer(); };
function nameI(i) { if (!G || !G.pl || i < 0) return 'Агент'; const p = peersAll().find(p => p.peer === G.pl[i]); return cleanName((p && p.presence.n) || (G.nm && G.nm[i]) || 'Агент'); }
function colorI(i) { if (!G || !G.pl || i < 0) return 0; const p = peersAll().find(p => p.peer === G.pl[i]); const c = p ? p.presence.c : G.cl && G.cl[i]; return typeof c === 'number' ? c : 0; }
const arrested = i => !!(G && G.dd && G.dd.includes(i));
const iAmOut = () => role === 'spec' || arrested(meIdx());

