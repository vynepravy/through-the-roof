'use strict';
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const $ = id => document.getElementById(id);
const SPEED0=560;
const FPX = '"Press Start 2P", monospace';
const C = { K: '#070B22', W: '#F2F5FF', E: '#3BE37F', Y: '#FFC81E', o: '#FF9A3D', R: '#E8322B', G: '#22B04B', B: '#1E4EDB', navy: '#0E1640', mut: '#C9D6FA' };

// ================= растеризатор: векторные формы → палитра с дизерингом 8×8 + контур =================
const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const B8 = [[0, 32, 8, 40, 2, 34, 10, 42], [48, 16, 56, 24, 50, 18, 58, 26], [12, 44, 4, 36, 14, 46, 6, 38], [60, 28, 52, 20, 62, 30, 54, 22], [3, 35, 11, 43, 1, 33, 9, 41], [51, 19, 59, 27, 49, 17, 57, 25], [15, 47, 7, 39, 13, 45, 5, 37], [63, 31, 55, 23, 61, 29, 53, 21]];
const RAMP = {
  white: ['#3F4F8C', '#7C8FCC', '#BCC9EE', '#F2F5FF'],
  ink: ['#070B22', '#152056', '#2F4290'],
  navy: ['#070B22', '#121C4E', '#22348A', '#4B63B4'],
  green: ['#0D4A2E', '#1F9A55', '#3BE37F', '#B9F8D2'],
  yellow: ['#8A5A00', '#D99A00', '#FFC81E', '#FFF1A6'],
  orange: ['#B5501A', '#FF9A3D', '#FFE0A0'],
  blue: ['#0F2A80', '#1E4EDB', '#5C80EC', '#A9C4FF', '#F2F5FF'],
  steel: ['#070B22', '#14205A', '#2B3C8C', '#5C80EC', '#A9C4FF'],
  crystal: ['#3F66D8', '#7FA0FF', '#A9C4FF', '#D5E2FF', '#FFFFFF'],
  glass: ['#0F2E8E', '#1E46B4', '#3360D2', '#6A8CEE', '#A9C4FF'],
  leaf: ['#082A22', '#124A39', '#1D6A4E', '#2F8C66', '#5DBB8C'],
  cloud: ['#4268E2', '#5579E8', '#6C8DEE', '#88A5F3'],
  cloudFar: ['#3A62DE', '#4870E4', '#5A80EA'],
  tower: ['#132e87','#183999','#224bb1','#3057bf','#476bc7'],
  city: ['#5072E4', '#5E80EA', '#6E8FEE', '#86A3F2'],
  red: ['#8E1612', '#E8322B', '#FF8A7F'],
  kaiju: ['#06150F', '#0D2B20', '#174A37', '#25704F', '#45A076'],
  belly: ['#355E4C', '#6FA88A', '#B6E2C8'],
  R: ['#E8322B'], G: ['#22B04B'], B: ['#1E4EDB'], Y: ['#FFC81E'], K: ['#070B22'], Wf: ['#F2F5FF'],
};
const RKEYS = Object.keys(RAMP), RIDX = Object.fromEntries(RKEYS.map((k, i) => [k, i]));
const RGBC = {}; const rgbOf = h => RGBC[h] || (RGBC[h] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
const gray = v => { const k = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${k},${k},${k})`; };
const lin = (x0, y0, x1, y1, st) => c => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, v]) => g.addColorStop(o, gray(v))); return g; };
const rad = (x0, y0, r0, x1, y1, r1, st) => c => { const g = c.createRadialGradient(x0, y0, r0, x1, y1, r1); st.forEach(([o, v]) => g.addColorStop(o, gray(v))); return g; };
const ball = (x, y, r, lo = 0.25, hi = 1) => rad(x - r * 0.45, y - r * 0.5, r * 0.1, x, y, r * 1.25, [[0, hi], [0.55, (hi + lo) / 2 + 0.12], [1, lo]]);
const E = (x, y, rx, ry, rot = 0) => c => { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, Math.PI * 2); };
const RR = (x, y, w, h, r = 1) => c => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
const PL = pts => c => { c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const PATH = f => c => { c.beginPath(); f(c); };

function art(w, h, draw, { outline = C.K, outline2 = null, aura = null, pad = 2 } = {}) {
  const W2 = Math.round(w) + pad * 2, H2 = Math.round(h) + pad * 2, N = W2 * H2;
  const mat = new Int16Array(N).fill(-1), ton = new Float32Array(N);
  const tm = mk(W2, H2).getContext('2d', { willReadFrequently: true }), tt = mk(W2, H2).getContext('2d', { willReadFrequently: true });
  const post = [];
  const put = (path, ramp, tone, stroke, lw) => {
    for (const [c, style] of [[tm, '#fff'], [tt, typeof tone === 'number' ? gray(tone) : null]]) {
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W2, H2); c.translate(pad, pad);
      path(c);
      const st = style || tone(c);
      if (stroke) { c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = st; c.stroke(); } else { c.fillStyle = st; c.fill(); }
    }
    const a = tm.getImageData(0, 0, W2, H2).data, t = tt.getImageData(0, 0, W2, H2).data, id = ramp === null ? -1 : RIDX[ramp];
    for (let i = 0; i < N; i++) if (a[i * 4 + 3] >= 128) { mat[i] = id; ton[i] = t[i * 4] / 255; }
  };
  const api = {
    fill: (path, ramp, tone = 0.7) => put(path, ramp, tone, false),
    stroke: (path, ramp, tone, lw) => put(path, ramp, tone, true, lw),
    erase: path => put(path, null, 0, false),
    post: f => post.push(f),
  };
  draw(api);
  const out = mk(W2, H2), oc = out.getContext('2d'), img = oc.createImageData(W2, H2), d = img.data;
  const set = (i, hex) => { const c = rgbOf(hex); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; };
  for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
    const i = y * W2 + x; if (mat[i] < 0) continue;
    const r = RAMP[RKEYS[mat[i]]], n = r.length;
    if (n === 1) { set(i, r[0]); continue; }
    const v = ton[i] * (n - 1), b0 = Math.min(n - 2, Math.floor(v)), f = v - b0;
    set(i, f * 64 > B8[y & 7][x & 7] + 0.5 ? r[b0 + 1] : r[b0]);
  }
  const solid = i => mat[i] >= 0;
  const ring = (test, hex) => {
    const mark = [];
    for (let y = 0; y < H2; y++) for (let x = 0; x < W2; x++) {
      const i = y * W2 + x; if (d[i * 4 + 3]) continue;
      if ((x > 0 && test(i - 1)) || (x < W2 - 1 && test(i + 1)) || (y > 0 && test(i - W2)) || (y < H2 - 1 && test(i + W2))) mark.push(i);
    }
    mark.forEach(i => set(i, hex)); return new Set(mark);
  };
  let o1 = null;
  if (outline) o1 = ring(solid, outline);
  if (outline2 && o1) ring(i => o1.has(i), outline2);
  if (aura) for (let k = 0; k < 2; k++) {        // мягкое свечение дизерингом
    const lit = new Set(); for (let i = 0; i < N; i++) if (d[i * 4 + 3]) lit.add(i);
    const mark = [];
    for (let y = 1; y < H2 - 1; y++) for (let x = 1; x < W2 - 1; x++) { const i = y * W2 + x; if (!d[i * 4 + 3] && (lit.has(i - 1) || lit.has(i + 1) || lit.has(i - W2) || lit.has(i + W2)) && B8[y & 7][x & 7] < (k ? 16 : 34)) mark.push(i); }
    mark.forEach(i => set(i, aura));
  }
  oc.putImageData(img, 0, 0);
  oc.translate(pad, pad);
  const px = (x, y, w = 1, h = 1, col) => { oc.fillStyle = col; oc.fillRect(Math.round(x), Math.round(y), w, h); };
  post.forEach(f => f(oc, px));
  out.pad = pad;
  return out;
}
const ART = new Map();
const cachedArt = (key, f) => { let a = ART.get(key); if (!a) { a = f(); ART.set(key, a); } return a; };
const PIX = (oc, rows, x, y, map) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { oc.fillStyle = map[ch]; oc.fillRect(x + i, y + j, 1, 1); } }));
const MINI_STAR = ['..Y..', '.YYY.', 'YYYYY', '.YYY.', '.Y.Y.'];
const RUB = ['.WWWW.', '.W...W', '.W...W', '.WWWW.', 'WWWW..', '.W....', '.W....'];

// сгенерированный щенок (Krea: Nano Banana Pro по вариантам 1 и 3) — лист поз уменьшен до 50 px «по большинству»
// и переведён в палитру скриптом dogsheet.js; здесь — готовые пиксели. Внутренние пятна на туловище — жизни; ошейник R G B Y дорисовываем
const GEN_DATA = [{"w":57,"h":60,"rows":[".........................................................",".........................................................","................................KKKKKKKKKKK..............","............................KKKKWWWWWWWWWssKK............","...........................KsssWWWWWWWWWWWWWsK...........","..........................KKKKKsWWWWWWWWWWWWWsK..........","..........................KKKKKsWWWWWWWWWWWWWsKK.........",".........................KKKKKKKssWWWWWWWWWWWWWK.........",".......................KKKKKKKKKKKWWWWWKKKKWWWWsKKKKKKKK.","......................KKKKKKKKKKKKWWWWKKWKKKWWWWWWWKKKKKK","......................KKKKKKKKKKKKWWWKKKWKKKWWWWWWWWKKKKK",".....................KKKKKKKKKKKKKWWWKKKKKKKWWWWWWWWWKKKK",".....................KKKKKKKKKKKKKWWWKKKKKKKWWWWWWWWWWKKK","....................KKKKKKKKKKKKKKWWWWWKKKKWWWWWWWWWWWWKK","...................KKKKKKKKKKKKKKKWWWWWWWWWWWWWWWWWWWWWWK","...................KKKKKKKKKKKKKKKWWWWWWWWWWWWWWWWWWWWWWK","...................KKKKKKKKKKKKKKKWWWWWWWWWWWWWWWWWWWWssK",".....................KKKKKKKKKKKKKWWWWWWWWWWWKKWWWWWWKKK.","...KK.................KKKKKKKKKKKKWWWWKWWWWWWWKKKKKKKsKK.","..KKK.................KKKKKKKKKKKKWWWKKWWWWWWWWKKKKKKsK..",".KKWK..................KKKKKKKKKKKWWKKKKWWWWWWWWWWWWsK...",".KKWK.....................KKKKKKssWWWKKWWWWWWWWWWsssK....","KWWWK......................KKKKsssWWWWWWWWWWWsssKKKK.....","KWWWK......................KKKKssWWWWWWWWWWWWssKKKK......","KWWWK......................KssssWWWWWWWWWWWsssKK.........","KWWWK.....................KssssWWWWWWWWWWssssK...........","KWWWK..................KKKWWWWWWWWWWWWWWWsssK............","KsWWWK......KKKKKKKKKKKKWWWWWWWWWWWWWWWWWsssK............","KssWWKK....KKKKKKKKKKKKWWWWWKKWWWWWWWWWWWsssK............","KssWWWKK.KKKWWWKKKKKKKWWWWWKKKKWWWWWWWWWWsssK............",".KKsWWWWKWWWWWWKKKKKKKWWWWWKKKKWWWWWWWWWWWWsK............","..KKssssWWWWWWWKKKKKKKWWWWWWKKWWWWWWWWWWWWWsK............","...KsssWWWWWWWWWKKKKKKWWWWWWWWWWWWWWWWWWWWWsK............","....KKWWWWWWWWWWWKKKKWWWWWWWWWWWWWKWWWWWWWWWK............",".....KWWWWKKKWWWWWWWWWWWWWWWWWWWKKKKWWWWWWWWK............",".....KWWWKKKKKWWWWWWWWWWWWWWWWWWKKKWWWWWWWWWK............",".....KWWWKKKKKWWWWWWWWWWWWWWWWWWWKWWWWWWWWWWK............","....KWWWWKKKKKWWWWWWWKKWWWWWWWWWWWWWWWWWWWWWK............","....KWWWWWKKKWWWWWWKKKKKKWWWWWWKWWWWWWWWWWWWK............","....KWWWWWWWWWWWWWWWWKKWWWWWWWKKKKWWWWWWWWWsK............","....KWWWWWWWWWWWWWWWWWWWWWWWWWKKKKWWWWWWWWsK.............","....KWWWWWWWWWWWWWWWWWWWWWWWWWKKKWWWWssWWssK.............","....KWWWWWKKWWWWWsWWWWWWWWWWWWWKWWWWWssWsssK.............","....KWWWWKKKWWWWWsWWWWWWWWWsWWWWWWWWKKsssKK..............","....KWWWWWWWWWWWKsssssssssssWWWWWWWWKKssKKK..............","....KWWWWWWWWWWKKsssssssssssWWWWWWWWKKssKKK..............","...KWWWWWWWWWWKssssssssssssKWWWKWWWWKKsKsKK..............","...KWWWWWWWWWKsssKKKKssssssKWWKKKKWWKKKssKK..............",".KKWWWWWWWssKssssK...KKKKKKKWWKKKKWKsssssKK..............",".KKWWWWWWWKsKssssK...KKKKKKKWWKKKWWKsssssKK..............",".KKWWWWWWKKKsssKK..........KWWWKWWWKsssssKK..............",".KKWWWWWKsssssKK...........KWWWWWWWKsssssKK..............",".KKWWWWWKsssssKK...........KWWWWWWWKsssssKK..............",".KKWWWWWKsssssKK............KWWWWWWKsssssKK..............",".KKWWWWWKsssssKK............KKWWWWWKssssssK..............",".KKWWWWWWKsssssKK...........KKWWWWWWKssssssK.............","...KWWWWWWKKsssssK............KWWWWWWKKsssssK............","...KWWWWWWKKsssssK............KWWWWWWKKsssssK............","...KWWWWWWKKsssssK............KWWWWWWKKsssssK............","....KKKKKKKKKKKKK..............KKKKKKKKKKKKK............."]},{"w":61,"h":60,"rows":["....................................KKKKKKKKKKKKKKK..........","..................................KKKddddddWWKKKKKKKK........","..................................KdWWwwWWWWWwwWmKKKKK.......",".............................KKKKKKWWWWWWWWWWWWWWWKKKKK......","............................dKKKKKKKwWWWWWWWwWWWWWWKKKKK.....","...........................KKKKKKKKKWWWWWWWWWWWWWWWWKKKKK....","..........................dKKKKKKKKWWWWWWWWWWWWWWWWwmKKKK....",".........................KKKKKKKKKdWWWWWWWWWWWWWWWWWWKKKKK...",".......................KKKKKKKKKKKdWWWWWWWWWWWWWWWWWWsKKKK...","......................KKKKKKKKKKKKdWWWWWWWWWWWWWWWWWWmKKKK...",".....................KKKKKKKKKKKKKdWWWWWWWWWWWWWWWWWKKKKKK...","....................KKKKKKKKKKKKKKdWWWWWWWKKKWWWWWWWKKKKKK...","....................KKKKKKKKKKKKKKdWWWWWwKKKKKWWWWWWKKKKKK...","....................KKKKKWKKKKKKKKdWWWWWKKWKKKWWWWWWWWWKKK...","....................KKKKKKKKKKKKKKdWWWWWKKKKKKWWWWWWWWKKmmKK.","...KKK..............KKKKKKWWKKKKKKdWWWWWWKKKKKWWWWWWWWKKKKKK.","...KdK..............KKKKKKWWKKKKKKdWWWWWWWKKWWWWWWWWWWKKKKKK.","..KWWK...............KKKKKKKKKKKKKdWWWWWWWWWWWWWWWsWWWWKKKWKK","..KWWK.................KKKKKKKKKKKmWWKKKWWWWWWWWWWWWmWWWWWWKK","..KWWK.................KKKKKKKKKKKmWWKKKWWWWWWWWWWWWWWWWWWWK.","..KWWK..................KKKKKKKKKssWWKKKWWWWWKWWWWWWWWWWKWsK.","..KWWWK...................KKKKKKKssWWWKWWWWWWsKWWWWWWWWKKKK..","..KWWWKK...................KKKKKsssWWWWWWWWWWWKKWWWWWWKsKK...","..KWWWWK...................KKKKKsssKWWWWWWWWWWWWKKKKKWWsKK...","..KsWWWWK....................KssssmKKWWWWWWWWWWWWWWWWWWK.....","...KsWWWsK......KKKKKKKKKKKKKKsssssKKWWWWWWWWWWWWWWWWKK......","...KmmWWWsK....KKKKKKKddddWKKKKKssssWWWWssssssssKKKKKK.......","...KKssWWsssKKddKKKKKKKWWWWWKKKWWWssWWWsssssssssKKKKKK.......",".....KssssssKWWWKKKKKKWWWWWWKKKWWWWWWWWsssssssKKK............","......KsssKKWWWWKKKKKWWWKKWWWWWWWWWWWWWWssssssKK.............",".......KKKKWWWWWWKKWWWWWKWWWWWWWWWWWWWWWWsssssKK.............",".........KWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWssssKK.............","........KKWWWWWWWWWWWWWWWWWWWWKKKWWWWWWWWWWsssKKK............","........KWWWKKWWWWWWWWWWWWWWWKKKKWWWWWWWWWWWssKKK............",".......KdWWKKKKWWWWWWWWWWWWWWKKKKWWWWWWWWWWWWsmKK............",".......KdWWKKKKWWWWWWWWWWWWWWKKKWWWWWWWWWWKKKWsKK............",".......KdWKKKKKWWWWWWWWWWWWWWWWWWWWWWWWWWWKKKWmKK............","......KsWWWKKKWWWWWWWKKKWWWWWWWWWWWWWWWWWWKKWWsKK............","......KWWWWKKWWWWWWWWKKKWWWWWWWKKKWWWWWWWWKWWsKK.............","......KWWWWWWKKWWWsWWKKWWWWWWWWKKKKWWWWWWWWWWKssK............","......KWWWWWWKKWWWsWWWWWWWWsWWWKKKWWWWsWWWWssKssKK...........","......KWWWKKWKWWWdsWWWWWWWWsWWWWKWWWWdsWWWssKssssKK..........",".....KWWWKKWWWWWWdKssWWWWWssWWWWWWWWWdKsssssKssKKsKK.........","...KKWWWWWWWWWWWWKKsssssssssWWWWWWWWWdKsssKKsssKKWWdK........","...KwWWWWWWWWWWssKKKssssssssKWWWWWWWWWKsssKKsssKWWWWK........","...dWWWWWWWWWWWsKKKmKKKKssssKWWWWWWKWWKKKKssssssWWWWWK.......","...mWWWWWWWWsssKKmmmmmKKKKKsKdWWWWKKKWdK..KKKKsWWWWWWK.......","..KWWWWWsssssKKKmmmKmmmmK...KKWWWWKKKWWK...KKKsWWWWWWs.......","..KWWWWsssssKKKKmmsKmmmKK....KsWWWKKKWWd......KWWWWWWs.......","..KWWWsssKKK..KKmmmmmmK.......KWWWWKWWWK.....KKWWWWWWs.......",".dWWWWssKK....KKmmmmmmK.......KsWWWWWKWdK....KKWWWWWWs.......","KdWWWWssKK......KmmmmmKK......KKWWWWKKWWK....KKWWsWsKK.......","KdWWWWWsKK......KmmmmmmKKK.....KmWWWWWWWsK...KKsmmmsKK.......","KdWWWWWWsK.......KmmmmmmmmK....KKWWWWWWWWWKK...KKsKK.........","KdWWWmWdsK.......KmmmmmsmsK.....KsWWWWWWWWWKK................",".dWWWmWdsK.......KKmmmmKssK......KWWWWWmWWdWK................","..KssdsKKK.........KmmmKmmK......KsWWWWWWWdmK................","...KKKKK............KKKKKK........KmmssdssKK.................","....KKKK............KKKKK.........KKKsKKKsKK.................","...................................KKKKKKK..................."]},{"w":60,"h":60,"rows":["....................................KKKKKKKKKKKKKKK.........","..................................KKWdddddWWKKKKKKKK........","..................................ddWWWWWWWWWWWWKKKKK.......","............................KKKKKKKWWWWWWWWWWWWWWwKKKKK.....","...........................KdKKKKKKKwwWWWWWWWWWWWwmKKKKK....","..........................KdKKKKKKKKWWWWWWWWWWWWWWWWKKKK....",".........................KdKKKKKKKKWWWWWWWWWWWWWWWWWsKKKK...","........................KdKKKKKKKKWWWWWWWWWWWWWWWWWWWKKKKK..",".......................KKKKKKKKKKKWWWWWWWWWWWWWWWWWwWmKKKK..","......................KKKKKKKKKKKKdWWWWWWWWWWWWWWWWwwmKKKK..",".....................KKKKKKKKKKKKKdWWWWWWWWWWWWWWWWWKKKKKK..","....................KKKKKKKKKKKKKKdWWWWWWKKKWWWWWWWWKKKKKK..","....................KKKKKKKKKKKKKKdWWWWWKKKKKwWWWWWWKKKKKK..","....................KKKKKWKKKKKKKKWWWWWWKWWKKKWWWWWWWWWKKK..","....................KKKKKKKKKKKKKKWWWWWWKKKKKKWWWWWWWWKmmKKK","...KKK..............KKKKKKWKKKKKKKWWWWWWKKKKKWWWWWWWWKKKKKKK","...KdK..............KKKKKWWKKKKKKKWWWWWWWKKKWWWWWWWWWWKKKKKK","..KWdK...............KKKKKKKKKKKKKWWWWWWWWWWWWWWWWmWWWWWKKWK","..sWdK................KKKKKKKKKKKKWWWKKWWWWWWWWWWWWWmWWWWWWK","..sWWK.................KKKKKKKKKKmWWKKKKWWWWWWWWWWWWWWWWWWWK","..mWWK..................KKKKKKKKKsWWKKKWWWWWWKWWWWWWWWWWKWmK","..sWWWK..................KKKKKKKssWWWKWWWWWWKmWWWWWWWWWKKKK.","..dWWWKK..................KKKKKKmsWWWWWWWWWWWWKKWWWWWKKsKK..","..KWWWWK...................KKKKssssKWWWWWWWWWWWWKKKKKWWsK...","..KsWWWKK....................KmsssKKKWWWWWWWWWWWWWWWWWwK....","...KsWWWsK......KKKKKKKKKKKKKKsssssKKWWWWWWWWWWWWWWWWKK.....","...KsmWWWsK....KKKKKKKddddWKKKKwsssKWWWssssssWmWKKKKKK......","...KKmsWWssKKKddKKKKKKKWWWWKKKKWWWssWWwssssssssKKKKKK.......","....KKssssssKWWWKKKKKKWWWWWWKKKWWWWWWWWsssssssKK............","......KsssKKWWWWKKKKKWWWKKWWWWWWWWWWWWWWssssssKK............",".......KKKKWWWWWKKKWWWWWKWWWWWWWWWWWWWWWWsssssKK............","........KKWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWssssKK............","........KWWWWWWWWWWWWWWWWWWWWWKKWWWWWWWWWWWsssKK............","........KWWWKKWWWWWWWWWWWWWWWKKKKWWWWWWWWWWWssKK............",".......KdWWKKKKWWWWWWWWWWWWWWKKKKWWWWWWWWWWWWssK............",".......KdWKKKKKWWWWWWWWWWWWWWKKKWWWWWWWWWWKKWWmK............",".......KdWKKKKWWWWWWWWWWWWWWWWWWWWWWWWWWWKKKWWmK............","......KsWWWKKWWWWWWWWKKKWWWWWWWWWWWWWWWWWKKKWssK............","......KWWWWKWWWWWWWWKKKKWWWWWWWWKKKKWWWWWKKWWsKK............","......KWWWWWWKKWWWsWWKKWWWWWWWWWKKKKWWWWWWWWmmK.............",".....KWWWWWWWKKWWWdWWWWWWWWWWWWWKKKWWWWsWWWssKK.............","....KdWWWKKWWKWWWWdWWWWWWWWWWWWWWKKWWWWKmWsssK..............","...KKWWWWKKWWWWWWmmmssWWWWWWWsmWWWWWWWWKKsssKK..............","...dWWWWWWWWWWWWmKmmsssssssssssWWWWWWWWWKsKsK...............","..KWWWWWWWWWWWWssKKKsssssssssssKWWWWWWWWwKKmK...............","..KWWWWWWWWWWwssKKKmKKKKsssssssKdWWWWWKWWKmKK...............","..dWWWWWssssssKKmmmmmKKKKKKKKKKKKWWWWKKKWdK.................",".KWWWWWssKKKKKKKmmmmmmmmKK......KKWWWKKKWWK.................","KKWWWWWsKKKKK..KmmmmmmmmK.......KKWWWKKKWWKK................","KdWWWWsKK......KmmmmmmKK.......KssKWWWKWWWwK................","KdWWWWsKK......KKmmmmmKK......KKmmmKWWWWWWWdK...............","KdWWWWsKK.......KmmmmmsK......KmmmmKsWWWKWWWK...............","KdWdsWdKK.......KKmmmmmmK.....KmmmmmKWWWWWWWmK..............","..KmmmKK.........KKmmmmmmKK...KmmmmmKmWWWWWWWWKKK...........","...KKKK...........KmmmmmmmKK..KKddmmKKKWWWWWWWWWK...........","...KKK.............KmmmmmmmK..KmmmmK.KKWWWWWWWmWKK..........","...................KKmmmmmmK...KKKK...KmWWWWsWWdKK..........",".....................KKKKKK............KKmmmdmmdK...........","......................KKKK..............KKsmKmmKK...........",".........................................KKKKKKK............"]}];
const GEN_PAL = { K: '#141A2E', W: '#F5F6FB', w: '#E4E3EE', s: '#C7C5DA', m: '#A49DBD', d: '#5E5470' };   // 6 оттенков: шерсть, полутона, тени, нос
const GEN = { frames: null, collar: { stand: [40, 28, 9], run1: [40, 28, 9], run2: [40, 28, 9] }, headX: 43 };
function initGenDog() {
  const frames = GEN_DATA.map(f => {
    const ow = f.w, oh = f.h, px = [];
    f.rows.forEach(r => [...r].forEach(ch => px.push(ch)));
    // внутренние чёрные пятна (не касаются фона, ниже головы) — пять самых крупных становятся жизнями
    const seen = new Uint8Array(ow * oh), comps = [];
    for (let i = 0; i < ow * oh; i++) if (px[i] === 'K' && !seen[i]) {
      const st = [i], cp = []; let edge = false; seen[i] = 1;
      while (st.length) { const j = st.pop(), x = j % ow, y = (j / ow) | 0; cp.push(j);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= ow || ny >= oh) { edge = true; continue; } const k = ny * ow + nx; if (px[k] === '.') edge = true; else if (px[k] === 'K' && !seen[k]) { seen[k] = 1; st.push(k); } } }
      const cy = cp.reduce((a, j) => a + ((j / ow) | 0), 0) / cp.length;
      if (!edge && cp.length <= 48 && cy > oh * 0.42) comps.push(cp);
    }
    const lives = comps.sort((a, b) => b.length - a.length).slice(0, 5).sort((a, b) => (a[0] % ow) - (b[0] % ow));
    return { w: ow, h: oh, px, lives };
  });
  // кадры 2 и 3 листа — один персонаж в двух фазах рыси; первый кадр выбивается по голове, его не берём
  GEN.all = frames;
  GEN.frames = { stand: frames[1], run1: frames[1], run2: frames[2] };
}
initGenDog();
function dogGenSheet(frame, spots, star) {
  const F = GEN.frames[frame], pad = 2, cv = mk(F.w + pad * 2, F.h + pad * 2), o = cv.getContext('2d');
  const lost = new Set(); F.lives.slice(spots).forEach(comp => comp.forEach(j => lost.add(j)));
  for (let i = 0; i < F.w * F.h; i++) { const v = F.px[i]; if (v === '.') continue; o.fillStyle = lost.has(i) ? GEN_PAL.W : GEN_PAL[v]; o.fillRect(pad + i % F.w, pad + ((i / F.w) | 0), 1, 1); }
  cv.pad = pad; return cv;
}
const dogArt=(frame,spots)=>cachedArt('dog'+frame+spots,()=>dogGenSheet(frame,spots));
const winterHat=()=>cachedArt('winterHat',()=>art(38,20,a=>{
  a.fill(PATH(c=>{c.moveTo(4,14);c.bezierCurveTo(13,-6,26,-2,36,9);c.lineTo(15,13);c.lineTo(13,9);c.lineTo(6,16);c.closePath()}),'red',lin(22,0,24,13,[[0,1],[.5,.51],[1,0]]));
  a.stroke(PATH(c=>{c.moveTo(15,13);c.quadraticCurveTo(25,6,35,10)}),'white',lin(22,7,23,15,[[0,1],[1,.55]]),5);
  a.fill(E(5,15,4.4,4.4),'white',ball(5,15,4));
}));
function scarf(phase){
  return cachedArt('scarf'+phase,()=>art(43,15,a=>{
    a.fill(PL([[1,2+phase],[10,1+phase],[23,7],[37,8],[32,12],[22,11],[11,7+phase],[1,8+phase],[4,5+phase]]),'red',lin(0,1,1,11,[[0,.85],[.54,.48],[1,.05]]));
    a.stroke(PATH(c=>{c.moveTo(26,4);c.quadraticCurveTo(33,10,40,9)}),'red',lin(32,4,32,12,[[0,.9],[.5,.5],[1,.02]]),5);
  }));
}
function decorateDog(ctx,frame,star){
  ctx.drawImage(winterHat(),16,-9);
  ctx.drawImage(scarf(frame==='run2'?3:0),4,21);
  if(star)ctx.drawImage(starArt(6),38,29);
  else PIX(ctx,['..KKK..','.KYYYK.','KYWYYoK','KYYYooK','KYoooOK','.KOkOK.','..KKK..'],43,32,{Y:C.Y,o:C.o,O:'#9e4a00',K:C.K,k:C.K,W:C.W});
}
function decorateMonster(ctx,ka,kx,ky){
  const leap=ka===kaijuArt('leap'), roar=ka===kaijuArt('roar');
  ctx.drawImage(winterHat(),kx+(leap?28:roar?0:-1),ky+(leap||roar?-7:0),36,19);
}
const ITEMS = {
  idea:{kind:'good',label:'+ИДЕЯ В 23:59'},money:{kind:'good',label:'+ПРЕДОПЛАТА'},
  orange:{kind:'good',label:'+НАСТРОЕНИЕ'},ok:{kind:'good',label:'+УТВЕРЖДЕНО'},
  coffee:{kind:'good',label:'+ПЯТЫЙ КОФЕ'},brief:{kind:'good',label:'+ПОНЯТНЫЙ БРИФ'},
  bone:{kind:'rare',label:'+1 ЖИЗНЬ'},
  giftRed:{kind:'good',party:true,label:'+ПРЕМИЯ'},giftBlue:{kind:'good',party:true,label:'+ПРЕМИЯ'},
  bomb:{kind:'bad',label:'ДО КУРАНТОВ!',fast:true,from:2},pen:{kind:'bad',label:'ЕЩЁ ПРАВКИ'},
  calendar:{kind:'bad',label:'СОЗВОН 31-ГО'},gap:{kind:'bad',label:'БЮДЖЕТ СГОРЕЛ'},
  small:{kind:'bad',label:'МЫ ТУТ ПОДУМАЛИ…',zig:true,from:3}
};
function gift(a,ramp){
  a.fill(RR(4,10,20,16,1),ramp,lin(4,10,26,12,[[0,.9],[.35,.55],[1,.14]]));
  a.fill(RR(2,7,24,6,1),ramp,lin(2,7,26,11,[[0,.94],[1,.38]]));
  a.fill(RR(12,7,5,19,0),'yellow',lin(12,7,17,7,[[0,1],[1,.38]]));
  for (let side of [-1,1])a.stroke(E(14+side*4,5,4.5,2.4,-side*.52),'yellow',.82,2.3);
}
const GOOD = Object.keys(ITEMS).filter(k => ITEMS[k].kind === 'good' && !ITEMS[k].party);
const PARTY = ['orange','giftRed','orange','giftBlue'];
const BAD = Object.keys(ITEMS).filter(k => ITEMS[k].kind === 'bad');
const ITEM_DRAW = {
  idea: a => {
    a.fill(E(14, 11, 8.5, 8.5), 'white', ball(14, 11, 9, 0.45));
    a.fill(PL([[9.5, 16], [18.5, 16], [17, 21], [11, 21]]), 'white', 0.6);
    a.fill(RR(10, 20, 8, 6, 1.5), 'green', lin(10, 0, 18, 0, [[0, 0.9], [0.4, 1], [1, 0.3]]));
    a.post((oc, px) => { [[11, 9], [12, 8], [13, 9], [14, 8], [15, 9], [16, 8], [17, 9]].forEach(([x, y]) => px(x, y + 3, 1, 1, '#1F9A55')); px(14, 13, 1, 4, '#1F9A55'); px(11, 22, 6, 1, '#0D4A2E'); px(11, 24, 6, 1, '#0D4A2E');
      [[2, 4], [26, 4], [0, 12], [28, 12], [4, -1], [24, -1]].forEach(([x, y]) => px(x, y, 2, 1, C.E)); });
  },
  money: a => {                                     // монета: светлое поле и крупный жирный ₽
    a.fill(E(14, 14, 12.5, 12.5), 'green', ball(14, 14, 12.5, 0.25));
    a.fill(E(14, 14, 9.5, 9.5), 'white', 1);
    a.post((oc) => PIX(oc, ['..GGGGG..', '..GG..GG.', '..GG...GG', '..GG...GG', '..GG..GG.', 'GGGGGGG..', '..GG.....', 'GGGGGG...', '..GG.....', '..GG.....'], 10, 9, { G: '#0D4A2E' }));
  },

  orange:a=>{
    a.fill(E(13.5,16.3,12,10.4),'orange',ball(13,15,12,.06));
    a.fill(E(18,4,6.6,2.7,-.38),'leaf',ball(18,4,6));
    a.post((o,px)=>{px(7,11,3,2,C.W);px(5,14,2,2,'#ffdea6');px(12,4,2,5,'#284522');px(16,23,2,1,'#be4d00')});
  },
  giftRed:a=>gift(a,'red'),giftBlue:a=>gift(a,'blue'),
  calendar:a=>{
    a.fill(RR(3,5,22,21,2),'steel',.3);a.fill(RR(3,5,22,6,1),'red',.55);
    [7,19].forEach(x=>a.fill(RR(x,2,2,6),'white',1));
    a.post(o=>PIX(o,['WWWWW...WW.','...WW..WWW.','...WW...WW.','.WWWW...WW.','...WW...WW.','...WW...WW.','WWWWW..WWWW'],8,14,{W:C.W}));
  },
  ok: a => {
    a.stroke(PATH(c => { c.moveTo(4, 15); c.lineTo(11, 22); c.lineTo(25, 6); }), 'green', lin(0, 0, 28, 28, [[0, 0.95], [1, 0.4]]), 6.5);
    a.stroke(PATH(c => { c.moveTo(5, 14); c.lineTo(11, 20); c.lineTo(24, 6); }), 'green', 1, 1.4);
  },
  coffee: a => {
    a.stroke(PATH(c => { c.moveTo(20, 13); c.bezierCurveTo(26, 13, 26, 21, 19, 21); }), 'white', 0.7, 2.4);
    a.fill(PL([[5, 10], [21, 10], [19, 26], [7, 26]]), 'white', lin(5, 0, 21, 0, [[0, 0.6], [0.3, 1], [1, 0.35]]));
    a.fill(PL([[6, 15], [20.4, 15], [19.8, 21], [6.6, 21]]), 'green', lin(6, 0, 20, 0, [[0, 0.6], [0.3, 1], [1, 0.3]]));
    a.fill(E(13, 10, 8, 2.3), 'white', 0.95);
    a.post((oc, px) => { [[9, 2], [10, 4], [9, 6], [14, 1], [15, 3], [14, 5], [15, 7]].forEach(([x, y]) => px(x, y, 1, 2, C.W)); });
  },
  brief: a => {
    a.fill(PL([[5, 2], [18, 2], [23, 7], [23, 26], [5, 26]]), 'white', lin(5, 2, 23, 26, [[0, 1], [1, 0.5]]));
    a.fill(PL([[18, 2], [23, 7], [18, 7]]), 'white', 0.35);
    a.stroke(PATH(c => { c.moveTo(12, 19); c.lineTo(15, 22); c.lineTo(21, 15); }), 'green', 0.8, 2.6);
    a.post((oc, px) => { [7, 10, 13].forEach(y => px(8, y, y === 7 ? 8 : 12, 1, '#3F4F8C')); px(8, 16, 4, 1, '#3F4F8C'); });
  },
  bone: a => {
    [[6, 9], [6, 17], [22, 9], [22, 17]].forEach(([x, y]) => a.fill(E(x, y, 4, 4), 'white', ball(x, y, 4, 0.5)));
    a.fill(RR(6, 10, 16, 6, 2), 'white', lin(0, 10, 0, 16, [[0, 1], [1, 0.5]]));
  },
  bomb: a => {
    a.fill(E(13, 16, 10, 10), 'steel', ball(13, 16, 10, 0.05, 0.85));
    a.fill(RR(15, 4, 6, 5, 1), 'steel', 0.5);
    a.fill(E(13, 17, 5, 5), 'white', 0.9);
    a.stroke(PATH(c => { c.moveTo(19, 5); c.quadraticCurveTo(22, 0, 26, 2); }), 'white', 0.55, 1.2);
    a.post((oc, px) => { px(13, 14, 1, 4, C.K); px(13, 17, 3, 1, C.K); PIX(oc, ['.o.', 'oYo', '.o.'], 25, 0, { o: C.o, Y: C.Y }); });
  },
  pen: a => {
    a.fill(c => { c.beginPath(); c.save(); c.translate(14, 13); c.rotate(-Math.PI / 4); c.rect(-3, -12, 6, 18); c.restore(); }, 'steel', lin(4, 4, 24, 22, [[0, 0.8], [1, 0.15]]));
    a.fill(c => { c.beginPath(); c.save(); c.translate(14, 13); c.rotate(-Math.PI / 4); c.rect(-3, -12, 6, 4); c.restore(); }, 'white', 0.75);
    a.fill(c => { c.beginPath(); c.save(); c.translate(14, 13); c.rotate(-Math.PI / 4); c.moveTo(-3, 6); c.lineTo(3, 6); c.lineTo(0, 12); c.closePath(); c.restore(); }, 'white', 0.9);
    a.post((oc, px) => { for (let x = 0; x < 26; x++) px(x, 24 + Math.round(Math.sin(x * 0.9) * 1.6), 1, 1, C.W); });
  },
  gap: a => {
    a.fill(PL([[1, 7], [13, 7], [11, 11], [14, 14], [11, 17], [13, 21], [1, 21]]), 'steel', lin(0, 7, 0, 21, [[0, 0.75], [1, 0.25]]));
    a.fill(PL([[16, 9], [27, 9], [27, 23], [16, 23], [14, 19], [17, 16], [14, 13]]), 'steel', lin(0, 9, 0, 23, [[0, 0.75], [1, 0.25]]));
    a.post((oc, px) => { PIX(oc, RUB, 3, 10, { W: '#A9C4FF' }); px(20, 13, 5, 1, '#A9C4FF'); px(20, 16, 4, 1, '#A9C4FF'); px(20, 19, 5, 1, '#A9C4FF'); });
  },
  small: a => {
    a.fill(PL([[8, 18], [14, 18], [6, 26]]), 'steel', 0.4);
    a.fill(E(14, 12, 13, 9), 'steel', ball(14, 12, 13, 0.1, 0.8));
    a.post((oc, px) => { [7, 13, 19].forEach(x => px(x, 11, 3, 3, C.W)); });
  },
};
function itemArt(type, night = false) {
  const T = ITEMS[type], bad = T.kind === 'bad';
  if (night) return cachedArt('itn' + type, () => art(28, 28, ITEM_DRAW[type], bad      // ночью — яркий контур и сияние, чтобы читались на тёмном небе
    ? { outline: C.K, outline2: '#FFFFFF', aura: '#A9C4FF', pad: 4 } : { outline: C.K, outline2: '#B9F8D2', aura: T.party ? '#FFF1A6' : C.E, pad: 4 }));
  return cachedArt('it' + type, () => art(28, 28, ITEM_DRAW[type], bad ? { outline: C.K, outline2: C.W } : { outline: C.K, aura: T.party ? '#FFF1A6' : '#7FE8B0' }));
}
const nightOf = lift => Math.max(0, Math.min(1, (lift - 11) / 3));

const tierFor = l => l === 6 ? 'star' : l <= 3 ? 0 : l <= 6 ? 1 : l <= 9 ? 2 : l <= 12 ? 3 : 4;
// уровень 6 — золотой кубок со звездой (+ звезда на ошейник), остальные — по ступеням
function awardArt(t, s) { return cupArt(t === 'star' ? 5 : t, s); }
function cupArt(tier, s = 1) {
  return cachedArt(`cup${tier}_${s}`, () => {
    const Z = v => v * s, ramp = ['white', 'blue', 'white', 'steel', 'crystal', 'yellow'][tier];
    const metal = lin(Z(3), 0, Z(31), 0, [[0, 0.2], [0.22, 0.98], [0.42, 0.7], [0.78, 0.32], [1, 0.12]]);
    const cup = art(Z(34), Z(tier === 3 ? 50 : 44), a => {
      const handle = (k) => a.stroke(PATH(c => { const x = k < 0 ? Z(6) : Z(28); c.moveTo(x, Z(7)); c.bezierCurveTo(x + k * Z(tier === 1 ? 10 : 7), Z(6), x + k * Z(tier === 1 ? 9 : 6), Z(18), x - k * Z(1), Z(19)); }), ramp, 0.75, Z(tier === 1 ? 3 : 2.3));
      handle(-1); handle(1);
      if (tier === 3) { a.fill(RR(Z(6), Z(41), Z(22), Z(8), Z(1.5)), 'steel', lin(0, Z(41), 0, Z(49), [[0, 0.6], [1, 0.15]])); }
      a.fill(RR(Z(7), Z(36), Z(20), Z(6), Z(1.5)), ramp, metal);
      a.fill(PL([[Z(15), Z(26)], [Z(19), Z(26)], [Z(21), Z(37)], [Z(13), Z(37)]]), ramp, metal);
      a.fill(E(Z(17), Z(27), Z(4), Z(2)), ramp, 0.85);
      a.fill(PATH(c => { c.moveTo(Z(4), Z(4)); c.lineTo(Z(30), Z(4)); c.bezierCurveTo(Z(30), Z(18), Z(24), Z(26), Z(17), Z(26)); c.bezierCurveTo(Z(10), Z(26), Z(4), Z(18), Z(4), Z(4)); c.closePath(); }), ramp, metal);
      a.fill(E(Z(17), Z(4), Z(13), Z(2.6)), ramp, 0.95);
      a.fill(E(Z(17), Z(4.6), Z(11), Z(1.7)), ramp, 0.3);
      if (tier === 0) [[11, 11, 2.8, 2.1], [22, 9, 2.1, 2.7], [17, 18, 2.6, 1.9], [26, 15, 1.5, 1.6], [8.5, 17, 1.5, 1.3], [12, 38.5, 1.7, 1.1], [22, 39, 1.6, 1.1]].forEach(([x, y, rx, ry]) => a.fill(E(Z(x), Z(y), Z(rx), Z(ry)), 'ink', 0.3));
      if (tier === 1) { a.fill(E(Z(17), Z(13), Z(6), Z(6)), 'white', ball(Z(17), Z(13), Z(6), 0.5)); a.post((oc, px) => { const k = Math.max(1, Math.round(s)); RUB.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'W') px(Z(14) + i * k, Z(10) + j * k, k, k, C.B); })); }); }
      if (tier === 2) for (const k of [-1, 1]) for (let i = 0; i < 5; i++) { const t = i / 4, x = 17 + k * (12 - t * 5), y = 20 - t * 14; a.fill(E(Z(x), Z(y), Z(2.4), Z(1.2), k * (0.9 - t * 0.6)), 'green', ball(Z(x), Z(y), Z(2.4), 0.3)); }
      if (tier === 5) { const st = []; for (let i = 0; i < 10; i++) { const r = i % 2 ? 2.6 : 6, an = -Math.PI / 2 + i * Math.PI / 5; st.push([Z(17 + Math.cos(an) * r), Z(13.5 + Math.sin(an) * r)]); } a.fill(PL(st), 'white', 1); }
      if (tier === 3) a.post((oc, px) => { px(Z(10), Z(44), Z(14), Math.max(1, Math.round(s)), '#5C80EC'); });
      if (tier === 4) a.post((oc, px) => { const k = Math.max(1, Math.round(s));
        for (let i = 0; i < 9; i++) { px(Z(9) + i * k, Z(6) + i * k * 1.6, k, k, '#FFFFFF'); px(Z(19) + i * k * 0.6, Z(6) + i * k * 1.8, k, k, '#FFFFFF'); } });
      if (tier === 5) a.post((oc, px) => { const k = Math.max(1, Math.round(s)); px(Z(8), Z(7), k, Z(8), '#FFF1A6'); });
    });
    if (tier !== 4 && tier !== 5) return cup;
    // «Легенда рынка» и золотой: лучи, свечение и искры вокруг
    const pad = Math.round(Z(14)), w = cup.width + pad * 2, h = cup.height + pad * 2, out = mk(w, h), o = out.getContext('2d');
    const img = o.createImageData(w, h), d = img.data, cx = w / 2, cy = pad + Z(14), R = Math.min(w, h) / 2;
    const ray = tier === 5 ? rgbOf('#FFF1A6') : rgbOf('#D5E2FF'), glow = tier === 5 ? rgbOf('#FFC81E') : rgbOf('#3BE37F');
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = x - cx, dy = y - cy, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx), i = (y * w + x) * 4;
      const inRay = (((an + Math.PI) / (Math.PI * 2) * 12) % 1) < 0.42, th = B8[y & 7][x & 7];
      let col = null;
      if (r < R * 0.62 && th < (1 - r / (R * 0.62)) * 44) col = glow;
      else if (inRay && r < R && th < (1 - r / R) * 30) col = ray;
      if (col) { d[i] = col[0]; d[i + 1] = col[1]; d[i + 2] = col[2]; d[i + 3] = 255; }
    }
    o.putImageData(img, 0, 0); o.drawImage(cup, pad, pad);
    const k = Math.max(1, Math.round(s)), sp = (x, y, col) => { o.fillStyle = col; o.fillRect(x, y - 2 * k, k, 5 * k); o.fillRect(x - 2 * k, y, 5 * k, k); };
    [[0.12, 0.2, C.W], [0.88, 0.32, tier === 5 ? C.Y : C.E], [0.18, 0.72, tier === 5 ? C.Y : C.E], [0.84, 0.78, C.W], [0.5, 0.06, C.W], [0.06, 0.48, C.W], [0.95, 0.55, C.W]].forEach(([fx, fy, col]) => sp(Math.round(w * fx), Math.round(h * fy), col));
    out.pad = cup.pad + pad; out.inner = [pad, pad];
    return out;
  });
}
function starArt(r) {
  return cachedArt('star' + r, () => art(r * 2 + 2, r * 2, a => {
    const pts = (rr, ri) => { const p = []; for (let i = 0; i < 10; i++) { const rad_ = i % 2 ? ri : rr, an = -Math.PI / 2 + i * Math.PI / 5; p.push([r + 1 + Math.cos(an) * rad_, r * 1.08 + Math.sin(an) * rad_]); } return p; };
    a.fill(PL(pts(r, r * 0.46)), 'yellow', lin(0, 0, r * 2, r * 2, [[0, 1], [0.5, 0.7], [1, 0.15]]));
    a.fill(PL(pts(r * 0.58, r * 0.27)), 'yellow', lin(0, 0, r * 2, r * 2, [[0, 0.55], [1, 0.95]]));
  }));
}
function towerArt(th) {   // Останкинская телебашня: ноги-арки, конус, «Седьмое небо», полосатая антенна
  return cachedArt('tower' + th, () => art(48, th, a => {
    const cx = 24, base = th, shaftTop = th * 0.42, podY = th * 0.38, mastTop = th * 0.2;
    const sh = (x0, x1) => lin(x0, 0, x1, 0, [[0, 0.25], [0.3, 0.95], [1, 0.15]]);
    a.fill(PL([[cx - 17, base], [cx - 6.5, base - 30], [cx + 6.5, base - 30], [cx + 17, base]]), 'tower', sh(cx - 17, cx + 17));
    for (const k of [-11, -3.5, 3.5, 11]) a.fill(PATH(c => { c.moveTo(cx + k - 2.2, base); c.lineTo(cx + k - 1.6, base - 12); c.quadraticCurveTo(cx + k, base - 17, cx + k + 1.6, base - 12); c.lineTo(cx + k + 2.2, base); c.closePath(); }), 'tower', 0.02);
    a.fill(PL([[cx - 6.5, base - 30], [cx + 6.5, base - 30], [cx + 2.4, shaftTop], [cx - 2.4, shaftTop]]), 'tower', sh(cx - 6, cx + 6));
    for (const f of [0.82, 0.72, 0.62, 0.52]) { const y = th * f, w = 2.4 + (6.5 - 2.4) * ((y - shaftTop) / (base - 30 - shaftTop)) + 1.6; a.fill(RR(cx - w, y, w * 2, 2, 0.5), 'tower', 0.95); }
    a.fill(RR(cx - 10, podY - 2, 20, 3, 1), 'tower', 1);
    a.fill(RR(cx - 9, podY + 1, 18, 7, 1), 'tower', 0.05);
    a.fill(RR(cx - 10, podY + 8, 20, 2.5, 1), 'tower', 0.9);
    a.fill(RR(cx - 8, podY + 10.5, 16, 3, 1), 'tower', 0.45);
    a.fill(PL([[cx - 2.2, podY - 2], [cx + 2.2, podY - 2], [cx + 1.6, mastTop], [cx - 1.6, mastTop]]), 'tower', sh(cx - 2, cx + 2));
    a.fill(RR(cx - 4.5, mastTop - 1, 9, 2.5, 0.5), 'tower', 0.95);
    a.post((oc, px) => {
      for (let y = Math.round(mastTop) - 1; y > 2; y -= 1) { const seg = Math.floor((mastTop - y) / 6) % 2; px(cx - (y > mastTop * 0.5 ? 1 : 0), y, y > mastTop * 0.5 ? 2 : 1, 1, seg ? '#284cb2' : '#143897'); }
      for (let x = cx - 8; x < cx + 8; x += 2) px(x, podY + 3, 1, 3, '#4f74cb');
    });
  }, { outline: null, pad: 2 }));
}
const planeArt = () => cachedArt('plane', () => art(30, 10, a => {
  a.fill(PL([[1, 1], [4, 1], [8, 5], [4, 5]]), 'white', 0.7);
  a.fill(E(15, 6, 13.5, 2.6), 'white', lin(0, 3, 0, 9, [[0, 1], [1, 0.45]]));
  a.fill(PL([[12, 7], [19, 7], [14, 10], [11, 10]]), 'white', 0.5);
  a.post((oc, px) => { for (let x = 9; x < 25; x += 2) px(x, 5, 1, 1, '#5C80EC'); px(26, 5, 2, 1, '#5C80EC'); });
}, { outline: null, pad: 1 }));
const ufoArt = () => cachedArt('ufo', () => art(42, 20, a => {   // крупная зелёная тарелка
  a.fill(E(21, 8, 9, 7.5), 'crystal', ball(19, 6, 9, 0.35));
  a.fill(E(21, 13, 20.5, 5), 'green', lin(0, 8, 0, 18, [[0, 1], [0.45, 0.75], [1, 0.15]]));
  a.fill(E(21, 12.2, 17, 1.6), 'green', 0.95);
  a.fill(E(21, 17.4, 8, 2), 'green', 0.2);
}, { outline: C.K, pad: 2 }));
// кайдзю на телебашне — сгенерирован в Krea (вариант 3) + лист поз в Nano Banana Pro (прыжок, карабканье ×2, рёв),
// шест убран и переведён в пиксели скриптом kaijusheet.js. Свой мультяшный персонаж «в духе» фильмов о гигантских ящерах.
const KAIJU = {"pal":{"K":"#10172A","d":"#24452F","g":"#3D7346","m":"#5E9A5A","l":"#86BF72","y":"#C9D584","c":"#F1E7C4","r":"#D8545C","R":"#8E2A35","W":"#F7F7F2"},"frames":[{"w":79,"h":67,"rows":["....................................................KKKKKKKKK..................","..................................................KKggggggdmKKKKKK.............",".................................................KggmmmmmmmKKmKggmK............","................................................KgmmmmmmmmmmmKmmgmmK...........","................................................KmmmgdKKmmmmmmgmmgmK...........","................................................KmmmgdKyKggmmmKmmKmK...........","...............................................KgmmmgKcccKKgggKggKKK...........","...............................................KmmmmgKcccKKKKKggKKKKK..........","..............................................KmmmmmmKKcccKKmgggmmmmmKmK.......","..............................................ggmmmmmmmddddmmmmmmgmmmmmmK......",".............................................KmggmmmmmmmmmmmmmmmmggmmmmmK......",".............................................KmmmmmmmmmmmmmmmmmmmmKmmmmmK......",".............................................KmgmmmmmmmmmmmmmmmmmmmmmmmmK......",".............................................KmmmmmmmmmmmmmmmmmmmmmmmmmmK......","...........................................KKKmmmmmyyKKKKKKmmmmmmmmKKKKK.......","...........................................KlKgmmglllKRKKKKyKKKKKKK.KlKK.......","..............................KKK..K....K..KyKgmmgllllKKRRRRRKKKWK...KK........","..............................KccKKWK..KWK.KyggmmglllllKRKRRRRRKKKd............","..............................KcccclyK.KccKKKggmmmlllllyKKKrrRrKKKK............","...............................KyKllyKKccgcKKgggmmdmlllllKKrrKKrKKKd...........","..............................KlKWKdKlKcgggKgmmgmmgdgllllllKKWKrrKKK...........","..............................KyKcccKyyKggKKmgmmmmmggdKmllllKKKKKKKK...........","..............................KyKccccKyyggKmmmmmmmmggggKmmlyyyyllllK...........","............................KKyKKWgccccWKKmmmmmmmmmmggggdKmyllllyyK.....KKKK...","...........................KyyyKKWgggcgcKmmmKKKmmmmlmgggggKKKKKKKd...KKKmmlKK..","............................yyyKccgggggKmmmmmmmmKmmllmgKKKKK....KKKKmmmKmdKcKK.",".............................KylKcggggKKmmmmmmmmmmKKKKKmmmmKKKKKgggmmmmmKgKKKWK","..............................ylKKggggKmmmmmmggmmmmmmmmmmmmcKggggmmmmmgmWKgggWK","..............................KKWWyyKKmmmmmmmmmmmmmmmmmmdgKcKgggmmmmmgKgWKggKKK","...........................KKKccKKKKKmmmggmmmgmmmmmmmmmmmmKKKggmmmmggggKKKgggK.","............................KccggcKKmmmmgggmmmmmmmmmgmmmKKcKKgggmggggggggKKKcK.","............................KcgggKKmgmmmgKgggmmmmmmmgmmmKKKWKgggggggggKKg..KKK.","..........................KKWWggdKmmmmmmggKgggggggggggdgcKcKgggggggKKK.........","..........................lyKlggKmmmmgmmmggKgggggggggKKKKcKggggggKK............",".........................KldlyyKmmgmgmmmmmgggKKggKKKKglmKKKgKKKK...............","........................KcKKKyKgmmmmmmmmmmgggggKKyyyyymmmmKK...................","...........KK...K...KK..KWlmmKggmmmmmmmmmmmmggmmlyyyyyyllyK....................","..........Kyyy.KcK..KWK.KllKKgggmmmmmmmmmmmmggllmmyyyyyyyK.....................","......K.KKKKKKKmyy.KWcWKKlKgggggggmmmmmmmmmmmyllllmmylyyyK.....................",".....KKKmmmmmmgKKKKKKllKKKmgggggmmmmmmmmmmmmmyyyllllmmmmlK.....................","...KKmmmmmmmdgmmmmKKKKKmgmgggKggmmmmmmmmmmmmyyyyyyllllllyK.....................","..KmmggggmmmmggmmmmmmmgmmgggKgmmmmmmmmmmgmllllmmyyyyylllK......................",".KmgggggggggmmmmmmmgmgmmmgggKgmmmmmmmmmmgmllllllmmyyyyylK......................","KKggggmgggggggmmmmmmgmmmmggKggmmmmmmmmmmmymllllylllmmmmmK......................","KgggKKKKmmmmgggggmmmmmmggggKgmmmmmmmmmmmKmymyllllllyyyyK.......................","KggK.....KdKgmmggggmmmggggKggmmmmmmmmmmmKmymmmllllyllllK.......................","............KKmmmgggggggggKggmmmmmmmgmmmKmmmmmmmmmmmmmgK.......................","..............KgmmggmmgmmgKggmmmmmggmmmmKmmmmmmllmllymK........................","...............KdmmmmmmgmKgggmmmmgmmmgmmKggmmmmmmmmlgKK........................",".................KKmgmmgmKgggmmmmgmmmgmmKmmggmmmmmmmKgK........................","...................KKdmgKKgggmmmmmmmmmmKmmmmmggggmmKggK........................","......................KKKdggggmmmmmmmmmKggmmmmmmgKKggg.........................",".....................KgggggggggmmmmmmmdKmmggmggKKggggK.........................",".....................KggggggggggmmmmmKKmmmmmdKKggggggK.........................","....................KggggggggggggggggKKKKKKKKgggggggK..........................","....................KgggggggggggggggK.KggggggggggggK...........................","....................KggggggggggggKKK.KKgggggggggggKK...........................","...................KggmmgggggKKKK....KgggggggggKKK.............................","...................KmmmmmggggK.......KgggggKKKK................................","...................gmmmmmmmgg........KggggggK..................................","..................KgmmgmmmmmK........KggggggK..................................","..................KccKdmmgmmK.......KgggggggK..................................","..................KcKKlmKKggK.......KgggKgggK..................................","..................KK.KlcKKWK........KyyKKdKK...................................",".....................KccKccK........KyyKyKyK...................................",".....................KKKKcK.........KKKyKKg....................................",".........................K.............K......................................."],"gripX":43},{"w":48,"h":96,"rows":["................................................","................................................","................................................","................................................","................................................","................................................","................................................","................................................","................KdgggggmmKKKKK.........KK.KWW...","..............KmmmmmmmmKgmmKggK.......KcKmmWK...","..............ggmmmmmmmmKKmmKgmK.....KmddmmKK...",".............gmmmmmmmmmmmmmgmKmmK....KmKmmdKKcK.","............KgmmmgmmKmmmmmmggmmgK....gmmmmmmgcK.","............KmmmmggKKggmmmmKggggK...Kgmmmmmmg...","...........KmmmmmgKyyyKKgggdmKKKKK..Kmmmmmmmm.K.","...........KmmmmmgKcccKKKKKdmmmmmmdKmmmmmmmmm.K.","...........KmmmmmmdcccKKKmmmmmmmmmmKmmmmm.mmg...","..........KmmmgmmmgKyWWcmmmmmmmmmmKmmmmmm.mgd...","..........KmmggmmmmmmmmmmmmmmmmKmKmmmmmmm.KK....","..........KmgmmmmmmmmmmmmmmmmmmmKmmmmmmmm.Kg....","..........KmmmmmmmmmmmmmmmmmmmmKmmmmmmmmg.......","..........KgmmmmmKKKmmmmmmmmmmKmmmmmmmmmg.......","...........dmmmmglllKKKKKKmmmKmmmmmmmmmgg.......","...........KmmmgllllyKdKcKKKKKmmmmmmmmgg........","...........KmmmglllllyyKKmmKKmmmmmmmmggK........","...........KKmmgglllllllyyKmmmmmmmmmmgK.........","..........KyKmmmglllllllKKmmmmmmmmmmgg..........",".........KllKgmmgdmmllmKmmmmmmmmmmmggK..........","..........KllKgmmggKggKmmmmmmmmmmgggK...........","...........KyKgmmgggKmmgggmmmmmgggggK...........","......KKKKKKKKgmmmmmmmmmmmgmmmmggggK........K...","......KWyycWlKgmmmmmmmmmgmmmmgggggK........KKmK.",".......KcccggKgmmmmmmmmmmgmmggggKK.....K..KWWW.K",".......KKcgggKmmmmmmmmmmmmmggggKKKKKKKKK.cKKKm.K","..KKKKKKKKcggKmmmmmmmmmmmgggggKKgggggmmm..KKKK.K","..KWWycKlKKyyKmgmmmmmmmgggggKKmKggggmmmm...Kll.K","...ccKKcKKyKKmgmgmmmmmgggggKmmmmKgggmmmm...KKK.K","...cKWcccWWcKmmgmmmmmmggggKmmmmyKgggmmmg...KW..K","....yKcgggWcKmgmmmmmmmgggKgmmllyKggggmgg....K...","....KKWggggKKmmmmmmmmmmggggmylllmggggggg........","..KKWWWggggKmmmmmmmmmmmggggmmmmlyKKKKK..........",".KgKccccgggKmmmmmmmmmmmmmgmyyyyyyK..............","KlllKKKcmlmdmmmmmmmmmmmmmmlyyllllK..............","KKllllKKccKgmgmmmmmmmmmmmmlllyyyylK.............","..KKyKWWKKKgmgmmmmmmmmmmmmmlllyymyK.............","....KKWggKggmmmmmmmmmmmmmlyyyyyyyyK.............","....yccggKmmmmmmmmmmmmmmmyyyyyyyyyK.............","...yccgggKgmmmmmmmmmmmmmmlllllllyyK.............","..KyccggKggmmmmmmmmmmmmmmmmllyyyymKKK...........","...KKcWgKggmmmmmmmmmmmmmmlmmmmmmmlKggd..........",".....KyyKgggmmmmmmmmmmmKKKKKKlllllKgggK.........","......KKKggdmmmmmmmmmdmmmmmmmKKlymKgggg.........","......KcKggggmmmmmmgmmmmmmmmmmmKgKgggggK........",".....KccKggddmmmmmmmmmmmmmmmmmmmdKgggggg........","....KcWgKgggggmmmmmmmmmmmmmmggmmmmKggggg........",".....KlgKgggggmmmmmmmmmmmmgmmmmmmmKKgggg........","......KyKggggggmmmmmmmmmmmgmmmmmmmgKgggg........",".......KggggggggmmmmmmmmmmmmgmmmmmgKgggg......K.","......Kggggggggggmmmmmmmmmmmmmmmmggggggg......K.",".....KlKgmmgggggggggmmmmmmmmmmmmggggKggg........",".....KlKmmmgggggggggggmmmmmmmmmgggggKggg........",".....KlKmmmmggggggggggggggggggggggggKggg........","......KKmgmmmggKggggggggggggggggggggKKgg........",".......KmmgmmmggKdgggggggggggggggggggKKK........",".......KgggmmmggmmKKggggggggKKgggggggmmm........",".......KmmmmmmggmmmmKKKKKKKKggggggggmmmmmWKK....","......KKmmmmmmggmggmmK......ggggggggmmmmdKWK....",".....KlKmmmmmmgmmmmgK.......KggggggmmmmmmWKK....",".....KyKmmmmmmmmmmmmK.......KggggggmmmmddcWK....","......KKmmmmmmmmmmmmK........gggggggmmmmKyyK....",".......KmmmmmmmlgggmK.........KKKKKggggcK.K.....","........KmmgmmmmllmmK..............KKKKKK.......",".......KgmmgmmmmlllmK...........................",".......KKmgggmmmlyymmK..........................",".......KKgmmgmmmmmmllK..........................","........KggmmmmmmllllgK.........................",".........KgmmmmmmmllllK.........................","..........KgmmmmmmlllllK........................","..........KKggmmmmmmmyyl........................","...........KKgmmmmmmyyllK.......................","............KggmmmmmmllmmK......................",".............KgggmmmmmmlllK.....................","..............KKggdmmmmmllll....................","................KKgggmmmmmllm...................",".................KKgggggmmmlml..................","...................KgggggmmmllK.................","....................KKgggggmllK.................","......................Kgggggmlm.................","........................KgggmmlK................",".........................KggmmlK................","..........................KggmlK................","..........................KggglK................","...........................KgggK................","...........................KggKK................","...........................KggK.................","............................KK.................."],"gripX":43},{"w":45,"h":96,"rows":[".........................................K...",".........................................K...",".........................................K...",".........................................K...",".....................................K..KK...","....................................KK.KgWK..","...................................KcK.mmKK..","...................................KKmmggmd..","................mKKKgggKKKKKK......KmmmmmmK..","..............KmmmmmmmmmKmKgKK....KmmmmmmmK..",".............KgmmmmmmmmmKmmgggK...Kmmmmmmgg..","............KgmmmmmmmmmmmmmmKmmK..Kmmmmmmmg..","............KmmmmggKKggmmmdmmmmK.KKmmmmmmmg..","...........KmmmmmgKyyKKgmmKgmKmK.Kmmmmmmm....","...........mmmmmmgKcccKKgKggKKKKKKmmmmmmg....","..........KmmmmmmgKcccKKKggggmggKmmmmm..K....","..........KmmmmmmmgKccWWKmmmmmmgKmmmmm..K....",".........KmmmmmmmmmdddddmmmmmmmKmmmmmm.......",".........KmmmmmmmmmmmmmmmmmmmgKmmmmmmm.......",".........KmgmmmmmmmmmmmmmmmmmgKmmmmmmg.......",".........KmmgmmmmmKKdmmmmmmmmKmmmmmm.g.......",".........KmmmmmmmdlmKKKKKgmmmKmmmmmm.g.......","..........KmmmmmmlllKKKKyKddKmmmmmmg.g.......","..........KmmmmgyylllKlKKKdKmmmmmmmg.K.......","..........KmmmmgyyllllllllKmmmmmmmgg.........","..........KgmmmgglyllllllKmmmmmmmmgg.........","..........KdgmmggKmllllKKmmmmmmmmggg.........",".........llKggmmggKmmmKmmmgmgmmmgggK.........",".........KlKgmmmgggKgKmmmgmmmmmgggg..........","..........KKggmmmggggmmmmmmggmmgggK..........",".......KKKKKgggmmmmmmmmmmmmmmmggggK..K.......","......KcccWKggmmmmmmmmmmmmmmmggggK...g..d.gK.","......KcccmKmgmmmmmmmmmmmmmmggggK..K.mmKccdmK",".......dccgKmgmmmmmmmmmmmmmggggKg.KK.WWKKKmmK","....KKKyccWKmmgmmmmmmmmmmmggggKKKKgg..WKKmmmK",".KKKccKKlKKydmggmmmmmmmmmggggKmKgggg...KWWgmK","..KcKKgKKKKKgggmmmmmmmmmggggKmmmKggm...KK.gK.","..KWKccccccKgmgmmmmmmmmmmggggmyyKggm...KW.gK.","...KKccggggKmmmmmmmmmmmmmgggglllKggg....K.K..","....KclggggKmmmmmmmmmmmmmmggmyllKggg.........","...KKcgggggKmmmmmmmmmmmmmmmmyymmKggg.........",".KKycccgggKmmmmmmmmmmmmmmmmmlyyyyKKK.........","KyyyKKcylgKmmmmmmmmmmmmmmmmmlylllK...........","KyylllKKcKgmmgmmmmmmmmmmmmmmmmmmlK...........",".KKylKccKKmmmmmmmmmmmmmmmmmlyllllK...........","...KKKcggKmmmmmmmmmmmmmmmKKKKKdKlK...........","....KKcggKmmmmmmmmmmmmdmmmmmmmmgKK...........","...KccggggmmmmmmmmmmdmmmmmgmmmmmmK...........","..KWccggggmgmmmmmmmmmmmmmmmmgmmmggK..........","...KKccgggggmmmmmmmmmmmmmmmdmmmmgggK.........",".....cKyKggmmmmmmmmmmmmmgmgmmmmmgggK.........","......KKKgggmmmmmmmmmmmmmmgmmmmmgggK.........","......KKKggggmmmmmmmmmmmmmmmmmmgggggK...K.K..",".....KKWggggggmmmmmmmmmmmmmmmmggggggKK.KmWcK.","....KKccggggggmmmmmmmmmmmmmmggggggggKKmmmccWK",".....KcggKgggggmmmmmmmmmmmggggggggggdmmmgKKK.","......KyKKggggggggmmmmmmgggggggggggggmmmmccK.",".......KKgggggggggggggggggggggggggggmmmmlKKK.",".......KKgggggggggggggggggggKgggggggmmmglWK..",".......KKggmmgggggggggggggggKKgggggmmm.gdycK.","......KyKKmmmmggggggggggggKKKKgggggg.g.gK.K..","......KyKKmmmmmgKKggggggKKKggggKgggg.g.K.....",".......KKKmgmmmgggmKKmmK...gggggKggg.K.......","........KKgmmgmmggmmmmdK...KgggggKKK.........",".........KggmmmmmgmmmmK.....Kggggggg.........","........KdmmdmmmmggmmmK.....Kggggggg.........",".......KKKmmmmmmmmgmmmK.....Kggggggg.........",".......KyKgmmmmmmmmmmmK.....Kggggggg.........","........yKgmmmmmmmlmmmK.....KKgggggg.........","........KKKmmmmmmmmmmmmK......KKKKgg.........","..........KmmmmmmmmllmmK..........KK.........",".........KKmmgmmmmmllmmK.....................",".........KyKmmgmmmmmllldK....................","..........KgggmmmmmmmmylK....................","...........KKgmgmmmmmllllK...................",".............ggmmmmmmmllllK..................",".............mKmmmmmmmmllmyK.................",".............KKgmmmmmmmmmyyyK................",".............KKKggmmmmmmmylllK...............","................KggggmmmmmlllmK..............",".................KggggmmmmmmmmmK.............","...................ggggggmmmmllK.............","....................KKggggmmmmllK............","......................ggggmmmmllgK...........",".......................KggggmmmllK...........",".........................KgggmmlllK..........","..........................KgggmmllK..........","...........................KggmmllK..........","...........................KggmmggK..........","............................KgmmggK..........","............................KgmmmdK..........","............................KgmmgK...........","............................KgmggK...........","...........................KggggK............","...........................KgggK.............","............................KKK.............."],"gripX":39},{"w":49,"h":83,"rows":[".........................KKKKK...................","......................KKKmmmmKK..................","...................KKKmmKmmmmmmK.................","................KmmmmmmmKmmmmmmmK................",".............KKgmmdKmmmmmmmmggggK................","............KmmmmmmgmmmmmmgKKKKKK................","...........KmmmmmmmmmmmmmKKRRKcyK................","..........KmmKgggdgmmmmgKcKRRRKWK................","..........mmgKKKKmmmmmmKKcKRRRdK.................",".........KmmKmmKmmmmmmgKKKRRRRcK.................",".........KmmgmdmmmmmmgKKRRRRRKK..................",".........KmmmmgmmmmmmKKKRRRRRKK..................",".........KmmmmmmmmmmmKKdKRRRRK...................","..........gmmmmmmmmmKKKKKKRRRKK..................","..........KmmmmmmmmKKKKKKKKKdKKK.................","..........KgmgmmmmKRKKKKKKRRRRKlKK...............","..........KgmmmmmKRRKKKRRRRrrrKlKc...............","..........KggmmmKyyRKRRRrrrrrrrKWKK..............","...........gmmmmllllKRKKrrrKrrrRKKK..............","...........KgmmmllllllKKKrKWKrrRKlK..............","............ggmmmllllllllKKKKKKlymK..KKgmK.......","............Kggmmmlllllllllllyylmm.K.mWcmmK......","............KKgmmmgllllllllllmmmlK...KKgmmmK.....","...........KyKggmmggKmmggmmmmmKKK..c..KK.mmK.....","...........yyKmmmmmggKggggKKKdK....K.KWm.mmK.....","............KgmgmmmmmmggggggggKKKK.g.KKK..gK.....",".........KKKKKmmggmmmmmmggggggKggg.g.WWW..gK.....",".........WccccggmmmmmmmmmmmmmmKggg.g.Kmm..K......",".........KccKKggmmmmmKKglmmmmmmKgg....KK..K......","......KKKKcggKmmmmmmmmmKKKlllllKgg...KKK.........","...KcclygKccdKmmmmmmmmmmmmKKllllKK.mmmmm..K......","...KcKlKgcKKlKmmmmmmmmmmmmmgKKKdKmmmmmmmm.K......","...KylccKKcdKgmmmmmmmmmmmmmmmmmmmmmmmmmmm.K......","....KKccclyyKgmgmmmmmmmmmmmmmmmmmmmmmmmmmmK......","....KKcggggyKmgmmmmmmmmmmmmmmmmmmmmmmmmmmmK......","..gKKKcgggggmmmmmmgggmmmgmmmmmmmmmmmmmmmmK.......",".KyKccccgggKmmmmmmgggggmmmmmmmmmmmmg.ggggK.......","KyyyKKdygggKmmmmmmgggggggmmgmgmmgggK.KKKK........",".KyylyKmcWKgmmmmmmmgKKgggggggggggKK..............","..KllKKKKKKmmmmmmmmmggKKdggggggKKd...............","...KlKcyccgmmmmmmmmmmggggmmmmmmmmK...............","....KKcgcKmmgmmmmmmmmmggmmmmmmmmmm...............","...KWWcggdmmmmmmmmmmmmmmmymmmmmmll...............","..KccgggKmgmmgmmmmmmmmmmmllllllyyl...............",".KcccgggKmmmgmmmmmmmmmmmllllylllll...............","..KKcKggdmmmmmmmmmKKKKKKKKKyllllll...............","....KyylggmmmmmmmKgmmmmmmmmmKlllmm...............",".....KKKKggmmmmmgmmmmmmgmmmmmKyymK...............","......KKKggmmmmgmmmmmmmgmmmmmgKlmK...............",".....KcgKgmmmmmmmmmmmggmgmmmmgKlmK...............","....KcggKgmmmmmmmmmmmmmgmmmmmggKKg.......KK......","....KcgKKgmmmmmmmmmmmmmmmmmmmgggKg.......ggK.....",".....KyKgggmmmmmmmmmmmmmmmmmggggKg...KK..yKK.....","......KKggggmmmmmmmmmmmmmmmggggggK...cWK.KKgK....","......lKgggggmmmmmmmmmmmmggggggggKKm.KKK.KyyK....",".....KlKgggggggmmmmmmmmgggggggggggmmmWWW.KKKK....","....KylKgggggggggggggggggggggggggmmmmKKK.KKKK....",".....KyKgmgggggggggggggggggggggggmmm.WWK.KyK.....","......KKmmgggggggggggggggggggggggmmg.cWW.KK......",".......KmmmgggggggggggggKdggggggmmmg.gKK.........",".......KgmmmgggKKggggggdKKKggggggggg.K.......KK..","......KKgmmmmggggKKKKKKK...KgggggggK.........KgK.",".....KyKKmmmgmgggmmmmmmK....KggggKK..........KmdK","......KlKgmmgmmgggggmmgK.....KggdK...........mmgK","......KlKgmgmmmmgmmmmgmK......KKK............mmgK",".......KKmmgmmmmgmmmmmmK.....................mmgK","........KgmmmmmmmmmmmmmKK...................KmmgK",".........KmmmmmmmmmmmgmmK..................KmmmgK",".........KgmmgmmmmmmmllllK.................KlmggK",".........dKggmmmmmmmllllllK...............KlmmggK",".........yKggmmmmmmmlllllmlKK...........KKllmgggK","..........KKgmmmmmmmmmlllllldKK......KKKgylmmggg.","...........KKmmmmmmmmmmmlllyymmKKKKKlKlyymmmmggK.",".............ggmmmmmmmmmyyyylmlllllllllmmmmmggg..",".............KggmmmmmmmmmmllmlllllllllmmmmmgggK..",".............KKggmgmgmmmmmmmmllllllmmmmmm.gggK...",".............KdKgggmmmmmmmmmmmmmmmmmmmmmm.gggK...","................Kgggggmmmmmmmmmmmmmmmmgg..gKK....",".................KKgggggggmmmmmmmmmm.ggg..K......","...................KKggggdgggggggggg.ggg.........",".....................KKKgggggggggggg.gKK.........",".......................KKKKdggggdgdK.K...........","........................g..KKKKKKKKK............."],"gripX":38}]};
const KAIJU_FR = { leap: 0, climb1: 1, climb2: 2, roar: 3 };
function kaijuArt(name) {
  return cachedArt('kaiju' + name, () => {
    const F = KAIJU.frames[KAIJU_FR[name]], pad = 2, cv = mk(F.w + pad * 2 + 10, F.h + pad * 2), o = cv.getContext('2d');
    F.rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { o.fillStyle = KAIJU.pal[ch]; o.fillRect(pad + i, pad + j, 1, 1); } }));
    if (name === 'roar') [[1.02, 0.08], [1.08, 0.13], [1.04, 0.19], [1.12, 0.06], [1.14, 0.17]].forEach(([fx, fy], k) => { o.fillStyle = k % 2 ? '#F7F7F2' : '#C9D584'; o.fillRect(pad + Math.round(F.w * fx) - 6, pad + Math.round(F.h * fy), 3, 1); });
    cv.pad = pad; cv.grip = [pad + (F.gripX ?? F.w * 0.7), pad + F.h * 0.35]; return cv;
  });
}
function nightSkyArt(w, h) {
  return cachedArt(`night${w}x${h}`, () => {
    const c = mk(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
    const stops = [[0, '#04061A'], [h * 0.4, '#0A1240'], [h * 0.8, '#1A2A6E'], [h, '#2E46A8']], cols = stops.map(s => rgbOf(s[1]));
    for (let y = 0; y < h; y++) {
      let k = 0; while (k < stops.length - 2 && y > stops[k + 1][0]) k++;
      const tt = Math.max(0, Math.min(1, (y - stops[k][0]) / (stops[k + 1][0] - stops[k][0])));
      for (let xx = 0; xx < w; xx++) { const cc = tt * 64 > B8[y & 7][xx & 7] + 0.5 ? cols[k + 1] : cols[k], o = (y * w + xx) * 4; d[o] = cc[0]; d[o + 1] = cc[1]; d[o + 2] = cc[2]; d[o + 3] = 255; }
    }
    x.putImageData(img, 0, 0);
    const r = (() => { let s = 99; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
    for (let i = 0; i < Math.round(w * h / 900); i++) {                                   // звёзды
      const sx = Math.floor(r() * w), sy = Math.floor(r() * h * 0.85), big = r() < 0.12;
      x.fillStyle = r() < 0.2 ? '#FFF1A6' : r() < 0.5 ? '#A9C4FF' : C.W;
      if (big) { x.fillRect(sx, sy - 1, 1, 3); x.fillRect(sx - 1, sy, 3, 1); } else x.fillRect(sx, sy, 1, 1);
    }
    return c;
  });
}
const planetArt = () => cachedArt('planet', () => art(46, 26, a => {
  a.stroke(E(23, 14, 21, 5, -0.12), 'crystal', 0.55, 2);
  a.fill(E(23, 13, 10, 10), 'white', ball(23, 13, 10, 0.2));
  a.stroke(PATH(c => { c.ellipse(23, 14, 21, 5, -0.12, Math.PI * 0.02, Math.PI * 0.98); }), 'crystal', 0.8, 2);
  a.post((oc, px) => { px(17, 9, 10, 1, '#BCC9EE'); px(16, 17, 12, 1, '#7C8FCC'); });
}, { outline: null, pad: 1 }));
// вторая планета — бледно-голубая с полосами (красная выбивалась из ночной палитры)
const marsArt = () => cachedArt('icy', () => art(18, 18, a => {
  a.fill(E(9, 9, 8, 8), 'crystal', ball(9, 9, 8, 0.1));
  a.post((oc, px) => { px(3, 6, 12, 1, '#7FA0FF'); px(2, 10, 14, 1, '#7FA0FF'); px(4, 13, 10, 1, '#5C80EC'); });
}, { outline: null, pad: 1 }));
const moonArt = () => cachedArt('moon', () => art(22, 22, a => { a.fill(E(11, 11, 10, 10), 'white', ball(11, 11, 10, 0.45)); a.erase(E(16, 8, 9, 9)); }, { outline: null, pad: 1 }));
const rocketArt = () => cachedArt('rocket', () => art(14, 26, a => {
  a.fill(c => { c.beginPath(); c.save(); c.translate(7, 13); c.rotate(0.5); c.moveTo(0, -13); c.quadraticCurveTo(5, -6, 4, 8); c.lineTo(-4, 8); c.quadraticCurveTo(-5, -6, 0, -13); c.restore(); }, 'white', lin(0, 0, 14, 0, [[0, 0.5], [0.4, 1], [1, 0.4]]));
  a.fill(c => { c.beginPath(); c.save(); c.translate(7, 13); c.rotate(0.5); c.moveTo(-4, 4); c.lineTo(-7, 11); c.lineTo(-3, 8); c.moveTo(4, 4); c.lineTo(7, 11); c.lineTo(3, 8); c.restore(); }, 'red', 0.6);
  a.fill(c => { c.beginPath(); c.save(); c.translate(7, 13); c.rotate(0.5); c.ellipse(0, -3, 2, 2, 0, 0, 7); c.restore(); }, 'blue', 0.5);
}, { pad: 1 }));
function cloudArt(r, key = 'cloud') {
  return cachedArt(`cl${r}${key}`, () => art(Math.round(r * 4.6), Math.round(r * 1.7), a => {
    const cx = r * 2.3, cy = r;
    [[0, 0, r], [-r * 0.9, r * 0.25, r * 0.7], [r * 0.95, r * 0.2, r * 0.75], [r * 1.7, r * 0.45, r * 0.45], [-r * 1.6, r * 0.5, r * 0.4]].forEach(([bx, by, br]) =>
      a.fill(E(cx + bx, cy + by, br, br), key, lin(0, cy - r, 0, cy + r * 0.7, [[0, 1], [1, 0.1]])));
    a.erase(RR(0, cy + r * 0.62, r * 4.6, r * 2));
  }, { outline: null, pad: 1 }));
}
