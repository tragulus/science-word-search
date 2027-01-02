// The install page: puts the visitor's own phone first and offers Chrome's install button where there is one.
{
  const ua = navigator.userAgent, $ = id => document.getElementById(id);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const os = ios ? 'ios' : android ? 'android' : '';
  if (os) {
    document.documentElement.classList.add('mobile');
    const mine = document.querySelector(`#acts [data-os="${os}"]`), other = document.querySelector(`#acts [data-os]:not([data-os="${os}"])`);
    mine.after(other);
    other.classList.add('alt');
    if (android) $('iphone').before($('android'));
  }
  // Browsers inside other apps cannot install anything.
  if (/Instagram|FBAN|FBAV|Line\/|; wv\)/.test(ua)) $('inapp').hidden = false;

  let ask;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('pwa').hidden = false; });
  $('pwa').onclick = async () => {
    if (!ask) return;
    ask.prompt();
    await ask.userChoice;
    // The browser lets each request be used once.
    ask = null;
    $('pwa').hidden = true;
  };
  addEventListener('appinstalled', () => { $('pwa').hidden = true; });

  // Same worker as the game, so that it is stored for playing offline.
  if ('serviceWorker' in navigator && /^(localhost|127\.0\.0\.1|.*\.github\.io)$/.test(location.hostname)) navigator.serviceWorker.register('../sw.js').catch(() => {});
}
