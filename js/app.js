// Screens, input and saved progress.
{
  const $ = (s, el = document) => el.querySelector(s);
  const app = $('#app'), toastEl = $('#toast'), sheet = $('#sheet');
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const EDITIONS = ['medicine', 'biology', 'chemistry', 'physics', 'astronomy', 'psychology'];
  const INKS = ['#ff7a6b', '#2fc4b2', '#ffc53d', '#8f7bff', '#58b6ff', '#8bd450', '#ff9f45', '#f48fc5', '#5fd9e8', '#c9a3ff'];
  const BOARD = 7; // raise when the engine starts making other boards from the same seed: paused games then restart
  const FREE_HINTS = 3;
  const COMBO_SECS = 15, MAX_COMBO = 5, FEVER_SECS = 10;           // find the next word in time to raise the multiplier
  const RUSH_SECS = 60, RUSH_WORD = 4, RUSH_BOARD = 5; // seconds: start, per word, per cleared board (more on larger boards)
  // The smallest Rush tile, in CSS pixels, so a sharp screen does not count as a large one.
  // About the width of a fingertip; tablets are held further away and get larger tiles.
  const tileMin = () => (Math.min(innerWidth, innerHeight) >= 600 ? 56 : 44);
  const RANKS = [0, 300, 1000, 3000, 7000, 14000, 25000, 42000, 70000];

  const QUIZ_SECS = 12; // seconds in which a quick quiz answer earns extra points

  // What the owl earns with each rank, drawn over owl-search.webp (367 x 436). A beginner has just hatched.
  const GEAR = [
    '<path d="M84 92C88 34 132 4 180 4s92 28 100 82l-26-15-20 21-25-22-24 22-25-22-24 24-23-21z" fill="#fff8e8" stroke="#14253d" stroke-width="5" stroke-linejoin="round"/><g fill="#f3c98a"><circle cx="150" cy="38" r="8"/><circle cx="205" cy="30" r="6"/><circle cx="228" cy="56" r="8"/><circle cx="122" cy="64" r="5"/></g>',
    '',
    '<g transform="rotate(4 252 322)"><rect x="233" y="304" width="38" height="26" rx="4" fill="#fff" stroke="#14253d" stroke-width="3"/><path d="M233 312v-4a4 4 0 014-4h30a4 4 0 014 4v4z" fill="#1fc0b4"/><path d="M240 319h24M240 325h16" stroke="#14253d" stroke-width="2.5"/></g>',
    '<path d="M188 236l-30-15v32zM188 236l30-15v32z" fill="#e8505b" stroke="#14253d" stroke-width="4" stroke-linejoin="round"/><rect x="180" y="227" width="16" height="18" rx="5" fill="#ff8a7a" stroke="#14253d" stroke-width="4"/>',
    '<path d="M178 262l10 26 10-26z" fill="#1d86c8" stroke="#14253d" stroke-width="3"/><circle cx="188" cy="300" r="15" fill="#ffc93c" stroke="#14253d" stroke-width="4"/><path d="M188 291l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6-4.5-4 6-1z" fill="#fff"/>',
    '<path d="M70 262l5 10 11 1.5-8 7.5 2 11-10-5-10 5 2-11-8-7.5 11-1.5z" fill="#ffc93c" stroke="#14253d" stroke-width="3" stroke-linejoin="round"/>',
    '<g id="cap"><path d="M104 62l3-30 100-14 8 30c-34-6-78 0-111 14z" fill="#1c2f52" stroke="#14253d" stroke-width="4"/><path d="M62 26l92-30 104 14-98 32z" fill="#2b4678" stroke="#14253d" stroke-width="4" stroke-linejoin="round"/></g>',
    '<path d="M158 18L82 34v34" fill="none" stroke="#ffc93c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M76 66h12l4 26H72z" fill="#ffc93c" stroke="#14253d" stroke-width="3"/>',
    '<g fill="#ffc93c" stroke="#a86f00" stroke-width="2.5">' + [0, 1, 2, 3, 4, 5].map(i => { const a = 0.35 + i * 0.27; return [-1, 1].map(d => { const x = 188 + d * Math.sin(a) * 178, y = 268 + Math.cos(a) * 160; return `<ellipse cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" rx="8" ry="19" transform="rotate(${(d * (100 - a * 57)).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`; }).join(''); }).join('') + '</g>',
  ];
  const owl = r => `<span class="owl"><img src="assets/owl-search.webp" alt="" width="367" height="436"><svg viewBox="0 0 367 436" aria-hidden="true">${r ? GEAR.slice(1, r + 1).join('') : GEAR[0]}</svg></span>`;
  // The badge of each rank: background colour and drawing (48 x 48).
  const BADGES = [
    ['#8fa3b8', '<path d="M24 9c7 0 12 10 12 17a12 12 0 01-24 0c0-7 5-17 12-17z" fill="#fff8e8"/><path d="M12 25l5 4 4-5 4 5 4-5 4 4 3-3" fill="none" stroke="#5c6f84" stroke-width="2.5"/>'],
    ['#3fa66a', '<path d="M14 34l2-8 15-15 6 6-15 15z" fill="#ffd34d"/><path d="M14 34l2-8 6 6z" fill="#fff8e8"/><path d="M28 14l6 6 3-3-6-6z" fill="#ff7a6b"/>'],
    ['#1fa3a0', '<path d="M19 10h10v3h-2v19a3 3 0 01-6 0V13h-2z" fill="#fff"/><path d="M21 22h6v10a3 3 0 01-6 0z" fill="#ffc93c"/><circle cx="33" cy="16" r="2.500" fill="#fff"/><circle cx="35" cy="24" r="1.700" fill="#fff"/>'],
    ['#2a7fd6', '<circle cx="21" cy="21" r="8.500" fill="#bfe6ff" stroke="#fff" stroke-width="3.500"/><path d="M28 28l8 8" stroke="#ffc93c" stroke-width="5" stroke-linecap="round"/>'],
    ['#5a55d6', '<g fill="none" stroke="#fff" stroke-width="2.300"><ellipse cx="24" cy="24" rx="15" ry="5.500"/><ellipse cx="24" cy="24" rx="15" ry="5.500" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="15" ry="5.500" transform="rotate(120 24 24)"/></g><circle cx="24" cy="24" r="3.500" fill="#ffc93c"/>'],
    ['#8a45c9', '<path d="M22 9l7 4-6 11-7-4z" fill="#fff"/><path d="M18 24l5 3" stroke="#ffc93c" stroke-width="3" stroke-linecap="round"/><path d="M29 18a9 9 0 01-1 16M14 36h20M19 31h10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'],
    ['#c8408c', '<path d="M8 20l16-7 16 7-16 7z" fill="#fff"/><path d="M15 25v7c5 4 13 4 18 0v-7l-9 4z" fill="#ffe3f1"/><path d="M37 21v9" stroke="#ffc93c" stroke-width="2.500"/><circle cx="37" cy="32" r="2.500" fill="#ffc93c"/>'],
    ['#d8512f', '<path d="M24 17c-4-3-9-4-14-3v18c5-1 10 0 14 3 4-3 9-4 14-3V14c-5-1-10 0-14 3z" fill="#fff"/><path d="M24 17v18" stroke="#d8512f" stroke-width="2"/><path d="M14 20l6 1.500M14 25l6 1.500M34 20l-6 1.500M34 25l-6 1.500" stroke="#e79a84" stroke-width="2"/><path d="M24 5l1.500 3.200 3.500.4-2.600 2.400.7 3.500-3.100-1.700-3.100 1.700.7-3.500L19 8.600l3.500-.4z" fill="#ffc93c"/>'],
    ['#e0a100', '<path d="M17 11h14v8a7 7 0 01-14 0z" fill="#fff"/><path d="M17 13h-5c0 6 2 8 6 8M31 13h5c0 6-2 8-6 8" fill="none" stroke="#fff" stroke-width="2.500"/><path d="M22 25h4v5h-4zM17 30h14v5H17z" fill="#fff"/><path d="M24 12.500l1.200 2.500 2.700.3-2 1.900.5 2.700-2.400-1.300-2.400 1.300.5-2.700-2-1.900 2.700-.3z" fill="#e0a100"/>'],
  ];
  // The Indonesian ranks have a world-class scientist where the English ones have a professor.
  const GLOBE = '<circle cx="24" cy="23" r="12.500" fill="#bfe6ff" stroke="#fff" stroke-width="2.500"/><path d="M15 17c3-4 7-3 8-1s-2 3-1 5-3 4-5 2-3-3-2-6zM27 25c3-2 7-1 7 1s-3 6-6 6-3-5-1-7zM28 13c2 0 5 2 6 5-2 1-5 0-6-2z" fill="#3fa66a"/><path d="M17 39h14" stroke="#ffc93c" stroke-width="3" stroke-linecap="round"/><path d="M36 7l1.300 2.700 3 .4-2.200 2 .6 2.900-2.700-1.400-2.700 1.400.6-2.900-2.200-2 3-.4z" fill="#ffc93c"/>';
  const badge = (r, off) => `<svg class="badge${off ? ' off' : ''}" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22.500" fill="${off ? '#40597a' : BADGES[r][0]}" stroke="${off ? '#6f86a3' : r > 5 ? '#ffc93c' : '#fff'}" stroke-width="3"/>${r === 7 && save.lang === 'id' ? GLOBE : BADGES[r][1]}</svg>`;

  const ICON = {
    next: '<path d="M9 5l7 7-7 7"/>',
    back: '<path d="M15 5l-7 7 7 7"/>',
    gear: '<path d="M4 7h9m5 0h2M4 17h2m5 0h9"/><circle cx="15.5" cy="7" r="2.5"/><circle cx="8.5" cy="17" r="2.5"/>',
    book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3zM5 17a3 3 0 013-3h11"/>',
    bulb: '<path d="M9 18h6m-5 3h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
    turn: '<path d="M19 12a7 7 0 11-2-5M19 3v5h-5"/>',
    play: '<path d="M8 5l11 7-11 7z" fill="currentColor"/>',
    home: '<path d="M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6"/>',
    grid: '<rect x="4" y="4" width="6" height="6" rx="1.500"/><rect x="14" y="4" width="6" height="6" rx="1.500"/><rect x="4" y="14" width="6" height="6" rx="1.500"/><rect x="14" y="14" width="6" height="6" rx="1.500"/>',
    copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5V4H4v11h1"/>',
    pen: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>',
    quiz: '<path d="M4 5h16v11h-8l-4 4v-4H4z"/><path d="M9.800 9a2.200 2.200 0 114 1.200c-.7.7-1.700 1-1.700 2M12 14v.1"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
  };
  const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
  // The main button of a screen, and the small round ones below it.
  const goBtn = (attr, label, small = '', n = 'play') => `<button class="big go" ${attr}><span class="tip">${icon(n)}</span><span class="say">${label}${small ? `<small>${small}</small>` : ''}</span></button>`;
  const mini = (attr, n, label) => `<button class="mini" ${attr}><span>${icon(n)}</span><b>${label}</b></button>`;
  // Every screen but the notebook shows itself whole. Where the room is short, the classes t1, t2 and t3
  // are added one by one, and each makes the screen a little more compact. If even that is not enough, .long lets it scroll.
  const squeeze = el => {
    el.classList.remove('t1', 't2', 't3', 'long');
    for (const t of ['t1', 't2', 't3']) if (el.scrollHeight > el.clientHeight + 1) el.classList.add(t);
    el.classList.toggle('long', el.scrollHeight > el.clientHeight + 2);
  };
  const squeezeAll = () => [app.classList.contains('one') && app, sheet.open && sheet, $('.qa')].forEach(el => el && squeeze(el));
  addEventListener('resize', squeezeAll);
  document.fonts?.ready.then(squeezeAll);
  function openSheet() { sheet.showModal(); sheet.scrollTop = 0; squeeze(sheet); }
  // A stack of cards, one in view: [title, text, right or wrong]. Arrows, dots or a swipe turn it.
  const deck = (id, list) => `<section class="deck" id="${id}"><div class="page" aria-live="polite"></div><nav><button data-by="-1" aria-label="${T().prevCard}">${icon('back')}</button><span class="dots">${list.length > 12 ? '' : list.map((x, i) => `<button data-n="${i}" class="${x[2] === undefined ? '' : x[2] ? 'ok' : 'missed'}" aria-label="${i + 1}"></button>`).join('')}</span><button data-by="1" aria-label="${T().nextCard}">${icon('next')}</button></nav></section>`;
  function dealDeck(id, list) {
    const el = $('#' + id), page = $('.page', el);
    let n = 0, x0 = null;
    const show = k => {
      n = (k + list.length) % list.length;
      const [title, text, ok] = list[n];
      page.className = `page${ok === undefined ? '' : ok ? ' ok' : ' missed'}`;
      page.innerHTML = `${title ? `<b>${title}${ok === undefined ? '' : `<i aria-label="${ok ? T().correct : T().wrong}">${ok ? '✓' : '✗'}</i>`}</b>` : ''}<p>${esc(text)}</p>`;
      if (list.length > 12) $('.dots', el).textContent = `${n + 1} / ${list.length}`;
      el.querySelectorAll('[data-n]').forEach((b, i) => b.classList.toggle('now', i === n));
    };
    el.querySelectorAll('[data-by]').forEach(b => { b.hidden = list.length < 2; b.onclick = () => { Sound.play('tap'); show(n + +b.dataset.by); }; });
    el.querySelectorAll('[data-n]').forEach(b => b.onclick = () => show(+b.dataset.n));
    page.onpointerdown = e => { x0 = e.clientX; };
    page.onpointerup = e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40 && list.length > 1) show(n + (e.clientX < x0 ? 1 : -1)); x0 = null; };
    // The page is as tall as its longest text needs, so nothing moves while turning.
    let tall = 0;
    list.forEach((_, i) => { show(i); tall = Math.max(tall, page.scrollHeight); });
    page.style.minHeight = tall + 'px';
    show(0);
  }
  const star = on => `<svg class="star${on ? ' on' : ''}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.900-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z"/></svg>`;
  const stars = n => `<span class="stars" role="img" aria-label="${n}/3">${[1, 2, 3].map(i => star(i <= n)).join('')}</span>`;

  // ---- Saved progress -------------------------------------------------------
  const KEY = 'science-words';
  const fresh = () => ({lang: (navigator.language || '').toLowerCase().startsWith('id') ? 'id' : 'en', sound: true, music: true, vibrate: true, timer: true, clues: false,
    stars: {}, terms: {}, xp: null, scores: {}, name: '', rush: {}, quiz: {}, miss: {}, seen: {}, mode: {}, open: {}, daily: {last: '', streak: 0}, last: ''});
  let save = fresh();
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { /* storage unavailable: play without saving */ }
  if (!STRINGS[save.lang]) save.lang = 'en';
  // Players from before scoring keep credit for the stars they have.
  save.xp ??= Object.values(save.stars).reduce((n, s) => n + s * 100, 0);
  const rankOf = xp => RANKS.findLastIndex ? RANKS.findLastIndex(n => xp >= n) : RANKS.filter(n => xp >= n).length - 1;
  const num = n => n.toLocaleString(save.lang === 'id' ? 'id-ID' : 'en-GB');
  function rankBar(front) {
    const r = rankOf(save.xp), next = RANKS[r + 1], s = T();
    return `<div class="rank">${badge(r)}${save.name || front ? `<em${save.name ? '' : ' class="none"'}>${esc(save.name || s.addName)}${front ? icon('pen') : ''}</em>` : ''}<b>${s.ranks[r]}</b><small>${next ? s.toNext(num(next - save.xp), s.ranks[r + 1]) : s.topRank}</small><i class="meter"><i style="width:${next ? 100 * (save.xp - RANKS[r]) / (next - RANKS[r]) : 100}%"></i></i><p><span><b>${num(save.xp)}</b> XP</span>${front ? '' : `<span><b>${s.gained(num(game.score))}</b></span>`}</p></div>`;
  }
  // XP adds up over every mode and both languages, and only sets the rank. Best scores stay apart, one for each language
  // and each mode that can be compared; levels can be repeated freely, so they count in stars. Every key starts with its language.
  const under = (o, start) => Object.keys(o).filter(k => k.startsWith(start)).map(k => o[k]);
  const most = (o, start) => Math.max(0, ...under(o, start));
  const bests = lang => {
    const s = T();
    return [[s.rush, most(save.rush, `${lang}-`)], [s.quiz, most(save.quiz, `${lang}-`)], [s.dailyShort, most(save.scores, `${lang}-daily-`)],
      [s.levels, under(save.stars, `${lang}-`).reduce((n, x) => n + x, 0), ' ★']]
      .map(([k, v, unit]) => `<div><dt>${k}</dt><dd>${v ? num(v) + (unit || '') : '–'}</dd></div>`).join('');
  };
  // All ranks with their badges, and the best score of each mode.
  function ranks() {
    const s = T(), r = rankOf(save.xp);
    sheet.className = 'ladder';
    sheet.innerHTML = `<div class="left"><label class="name"><span>${s.name}</span><input id="name" maxlength="16" autocomplete="nickname" enterkeyhint="done" value="${esc(save.name)}" placeholder="${s.addName}"></label>
      <div class="which"><h2>${s.highest}</h2><div class="langs" role="group" aria-label="${s.language}">${[['en', 'English'], ['id', 'Indonesia']].map(([l, name]) => `<button data-best="${l}" aria-pressed="${l === save.lang}" aria-label="${name}">${l.toUpperCase()}</button>`).join('')}</div></div>
      <dl>${bests(save.lang)}</dl><p class="xp">${s.xpHelp}</p></div>
      <div class="right"><h2>${s.rankList}</h2><ol>${RANKS.map((n, i) => `<li${i === r ? ' class="now" aria-current="true"' : ''}>${badge(i, i > r)}<b>${s.ranks[i]}</b><span>${num(n)} XP</span></li>`).join('')}</ol>
      <button class="big" id="shut">${s.close}</button></div>`;
    openSheet();
    $('#shut').onclick = () => sheet.close();
    // Looking at the scores of the other language does not change the language of the game.
    sheet.querySelectorAll('[data-best]').forEach(b => b.onclick = () => {
      sheet.querySelectorAll('[data-best]').forEach(x => x.setAttribute('aria-pressed', x === b));
      sheet.querySelector('dl').innerHTML = bests(b.dataset.best);
    });
    // Typing a name is optional, so the keyboard does not open by itself.
    $('#shut').focus({preventScroll: true});
    $('#name').oninput = e => { save.name = e.target.value.trim().slice(0, 16); store(); };
    $('#name').onkeydown = e => { if (e.key === 'Enter') sheet.close(); };
  }
  sheet.addEventListener('close', () => { if (sheet.classList.contains('ladder') && app.classList.contains('home')) home(); });
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* same */ } };

  const T = () => STRINGS[save.lang];
  const DATA = () => TERMS[save.lang];
  const topicId = (ed, t) => `${save.lang}-${ed}-${t}`;
  const cache = {};
  // Topic 'all' is the whole edition mixed together: one long path, as many levels as its topics have.
  const topicOf = (ed, t) => (t === 'all' && DATA()[ed] ? {name: T().mixed, words: [...uniqueTerms(ed)]} : DATA()[ed]?.[t]);
  const levelsOf = (ed, t) => cache[topicId(ed, t)] ||= Engine.levels(topicOf(ed, t), topicId(ed, t), t === 'all' ? DATA()[ed].length : 1);
  const starsOf = (ed, t, l) => save.stars[`${topicId(ed, t)}-${l}`] || 0;
  const uniqueTerms = ed => new Map(DATA()[ed].flatMap(t => t.words));
  const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const dayBefore = s => { const [y, m, d] = s.split('-').map(Number); const p = new Date(y, m - 1, d - 1); return [p.getFullYear(), p.getMonth() + 1, p.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
  const streak = () => (save.daily.last === today() || save.daily.last === dayBefore(today()) ? save.daily.streak : 0);
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  // A clue must not give away its own answer.
  const hide = (clue, word) => clue.replace(new RegExp(word, 'gi'), '…');

  // ---- Feedback -------------------------------------------------------------
  const applySound = () => Sound.set({sound: save.sound, music: save.music});
  applySound();
  for (const type of ['pointerup', 'keydown']) addEventListener(type, Sound.unlock, true);
  // Each event has its own feel. The Android app plays the phone's own haptic effects; browsers can only switch the motor on
  // for some milliseconds, and most motors do not move in less than about 10.
  const FEEL = {tick: 12, tap: 15, found: 35, bonus: [25, 50, 25], fever: [20, 30, 30, 30, 60], ice: [10, 30, 10, 30, 10], miss: [40, 60, 40], win: [40, 60, 40, 60, 120]};
  const buzz = kind => {
    if (!save.vibrate) return;
    try { if (window.AndroidHaptics) window.AndroidHaptics.play(kind); else navigator.vibrate?.(FEEL[kind]); } catch (e) { /* not allowed */ }
  };
  document.addEventListener('click', e => { if (e.target.closest('button')) buzz('tap'); }, true);
  const CHEER = '<img class="cheer" src="assets/owl-happy.webp" alt="">';
  let toastTimer;
  function toast(html, ms = 2600) {
    toastEl.innerHTML = html;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('on'), ms);
  }

  // ---- Navigation: #biology, #play-biology-2-0, #daily, #notebook, #options ---
  const go = name => { if (location.hash.slice(1) === name) route(); else location.hash = name; };
  let game = null;
  function route() {
    stopGame();
    if (sheet.open) sheet.close();
    toastEl.classList.remove('on');
    document.documentElement.lang = save.lang;
    document.title = T().title;
    const [a, ed, t, l] = location.hash.slice(1).split('-');
    // Every edition has its own song; Rush and Quiz have theirs.
    Sound.song(EDITIONS.includes(a) ? a : a === 'play' && EDITIONS.includes(ed) ? ed : a === 'daily' ? 'astronomy' : a === 'rush' || a === 'quiz' ? a : 'home');
    app.className = '';
    app.scrollTop = 0;
    // #biology is the list of topics, #biology-3 the levels of one, #biology-all-3 a part of the mixed path.
    if (EDITIONS.includes(a)) return ed === 'all' || topicOf(a, ed) ? levelsScreen(a, ed === 'all' ? 'all' : +ed, Math.min(+t || 0, DATA()[a].length - 1)) : topicsScreen(a);
    // New ideas are taught on a small board the first time a player is about to meet them.
    if (a === 'learn') return play({learn: 'start', all: ed === 'all'});
    if (a === 'play' && topicOf(ed, t) && levelsOf(ed, t)[l]) {
      const level = levelsOf(ed, t)[l];
      if (level.tier.back && !save.seen.back) return play({learn: 'back'});
      if (level.spin && !save.seen.spin) return play({learn: 'spin'});
      return play({ed, t: t === 'all' ? t : +t, l: +l});
    }
    if (a === 'daily' && !save.seen.back) return play({learn: 'back'});
    if (a === 'rush') return play({rush: EDITIONS.includes(ed) ? ed : 'all'});
    if (a === 'quiz') return quiz(EDITIONS.includes(ed) ? ed : 'all');
    if (a === 'daily') return play({daily: today()});
    if (a === 'notebook') return notebook();
    if (a === 'options') return options();
    if (!save.seen.start) return play({learn: 'start'});
    home();
  }
  addEventListener('hashchange', route);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-go]');
    if (b) { Sound.play('tap'); go(b.dataset.go); }
  });
  const bar = (title, back, right = '') => `<header class="bar"><button class="round" data-go="${back}" aria-label="${T().back}">${icon('back')}</button><h1>${title}</h1>${right}</header>`;

  // ---- Screens --------------------------------------------------------------
  function progress(ed) {
    let done = 0, all = 0;
    (save.mode[ed] === 'all' ? ['all'] : [...DATA()[ed].keys()]).forEach(t => levelsOf(ed, t).forEach((_, l) => { all++; if (starsOf(ed, t, l)) done++; }));
    return [done, all];
  }

  function home() {
    const s = T(), solved = save.daily.last === today(), run = streak();
    app.className = 'home one';
    const last = save.last.startsWith(save.lang + '|') ? save.last.split('|')[1] : '';
    app.innerHTML = `
      <header class="hero">
        <div class="tools">
          <button class="pill" data-go="notebook">${icon('book')}<span>${s.notebook}</span></button>
          <div class="langs" role="group" aria-label="${s.language}"><button data-lang="en" aria-pressed="${save.lang === 'en'}" aria-label="English">EN</button><button data-lang="id" aria-pressed="${save.lang === 'id'}" aria-label="Indonesia">ID</button></div>
          <button class="round" data-go="options" aria-label="${s.options}">${icon('gear')}</button>
        </div>
        ${owl(rankOf(save.xp))}
        <div class="name"><h1>${s.title}</h1><p class="tag">${s.tag}</p></div>
        <button class="plain" id="ranks">${rankBar(true)}</button>
      </header>
      <div class="modes">
        <button class="daily" data-go="daily"><b>${s.daily}</b><small>${run ? s.streak(run) : solved ? s.dailyDone : new Date().toLocaleDateString(save.lang === 'id' ? 'id-ID' : 'en-GB', {day: 'numeric', month: 'short'})}</small></button>
        ${fastButtons('all')}
      </div>
      ${last ? `<button class="daily resume" data-go="${last}"><span><b>${s.resume}</b><small>${lastName(last)}</small></span><span class="cta">${s.playNow}</span></button>` : ''}
      <section class="editions">
        ${EDITIONS.map(ed => {
          const [d, n] = progress(ed);
          return `<button class="edition ${ed}" data-go="${ed}"><img src="assets/${ed}.webp" alt=""><b>${s.editions[ed]}</b><small>${s.terms(uniqueTerms(ed).size)}</small><i class="meter"><i style="width:${100 * d / n}%"></i></i></button>`;
        }).join('')}
      </section>`;
    $('#ranks').onclick = () => { Sound.play('tap'); ranks(); };
    app.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { save.lang = b.dataset.lang; store(); route(); });
    squeeze(app);
  }
  // Rush and Quiz, over everything or within one edition.
  function fastButtons(ed) {
    const s = T(), id = `${save.lang}-${ed}`, to = ed === 'all' ? '' : '-' + ed;
    return `<button class="daily fast" data-go="rush${to}"><b>${s.rush}</b><small>${save.rush[id] ? s.best(num(save.rush[id])) : s.rushTag}</small></button>
        <button class="daily ask4" data-go="quiz${to}"><b>${s.quiz}</b><small>${save.quiz[id] ? s.best(num(save.quiz[id])) : s.quizTag}</small></button>`;
  }
  function lastName(hash) {
    const [, ed, t, l] = hash.split('-');
    return topicOf(ed, t) ? `${esc(topicOf(ed, t).name)}, ${T().level(+l + 1)}` : '';
  }

  function levelButton(ed, t, l) {
    const s = T(), got = starsOf(ed, t, l), open = l === 0 || starsOf(ed, t, l - 1) > 0, last = levelsOf(ed, t)[l].spin;
    return `<button class="lv${got ? ' won' : ''}${open ? '' : ' shut'}" ${open ? `data-go="play-${ed}-${t}-${l}"` : 'data-shut'} aria-label="${s.level(l + 1)}">${open ? `<b>${l + 1}${last ? icon('turn') : ''}</b>` : icon(last ? 'turn' : 'lock')}${got ? stars(got) : ''}</button>`;
  }
  // The levels are shown twelve at a time: a topic, or a part of the mixed path.
  const hub = w => (!w.ed ? (w.rush && w.rush !== 'all' ? w.rush : 'home') : w.t === undefined ? w.ed : w.t === 'all' ? `${w.ed}-all-${Math.floor(w.l / 12)}` : `${w.ed}-${w.t}`);
  function topicsScreen(ed) {
    const s = T(), [d, n] = progress(ed), mix = save.mode[ed] === 'all', all = levelsOf(ed, 'all');
    app.className = `topics one ${ed}`;
    const tile = (name, t, from, to) => {
      const won = levelsOf(ed, t).slice(from, from + 12).filter((_, i) => starsOf(ed, t, from + i)).length, shut = t === 'all' && from && !starsOf(ed, t, from - 1);
      return `<button class="tile" data-go="${to}"><b>${esc(name)}</b><small>${shut ? icon('lock') : ''}${won}/12</small><i class="meter"><i style="width:${100 * won / 12}%"></i></i></button>`;
    };
    app.innerHTML = bar(`${s.editions[ed]}<small>${s.done(d, n)}</small>`, 'home', `<img class="mark" src="assets/${ed}.webp" alt="">`) + `
      <div class="seg mode" role="group" aria-label="${s.modeAsk}"><button data-mode="topic" aria-pressed="${!mix}">${s.byTopic}</button><button data-mode="all" aria-pressed="${mix}">${s.mixed}</button></div>
      <div class="modes two">${fastButtons(ed)}</div>
      <div class="tiles">${DATA()[ed].map((topic, i) => (mix ? tile(s.part(i * 12 + 1, i * 12 + 12), 'all', i * 12, `${ed}-all-${i}`) : tile(topic.name, i, 0, `${ed}-${i}`))).join('')}</div>`;
    squeeze(app);
    const choose = root => root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { Sound.play('tap'); save.mode[ed] = b.dataset.mode; store(); route(); });
    choose(app);
    if (save.mode[ed]) return;
    // First visit to an edition: ask how to play it. The switch above changes it later.
    sheet.className = `pick ${ed}`;
    sheet.innerHTML = `<h2>${s.modeAsk}</h2><button class="daily" data-mode="topic"><b>${s.byTopic}</b><small>${s.byTopicInfo}</small></button><button class="daily fast" data-mode="all"><b>${s.mixed}</b><small>${s.mixedInfo(all.length)}</small></button>`;
    choose(sheet);
    openSheet();
  }
  function levelsScreen(ed, t, part) {
    const s = T(), mix = t === 'all', from = mix ? part * 12 : 0, at = mix ? part : t, count = DATA()[ed].length, to = i => `${ed}-${mix ? 'all-' : ''}${i}`;
    const twelve = levelsOf(ed, t).slice(from, from + 12), next = twelve.findIndex((_, i) => !starsOf(ed, t, from + i)), open = next >= 0 && (from + next === 0 || starsOf(ed, t, from + next - 1));
    app.className = `topics one ${ed}`;
    app.innerHTML = bar(`${mix ? s.part(from + 1, from + 12) : esc(topicOf(ed, t).name)}<small>${s.editions[ed]}${mix ? ` · ${s.mixed}` : ''}</small>`, ed, `<img class="mark" src="assets/${ed}.webp" alt="">`) + `
      <div class="levels">${twelve.map((_, i) => levelButton(ed, t, from + i)).join('')}</div>
      ${open ? goBtn(`data-go="play-${ed}-${t}-${from + next}"`, s.playNow, s.level(from + next + 1)) : ''}
      <nav class="turn"><button data-go="${to(at - 1)}"${at ? '' : ' disabled'}>${icon('back')}<span>${s.prevCard}</span></button><button data-go="${to(at + 1)}"${at < count - 1 ? '' : ' disabled'}><span>${s.nextCard}</span>${icon('next')}</button></nav>`;
    app.querySelectorAll('[data-shut]').forEach(b => b.onclick = () => toast(s.locked));
    squeeze(app);
  }

  function notebook() {
    const s = T();
    app.className = 'notes';
    const mine = EDITIONS.flatMap(ed => [...uniqueTerms(ed)].filter(([w]) => save.terms[`${save.lang}-${ed}-${w}`]).map(([w, c]) => ({ed, w, c}))).sort((a, b) => a.w.localeCompare(b.w));
    const total = EDITIONS.reduce((n, ed) => n + uniqueTerms(ed).size, 0);
    app.innerHTML = bar(s.notebook, 'home') + `<p class="sum">${s.collected(mine.length, total)}</p>` + (mine.length
      ? `<input id="find" type="search" placeholder="${s.search}" aria-label="${s.search}"><dl id="terms" class="terms"></dl><nav id="az" aria-label="${s.index}"></nav><b id="big" aria-hidden="true"></b>`
      : `<div class="blank"><img src="assets/owl-idea.webp" alt=""><p>${s.empty}</p><button class="big" data-go="daily">${s.daily}</button></div>`);
    if (!mine.length) return;
    const draw = q => {
      const hits = mine.filter(m => m.w.includes(q.toUpperCase()) || m.c.toLowerCase().includes(q.toLowerCase()));
      $('#terms').innerHTML = hits.map((m, i) => `<div class="${m.ed}"${i && hits[i - 1].w[0] === m.w[0] ? '' : ` data-at="${m.w[0]}"`}><dt>${m.w}<span>${s.editions[m.ed]}</span></dt><dd>${esc(m.c)}</dd></div>`).join('') || `<p>${s.none}</p>`;
      const has = new Set(hits.map(m => m.w[0]));
      $('#az').innerHTML = [...AZ].map(c => `<button data-c="${c}"${has.has(c) ? '' : ' disabled'} tabindex="-1">${c}</button>`).join('');
      mark();
    };
    // The index: tap a letter, or slide a finger along it, to jump to the terms that start with it.
    const az = $('#az'), big = $('#big'), AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const heads = () => [...app.querySelectorAll('[data-at]')];
    let at = '';
    const jump = y => {
      const r = az.getBoundingClientRect(), i = Math.max(0, Math.min(25, Math.floor((y - r.top) / r.height * 26)));
      // A letter without terms leads to the next one that has them.
      const list = heads(), to = list.find(h => h.dataset.at >= AZ[i]) || list[list.length - 1];
      if (!to) return;
      big.textContent = to.dataset.at;
      big.style.top = `${Math.max(40, Math.min(innerHeight - 40, y))}px`;
      big.classList.add('on');
      if (to.dataset.at === at) return;
      at = to.dataset.at;
      app.scrollTop += to.getBoundingClientRect().top - 10;
      mark(at);
      Sound.play('letter', AZ.indexOf(at) % 12); buzz('tick');
    };
    const mark = c => {
      c ||= heads().filter(h => h.getBoundingClientRect().top < innerHeight * 0.4).pop()?.dataset.at;
      az.querySelectorAll('button').forEach(b => b.classList.toggle('now', b.dataset.c === c));
    };
    const letGo = () => { at = ''; big.classList.remove('on'); };
    az.onpointerdown = e => { e.preventDefault(); az.setPointerCapture(e.pointerId); jump(e.clientY); };
    az.onpointermove = e => { if (az.hasPointerCapture(e.pointerId)) jump(e.clientY); };
    az.onpointerup = az.onpointercancel = letGo;
    let due = 0;
    app.onscroll = () => { if (!az.isConnected) { app.onscroll = null; return; } if (!at) { cancelAnimationFrame(due); due = requestAnimationFrame(() => mark()); } };
    $('#find').oninput = e => draw(e.target.value.trim());
    draw('');
  }

  function options(tab = 'settings') {
    const s = T(), tips = s.howText.map(x => ['', x]);
    app.className = 'opts one';
    const sw = (k, label) => `<label class="sw"><span>${label}</span><input type="checkbox" id="opt-${k}" ${save[k] ? 'checked' : ''}></label>`;
    app.innerHTML = bar(s.options, 'home') + `
      <div class="seg mode three" role="group">${[['settings', s.options], ['how', s.how], ['credits', s.credits]].map(([k, v]) => `<button data-tab="${k}" aria-pressed="${k === tab}">${v}</button>`).join('')}</div>` + {
      settings: `<div class="panel">
        <label class="sw"><span>${s.language}</span><select id="opt-lang"><option value="en">English</option><option value="id">Indonesia</option></select></label>
        ${sw('sound', s.sound)}${sw('music', s.music)}${sw('vibrate', s.vibrate)}${sw('timer', s.timer)}
      </div>
      <button class="ghost" id="reset">${s.reset}</button>`,
      how: deck('tips', tips) + goBtn('data-go="learn-all"', s.learn, s.replayLearn),
      credits: `<div class="panel"><p>${s.creditText}</p></div>`,
    }[tab];
    app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { Sound.play('tap'); options(b.dataset.tab); });
    if (tab === 'how') dealDeck('tips', tips);
    squeeze(app);
    if (tab !== 'settings') return;
    $('#opt-lang').value = save.lang;
    $('#opt-lang').onchange = e => { save.lang = e.target.value; store(); route(); };
    for (const k of ['sound', 'music', 'vibrate', 'timer']) $('#opt-' + k).onchange = e => {
      save[k] = e.target.checked;
      store(); applySound();
      if (k === 'sound') Sound.play('found');
      if (k === 'vibrate') buzz('found');
    };
    $('#reset').onclick = () => {
      sheet.innerHTML = `<p class="ask">${s.resetAsk}</p><div class="row"><button class="ghost" id="no">${s.no}</button><button class="big" id="yes">${s.yes}</button></div>`;
      sheet.className = '';
      openSheet();
      $('#no').onclick = () => sheet.close();
      $('#yes').onclick = () => { save = {...fresh(), name: save.name, lang: save.lang, sound: save.sound, music: save.music, vibrate: save.vibrate, timer: save.timer, xp: 0}; store(); go('home'); };
    };
  }

  // ---- Play -----------------------------------------------------------------
  function stopGame() {
    if (!game) return;
    clearInterval(game.tick);
    game.resize?.disconnect();
    if (!game.over) keep();
    if ((game.rush || game.quiz) && !game.over) bank();
    game = null;
  }
  function keep() {
    if (game.rush || game.learn || game.quiz) return;
    save.open = {[game.id]: {v: BOARD, seed: game.seed, again: game.again, found: [...game.found], hints: game.hints, used: game.used, secs: Math.floor(game.secs), score: game.score, top: game.top}};
    store();
  }

  function play(where) {
    const s = T();
    let p, id, title, theme, seed, again;
    for (const k in save.open) if (save.open[k].v !== BOARD) delete save.open[k];
    if (where.learn) {
      const steps = s.lessons[where.learn];
      p = {...Engine.lesson(steps, where.learn === 'spin', save.lang), words: steps.map(x => [x[0], x[6]])};
      id = 'learn'; title = s.learn; theme = 'physics';
    } else if (where.rush) {
      id = `${save.lang}-${where.rush}`;
      const pool = where.rush === 'all' ? Object.values(DATA()).flat().flatMap(x => x.words) : [...uniqueTerms(where.rush)];
      const recent = new Set(), run = Date.now();
      let board = 0, screen = '', most = Infinity;
      // Draws the next board. A board whose tiles come out too small is replaced by a smaller one, and that
      // size is remembered until the screen changes.
      where = {...where, next(g) {
        const now = `${innerWidth}x${innerHeight}`;
        if (now !== screen) { screen = now; most = Infinity; }
        if (recent.size > pool.length / 3) recent.clear();
        for (let size = Math.min(Engine.rushSize(board), most); ; size--) {
          Object.assign(g, Engine.rush(pool, `${run}:${board}`, save.lang, recent, board, size, innerWidth > innerHeight));
          g.turned = false;
          if (!g.board) break;
          deal(g); listWords();
          if (!size || g.fit() >= tileMin()) break;
          most = size - 1;
        }
        g.words.forEach(t => recent.add(t[0]));
        board++;
        return g;
      }};
      p = where.next({});
      title = s.rush; theme = where.rush === 'all' ? 'psychology' : where.rush;
    } else if (where.daily) {
      id = `${save.lang}-daily-${where.daily}`;
      p = Engine.daily(DATA(), where.daily, save.lang);
      title = s.daily; theme = 'astronomy';
    } else {
      const {ed, t, l} = where, topics = DATA()[ed], topic = topicOf(ed, t), first = levelsOf(ed, t)[l];
      id = `${topicId(ed, t)}-${l}`;
      // Every new game gets a new board. The first win uses the level's own words, so that a topic
      // shows all its terms; after that each replay also draws new words.
      const paused = save.open[id];
      seed = paused ? paused.seed || id : `${id}:${Math.random()}`;
      again = paused ? !!paused.again : starsOf(ed, t, l) > 0;
      const level = again ? Engine.redraw(topic, first, seed) : first;
      p = Engine.puzzle(level, topics.flatMap(x => x.words).filter(w => !level.words.some(v => v[0] === w[0])), seed, save.lang);
      title = topic.name; theme = ed;
      save.last = `${save.lang}|play-${ed}-${t}-${l}`;
    }
    const old = save.open[id] || {};
    game = {...p, id, seed, again, fever: 0, where, title, theme, found: new Set(old.found || []), hints: old.hints ?? FREE_HINTS, used: old.used || 0, secs: old.secs || 0, over: false,
      round: 1, learn: where.learn, rush: !!where.rush, left: RUSH_SECS, going: !where.rush, got: [], score: old.score || 0, top: old.top || 1, combo: 0, comboLeft: 0, tap: null, cursor: 0, hot: null};
    const g = game;
    app.className = `play ${theme}${g.rush ? ' rush' : ''}${g.learn ? ' learn' : ''}${g.spin ? ' spun' : ''}`;
    app.innerHTML = g.learn ? lessonPage(g) : bar(`${esc(title)}${where.daily ? '' : `<small>${g.rush ? `<span id="round">${s.round(1)}</span> · ${where.rush === 'all' ? s.rushAll : s.editions[where.rush]}` : g.spin ? s.finalLevel : s.level(where.l + 1)}</small>`}`, hub(where), `<b id="combo" aria-hidden="true"></b><span class="hud"><b id="score"></b><span id="time"${save.timer || g.rush ? '' : ' hidden'}></span></span><i id="fuse"></i>`) + `
      <div class="stage"><div class="board" id="board" tabindex="0" role="application" aria-label="${s.how}: ${s.howText[0]}" style="--c:${p.cols};--r:${p.rows}">
      </div></div>
      <section class="tray">
        <div class="trayhead">
          <div class="seg" role="group"><button id="m-words">${s.words}</button><button id="m-clues">${s.clues}</button></div>
          <span id="count"></span>
          <button class="hint" id="hint">${icon('bulb')}<span>${s.hint}<small id="hints"></small></span></button>
        </div>
        <div id="wordlist"></div>
      </section>`;
    g.board = $('#board');
    deal(g);
    if (g.learn) $('#skip').onclick = () => endLesson(g);
    else $('#m-words').onclick = () => { save.clues = false; store(); listWords(); };
    if (!g.learn) $('#m-clues').onclick = () => { save.clues = true; store(); listWords(); };
    if (!g.learn) $('#hint').onclick = hint;
    bindBoard(g);
    // The board takes the largest square cells that leave room for the list.
    g.fit = () => {
      const box = $('.stage').getBoundingClientRect();
      const size = (cols, rows) => Math.min((box.width - 16) / cols, (box.height - 16) / rows, 120);
      if (size(g.rows, g.cols) > size(g.cols, g.rows) * 1.04 && canTurn(g)) turn(g);
      const cell = Math.floor(size(g.cols, g.rows));
      g.board.style.setProperty('--s', cell + 'px');
      return cell;
    };
    g.resize = new ResizeObserver(() => { const was = g.turned; g.fit(); if (g.turned !== was) ink(); });
    g.resize.observe($('.stage'));
    g.tick = setInterval(() => {
      if (game !== g) return;
      const now = performance.now(), dt = Math.min((now - g.at) / 1000, 0.5);
      g.at = now;
      if (document.hidden || g.over || !g.going) return;
      const whole = Math.floor(g.secs);
      g.secs += dt;
      if (g.fever) {
        g.fever = Math.max(0, g.fever - dt);
        if (!g.fever) { g.combo = 0; hud(); }
      } else if (g.combo && (g.comboLeft -= dt) <= 0) { g.combo = 0; hud(); }
      if (g.rush) {
        const was = Math.ceil(g.left);
        g.left = Math.max(0, g.left - dt);
        if (Math.ceil(g.left) < was && g.left <= 5) { Sound.play('tick'); buzz('tick'); }
        Sound.mood(g.fever, g.left);
        if (!g.left) { g.over = true; clearInterval(g.tick); finishRush(); return; }
      } else if (Math.floor(g.secs) > whole && Math.floor(g.secs) % 10 === 0) keep();
      clockFace();
    }, 200);
    g.at = performance.now();
    clockFace(); hud();
    if (g.rush) toast(s.start, 5000);
    else for (const [k, tip] of [['ice', s.tipIce], ['gold', s.tipGold]]) if (g[k].length && !save.seen[k]) { save.seen[k] = 1; toast(tip, 6000); break; }
    keep();
    listWords();
    ink();
    if (!g.learn && g.words.every(t => g.found.has(t[0]))) { g.over = true; finish(); } // left just before the result appeared
  }

  // ---- Tutorial -------------------------------------------------------------
  const lessonPage = g => `<header class="bar"><h1>${g.title}</h1><button class="skip" id="skip">${T().skip}</button></header>
    <div class="stage"><div class="board" id="board" tabindex="0" role="application" aria-label="${T().learn}" style="--c:${g.cols};--r:${g.rows}"></div><b id="combo" hidden></b></div>
    <section class="tray guide"><img src="assets/owl-idea.webp" alt=""><div id="say" role="status"></div></section>
    <span hidden><b id="score"></b><span id="time"></span><i id="fuse"></i></span>`;
  function showStep() {
    const g = game, s = T(), steps = s.lessons[g.learn], i = steps.findIndex(x => !g.found.has(x[0])), done = steps[(i < 0 ? steps.length : i) - 1];
    const praise = done ? `<p class="got"><b>${done[0]}</b> ${esc(done[6])}</p>` : '';
    $('.finger')?.remove();
    if (i < 0) {
      g.over = true;
      $('#skip').hidden = true;
      $('#say').innerHTML = `${praise}<p>${s.lessonEnd[g.learn]}</p>${goBtn('id="onward"', g.learn === 'start' && !g.where.all ? s.ready : s.goOn)}`;
      $('#onward').onclick = () => endLesson(g);
      return;
    }
    const [, x, y, dx, dy, text] = steps[i], n = steps[i][0].length - 1;
    $('#say').innerHTML = `${praise}<p>${esc(text)}</p>`;
    g.board.insertAdjacentHTML('beforeend', `<i class="finger" style="--x:${x};--y:${y};--dx:${dx * n};--dy:${dy * n}"></i>`);
  }
  // Finished or skipped: remember it and go on to where the player was heading.
  function endLesson(g) {
    save.seen[g.learn] = 1;
    store();
    Sound.play('tap');
    const next = {start: 'back', back: 'spin'}[g.learn];
    if (g.where.all && next) { stopGame(); play({learn: next, all: true}); }
    else if (location.hash.startsWith('#learn')) go(g.where.all ? 'options' : 'home');
    else route();
  }

  // Puts the letters of the current puzzle on the board.
  function deal(g) {
    g.board.innerHTML = `<svg id="ink" viewBox="0 0 ${g.cols} ${g.rows}" aria-hidden="true"></svg>` + g.cells.map((c, i) => `<span${g.gold.includes(i) ? ' class="gold"' : ''} style="--d:${(i % g.cols) * 12 + Math.floor(i / g.cols) * 28}ms${g.spin ? `;--a:${g.spin[i]}deg` : ''}"><i${g.spin?.[i] ? ' class="tilt"' : ''}>${c}</i></span>`).join('');
    g.board.style.setProperty('--c', g.cols);
    g.board.style.setProperty('--r', g.rows);
    g.spans = [...g.board.querySelectorAll('span')];
    g.board.classList.remove('deal'); void g.board.offsetWidth; g.board.classList.add('deal');
  }
  // Swapping rows and columns keeps every word on a straight line, so one puzzle suits a wide and a tall screen,
  // also when a tablet is turned in the middle of a level. The tutorial has fixed places, so it stays as it is.
  // A diagonal that climbs to the right would come to run backwards: no such surprise on a level without backward words.
  function canTurn(g) {
    if (g.learn) return false;
    if (g.turned) return true;
    const ways = g.placed.map(({cells: [a, b]}) => [b % g.cols - a % g.cols, Math.floor(b / g.cols) - Math.floor(a / g.cols)]);
    return ways.some(([x, y]) => x < 0 || (!x && y < 0)) || !ways.some(([x, y]) => x > 0 && y < 0);
  }
  function turn(g) {
    const {cols, rows} = g, to = i => (i === null ? null : (i % cols) * rows + Math.floor(i / cols));
    const swap = list => list.map((_, i) => list[(i % rows) * cols + Math.floor(i / rows)]);
    g.cells = swap(g.cells);
    if (g.spin) g.spin = swap(g.spin);
    g.placed = g.placed.map(p => ({...p, cells: p.cells.map(to)}));
    g.gold = g.gold.map(to); g.ice = g.ice.map(to);
    g.hot = to(g.hot ?? null); g.tap = to(g.tap ?? null); g.cursor = to(g.cursor ?? 0);
    g.cols = rows; g.rows = cols; g.turned = !g.turned;
    g.drop?.();
    deal(g);
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  // A wave runs along the found word, then sparks fly to its entry in the list.
  function celebrate(hit, chip) {
    const g = game;
    hit.cells.forEach((c, i) => { const el = g.spans[c]; el.style.setProperty('--w', i * 45 + 'ms'); el.classList.remove('rip'); void el.offsetWidth; el.classList.add('rip'); });
    if (still.matches || !chip || !chip.animate) return;
    const to = chip.getBoundingClientRect(), box = $('#wordlist').getBoundingClientRect();
    const tx = to.left + to.width / 2, ty = Math.min(Math.max(to.top + to.height / 2, box.top), box.bottom);
    hit.cells.slice(0, 8).forEach((c, i) => {
      const r = g.spans[c].getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, dot = document.createElement('i');
      dot.className = 'spark';
      dot.style.background = colour(hit.word);
      document.body.append(dot);
      const bend = (i % 2 ? 1 : -1) * 40;
      dot.animate([
        {transform: `translate(${x}px, ${y}px) scale(1)`, opacity: 1},
        {transform: `translate(${(x + tx) / 2 + bend}px, ${(y + ty) / 2 - 20}px) scale(1.5)`, opacity: 1},
        {transform: `translate(${tx}px, ${ty}px) scale(.4)`, opacity: 0.6},
      ], {duration: 480, delay: i * 45, easing: 'ease-in', fill: 'backwards'}).finished.finally(() => dot.remove());
    });
  }
  function clockFace() {
    const g = game, el = $('#time');
    el.textContent = clock(g.rush ? Math.ceil(g.left) : g.secs);
    el.classList.toggle('low', g.rush && g.left <= 10);
    $('#fuse').style.width = `${g.fever ? 100 * g.fever / FEVER_SECS : g.rush ? Math.min(100, 100 * g.left / RUSH_SECS) : g.combo ? 100 * g.comboLeft / COMBO_SECS / (g.worth || 1) : 0}%`;
  }
  function hud() {
    const g = game, m = Math.min(g.combo, MAX_COMBO), el = $('#combo');
    $('#score').textContent = num(g.score);
    el.className = m > 1 ? `on m${m}` : '';
    if (m > 1) el.textContent = g.fever ? `x${2 * m}` : `x${m}`;
    app.classList.toggle('fever', g.fever > 0);
    g.board.classList.toggle('blaze', m > 2);
  }
  // Points for a word: 5 per letter, times the combo.
  function award(hit, isBonus) {
    const g = game;
    const hot = g.fever > 0;
    g.combo = Math.min(g.combo + 1, MAX_COMBO);
    g.comboLeft = COMBO_SECS * (g.worth || 1);
    g.top = Math.max(g.top, g.combo);
    const pts = Math.round(hit.word.length * 5 * g.combo * (isBonus ? 2 : 1) * (hit.cells.some(c => g.gold.includes(c)) ? 2 : 1) * (hot ? 2 : 1) * (g.spin ? 2 : 1) * (g.worth || 1) / 5) * 5;
    const ignite = !hot && g.combo === MAX_COMBO;
    if (ignite) g.fever = FEVER_SECS;
    g.score += pts;
    const mid = hit.cells[Math.floor(hit.cells.length / 2)], up = document.createElement('b');
    up.className = 'plus';
    up.textContent = `+${pts}`;
    up.style.left = `${100 * (Math.max(1, Math.min(g.cols - 2, mid % g.cols)) + 0.5) / g.cols}%`;
    up.style.top = `${100 * Math.max(1, Math.floor(mid / g.cols)) / g.rows}%`;
    g.board.append(up);
    setTimeout(() => up.remove(), 900);
    hud(); clockFace();
    const el = $('#combo');
    el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
    return ignite;
  }
  // Adds the score of a finished game to the total and reports a new rank.
  function bank() {
    const before = rankOf(save.xp);
    save.xp += game.score;
    if (game.quiz) save.quiz[game.id] = Math.max(save.quiz[game.id] || 0, game.score);
    if (game.rush) save.rush[game.id] = Math.max(save.rush[game.id] || 0, game.score);
    store();
    const now = rankOf(save.xp);
    return now > before ? now : 0;
  }

  const placed = w => game.placed.find(p => p.word === w);
  const colour = w => (game.bonus && w === game.bonus[0] ? '#aebdd3' : INKS[game.words.findIndex(t => t[0] === w) % INKS.length]);

  function listWords() {
    if (game.learn) return showStep();
    const g = game, s = T(), n = g.words.filter(t => g.found.has(t[0])).length;
    const clues = save.clues && !g.rush;
    $('#m-words').setAttribute('aria-pressed', !save.clues);
    $('#m-clues').setAttribute('aria-pressed', save.clues);
    $('#count').textContent = `${n}/${g.words.length}`;
    $('#hints').textContent = s.left(g.hints);
    const list = $('#wordlist');
    list.className = clues ? 'clues' : 'words';
    const chip = ([w, c]) => {
      const f = g.found.has(w);
      if (!clues) return `<button class="w${f ? ' f' : ''}" data-w="${w}" style="--k:${colour(w)}">${w}</button>`;
      return `<button class="c${f ? ' f' : ''}" data-w="${w}" style="--k:${colour(w)}"><b>${f ? w : s.letters(w.length)}</b> ${esc(f ? c : hide(c, w))}</button>`;
    };
    const order = clues ? [...g.words].sort((a, b) => g.found.has(a[0]) - g.found.has(b[0])) : g.words;
    list.innerHTML = order.map(chip).join('') + (g.bonus && g.found.has(g.bonus[0]) ? chip(g.bonus) : '');
    // Tapping a listed word shows its meaning.
    list.querySelectorAll('[data-w]').forEach(b => b.onclick = () => {
      const t = g.words.concat(g.bonus ? [g.bonus] : []).find(x => x[0] === b.dataset.w);
      if (!clues || g.found.has(t[0])) toast(`<b>${t[0]}</b>${esc(t[1])}`, 4500);
    });
  }

  function ink(live) {
    const g = game, {cols} = g;
    const bar = (cells, col, cls = '') => {
      const [a, b] = [cells[0], cells[cells.length - 1]], xy = c => [(c % cols) + 0.5, Math.floor(c / cols) + 0.5];
      const [x1, y1] = xy(a), [x2, y2] = xy(b);
      return `<line class="${cls}" x1="${x1}" y1="${y1}" x2="${x2 + (a === b ? 0.001 : 0)}" y2="${y2}" stroke="${col}"/>`;
    };
    $('#ink').innerHTML = [...g.found].map(w => bar(placed(w).cells, colour(w))).join('') + (live ? bar(live, '#ffd447', 'live') : '');
    const on = new Set(live || []), tint = {}, ice = Engine.iceLeft(g, g.found);
    for (const w of g.found) for (const c of placed(w).cells) tint[c] = colour(w);
    g.spans.forEach((el, i) => {
      el.classList.toggle('f', !!tint[i]);
      if (tint[i]) el.style.setProperty('--k', tint[i]);
      if (el.classList.contains('ice') && !ice.includes(i)) { el.classList.add('crack'); setTimeout(() => el.classList.remove('crack'), 600); }
      el.classList.toggle('ice', ice.includes(i));
      el.classList.toggle('on', on.has(i));
      el.classList.toggle('hot', i === g.hot);
      el.classList.toggle('tap', i === g.tap);
    });
  }

  function bindBoard(g) {
    const at = e => {
      const r = g.board.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) / r.width * g.cols), y = Math.floor((e.clientY - r.top) / r.height * g.rows);
      return Math.max(0, Math.min(g.rows - 1, y)) * g.cols + Math.max(0, Math.min(g.cols - 1, x));
    };
    let from = null, run = null, moved = false;
    g.drop = () => { from = run = null; };
    g.board.addEventListener('pointerdown', e => {
      if (g.over || from !== null) return;
      e.preventDefault();
      if (!g.going) { g.going = true; toastEl.classList.remove('on'); }
      g.board.setPointerCapture(e.pointerId);
      from = at(e); run = [from]; moved = false;
      ink(run);
      Sound.play('letter', 0); buzz('tick');
    });
    g.board.addEventListener('pointermove', e => {
      if (from === null) return;
      const next = Engine.line(from, at(e), g.cols, g.rows);
      if (next.length > 1) moved = true;
      if (next.length !== run.length || next[next.length - 1] !== run[run.length - 1]) {
        run = next; ink(run); buzz('tick');
        Sound.play('letter', run.length - 1);
      }
    });
    const end = ok => {
      if (from === null) return;
      const cells = run, start = from;
      from = null;
      if (!ok) { ink(); return; }
      if (moved) { g.tap = null; attempt(cells); } else tapAt(start);
    };
    g.board.addEventListener('pointerup', () => end(true));
    g.board.addEventListener('pointercancel', () => end(false));
    // Keyboard: arrows move, Enter marks the first and then the last letter.
    g.board.addEventListener('keydown', e => {
      const step = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -g.cols, ArrowDown: g.cols}[e.key];
      if (step) {
        const n = g.cursor + step;
        if (n < 0 || n >= g.cells.length || (Math.abs(step) === 1 && Math.floor(n / g.cols) !== Math.floor(g.cursor / g.cols))) return e.preventDefault();
        g.cursor = n;
      } else if (e.key === 'Enter' || e.key === ' ') tapAt(g.cursor);
      else return;
      e.preventDefault();
      g.spans.forEach((el, i) => el.classList.toggle('cur', i === g.cursor));
    });
  }
  function tapAt(cell) {
    const g = game;
    if (g.over) return;
    if (g.tap === null) { g.tap = cell; ink(); return; }
    const cells = Engine.line(g.tap, cell, g.cols, g.rows);
    const straight = cells[cells.length - 1] === cell && cells.length > 1;
    g.tap = null;
    // A second tap off the line starts a new word instead.
    if (straight) attempt(cells); else { g.tap = cell; ink(); }
  }

  function attempt(cells) {
    const g = game, s = T();
    const same = p => p.cells.length === cells.length && (p.cells.every((c, i) => c === cells[i]) || p.cells.every((c, i) => c === cells[cells.length - 1 - i]));
    const hit = g.placed.find(p => !g.found.has(p.word) && same(p));
    const frozen = hit && hit.cells.some(c => Engine.iceLeft(g, g.found).includes(c));
    if (frozen) toast(s.iced, 3200);
    if (!hit || frozen) {
      ink();
      if (cells.length > 2) { Sound.play('miss'); buzz('miss'); g.board.classList.remove('no'); void g.board.offsetWidth; g.board.classList.add('no'); }
      return;
    }
    const iceBefore = Engine.iceLeft(g, g.found).length;
    g.found.add(hit.word);
    if (Engine.iceLeft(g, g.found).length < iceBefore) setTimeout(() => { Sound.play('ice'); buzz('ice'); }, 260);
    if (hit.cells[0] === g.hot) g.hot = null;
    const isBonus = g.bonus && hit.word === g.bonus[0];
    const term = isBonus ? g.bonus : g.words.find(t => t[0] === hit.word);
    if (g.learn) {
      Sound.play('found', g.found.size);
      buzz('found');
      ink(); celebrate(hit); showStep();
      return;
    }
    collect(term[0]);
    if (isBonus) g.hints++;
    const ignite = award(hit, isBonus);
    Sound.play(ignite ? 'fever' : isBonus ? 'bonus' : 'found', g.combo - 1);
    if (ignite) hoot(500);
    buzz(ignite ? 'fever' : isBonus ? 'bonus' : 'found');
    ink();
    listWords();
    keep();
    const left = g.words.some(t => !g.found.has(t[0])), tip = g.combo === 2 && !save.seen.combo && !g.rush ? s.tipCombo : '';
    if (tip) { save.seen.combo = 1; store(); }
    if (g.rush) {
      g.got.push(term);
      g.left += Math.round((RUSH_WORD + (left ? 0 : RUSH_BOARD)) * g.worth);
      clockFace();
      if (left) return;
      // Straight on to the next board, with the clock still running.
      setTimeout(() => {
        if (game !== g || g.over) return;
        Object.assign(g, {found: new Set(), tap: null, hot: null, cursor: 0});
        $('#round').textContent = s.round(++g.round);
        g.where.next(g); g.fit(); ink();
      }, 350);
      return;
    }
    celebrate(hit, $(`#wordlist [data-w="${hit.word}"]`));
    // In Rush the meanings come at the end, so nothing covers the clock.
    if (!g.rush) toast(`${ignite ? CHEER : ''}<b>${term[0]}</b>${isBonus ? `<em>${s.bonus}</em>` : ''}${ignite ? `<em>${s.fever}</em>` : ''}${tip ? `<em>${tip}</em>` : ''}${esc(term[1])}`, 4500);
    else if (ignite) toast(`${CHEER}<b>${s.fever}</b>`, 1100);
    if (!left) { g.over = true; clearInterval(g.tick); setTimeout(() => { if (game === g) finish(); }, 900); }
  }
  // The owl cheers. The delay lets the other sound finish first.
  const hoot = ms => setTimeout(() => Sound.play('owl'), ms);
  function collect(word) {
    const one = game.where.ed || (game.rush && game.where.rush !== 'all' && game.where.rush);
    for (const ed of one ? [one] : EDITIONS) if (uniqueTerms(ed).has(word)) save.terms[`${save.lang}-${ed}-${word}`] = 1;
  }

  function hint() {
    const g = game, s = T();
    if (g.over || g.rush) return;
    const ice = Engine.iceLeft(g, g.found), open = g.words.filter(t => !g.found.has(t[0]));
    const target = open.find(t => placed(t[0]).cells[0] === g.hot) || open.find(t => !placed(t[0]).cells.some(c => ice.includes(c))) || open[0];
    // In clue mode the hint names the clue, not the answer.
    const label = save.clues ? esc(hide(target[1], target[0])) : target[0];
    if (g.hot !== null) { toast(`<b>${label}</b>${s.hintAt}`); return; }
    if (!g.hints) { toast(s.noHints, 3600); return; }
    g.hints--; g.used++;
    g.hot = placed(target[0]).cells[0];
    Sound.play('hint');
    toast(`<b>${label}</b>${s.hintAt}`);
    ink(); listWords(); keep();
  }

  function finish() {
    const g = game, s = T(), w = g.where;
    const won = g.used === 0 ? 3 : g.used <= 2 ? 2 : 1;
    delete save.open[g.id];
    if (won === 3) g.score += 100;
    const best = g.score > (save.scores[g.id] || 0) && !!save.scores[g.id];
    save.scores[g.id] = Math.max(save.scores[g.id] || 0, g.score);
    const rank = bank();
    let next = '';
    if (w.daily) {
      if (save.daily.last !== w.daily) save.daily = {last: w.daily, streak: save.daily.last === dayBefore(w.daily) ? save.daily.streak + 1 : 1};
    } else {
      save.stars[g.id] = Math.max(save.stars[g.id] || 0, won);
      if (levelsOf(w.ed, w.t)[w.l + 1]) next = `play-${w.ed}-${w.t}-${w.l + 1}`;
      else if (w.t !== 'all' && DATA()[w.ed][w.t + 1]) next = `play-${w.ed}-${w.t + 1}-0`;
      save.last = next ? `${save.lang}|${next}` : '';
    }
    store();
    Sound.play('win');
    hoot(1300);
    buzz('win');
    toastEl.classList.remove('on');
    const all = g.words.concat(g.bonus && g.found.has(g.bonus[0]) ? [g.bonus] : []);
    sheet.className = `win ${g.theme}`;
    // The trophy is for the daily puzzle and for finishing a topic's final level.
    sheet.innerHTML = `<div class="left">
      ${w.daily || g.spin ? '<img src="assets/owl-trophy.webp" alt="" width="445" height="469">' : '<img class="happy" src="assets/owl-happy.webp" alt="" width="480" height="466">'}
      ${stars(won)}
      <h2>${won === 3 ? s.perfect : won === 2 ? s.great : s.solved}</h2>
      <p class="score">${s.points(num(g.score))}${best ? `<em>${s.record}</em>` : ''}</p>
      <p class="facts"><span>${s.time} <b>${clock(g.secs)}</b></span><span>${s.combo} <b>x${g.top}</b></span><span>${s.hintsUsed} <b>${g.used}</b></span></p>
      ${promo(rank)}</div><div class="right">
      <h3>${s.learned}</h3>${deck('found', all)}
      ${next ? goBtn(`data-go="${next}" autofocus`, s.next, w.l + 1 < levelsOf(w.ed, w.t).length ? s.level(w.l + 2) : lastName(next)) : goBtn('data-go="home" autofocus', s.home, '', 'home')}
      <div class="row">${w.daily ? mini('id="copy"', 'copy', s.share) : mini(`data-go="play-${w.ed}-${w.t}-${w.l}"`, 'turn', s.again) + mini(`data-go="${hub(w)}"`, 'grid', s.levels)}</div></div>`;
    openSheet(); dealDeck('found', all); squeeze(sheet);
    if (w.daily) $('#copy').onclick = e => {
      const b = e.currentTarget;
      navigator.clipboard?.writeText((save.name ? save.name + ': ' : '') + s.shareText(w.daily, '★'.repeat(won) + '☆'.repeat(3 - won), clock(g.secs))).then(() => { $('b', b).textContent = s.copied; }, () => {});
    };
  }
  // Rank progress on the result card, with the dressed-up owl after a promotion.
  const promo = rank => (rank ? `<div class="up">${owl(rank)}<b>${T().rankUp(T().ranks[rank])}</b></div>` : '') + rankBar();

  function finishRush() {
    const g = game, s = T(), old = save.rush[g.id] || 0, rank = bank();
    Sound.song('home');
    const back = g.where.rush === 'all' ? 'home' : g.where.rush;
    Sound.play('win');
    hoot(1300);
    buzz('win');
    toastEl.classList.remove('on');
    ink();
    sheet.className = `win ${g.theme}`;
    sheet.innerHTML = `<div class="left">
      ${rank ? '' : '<img src="assets/owl-trophy.webp" alt="" width="445" height="469">'}
      <h2>${g.score > old && old ? s.record : s.timeUp}</h2>
      <p class="score">${s.points(num(g.score))}</p>
      <p class="facts"><span>${s.wordsFound} <b>${g.got.length}</b></span><span>${s.combo} <b>x${g.top}</b></span><span>${s.best(num(save.rush[g.id]))}</span></p>
      ${promo(rank)}</div><div class="right">
      ${g.got.length ? `<h3>${s.learned}</h3>${deck('found', g.got)}` : ''}
      ${goBtn(`data-go="${location.hash.slice(1)}" autofocus`, s.again, s.rush, 'turn')}
      <div class="row">${back === 'home' ? '' : mini(`data-go="${back}"`, 'grid', s.topics)}${mini('data-go="home"', 'home', s.home)}</div></div>`;
    // A finger still dragging must not hit a button that appears under it.
    sheet.inert = true;
    openSheet();
    if (g.got.length) { dealDeck('found', g.got); squeeze(sheet); }
    setTimeout(() => { sheet.inert = false; }, 500);
  }

  // ---- Quiz -----------------------------------------------------------------
  function quiz(ed) {
    const s = T(), topics = ed === 'all' ? Object.values(DATA()).flat() : DATA()[ed], id = `${save.lang}-${ed}`, theme = ed === 'all' ? 'astronomy' : ed;
    const missed = new Set(Object.keys(save.miss).filter(k => k.startsWith(save.lang + '-')).map(k => k.slice(3)));
    const list = Engine.quiz(topics, Math.random(), missed);
    const g = game = {quiz: true, id, theme, where: ed === 'all' ? {} : {ed}, list, n: 0, score: 0, combo: 0, top: 1, right: 0, over: false, results: []};
    app.className = `play quiz ${theme}`;
    app.innerHTML = bar(`${s.quiz}<small><span id="qn"></span> · ${ed === 'all' ? s.rushAll : s.editions[ed]}</small>`, ed === 'all' ? 'home' : ed, '<b id="combo" aria-hidden="true"></b><span class="hud"><b id="score">0</b></span><i id="fuse"></i>') + `
      <main class="qa"><section class="ask"><img id="host" src="assets/owl-idea.webp" alt=""><p id="lead"></p><h2 id="q"></h2><p id="verdict" aria-live="polite"></p></section><div id="answers"></div>${goBtn('id="onward"', s.goOn)}</main>`;
    const show = () => {
      const q = list[g.n];
      g.done = false; g.since = performance.now();
      $('#qn').textContent = s.question(g.n + 1, list.length);
      $('#lead').textContent = q.reverse ? s.whichTerm : s.whichMeaning;
      $('#q').textContent = q.reverse ? q.term[1] : q.term[0];
      $('#q').className = q.reverse ? 'long' : '';
      $('#verdict').textContent = '';
      $('#host').src = 'assets/owl-idea.webp'; $('#host').className = '';
      $('#onward').classList.remove('on');
      $('#answers').className = q.reverse ? 'short' : '';
      $('#answers').innerHTML = q.options.map((o, i) => `<button class="ans" data-i="${i}" data-l="${'ABCD'[i]}" style="--d:${i * 50}ms">${esc(o[q.reverse ? 0 : 1])}</button>`).join('');
      $('#answers').querySelectorAll('button').forEach(b => b.onclick = () => answer(+b.dataset.i));
      $('.qa').scrollTop = 0;
      squeeze($('.qa'));
    };
    const answer = i => {
      if (g.done || game !== g) return;
      const q = list[g.n], pick = q.options[i], ok = pick === q.term, key = `${save.lang}-${q.term[0]}`, buttons = [...$('#answers').children];
      const quick = Math.max(0, 1 - (performance.now() - g.since) / 1000 / QUIZ_SECS);
      g.done = true;
      $('#fuse').style.width = 0;
      buttons.forEach((b, n) => { b.disabled = true; if (q.options[n] === q.term) b.classList.add('yes'); else if (n === i) b.classList.add('no'); else b.classList.add('dim'); });
      g.results.push([q.term, ok]);
      if (ok) {
        g.combo = Math.min(g.combo + 1, MAX_COMBO); g.top = Math.max(g.top, g.combo); g.right++;
        const pts = Math.round((20 + 20 * quick) * g.combo / 5) * 5;
        g.score += pts;
        collect(q.term[0]);
        delete save.miss[key];
        $('#host').src = 'assets/owl-happy.webp'; $('#host').className = 'yay';
        $('#verdict').textContent = `${s.correct} +${pts}`;
        Sound.play(g.combo === MAX_COMBO ? 'bonus' : 'found', g.combo - 1);
        buzz('found');
      } else {
        g.combo = 0;
        save.miss[key] = 1;
        $('#verdict').textContent = q.reverse ? s.thatTerm(pick[0], pick[1]) : s.thatMeaning(pick[0]);
        Sound.play('miss');
        buzz('miss');
      }
      $('#verdict').className = ok ? 'good' : 'bad';
      squeeze($('.qa'));
      store();
      const el = $('#combo');
      $('#score').textContent = num(g.score);
      el.className = g.combo > 1 ? `on pop m${g.combo}` : '';
      if (g.combo > 1) el.textContent = `x${g.combo}`;
      // The button waits a moment, so that a double tap does not skip the explanation.
      setTimeout(() => { if (game === g) { $('#onward').classList.add('on'); $('#onward').focus({preventScroll: true}); } }, 350);
    };
    $('#onward').onclick = () => {
      if (!g.done || g.over) return;
      Sound.play('tap');
      if (++g.n < list.length) show(); else finishQuiz();
    };
    g.tick = setInterval(() => { if (!g.done) $('#fuse').style.width = `${Math.max(0, 100 - (performance.now() - g.since) / 10 / QUIZ_SECS)}%`; }, 200);
    show();
  }
  function finishQuiz() {
    const g = game, s = T(), old = save.quiz[g.id] || 0, rank = bank(), won = g.right === g.list.length ? 3 : g.right >= g.list.length * 0.7 ? 2 : g.right >= g.list.length * 0.4 ? 1 : 0;
    g.over = true;
    clearInterval(g.tick);
    Sound.play('win'); buzz('win');
    if (won > 1) hoot(1300);
    sheet.className = `win ${g.theme}`;
    const review = g.results.map(([[t, c], ok]) => [t, c, ok]).sort((a, b) => a[2] - b[2]);
    sheet.innerHTML = `<div class="left">
      ${rank ? '' : `<img${won > 1 ? ' class="happy" src="assets/owl-happy.webp" width="480" height="466"' : ' src="assets/owl-idea.webp"'} alt="">`}
      ${stars(won)}
      <h2>${s.quizEnd(g.right, g.list.length)}</h2>
      <p class="score">${s.points(num(g.score))}${old && g.score > old ? `<em>${s.record}</em>` : ''}</p>
      <p class="facts"><span>${s.combo} <b>x${g.top}</b></span><span>${s.best(num(save.quiz[g.id]))}</span></p>
      ${promo(rank)}</div><div class="right">
      <h3>${s.review}</h3>${deck('found', review)}
      ${goBtn(`data-go="${location.hash.slice(1)}" autofocus`, s.again, s.quiz, 'turn')}
      <div class="row">${g.where.ed ? mini(`data-go="${g.where.ed}"`, 'grid', s.topics) : ''}${mini('data-go="home"', 'home', s.home)}</div></div>`;
    openSheet(); dealDeck('found', review); squeeze(sheet);
  }

  // Closing the result with Escape or the back key returns to the topic list.
  sheet.addEventListener('cancel', () => { if (sheet.classList.contains('win') && game) { const w = game.where; setTimeout(() => go(hub(w))); } });

  addEventListener('pagehide', () => { if (game && !game.over) keep(); });
  if ('serviceWorker' in navigator && /^(localhost|127\.0\.0\.1|.*\.github\.io)$/.test(location.hostname)) {
    // A new release takes over at once, unless a level is being played.
    if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!game) location.reload(); });
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
  route();

  // Opening animation, once per visit and only on the way to the home screen. A tap skips it.
  const splash = $('#splash');
  let seen = !!location.hash.slice(1) && location.hash !== '#home';
  try { seen ||= !!sessionStorage.getItem('splash'); sessionStorage.setItem('splash', '1'); } catch (e) { /* show it */ }
  if (seen) splash.remove();
  else {
    let n = 0;
    splash.innerHTML = `<div>${T().splash.map(w => `<p>${[...w].map(c => `<span style="--d:${n++ * 45}ms">${c}</span>`).join('')}</p>`).join('')}</div><img src="assets/owl-search.webp" alt="" width="367" height="436">`;
    const leave = () => { splash.classList.add('bye'); setTimeout(() => splash.remove(), 350); };
    splash.onclick = leave;
    setTimeout(leave, 2300);
  }
}
