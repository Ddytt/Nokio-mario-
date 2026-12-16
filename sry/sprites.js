/* Sprites.  The first half (mkCanvas .. buildSprites) is the ORIGINAL Nokia-Mario sprite code, unchanged.
   buildExtraSprites() adds the art needed for the 32 levels, the new enemies, power-ups and Yoshi. */

export var SPR = {};     // sprites

export function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingEnabled = false; return c; }
export function bitmap(rows, pal, scale, cols) {
  cols = cols || 16;
  var c = mkCanvas(cols * scale, rows.length * scale), g = c.getContext('2d');
  for (var y = 0; y < rows.length; y++) {
    var row = (rows[y] + '................................').slice(0, cols);
    for (var x = 0; x < cols; x++) {
      var ch = row.charAt(x);
      if (ch !== '.' && pal[ch]) { g.fillStyle = pal[ch]; g.fillRect(x * scale, y * scale, scale, scale); }
    }
  }
  return c;
}
export function flipH(src) {
  var c = mkCanvas(src.width, src.height), g = c.getContext('2d');
  g.translate(src.width, 0); g.scale(-1, 1); g.drawImage(src, 0, 0); return c;
}
export function tileCanvas(fn) {
  var c = mkCanvas(32, 32), g = c.getContext('2d');
  function r(col, x, y, w, h) { g.fillStyle = col; g.fillRect(x * 2, y * 2, w * 2, h * 2); }
  fn(r); return c;
}

var MP = { r: '#d82800', s: '#fcb070', n: '#6c3800', u: '#2038ec' };
var MARIO_ROWS = {
  stand: [
    "....rrrrr.......","...rrrrrrrrr....","...nnnssnss.....","..nsnsssnsss....",
    "..nsnnsssnsss...","..nnssssnnnn....","....sssssss.....","...rrrurrr......",
    "..rrrrurrurrr...",".rrrrruuuurrrr..",".ssruuuuuurss...",".sssuuuuuussss..",
    ".ssuuuuuuuuss...","...uuu..uuu.....","..nnn....nnn....",".nnnn....nnnn..."],
  walk1: [
    "....rrrrr.......","...rrrrrrrrr....","...nnnssnss.....","..nsnsssnsss....",
    "..nsnnsssnsss...","..nnssssnnnn....","....sssssss.....","...rrrurrr......",
    "..rrrrurrurrr...",".rrrrruuuurrrr..",".ssruuuuuurss...",".sssuuuuuussss..",
    ".ssuuuuuuuuss...","..uuuuuuuu......",".nnnuuuuuunn....",".nnn......nnn..."],
  walk2: [
    "....rrrrr.......","...rrrrrrrrr....","...nnnssnss.....","..nsnsssnsss....",
    "..nsnnsssnsss...","..nnssssnnnn....","....sssssss.....","...rrrurrr......",
    "..rrrrurrurrr...",".rrrrruuuurrrr..",".ssruuuuuurss...",".sssuuuuuussss..",
    ".ssuuuuuuuuss...","...uuu..uuu.....","..nnn.....nn....","..nnn....nnn...."],
  jump: [
    "....rrrrr.......","...rrrrrrrrr....","...nnnssnss.....","..nsnsssnsss....",
    "..nsnnsssnsss...","..nnssssnnnn....","....sssssss.....","..ssrrurrrr.ss..",
    ".sssrrurrurrsss.","..ssrruuuurrss..","....rruuuurr....","...uuuuuuuuu....",
    "..uuuuuuuuuuu...",".nnuuu...uuunn..",".nnn.......nnn..","................"],
  dead: [
    "......rrrr......","....rrrrrrrr....","...nnnsssnss....","..nsnsssnsss....",
    "ss.nssssssss.ss.","sss.ssnnnss.sss.","sss..sssss..sss.",".ss.rrurrr.ss...",
    "...rrrurrurrr...","..rrrruuuurrr...","..rrruuuuurrr...","..rruuuuuuurr...",
    "...uuuuuuuuu....","..nnn.....nnn...",".nnnn.....nnnn..","................"]
};
var GP = { b: '#c05818', k: '#000000', w: '#ffffff', t: '#f8c898' };
var GOOMBA_ROWS = {
  walk: [
    "......bbbb......","....bbbbbbbb....","...bbbbbbbbbb...","..bbbbbbbbbbbb..",
    ".bbbkkbbbbkkbbb.",".bbwwkkbbkkwwbb.","bbbwwwkbbkwwwbbb","bbbwwkkbbkkwwbbb",
    "bbbbbbbbbbbbbbbb",".bbbbbbbbbbbbbb.","....ttttttt.....","....ttttttt.....",
    "...ttttttttt....","..kkkktttkkkk...",".kkkkkk.kkkkkk..",".kkkkk...kkkkk.."],
  squish: [
    "................","................","................","................",
    "................","................","................","................",
    "................","................","...bbbbbbbbbb...",".bbbkkbbbbkkbbb.",
    "bbbbbbbbbbbbbbbb",".tttttttttttttt.","kkkkkkk..kkkkkkk","................"]
};

