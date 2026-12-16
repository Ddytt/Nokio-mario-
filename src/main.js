/* Nokia Mario - Super Mario Bros. expansion (32 levels, all enemies, Yoshi).
   Sections 1-4 below (20 FPS throttle, audio cap, rotation, Nokia D-pad remap) and the input state
   are the ORIGINAL code, untouched.  Everything after them extends the original game engine.        */
import LEVELS from './levels.js';
import { SPR, buildSprites, buildExtraSprites, mkCanvas, bitmap, flipH, tileCanvas } from './sprites.js';

/* ===================== 1. Throttle requestAnimationFrame to 20 FPS ===================== */
(function () {
  var rawRAF = window.requestAnimationFrame.bind(window);
  var interval = 1000 / 20, last = 0;
  window.requestAnimationFrame = function (cb) {
    return rawRAF(function wrap(ts) {
      if (ts - last >= interval - 2) { last = ts; cb(ts); }
      else rawRAF(wrap);
    });
  };
})();

/* ===================== 2. Cap concurrent audio (<= 3) ===================== */
var activeSounds = 0, MAX_SOUNDS = 3;
(function () {
  var NativeAudio = window.Audio;
  if (!NativeAudio) return;
  window.Audio = function (src) {
    var a = new NativeAudio(src), counted = false;
    var play = a.play.bind(a);
    function done() { if (counted) { counted = false; activeSounds = Math.max(0, activeSounds - 1); } }
    a.addEventListener('ended', done); a.addEventListener('pause', done);
    a.play = function () {
      if (activeSounds >= MAX_SOUNDS) return Promise.resolve();
      counted = true; activeSounds++;
      return play();
    };
    return a;
  };
})();

var actx = null;
function sfx(freqs, dur, type) {
  if (activeSounds >= MAX_SOUNDS) return;
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
    var o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
    o.type = type || 'square';
    for (var i = 0; i < freqs.length; i++) o.frequency.setValueAtTime(freqs[i], t + i * dur / freqs.length);
    g.gain.setValueAtTime(0.05, t);
    g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(actx.destination);
    activeSounds++;
    var freed = false;
    function free() { if (!freed) { freed = true; activeSounds = Math.max(0, activeSounds - 1); } }
    o.onended = free; setTimeout(free, dur * 1000 + 100);
    o.start(t); o.stop(t + dur);
  } catch (e) {}
}
var SND = {
  jump:  function () { sfx([260, 400, 560], 0.18); },
  coin:  function () { sfx([988, 1319], 0.18); },
  stomp: function () { sfx([200, 130], 0.12); },
  bump:  function () { sfx([110], 0.08); },
  pipe:  function () { sfx([330, 250, 180, 130], 0.4, 'triangle'); },
  die:   function () { sfx([400, 300, 200, 120], 0.5, 'triangle'); },
  win:   function () { sfx([523, 659, 784, 1047], 0.6); }
};
/* additional effects for the new features - same sfx() engine and the same 3-voice cap */
SND.power  = function () { sfx([392, 523, 659, 784, 1047], 0.35); };
SND.fire   = function () { sfx([700, 500], 0.08); };
SND.kick   = function () { sfx([300, 450], 0.1); };
SND.oneup  = function () { sfx([660, 784, 1047, 1319, 1568], 0.4); };
SND.flag   = function () { sfx([1047, 880, 740, 622, 523, 440, 370], 0.7, 'triangle'); };
SND.tongue = function () { sfx([500, 900, 600], 0.12, 'triangle'); };
SND.eat    = function () { sfx([300, 600, 900], 0.15, 'triangle'); };
SND.bowser = function () { sfx([150, 110, 90], 0.25, 'sawtooth'); };
SND.bridge = function () { sfx([200, 150], 0.06); };
SND.hammer = function () { sfx([240, 200], 0.05); };
SND.dbl    = function () { sfx([420, 640, 900], 0.16); };

/* ===================== 3. Landscape rotation (one-time + resize) ===================== */
var isRotated = false;
function applyOrientation() {
  var w = window.innerWidth, h = window.innerHeight, s = document.body.style;
  if (h > w) {
    isRotated = true;
    s.width = h + 'px'; s.height = w + 'px'; s.top = h + 'px'; s.left = '0px';
    s.transform = 'rotate(-90deg)';
  } else {
    isRotated = false;
    s.width = '100%'; s.height = '100%'; s.top = '0px'; s.left = '0px';
    s.transform = 'none';
  }
}
document.addEventListener('DOMContentLoaded', applyOrientation);
window.addEventListener('resize', applyOrientation);
applyOrientation();

/* ===================== 4. Single-fire sideways D-pad remapping =====================
   Physical Up    -> move forward (ArrowRight)
   Physical Down  -> move backward (ArrowLeft)
   Physical Left  -> JUMP (ArrowUp)
   Physical Right -> enter PIPE (ArrowDown)
   Key 2          -> sprint (Shift)                                                    */
var REMAP = {
  38: { key: 'ArrowRight', code: 'ArrowRight', keyCode: 39 },
  40: { key: 'ArrowLeft',  code: 'ArrowLeft',  keyCode: 37 },
  37: { key: 'ArrowUp',    code: 'ArrowUp',    keyCode: 38 },
  39: { key: 'ArrowDown',  code: 'ArrowDown',  keyCode: 40 },
  50: { key: 'Shift',      code: 'ShiftLeft',  keyCode: 16 }
};
var held = {};
function remapHandler(e) {
  if (e.isSimulated) return;
  var m = REMAP[e.keyCode];
  if (!m) return;
  if (m.keyCode === 16 || isRotated) {
    e.preventDefault(); e.stopImmediatePropagation();
    var down = e.type === 'keydown';
    if (down) { if (e.repeat || held[e.keyCode]) return; held[e.keyCode] = true; }
    else { if (!held[e.keyCode]) return; held[e.keyCode] = false; }
    var ev = new KeyboardEvent(e.type, { key: m.key, code: m.code, keyCode: m.keyCode, which: m.keyCode, bubbles: true, cancelable: true });
    ev.isSimulated = true;
    document.dispatchEvent(ev);
  }
}
document.addEventListener('keydown', remapHandler, true);
document.addEventListener('keyup', remapHandler, true);

/* ===================== Input state used by the game ===================== */
var keys = {};
/* Key latch: the game renders at 20 FPS, so a very quick tap (press + release between two frames) could be missed.
   A key that is released before the game has seen it is kept "down" until the end of the next frame. */
var latch = {}, pendRel = {};
function keyDownSet(k) { keys[k] = true; latch[k] = true; delete pendRel[k]; }
function keyUpSet(k) { if (latch[k]) pendRel[k] = true; else keys[k] = false; }
function flushLatch() { for (var k in pendRel) keys[k] = false; pendRel = {}; latch = {}; }
function keyName(e) {
  if (e.key && e.key !== 'Unidentified') return e.key;
  return ({13:'Enter',37:'ArrowLeft',38:'ArrowUp',39:'ArrowRight',40:'ArrowDown',16:'Shift',32:' '})[e.keyCode] || '';
}
document.addEventListener('keydown', function (e) {
  if (e.repeat) { e.preventDefault(); return; }
  var k = keyName(e);
  if (k === ' ' || k === 'z' || k === 'x') k = 'ArrowUp';
  if (k === 'c' || k === 'C' || k === 'f' || k === 'F') k = 'Action';     // Yoshi tongue / fireball
  if (k === 'Enter' || k === 'SoftLeft') onConfirm();
  keyDownSet(k);
  if (k.indexOf('Arrow') === 0 || k === ' ') e.preventDefault();
});
document.addEventListener('keyup', function (e) {
  var k = keyName(e);
  if (k === ' ' || k === 'z' || k === 'x') k = 'ArrowUp';
  if (k === 'c' || k === 'C' || k === 'f' || k === 'F') k = 'Action';
  keyUpSet(k);
});
window.addEventListener('blur', function () { keys = {}; held = {}; latch = {}; pendRel = {}; });

/* ===================== On-screen touch controls (phones / tablets) =====================
   Each button simply sets / clears the same key flags the keyboard uses, so jump, double jump,
   running and the Yoshi tongue behave identically on touch and on keyboard.                 */
(function () {
  var map = { tLeft: 'ArrowLeft', tRight: 'ArrowRight', tDown: 'ArrowDown', tJump: 'ArrowUp', tAct: 'Action', tRun: 'Run' };
  var touchEl = document.getElementById('touch');
  function showTouch() { document.body.classList.add('touch'); }
  if ('ontouchstart' in window || (navigator.maxTouchPoints || 0) > 0) showTouch();
  window.addEventListener('touchstart', showTouch, { passive: true });
  Object.keys(map).forEach(function (id) {
    var el = document.getElementById(id); if (!el) return;
    var key = map[id], active = {};
    function down(e) {
      e.preventDefault(); active[e.pointerId] = true; keyDownSet(key); el.classList.add('on');
      try { el.setPointerCapture(e.pointerId); } catch (err) {}
      if (state === 'title' || ((state === 'over' || state === 'win') && stateTimer > 10)) onConfirm();
    }
    function up(e) {
      e.preventDefault(); delete active[e.pointerId];
      if (!Object.keys(active).length) { keyUpSet(key); el.classList.remove('on'); }
    }
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  });
  if (touchEl) touchEl.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
})();

/* ===================== Constants & tile codes ===================== */
var VW = 320, VH = 240, T = 32, ROWS = 13, COLS = 124;
var GROUND_ROW = 11, FLOOR_Y = GROUND_ROW * T;     // 352: top of the ground
var PIT_Y = ROWS * T + 40;
// 1 ground 2 brick 3 ?block 4 used 5/8 pipe L/R 6 hard 9 hidden 10 cannon 11 cannon base 12 h-pipe
// 13 tree top 14 mushroom top 15 bridge 16 solid trunk 17 cannon (no fire)
var CH2T = { G: 1, B: 2, Q: 3, U: 4, P: 5, p: 8, H: 6, I: 9, C: 10, c: 11, h: 12, T: 13, M: 14, R: 15, k: 16, N: 17 };
var W_SKY = '#5c94fc';

/* ===================== Game state ===================== */
var cv = document.getElementById('c'), ctx = cv.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;
var grid, enemies, coinsList, fx, pipes, cam = 0, camY = 0, p, state, score, coins, lives, stateTimer, frame = 0;
var pipeInfo = null;
var controlsEl = document.getElementById('controls');
var startBtn = document.getElementById('startBtn');

var lvName = '1-1', lvData = null, areaIdx = 0, A = null;           // current level / area
var items, plats, fbars, hpipes, vines, scales, blocks, bumps, dets, projectiles, secState;
var flagInfo = null, introText = '', winMsg = '', theme = 'over', bgColor = W_SKY;
var prevShift = false, prevDown = false, prevUp = false, lastX = 0;
var spawnTimer = 0, sectionPassed = false, npcText = 0, decor = [];

var LEVEL_ORDER = [];
for (var lw = 1; lw <= 8; lw++) for (var ll = 1; ll <= 4; ll++) LEVEL_ORDER.push(lw + '-' + ll);

function themeOf(s) {
  if (/Castle/.test(s)) return 'castle';
  if (/Underworld/.test(s)) return 'under';
  return 'over';
}
function bgOf(s) {
  if (/Underwater/.test(s) && !/Castle/.test(s)) return W_SKY;
  if (/Underworld|Castle|Night/.test(s)) return '#000000';
  return W_SKY;
}

/* ---------- level / area loading ---------- */
function buildGridFrom(D) {
  var g = [];
  for (var r = 0; r < ROWS; r++) {
    var row = new Array(COLS).fill(0), s = D.g[r];
    for (var c = 0; c < D.w; c++) { var t = CH2T[s.charAt(c)]; if (t) row[c] = t; }
    g.push(row);
  }
  return g;
}

function extendGrid(newCols) {
  if (newCols <= COLS) return;
  for (var r = 0; r < ROWS; r++) for (var c = COLS; c < newCols; c++) grid[r].push(0);
  COLS = newCols;
}

var ENT = {   // hit-box sizes (w,h) in px
  Goomba: [28, 28], Koopa: [26, 42], Beetle: [28, 28], Piranha: [26, 44], Lakitu: [28, 44], HammerBro: [28, 44],
  Blooper: [28, 40], CheepCheep: [28, 28], Podoboo: [24, 28], Spring: [28, 30], Spiny: [28, 28], SpinyEgg: [24, 24],
  Shell: [28, 26], BulletBill: [28, 24], Hammer: [20, 20], BowserFire: [40, 16], Bowser: [56, 58]
};

