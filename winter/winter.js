'use strict';
const cover=$('cover'), midnight=new Image(), resultArt=new Image();
midnight.src='art/midnight.webp';resultArt.src='art/result.webp';
function skyline(w){
  return cachedArt('moscow'+w,()=>{
    const c=mk(w,100),ctx=c.getContext('2d');
    let seed=127;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    for(let d=0;d<3;d++){
      for(let x=-3;x<w;){
        const bw=Math.floor(11+random()*15), y=Math.round(23+random()*35+d*17);
        ctx.fillStyle=['#577ee2','#3862c8','#2448ab'][d];
        ctx.fillRect(x,y,bw,100-y);
        if(random()>.62){
          ctx.fillRect(x+3,y-5,bw-6,6);
          ctx.fillRect(x+Math.floor(bw/2),y-13,1,13);
        }
        ctx.fillStyle='#aacbff';ctx.fillRect(x,y,bw,1);
        for(let i=3;i<bw-2;i+=5)for(let j=y+4;j<100;j+=6){
          ctx.fillStyle=random()>.75?'#ffcd72':random()>.6?'#90b0ff':'#315ac5';
          ctx.fillRect(x+i,j,2,3);
        }
        x+=bw+Math.round(random()*5);
      }
    }
    const fog=ctx.createLinearGradient(0,20,0,100);fog.addColorStop(0,'#5279df00');fog.addColorStop(1,'#8eb4ffa1');
    ctx.fillStyle=fog;ctx.fillRect(0,0,w,100);
    return c;
  });
}
function spriteRegion(img,rect,path,w,h){
  const c=mk(w,h),o=c.getContext('2d');
  o.scale(w/rect[2],h/rect[3]);o.translate(-rect[0],-rect[1]);
  o.clip(new Path2D(path));o.drawImage(img,0,0);return c;
}
function fir(){
  return cachedArt('fir',()=>spriteRegion(cover,[16,1009,101,168],
    'M54 1037 L54 1022 60 1014 75 1014 81 1020 81 1035 73 1041 93 1067 90 1078 102 1096 98 1100 113 1120 111 1132 75 1132 75 1140 101 1140 101 1176 28 1176 28 1142 58 1142 58 1132 20 1132 20 1116 34 1100 30 1092 42 1078 39 1067 59 1040Z',29,47));
}
function sleigh(){
  return cachedArt('sleigh',()=>spriteRegion(midnight,[446,268,194,128],
    'M450 315 L470 309 470 289 480 289 478 278 490 270 509 274 520 268 534 276 531 289 543 292 547 304 556 304 553 292 570 283 582 290 592 290 600 303 609 305 608 321 624 330 636 340 636 370 623 383 606 392 478 392 478 378 496 374 480 362 467 335 449 330Z',60,40));
}
// The atlas is the approved title illustration. Office floors slide independently of the snowy parapet.
function office(ctx,w,h,roof,lift,t){
  const stage=lift>=14?4:lift>=10?3:lift>=6?2:lift>=3?1:0;
  const unit=Math.round(w*.144),top=roof+Math.round(w*.101),off=Math.round((lift%1)*unit);
  ctx.save();ctx.beginPath();ctx.rect(0,top,w,h-top);ctx.clip();
  const floor=cachedArt('office'+stage+'-'+w,()=>{
    const c=mk(w,unit*3),o=c.getContext('2d');
    o.drawImage(cover,0,1263,941,409,0,0,w,unit*3);
    o.scale(w/941,unit*3/409);
    function vacant(x,y,ww){
      for(let k=0;k<ww;k+=66){
        const span=Math.min(66,ww-k);
        o.drawImage(cover,422,1272,span,113,x+k,y,span,113);
      }
    }
    if(stage>=1)vacant(487,288,143);
    if(stage>=2)vacant(692,9,180);
    if(stage>=3){
      o.fillStyle='#061339b8';o.fillRect(0,0,941,410);
      o.drawImage(cover,67,1272,77,114,67,9,77,114);
    }
    if(stage>=4)vacant(67,9,77);
    return c;
  });
  const first=top+off;
  for(let y=first-unit*3;y<h;y+=unit*3)ctx.drawImage(floor,0,y);
  if(stage===4){ctx.fillStyle='#020932a8';ctx.fillRect(0,top,w,h-top)}
  if(stage>=1 && stage<=3 && h>first+unit*3){
    ctx.fillStyle='#061339';ctx.fillRect(0,first+unit*3,w,h-first-3*unit);
    ctx.drawImage(floor,0,unit,w,unit*2,0,first+unit*3,w,unit*2);
  }
  ctx.restore();
  ctx.drawImage(cover,0,1169,941,96,0,roof,w,top-roof+1);
  const tree=fir();
  ctx.drawImage(tree,2,roof-tree.height+2);ctx.drawImage(tree,w-31,roof-tree.height+2);
  ctx.fillStyle='#101e57';ctx.fillRect(w-51,roof-15,19,15);ctx.fillRect(w-57,roof-38,1,38);ctx.fillRect(w-62,roof-30,11,1);
  ctx.fillStyle=C.W;ctx.fillRect(w-51,roof-16,19,3);
  for(let x=0;x<4;x++){ctx.fillStyle='#3556ae';ctx.fillRect(w-49+x*4,roof-11,2,9)}
  if(!reduced.matches){
    for(let i=0;i<12;i++){
      const glow=.5+.4*Math.sin(t*3+i*1.6);
      ctx.globalAlpha=glow*.7;ctx.fillStyle='#fff9bb';
      ctx.fillRect(Math.round(w*([106,137,168,198,231,263,588,622,651,687,714,752][i])/941),roof+16+Math.round(Math.sin(i%6*.6)*3),1,1);
    }
    ctx.globalAlpha=1;
  }
}
function snowfall(ctx,w,h,t){
  ctx.fillStyle='#e2f5ff';
  for(let i=0;i<52;i++){
    const x=(i*117+16+Math.sin(i+t*.42)*12)%w;
    const y=(i*97+t*(5+(i%13)))%h;
    ctx.globalAlpha=.34+(i%4)*.16;
    ctx.fillRect(Math.round(x),Math.round(y),1,1+(i%11===0));
  }
  ctx.globalAlpha=1;
}
function newYear(ctx,w,h,t){
  for(let k=0;k<2;k++){
    const phase=reduced.matches?.52:(t*.53+k*.36)%1, cx=k?w-32:32,cy=h*.117;
    ctx.globalAlpha=Math.min(1,3*(1-phase));
    for(let j=0;j<20;j++){
      const a=j*Math.PI/10;
      for(let n=0;n<6;n++){
        const d=(1-(1-phase)**3)*(37-(j%2)*9)*(1-n*.105);
        ctx.fillStyle=n===0?C.W:j%3?'#ffc644':'#ff7180';
        ctx.fillRect(Math.round(cx+d*Math.cos(a)),Math.round(cy+d*Math.sin(a)+phase*phase*18),1+n%2,2);
      }
    }
  }
  ctx.globalAlpha=1;
  text('00:00',w/2,Math.round(h*.09),{ctx,size:20,align:'center',color:C.Y});
  const sled=sleigh(), trail=34;
  // Стартуем по центру. До следующего пролёта за правым краем исчезает и хвост искр.
  const path=w+sled.width+trail;
  const sx=Math.round(((w+sled.width)/2+t*path/6)%path)-sled.width;
  const sy=Math.round(h*.16);
  ctx.drawImage(sled,sx,sy);
  for(let i=0;i<4;i++)sparkle(sx-6-i*8,sy+22+Math.round(4*Math.sin(t*3+i)),i%2?C.Y:C.W);
}
function drawScene(ctx, w, h, roof, lift, opts = {}) {

  const party=G.party, t=reduced.matches?0:clock;
  const n=nightOf(lift);
  ctx.drawImage(skyCv,0,0);
  if(party){
    const dusk=ctx.createLinearGradient(0,0,0,roof);
    dusk.addColorStop(0,'#03114cc9');dusk.addColorStop(1,'#1228a744');
    ctx.fillStyle=dusk;ctx.fillRect(0,0,w,roof);
  }
  if (n > 0) {
    ctx.globalAlpha = n; ctx.drawImage(nightSkyArt(w, h), 0, 0); ctx.globalAlpha = 1;
    if (n > 0.3) {
      ctx.globalAlpha = Math.min(1, (n - 0.3) / 0.5);
      const pr = planetArt(), mr = marsArt(), mo = moonArt();
      ctx.drawImage(pr, Math.round(w * 0.08), Math.round(h * 0.14)); ctx.drawImage(mr, Math.round(w * 0.66), Math.round(h * 0.42)); ctx.drawImage(mo, Math.round(w * 0.78), Math.round(h * 0.09));
      ctx.globalAlpha = 1;
    }
  }

  if(!party){
  const et = (t + 38) % 64;
  if (!opts.ufo && et < 30) {
    const p = et / 30;
    if (n < 0.5) {
      const pl = planeArt(), px0 = -40 + p * (w + 80);
      ctx.fillStyle = '#3F66DC';
      for (let x = Math.max(0, px0 - 120); x < px0; x++) if (((x >> 2) + 1) % 6 && B8[0][x & 7] < 48 - (px0 - x) * 0.35) ctx.fillRect(x, 31 + Math.floor((px0 - x) / 40), 1, 1);
      ctx.drawImage(pl, Math.round(px0), 26);
    } else {
      const rk = rocketArt(), rx = Math.round(w * 0.05 + p * w * 0.95), ry = Math.round(h * 0.55 - p * (h * 0.55 + 40));
      for (let k = 1; k < 26; k++) { const fx = rx + 5 - k * 0.55, fy = ry + 24 + k * 1.05; if (B8[Math.round(fy) & 7][Math.round(fx) & 7] < 56 - k * 2) { ctx.fillStyle = k < 5 ? C.Y : k < 11 ? C.o : '#4B63B4'; ctx.fillRect(Math.round(fx), Math.round(fy), 2, 1); } }
      ctx.drawImage(rk, rx, ry);
    }
  }
  if (opts.ufo || (et >= 34 && et < 52)) {
    const ut = (et - 34) / 18;
    const u = ufoArt(), ux = Math.round(opts.ufo ? w * 0.66 : w + 40 - ut * (w + 100)), uy = Math.round(h * 0.2 + Math.sin(t * 2.2) * 6);
    if (Math.floor(t * 0.8) % 3 === 0) for (let y = uy + 22; y < uy + 70; y++) for (let x = ux + 14 - (y - uy - 22) * 0.3; x < ux + 30 + (y - uy - 22) * 0.3; x++)   // луч
      if (B8[y & 7][Math.round(x) & 7] < 20 - (y - uy - 22) * 0.35) { ctx.fillStyle = '#7FE8B0'; ctx.fillRect(Math.round(x), y, 1, 1); }
    ctx.drawImage(u, ux, uy);
    for (let k = 0; k < 6; k++) { ctx.fillStyle = (Math.floor(t * 6) + k) % 3 ? '#FFF1A6' : C.W; ctx.fillRect(ux + 8 + k * 5, uy + 15, 2, 1); }
  }

  }
  // облака и птицы ночью растворяются
  ctx.globalAlpha = 1 - n;
  [[14, 0.18, 0.9, 'cloudFar'], [11, 0.32, 0.6, 'cloud'], [8, 0.48, 1.3, 'cloud']].forEach(([r, fy, v, key], i) => {
    const cv = cloudArt(r, key), x = ((i * 97 + t * v) % (w + cv.width)) - cv.width;
    ctx.drawImage(cv, Math.round(x), Math.round(h * fy + Math.min(lift, 20) * 4));
  });
  ctx.globalAlpha = 1;

  const tw=towerArt(Math.round(h*.43+92)),ty=roof-tw.height+Math.min(92+lift*6,151)+Math.max(0,lift-12)*h*.18;
  if(ty<roof){
    ctx.drawImage(tw,Math.round(w*.82-26),Math.round(ty));
  }
  const cyy=roof-100+Math.min(100,lift*5+Math.max(0,lift-11)*12);
  if(cyy<roof)ctx.drawImage(skyline(w),0,Math.round(cyy));
  if(n<1) snowfall(ctx,w,roof,t);
  if(party)newYear(ctx,w,h,reduced.matches?0:clock-G.partyStart);
  if(ty<roof){
    if (G && G.kaijuIn && lift <= 12.6 && opts.kaiju !== 0 && !party) {
      const gx = w * 0.82, gy = roof - G.kyS, kj = G.kj;                  // G.kyS — высота хвата над крышей (сглаженная, считается в update)
      let ka, kx, ky;
      if (kj < 1.2) {                                                       // прыжок по дуге слева через весь экран
        const p = kj / 1.2, e = p * p * (3 - 2 * p);
        ka = kaijuArt('leap'); kx = Math.round(-90 + (gx - ka.width * 0.75 + 90) * e); ky = Math.round(gy - ka.height * 0.5 - Math.sin(p * Math.PI) * 60);
      } else {
        const rising = G.kClimb, roar = !rising && (t % 7) < 1.1;        // пока ползёт — перебирает лапами, раз в 7 с — рёв
        ka = kaijuArt(rising ? (Math.floor(t * 7) % 2 ? 'climb1' : 'climb2') : roar ? 'roar' : 'climb1');
        kx = Math.round(gx - ka.grip[0]); ky = Math.round(gy - ka.grip[1] + (roar ? 0 : Math.sin(t * 3) * 1.2));
      }
      ctx.drawImage(ka, kx, ky);

      decorateMonster(ctx,ka,kx,ky);
    }
  }
  office(ctx,w,h,roof,lift,t);
}
function drawItems() {
  for (const it of G.items) {
    const p = itemPos(it), bad = ITEMS[it.type].kind === 'bad', cv = itemArt(it.type, nightOf(G.level - 1 + G.riseE) > 0.5), pd = cv.pad;
    const j = bad && !reduced.matches ? Math.floor(clock * 14 + it.id) % 3 - 1 : 0;
    b.globalAlpha = Math.min(1, it.born / 0.18);
    b.drawImage(cv, Math.round(p.x - 14 - pd + j), Math.round(p.y - pd));
    b.globalAlpha = 1;
    if (!bad && !reduced.matches) { const tw = Math.floor(clock * 4 + it.id) % 2; sparkle(Math.round(p.x - 17 + tw * 2), Math.round(p.y + 3 + tw * 4)); sparkle(Math.round(p.x + 16 - tw), Math.round(p.y + 20 - tw * 5), C.E); }
  }
  for (const f of G.fx) {
    const cv = itemArt(f.type), t = f.t / 0.5, pd = cv.pad;
    if (f.kind === 'eat') { const s = 1 - t; if (s > 0.2) b.drawImage(cv, f.x - (14 + pd) * s, ROOF - 34 - (14 + pd) * s + t * 12, (28 + pd * 2) * s, (28 + pd * 2) * s); }
    else if (f.kind === 'fall') { b.globalAlpha = 1 - t; b.drawImage(cv, Math.round(f.x - 14 - pd), Math.round(Y0 + 5 * DY + t * 20 - pd)); b.globalAlpha = 1; }
    else if (f.kind === 'poof') { b.globalAlpha = 1 - t; b.drawImage(cv, Math.round(f.x - 14 - pd), Math.round(f.y - t * 12 - pd)); b.globalAlpha = 1; }
    else if (f.kind === 'burst') { b.fillStyle = C.W; const rr = 6 + t * 22; for (let a = 0; a < 10; a++) { const an = a * Math.PI / 5; b.fillRect(Math.round(f.x + Math.cos(an) * rr), Math.round(ROOF - 26 + Math.sin(an) * rr), 2, 2); } }
  }
}
function sparkle(x, y, c = C.W) { b.fillStyle = c; b.fillRect(x, y - 2, 1, 5); b.fillRect(x - 2, y, 5, 1); }
function drawDog() {
  const moving=Math.abs(laneX(G.dog)-G.dogX)>1.5;
  const frame=moving&&Math.floor(clock*12)%2?'run2':'run1';
  const cv=dogArt(frame,Math.min(5,G.spots)),flip=G.dogX>W/2;
  const hop=!reduced.matches&&G.catchT<.14?4:0;
  b.save();
  if(G.hurtT>0)b.globalAlpha=.72;
  b.translate(Math.round(G.dogX)+(flip?31:-31),ROOF-57-hop);
  b.scale(flip?-.94:.94,.94);
  b.drawImage(cv,0,0);decorateDog(b,frame,G.star);b.restore();
}
// жизни — лапки: белая лапка с тёмным контуром — есть, тёмно-синяя — потеряна; шестая — звезда
const PAW = ['..WW.WW..', '..WW.WW..', 'WW.....WW', 'WW.WWW.WW', '..WWWWW..', '.WWWWWWW.', '.WWWWWWW.', '..WW.WW..'];
function spotIcon(x, y, on, star) {
  if (star) { PIX(b, MINI_STAR, x + 2, y + 2, { Y: on ? C.Y : '#2B3C8C' }); return; }
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) PIX(b, PAW, x + dx, y + dy, { W: C.K });
  PIX(b, PAW, x, y, { W: on ? C.W : '#2B3C8C' });
}
const soundX = () => W - 17 - 6 * 14 - 8;          // значок звука — левее лапок, чтобы не мешал надписи уровня
function drawHud() {
  b.fillStyle = '#0A1240'; b.fillRect(0, 0, W, 4);
  b.fillStyle = C.E; b.fillRect(0, 0, Math.round(W * (mode === 'rise' || mode === 'card' ? 1 : G.caught / G.goal)), 4);
  text(G.party ? 'ПРАЗДНИК' : 'УР. ' + G.level, 8, 13, { color: G.party ? C.Y : C.W });
  for (let i = 0; i < G.maxSpots; i++) { const k = G.maxSpots - 1 - i; spotIcon(W - 17 - i * 14, 11, k < G.spots, k === 5); }
  const sx = soundX(), sy = 13;
  b.fillStyle = S.on ? C.W : '#7FA0FF';
  b.fillRect(sx, sy + 2, 2, 4); b.fillRect(sx + 2, sy + 1, 1, 6); b.fillRect(sx + 3, sy, 1, 8);
  if (S.on) { b.fillRect(sx + 5, sy + 2, 1, 4); b.fillRect(sx + 7, sy + 1, 1, 6); }
  else { b.fillRect(sx + 5, sy + 2, 1, 1); b.fillRect(sx + 6, sy + 3, 1, 2); b.fillRect(sx + 7, sy + 5, 1, 1); b.fillRect(sx + 7, sy + 2, 1, 1); b.fillRect(sx + 5, sy + 5, 1, 1); }
}
function drawPops() {
  for (const p of G.pops) {
    const a = p.t < 0.7 ? 1 : 1 - (p.t - 0.7) / 0.3;
    b.font = `8px ${FPX}`; const w = b.measureText(p.str).width;

    const x=Math.max(3+w/2,Math.min(W-3-w/2,p.x)),y=Math.round(p.y-p.t*14);
    b.globalAlpha=a;
    b.fillStyle='#081238df';b.fillRect(Math.round(x-w/2)-3,y-2,Math.ceil(w)+6,12);
    text(p.str,x,y,{align:'center',color:p.color,shadow:null});b.globalAlpha=1;
  }
}
function drawBanner(){
  const y=Math.round(H*.35),center={align:'center',shadow:'#061650'};
  if(mode==='ready'&&G.party)text('ЛОВИ ПОДАРКИ И МАНДАРИНЫ!',W/2,y,{...center,size:9});
  else if(mode==='partyEnd'){
    text('С НОВЫМ ГОДОМ!',W/2,y,{...center,size:15,color:C.Y});
    text('А ТЕПЕРЬ ЕЩЁ ОДИН УРОВЕНЬ',W/2,y+26,center);
  } else if(mode==='ready'){
    text('УРОВЕНЬ '+G.level,W/2,y,{...center,size:16});
    text('ЦЕЛЬ: '+G.goal,W/2,y+26,center);
  } else if(mode==='rise') text('+1 УРОВЕНЬ',W/2,y,{...center,size:16,color:C.E});
}
function render() {
  if (!skyCv) { resize(); if (!skyCv) return; }
  const lift = G ? G.level - 1 + G.riseE : 0;
  b.save();
  if (!reduced.matches && G && G.shake > 0) b.translate(Math.round((Math.random() - 0.5) * G.shake), Math.round((Math.random() - 0.5) * G.shake));
  drawScene(b, W, H, ROOF, lift);
  if (G) { drawItems(); drawDog(); drawPops(); }
  b.restore();
  if (G) { drawHud(); drawBanner(); }
  sc.imageSmoothingEnabled = false;
  sc.clearRect(0, 0, scr.width, scr.height);
  sc.drawImage(buf, view.x, view.y, W * K, H * K);
}