export function buildSprites() {
  SPR.mario = {};
  for (var k in MARIO_ROWS) { var a = bitmap(MARIO_ROWS[k], MP, 2); SPR.mario[k] = [a, flipH(a)]; }
  var g1 = bitmap(GOOMBA_ROWS.walk, GP, 2);
  SPR.goomba = [g1, flipH(g1)];
  SPR.squish = bitmap(GOOMBA_ROWS.squish, GP, 2);

  var K = '#000', O = '#c84c0c', L = '#fcbc9c', D = '#7c2800';
  SPR.ground = tileCanvas(function (r) {
    r(O,0,0,16,16); r(L,0,0,15,1); r(L,0,8,15,1);
    r(K,0,7,16,1); r(K,0,15,16,1); r(K,7,0,1,7); r(K,15,0,1,7); r(K,3,8,1,7); r(K,11,8,1,7);
  });
  SPR.brick = tileCanvas(function (r) {
    r(O,0,0,16,16); r(L,0,0,16,1); r(L,0,4,16,1); r(L,0,8,16,1); r(L,0,12,16,1);
    r(K,0,3,16,1); r(K,0,7,16,1); r(K,0,11,16,1); r(K,0,15,16,1);
    r(K,7,0,1,3); r(K,15,0,1,3); r(K,3,4,1,3); r(K,11,4,1,3);
    r(K,7,8,1,3); r(K,15,8,1,3); r(K,3,12,1,3); r(K,11,12,1,3);
  });
  var QM = ["..kkkk..", ".kk..kk.", ".kk..kk.", "....kk..", "...kk...", "...kk...", "........", "...kk..."];
  function qblock(body) {
    return tileCanvas(function (r) {
      r('#a04800',0,0,16,16); r(body,1,1,14,14);
      r('#a04800',2,2,1,1); r('#a04800',13,2,1,1); r('#a04800',2,13,1,1); r('#a04800',13,13,1,1);
      for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
        if (QM[y].charAt(x) === 'k') { r('#7c3c00', 4 + x + 1, 4 + y + 1, 1, 1); }
      }
      for (var y2 = 0; y2 < 8; y2++) for (var x2 = 0; x2 < 8; x2++) {
        if (QM[y2].charAt(x2) === 'k') { r('#fff4b8', 4 + x2, 4 + y2, 1, 1); }
      }
    });
  }
  SPR.q = [qblock('#f8b800'), qblock('#d89000')];
  SPR.used = tileCanvas(function (r) {
    r('#503000',0,0,16,16); r('#a8681c',1,1,14,14);
    r('#503000',2,2,1,1); r('#503000',13,2,1,1); r('#503000',2,13,1,1); r('#503000',13,13,1,1);
  });
  SPR.hard = tileCanvas(function (r) {
    r(K,0,0,16,16); r(O,1,1,14,14); r(L,1,1,13,1); r(L,1,1,1,13);
    r(D,14,2,1,13); r(D,2,14,13,1); r('#e07830',3,3,10,10); r(L,3,3,9,1); r(D,3,12,10,1);
  });
  SPR.castle = SPR.brick;
  var G = '#00a800', GL = '#b0f8b0', GD = '#005800';
  SPR.pipe = {
    capL: tileCanvas(function (r) { r(K,0,0,16,16); r(G,1,1,15,14); r(GL,3,1,3,14); r(GL,7,1,1,14); r(GD,12,1,4,14); }),
    capR: tileCanvas(function (r) { r(K,0,0,16,16); r(G,0,1,15,14); r(GL,2,1,2,14); r(GD,8,1,6,14); }),
    bodyL: tileCanvas(function (r) { r(K,2,0,1,16); r(G,3,0,13,16); r(GL,5,0,3,16); r(GL,9,0,1,16); r(GD,13,0,3,16); }),
    bodyR: tileCanvas(function (r) { r(G,0,0,13,16); r(GL,2,0,2,16); r(GD,7,0,6,16); r(K,13,0,1,16); })
  };
  SPR.coin = [8, 5, 2].map(function (w) {
    var c = mkCanvas(16, 28), g = c.getContext('2d'), x = (16 - w * 2) / 2;
    g.fillStyle = '#c87800'; g.fillRect(x, 0, w * 2, 28);
    g.fillStyle = '#f8b800'; g.fillRect(x + 2, 2, Math.max(2, w * 2 - 4), 24);
    if (w > 4) { g.fillStyle = '#fcfc90'; g.fillRect(x + 2, 2, 2, 24); g.fillStyle = '#c87800'; g.fillRect(x + 7, 6, 2, 16); }
    return c;
  });
  var CL = [
    "........wwwww...........",".......wwwwwww..wwww....","..wwwwwwwwwwwwwwwwwwww..",
    ".wwwwwwwwwwwwwwwwwwwwww.","wwwwwwwwwwwwwwwwwwwwwwww","wwwwwwwwwwwwwwwwwwwwwwww",
    ".cccccccccccccccccccccc.","..cccccccccccccccccccc.."];
  SPR.cloud = bitmap(CL, { w: '#ffffff', c: '#a8e0f8' }, 3, 24);
  function mound(widths, rowH, fill, eyes) {
    var mx = widths[widths.length - 1], c = mkCanvas(mx * 2, widths.length * rowH * 2), g = c.getContext('2d');
    for (var i = 0; i < widths.length; i++) {
      var w = widths[i], x0 = (mx - w) / 2, y0 = i * rowH;
      g.fillStyle = '#000'; g.fillRect(x0 * 2, y0 * 2, w * 2, rowH * 2);
      g.fillStyle = fill; g.fillRect((x0 + 1) * 2, (y0 + (i === 0 ? 1 : 0)) * 2, (w - 2) * 2, (rowH - (i === 0 ? 1 : 0)) * 2);
    }
    if (eyes) {
      g.fillStyle = '#005800';
      eyes.forEach(function (e) { g.fillRect(e[0] * 2, e[1] * 2, 4, 12); });
    }
    return c;
  }
  SPR.hillBig = mound([8,12,16,20,24,28,32,36,40,44,48], 3, '#00a800', [[20, 14], [28, 14]]);
  SPR.hillSmall = mound([8,14,20,26,32], 3, '#00a800', [[13, 5], [19, 5]]);
  SPR.bush = mound([8,16,24,28,28], 2, '#58d854', null);
}