function mkEnt(type, x, bottom, o) {
  var d = ENT[type] || [28, 28], e = { t: type, w: d[0], h: d[1], vx: 0, vy: 0, alive: true, face: -1, wake: false, anim: 0, squish: 0, dead: false, timer: 0 };
  e.x = x + (32 - e.w) / 2; e.y = bottom - e.h;
  o = o || {};
  switch (type) {
    case 'Goomba': e.vx = -0.8; break;
    case 'Koopa':
      e.vx = -0.8; e.red = !!o.smart; e.wings = !!(o.jumping || o.flying || o.floating);
      if (o.floating) { e.mode = 'float'; e.vx = 0; e.y0 = e.y; e.top = o.b !== undefined ? FLOOR_Y - o.b * 4 : e.y - 100; e.bot = o.en !== undefined ? FLOOR_Y - o.en * 4 : e.y + 100; e.vy = 1; }
      else if (o.flying) { e.mode = 'fly'; e.x0 = e.x; e.vx = -1; }
      else if (o.jumping) e.mode = 'hop';
      if (o.floating) { var a1 = FLOOR_Y - o.en * 4, a2 = FLOOR_Y - o.b * 4; e.top = Math.min(a1, a2); e.bot = Math.max(a1, a2); }
      break;
    case 'Beetle': e.vx = -0.8; break;
    case 'Piranha': e.top0 = o.pipeTop; e.ph = 0; e.t0 = 0; e.cx = e.x + e.w / 2; e.y = o.pipeTop; e.hidden = true; break;
    case 'Lakitu': e.vx = 0; e.baseY = Math.min(e.y, 96); e.cool = 120; break;
    case 'HammerBro': e.vx = 0.4; e.x0 = e.x; e.cool = 60 + Math.random() * 60 | 0; e.jc = 120; break;
    case 'Blooper': e.cool = 0; e.state = 0; break;
    case 'CheepCheep': e.vx = o.smart ? -1.3 : -0.9; e.y0 = e.y; e.red = !!o.smart; break;
    case 'Podoboo': e.baseY = ROWS * T + 10; e.y = e.baseY; e.cool = 30 + (x % 90) | 0; e.leap = false; break;
    case 'Spring': e.pressed = 0; break;
  }
  return e;
}

function loadLevel(name) {
  lvName = name; lvData = LEVELS[name];
  if (!lvData) { lvName = '1-1'; lvData = LEVELS['1-1']; }
  loadArea(0, 0);
}

function loadArea(ai, locIdx) {
  areaIdx = ai;
  var D = lvData.areas[ai]; A = D;
  COLS = Math.max(D.w, 11);
  grid = buildGridFrom(D);
  theme = themeOf(D.s); bgColor = bgOf(D.s);
  enemies = []; items = []; coinsList = []; fx = []; plats = []; fbars = []; hpipes = []; vines = []; scales = [];
  blocks = {}; bumps = []; dets = []; projectiles = []; pipes = []; decor = []; cannons = [];
  secState = { pending: [] };
  sectionPassed = false; spawnTimer = 0; npcText = 0; flagInfo = null; lvFlag = null; lvAxe = null; lvNpc = null;
  cam = 0; camY = ROWS * T - VH;
  addObjects(D, 0);
  if (D.yoshi && yoshiLevel(lvName)) enemies.push({ t: 'Yoshi', x: D.yoshi[0] - 14, y: D.yoshi[1] - 36, w: 28, h: 36, vx: 0, vy: 0, alive: true, face: 1, anim: 0, wake: true, dead: false, squish: 0, timer: 0 });
  scanCannons();
  updateSections();
  placePlayerAtLocation(locIdx || 0);
}

/* Yoshi is introduced in the later part of the game: worlds 4 to 8 only (never in the opening worlds) */
function yoshiLevel(name) { return parseInt(String(name).split('-')[0], 10) >= YOSHI_FIRST_WORLD; }
var YOSHI_FIRST_WORLD = 4, hintText = '', hintTimer = 0, introSub = '';
function setHint(t, n) { hintText = t; hintTimer = n || 240; }

function mkPlat(q) {
  var o = { x: q.x, y: q.y, w: q.w, h: 16, k: q.k, dx: 0, dy: 0, vx: 0, vy: 0, a: q.a, b: q.b, d: q.d || 0, on: false, t: 0 };
  if (q.k === 'sx') o.vx = 1.0;
  if (q.k === 'sy') o.vy = 1.0;
  if (q.k === 'gen') o.vy = (q.d > 0 ? 1 : -1) * 1.68;
  return o;
}

/* little dust ring under Mario's feet when the second jump fires */
function doubleJumpFx() {
  var cx = p.x + p.w / 2, by = p.y + p.h;
  for (var i = 0; i < 6; i++) fx.push({ type: 'puff', x: cx - 3 + (i % 2 ? 1 : -1) * (4 + (i >> 1) * 5), y: by - 4, vx: (i % 2 ? 1 : -1) * (1.2 + (i >> 1) * 0.5), vy: 0.6, life: 10 });
}

function solidAt(tx, ty) { return blocking(tx, ty, false) > 0; }

function findStandY(cx, fromRow, h) {            // y (top) for a body of height h standing at column cx
  var r = fromRow;
  while (r < ROWS && !solidAt(cx, r)) r++;
  return r * T - h;
}

function placePlayerAtLocation(li) {
  var loc = lvData.locs[li] || { entry: 'Plain', area: 0 };
  var entry = loc.entry, sx = 64, py;
  if (!p) resetPlayerObj();
  p.vx = 0; p.vy = 0; p.climb = false; pipeInfo = null;
  var pw = p.w, ph = p.h;
  if (entry === 'PipeVertical') {
    var pp = null, i;
    for (i = 0; i < pipes.length; i++) if (pipes[i].ent === li) pp = pipes[i];
    if (pp) {
      p.x = (pp.tx + 1) * T - pw / 2; p.y = pp.top; p.face = 1;
      pipeInfo = { ph: 1, t: 0, dest: null, dir: 'up', top: pp.top };
      state = 'pipe';
      setCam(); return;
    }
    for (i = 0; i < hpipes.length; i++) if (hpipes[i].ent === li) {
      var hh = hpipes[i]; p.x = (hh.tx + hh.w) * T + 6; p.y = (hh.ty + hh.h) * T - ph; p.face = -1; p.vx = 0;
      state = 'play'; setCam(); return;
    }
    for (var b in blocks) if (blocks[b].ent === li) { var bc = b.split(','); p.x = bc[0] * T + 4; p.y = findStandY(+bc[0], +bc[1] + 1, ph); state = 'play'; setCam(); return; }
  }
  if (entry === 'Castle') { p.x = 24; sx = 24; p.y = findStandY(Math.floor((p.x + pw / 2) / T), 1, ph); }
  else {
    var xl = loc.xloc !== undefined ? loc.xloc * 4 : 0;
    p.x = xl + 64; var cx = Math.floor((p.x + pw / 2) / T), r = GROUND_ROW;
    while (r > 0 && solidAt(cx, r)) r--;
    p.y = (r + 1) * T - ph;
    if (!solidAt(cx, r + 1) && A.s !== 'Sky' && !/Sky/.test(A.s)) p.y = (r + 1) * T - ph;
  }
  p.face = 1; p.ground = false;
  if (state !== 'intro') state = 'play';
  setCam(true);
}

function resetPlayerObj() {
  p = { x: 64, y: GROUND_ROW * T - 30, w: 22, h: 30, vx: 0, vy: 0, ground: false, face: 1, jumpLock: false, anim: 0,
        size: 0, star: 0, inv: 0, yoshi: null, tongue: null, fireCool: 0, flutter: 0, jumps: 0, spin: 0, climb: false, plat: null, grow: 0, shrink: 0, fireOn: false };
}

function setBox() {
  var nw = 22, nh = p.size ? 62 : 30;
  if (p.yoshi) { nw = 28; nh = p.size ? 62 : 46; }
  var cx = p.x + p.w / 2, bottom = p.y + p.h;
  p.w = nw; p.h = nh; p.x = cx - nw / 2; p.y = bottom - nh;
}

function setCam() {
  updateCam();
  updateCamY(true);
}

/* ===================== tiles & collision ===================== */
function tileAt(tx, ty) {
  if (tx < 0 || tx >= COLS) return 6;
  if (ty < 0 || ty >= ROWS) return 0;
  return grid[ty][tx];
}
function blocking(tx, ty, up) {
  var t = tileAt(tx, ty);
  if (t === 9) return up ? 9 : 0;
  return t;
}

function moveEntity(e, isPlayer) {
  var tx0, tx1, ty0, ty1, tx, ty;
  e.x += e.vx;
  tx0 = Math.floor(e.x / T); tx1 = Math.floor((e.x + e.w - 0.01) / T);
  ty0 = Math.floor(e.y / T); ty1 = Math.floor((e.y + e.h - 0.01) / T);
  e.hitWall = false;
  for (ty = ty0; ty <= ty1; ty++) for (tx = tx0; tx <= tx1; tx++) {
    if (blocking(tx, ty, false)) {
      if (e.vx > 0) e.x = tx * T - e.w; else if (e.vx < 0) e.x = (tx + 1) * T;
      e.hitWall = true; if (isPlayer) e.vx = 0;
      tx0 = Math.floor(e.x / T); tx1 = Math.floor((e.x + e.w - 0.01) / T);
    }
  }
  e.y += e.vy;
  e.ground = false;
  tx0 = Math.floor(e.x / T); tx1 = Math.floor((e.x + e.w - 0.01) / T);
  ty0 = Math.floor(e.y / T); ty1 = Math.floor((e.y + e.h - 0.01) / T);
  for (ty = ty0; ty <= ty1; ty++) for (tx = tx0; tx <= tx1; tx++) {
    if (blocking(tx, ty, isPlayer && e.vy < 0)) {
      if (e.vy > 0) { e.y = ty * T - e.h; e.ground = true; e.vy = 0; }
      else if (e.vy < 0) {
        e.y = (ty + 1) * T; e.vy = 0;
        if (isPlayer) {
          var cx = Math.floor((e.x + e.w / 2) / T);
          bump(tileAt(cx, ty) ? cx : tx, ty);
        }
      }
      ty0 = Math.floor(e.y / T); ty1 = Math.floor((e.y + e.h - 0.01) / T);
    }
  }
}

/* one-way lifts */
function platCollide(e, prevBottom) {
  e.plat = null;
  if (e.vy < 0) return;
  var bot = e.y + e.h;
  for (var i = 0; i < plats.length; i++) {
    var q = plats[i];
    if (e.x + e.w > q.x + 2 && e.x < q.x + q.w - 2) {
      if (prevBottom <= q.y - q.dy + 3 && bot >= q.y) {
        e.y = q.y - e.h; e.vy = 0; e.ground = true; e.plat = q; q.on = true; return;
      }
    }
  }
}

function updatePlatforms() {
  var i, q, ox, oy;
  for (i = 0; i < plats.length; i++) {
    q = plats[i]; q.was = q.on; q.on = false;
    if (q.k === 'scale') continue;
    ox = q.x; oy = q.y;
    switch (q.k) {
      case 'sx':
        q.x += q.vx;
        if (q.x <= q.a) { q.x = q.a; q.vx = Math.abs(q.vx); }
        if (q.x >= q.b) { q.x = q.b; q.vx = -Math.abs(q.vx); }
        break;
      case 'sy':
        if (!q.init) { q.init = 1; if (q.y >= q.b - 1) q.vy = -1; }
        q.y += q.vy;
        if (q.y <= q.a) { q.y = q.a; q.vy = Math.abs(q.vy); }
        if (q.y >= q.b) { q.y = q.b; q.vy = -Math.abs(q.vy); }
        break;
      case 'gen':
        q.y += q.vy;
        if (q.vy > 0 && q.y > 384) { q.y -= 384; oy = q.y; }
        if (q.vy < 0 && q.y < 0) { q.y += 384; oy = q.y; }
        break;
      case 'fall':
        if (q.was) q.t++;
        if (q.t > 6) { q.vy = Math.min(q.vy + 0.2, 6); q.y += q.vy; }
        break;
      case 'tr':
        if (q.was) q.go = true;
        if (q.go) q.x += 1.2;
        break;
    }
    q.dx = q.x - ox; q.dy = q.y - oy;
  }
  for (i = 0; i < scales.length; i++) {
    var sc = scales[i], L = sc.L, R = sc.R, lx = L.y, ry = R.y;
    if (!sc.broke) {
      var mv = 0;
      if (L.was && !R.was) mv = 1.3; else if (R.was && !L.was) mv = -1.3;
      L.y += mv; R.y -= mv;
      if (R.y <= sc.y + 4) { sc.broke = 1; R.y = sc.y + 4; }   // right reached the pulley -> left drops
      if (L.y <= sc.y + 4) { sc.broke = 2; L.y = sc.y + 4; }
    } else {
      var f = sc.broke === 1 ? L : R;
      f.vy = Math.min(f.vy + 0.25, 7); f.y += f.vy;
    }
    L.dx = 0; R.dx = 0; L.dy = L.y - lx; R.dy = R.y - ry;
  }
}

