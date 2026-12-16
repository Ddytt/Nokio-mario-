// Headless smoke test: node tools/smoke.mjs  (stubs DOM + canvas, drives the real game code)
const noop = () => {};
const ctxProxy = () => new Proxy({}, { get: (t, k) => (k in t ? t[k] : (k === 'measureText' ? () => ({ width: 10 }) : noop)), set: (t, k, v) => { t[k] = v; return true; } });
const mkCanvas = () => ({ width: 0, height: 0, getContext: () => ctxProxy(), classList: { toggle: noop } });
const els = { c: mkCanvas(), controls: { classList: { toggle: noop } }, startBtn: { addEventListener: noop, textContent: '' } };
globalThis.window = globalThis;
globalThis.innerWidth = 320; globalThis.innerHeight = 240;
globalThis.requestAnimationFrame = noop;
globalThis.addEventListener = noop;
globalThis.location = { hash: '' };
globalThis.document = { getElementById: id => ({ c: els.c, controls: els.controls, startBtn: els.startBtn })[id], createElement: () => mkCanvas(), addEventListener: noop, body: { style: {} } };
globalThis.KeyboardEvent = class {};
await import('../src/main.js');
const G = globalThis.__nm;
const names = []; for (let w = 1; w <= 8; w++) for (let l = 1; l <= 4; l++) names.push(w + '-' + l);
let fails = 0;
const only = process.argv[2];
for (const n of names) {
  if (only && n !== only) continue;
  try {
    G.start(n); G.skip();
    let maxX = 0, deaths = 0, areaChanges = new Set();
    for (let i = 0; i < 9000; i++) {
      const g = G.get();
      if (g.state === 'dead') { deaths++; break; }
      if (g.state === 'intro') G.skip();
      G.keys({ ArrowRight: true, Shift: true, ArrowUp: (i % 70) < 30 });
      G.step(1); if (i % 6 === 0) G.render();
      maxX = Math.max(maxX, g.p.x); areaChanges.add(g.area);
    }
    const g = G.get();
    console.log(n.padEnd(4), 'bot reached x=' + Math.round(maxX), 'state=' + g.state, 'cols=' + g.cols, 'areas', [...areaChanges].join(','), 'ents', g.enemies);
  } catch (e) { fails++; console.log(n, 'ERROR', e.stack.split('\n').slice(0, 4).join(' | ')); }
}
console.log(fails ? 'FAILURES: ' + fails : 'ALL LEVELS RAN WITHOUT EXCEPTIONS');
