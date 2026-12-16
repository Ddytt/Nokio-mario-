/* Converts the 32 reference (FullScreenMario-format) maps into the compact tile-grid
   format used by the Nokia Mario engine.  Output: src/levels.js
   Usage: node tools/convert-levels.cjs [--dump 1-1]                                   */
const fs = require('fs');
const path = require('path');

global.PlayMarioJas = { PlayMarioJas: { settings: { maps: { library: {} } } } };
for (let w = 1; w <= 8; w++) for (let l = 1; l <= 4; l++) {
  // eslint-disable-next-line no-eval
  eval(fs.readFileSync(path.join(__dirname, 'fsm-maps', w + '-' + l + '.js'), 'utf8'));
}
const LIB = global.PlayMarioJas.PlayMarioJas.settings.maps.library;

const ROWS = 13, GR = 11, FLOOR_PX = GR * 32;          // ground surface at y=352px
const SIZE = { Goomba: [8, 8], Koopa: [8, 12], Beetle: [8, 8], Piranha: [8, 12], Lakitu: [8, 12], HammerBro: [8, 12],
  Blooper: [8, 12], CheepCheep: [8, 8], Podoboo: [7, 8], Brick: [8, 8], Block: [8, 8], Stone: [8, 8], Coin: [5, 7],
  Springboard: [8, 14.5], Cannon: [8, 8], CastleBlock: [8, 8], Platform: [8, 4] };
const PATTERNS = {
  BackRegular: { w: 384, i: [['HillLarge', 0, 0], ['Cloud1', 68, 68], ['Bush3', 92, 0], ['HillSmall', 128, 0], ['Cloud1', 156, 76], ['Bush1', 188, 0], ['Cloud3', 220, 68], ['Cloud2', 292, 76], ['Bush2', 332, 0]] },
  BackCloud: { w: 384, i: [['Cloud2', 28, 64], ['Cloud1', 76, 32], ['Cloud2', 148, 72], ['Cloud1', 228, 0], ['Cloud1', 284, 32], ['Cloud1', 308, 40], ['Cloud1', 372, 0]] },
  BackFence: { w: 384, i: [['PlantSmall', 88, 0], ['PlantLarge', 104, 0], ['Fence', 112, 0, 32], ['Cloud1', 148, 68], ['PlantLarge', 168, 0], ['PlantSmall', 184, 0], ['PlantSmall', 192, 0], ['Cloud1', 220, 76], ['Cloud2', 244, 68], ['Fence', 304, 0, 16], ['PlantSmall', 320, 0], ['Fence', 328, 0], ['PlantLarge', 344, 0], ['Cloud1', 364, 76], ['Cloud2', 388, 68]] },
  BackFenceMin: { w: 384, i: [['PlantLarge', 104, 0], ['Fence', 112, 0, 32], ['Cloud1', 148, 68], ['PlantLarge', 168, 0], ['PlantSmall', 184, 0], ['PlantSmall', 192, 0], ['Cloud1', 220, 76], ['Cloud2', 244, 68], ['Fence', 304, 0, 16], ['PlantSmall', 320, 0], ['Fence', 328, 0], ['Cloud1', 364, 76], ['Cloud2', 388, 68]] },
  BackFenceMin2: { w: 384, i: [['Cloud2', 4, 68], ['PlantSmall', 88, 0], ['PlantLarge', 104, 0], ['Fence', 112, 0], ['Fence', 128, 0, 16], ['Cloud1', 148, 68], ['PlantSmall', 184, 0], ['PlantSmall', 192, 0], ['Cloud1', 220, 76], ['Cloud2', 244, 68], ['Fence', 304, 0, 16], ['PlantSmall', 320, 0], ['Fence', 328, 0], ['PlantLarge', 344, 0], ['Cloud1', 364, 76], ['Cloud2', 388, 68]] },
  BackFenceMin3: { w: 384, i: [['Cloud2', 4, 68], ['PlantSmall', 88, 0], ['PlantLarge', 104, 0], ['Fence', 112, 0, 4], ['Cloud1', 148, 68], ['PlantSmall', 184, 0], ['PlantSmall', 192, 0], ['Cloud1', 220, 76], ['Cloud2', 244, 68], ['Cloud1', 364, 76], ['Cloud2', 388, 68]] }
};
const PAT_H = { HillLarge: 0, HillSmall: 0 };
const KMAP = { HillLarge: 'hillL', HillSmall: 'hillS', Bush1: 'bush1', Bush2: 'bush2', Bush3: 'bush3', Cloud1: 'cloud1', Cloud2: 'cloud2', Cloud3: 'cloud3', Fence: 'fence', PlantSmall: 'plantS', PlantLarge: 'plantL' };