/* ===================== blocks ===================== */
function bump(tx, ty) {
  var t = tileAt(tx, ty), key = tx + ',' + ty, m = blocks[key];
  if (t === 9) { hitBlock(tx, ty, m || { ct: 'C', n: 1 }); }
  else if (t === 3) { hitBlock(tx, ty, m || { ct: 'C', n: 1 }); }
  else if (t === 2) {
    if (m) hitBlock(tx, ty, m);
    else if (p.size > 0) breakBrick(tx, ty);
    else { SND.bump(); bumps.push({ tx: tx, ty: ty, t: 0 }); }
  } else SND.bump();
  killOnTop(tx, ty);
}

function breakBrick(tx, ty) {
  grid[ty][tx] = 0; score += 50; SND.bump();
  for (var i = 0; i < 4; i++) fx.push({ type: 'deb', x: tx * T + (i % 2) * 16, y: ty * T + (i >> 1) * 16, vx: (i % 2 ? 2 : -2), vy: -6 + (i >> 1) * 2, life: 40 });
}

function hitBlock(tx, ty, m) {
  var key = tx + ',' + ty, t = tileAt(tx, ty);
  bumps.push({ tx: tx, ty: ty, t: 0 });
  var used = true;
  switch (m.ct) {
    case 'C':
      coins++; score += 200; SND.coin();
      fx.push({ type: 'coin', x: tx * T + 8, y: ty * T - 24, vy: -6, life: 14 });
      if (m.n > 1) { m.n--; used = false; if (!m.timer) m.timer = 1; }
      break;
    case 'M': SND.bump(); items.push(mkItem(p.size > 0 ? 'Flower' : 'Mushroom', tx, ty)); break;
    case 'L': SND.bump(); items.push(mkItem('OneUp', tx, ty)); break;
    case 'S': SND.bump(); items.push(mkItem('Star', tx, ty)); break;
    case 'V':
      SND.bump();
      vines.push({ x: tx * T + 14, bot: ty * T, top: ty * T, loc: m.loc !== undefined ? m.loc : m.ent, grow: 1 });
      break;
  }
  if (used) { grid[ty][tx] = 4; delete blocks[key]; }
}

function killOnTop(tx, ty) {
  var i, e, x0 = tx * T, x1 = x0 + T;
  for (i = 0; i < enemies.length; i++) {
    e = enemies[i];
    if (!e.alive || e.dead || e.t === 'Yoshi' || e.t === 'Piranha' || e.t === 'Bowser' || e.t === 'Spring') continue;
    if (e.x + e.w > x0 && e.x < x1 && Math.abs(e.y + e.h - ty * T) < 8) {
      if (e.t === 'Shell') { e.vx = 0; e.vy = -6; e.timer = 0; }
      else killEnemy(e, 'bump');
    }
  }
  for (i = 0; i < items.length; i++) {
    var it = items[i];
    if (it.emerge > 0) continue;
    if (it.x + it.w > x0 && it.x < x1 && Math.abs(it.y + it.h - ty * T) < 8) { it.vy = -6; if (it.t !== 'Star') it.vx = (p.x + p.w / 2 < it.x + it.w / 2) ? Math.abs(it.vx || 1.5) : -Math.abs(it.vx || 1.5); }
  }
}

/* ===================== items ===================== */
function mkItem(type, tx, ty) {
  return { t: type, x: tx * T + 2, y: ty * T, w: 28, h: 28, vx: type === 'Flower' ? 0 : 1.5, vy: 0, emerge: 30, anim: 0 };
}

function updateItems() {
  for (var i = items.length - 1; i >= 0; i--) {
    var it = items[i];
    it.anim++;
    if (it.emerge > 0) { it.y -= 1; it.emerge -= 1; continue; }
    if (it.t === 'Mushroom' || it.t === 'OneUp') {
      it.vy = Math.min(it.vy + 0.4, 8); moveEntity(it, false); if (it.hitWall) it.vx = -it.vx;
    } else if (it.t === 'Star') {
      it.vy = Math.min(it.vy + 0.3, 7); moveEntity(it, false); if (it.hitWall) it.vx = -it.vx;
      if (it.ground) it.vy = -6.2;
      if (!it.vx) it.vx = 1.8;
    }
    if (it.y > PIT_Y) { items.splice(i, 1); continue; }
    if (state === 'play' && p.x < it.x + it.w && p.x + p.w > it.x && p.y < it.y + it.h && p.y + p.h > it.y) {
      items.splice(i, 1); collectItem(it);
    }
  }
}

function collectItem(it) {
  switch (it.t) {
    case 'Mushroom': score += 1000; SND.power(); if (p.size === 0) growTo(1); break;
    case 'Flower': score += 1000; SND.power(); if (p.size < 2) growTo(2); break;
    case 'Star': score += 1000; SND.power(); p.star = 620; break;
    case 'OneUp': lives++; SND.oneup(); break;
  }
}
function growTo(s) {
  p.size = s; setBox(); p.freeze = 26;
}

/* ===================== fireballs & projectiles ===================== */
function shootFire() {
  var n = 0, i;
  for (i = 0; i < projectiles.length; i++) if (projectiles[i].mine) n++;
  if (n >= 2) return;
  projectiles.push({ t: 'Fireball', mine: true, x: p.x + (p.face > 0 ? p.w : -12), y: p.y + 14, w: 12, h: 12, vx: 5 * p.face, vy: 1, life: 200 });
  p.fireCool = 8; SND.fire();
}

function updateProjectiles() {
  for (var i = projectiles.length - 1; i >= 0; i--) {
    var f = projectiles[i];
    f.life--;
    if (f.mine) {
      f.vy = Math.min(f.vy + 0.5, 7); moveEntity(f, false);
      if (f.ground) f.vy = -4.8;
      if (f.hitWall || f.life <= 0 || f.y > PIT_Y || f.x < cam - 40 || f.x > cam + VW + 40) { projectiles.splice(i, 1); continue; }
      var hit = false;
      for (var j = 0; j < enemies.length && !hit; j++) {
        var e = enemies[j];
        if (!e.alive || e.dead || !e.wake || e.t === 'Yoshi' || e.t === 'Spring' || e.eaten) continue;
        if (e.t === 'Piranha' && e.y > e.top0 - 6) continue;
        if (f.x < e.x + e.w && f.x + f.w > e.x && f.y < e.y + e.h && f.y + f.h > e.y) {
          hit = true;
          if (e.t === 'Beetle' || (e.t === 'Shell' && e.kind === 'b') || e.t === 'Podoboo') { /* immune */ }
          else if (e.t === 'Bowser') { bowserHit(e); }
          else killEnemy(e, 'fire');
        }
      }
      if (hit) projectiles.splice(i, 1);
    } else {
      if (f.t === 'Hammer') { f.vy += 0.35; f.x += f.vx; f.y += f.vy; f.rot = (f.rot || 0) + 1; }
      else { f.x += f.vx; }
      if (f.y > PIT_Y || f.life <= 0 || f.x < cam - 80 || f.x > cam + VW + 120) { projectiles.splice(i, 1); continue; }
      if (state === 'play' && p.x < f.x + f.w && p.x + p.w > f.x && p.y < f.y + f.h && p.y + p.h > f.y) {
        if (p.star > 0) continue;
        hurtPlayer();
      }
    }
  }
}

/* ===================== player hurt / death / yoshi ===================== */
function killPlayer() {
  if (state !== 'play') return;
  state = 'dead'; stateTimer = 0; p.vy = -8; p.vx = 0; p.climb = false; p.yoshi = null; p.tongue = null; SND.die();
}

function hurtPlayer() {
  if (state !== 'play' || p.inv > 0 || p.star > 0) return;
  if (p.yoshi) { loseYoshi(); p.inv = 100; SND.bump(); return; }
  if (p.size > 0) { p.size = 0; setBox(); p.inv = 130; p.freeze = 22; SND.pipe(); return; }
  killPlayer();
}

function loseYoshi() {
  var y = { t: 'Yoshi', x: p.x + p.w / 2 - 14, y: p.y + p.h - 36, w: 28, h: 36, vx: 3.2 * -p.face, vy: -4, alive: true, face: -p.face, anim: 0, wake: true, dead: false, squish: 0, timer: 0, run: true };
  enemies.push(y);
  p.yoshi = null; p.tongue = null; setBox(); p.vy = -5; p.ground = false;
}

/* ===================== enemies ===================== */
var STOMPABLE = { Goomba: 1, Koopa: 1, Beetle: 1, HammerBro: 1, BulletBill: 1, Blooper: 1, CheepCheep: 1, Lakitu: 1, Shell: 1 };
var POINTS = { Goomba: 100, Koopa: 200, Beetle: 200, Spiny: 200, SpinyEgg: 200, Shell: 200, HammerBro: 1000, Lakitu: 800, Blooper: 200, CheepCheep: 200, BulletBill: 200, Podoboo: 0, Piranha: 200 };

function killEnemy(e, how) {
  if (!e.alive || e.dead || e.t === 'Bowser') return;
  if (e.t === 'Piranha') { e.alive = false; score += 200; SND.kick(); return; }
  e.dead = true; e.vy = -5; e.vx = (e.x + e.w / 2 < p.x + p.w / 2 ? -1 : 1) * 1.2;
  score += POINTS[e.t] || 100; SND.kick();
}

function bowserHit(e) {
  if (e.dead) return;
  SND.kick();
  if (--e.hp <= 0) { e.dead = true; e.vy = -6; e.vx = 0; score += 5000; SND.bowser(); }
}

function toShell(e, kind) {
  var bottom = e.y + e.h;
  e.t = 'Shell'; e.kind = kind; e.w = 28; e.h = 26; e.y = bottom - e.h; e.vx = 0; e.vy = 0; e.timer = 0; e.kickCool = 0; e.mode = null; e.wings = false;
}

function stompEnemy(e) {
  switch (e.t) {
    case 'Goomba': e.squish = 24; e.vx = 0; score += 100; break;
    case 'Koopa':
      if (e.wings) { e.wings = false; e.mode = null; e.vx = -0.8; e.vy = 0; score += 100; }
      else { toShell(e, e.red ? 'r' : 'g'); score += 100; }
      break;
    case 'Beetle': toShell(e, 'b'); score += 100; break;
    default: killEnemy(e, 'stomp');
  }
  SND.stomp(); p.vy = keys.ArrowUp ? -8 : -5.5; p.ground = false;
}

function ledgeAhead(e) {
  var tx = Math.floor((e.vx > 0 ? e.x + e.w + 2 : e.x - 2) / T), ty = Math.floor((e.y + e.h + 3) / T);
  var t = tileAt(tx, ty);
  return !(t > 0 && t !== 9);
}

function walker(e, smart) {
  e.vy = Math.min(e.vy + 0.4, 8);
  if (smart && e.ground && ledgeAhead(e)) e.vx = -e.vx;
  moveEntity(e, false);
  if (e.hitWall) e.vx = -e.vx;
  if (e.vx) e.face = e.vx > 0 ? 1 : -1;
}

function spawnHammer(e) {
  var dir = p.x < e.x ? -1 : 1;
  projectiles.push({ t: 'Hammer', x: e.x + 6, y: e.y - 4, w: 20, h: 20, vx: dir * 1.7, vy: -8, life: 200, rot: 0 });
  SND.hammer();
}

function zoneActive(on, off) {
  var st = false, lastx = -1;
  for (var i = 0; i < A.tr.length; i++) {
    var t = A.tr[i];
    if (t[1] > p.x || t[1] < lastx) continue;
    if (t[0] === on) { st = true; lastx = t[1]; } else if (t[0] === off) { st = false; lastx = t[1]; }
  }
  return st;
}

