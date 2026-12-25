'use strict';
// A Telegram session is optional. No logins, init data, or URL parameters are forwarded.
const miniApp = (() => {
  const app = window.Telegram?.WebApp;
  const active = app && (app.platform && app.platform !== 'unknown' || app.initData ||
    /(?:^|[#&])tgWebAppPlatform=/.test(location.hash));
  if (!active) return null;
  const root = document.documentElement;
  const stage = $('stage');
  function layout() {
    for (const edge of ['top', 'bottom', 'left', 'right']) {
      const device = Math.max(0,Number(app.safeAreaInset?.[edge])||0);
      const content = Math.max(0,Number(app.contentSafeAreaInset?.[edge])||0);
      root.style.setProperty('--inset-'+edge,'calc(max(env(safe-area-inset-'+edge+', 0px), '+device+'px) + '+content+'px)');
    }
    const height = Number(app.viewportStableHeight);
    root.style.setProperty('--window-height', height>0 ? 'min(100%, '+height+'px)' : '100%');
    const {width:w, height:h} = stage.getBoundingClientRect();
    if (!w || !h) return;
    stage.style.setProperty('--stage-h', h+'px');
    stage.style.setProperty('--poster-w', Math.min(w,h*941/1672)+'px');
    resize();
  }
  const link = (event) => {
    if (!app.openTelegramLink || app.isVersionAtLeast?.('6.1')===false) return;
    try {
      app.openTelegramLink(event.currentTarget.href);
      event.preventDefault();
    } catch { /* Leave the regular https link active. */ }
  };
  $('tg').addEventListener('click',link);
  $('channel').addEventListener('click',link);
  function ready() {
    root.classList.add('telegram');
    app.onEvent?.('viewportChanged', e => { if(e?.isStateStable!==false)layout(); });
    app.onEvent?.('safeAreaChanged',layout);
    app.onEvent?.('contentSafeAreaChanged',layout);
    addEventListener('resize',layout);
    layout();
    app.ready?.();
    app.expand?.();
  }
  return {ready};
})();
function gameLink(){
  const name=GAME_BOT_USERNAME.trim().replace(/^@/,'');
  if (/^[A-Za-z][A-Za-z_0-9]{1,28}bot$/i.test(name))return 'https://t.me/'+name+'?startapp';
  return location.protocol==='https:' ? location.origin+location.pathname : '';
}