const r1 = n => Math.round(n * 100) / 100;

function build(creation, opts) {
  opts = opts || {};
  const T = new Map();                       // "c,r" -> char
  const A = { e: [], bl: [], co: [], pl: [], fb: [], pipes: [], hp: [], dec: [], tr: [], det: [], sc: [], lava: [], vines: [] };
  let maxC = 0;
  const tile = (c, r, ch) => { if (c < 0 || r < 0 || r >= ROWS) return; T.set(c + ',' + r, ch); if (c + 1 > maxC) maxC = c + 1; };
  const rowOf = y => Math.round(GR - y / 8);
  const rect = (x, y, w, h, ch) => {
    const c0 = Math.round(x / 8), c1 = c0 + Math.max(1, Math.round(w / 8));
    const r0 = rowOf(y), r1_ = h === Infinity || h === 'Infinity' ? ROWS - 1 : r0 + Math.max(1, Math.round(h / 8)) - 1;
    for (let c = c0; c < c1; c++) for (let r = r0; r <= r1_; r++) tile(c, r, ch);
  };
  const ext = (xu) => { const c = Math.ceil(xu / 8); if (c > maxC) maxC = c; };
  const px = u => r1(u * 4);
  const botPx = (y, h) => r1(FLOOR_PX - (y - h) * 4);

  function pipeTiles(x, yTop, hgt, info) {
    const c = Math.round(x / 8), r0 = rowOf(yTop), rows = hgt === Infinity ? ROWS - r0 : Math.round(hgt / 8);
    for (let r = r0; r < r0 + rows && r < ROWS; r++) { tile(c, r, 'P'); tile(c + 1, r, 'p'); }
    const p = { c, r: r0 };
    if (info) Object.assign(p, info);
    A.pipes.push(p); return p;
  }

  function place(o) {
    if (o.macro) return macro(o);
    const t = o.thing, x = o.x || 0, y = o.y === undefined ? 0 : o.y;
    const n = o.xnum || 1;
    switch (t) {
      case 'Block': case 'Brick': {
        for (let i = 0; i < n; i++) {
          const c = Math.round((x + 8 * i) / 8), r = rowOf(y);
          const hidden = !!o.hidden;
          tile(c, r, t === 'Brick' ? 'B' : (hidden ? 'I' : 'Q'));
          let ct = o.contents;
          if (Array.isArray(ct)) { A.vines.push({ c, r, loc: ct[1].transport, ent: ct[1].entrance }); ct = 'V'; }
          else if (ct === 'Mushroom') ct = 'M'; else if (ct === 'Mushroom1Up') ct = 'L';
          else if (ct === 'Star') ct = 'S'; else if (ct === 'Coin') ct = 'C';
          else ct = (t === 'Block') ? 'C' : '';
          if (ct) A.bl.push([c, r, ct]);
        }
        return;
      }
      case 'Stone': rect(x, y, o.width || 8, o.height || 8, 'H'); return;
      case 'Coin': A.co.push([r1(x * 4 + 2), r1(FLOOR_PX - y * 4)]); ext(x + 8); return;
      case 'Goomba': case 'Beetle': case 'Blooper': case 'Podoboo': case 'HammerBro': case 'Lakitu': case 'CheepCheep': {
        const s = SIZE[t];
        const e = [t, px(x), botPx(y, s[1])];
        if (t === 'CheepCheep' && o.smart) e.push({ smart: 1 });
        A.e.push(e); ext(x + 8); return;
      }
      case 'Koopa': {
        const o2 = {};
        ['smart', 'jumping', 'floating', 'flying'].forEach(k => { if (o[k]) o2[k] = 1; });
        if (o.begin !== undefined) { o2.b = o.begin; o2.en = o.end; }
        A.e.push(['Koopa', px(x), botPx(y, 12), o2]); ext(x + 8); return;
      }
      case 'Springboard': A.e.push(['Spring', px(x), botPx(y, 14.5)]); ext(x + 8); return;
      case 'Cannon': {
        const h = Math.round((o.height || 8) / 8), c = Math.round(x / 8), r0 = rowOf(y);
        for (let i = 0; i < h; i++) tile(c, r0 + i, i === 0 ? (o.nofire ? 'N' : 'C') : 'c');
        return;
      }
      case 'CastleBlock': {
        const c = Math.round(x / 8), r = rowOf(y);
        tile(c, r, 'H');
        if (o.fireballs) A.fb.push([px(x) + 16, FLOOR_PX - y * 4 + 16, o.fireballs, o.speed || 1, o.direction ? -1 : 1]);
        return;
      }
      case 'Platform': {
        const w = o.width || 16, p = { x: px(x), y: r1(FLOOR_PX - y * 4), w: px(w) };
        if (o.sliding) { p.k = 'sx'; p.a = px(o.begin); p.b = px(o.end); }
        else if (o.floating) { p.k = 'sy'; p.a = r1(FLOOR_PX - o.end * 4); p.b = r1(FLOOR_PX - o.begin * 4); }
        else if (o.falling) p.k = 'fall';
        else if (o.transport) p.k = 'tr';
        else p.k = 'st';
        A.pl.push(p); ext(x + w); return;
      }
      case 'PipeHorizontal': {
        const w = o.width || 16, hgt = o.small ? 8 : 16;
        const c = Math.round(x / 8), r0 = rowOf(y);
        for (let i = 0; i < Math.round(w / 8); i++) for (let j = 0; j < Math.round(hgt / 8); j++) tile(c + i, r0 + j, 'h');
        const hp = { c, r: r0, w: Math.round(w / 8), h: Math.round(hgt / 8) };
        if (o.transport !== undefined) hp.loc = o.transport;
        if (o.entrance !== undefined) hp.ent = o.entrance;
        A.hp.push(hp); return;
      }
      case 'PipeVertical': pipeTiles(x, y, o.height || 8); return;
      case 'Coral': A.dec.push({ k: 'coral', x: px(x), y: FLOOR_PX - (y - (o.height || 8)) * 4, h: px(o.height || 8) }); return;
      case 'Fence': A.dec.push({ k: 'fence', x: px(x), y: FLOOR_PX, w: px(o.width || 8) }); return;
      case 'PlantSmall': A.dec.push({ k: 'plantS', x: px(x), y: FLOOR_PX - (y - 8) * 4 }); return;
      case 'PlantLarge': A.dec.push({ k: 'plantL', x: px(x), y: FLOOR_PX - (y - 8) * 4 }); return;
      case 'CastleWall': A.dec.push({ k: 'cwall', x: px(x), y: r1(FLOOR_PX - (y - 8) * 4), w: px(o.width || 8) }); return;
      case 'Cloud1': case 'Cloud2': A.dec.push({ k: KMAP[t], x: px(x), y: FLOOR_PX - y * 4 }); return;
      case 'ScrollEnabler': case 'ScrollBlocker': case 'CustomText': case 'DecorativeBack': case 'DecorativeDot': return;
      default: throw new Error('Unknown thing ' + t);
    }
  }

  function macro(o) {
    const m = o.macro, x = o.x || 0, y = o.y || 0;
    switch (m) {
      case 'Fill': {
        const s = SIZE[o.thing] || [8, 8];
        const xn = o.xnum || 1, yn = o.ynum || 1, xw = o.xwidth || s[0], yh = o.yheight || s[1];
        for (let i = 0; i < xn; i++) for (let j = 0; j < yn; j++) {
          const q = Object.assign({}, o, { x: x + i * xw, y: y + j * yh, macro: undefined, xnum: undefined });
          delete q.macro; delete q.xnum;
          if (o.thing === 'Brick' || o.thing === 'Block') { delete q.xwidth; }
          place(q);
        }
        return;
      }
      case 'Pattern': {
        const P = PATTERNS[o.pattern]; if (!P) throw new Error('pattern ' + o.pattern);
        const rep = o.repeat || 1; let sx = x;
        for (let k = 0; k < rep; k++) { P.i.forEach(it => { A.dec.push({ k: KMAP[it[0]], x: px(sx + it[1]), y: FLOOR_PX - (y + it[2]) * 4, w: it[3] ? px(it[3]) : undefined }); }); sx += P.w; }
        ext(sx); return;
      }
      case 'Floor': {
        const w = o.width || (opts.stretchW || 8);
        rect(x, y, w, Infinity, 'G'); ext(x + w); return;
      }
      case 'Pipe': {
        const h = o.height === undefined ? 16 : o.height;
        const info = {};
        if (o.transport !== undefined) { if (typeof o.transport === 'object') info.map = o.transport.map; else info.loc = o.transport; }
        if (o.entrance !== undefined) info.ent = o.entrance;
        const top = y + h;
        pipeTiles(x, top, h === Infinity ? Infinity : h, info);
        if (o.piranha) A.e.push(['Piranha', px(x + 4), botPx(top + 12, 12) , { pipeTop: r1(FLOOR_PX - top * 4) }]);
        return;
      }
      case 'Ceiling': rect(x, 88, o.width, 8, 'B'); { const n = Math.floor(o.width / 8); for (let i = 0; i < n; i++) tile(Math.round(x / 8) + i, 0, 'B'); } return;
      case 'Tree': case 'Shroom': {
        const w = o.width || 24, ch = m === 'Tree' ? 'T' : 'M';
        rect(x, y, w, 8, ch);
        if (w > 16) {
          if (o.solidTrunk) rect(m === 'Tree' ? x + 8 : x + (w - 8) / 2, y - 8, m === 'Tree' ? w - 16 : 8, Infinity, 'k');
          else A.dec.push({ k: 'trunk', x: px(m === 'Tree' ? x + 8 : x + (w - 8) / 2), y: r1(FLOOR_PX - (y - 8) * 4), w: px(m === 'Tree' ? w - 16 : 8), s: m === 'Tree' ? 0 : 1 });
        }
        return;
      }
      case 'Water': A.lava.push([px(x), px(x + (o.width || 8))]); ext(x + (o.width || 8)); return;
      case 'Bridge': {
        let w = Math.max(o.width || 0, 16), bx = x;
        if (o.begin) { rect(bx, y, 8, Infinity, 'H'); bx += 8; w -= 8; }
        if (o.end) { w -= 8; rect(bx + w, y, 8, Infinity, 'H'); }
        rect(bx, y, w, 8, 'R'); return;
      }
      case 'Scale': {
        const l = o.widthLeft || 24, rr = o.widthRight || 24, d = o.between || 40, dl = o.dropLeft || 24, dr = o.dropRight || 24;
        A.sc.push({ x: px(x), y: r1(FLOOR_PX - y * 4), between: px(d), wl: px(l), wr: px(rr), dl: px(dl), dr: px(dr) });
        ext(x + d + rr); return;
      }
      case 'PlatformGenerator': {
        const dir = o.direction || 1, ys = dir > 0 ? [0, 48] : [8, 56], w = o.width || 16;
        ys.forEach(yy => A.pl.push({ k: 'gen', x: px(x), y: r1(FLOOR_PX - yy * 4), w: px(w), d: dir }));
        ext(x + w); return;
      }
      case 'WarpWorld': {
        const warps = o.warps, base = x, th = o.hasOwnProperty('textHeight') ? o.textHeight : 8;
        const off = warps.length === 1 ? 32 : 0;
        A.dec.push({ k: 'text', x: px(base + 8), y: r1(FLOOR_PX - (th + 56 + 8) * 4), t: 'WELCOME TO WARP WORLD!' });
        warps.forEach((wd, i) => {
          pipeTiles(base + 8 + 32 * i + off, 24, 24, { map: wd + '-1' });
          A.dec.push({ k: 'text', x: px(base + 14 + 32 * i + off), y: r1(FLOOR_PX - (24 + 8 + 4) * 4), t: String(wd) });
        });
        ext(base + 8 + 32 * warps.length + off + 16); return;
      }
      case 'CheepsStart': A.tr.push(['cheepOn', px(x)]); return;
      case 'CheepsStop': A.tr.push(['cheepOff', px(x)]); return;
      case 'BulletBillsStart': A.tr.push(['bulletOn', px(x)]); return;
      case 'BulletBillsStop': A.tr.push(['bulletOff', px(x)]); return;
      case 'LakituStop': A.tr.push(['lakOff', px(x)]); return;
      case 'CastleSmall': A.dec.push({ k: 'castle', x: px(x), y: r1(FLOOR_PX - y * 4), L: 0 }); ext(x + 40); return;
      case 'CastleLarge': A.dec.push({ k: 'castle', x: px(x), y: r1(FLOOR_PX - y * 4), L: 1, walls: o.walls === undefined ? 2 : o.walls }); ext(x + 56); return;
      case 'StartInsideCastle': {
        const w = (o.width || 0) - 40;
        rect(x, y + 48, 24, Infinity, 'H'); rect(x + 24, y + 40, 8, Infinity, 'H'); rect(x + 32, y + 32, 8, Infinity, 'H');
        if (w > 0) rect(x + 40, y + 24, w, Infinity, 'G');
        ext(x + (o.width || 0)); return;
      }
      case 'EndOutsideCastle': {
        const fx = x, p = y;
        rect(fx, p + 8, 8, 8, 'H');
        A.flag = { x: px(fx), top: r1(FLOOR_PX - (p + 80) * 4), base: r1(FLOOR_PX - (p + 8) * 4) };
        const dist = o.castleDistance || (o.large ? 24 : 32);
        const cx = fx + dist;
        if (o.large) {
          A.dec.push({ k: 'castle', x: px(cx), y: r1(FLOOR_PX - p * 4), L: 1, walls: o.walls || 8 });
          A.flag.door = px(cx + 16 + 16 + 4);
        } else {
          A.dec.push({ k: 'castle', x: px(cx), y: r1(FLOOR_PX - p * 4), L: 0 });
          A.flag.door = px(cx + 20);
        }
        A.flag.next = o.transport && o.transport.map;
        ext(cx + (o.large ? 56 + 8 * (o.walls || 8) : 40)); return;
      }
      case 'EndInsideCastle': {
        const p = x, s = y;
        rect(p, s + 88, 256, 8, 'H');
        A.lava.push([px(p), px(p + 104)]);
        rect(p, s + 24, 104, 8, 'R');
        A.bowser = { x: px(p + 69), bottom: r1(FLOOR_PX - (s + 24) * 4), spawn: o.spawnType || 'Goomba', throwing: !!o.throwing, hard: !!o.hard, bridgeC: Math.round(p / 8), bridgeN: 13, bridgeR: rowOf(s + 24) };
        A.axe = { x: px(p + 104), y: r1(FLOOR_PX - (s + 40) * 4) };
        A.dec.push({ k: 'chain', x: px(p + 96), y: r1(FLOOR_PX - (s + 32) * 4) });
        rect(p + 104, s, 152, Infinity, 'G');
        rect(p + 104, s + 32, 24, 32, 'H'); rect(p + 112, s + 80, 16, 24, 'H');
        A.npc = { x: px(p + 200), type: o.npc || 'Toad', trig: px(p + 180), next: o.transport && o.transport.map };
        A.lockX = px(p + 112 - 0);
        ext(p + 256); return;
      }
      case 'Section': A.tr.push(['sec', px(x), o.section || 0]); return;
      case 'SectionPass': A.det.push({ t: 'pass', x: px(x), y: r1(FLOOR_PX - y * 4), w: px(o.width || 8), h: px(o.height || 8) }); return;
      case 'SectionFail': A.det.push({ t: 'fail', x: px(x), y: r1(FLOOR_PX - y * 4), w: px(o.width || 8), h: px(o.height || 8) }); return;
      case 'SectionDecider': A.decider = { x: px(x), pass: o.pass || 0, fail: o.fail || 0 }; ext(x + 8); return;
      default: throw new Error('Unknown macro ' + m);
    }
  }

  creation.forEach(place);
  // output grid
  const W = maxC + (opts.noPad ? 0 : 0);
  const rows = [];
  for (let r = 0; r < ROWS; r++) { let s = ''; for (let c = 0; c < W; c++) s += T.get(c + ',' + r) || '.'; rows.push(s); }
  A.w = W; A.g = rows;
  return A;
}