function updateEnemy(e) {
  var dx = (p.x + p.w / 2) - (e.x + e.w / 2);
  e.anim++;
  switch (e.t) {
    case 'Goomba': case 'Spiny': walker(e, false); break;
    case 'Beetle': walker(e, false); break;
    case 'Koopa':
      if (e.mode === 'float') {
        e.y += e.vy * 1.1; if (e.y <= e.top) e.vy = 1; if (e.y + e.h >= e.bot) e.vy = -1; e.face = dx > 0 ? 1 : -1;
      } else if (e.mode === 'fly') {
        e.x += e.vx; if (e.x < e.x0 - 110) e.vx = 1; if (e.x > e.x0 + 20) e.vx = -1; e.y += Math.sin(e.anim / 15) * 0.8; e.face = e.vx > 0 ? 1 : -1;
      } else if (e.mode === 'hop') {
        e.vy = Math.min(e.vy + 0.35, 8); moveEntity(e, false); if (e.hitWall) e.vx = -e.vx;
        if (e.ground) e.vy = -8.2;
        e.face = e.vx > 0 ? 1 : -1;
      } else walker(e, e.red);
      break;
    case 'Shell':
      e.vy = Math.min(e.vy + 0.4, 8); moveEntity(e, false);
      if (e.hitWall) { e.vx = -e.vx; SND.bump(); }
      if (e.kickCool > 0) e.kickCool--;
      if (e.vx === 0) {
        if (++e.timer > 480) {            // revive
          var bot = e.y + e.h;
          if (e.kind === 'b') { e.t = 'Beetle'; e.w = 28; e.h = 28; } else { e.t = 'Koopa'; e.w = 26; e.h = 42; e.red = e.kind === 'r'; }
          e.y = bot - e.h; e.vx = -0.8; e.timer = 0;
        }
      } else {
        for (var k = 0; k < enemies.length; k++) {
          var o = enemies[k];
          if (o === e || !o.alive || o.dead || !o.wake || o.t === 'Bowser' || o.t === 'Yoshi' || o.t === 'Spring' || o.t === 'Piranha') continue;
          if (e.x < o.x + o.w && e.x + e.w > o.x && e.y < o.y + o.h && e.y + e.h > o.y) {
            if (o.t === 'Shell' && o.vx !== 0) { killEnemy(o, 'shell'); e.dead = true; e.vy = -4; }
            else killEnemy(o, 'shell');
          }
        }
      }
      break;
    case 'Piranha':
      if (e.ph === 0) { if (++e.t0 > 70 && Math.abs(dx) > 80) { e.ph = 1; } }
      else if (e.ph === 1) { e.y -= 1.2; if (e.y <= e.top0 - e.h) { e.y = e.top0 - e.h; e.ph = 2; e.t0 = 0; } }
      else if (e.ph === 2) { if (++e.t0 > 70) e.ph = 3; }
      else { e.y += 1.2; if (e.y >= e.top0) { e.y = e.top0; e.ph = 0; e.t0 = 0; } }
      break;
    case 'Lakitu':
      if (e.fleeing) { e.x -= 2.6; e.y -= 0.2; if (e.x < cam - 80) e.alive = false; break; }
      var tx = p.x + Math.sin(e.anim / 70) * 120 + 30;
      e.vx = Math.max(-2.4, Math.min(2.4, (tx - e.x) * 0.03)); e.x += e.vx;
      e.y = e.baseY + Math.sin(e.anim / 25) * 5; e.face = dx > 0 ? 1 : -1;
      if (--e.cool <= 0 && Math.abs(dx) < 240) {
        var egg = mkEnt('SpinyEgg', e.x - 2, e.y + e.h + 20, {}); egg.wake = true; egg.vx = (dx > 0 ? 1 : -1) * 0.9; egg.vy = -4; enemies.push(egg);
        e.cool = 150 + (Math.random() * 90 | 0);
      }
      break;
    case 'SpinyEgg':
      e.vy = Math.min(e.vy + 0.4, 8); moveEntity(e, false);
      if (e.ground) { e.t = 'Spiny'; e.w = 28; e.h = 28; e.y -= 4; e.vx = dx > 0 ? 0.9 : -0.9; }
      break;
    case 'HammerBro':
      e.face = dx > 0 ? 1 : -1;
      if (e.x < e.x0 - 38) e.vx = 0.4; if (e.x > e.x0 + 38) e.vx = -0.4;
      e.vy = Math.min(e.vy + 0.4, 8); moveEntity(e, false);
      if (e.ground && --e.jc <= 0) { e.vy = -9.2; e.jc = 90 + (Math.random() * 120 | 0); }
      if (--e.cool <= 0) { if (Math.abs(dx) < 260) spawnHammer(e); e.cool = 55 + (Math.random() * 50 | 0); }
      break;
    case 'Blooper':
      if (A.uw) {
        if (e.state === 0) {
          e.y += 0.7; e.x += (dx > 0 ? 0.3 : -0.3);
          if (++e.cool > 36 && (p.y + p.h < e.y + 40 || e.y > FLOOR_Y - 90)) { e.state = 1; e.cool = 0; e.dir = dx > 0 ? 1 : -1; }
        } else {
          e.y -= 1.9; e.x += e.dir * 1.3;
          if (++e.cool > 16) { e.state = 0; e.cool = 0; }
        }
        if (e.y < 36) e.y = 36;
        if (e.y > FLOOR_Y - 20) e.y = FLOOR_Y - 20;
      }
      break;
    case 'CheepCheep':
      if (e.leap) { e.vy += 0.3; e.x += e.vx; e.y += e.vy; if (e.y > PIT_Y + 60) e.alive = false; }
      else { e.x += e.vx; e.y = e.y0 + Math.sin(e.anim / 20 + e.x * 0.02) * 10; e.face = e.vx > 0 ? 1 : -1; }
      break;
    case 'Podoboo':
      if (!e.leap) { if (--e.cool <= 0) { e.leap = true; e.vy = -(11.5 + Math.random() * 1.5); } }
      else { e.y += e.vy; e.vy += 0.4; if (e.vy > 0 && e.y >= e.baseY) { e.y = e.baseY; e.leap = false; e.cool = 60 + (Math.random() * 90 | 0); } }
      break;
    case 'BulletBill':
      e.x += e.vx; if (e.x < cam - 120 || e.x > cam + VW + 160) e.alive = false; break;
    case 'Spring':
      if (e.pressed > 0) e.pressed--;
      break;
    case 'Yoshi':
      if (!e.seen && e.x < cam + VW - 40 && e.x + e.w > cam) { e.seen = true; if (!p.yoshi) setHint('A YOSHI!  JUMP ON HIM TO RIDE', 220); }
      if (e.run) {
        e.vy = Math.min(e.vy + 0.4, 8); moveEntity(e, false); if (e.hitWall) e.vx = -e.vx; if (e.vx) e.face = e.vx > 0 ? 1 : -1;
        if (++e.timer > 150) e.alive = false;
      }
      break;
    case 'Bowser': updateBowser(e, dx); break;
  }
  if (e.t !== 'Piranha' && e.t !== 'Podoboo' && e.t !== 'Bowser' && e.y > PIT_Y + 40) e.alive = false;
}

function updateBowser(e, dx) {
  if (e.dead) return;
  if (e.falling) { e.vy += 0.3; e.y += e.vy; if (e.y > PIT_Y + 80) e.alive = false; return; }
  e.face = dx > 0 ? 1 : -1;
  e.vy = Math.min(e.vy + 0.35, 8);
  if (--e.dirT === undefined || e.dirT <= 0) { e.vx = (Math.random() < 0.5 ? -0.6 : 0.6); e.dirT = 60 + (Math.random() * 90 | 0); }
  if (e.x < e.cx0 - 90) e.vx = 0.6; if (e.x > e.cx0 + 20) e.vx = -0.6;
  moveEntity(e, false);
  if (e.ground && --e.jumpT <= 0) { e.vy = -7.5; e.jumpT = 100 + (Math.random() * 100 | 0); }
  if (--e.fireT <= 0) {
    if (Math.abs(dx) < 300) {
      var lvl = [24, 52, 80][(Math.random() * 3) | 0] + e.y - 20;
      projectiles.push({ t: 'BowserFire', x: e.face < 0 ? e.x - 30 : e.x + e.w, y: Math.min(lvl, e.y + 24), w: 36, h: 16, vx: 2.3 * (e.face < 0 ? -1 : 1), vy: 0, life: 260 });
      SND.bowser();
    }
    e.fireT = 110 + (Math.random() * 90 | 0);
  }
  if (e.throwing && --e.hamT <= 0) { if (Math.abs(dx) < 260) spawnHammer(e); e.hamT = 70 + (Math.random() * 60 | 0); }
}

function updateEnemies() {
  var i, e;
  var cheeps = zoneActive('cheepOn', 'cheepOff'), bullets = zoneActive('bulletOn', 'bulletOff');
  var lakStop = false;
  for (i = 0; i < A.tr.length; i++) if (A.tr[i][0] === 'lakOff' && A.tr[i][1] <= p.x) lakStop = true;
  // random spawners
  if (cheeps && --spawnTimer <= 0) {
    spawnTimer = 36 + (Math.random() * 40 | 0);
    var c = mkEnt('CheepCheep', cam + 20 + Math.random() * (VW - 40), ROWS * T + 60, {}); c.leap = true; c.wake = true;
    c.vy = -(9.2 + Math.random() * 2); c.vx = (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.9); c.y0 = c.y; enemies.push(c);
  }
  if (bullets && --spawnTimer <= 0) {
    spawnTimer = 90 + (Math.random() * 70 | 0);
    var bb = mkEnt('BulletBill', cam + VW + 10, FLOOR_Y - 20 - ((Math.random() * 5) | 0) * 32, {}); bb.vx = -2.4; bb.wake = true; enemies.push(bb);
  }
  // cannons
  for (i = 0; i < cannons.length; i++) {
    var cn = cannons[i];
    if (cn.cool > 0) { cn.cool--; continue; }
    var cdx = (p.x + p.w / 2) - cn.x;
    if (Math.abs(cdx) < 220 && Math.abs(cdx) > 56 && cn.x > cam - 20 && cn.x < cam + VW + 20) {
      var b = mkEnt('BulletBill', cn.x - 32 + 4, cn.y + 32 - 4, {}); b.wake = true;
      b.vx = cdx < 0 ? -2.4 : 2.4; b.x = cdx < 0 ? cn.x - 30 : cn.x + 4; b.face = cdx < 0 ? -1 : 1; enemies.push(b);
      cn.cool = 170 + (Math.random() * 80 | 0); SND.hammer();
    }
  }
  for (i = enemies.length - 1; i >= 0; i--) {
    e = enemies[i];
    if (!e.alive) { enemies.splice(i, 1); continue; }
    if (e.dead) { e.vy += 0.4; e.y += e.vy; e.x += e.vx; if (e.y > PIT_Y + 60) e.alive = false; continue; }
    if (!e.wake) { if (e.x < cam + VW + 24 && e.x + e.w > cam - 64) e.wake = true; else continue; }
    if (e.squish) { if (--e.squish <= 0) e.alive = false; continue; }
    if (e.eaten) continue;
    if (e.t === 'Lakitu' && lakStop) e.fleeing = true;
    if (e.x + e.w < cam - 360 && e.t !== 'Bowser' && e.t !== 'Podoboo') { if (e.t !== 'Lakitu') { e.alive = false; continue; } }
    updateEnemy(e);
  }
}

/* player vs enemies */
function playerVsEnemies() {
  for (var i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (!e.alive || e.dead || !e.wake || e.squish || e.eaten) continue;
    if (!(p.x < e.x + e.w && p.x + p.w > e.x && p.y < e.y + e.h && p.y + p.h > e.y)) continue;
    if (e.t === 'Yoshi') {
      if (!p.yoshi && !e.run && p.vy >= 0 && p.y + p.h < e.y + e.h * 0.75) { mountYoshi(e); }
      continue;
    }
    if (e.t === 'Spring') {
      if (p.vy > 0 && p.y + p.h - e.y < 20) { p.y = e.y - p.h; p.vy = keys.ArrowUp ? -15 : -10.5; p.ground = false; e.pressed = 10; SND.jump(); }
      continue;
    }
    if (e.t === 'Piranha' && e.y > e.top0 - 8) continue;
    if (e.t === 'Podoboo' && !e.leap) continue;
    if (p.star > 0 && e.t !== 'Bowser') { if (e.t === 'Shell') { e.vx = 0; } killEnemy(e, 'star'); continue; }
    if (e.t === 'Shell') {
      var stompIt = p.vy > 0.6 && (p.y + p.h) - e.y < 18;
      if (e.vx === 0) {
        e.vx = ((p.x + p.w / 2) < (e.x + e.w / 2) ? 1 : -1) * 5.6; e.kickCool = 14; score += 400; SND.kick();
        if (stompIt) { p.vy = -5; }
      } else if (stompIt) { e.vx = 0; p.vy = keys.ArrowUp ? -8 : -5.5; score += 100; SND.stomp(); }
      else if (e.kickCool <= 0) { hurtPlayer(); if (state !== 'play') return; }
      continue;
    }
    if (STOMPABLE[e.t] && p.vy > 0.6 && (p.y + p.h) - e.y < 18 + (e.t === 'Koopa' ? 6 : 0)) { stompEnemy(e); continue; }
    hurtPlayer(); if (state !== 'play') return;
  }
}

/* ===================== Yoshi ===================== */
function mountYoshi(e) {
  e.alive = false;
  p.yoshi = { full: 0 }; p.tongue = null; setBox();
  p.vy = -3; p.ground = false; p.inv = 20; SND.power();
  setHint('YOSHI TONGUE: C / SHIFT / TONGUE BUTTON', 300);
  for (var i = 0; i < 6; i++) fx.push({ type: 'spark', x: p.x + p.w / 2 - 3, y: p.y + p.h - 20, vx: (i - 2.5) * 0.9, vy: -1.4 - (i % 2), life: 16, c: '#00ff00' });
}

