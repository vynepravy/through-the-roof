'use strict';
// ================= экран =================
let W = 270, H = 520, K = 2, ROOF = 400, Y0 = 46, DY = 60;
const LANES = 4;
let LW = W / 4;
const laneX = i => i * LW + LW / 2;
const buf = mk(W, H); let b = buf.getContext('2d');
const scr = document.getElementById('game'), sc = scr.getContext('2d');
const view = { x: 0, y: 0 };
let skyCv = null;
function buildSky(w, h) {
  const c = mk(w, h), x = c.getContext('2d'), img = x.createImageData(w, h), d = img.data;
  const stops = [[0, '#0735bf'], [h * 0.3, '#225ee2'], [h * 0.6, '#5482ef'], [h * 0.86, '#8EAAF4']], cols = stops.map(s => rgbOf(s[1]));
  for (let y = 0; y < h; y++) {
    let k = 0; while (k < stops.length - 2 && y > stops[k + 1][0]) k++;
    const t = Math.max(0, Math.min(1, (y - stops[k][0]) / (stops[k + 1][0] - stops[k][0])));
    for (let xx = 0; xx < w; xx++) { const value=(Math.floor(t*8)+(t*8%1>B8[y&7][xx&7]/64?1:0))/8;
      const o=(y*w+xx)*4;
      for(let j=0;j<3;j++)d[o+j]=cols[k][j]+(cols[k+1][j]-cols[k][j])*value;
      d[o+3]=255; }
  }
  x.putImageData(img, 0, 0); return c;
}

function resize(){
  const rect=$('stage').getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  W=272; LW=W/4;
  H=Math.min(630,Math.max(458,Math.round(W*rect.height/rect.width)));
  ROOF=Math.round(H*.72);
  Y0=43; DY=(ROOF-46-Y0)/5;
  if(buf.width!==W||buf.height!==H){
    buf.width=W;buf.height=H;
    ART.clear();skyCv=null;
  }
  b=buf.getContext('2d'); b.imageSmoothingEnabled=false;
  if(!skyCv)skyCv=buildSky(W,H);
  view.dpr=Math.min(devicePixelRatio||1,3);
  scr.width=Math.round(rect.width*view.dpr);scr.height=Math.round(rect.height*view.dpr);
  K=Math.min(scr.width/W,scr.height/H);
  view.x=Math.round((scr.width-W*K)/2);view.y=Math.round((scr.height-H*K)/2);
  $('sound').style.left=((view.x+(soundX()+4)*K)/view.dpr)+'px';
  $('sound').style.top=Math.max(22,(view.y+16*K)/view.dpr)+'px';
}
function text(str, x, y, { size = 8, color = C.W, align = 'left', shadow = C.K, ctx = b } = {}) {
  ctx.font = `${size}px ${FPX}`; ctx.textAlign = align; ctx.textBaseline = 'top';
  x = Math.round(x); y = Math.round(y);
  if (shadow) { ctx.fillStyle = shadow; ctx.fillText(str, x, y + Math.max(1, size / 8)); }
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}

const KEY='rgby.winter.v1.';

const readValue=k=>{try{return localStorage.getItem(KEY+k)}catch{return null}};
const writeValue=(k,v)=>{try{localStorage.setItem(KEY+k,String(v))}catch{}};
let bestLevel=Math.max(0, Number(readValue('best'))||0);
function recordLevel(){

  bestLevel=Math.max(bestLevel,Number(readValue('best'))||0,G.level);
  writeValue('best',bestLevel);
}
const hide=id=>$(id).hidden=true;
const show=id=>$(id).hidden=false;
// ================= игра =================
let G = null, mode = 'intro', modeT = 0, clock = 0;
function setMode(m) { mode = m; modeT = 0; }
function newGame() {
  G = { level: 1, spots: 5, maxSpots: 5, star: false, caught: 0, goal: 0, items: [], fx: [], pops: [],
    dog: 1, dogX: laneX(1), moveT: 1, catchT: 1, hurtT: 0, shake: 0, half: 0, acc: 0, combo: 0, riseE: 0, awards: [], lastCard: null };

  G.previousBest=bestLevel; recordLevel();
  if (G.star) G.maxSpots = G.spots = 6;
  G.goal = goalFor(G.level);
}
// темп растёт мягко: удовольствие, а не стресс
const goalFor = l => Math.min(18, 6 + l);
// скорость упирается в комфортный потолок, дальше сложнее становится за счёт доли плохого и плотности
const tickMs = l => Math.max(l > 14 ? 190 : 230, Math.round(SPEED0 * Math.pow(0.945, l - 1)) - (l > 14 ? (l - 14) * 8 : 0));
const spawnP = l => Math.min(0.88, 0.62 + 0.02 * (l - 1));
// с первого уровня проблем заметно (треть), до ночи растёт мягко, после 13-го — давление, чтобы партия заканчивалась
const badRatio = l => Math.min(0.62, 0.32 + 0.014 * (l - 1) + (l > 13 ? 0.03 * (l - 13) : 0));
const maxBad = l => l >= 13 ? 3 : 2;                              // одновременно падает не больше 2 (с ночи — 3) проблем: всегда есть свободная колонка