function buildMap(name) {
  const M = LIB[name];
  const out = { areas: [], locs: [] };
  M.areas.forEach(a => {
    const A = build(a.creation);
    A.s = a.setting;
    if (a.underwater) A.uw = 1;
    if (a.exit !== undefined) A.exit = a.exit;
    if (a.sections) {
      A.secs = a.sections.map(s => {
        const o = {};
        ['before', 'stretch', 'after'].forEach(part => {
          if (!s[part]) return;
          const ch = build(s[part].creation, { stretchW: part === 'stretch' ? 128 : undefined });
          const wU = part === 'stretch' ? 128 : s[part].width;
          ch.cw = Math.round(wU / 8); if (ch.w < ch.cw) { ch.g = ch.g.map(r => r + '.'.repeat(ch.cw - ch.w)); ch.w = ch.cw; }
          o[part] = ch;
        });
        return o;
      });
    }
    out.areas.push(A);
  });
  M.locations.forEach(l => out.locs.push({ area: l.area || 0, entry: l.entry || 'Plain', xloc: l.xloc }));
  return out;
}

function addYoshi(map, name) {
  const [w, l] = name.split('-').map(Number);
  const A = map.areas[0];
  if (!(/Overworld|Sky/.test(A.s)) || /Castle|Underwater/.test(A.s)) return;
  if (l === 4 || l === 2 && !(w === 1 || w === 4)) { /* only plain overworld levels */ }
  if (l === 4 || l === 2) return;
  const g = A.g;
  const groundRow = g[GR];
  for (let c = (name === '1-1' ? 8 : 12); c < A.w - 12; c++) {
    let ok = true;
    for (let k = 0; k < 7 && ok; k++) {
      if (groundRow[c + k] !== 'G') ok = false;
      for (let r = 5; r <= 10 && ok; r++) if (g[r][c + k] !== '.') ok = false;
    }
    if (!ok) continue;
    const x0 = c * 32 - 64, x1 = (c + 7) * 32 + 64;
    if (A.e.some(e => e[1] > x0 && e[1] < x1)) continue;
    if (A.pl.some(p => p.x + p.w > x0 && p.x < x1)) continue;
    A.yoshi = [c * 32 + 96, FLOOR_PX];
    return;
  }
}