var EDIBLE_EXCL = { Bowser: 1, Podoboo: 1, Yoshi: 1, Spring: 1 };
function updateTongue() {
  var tg = p.tongue; if (!tg) return;
  tg.t++;
  var len = tg.t <= 8 ? tg.t * 9 : (tg.t <= 11 ? 72 : Math.max(0, 72 - (tg.t - 11) * 9));
  tg.len = len;
  var mx = p.x + p.w / 2 + p.face * 12, my = p.y + p.h - 21;     // Yoshi's mouth (tip of the snout in the sprite)
  tg.mx = mx; tg.my = my;
  var tipx = mx + p.face * len;
  if (tg.t <= 11 && !tg.prey) {
    var x0 = Math.min(mx, tipx) - 4, x1 = Math.max(mx, tipx) + 4;
    for (var i = 0; i < enemies.length; i++) {
      var e = enemies[i];
      if (!e.alive || e.dead || e.eaten || !e.wake || EDIBLE_EXCL[e.t]) continue;
      if (e.t === 'Piranha' && e.y > e.top0 - 8) continue;
      if (x0 < e.x + e.w && x1 > e.x && my - 10 < e.y + e.h && my + 10 > e.y) { tg.prey = e; e.eaten = true; tg.t = Math.max(tg.t, 9); break; }
    }
  }
  if (tg.t <= 11) {                                  // the tongue also licks up coins (eatable objects)
    var x0c = Math.min(mx, tipx) - 4, x1c = Math.max(mx, tipx) + 4;
    for (var ci = 0; ci < coinsList.length; ci++) {
      var kc = coinsList[ci];
      if (!kc.got && x0c < kc.x + 16 && x1c > kc.x && my - 14 < kc.y + 28 && my + 14 > kc.y) {
        kc.got = true; coins++; score += 100; SND.coin();
        fx.push({ type: 'txt', x: kc.x, y: kc.y - 6, text: '+100', life: 24 });
        if (coins >= 100) { coins -= 100; lives++; SND.oneup(); }
      }
    }
  }
  if (tg.prey) { tg.prey.x = tipx - tg.prey.w / 2; tg.prey.y = my - tg.prey.h / 2; }
  if (tg.t > 20 || (tg.t > 12 && len <= 8)) {
    if (tg.prey) {
      tg.prey.alive = false; score += 200; SND.eat(); p.yoshi.full = 14;
      var gx = p.x + p.w / 2 + p.face * 10;
      fx.push({ type: 'txt', x: gx - 10, y: p.y - 10, text: 'GULP! +200', life: 34 });
      for (var si = 0; si < 6; si++) fx.push({ type: 'spark', x: gx, y: my - 3, vx: (si - 2.5) * 0.8, vy: -1.2 - (si % 3) * 0.5, life: 16, c: si % 2 ? '#ffe000' : '#ffffff' });
    }
    p.tongue = null;
  }
}

/* ===================== pipes ===================== */
function pipeUnder() {
  if (!p.ground) return -1;
  for (var i = 0; i < pipes.length; i++) {
    if (pipes[i].loc === undefined && pipes[i].map === undefined) continue;
    var cx = (pipes[i].tx + 1) * T, top = pipes[i].top;
    if (Math.abs(p.x + p.w / 2 - cx) < 22 && Math.abs(p.y + p.h - top) < 1.5) return i;
  }
  return -1;
}
function hpipeAt() {
  if (!p.ground || !keys.ArrowRight) return -1;
  for (var i = 0; i < hpipes.length; i++) {
    var h = hpipes[i]; if (h.loc === undefined) continue;
    var bot = (h.ty + h.h) * T;
    if (Math.abs(p.y + p.h - bot) < 2 && p.x + p.w >= h.tx * T - 3 && p.x + p.w < h.tx * T + 16) return i;
  }
  return -1;
}

function gotoLocation(loc) {
  var L = lvData.locs[loc];
  if (!L) return;
  if (L.area !== areaIdx) loadArea(L.area, loc); else placePlayerAtLocation(loc);
  if (state === 'pipe' && !pipeInfo) state = 'play';
}

/* ===================== sections (looping castles) ===================== */
function addObjects(D, ox) {
  var i;
  D.e.forEach(function (e) { enemies.push(mkEnt(e[0], e[1] + ox, e[2], e[3])); });
  D.co.forEach(function (c) { coinsList.push({ x: c[0] + ox, y: c[1], got: false }); });
  var oc = Math.round(ox / T);
  D.bl.forEach(function (b) { blocks[(b[0] + oc) + ',' + b[1]] = { ct: b[2], n: b[2] === 'C' && grid[b[1]][b[0] + oc] === 2 ? 6 : 1 }; });
  D.vines.forEach(function (v) { blocks[(v.c + oc) + ',' + v.r] = { ct: 'V', n: 1, loc: v.loc !== undefined ? v.loc : v.ent }; });
  D.pipes.forEach(function (pp) { pipes.push({ tx: pp.c + oc, top: pp.r * T, loc: pp.loc, map: pp.map, ent: pp.ent }); });
  D.hp.forEach(function (h) { hpipes.push({ tx: h.c + oc, ty: h.r, w: h.w, h: h.h, loc: h.loc, ent: h.ent }); });
  D.pl.forEach(function (q) { var c = {}; for (var k in q) c[k] = q[k]; c.x += ox; if (c.a !== undefined && c.k === 'sx') { c.a += ox; c.b += ox; } plats.push(mkPlat(c)); });
  D.fb.forEach(function (f) { fbars.push({ cx: f[0] + ox, cy: f[1], n: f[2], sp: f[3], dir: f[4], ang: 0 }); });
  D.sc.forEach(function (s) {
    var sc = { x: s.x + ox, y: s.y, bt: s.between, dl: s.dl, dr: s.dr, broke: 0 };
    sc.L = { x: sc.x - s.wl / 2, y: s.y + s.dl, w: s.wl, h: 16, k: 'scale', sc: sc, vy: 0, dx: 0, dy: 0 };
    sc.R = { x: sc.x + s.between - s.wr / 2, y: s.y + s.dr, w: s.wr, h: 16, k: 'scale', sc: sc, vy: 0, dx: 0, dy: 0 };
    scales.push(sc); plats.push(sc.L); plats.push(sc.R);
  });
  (D.det || []).forEach(function (d) { dets.push({ t: d.t, x: d.x + ox, y: d.y, w: d.w, h: d.h }); });
  if (D.bowser) {
    var b = D.bowser, bw = mkEnt('Bowser', b.x + ox, b.bottom, {});
    bw.x = b.x + ox; bw.spawn = b.spawn; bw.throwing = b.throwing; bw.hp = 5; bw.cx0 = b.x + ox; bw.jumpT = 90; bw.fireT = 120; bw.hamT = 80; bw.dirT = 0;
    enemies.push(bw);
    lvAxe = { x: D.axe.x + ox, y: D.axe.y, bridgeC: b.bridgeC + oc, bridgeN: b.bridgeN, bridgeR: b.bridgeR };
  }
  if (D.npc) lvNpc = { x: D.npc.x + ox, type: D.npc.type, next: D.npc.next };
  if (D.flag) lvFlag = { x: D.flag.x + ox, top: D.flag.top, base: D.flag.base, door: D.flag.door + ox, next: D.flag.next };
  if (D.tr) D.tr.forEach(function (t) { if (t[0] === 'sec') secState.pending.push({ x: t[1] + ox, kind: 'before', sec: t[2] }); });
  D.dec.forEach(function (d) { var q = {}; for (var k in d) q[k] = d[k]; q.x += ox; decor.push(q); });
}
var lvAxe = null, lvNpc = null, lvFlag = null, cannons = [];

function scanCannons() {
  cannons = [];
  for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (grid[r][c] === 10) cannons.push({ x: c * T + 16, y: r * T, cool: 60 + ((c * 37) % 90) });
}

function placeChunk(ch, col0) {
  extendGrid(col0 + Math.max(ch.w, ch.cw || 0) + 14);
  for (var r = 0; r < ROWS; r++) for (var c = 0; c < ch.w; c++) { var t = CH2T[ch.g[r].charAt(c)]; if (t) grid[r][col0 + c] = t; }
  addObjects(ch, col0 * T);
  if (ch.decider) secState.pending.push({ x: col0 * T + ch.decider.x, kind: 'decide', sec: 0, dec: ch.decider });
  scanCannons();
}

function updateSections() {
  var pend = secState.pending;
  for (var i = pend.length - 1; i >= 0; i--) {
    var s = pend[i];
    if (cam + VW + 96 < s.x || !A.secs) continue;
    pend.splice(i, 1);
    var S = A.secs[s.sec], col0 = Math.round(s.x / T);
    if (s.kind === 'before') {
      if (S.before) placeChunk(S.before, col0);
      pend.push({ x: (col0 + (S.before ? S.before.cw : 0)) * T, kind: 'stretch', sec: s.sec });
    } else if (s.kind === 'stretch') {
      if (S.stretch) { placeChunk(S.stretch, col0); pend.push({ x: (col0 + 16) * T, kind: 'after', sec: s.sec }); }
      else if (S.after) pend.push({ x: col0 * T, kind: 'after', sec: s.sec });
    } else if (s.kind === 'after') {
      if (S.after) placeChunk(S.after, col0);
      var dc = S.after && S.after.decider;
      if (dc) { /* placeChunk queued the decider */ }
    } else if (s.kind === 'decide') {
      var nx = sectionPassed ? s.dec.pass : s.dec.fail;
      pend.push({ x: s.x, kind: 'before', sec: nx });
    }
  }
}

/* ===================== level flow ===================== */
function startLevel(name) {
  cam = 0; camY = ROWS * T - VH; flagInfo = null; lvAxe = null; lvNpc = null; lvFlag = null;
  p.yoshi = null; p.tongue = null; p.star = 0; p.inv = 0; p.climb = false; p.plat = null; p.freeze = 0;
  setBox();
  lvName = name; lvData = LEVELS[name];
  introText = 'WORLD ' + name;
  introSub = (yoshiLevel(name) && lvData.areas[0].yoshi) ? 'YOSHI IS WAITING IN THIS LEVEL!' : '';
  hintTimer = 0;
  loadAreaFull(0, 0);
  setState('intro');
}

function loadAreaFull(ai, li) { loadArea(ai, li); }

function finishLevel() {
  var idx = LEVEL_ORDER.indexOf(lvName), nx = LEVEL_ORDER[idx + 1];
  if (!nx) { winMsg = 'YOU SAVED THE PRINCESS!'; setState('win'); return; }
  startLevel(nx);
}

function startFlag() {
  var f = lvFlag, bot = p.y + p.h, frac = Math.max(0, Math.min(1, (f.base - bot) / (f.base - f.top)));
  var pts = frac > 0.88 ? 5000 : frac > 0.65 ? 2000 : frac > 0.4 ? 800 : frac > 0.15 ? 400 : 100;
  score += pts;
  flagInfo = { ph: 0, t: 0, fy: f.top + 6, pts: pts, cx: f.x + 12 };
  state = 'flag'; stateTimer = 0; p.vx = 0; p.vy = 0; p.climb = false; p.tongue = null;
  p.x = flagInfo.cx - p.w + 2; p.face = 1; SND.flag();
  for (var i = 0; i < enemies.length; i++) if (enemies[i].t !== 'Yoshi') enemies[i].alive = enemies[i].t === 'Yoshi';
  projectiles = [];
}

function stepFlag() {
  var f = lvFlag, fi = flagInfo;
  fi.t++;
  if (fi.ph === 0) {
    if (p.y + p.h < f.base) { p.y += 3; fi.fy = Math.min(f.base - 40, fi.fy + 3); }
    else { p.y = f.base - p.h; fi.ph = 1; fi.t = 0; }
  } else if (fi.ph === 1) {
    if (fi.t > 14) { p.x = fi.cx + 8; p.face = -1; }
    if (fi.t > 26) { fi.ph = 2; fi.t = 0; p.face = 1; p.vx = 0; SND.win(); }
  } else if (fi.ph === 2) {
    p.vx = 1.8; p.vy = Math.min(p.vy + 0.4, 8); moveEntity(p, true); p.anim += 0.15; if (p.hitWall) { p.vy = -6; }
    if (p.x + p.w / 2 >= f.door) { fi.ph = 3; fi.t = 0; p.hidden = true; }
    p.vx = 1.8;
  } else if (fi.ph === 3) {
    if (fi.t > 60) { p.hidden = false; finishLevel(); }
  }
}

function startAxe() {
  state = 'axe'; stateTimer = 0; p.vx = 0; npcText = 0; p.tongue = null;
  for (var i = 0; i < enemies.length; i++) { var e = enemies[i]; if (e.t !== 'Bowser' && e.t !== 'Yoshi') e.alive = false; }
  projectiles = []; SND.win();
  lvAxe.gone = true;
}

