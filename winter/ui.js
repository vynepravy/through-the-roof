'use strict';
const achievements=[
  [
    "Идея нашлась",
    "под ёлкой"
  ],
  [
    "Мандарин съеден.",
    "Клавиши залипают"
  ],
  [
    "До корпоратива",
    "дожили!"
  ],
  [
    "«финал_точно»",
    "Версия 27"
  ],
  [
    "Год закрыт.",
    "Правки открыты"
  ],
  [
    "Новогоднее чудо!",
    "Без правок!"
  ],
  [
    "Созвон 31 декабря",
    "отменён!"
  ],
  [
    "Всё на январь.",
    "Январь не в курсе"
  ],
  [
    "Согласовано",
    "с Дедом Морозом"
  ],
  [
    "«Срочно» прочитано.",
    "И всё"
  ],
  [
    "Все вкладки закрыты.",
    "Обе тысячи"
  ],
  [
    "Каникулы по графику.",
    "Впервые!"
  ],
  [
    "Выше только",
    "ожидания клиента"
  ],
  [
    "Выход в космос.",
    "Вход в созвон"
  ]
];
const achievement=n=>achievements[n>=15?13:Math.min(12,n-1)];
const title='«Выше крыши. Давайте после праздников» — новогодняя игра от RGBY.';
function makeCard(kind,n){
  const final=kind==='over', done=final?G.lastCompleted:n;
  const lines=done?achievement(done):[];
  const card=mk(1080,1920),ctx=card.getContext('2d');
  const label=(s,y,size,color=C.W)=>{
    const maxWidth=y>=780&&y<=915?738:960;
    ctx.font=size+'px '+FPX;
    const px=Math.min(size,Math.floor(size*maxWidth/ctx.measureText(s).width));
    text(s,540,y,{ctx,size:px,align:'center',color,shadow:'#0b2174'});
  };
  const blue=ctx.createLinearGradient(0,0,0,960);
  blue.addColorStop(0,'#0226c1');blue.addColorStop(.21,'#0229cf');blue.addColorStop(.39,'#0632da');blue.addColorStop(.59,'#1345e9');blue.addColorStop(1,'#2d61fb');
  ctx.fillStyle=blue;ctx.fillRect(0,0,1080,1920);
  ctx.drawImage(resultArt,810,517,30,296,930,594,35,340);
  for(let i=0;i<130;i++){
    ctx.fillStyle=i%4?'#7895ff88':'#fff8';ctx.fillRect(i*317%1077,i*97%984,3,3);
  }
  ctx.drawImage(resultArt,0,813,941,859,0,934,1080,986);
  if(n>=4) {
    ctx.save();ctx.translate(0,1344);ctx.scale(1080/W,1080/W);
    office(ctx,W,131,0,n-1,0);ctx.restore();
    ctx.drawImage(resultArt,0,1619,941,53,0,1859,1080,61);
  }
  if(G.star){
    ctx.imageSmoothingEnabled=false;ctx.drawImage(starArt(7),567,1173,66,66);
  }
  if(!final && (n===6 || n===12)){
    ctx.drawImage(resultArt,0,330,941,326,0,379,1080,374);
    ctx.drawImage(resultArt,810,656,30,157,930,753,35,181);
  } else if(!final){
    const cup=awardArt(tierFor(n),6);
    ctx.drawImage(cup,540-cup.width/2,562-cup.height/2);
  }
  if(!final && n!==6 && n!==12)for(let i=0;i<24;i++){
    const x=174+i*71%135;
    ctx.fillStyle=i%3?'#ffc623':'#fff1c8';
    ctx.fillRect(i%2?1080-x:x,407+i*91%301,9,16);
  }
  if(!final){
    ctx.drawImage(resultArt,0,0,941,184,0,0,1080,211);
    label('УРОВЕНЬ '+n,255,84);
    if(n===6)label('+1 ЖИЗНЬ',925,30,'#a8ffd1');
  }else{
    label('ВЫШЕ КРЫШИ.',60,38);
    label('ДАВАЙТЕ ПОСЛЕ',150,62);label('ПРАЗДНИКОВ',236,62);
    label('УРОВЕНЬ '+n,363,75,C.Y);
    label((G.isBest?'НОВЫЙ РЕКОРД':'ЛИЧНЫЙ РЕКОРД')+' — '+G.best,486,38);
    G.awards.forEach((v,i)=>{
      const cup=awardArt(v,2.4);
      ctx.drawImage(cup,540+(i-(G.awards.length-1)/2)*145-cup.width/2,626-cup.height/2);
    });
    if(done)label('ПРОЙДЕН УРОВЕНЬ '+done,722,26);
  }
  lines.forEach((line,i)=>label(line.toUpperCase(),782+i*75,54,C.Y));
  card.setAttribute('role','img');
  card.setAttribute('aria-label',(final?'Игра окончена. Уровень '+n+'. Рекорд '+G.best:'Пройден уровень '+n)+'. '+lines.join(' ')+(n===6&&!final?'. Плюс одна жизнь':''));
  return card;
}
function showResult(final){
  hide('sound');hide('sharing');$('channel').hidden=!final;
  $('share').setAttribute('aria-expanded','false');
  $('advance').textContent=final?'Сыграть снова':'Выше';
  scr.inert=true;
  $('slot').replaceChildren(G.lastCard);
  $('slot').parentElement.classList.toggle('final',final);
  show('result'); $('result').scrollTop=0;
  $('status').textContent=G.lastCard.getAttribute('aria-label');
  $('advance').focus({preventScroll:true});
  // Encode before the next gesture, so native sharing keeps user activation.
  const owner=G,card=G.lastCard;
  G.file=null;
  if(location.protocol==='file:' && !cover.src.startsWith('data:'))return;
  card.toBlob(blob=>{
    if(blob&&owner===G&&card===G.lastCard)G.file=new File([blob],'rgby-winter-'+(final?G.level:G.lastCompleted)+'.png',{type:'image/png'});
  });
}
function shareText(n){
  const rem=n%100,k=n%10;
  const noun=rem>=11&&rem<=14?'уровней':k===1?'уровень':k===2||k===3||k===4?'уровня':'уровней';
  return 'Мой результат — '+n+' '+noun+' декабрьского безумия в креативной индустрии. А ты сколько продержишься? 🎄\n\n'+title;
}
const publicURL=gameLink();
async function shareCard(){
  const n=mode==='card'?G.lastCompleted:G.level;
  const message=shareText(n),file=G.file,owner=G.lastCard;
  if(!miniApp && $('sharing').hidden && file && navigator.share && navigator.canShare?.({files:[file]})){
    try{await navigator.share({files:[file],text:message+(publicURL?'\n'+publicURL:'')});return}
    catch{/* При отмене системного меню оставляем возможность скачать файл. */}
  }
  if(owner!==G.lastCard||$('result').hidden)return;
  $('tg').hidden=!publicURL;
  if(publicURL)$('tg').href='https://t.me/share/url?'+'url='+encodeURIComponent(publicURL)+'&text='+encodeURIComponent(message);
  $('sharing').hidden=!$('sharing').hidden;
  $('share').setAttribute('aria-expanded',String(!$('sharing').hidden));
  if(!$('sharing').hidden)$('sharing').scrollIntoView({block:'nearest'});
}
$('download').onclick=()=>{
  if(location.protocol==='file:'&&!cover.src.startsWith('data:')){
    alert('Для сохранения карточек открой игру по ссылке HTTPS.');return;
  }
  const link=document.createElement('a');
  link.href=G.file?URL.createObjectURL(G.file):G.lastCard.toDataURL();
  link.download=G.file?.name||'rgby-winter.png';link.click();
  if(link.href.startsWith('blob:'))setTimeout(()=>URL.revokeObjectURL(link.href),30000);
};
function begin(){
  if(!readValue('rules')){
    hide('intro');show('rules');setMode('rules');$('btnPlay').focus({preventScroll:true});
  }else startGame();
}
$('btnStart').onclick=begin;
$('btnPlay').onclick=()=>{writeValue('rules',1);startGame()};
$('advance').onclick=()=>{if(mode==='card')nextLevel();else if(mode==='over')startGame()};
$('share').onclick=shareCard;
function mute(){
  sInit();sMute(!S.on);soundLabel();scr.focus({preventScroll:true});
}
function soundLabel(){$('sound').setAttribute('aria-label',S.on?'Выключить звук':'Включить звук')}
$('sound').onclick=mute;
scr.addEventListener('pointerdown',e=>{
  const x=((e.clientX-scr.getBoundingClientRect().left)*view.dpr-view.x)/K;
  if(x>=0&&x<=W)moveDog(Math.floor(x/LW));
});
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key===' '||e.key==='Enter'){
    if(e.repeat){e.preventDefault();return}
    if(e.target.closest('button,a'))return;
    e.preventDefault();
    if(mode==='intro')$('btnStart').click();
    else if(mode==='rules')$('btnPlay').click();
    else if(!$('result').hidden)$('advance').click();
    return;
  }
  if(!G)return;
  if(e.code==='KeyM'&&!e.repeat)mute();
  if(e.key==='ArrowLeft'||e.code==='KeyA')moveDog(G.dog-1);
  if(e.key==='ArrowRight'||e.code==='KeyD')moveDog(G.dog+1);
  if(/^[1-4]$/.test(e.key))moveDog(Number(e.key)-1);
});
document.addEventListener('visibilitychange',()=>{
  last=performance.now();
  if(S.ac)document.hidden?S.ac.suspend():S.ac.resume();
});
addEventListener('resize',resize);
async function boot(){
  hide('game');
  await Promise.all([cover,midnight,resultArt].map(image=>image.decode()));
  await Promise.all(['УРОВЕНЬ ЁЩ','RGBY 0123456789+:@'].map(chars=>document.fonts.load('8px '+FPX,chars))).catch(()=>{});
  resize();soundLabel();
  for(const [id,types] of [['lgGood',GOOD],['lgBad',BAD],['lgRare',['bone']]]){
    for(const key of types){
      const icon=itemArt(key);icon.setAttribute('role','img');icon.setAttribute('aria-label',ITEMS[key].label);icon.title=ITEMS[key].label;
      $(id).appendChild(icon);
    }
  }
  hide('load');$('btnStart').disabled=false;
  requestAnimationFrame(gameLoop);
  miniApp?.ready();
}
boot().catch(err=>{$('load').textContent='Не удалось загрузить игру. Обнови страницу.';console.error(err)});