/* ======================================================================================
   NEW ART (levels 1-1 .. 8-4, new enemies, power-ups, Yoshi)
   ====================================================================================== */
function mk(rows, pal, scale, cols) { var a = bitmap(rows, pal, scale || 2, cols || 16); return [a, flipH(a)]; }   // [left-facing, right-facing]
function faceRight(rows, pal, scale, cols) { var a = bitmap(rows, pal, scale || 2, cols || 16); return [flipH(a), a]; } // art drawn facing right: [left, right]

function tileSet(O, L, D, hardBody) {
  var K = '#000', S = {};
  S.ground = tileCanvas(function (r) {
    r(O,0,0,16,16); r(L,0,0,15,1); r(L,0,8,15,1);
    r(K,0,7,16,1); r(K,0,15,16,1); r(K,7,0,1,7); r(K,15,0,1,7); r(K,3,8,1,7); r(K,11,8,1,7);
  });
  S.brick = tileCanvas(function (r) {
    r(O,0,0,16,16); r(L,0,0,16,1); r(L,0,4,16,1); r(L,0,8,16,1); r(L,0,12,16,1);
    r(K,0,3,16,1); r(K,0,7,16,1); r(K,0,11,16,1); r(K,0,15,16,1);
    r(K,7,0,1,3); r(K,15,0,1,3); r(K,3,4,1,3); r(K,11,4,1,3);
    r(K,7,8,1,3); r(K,15,8,1,3); r(K,3,12,1,3); r(K,11,12,1,3);
  });
  S.hard = tileCanvas(function (r) {
    r(K,0,0,16,16); r(O,1,1,14,14); r(L,1,1,13,1); r(L,1,1,1,13);
    r(D,14,2,1,13); r(D,2,14,13,1); r(hardBody,3,3,10,10); r(L,3,3,9,1); r(D,3,12,10,1);
  });
  return S;
}