const result = {};
Object.keys(LIB).forEach(name => {
  const m = buildMap(name);
  addYoshi(m, name);
  result[name] = m;
});

if (process.argv[2] === '--dump') {
  const m = result[process.argv[3]];
  m.areas.forEach((A, i) => {
    console.log('AREA', i, A.s, 'w=' + A.w, 'exit=' + A.exit, 'yoshi=' + JSON.stringify(A.yoshi));
    A.g.forEach((r, ri) => console.log(String(ri).padStart(2) + ' ' + r));
    console.log(JSON.stringify({ e: A.e.length, co: A.co.length, bl: A.bl.length, pl: A.pl, fb: A.fb.length, pipes: A.pipes, hp: A.hp, tr: A.tr, flag: A.flag, bowser: A.bowser, vines: A.vines }));
  });
  console.log(JSON.stringify(m.locs));
} else {
  const outPath = path.join(__dirname, '..', 'src', 'levels.js');
  fs.writeFileSync(outPath, '// Generated by tools/convert-levels.cjs - do not edit by hand.\nexport default ' + JSON.stringify(result) + ';\n');
  let tot = 0; Object.keys(result).forEach(k => { tot += result[k].areas.length; });
  console.log('Wrote', outPath, fs.statSync(outPath).size, 'bytes;', Object.keys(result).length, 'levels,', tot, 'areas');
}