function stepAxe() {
  var t = stateTimer, ax = lvAxe, i, e;
  var done = true;
  if (t >= 20 && t % 4 === 0) {
    var cc = ax.bridgeC + ax.bridgeN - 1 - Math.floor((t - 20) / 4);
    if (cc >= ax.bridgeC) { grid[ax.bridgeR][cc] = 0; SND.bridge(); }
  }
  if (t === 20 + 4 * ax.bridgeN) for (i = 0; i < enemies.length; i++) if (enemies[i].t === 'Bowser') { enemies[i].falling = true; enemies[i].vy = 0; }
  for (i = 0; i < enemies.length; i++) { e = enemies[i]; if (e.t === 'Bowser' && e.alive) { done = false; if (e.dead || e.falling) { e.vy += 0.3; e.y += e.vy; if (e.y > PIT_Y + 80) e.alive = false; } } }
  p.vy = Math.min(p.vy + 0.4, 8);
  if (t > 20 + 4 * ax.bridgeN + 50) {
    var tx = lvNpc ? lvNpc.x - 50 : p.x + 100;
    if (p.x + p.w / 2 < tx) { p.vx = 2; p.face = 1; p.anim += 0.15; } else { p.vx = 0; if (!npcText) npcText = 1; }
  } else p.vx = 0;
  moveEntity(p, true);
  if (npcText) { npcText++; if (npcText > 260) { if (lvNpc && lvNpc.type === 'Peach') { winMsg = 'YOU SAVED THE PRINCESS!'; setState('win'); } else finishLevel(); } }
  updateCam();
}

/* ---------- vines ---------- */
function updateVines() {
  for (var i = 0; i < vines.length; i++) {
    var v = vines[i];
    if (v.grow && v.top > 0) { v.top -= 2; if (v.top < 0) v.top = 0; }
  }
}

/* ===================== camera ===================== */
function updateCam() { cam = Math.max(0, Math.min(Math.round(p.x - 120), COLS * T - VW)); }
function updateCamY(snap) {
  var maxY = ROWS * T - VH;
  if (snap) camY = maxY;
  if (p.y - camY < 46) camY = p.y - 46;
  if (p.y + p.h - camY > 196) camY = p.y + p.h - 196;
  if (!snap && p.y + p.h - camY > 150 && camY < maxY && state === 'play' && p.ground) camY = Math.min(maxY, camY + 3);
  camY = Math.max(0, Math.min(maxY, camY));
}

/* ===================== firebars ===================== */
function fbarBalls(fb) {
  var out = [], a = fb.ang;
  for (var i = 0; i < fb.n; i++) { var d = i * 16; out.push([fb.cx + Math.cos(a) * d, fb.cy + Math.sin(a) * d]); }
  return out;
}

/* ===================== pipe sequence ===================== */
function stepPipe() {
  var pi = pipeInfo; if (!pi) { state = 'play'; return; }
  pi.t++;
  if (pi.ph === 0) {
    if (pi.dir === 'down') p.y += 1; else p.x += 1;
    var need = pi.dir === 'down' ? p.h + 4 : p.w + 40;
    if (pi.t >= need) {
      var d = pi.dest; pipeInfo = null;
      if (d.map) startLevel(d.map);
      else gotoLocation(d.loc);
    }
  } else {
    p.y -= 1;
    if (p.y + p.h <= pi.top) { p.y = pi.top - p.h; p.vy = 0; p.ground = true; state = 'play'; pipeInfo = null; }
  }
}

/* ===================== main simulation step ===================== */
function step() {
  stateTimer++;
  if (state === 'intro') { if (stateTimer > 115) { state = 'play'; stateTimer = 0; } return; }
  if (state === 'dead') {
    p.vy += 0.4; p.y += p.vy;
    if (stateTimer > 100) {
      lives--;
      if (lives > 0) { resetPlayerObj(); startLevel(lvName); }
      else setState('over');
    }
    return;
  }
  if (state === 'pipe') { stepPipe(); return; }
  if (state === 'flag') { stepFlag(); return; }
  if (state === 'axe') { stepAxe(); return; }
  if (state !== 'play') return;
  if (p.freeze > 0) { p.freeze--; return; }

  var i;
  if (p.inv > 0) p.inv--;
  if (p.star > 0) p.star--;
  if (p.fireCool > 0) p.fireCool--;
  updatePlatforms();
  updateSections();
  if (A.secs && !cannons.length) scanCannons();

  var actNow = !!(keys.Shift || keys.Action), shiftEdge = actNow && !prevShift, downEdge = keys.ArrowDown && !prevDown;
  prevShift = actNow; prevDown = !!keys.ArrowDown;

  if (!p.climb) {
    // pipe entry (physical Right = ArrowDown) - original behaviour
    if (keys.ArrowDown) {
      var pidx = pipeUnder();
      if (pidx >= 0) {
        var pp = pipes[pidx];
        state = 'pipe'; pipeInfo = { ph: 0, t: 0, dir: 'down', dest: { loc: pp.loc, map: pp.map } };
        p.x = (pp.tx + 1) * T - p.w / 2; p.vx = 0; p.vy = 0; p.tongue = null; SND.pipe();
        return;
      }
    }
    var hidx = hpipeAt();
    if (hidx >= 0) {
      state = 'pipe'; pipeInfo = { ph: 0, t: 0, dir: 'right', dest: { loc: hpipes[hidx].loc } };
      p.vx = 0; p.vy = 0; p.tongue = null; SND.pipe();
      return;
    }
    if (downEdge && p.yoshi && p.ground) {            // hop off Yoshi
      var yo = { t: 'Yoshi', x: p.x + p.w / 2 - 14 + p.face * 6, y: p.y + p.h - 36, w: 28, h: 36, vx: 0, vy: 0, alive: true, face: p.face, anim: 0, wake: true, dead: false, squish: 0, timer: 0 };
      enemies.push(yo); p.yoshi = null; p.tongue = null; setBox(); p.vy = -5; p.ground = false; p.inv = 30; p.x -= p.face * 14;
    }
  }

  var uw = !!A.uw;
  if (p.climb) {
    var v = p.vine;
    p.vx = 0; p.vy = 0;
    if (keys.ArrowUp) p.y -= 1.6; else if (keys.ArrowDown) p.y += 1.6;
    if ((keys.ArrowLeft || keys.ArrowRight) && !keys.ArrowUp) { p.climb = false; p.vineCool = 20; p.face = keys.ArrowRight ? 1 : -1; p.vx = p.face * 2; p.vy = -2; }
    if (p.y + p.h > v.bot) { p.y = v.bot - p.h; p.climb = false; p.vineCool = 20; }
    if (p.climb && p.y + p.h * 0.4 < 4) {
      p.climb = false; p.vineCool = 30;
      if (v.loc !== undefined) { gotoLocation(v.loc); return; }
      p.y = 4;
    }
    p.anim += 0.06;
  } else {
    var left = keys.ArrowLeft, right = keys.ArrowRight;
    var max = uw ? 2.0 : ((keys.Shift || keys.Run) ? 4.4 : 2.8), acc = uw ? 0.12 : 0.2;
    if (right && !left) { p.vx = Math.min(max, p.vx + acc); p.face = 1; }
    else if (left && !right) { p.vx = Math.max(-max, p.vx - acc); p.face = -1; }
    else { p.vx *= uw ? 0.94 : 0.88; if (Math.abs(p.vx) < 0.1) p.vx = 0; }
    if (uw) {
      if (keys.ArrowUp) { if (!p.jumpLock) { p.vy = -3.3; p.jumpLock = true; p.ground = false; SND.jump(); } } else p.jumpLock = false;
      p.vy = Math.min(p.vy + 0.14, 2.1);
    } else {
      /* Jump + DOUBLE JUMP: a fresh press (jumpLock is cleared when the button is released) gives the 1st jump on
         the ground and ONE extra jump in the air.  p.jumps counts the jumps used since last touching the ground
         (max 2), so jumping can never be repeated endlessly.  Walking off a ledge counts as the 1st jump. */
      if (keys.ArrowUp) {
        if (!p.jumpLock) {
          if (p.ground) {
            p.vy = p.yoshi ? -10.2 : -9.4; p.ground = false; p.jumpLock = true; p.flutter = 0; p.jumps = 1; SND.jump();
          } else if ((p.jumps || 0) < 2) {
            p.vy = p.yoshi ? -9.0 : -8.6; p.jumpLock = true; p.flutter = 0; p.jumps = Math.max(p.jumps || 0, 1) + 1;
            p.spin = p.yoshi ? 0 : 18; doubleJumpFx(); SND.dbl();
          }
        }
      } else {
        p.jumpLock = false;
        if (p.vy < -3.2) p.vy = -3.2;
      }
      /* Yoshi's flutter-hover is only available once both jumps are used, so it never fights with the double jump */
      if (p.yoshi && keys.ArrowUp && p.vy > 0 && !p.ground && p.jumps >= 2 && p.flutter < 38) { p.flutter++; p.vy = Math.min(p.vy + 0.08, 1.6); }
      else p.vy = Math.min(p.vy + 0.4, 10);
    }
    if (p.plat) p.x += p.plat.dx;
    var pb = p.y + p.h;
    moveEntity(p, true);
    platCollide(p, pb);
    if (p.ground) { p.flutter = 0; p.jumps = 0; }          // landing resets the jump counter
    if (p.spin > 0) p.spin--;
    if (p.vineCool > 0) p.vineCool--;
    // grab vine
    if (!p.vineCool) for (i = 0; i < vines.length; i++) {
      var vn = vines[i];
      if (Math.abs(p.x + p.w / 2 - vn.x) < 12 && p.y + p.h > vn.top + 6 && p.y < vn.bot && vn.top < vn.bot - 40) { p.climb = true; p.vine = vn; p.x = vn.x - p.w / 2 + 2; p.vy = 0; p.tongue = null; p.jumps = 0; break; }
    }
  }
  if (p.x < cam) { p.x = cam; p.vx = 0; }
  p.anim += Math.abs(p.vx) * 0.08;
  if (p.y > PIT_Y) {
    if (A.exit !== undefined) { gotoLocation(A.exit); return; }
    killPlayer(); return;
  }

  // actions: fireball / yoshi tongue
  if (shiftEdge && !p.climb) {
    if (p.yoshi) { if (!p.tongue) { p.tongue = { t: 0, len: 0, prey: null }; SND.tongue(); } }
    else if (p.size === 2 && p.fireCool <= 0) shootFire();
  }
  if (p.yoshi && p.yoshi.full > 0) p.yoshi.full--;
  updateTongue();

  // world
  updateEnemies();
  playerVsEnemies();
  if (state !== 'play') return;
  updateItems();
  updateProjectiles();
  updateVines();
  for (i = 0; i < fbars.length; i++) {
    var fb = fbars[i]; fb.ang += 0.04 * fb.sp * fb.dir;
    if (Math.abs(fb.cx - p.x) < 340 && p.inv <= 0 && p.star <= 0) {
      var bl = fbarBalls(fb);
      for (var j = 1; j < bl.length; j++) {
        if (p.x < bl[j][0] + 6 && p.x + p.w > bl[j][0] - 6 && p.y < bl[j][1] + 6 && p.y + p.h > bl[j][1] - 6) { hurtPlayer(); break; }
      }
      if (state !== 'play') return;
    }
  }
  for (i = bumps.length - 1; i >= 0; i--) if (++bumps[i].t > 8) bumps.splice(i, 1);

  // coins
  for (var c = 0; c < coinsList.length; c++) {
    var k = coinsList[c];
    if (!k.got && p.x < k.x + 16 && p.x + p.w > k.x && p.y < k.y + 28 && p.y + p.h > k.y) {
      k.got = true; coins++; score += 100; SND.coin();
      if (coins >= 100) { coins -= 100; lives++; SND.oneup(); }
    }
  }
  for (i = 0; i < dets.length; i++) {
    var d = dets[i];
    if (p.x < d.x + d.w && p.x + p.w > d.x && p.y < d.y + d.h && p.y + p.h > d.y) sectionPassed = d.t === 'pass';
  }

  // effects
  for (var f = fx.length - 1; f >= 0; f--) {
    var q = fx[f];
    if (q.type === 'puff' || q.type === 'spark') { q.x += q.vx; q.y += q.vy; q.vy += 0.05; }
    else if (q.type === 'txt') { q.y -= 0.5; }
    else { q.vy += (q.type === 'coin' ? 0.6 : 0.5); q.y += q.vy; if (q.vx) q.x += q.vx; }
    if (--q.life <= 0) fx.splice(f, 1);
  }

  // level end triggers
  if (lvFlag && !flagInfo && p.x + p.w > lvFlag.x + 8 && p.x < lvFlag.x + 24 && p.y + p.h > lvFlag.top + 8 && p.y < lvFlag.base) { startFlag(); return; }
  if (lvAxe && !lvAxe.gone && p.x + p.w > lvAxe.x && p.x < lvAxe.x + 32 && p.y + p.h > lvAxe.y && p.y < lvAxe.y + 32) { startAxe(); return; }
}

/* ---------- rendering ---------- */
function rect(c, x, y, w, h) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }

function drawText(str, x, y, size, color, align) {
  ctx.font = 'bold ' + size + 'px monospace'; ctx.textAlign = align || 'left'; ctx.textBaseline = 'top';
  ctx.fillStyle = '#000'; ctx.fillText(str, x + 2, y + 2);
  ctx.fillStyle = color || '#fff'; ctx.fillText(str, x, y);
}
function drawBigText(str, x, y, size, fill) {
  ctx.font = 'bold ' + size + 'px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.lineJoin = 'round'; ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(str, x, y);
  ctx.fillStyle = fill; ctx.fillText(str, x, y);
}