function startGame(){
  sInit(); newGame();scr.inert=false;
  hide('intro');hide('rules');hide('result');show('sound');show('game');

  scr.focus({preventScroll:true});
  sMusic(1); setMode('ready'); last=performance.now();
  $('status').textContent='Уровень '+G.level;
}
function moveDog(lane) {
  if (!G || (mode !== 'play' && mode !== 'ready')) return;
  lane = Math.max(0, Math.min(LANES - 1, lane));
  if (lane !== G.dog) { G.dog = lane; G.moveT = 0; }
}
function spawn() {
  if (Math.random() > spawnP(G.level)) return;
  const free = [...Array(LANES).keys()].filter(l => !G.items.some(it => it.lane === l && it.pos <= 1));
  if (!free.length) return;
  const lane = free[(Math.random() * free.length) | 0];
  let type;
  if (G.party) type = PARTY[(Math.random() * PARTY.length) | 0];
  else if (G.spots < G.maxSpots && Math.random() < 0.018) type = 'bone';
  else if (Math.random() < badRatio(G.level) && G.items.filter(it => ITEMS[it.type].kind === 'bad').length < maxBad(G.level)) { const pool = BAD.filter(k => !ITEMS[k].from || G.level >= ITEMS[k].from); type = pool[(Math.random() * pool.length) | 0]; }
  else type = GOOD[(Math.random() * GOOD.length) | 0];
  const T = ITEMS[type];
  G.items.push({ type, lane, prevLane: lane, pos: 0, born: 0, lt: 1, fast: !!T.fast, zig: !!T.zig, zigDone: false, id: Math.random() * 100 | 0 });
}
function halfTick() {
  G.half++;
  const even = G.half % 2 === 0;
  for (const it of G.items) {
    if (!(even || it.fast)) continue;
    it.pos++;
    if (it.zig && !it.zigDone && it.pos === 2) {
      const opts = [it.lane - 1, it.lane + 1].filter(l => l >= 0 && l < LANES);
      it.prevLane = it.lane; it.lane = opts[(Math.random() * opts.length) | 0]; it.zigDone = true; it.lt = 0;
    }
  }
  const landed = G.items.filter(it => it.pos >= 5);
  G.items = G.items.filter(it => it.pos < 5);
  for (const it of landed) { resolve(it); if (mode !== 'play') return; }
  if (even) spawn();
}
function pop(str, x, y, color) {   // свежие подписи не налезают друг на друга — новая встаёт выше
  while(G.pops.some(p=>p.t<.85 && Math.abs(p.y-p.t*14-y)<14))y-=15;
  G.pops.push({str,x,y,color,t:0});
}
function resolve(it) {
  const T = ITEMS[it.type], x = laneX(it.lane);
  if (it.lane === G.dog) {
    if (T.kind === 'good') {
      G.caught++; G.combo++; G.catchT = 0;
      G.fx.push({ kind: 'eat', type: it.type, x, t: 0 }); pop(T.label, x, ROOF - 82, C.E); SFX.catch(G.combo - 1);
      if (G.caught >= G.goal) G.party ? endParty() : startRise();
    } else if (T.kind === 'rare') {
      const restored=G.spots<G.maxSpots;
      G.spots = Math.min(G.maxSpots, G.spots + 1); G.catchT = 0;
      G.fx.push({ kind: 'eat', type: it.type, x, t: 0 }); pop(restored?T.label:'ЗАПАС ПОЛНЫЙ', x, ROOF - 82, C.E); SFX.rare();
    } else {
      G.combo = 0; G.hurtT = 0.7; G.shake = 4;
      G.fx.push({ kind: 'burst', type: it.type, x, t: 0 }); pop(T.label, x, ROOF - 82, C.W); SFX.hit();
      G.spots--; if (G.spots <= 0) gameOver();
    }
  } else {
    G.fx.push({ kind: 'fall', type: it.type, x, t: 0 });
    if (T.kind === 'good' && !G.party) { G.combo = 0; pop('МИМО', x, ROOF - 30, C.mut); SFX.miss(); }
  }
}
function startRise() {
  for (const it of G.items) { const p = itemPos(it); G.fx.push({ kind: 'poof', type: it.type, x: p.x, y: p.y, t: 0 }); }
  G.items = []; G.combo = 0; SFX.rise(); setMode('rise');
}
function finishRise() {
  const done = G.level, tier = tierFor(done);
  
  if (tier === 'star') { G.star = true; G.maxSpots = 6; G.spots = Math.min(6, G.spots + 1); G.partyNext = true; }
  if (!G.awards.includes(tier)) G.awards.push(tier);
  G.level++; G.caught = 0; G.goal = goalFor(G.level); G.riseE = 0;

  G.lastCompleted=done;
  G.lastCard=makeCard('level',done);
  setMode('card');showResult(false);sMusic(.5);SFX.award();
}
function nextLevel(){
  if(mode!=='card')return;
  hide('result');show('sound');scr.inert=false;scr.focus({preventScroll:true});sMusic(1);
  if(G.partyNext){
    G.partyNext=false;G.party=true;G.caught=0;G.goal=10;G.partyStart=clock;bells();
  } else recordLevel();
  $('status').textContent=G.party?'Праздник! Лови подарки и мандарины':'Уровень '+G.level;
  setMode('ready');
}
function endParty() {   // праздник кончился — дальше обычный 7 уровень, без подъёма этажа
  for (const it of G.items) { const p = itemPos(it); G.fx.push({ kind: 'poof', type: it.type, x: p.x, y: p.y, t: 0 }); }
  G.items = []; G.combo = 0; SFX.award(); setMode('partyEnd');
}
function gameOver() {
  G.items = []; setMode('over'); SFX.over(); sMusic(0);

  recordLevel();
  G.best=Math.max(bestLevel,G.level);G.isBest=G.level>G.previousBest;
  G.lastCard=makeCard('over',G.level);hide('sound');
  const current=G;
  setTimeout(()=>{if(mode==='over'&&G===current)showResult(true)},1100);
}
function update(dt) {
  modeT += dt; clock += dt;
  if (!G) return;
  G.moveT += dt; G.catchT += dt; G.hurtT = Math.max(0, G.hurtT - dt); G.shake = Math.max(0, G.shake - dt * 16);
  G.dogX += (laneX(G.dog) - G.dogX) * Math.min(1, dt * 18);
  for (const it of G.items) { it.born += dt; it.lt += dt; }
  for (const f of G.fx) f.t += dt; G.fx = G.fx.filter(f => f.t < 0.5);
  for (const p of G.pops) p.t += dt; G.pops = G.pops.filter(p => p.t < 1);
  if (mode === 'ready' && modeT > (G.party?2.1:1.2)) { setMode('play'); G.acc = 0; G.half = 1; }
  else if (mode === 'play') {

    G.acc += dt * 1000;
    const half = tickMs(G.level) / 2;
    while (G.acc >= half && mode === 'play') { G.acc -= half; halfTick(); }
  } else if (mode === 'rise') {
    G.riseE = 1 - Math.pow(1 - Math.min(1, modeT / 1.1), 3);
    if (modeT > 1.3) finishRise();
  }
  // кайдзю: прыжок на 7 уровне, приземление и рёв трясут экран
  if (G.level >= 7 && !G.kaijuIn && !G.party && (mode === 'ready' || mode === 'play')) { G.kaijuIn = true; G.kj = 0; G.roarN = Math.floor(clock / 7); }
  if (G.kaijuIn) {
    // высота хвата над крышей: 7 ур. — 52 px (виден почти весь), 8 ур. — растёт с каждым пойманным бонусом, с 9-го — 92 px (весь)
    const prog = mode === 'rise' || mode === 'card' ? 1 : Math.min(1, G.caught / G.goal);
    const target = G.level <= 7 ? 52 : G.level === 8 ? 52 + 40 * prog : 92;
    if (G.kyS == null) G.kyS = 52;
    const dy = target - G.kyS; G.kyS += dy * Math.min(1, dt * 2.5); G.kClimb = Math.abs(dy) > 0.6;
    const was = G.kj; G.kj += dt;
    if (was < 1.2 && G.kj >= 1.2) { G.shake = 7; SFX.growl(1); }
    const n7 = Math.floor(clock / 7);
    if (G.kj > 1.2 && n7 !== G.roarN) { G.roarN = n7; if (mode === 'play' && G.level - 1 + G.riseE < 12.6) { G.shake = Math.max(G.shake, 2.5); SFX.growl(0.6); } }
  }
  if (mode === 'partyEnd' && modeT > 1.8) { G.party = false; recordLevel(); G.caught = 0; G.goal = goalFor(G.level); sMusic(1); setMode('ready'); }
}

// ================= отрисовка мира =================
function itemPos(it) {   // плавное падение без рывков: позиция + доля до следующего шага
  const half = tickMs(G.level) / 2, ph = mode === 'play' ? Math.min(1, G.acc / half) : 0;
  const frac = it.fast ? ph : (G.half % 2) * 0.5 + ph * 0.5;
  const lt = Math.min(1, it.lt / 0.15), ease = lt * (2 - lt);
  return { x: laneX(it.prevLane) + (laneX(it.lane) - laneX(it.prevLane)) * ease, y: (G.party ? Math.round(H*.245) : Y0) + Math.min(5, it.pos + frac) * (G.party ? (ROOF-46-Math.round(H*.245))/5 : DY) };
}

function gameLoop(t){
  const dt=Math.max(0,Math.min(.05,(t-last)/1000));last=t;
  if(!document.hidden && G && mode!=='card' && (mode!=='over'||$('result').hidden)){
    update(dt);render();
  }
  requestAnimationFrame(gameLoop);
}
let last=performance.now();