export function buildExtraSprites() {
  var K = '#000';
  /* ---- tile sets by theme ---- */
  SPR.sets = {
    over: { ground: SPR.ground, brick: SPR.brick, hard: SPR.hard },
    under: tileSet('#0070e8', '#7cc4fc', '#002878', '#0058c8'),
    castle: tileSet('#8c8c8c', '#d0d0d0', '#404040', '#6c6c6c')
  };
  SPR.sets.snow = SPR.sets.over;
  /* used / hidden-revealed block for castle & underground stay the same */
  var GG = '#00a800', GL2 = '#b0f8b0', GD2 = '#005800';
  /* tree and mushroom tops */
  function tops(body, edge, hi, spots) {
    var res = {};
    ['L', 'M', 'R'].forEach(function (p) {
      res[p] = tileCanvas(function (r) {
        r(K, 0, 0, 16, 9); r(body, 0, 1, 16, 7);
        if (p === 'L') { r(K, 0, 0, 1, 9); r(K, 0, 0, 2, 2); r(K, 0, 7, 2, 2); r(body, 1, 2, 1, 5); }
        if (p === 'R') { r(K, 15, 0, 1, 9); r(K, 14, 0, 2, 2); r(K, 14, 7, 2, 2); r(body, 14, 2, 1, 5); }
        r(hi, 2, 2, 12, 1);
        if (spots) { r(spots, 3, 3, 3, 3); r(spots, 10, 3, 3, 3); }
        else { r(edge, 0, 7, 16, 1); }
        r(K, 0, 8, 16, 1);
      });
    });
    return res;
  }
  SPR.tree = tops('#58d854', '#00a800', '#b0f8b0', null);
  SPR.shroom = tops('#e83818', '#a00000', '#fc9c80', '#fcfcfc');
  SPR.trunkTree = tileCanvas(function (r) { r('#c84c0c', 0, 0, 16, 16); r('#000', 0, 0, 1, 16); r('#000', 15, 0, 1, 16); r('#7c2800', 8, 0, 3, 16); });
  SPR.trunkShroom = tileCanvas(function (r) { r('#fcbc9c', 3, 0, 10, 16); r('#000', 2, 0, 1, 16); r('#000', 13, 0, 1, 16); r('#c87850', 9, 0, 3, 16); });
  SPR.bridge = tileCanvas(function (r) { r('#000', 0, 0, 16, 7); r('#c84c0c', 0, 1, 16, 5); r('#fcbc9c', 0, 1, 16, 1); r('#7c2800', 2, 3, 12, 1); r('#000', 0, 7, 16, 1); r('#fcfcfc', 6, 0, 2, 1); });
  SPR.cannonTop = tileCanvas(function (r) {
    r('#000', 0, 0, 16, 16); r('#505050', 1, 2, 14, 13); r('#a8a8a8', 2, 3, 3, 3); r('#282828', 1, 14, 14, 1);
    r('#000', 3, 6, 6, 5); r('#282828', 1, 1, 14, 1); r('#707070', 10, 3, 4, 10);
  });
  SPR.cannonBase = tileCanvas(function (r) { r('#000', 0, 0, 16, 16); r('#505050', 2, 0, 12, 16); r('#707070', 10, 0, 4, 16); r('#a8a8a8', 3, 0, 2, 16); });
  SPR.hidden = SPR.used;
  /* horizontal pipe pieces: cap (mouth, facing left) and body, each with top/bottom rows */
  SPR.hpipe = {
    capT: tileCanvas(function (r) { r(K, 0, 0, 16, 16); r(GG, 1, 1, 14, 15); r(GL2, 1, 3, 14, 2); r(GD2, 1, 12, 14, 4); }),
    capB: tileCanvas(function (r) { r(K, 0, 0, 16, 16); r(GG, 1, 0, 14, 15); r(GL2, 1, 2, 14, 1); r(GD2, 1, 7, 14, 8); }),
    bodyT: tileCanvas(function (r) { r(K, 0, 1, 16, 1); r(GG, 0, 2, 16, 14); r(GL2, 0, 4, 16, 2); r(GD2, 0, 13, 16, 3); }),
    bodyB: tileCanvas(function (r) { r(GG, 0, 0, 16, 14); r(GL2, 0, 2, 16, 1); r(GD2, 0, 6, 16, 8); r(K, 0, 14, 16, 1); })
  };
  /* platforms (lifts) */
  SPR.platform = function (w) {
    var c = mkCanvas(w, 16), g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(0, 0, w, 16);
    g.fillStyle = '#f8b880'; g.fillRect(2, 2, w - 4, 12);
    g.fillStyle = '#c84c0c'; g.fillRect(2, 8, w - 4, 6);
    g.fillStyle = '#fcfcfc'; g.fillRect(2, 2, w - 4, 2);
    for (var x = 8; x < w - 6; x += 16) { g.fillStyle = '#000'; g.fillRect(x, 6, 2, 6); }
    return c;
  };
  SPR.lava = [0, 1].map(function (i) {
    return tileCanvas(function (r) { r('#d82800', 0, 0, 16, 16); r('#fc9838', 0, i ? 2 : 0, 16, 2); r('#fcfc00', 3 + i * 3, 5, 3, 2); r('#fc9838', 9 - i * 3, 10, 4, 2); });
  });

  /* ---- big / fire Mario (16x32) ---- */
  var BIG = {
    stand: [
      "....rrrrr.......","...rrrrrrrrr....","...nnnssnss.....","..nsnsssnsss....","..nsnnsssnsss...","..nnssssnnnn....","....sssssss.....",
      "...rrrurrr......","..rrrrurrurrr...","..rrrrurrurrrr..",".rrrrruuuurrrr..",".sssruuuuuurss..",".sssuuuuuussss..",".sssuuuuuussss..",
      "..ssuuuuuuuss...","...uuuuuuuuu....","...uuuuuuuuuu...","..uuuuuuuuuuuu..","..uuu.uuuu.uuu..","..uuu......uuu..","..uuu......uuu..",
      "..uuu......uuu..",".nnnn......nnnn.","nnnnn......nnnnn","nnnnn......nnnnn","................"],
    walk1: [
      "....rrrrr.......","...rrrrrrrrr....","...nnnssnss.....","..nsnsssnsss....","..nsnnsssnsss...","..nnssssnnnn....","....sssssss.....",
      "...rrrurrr......","..rrrrurrurrr...","..rrrrurrurrrr..",".rrrrruuuurrrr..",".sssruuuuuurss..",".sssuuuuuussss..",".sssuuuuuussss..",
      "..ssuuuuuuuss...","...uuuuuuuuu....","..uuuuuuuuuuu...",".uuuuuuuuuuuuu..",".uuuuu.uuuuuu...","nnuuu...uuuu....","nnn......uuu....",
      "nnn......nnn....","nnn.....nnnn....","........nnnn....","................","................"],
    walk2: [
      "....rrrrr.......","...rrrrrrrrr....","...nnnssnss.....","..nsnsssnsss....","..nsnnsssnsss...","..nnssssnnnn....","....sssssss.....",
      "...rrrurrr......","..rrrrurrurrr...","..rrrrurrurrrr..",".rrrrruuuurrrr..",".sssruuuuuurss..",".sssuuuuuussss..",".sssuuuuuussss..",
      "..ssuuuuuuuss...","...uuuuuuuuu....","...uuuuuuuuu....","....uuuuuuu.....","....uuu.uuu.....","....uuu..uu.....","....nnn..nnn....",
      "...nnnn..nnn....","...nnnn.........","................","................","................"],
    jump: [
      "....rrrrr.......","...rrrrrrrrr....","...nnnssnss.....","..nsnsssnsss....","..nsnnsssnsss...","..nnssssnnnn....","....sssssss.....",
      "..ssrrurrrr.ss..",".sssrrurrurrsss.","sssrrruuuurrrss.","ss.rrruuuurrr.s.","...rruuuuuurr...","...uuuuuuuuuu...","..uuuuuuuuuuuu..",
      "..uuuuu..uuuuu..",".nuuuu....uuuunn","nnnuu......uunnn","nnn..........nnn","................","................","................",
      "................","................","................","................","................"]
  };
  function bigPal(r, u) { return { r: r, s: '#fcb070', n: '#6c3800', u: u }; }
  SPR.big = {}; SPR.fire = {}; SPR.bigStar = [];
  Object.keys(BIG).forEach(function (k) {
    var rows = BIG[k].slice(0, 26);
    while (rows.length < 32) rows.push('................');
    SPR.big[k] = mk(rows, bigPal('#d82800', '#2038ec'), 2);
    SPR.fire[k] = mk(rows, bigPal('#fcfcfc', '#d82800'), 2);
  });
  /* star-power colour cycles (small / big) */
  var starPals = [{ r: '#fcfc00', s: '#fcb070', n: '#000000', u: '#d82800' }, { r: '#00a800', s: '#fcd8a8', n: '#6c3800', u: '#000000' }, { r: '#fcfcfc', s: '#fcb070', n: '#6c3800', u: '#2038ec' }];
  SPR.starSmall = []; SPR.starBig = [];
  starPals.forEach(function (pal) {
    var a = {}, b = {};
    Object.keys(MARIO_ROWS).forEach(function (k) { a[k] = mk(MARIO_ROWS[k], pal, 2); });
    Object.keys(BIG).forEach(function (k) { var rows = BIG[k].slice(0, 26); while (rows.length < 32) rows.push('................'); b[k] = mk(rows, pal, 2); });
    SPR.starSmall.push(a); SPR.starBig.push(b);
  });
  SPR.marioGrow = SPR.mario;

  /* ---- enemies (art faces LEFT; mk returns [left,right]) ---- */
  var KP = { s: '#fcd8a8', g: '#00a800', G: '#58d854', k: '#000', w: '#fff', e: '#d82800' };
  var KOOPA = [
    "....sss.........","...sssss........","..sskssss.......","..ssssss........","..ssssss........",".....sss.gggg...",".....sss.gGGGg..",
    "....ssss.gGgGg..","....sssgGGGGGGg.","....sssgGGgGGGg.","....sss.gGGGGGg.","....sss.gGgGGGg.","....sss..gGGGg..","....ssss.ggggg..",
    "...sssss.ssss...","..ssssss.sssss..","..kkkkk..kkkkk..","................"];
  var KOOPA2 = KOOPA.slice(0, 14).concat(["....sssss.ssss...", "...ssssss.ssss..", "...kkkkk..kkkk..", "................"]);
  SPR.koopa = { g: [mk(KOOPA, KP), mk(KOOPA2, KP)], r: null };
  var KPR = { s: '#fcd8a8', g: '#d82800', G: '#fc9c80', k: '#000', w: '#fff' };
  SPR.koopa.r = [mk(KOOPA, KPR), mk(KOOPA2, KPR)];
  var SHELL = ["................","................","................","................","................","......gggg......","....ggGGGGgg....","...gGGGgGGGGg...",
    "..gGGgGGGgGGGg..","..gGGGGGGGGGGg..","..gGgGGgGGGgGg..","..ggGGGGGGGGgg..","...sggggggggs...","....ssssssss....","................","................"];
  SPR.shell = { g: mk(SHELL, KP), r: mk(SHELL, KPR) };
  SPR.shellFlip = { g: [flipV(SPR.shell.g[0])], r: [flipV(SPR.shell.r[0])] };
  var BP = { g: '#1c1c78', G: '#4c58d8', s: '#fcd8a8', k: '#000', w: '#fff' };
  var BEETLE = ["................","................","................","................","......gggg......","....ggggGGgg....","...ggggGGGGgg...","..ggggggGGGGgg..",
    "..gggggggGGGgg..","..gggggggggggg..",".sskkgggggggggg.",".ssswkggggggggg.","..ssssggggggggg.","..kkkkk.kkkkkk..","..kkkkk..kkkkk..","................"];
  SPR.beetle = { w: [mk(BEETLE, BP), mk(BEETLE.slice(0, 13).concat(["...kkkk.kkkkkk..", "...kkkk..kkkk...", "................"]), BP)], shell: mk(["................","................","................","................","................","......gggg......","....ggggGGgg....","...ggggGGGGgg...","..ggggggGGGGgg..","..gggggggGGGgg..","..gggggggggggg..","..gggggggggggg..","...gggggggggg...","....ssssssss....","................","................"], BP) };
  var PP = { g: '#00a800', G: '#58d854', r: '#d82800', w: '#fff', k: '#000' };
  var PIR = [
    "....rrrrrrrr....","..rrrrrrwrrrrr..",".rrrwwrrrrwwrrr.","rrrwwwrrrrwwwrrr","rrrrwwrrrrwwrrrr","rrrrrrrrrrrrrrrr","rrrrrrrrrrrrrrrr",
    ".rrrrrrrrrrrrrr.","..rrrrrrrrrrrr..","....gggggggg....","......gGGGg.....","......gGGGg.....","......gGGGg.....","......gGGGg.....","......gGGGg.....","......gGGGg....."];
  var PIR2 = [
    "...rrrrrrrrrr...","..rrrwwrrwwrrr..",".rrrrwwwwwwrrrr.","rrrrrrwwwwrrrrrr","rrrrrrrrrrrrrrrr","rrrrrrrrrrrrrrrr","................",
    "................","................","....gggggggg....","......gGGGg.....","......gGGGg.....","......gGGGg.....","......gGGGg.....","......gGGGg.....","......gGGGg....."];
  var piA = bitmap(PIR, PP, 2), piB = bitmap(PIR2, PP, 2);
  SPR.piranha = [piA, piB];
  var SPN = { r: '#d82800', w: '#fcfcfc', k: '#000', s: '#fcd8a8', e: '#fc9c80' };
  var SPINY = ["................","................","....w..w..w.....","...www.ww.www...","...wrwwwwwrw....","..wwwwrwwrwww...","..wrwwwwwwwwrw..",
    "..wwwrwwwwwww...","..wwwwwwwwrw....","...ssssssssss...",".sskksssssssss..",".sssssssssssss..","..ss.kkkkk..ss..","..kkkk....kkkk..","................","................"];
  SPR.spiny = [mk(SPINY, SPN), mk(SPINY.slice(0, 12).concat(["..kkk.kkkkk.kkk.", "..kkk......kkk..", "................", "................"]), SPN)];
  var EGG = ["................","................","....wwwwww......","...wrwwwrwww....","..wwwrwwwrwww...","..wrwwwwwwwrw...","..wwwwrwwwwww...","..wwrwwwwrwww...",
    "..wwwwwwwwwwr...","..wrwwrwwwwww...","...wwwwwwwwww...","....wwwwwww.....","................","................","................","................"];
  SPR.egg = [bitmap(EGG, SPN, 2), flipH(bitmap(EGG, SPN, 2))];
  var LP = { g: '#00a800', s: '#fcd8a8', w: '#fcfcfc', k: '#000', c: '#e0f8f8', d: '#88b8d8', r: '#d82800' };
  var LAK = [
    "....gggggg......","...gggggggg.....","..ggkwwggggg....","..gwkswgggg.....","..ggsssggg......","...ssssss.......","....ssss........",
    "..cccccccccc....",".ccwwcccwwccc...","cccccccccccccc..","cccwwccccwwcccc.","dccccccccccccd..",".dddcccccccddd..","...dddddddddd...","................","................"];
  SPR.lakitu = mk(LAK, LP);
  var HP = { g: '#00a800', G: '#58d854', s: '#fcd8a8', w: '#fff', k: '#000', b: '#fcfcfc' };
  var HBRO = [
    "....gggg........","...GGGGGg.......","..GGGGGGgg......","..gggkgggg......","..ggsssss.......","..ggsskss.......","...ssssss.......","...ssssssg......",
    "....ssgggg......","...gggGGGGg.....","..ggggGGGGGgg...",".gsgggGGGGGgsg..",".ss.ggGGGGg.ss..","...gggggggggg...","...ggggg.gggg...","...ggg...gggg...",
    "..sss.....ssss..","..kkk.....kkkk.."];
  SPR.hammerBro = mk(HBRO, HP);
  var HAM = ["................","................","....kkkk........","...kbbbbk.......","...kbbbbk.......","....kkkk........","....ssk.........","....ssk.........","...ssk..........","...ssk..........","................","................","................","................","................","................"];
  SPR.hammer = [0, 1, 2, 3].map(function (i) { return rot(bitmap(HAM, { k: '#000', b: '#a8a8a8', s: '#c84c0c' }, 2), i); });
  var BL = { w: '#fcfcfc', k: '#000' };
  var BLOOP = [
    "......wwww......","....wwwwwwww....","...wwwwwwwwww...","..wwkkwwwwkkww..","..wwkkwwwwkkww..","..wwwwwwwwwwww..","..wwwwwwwwwwww..",
    "...wwwwwwwwww...","...wwwwwwwwww...","....wwwwwwww....",".....wwwwww.....",".....w.ww.w.....","....w..ww..w....","...w...ww...w..."];
  var BLOOP2 = BLOOP.slice(0, 10).concat([".....wwwwww.....", "....ww.ww.ww....", "....ww.ww.ww....", "....w..ww..w...."]);
  SPR.blooper = [bitmap(BLOOP, BL, 2), bitmap(BLOOP2, BL, 2)];
  var CP = { r: '#d82800', R: '#fc9c80', k: '#000', w: '#fff', g: '#00a800' };
  var CHEEP = [
    "................","................","......rrrr......","....rrrrrrrrr...","...rrrwwkrrrrr..","..rrrrwwkrrrRrr.","..rrrrrrrrrRRrr.","..rrrrrrrrrrrrr.",
    "...rrrrrrrrrrr..","....RRRrrrrrr...","...RRR..rrrr....","..RR...r...r....","................","................","................","................"];
  var CHEEP2 = CHEEP.slice(0, 10).concat(["....RRRrrrrr....", ".....RR.rrrrr...", "................", "................", "................", "................"]);
  SPR.cheep = { r: [mk(CHEEP, CP), mk(CHEEP2, CP)], g: [mk(CHEEP, { r: '#00a800', R: '#b0f8b0', k: '#000', w: '#fff' }), mk(CHEEP2, { r: '#00a800', R: '#b0f8b0', k: '#000', w: '#fff' })] };
  var PB = { r: '#d82800', o: '#fc9838', y: '#fcfc00', k: '#000', w: '#fff' };
  var POD = [
    "......o.........","....o.oo..o.....","...ooorooooo....","..oorrrrrroo....","..orrwwrrrrro...","..orrwkrrwkro...","..orrrrrrrrro...",
    "..orrrrrrrrro...","...orrrrrrro....","....oorrroo.....",".....ooooo......","................","................","................","................","................"];
  SPR.podoboo = [bitmap(POD, PB, 2), flipV(bitmap(POD, PB, 2))];
  var BB = { k: '#000', g: '#505050', w: '#fcfcfc', G: '#a8a8a8' };
  var BULLET = [
    "................","................","....kkkkkk......","...kggggggkk....","..kgggggggggk...",".kgGGgggggggwk..",".kgGggggggwwwk..",".kggggggggwkwk..",
    ".kgggggggggwwk..",".kgGgggggggggk..","..kgggggggggk...","...kggggggkk....","....kkkkkk......","................","................","................"];
  SPR.bullet = mk(BULLET, BB);
  var FB = [0, 1, 2, 3].map(function (i) {
    var c = mkCanvas(16, 16), g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(2, 2, 12, 12); g.fillStyle = '#fc9838'; g.fillRect(3, 3, 10, 10);
    g.fillStyle = '#fcfcfc'; if (i === 0) g.fillRect(4, 4, 4, 4); if (i === 1) g.fillRect(8, 4, 4, 4); if (i === 2) g.fillRect(8, 8, 4, 4); if (i === 3) g.fillRect(4, 8, 4, 4);
    g.fillStyle = '#d82800'; g.fillRect(6, 6, 4, 4);
    return c;
  });
  SPR.fireball = FB;
  SPR.fbar = (function () {
    var c = mkCanvas(16, 16), g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(1, 1, 14, 14); g.fillStyle = '#fc9838'; g.fillRect(2, 2, 12, 12); g.fillStyle = '#fcfc90'; g.fillRect(4, 4, 6, 6); return c;
  })();
  var BF = { r: '#d82800', o: '#fc9838', y: '#fcfc00' };
  SPR.bowserFire = mk(["................", "................", "...........rrr..", "......rrrroooyr.", "..rrrroooooyyyr.", ".rooooyyyyyyyyr.", "..rrrroooooyyyr.", "......rrrroooyr.", "...........rrr..", "................"], BF);

  /* ---- Bowser (24 x 22 art at scale 3) facing LEFT ---- */
  var BW = { g: '#00a800', G: '#58d854', o: '#fc9838', y: '#f8d838', w: '#fff', k: '#000', r: '#d82800', n: '#c84c0c', s: '#fcd8a8' };
  var BOWS = [
    "...r.r.....rrrrrr.......","..rrrrr...rrrrrrrrr.....","..rr.rr..rrrrrrrrrrr....",".oooooo.rrrrrykkyrrr....","ooowkoooooorrrryyrrr....",
    "oooooooooooorrrrrrr.....","owowowwoooooonnnnnn.....",".ooooooooooonnnn........","..ooooyyyyynnnnnn.......","....gyyyyynnnngggg......",
    "..ggyyyyyyngGgGgG..n....","..gGyyyyyynggGgGgGg.n...","..gGyyyyyyyggGgGgGgrn...","..ggyyyyyyygggGgGggn.....","...gyyyyyyyyggggggg.....",
    "....yyyyyyyyyyyy........","....yyyy..yyyyyyyyy.....",".....ss....ssss.........","....sssss..sssss........","....kkkkk..kkkkk........"];
  SPR.bowser = [mk(BOWS, BW, 3, 24), mk(BOWS.slice(0, 15).concat(["....yyyyyyyyyyyy........", "...yyyyy..yyyyyyyy......", "...ssss.....sssss.......", "..sssss....ssssss.......", "..kkkkk....kkkkkk......."]), BW, 3, 24)];

  /* ---- items ---- */
  var IP = { r: '#d82800', w: '#fcfcfc', s: '#fcd8a8', k: '#000', g: '#00a800' };
  var MUSH = ["................","......rrrr......","....rrwwwwrr....","...rwwrrrrwwr...","..rrwwrrrrwwrr..","..rrrrrrrrrrrr..","..rwwrrrrrrwwr..","..wwwrrrrrrwww..",
    "..wwwwrrrrwwww..","..rwwwrrrrwwwr..","...rrrssssrrr...","....ssksskss....",".....ssssss.....","....sssssss.....","................","................"];
  SPR.mushroom = bitmap(MUSH, IP, 2);
  SPR.oneup = bitmap(MUSH, { r: '#00a800', w: '#fcfcfc', s: '#fcd8a8', k: '#000' }, 2);
  var FLW = ["................","....rr..yy......","...rrrr.yyyy....","...rwwrryyyy....","...rwwr.yyy.....","....rr...yy.....","......g.g.......","......gg........",
    "...g..gg..g.....","....g.gg.g......",".....ggggg......","......gg........","......gg........","................","................","................"];
  SPR.flower = [bitmap(FLW, { r: '#d82800', w: '#fcfcfc', y: '#fc9838', g: '#00a800' }, 2), bitmap(FLW, { r: '#fc9838', w: '#fcfc00', y: '#d82800', g: '#00a800' }, 2)];
  var STAR = ["................","......yy........","......yy........",".....yyyy.......","yyyyyyyyyyyyyy..","..yyyykyykyyyy..","...yyykyykyyy...","....yyyyyyyy....",
    "....yyyyyyyy....","...yyyyyyyyyy...","...yyyy..yyyy...","..yyy......yyy..","..yy........yy..","................","................","................"];
  SPR.star = [bitmap(STAR, { y: '#fcd020', k: '#000' }, 2), bitmap(STAR, { y: '#fc9838', k: '#000' }, 2)];

  /* ---- Yoshi: pixel-exact recreation of the supplied reference picture (640x640 image = 20x20 grid of 32px cells).
     Art faces RIGHT.  Palette = the exact colours of the reference: pure green, white, orange, red, black.
     Rows 3..19 / cols 2..14 hold the character; the transparent border is cropped away (13 x 17 cells, scale 2 = 26 x 34 px).
     'stand' is the reference unchanged; run1 / run2 / jump only move the orange feet (bottom two rows). ---- */
  var YP = { g: '#00ff00', w: '#ffffff', o: '#ff9900', r: '#ff0000', k: '#000000' };
  var YREF = [                       // col: 0         1
    "....................",           //      01234567890123456789
    "....................",
    "....................",
    "........gg..........",
    ".......ggw..........",
    ".......gwk.ggg......",
    "......ggwkgggkg.....",
    ".....oggggggggg.....",
    "....oggwwwggggg.....",
    "....ogwwwwggggg.....",
    ".....owwwwwggg......",
    ".....oowwwg.........",
    "......ogggw.........",
    "..g.rrwgggwgg.......",
    "..ggwwggggggg.......",
    "..wggggggww.........",
    "...wggggww..........",
    "....wwggg...........",
    ".....ooo............",
    ".....oooo..........."];
  function yoshiPose(foot1, foot2) {
    var rows = YREF.slice(), i;
    rows[18] = foot1; rows[19] = foot2;
    var out = [];
    for (i = 3; i < 20; i++) out.push((rows[i] + '....................').slice(2, 15));   // crop to cols 2..14
    return out;
  }
  var YS  = yoshiPose(".....ooo............", ".....oooo...........");
  var YR1 = yoshiPose("....ooo.............", "...oooo.............");
  var YR2 = yoshiPose("......ooo...........", "......ooooo.........");
  var YJ  = yoshiPose("....ooo.............", ".......ooo..........");
  SPR.yoshi = { stand: faceRight(YS, YP, 2, 13), run1: faceRight(YR1, YP, 2, 13), run2: faceRight(YR2, YP, 2, 13), jump: faceRight(YJ, YP, 2, 13) };

  /* ---- misc: springboard, axe, toad / peach, flag ---- */
  SPR.spring = [0, 1, 2].map(function (i) {
    var h = [28, 18, 10][i], c = mkCanvas(32, 32), g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(4, 32 - h, 24, 4); g.fillStyle = '#fc9838'; g.fillRect(6, 33 - h, 20, 2);
    g.fillStyle = '#000'; g.fillRect(4, 28, 24, 4); g.fillStyle = '#a8a8a8'; g.fillRect(6, 29, 20, 2);
    g.fillStyle = '#d82800'; for (var y = 36 - h; y < 28; y += 4) { g.fillRect(8, y, 16, 2); } g.fillStyle = '#000'; g.fillRect(14, 36 - h, 4, 28 - (36 - h));
    return c;
  });
  SPR.axe = (function () {
    var c = mkCanvas(32, 32), g = c.getContext('2d');
    g.fillStyle = '#000'; g.fillRect(4, 4, 24, 24); g.fillStyle = '#d0d0d0'; g.fillRect(6, 6, 14, 18); g.fillStyle = '#fcfcfc'; g.fillRect(6, 6, 6, 10);
    g.fillStyle = '#c84c0c'; g.fillRect(20, 10, 6, 18); g.fillStyle = '#00a800'; g.fillRect(2, 2, 6, 6); return c;
  })();
  SPR.toad = bitmap(["................","......rrrr......","....rrwwrrrr....","...rwwrrrrwwr...","..rrwwrrrrwwrr..","..rrrrrrrrrrrr..","...ssssssssss...","...sskssskss....","...ssssssssss...","....wwwwwwww....","...wwwwwwwwww...","..wwwwwwwwwwww..","...wuuuuuuuw....","....uu....uu....","...nnn....nnn...","................"], { r: '#d82800', w: '#fcfcfc', s: '#fcd8a8', k: '#000', u: '#2038ec', n: '#6c3800' }, 2);
  SPR.peach = bitmap(["......yyyy......",".....yyyyyy.....","....yyyssyyy....","...yyyskssyyy...","...yyysssssyy...","...yyyssssyyy...","....yyssssyy....","....ppppppp.....","...ppppppppp....","..pppwppppwpp...","..ppppppppppp...","...ppppppppp....","..pppppppppppp..",".pppppppppppppp.","..pppppppppppp..","................"], { y: '#f8d838', s: '#fcd8a8', k: '#000', p: '#fc9cc8', w: '#fcfcfc' }, 2);
  /* castle (decoration) */
  SPR.castleSmall = (function () {
    var c = mkCanvas(160, 160), g = c.getContext('2d'); function r(col, x, y, w, h) { g.fillStyle = col; g.fillRect(x, y, w, h); }
    r('#000', 0, 0, 160, 160);
    g.clearRect(0, 0, 160, 160);
    function wall(x, y, w, h) { r('#000', x, y, w, h); r('#c84c0c', x + 2, y + 2, w - 4, h - 4); for (var yy = y + 8; yy < y + h; yy += 16) r('#000', x + 2, yy, w - 4, 2); }
    wall(0, 80, 160, 80);
    wall(20, 20, 120, 60);
    r('#000', 56, 100, 48, 60); r('#000', 64, 92, 32, 12);
    for (var i = 0; i < 5; i++) r('#fcfcfc', 4 + i * 32, 74, 16, 8);
    for (var j = 0; j < 4; j++) r('#fcfcfc', 24 + j * 30, 14, 14, 8);
    r('#000', 28, 36, 20, 20); r('#000', 112, 36, 20, 20);
    return c;
  })();
  SPR.castleBig = null;
}

function flipV(src) {
  var c = mkCanvas(src.width, src.height), g = c.getContext('2d');
  g.translate(0, src.height); g.scale(1, -1); g.drawImage(src, 0, 0); return c;
}
function rot(src, n) {
  if (!n) return src;
  var c = mkCanvas(src.width, src.height), g = c.getContext('2d');
  g.translate(src.width / 2, src.height / 2); g.rotate(n * Math.PI / 2); g.drawImage(src, -src.width / 2, -src.height / 2); return c;
}