function drawFlipped(img, x, y) {
  ctx.save(); ctx.translate(x, y + img.height); ctx.scale(1, -1); ctx.drawImage(img, 0, 0); ctx.restore();
}

function marioSet() {
  if (p.star > 0) return p.size ? SPR.starBig[(frame >> 1) % 3] : SPR.starSmall[(frame >> 1) % 3];
  if (p.size === 2) return SPR.fire;
  if (p.size === 1) return SPR.big;
  return SPR.mario;
}
function marioSprite(pl) {
  var name = 'stand';
  if (state === 'dead') name = 'dead';
  else if (pl.climb) name = (Math.floor(pl.anim * 2) % 2) ? 'walk1' : 'jump';
  else if (!pl.ground) name = 'jump';
  else if (Math.abs(pl.vx) > 0.3) name = (Math.floor(pl.anim) % 2) ? 'walk1' : 'walk2';
  var set = marioSet();
  if (state === 'dead') set = SPR.mario;
  if (!set[name]) name = 'stand';
  return set[name][pl.face > 0 ? 0 : 1];
}
var platCache = {};
function platSprite(w) { return platCache[w] || (platCache[w] = SPR.platform(w)); }

function drawPlayer() {
  if (p.hidden) return;
  if (p.inv > 0 && p.star <= 0 && (frame & 1) && state === 'play') return;
  var x = Math.round(p.x + p.w / 2);
  if (p.yoshi && state !== 'dead') {
    var ys = SPR.yoshi, pose = !p.ground ? 'jump' : (Math.abs(p.vx) > 0.3 ? ((Math.floor(p.anim) % 2) ? 'run1' : 'run2') : 'stand');
    var yimg = ys[pose][p.face > 0 ? 1 : 0], yb = p.y + p.h, bob = (p.ground && Math.abs(p.vx) > 0.3 && (Math.floor(p.anim) % 2)) ? 1 : 0;
    var set = marioSet(), mimg = set.stand[p.face > 0 ? 0 : 1];
    // Mario sits on Yoshi's back (towards the tail); Yoshi is drawn over his legs so he really sits "in" the saddle
    ctx.drawImage(mimg, x - 16 - p.face * 3, Math.round(yb - 16 - mimg.height - bob));
    ctx.drawImage(yimg, x - 13, Math.round(yb - yimg.height - bob));
    if (p.tongue) {
      var tg = p.tongue, tl = Math.round(tg.len), tx0 = p.face > 0 ? tg.mx : tg.mx - tl, ty0 = Math.round(tg.my);
      rect('#ff3a6e', tx0, ty0 - 3, tl, 6); rect('#ff8aa8', tx0, ty0 - 3, tl, 2);              // tongue
      var tipx2 = p.face > 0 ? tg.mx + tl - 2 : tg.mx - tl - 8;
      if (tl > 6) { rect('#ff3a6e', tipx2, ty0 - 6, 10, 12); rect('#ff8aa8', tipx2 + 2, ty0 - 5, 4, 3); }   // sticky tip
    }
    if (p.yoshi.full > 0 && (p.yoshi.full & 2)) { rect('#fff', x + p.face * 15 - 2, Math.round(yb - 38), 4, 4); }
    return;
  }
  var img = marioSprite(p);
  if (p.freeze > 0 && state === 'play' && p.size > 0 && (p.freeze >> 2) % 2) img = (p.size ? SPR.mario : SPR.mario).stand[p.face > 0 ? 0 : 1];
  if (p.spin > 0 && !p.ground && state === 'play') {
    var ang = (1 - p.spin / 18) * Math.PI * 2 * (p.face > 0 ? 1 : -1), cyy = Math.round(p.y + p.h - img.height / 2);
    ctx.save(); ctx.translate(x, cyy); ctx.rotate(ang); ctx.drawImage(img, -16, -img.height / 2); ctx.restore();
    return;
  }
  ctx.drawImage(img, x - 16, Math.round(p.y + p.h - img.height));
}

function wingsOf(e, x, y) {
  var f = (frame >> 2) & 1;
  rect('#fff', x + (e.face > 0 ? -2 : 24), y + 4 - f * 6, 8, 12); rect('#000', x + (e.face > 0 ? -2 : 24), y + 4 - f * 6, 8, 2);
}

function blitBottom(img, e) { ctx.drawImage(img, Math.round(e.x + e.w / 2 - img.width / 2), Math.round(e.y + e.h - img.height)); }

function drawEnemy(e) {
  if (e.x - cam < -90 || e.x - cam > VW + 90) return;
  var fi = (frame >> 2) & 1, fr = e.face > 0 ? 1 : 0, img;
  if (e.dead) {
    img = enemyImg(e, fi, fr);
    if (img) drawFlipped(img, Math.round(e.x + e.w / 2 - img.width / 2), Math.round(e.y + e.h - img.height));
    return;
  }
  if (e.t === 'Goomba') {
    var gx = Math.round(e.x - 2), gy = Math.round(e.y + e.h - 32);
    if (e.squish) ctx.drawImage(SPR.squish, gx, gy); else ctx.drawImage(SPR.goomba[fi], gx, gy);
    return;
  }
  img = enemyImg(e, fi, fr);
  if (!img) return;
  blitBottom(img, e);
  if (e.t === 'Koopa' && e.wings) wingsOf(e, Math.round(e.x), Math.round(e.y + 4));
}
function enemyImg(e, fi, fr) {
  switch (e.t) {
    case 'Goomba': return SPR.goomba[fi];
    case 'Koopa': return SPR.koopa[e.red ? 'r' : 'g'][e.mode === 'float' ? 0 : fi][fr];
    case 'Shell': return e.kind === 'b' ? SPR.beetle.shell[fr] : SPR.shell[e.kind === 'r' ? 'r' : 'g'][fr];
    case 'Beetle': return SPR.beetle.w[fi][fr];
    case 'Piranha': return SPR.piranha[fi];
    case 'Spiny': return SPR.spiny[fi][fr];
    case 'SpinyEgg': return SPR.egg[fi];
    case 'Lakitu': return SPR.lakitu[fr];
    case 'HammerBro': return SPR.hammerBro[fr];
    case 'Blooper': return SPR.blooper[e.state === 1 ? 0 : 1];
    case 'CheepCheep': return SPR.cheep[e.red ? 'r' : 'g'][fi][fr];
    case 'Podoboo': return SPR.podoboo[e.vy > 0 ? 1 : 0];
    case 'BulletBill': return SPR.bullet[e.vx > 0 ? 1 : 0];
    case 'Spring': return SPR.spring[e.pressed > 6 ? 2 : (e.pressed > 0 ? 1 : 0)];
    case 'Bowser': return SPR.bowser[(frame >> 3) & 1][e.face > 0 ? 1 : 0];
    case 'Yoshi': return SPR.yoshi[e.run ? ((frame >> 2) & 1 ? 'run1' : 'run2') : 'stand'][e.face > 0 ? 1 : 0];
  }
  return null;
}

function tileSprite(t, tx, ty) {
  var s = SPR.sets[theme] || SPR.sets.over;
  switch (t) {
    case 1: return s.ground;
    case 2: return s.brick;
    case 3: return SPR.q[Math.floor(frame / 6) % 2];
    case 4: return SPR.used;
    case 6: return s.hard;
    case 7: return SPR.castle;
    case 5: case 8:
      var up = tileAt(tx, ty - 1), cap = (up !== 5 && up !== 8);
      return t === 5 ? (cap ? SPR.pipe.capL : SPR.pipe.bodyL) : (cap ? SPR.pipe.capR : SPR.pipe.bodyR);
    case 10: case 17: return SPR.cannonTop;
    case 11: return SPR.cannonBase;
    case 12:
      for (var i = 0; i < hpipes.length; i++) {
        var h = hpipes[i];
        if (tx >= h.tx && tx < h.tx + h.w && ty >= h.ty && ty < h.ty + h.h) {
          var top = ty === h.ty, capc = tx === h.tx;
          return capc ? (top ? SPR.hpipe.capT : SPR.hpipe.capB) : (top ? SPR.hpipe.bodyT : SPR.hpipe.bodyB);
        }
      }
      return SPR.hpipe.bodyT;
    case 13: case 14:
      var set = t === 13 ? SPR.tree : SPR.shroom, l = tileAt(tx - 1, ty) !== t, r = tileAt(tx + 1, ty) !== t;
      return l ? set.L : (r ? set.R : set.M);
    case 15: return SPR.bridge;
    case 16: return SPR.trunkTree;
  }
  return null;
}

function drawDecor(d) {
  var x = d.x, w;
  if (x - cam > VW + 200 || x - cam < -420) return;
  switch (d.k) {
    case 'hillL': ctx.drawImage(SPR.hillBig, x, d.y - SPR.hillBig.height); break;
    case 'hillS': ctx.drawImage(SPR.hillSmall, x, d.y - SPR.hillSmall.height); break;
    case 'bush1': ctx.drawImage(SPR.bush, x, d.y - SPR.bush.height, 40, 16); break;
    case 'bush2': ctx.drawImage(SPR.bush, x, d.y - SPR.bush.height, 56, SPR.bush.height); break;
    case 'bush3': ctx.drawImage(SPR.bush, x, d.y - SPR.bush.height, 72, SPR.bush.height); break;
    case 'cloud1': case 'cloud2': case 'cloud3':
      var cw = d.k === 'cloud1' ? 64 : (d.k === 'cloud2' ? 96 : 128), ch = Math.round(cw / 3), ab = FLOOR_Y - d.y;
      var cy = ab >= 100 ? FLOOR_Y - (90 + (ab - 100) * 0.18) : d.y;
      ctx.drawImage(SPR.cloud, x, cy - ch, cw, ch); break;
    case 'fence':
      w = d.w || 32; for (var fx0 = 0; fx0 < w; fx0 += 16) { rect('#000', x + fx0 + 2, d.y - 28, 12, 28); rect('#00a800', x + fx0 + 4, d.y - 26, 8, 24); }
      rect('#000', x, d.y - 20, w, 4); rect('#00a800', x, d.y - 19, w, 2); break;
    case 'plantS': ctx.drawImage(SPR.bush, x, d.y - 24, 32, 24); break;
    case 'plantL': ctx.drawImage(SPR.bush, x, d.y - 40, 48, 40); break;
    case 'trunk': rect(d.s ? '#fcbc9c' : '#c84c0c', x + 4, d.y, d.w - 8, FLOOR_Y + 160 - d.y); rect('#000', x + 2, d.y, 2, FLOOR_Y + 160 - d.y); rect('#000', x + d.w - 4, d.y, 2, FLOOR_Y + 160 - d.y); break;
    case 'coral': rect('#f8a0c0', x + 10, d.y - d.h, 8, d.h); rect('#f8a0c0', x + 2, d.y - d.h + 10, 6, 8); rect('#f8a0c0', x + 20, d.y - d.h + 4, 6, 8); rect('#d84878', x + 14, d.y - d.h, 2, d.h); break;
    case 'cwall': rect('#000', x, d.y - 32, d.w, 32); rect('#c84c0c', x + 2, d.y - 30, d.w - 4, 28); break;
    case 'chain': for (var ci = 0; ci < 4; ci++) rect('#d0d0d0', x + ci * 7, d.y + (ci % 2) * 3, 6, 6); break;
    case 'castle': drawCastle(d); break;
    case 'text': drawText(d.t, x, d.y, 12, '#fff'); break;
  }
}
function drawCastle(d) {
  var x = d.x, y = d.y;
  if (d.L) {
    var bw = 224;
    rect('#000', x, y - 128, bw, 128); rect('#c84c0c', x + 2, y - 126, bw - 4, 124);
    for (var yy = y - 112; yy < y; yy += 16) rect('#000', x + 2, yy, bw - 4, 2);
    for (var k = 0; k < 7; k++) rect('#fcfcfc', x + 4 + k * 32, y - 136, 16, 8);
    ctx.drawImage(SPR.castleSmall, x + 32, y - 128 - 160 + 40);
    rect('#000', x + 120, y - 64, 48, 64);
  } else ctx.drawImage(SPR.castleSmall, x, y - 160);
}

function drawWorld() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  rect(bgColor, 0, 0, VW, VH);
  var cx = Math.round(cam), cy = Math.round(camY), i, x;
  ctx.setTransform(1, 0, 0, 1, -cx, -cy);
  for (i = 0; i < decor.length; i++) drawDecor(decor[i]);
  // flag pole / axe / npc (behind tiles)
  if (lvFlag && lvFlag.x - cam > -60 && lvFlag.x - cam < VW + 60) {
    var px = lvFlag.x + 12, fy = flagInfo ? flagInfo.fy : lvFlag.top + 6;
    rect('#80d010', px, lvFlag.top + 4, 4, lvFlag.base - lvFlag.top - 4);
    rect('#000', px - 2, lvFlag.top - 8, 8, 2); rect('#80d010', px - 2, lvFlag.top - 6, 8, 10);
    for (i = 0; i < 14; i++) rect('#fff', px - (30 - i * 2), fy + i * 2, 30 - i * 2, 2);
    rect('#00a800', px - 20, fy + 8, 6, 6);
  }
  if (lvNpc) ctx.drawImage(lvNpc.type === 'Peach' ? SPR.peach : SPR.toad, Math.round(lvNpc.x), FLOOR_Y - 32);
  if (lvAxe && !lvAxe.gone) ctx.drawImage(SPR.axe, lvAxe.x, lvAxe.y);
  if (state === 'pipe') drawPlayer();      // Mario slides behind the pipe
  // piranha plants & items sit behind the tiles
  for (i = 0; i < enemies.length; i++) {
    var e = enemies[i];
    if (e.alive && e.t === 'Piranha' && e.wake) { rect('#00a800', Math.round(e.x + e.w / 2 - 4), Math.round(e.y + 28), 8, 24); drawEnemy(e); }
  }
  for (i = 0; i < items.length; i++) {
    var it = items[i], img = it.t === 'Mushroom' ? SPR.mushroom : it.t === 'OneUp' ? SPR.oneup : it.t === 'Flower' ? SPR.flower[(frame >> 2) & 1] : SPR.star[(frame >> 1) & 1];
    if (it.x - cam > -40 && it.x - cam < VW + 40) ctx.drawImage(img, Math.round(it.x - 2), Math.round(it.y - 4));
  }
  var t0 = Math.max(0, Math.floor(cam / T)), t1 = Math.min(COLS - 1, t0 + 11);
  var r0 = Math.max(0, Math.floor(camY / T)), r1 = Math.min(ROWS - 1, r0 + 8);
  // lava
  if (theme === 'castle' && !A.uw) {
    for (var lx = t0; lx <= t1; lx++) for (var lr = ROWS - 2; lr < ROWS; lr++) if (r1 >= lr && !grid[lr][lx]) ctx.drawImage(SPR.lava[(frame >> 3) & 1], lx * T, lr * T);
  }
  for (var ty = r0; ty <= r1; ty++) for (var tx = t0; tx <= t1; tx++) {
    var t = grid[ty][tx]; if (!t || t === 9) continue;
    var s = tileSprite(t, tx, ty); if (!s) continue;
    var oy = 0;
    for (var b = 0; b < bumps.length; b++) if (bumps[b].tx === tx && bumps[b].ty === ty) oy = -Math.round(Math.sin(bumps[b].t / 8 * Math.PI) * 10);
    ctx.drawImage(s, tx * T, ty * T + oy);
  }
  // vines
  for (i = 0; i < vines.length; i++) {
    var vn = vines[i];
    rect('#00a800', vn.x - 2, vn.top, 6, vn.bot - vn.top); rect('#58d854', vn.x, vn.top, 2, vn.bot - vn.top);
    for (var vy = vn.top + 6; vy < vn.bot - 8; vy += 24) { rect('#00a800', vn.x - 12, vy, 12, 6); rect('#00a800', vn.x + 4, vy + 12, 12, 6); }
  }
  // coins
  var cf = [0, 1, 2, 1][Math.floor(frame / 2) % 4];
  coinsList.forEach(function (k) {
    if (k.got || k.x - cam < -20 || k.x - cam > VW) return;
    ctx.drawImage(SPR.coin[cf], k.x, k.y);
  });
  // lifts, scales
  for (i = 0; i < scales.length; i++) {
    var sc = scales[i], rc = '#f8d8a8';
    rect(rc, sc.x, sc.y, sc.bt, 2);
    rect(rc, sc.L.x + sc.L.w / 2 - 1, sc.y, 2, sc.L.y - sc.y); rect(rc, sc.R.x + sc.R.w / 2 - 1, sc.y, 2, sc.R.y - sc.y);
    rect('#000', sc.x - 4, sc.y - 4, 8, 8); rect('#000', sc.x + sc.bt - 4, sc.y - 4, 8, 8);
  }
  for (i = 0; i < plats.length; i++) {
    var q = plats[i];
    if (q.x - cam > VW + 20 || q.x + q.w - cam < -20) continue;
    ctx.drawImage(platSprite(q.w), Math.round(q.x), Math.round(q.y));
  }
  // enemies (everything but the piranhas)
  for (i = 0; i < enemies.length; i++) { var en = enemies[i]; if (en.alive && en.t !== 'Piranha' && (en.wake || en.t === 'Yoshi')) drawEnemy(en); }
  for (i = 0; i < projectiles.length; i++) {
    var pr = projectiles[i];
    if (pr.t === 'Fireball') ctx.drawImage(SPR.fireball[(frame >> 1) & 3], Math.round(pr.x - 2), Math.round(pr.y - 2));
    else if (pr.t === 'Hammer') ctx.drawImage(SPR.hammer[(pr.rot >> 1) & 3], Math.round(pr.x), Math.round(pr.y));
    else ctx.drawImage(SPR.bowserFire[pr.vx < 0 ? 0 : 1], Math.round(pr.x - 4), Math.round(pr.y - 2));
  }
  for (i = 0; i < fbars.length; i++) {
    var fb = fbars[i]; if (Math.abs(fb.cx - cam - 160) > 260) continue;
    var bl = fbarBalls(fb);
    for (var j = 1; j < bl.length; j++) ctx.drawImage(SPR.fbar, Math.round(bl[j][0] - 8), Math.round(bl[j][1] - 8));
  }
  fx.forEach(function (q2) {
    var qx = Math.round(q2.x), qy = Math.round(q2.y);
    if (q2.type === 'coin') ctx.drawImage(SPR.coin[cf], qx, qy);
    else if (q2.type === 'puff') { var ps = 3 + (q2.life >> 1); rect('#ffffff', qx, qy, ps, ps); rect('#c8d8f8', qx + 1, qy + 1, ps - 2, ps - 2); }
    else if (q2.type === 'spark') { rect(q2.c || '#fff', qx - 2, qy, 6, 2); rect(q2.c || '#fff', qx, qy - 2, 2, 6); }
    else if (q2.type === 'txt') drawText(q2.text, qx, qy, 12, '#ffffff');
    else { rect('#000', qx, qy, 16, 16); rect('#c84c0c', qx + 2, qy + 2, 12, 12); }
  });
  if (state !== 'pipe') drawPlayer();
  pipeArrow();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // HUD
  drawText('MARIO', 10, 4, 14);
  drawText(String(score).padStart(6, '0'), 10, 20, 14);
  drawText('COINS', 112, 4, 14);
  drawText('x' + String(coins).padStart(2, '0'), 112, 20, 14, '#fcd020');
  drawText('WORLD', 196, 4, 14);
  drawText(lvName, 196, 20, 14);
  drawText('LIVES', 262, 4, 14);
  drawText('x' + lives, 262, 20, 14);
  if (hintTimer > 0 && state === 'play') {
    hintTimer--;
    rect('rgba(0,0,0,0.6)', 0, 40, VW, 22);
    drawText(hintText, 160, 44, 12, '#00ff00', 'center');
  }
  if (npcText) {
    rect('rgba(0,0,0,0.55)', 0, 60, VW, 84);
    if (lvNpc && lvNpc.type === 'Peach') { drawText('THANK YOU MARIO!', 160, 66, 16, '#fff', 'center'); drawText('YOUR QUEST IS OVER.', 160, 92, 14, '#fcd020', 'center'); drawText('YOU SAVED THE PRINCESS!', 160, 114, 14, '#fff', 'center'); }
    else { drawText('THANK YOU MARIO!', 160, 66, 16, '#fff', 'center'); drawText('BUT OUR PRINCESS IS IN', 160, 92, 14, '#fcd020', 'center'); drawText('ANOTHER CASTLE!', 160, 112, 14, '#fcd020', 'center'); }
  }
}

function pipeArrow() {
  if (state !== 'play') return;
  var idx = pipeUnder();
  if (idx < 0 || Math.floor(frame / 4) % 2) return;
  var cx = Math.round((pipes[idx].tx + 1) * T), y = Math.round(p.y - 24);
  rect('#fcfc00', cx - 12, y, 24, 6); rect('#fcfc00', cx - 8, y + 6, 16, 6);
  rect('#fcfc00', cx - 4, y + 12, 8, 6); rect('#000', cx - 2, y + 18, 4, 2);
}

function drawTitle() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  rect('#5c94fc', 0, 0, VW, VH);
  ctx.drawImage(SPR.cloud, 20, 118); ctx.drawImage(SPR.cloud, 236, 128);
  ctx.drawImage(SPR.hillBig, -6, 176 - SPR.hillBig.height);
  ctx.drawImage(SPR.bush, 190, 176 - SPR.bush.height);
  for (var x = 0; x < VW; x += T) { ctx.drawImage(SPR.ground, x, 176); ctx.drawImage(SPR.ground, x, 208); }
  // logo
  rect('#000', 14, 14, 292, 96); rect('#c84c0c', 18, 18, 284, 88); rect('#fcbc9c', 18, 18, 284, 3);
  drawBigText('SUPER', 160, 22, 30, '#fcd8a8');
  drawBigText('MARIO BROS.', 160, 56, 40, '#fcd8a8');
  // characters
  ctx.drawImage(SPR.mario.stand[0], 48, 144);
  ctx.drawImage(SPR.goomba[Math.floor(frame / 4) % 2], 248, 144);
  if (Math.floor(frame / 8) % 2 === 0) drawText(isRotated ? 'PRESS OK TO START' : 'PRESS ENTER', 160, 134, 16, '#fff', 'center');
  drawText(isRotated ? 'LEFT=JUMP  RIGHT=PIPE' : 'UP=JUMP  DOWN=PIPE', 160, 156, 12, '#fff', 'center');
}

function drawIntro() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  rect('#000', 0, 0, VW, VH);
  drawText(introText, 160, 70, 24, '#fff', 'center');
  ctx.drawImage(SPR.mario.stand[0], 112, 118);
  drawText('x  ' + lives, 160, 126, 22, '#fff');
  if (introSub) drawText(introSub, 160, 170, 13, '#00ff00', 'center');
}

function drawOverlayMsg(l1, l2, size) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, 56, VW, 90);
  drawBigText(l1, 160, 64, size || 32, '#fff');
  drawText(l2, 160, 108, 16, '#fcd020', 'center');
}

function render() {
  if (state === 'title') { drawTitle(); return; }
  if (state === 'intro') { drawIntro(); return; }
  drawWorld();
  if (state === 'over') drawOverlayMsg('GAME OVER', 'SCORE ' + score);
  if (state === 'win') drawOverlayMsg(winMsg || 'COURSE CLEAR!', 'SCORE ' + score, winMsg ? 22 : 32);
}

/* ---------- game start / state machine (original names kept) ---------- */
function newGame() {
  score = 0; coins = 0; lives = 3;
  resetPlayerObj();
  var h = (location.hash || '').replace('#', ''), first = LEVELS[h] ? h : '1-1';
  startLevel(first);
}

function setState(s) {
  state = s; stateTimer = 0;
  var showBtn = (s === 'title' || s === 'over' || s === 'win');
  controlsEl.classList.toggle('hidden', !showBtn);
  startBtn.textContent = s === 'title' ? 'START (OK)' : 'PLAY AGAIN (OK)';
}

function onConfirm() {
  if (state === 'title') newGame();
  else if ((state === 'over' || state === 'win') && stateTimer > 10) setState('title');
}
startBtn.addEventListener('click', onConfirm);

/* ---------- main loop: 20 FPS render, 3 fixed 60 Hz sim steps per frame ---------- */
function loop() {
  frame++;
  step(); step(); step();
  flushLatch();
  if (state === 'play' || state === 'pipe' || state === 'flag' || state === 'axe') { updateCam(); updateCamY(false); }
  render();
  window.requestAnimationFrame(loop);
}

buildSprites();
buildExtraSprites();
resetPlayerObj();
score = 0; coins = 0; lives = 3;
loadLevel('1-1');
cam = 0; camY = ROWS * T - VH;
setState('title');
window.__nm = { // small debug / test hook
  start: function (n) { score = 0; coins = 0; lives = 3; resetPlayerObj(); startLevel(n); },
  get: function () { return { state: state, lvName: lvName, p: p, cam: cam, camY: camY, area: areaIdx, lives: lives, score: score, enemies: enemies.length, cols: COLS }; },
  keys: function (k) { keys = k; }, step: function (n) { for (var i = 0; i < n; i++) step(); updateCam(); updateCamY(false); }, render: render, skip: function () { if (state === 'intro') { state = 'play'; } },
  spawn: function (t, x, bottom) { var e = mkEnt(t, x, bottom, {}); e.wake = true; enemies.push(e); return e; }, ents: function () { return enemies; },
  tp: function (x, y) { p.x = x; p.y = y; p.vy = 0; },
  loadArea: function (i) { loadArea(i, 0); state = 'play'; },
  info: function () { return { flag: lvFlag, axe: lvAxe, npc: lvNpc, dets: dets, pend: secState.pending, areas: lvData.areas.length }; }
};
window.requestAnimationFrame(loop);

