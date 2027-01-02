// Puzzle engine: turns term lists into levels and levels into letter grids. No DOM here.
(function (root) {
  'use strict';

  // Seeded random numbers: one seed always gives the same board, so a paused game can be rebuilt.
  function hash(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }
  function rng(seed) {
    let a = hash(seed);
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(list, rand) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const DIRS = {H: [[1, 0]], V: [[0, 1]], D: [[1, 1], [1, -1]]}; // across, down, both diagonals
  // Difficulty grows a little with every level of a topic. back: share of words that run backwards. decoys: how many times
  // pieces of the words are laid as false starts. own: share of the filler taken from the letters of the words, which hides
  // them better. easy: no hidden bonus word, and no diagonal that climbs.
  const TIERS = [
    {cols: 6, rows: 6, count: 4, back: 0, gold: 0, ice: 0, decoys: 0, own: 0.1, easy: true},
    {cols: 6, rows: 7, count: 5, back: 0, gold: 0, ice: 0, decoys: 0, own: 0.2, easy: true},
    {cols: 7, rows: 8, count: 5, back: 0, gold: 1, ice: 0, decoys: 0, own: 0.35},
    {cols: 7, rows: 9, count: 6, back: 0, gold: 1, ice: 0, decoys: 1, own: 0.5},
    {cols: 8, rows: 9, count: 6, back: 0.2, gold: 1, ice: 0, decoys: 1}, // level 5: the first backward words
    {cols: 9, rows: 10, count: 7, back: 0.25, gold: 1, ice: 1},
    {cols: 10, rows: 10, count: 7, back: 0.3, gold: 1, ice: 1},
    {cols: 10, rows: 11, count: 8, back: 0.35, gold: 1, ice: 2},
    {cols: 10, rows: 11, count: 9, back: 0.4, gold: 1, ice: 2},
    {cols: 10, rows: 11, count: 9, back: 0.5, gold: 2, ice: 3},
    {cols: 10, rows: 11, count: 9, back: 0.5, gold: 2, ice: 3, decoys: 3}, // level 11
  ];
  const DAILY = {cols: 9, rows: 11, count: 8, back: 0.25, gold: 1, ice: 1};
  // The extra last level of a topic: turned letters, so a smaller board, fewer words and no ice.
  const FINAL = {cols: 8, rows: 9, count: 6, back: 0.25, gold: 1, ice: 0};

  // Two words clash when one hides inside the other, forwards or backwards.
  const flip = w => [...w].reverse().join('');
  const clash = (a, b) => a.includes(b) || b.includes(a) || a.includes(flip(b)) || b.includes(flip(a));

  function pick(pool, tier, chosen, count) {
    const side = Math.min(tier.cols, tier.rows), longest = Math.max(tier.cols, tier.rows) - 1, budget = tier.cols * tier.rows * 0.58;
    let letters = chosen.reduce((n, c) => n + c[0].length, 0);
    for (const t of pool) {
      if (chosen.length >= count) break;
      // A word as long as the short side can only run along the long side, so take few of those.
      if (t[0].length >= side && chosen.filter(c => c[0].length >= side).length >= (side > 8 ? 2 : 1)) continue;
      if (side > 8 && t[0].length >= side - 1 && chosen.filter(c => c[0].length >= side - 1).length >= 3) continue;
      if (t[0].length <= longest && !chosen.some(c => clash(c[0], t[0])) && (!letters || letters + t[0].length <= budget)) { chosen.push(t); letters += t[0].length; }
    }
    return chosen;
  }

  // Every topic has twelve levels; the mix of a whole edition has several such parts in a row. Each level takes the words used least so far, so all of them
  // appear and neighbouring levels differ. The last level has turned letters.
  const PER_TOPIC = 12;
  function levels(topic, seed, parts = 1) {
    const rand = rng('levels:' + seed), used = new Map(topic.words.map(t => [t, 0]));
    return Array.from({length: PER_TOPIC * parts}, (_, n) => {
      // Later parts skip the easiest boards.
      const i = n % PER_TOPIC, last = i === PER_TOPIC - 1;
      let tier = last ? FINAL : TIERS[n === i ? i : Math.max(i, 4)], words;
      // Long words fit in few places, so the larger boards take theirs first.
      const long = t => i > 3 && t[0].length >= Math.min(tier.cols, 9), order = shuffle(topic.words, rand);
      for (;;) {
        words = pick(order.slice().sort((a, b) => used.get(a) - used.get(b) || long(b) - long(a)), tier, [], tier.count);
        // Some topics have hardly any short words: then an early board grows a little rather than lose words.
        if (words.length === tier.count || last || tier.rows > 9) break;
        tier = tier.rows > tier.cols ? {...tier, cols: tier.cols + 1} : {...tier, rows: tier.rows + 1};
      }
      words.forEach(t => used.set(t, used.get(t) + 1));
      return {tier, words, spin: last};
    });
  }

  // A fresh draw from the whole topic, for playing a finished level again.
  function redraw(topic, level, seed) {
    return {...level, words: pick(shuffle(topic.words, rng('redraw:' + seed)), level.tier, [], level.tier.count)};
  }

  const LETTERS = {
    en: 'EEEEEEAAAAAIIIIIOOOOOTTTTNNNNRRRRSSSSLLLLCCCUUUDDPPMMHHGBFYWKVXZJQ',
    id: 'AAAAAAAAANNNNNNIIIIIEEEEETTTTKKKKRRRRSSSUUUMMMLLLDDGGPPBBOOHHYJWFCVZ',
  };
  const RUDE = ['FUCK', 'SHIT', 'CUNT', 'DICK', 'COCK', 'TWAT', 'SLUT', 'WHORE', 'NIGG', 'FAGG', 'RAPE', 'NAZI', 'PORN',
    'KONTOL', 'MEMEK', 'NGENTOT', 'ANJING', 'BANGSAT', 'PEPEK', 'JEMBUT', 'LONTE', 'TOLOL'];

  function lines(cells, cols, rows) {
    const out = [];
    const walk = (x, y, dx, dy) => {
      let s = '';
      for (; x >= 0 && y >= 0 && x < cols && y < rows; x += dx, y += dy) s += cells[y * cols + x];
      out.push(s);
    };
    for (let y = 0; y < rows; y++) { walk(0, y, 1, 0); walk(0, y, 1, 1); walk(0, y, 1, -1); }
    for (let x = 0; x < cols; x++) { walk(x, 0, 0, 1); if (x) { walk(x, 0, 1, 1); walk(x, rows - 1, 1, -1); } }
    return out;
  }
  function count(all, word) {
    let n = 0;
    for (const form of new Set([word, flip(word)]))
      for (const l of all) for (let i = l.indexOf(form); i >= 0; i = l.indexOf(form, i + 1)) n++;
    return n;
  }

  // Shares the words out over across, down and diagonal. The exact split changes from board to board.
  // A word is always shorter than the side it runs along, so its place cannot be guessed from its length.
  function axes(words, cols, rows, rand, easy) {
    const room = {H: cols - 1, V: rows - 1, D: Math.min(cols, rows) - 1};
    const n = words.length, third = Math.floor(n / 3), most = Math.ceil(n / 2);
    const left = {H: 1, V: 1, D: third};
    for (let k = n - 2 - third; k > 0;) {
      const a = 'HVD'[Math.floor(rand() * 3)];
      if (left[a] < (easy && a === 'D' ? third : most)) { left[a]++; k--; }
    }
    const plan = [];
    // Long words choose first: they have the fewest directions open to them.
    for (const w of shuffle(words, rand).sort((a, b) => b.length - a.length)) {
      const open = 'HVD'.split('').filter(a => left[a] > 0 && w.length <= room[a]);
      if (!open.length) return null;
      let r = rand() * open.reduce((n, a) => n + left[a], 0);
      const axis = open.find(a => (r -= left[a]) < 0) || open[0];
      left[axis]--;
      plan.push([w, axis]);
    }
    return plan;
  }

  // Every way to lay a word of a given length along one axis. Kept, because boards of one size share them.
  // Each spot has its cells and whether it follows the border of the board or ends in a corner,
  // where the eye looks first.
  const kept = new Map();
  function spots(length, axis, sign, cols, rows) {
    const key = [length, axis, sign, cols, rows].join();
    if (kept.has(key)) return kept.get(key);
    const n = length - 1, out = [], corner = (x, y) => (x === 0 || x === cols - 1) && (y === 0 || y === rows - 1);
    for (const way of DIRS[axis]) {
      const [dx, dy] = way.map(d => d * sign);
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const ex = x + dx * n, ey = y + dy * n;
        if (ex < 0 || ey < 0 || ex >= cols || ey >= rows) continue;
        out.push({at: Array.from({length}, (_, i) => (y + dy * i) * cols + x + dx * i), corner: corner(x, y) || corner(ex, ey),
          edge: (!dy && (y === 0 || y === rows - 1)) || (!dx && (x === 0 || x === cols - 1))});
      }
    }
    kept.set(key, out);
    return out;
  }
  // Two words lie side by side when they run the same way and at least two pairs of their letters touch.
  const step = at => Math.abs(at[1] - at[0]);
  const beside = (a, b, cols) => step(a) === step(b) && a.filter(c => b.some(d => c !== d && Math.abs(c % cols - d % cols) + Math.abs(Math.floor(c / cols) - Math.floor(d / cols)) === 1)).length >= 2;

  // False starts and false endings: pieces of the words that lead nowhere.
  function decoys(cells, words, cols, rows, rand, times = 2) {
    for (const w of shuffle(Array(times).fill(words).flat(), rand)) {
      const n = Math.max(2, w.length - 1 - Math.floor(rand() * 3)), part = rand() < 0.7 ? w.slice(0, n) : w.slice(-n);
      const axis = 'HVD'[Math.floor(rand() * 3)], fits = spots(part.length, axis, rand() < 0.5 ? -1 : 1, cols, rows)
        .filter(({at}) => at.every((c, i) => !cells[c] || cells[c] === part[i]) && at.filter(c => !cells[c]).length >= 2);
      if (fits.length) fits[Math.floor(rand() * fits.length)].at.forEach((c, i) => { cells[c] = part[i]; });
    }
  }

  // Places the words and fills the rest. Each word can be found in exactly one place.
  // Several boards are made and the one that gives the least away is kept.
  function grid(words, tier, seed, lang) {
    const {back} = tier, edgeMost = words.length > 5 || tier.easy ? 1 : 0;
    let best = null, made = 0, {cols, rows} = tier;
    for (let attempt = 0; attempt < (tier.fixed ? 300 : 1200) && made < 5 && !(best && attempt > 250); attempt++) {
      if (!best && !tier.fixed) { rows = tier.rows + Math.min(2, Math.floor(attempt / 300)); cols = tier.cols + (attempt >= 750); } // a crowded board grows
      const rand = rng(`grid:${seed}:${attempt}`), plan = axes(words, cols, rows, rand, tier.easy);
      if (!plan) continue;
      const cells = Array(cols * rows).fill(''), placed = [];
      const turned = shuffle(words, rand).slice(0, back && Math.max(1, Math.round(words.length * back + rand() * 2 - 1)));
      let edges = 0, corners = 0, crossed = 0, value = 0;
      const ok = plan.every(([word, axis]) => {
        const open = [];
        for (const spot of spots(word.length, axis, turned.includes(word) ? -1 : 1, cols, rows)) {
          const {at, edge, corner} = spot;
          if (tier.easy && at[1] - at[0] === 1 - cols) continue;
          if ((edge && edges >= edgeMost) || (corner && corners >= edgeMost)) continue;
          let shared = 0, i = 0;
          for (; i < at.length; i++) { const c = cells[at[i]]; if (c === word[i]) shared++; else if (c) break; }
          if (i === at.length) open.push({at, edge, corner, shared, score: Math.min(shared, 2) * 2 - (edge ? 2 : 0) - (corner ? 1 : 0) + rand() * 4});
        }
        const pick = open.sort((a, b) => b.score - a.score)
          .find(({at}) => !placed.some(p => (attempt < 900 && beside(p.cells, at, cols)) || p.cells.filter(c => at.includes(c)).length > 1));
        if (!pick) return false;
        pick.at.forEach((c, i) => { cells[c] = word[i]; });
        placed.push({word, cells: pick.at});
        edges += pick.edge; corners += pick.corner; crossed += pick.shared;
        value += (pick.shared ? 2 : 0) - pick.edge * 2 - pick.corner;
        return true;
      });
      if (!ok || (!crossed && !tier.easy && attempt < 1100)) continue;
      decoys(cells, words, cols, rows, rand, tier.decoys);
      // Most filler letters come from the words themselves, so an unusual letter is no longer a giveaway.
      const own = words.join(''), fill = LETTERS[lang] || LETTERS.en;
      const full = cells.map(c => { const from = rand() < (tier.own ?? 0.7) ? own : fill; return c || from[Math.floor(rand() * from.length)]; });
      const all = lines(full, cols, rows);
      if (words.some(w => count(all, w) !== 1)) continue;
      if (RUDE.some(r => !words.some(w => w.includes(r) || flip(w).includes(r)) && count(all, r))) continue;
      made++;
      value += new Set(placed.map(p => p.cells[1] - p.cells[0])).size; // the more different directions, the better
      if (!best || value > best.value) best = {value, board: {cols, rows, cells: full, placed}};
    }
    if (!best) throw new Error('No grid for ' + seed);
    return best.board;
  }

  // Special tiles. Gold doubles a word's score. Ice blocks a word until a word beside it is found.
  // Every iced word has a free neighbour, so a level can always be finished.
  function specials(p, seed, golds, ices) {
    const rand = rng('special:' + seed);
    const words = shuffle(p.placed.filter(w => !p.bonus || w.word !== p.bonus[0]), rand);
    const owners = c => p.placed.filter(w => w.cells.includes(c)).length;
    const ice = [], frozen = new Set(), keys = new Set();
    for (const w of words) {
      if (ice.length >= ices) break;
      if (keys.has(w.word)) continue;
      for (const c of shuffle(w.cells, rand)) {
        const key = owners(c) === 1 && words.find(k => k !== w && !frozen.has(k.word) && k.cells.some(d => near(c, d, p.cols)));
        if (!key) continue;
        ice.push(c); frozen.add(w.word); keys.add(key.word);
        break;
      }
    }
    const gold = words.slice(0, golds).map(w => shuffle(w.cells.filter(c => !ice.includes(c)), rand)[0]);
    return {...p, gold, ice};
  }
  const near = (a, b, cols) => Math.abs(a % cols - b % cols) <= 1 && Math.abs(Math.floor(a / cols) - Math.floor(b / cols)) <= 1;
  // Ice that is still whole after the given words were found.
  const iceLeft = (p, found) => p.ice.filter(c => !p.placed.some(w => found.has(w.word) && w.cells.some(d => near(c, d, p.cols))));

  // How far each letter is turned, in degrees: half of them get one, two or three quarter turns.
  function turns(n, seed) {
    const rand = rng('spin:' + seed);
    return shuffle(Array.from({length: n}, (_, i) => (i < n / 2 ? 90 * (1 + Math.floor(rand() * 3)) : 0)), rand);
  }

  // A small practice board with words in fixed places: [word, x, y, dx, dy].
  function lesson(spec, spin, lang) {
    const cols = 6, rows = 6, fill = LETTERS[lang] || LETTERS.en;
    const placed = spec.map(([word, x, y, dx, dy]) => ({word, cells: [...word].map((_, i) => (y + dy * i) * cols + x + dx * i)}));
    for (let attempt = 0; ; attempt++) {
      const rand = rng('lesson:' + attempt), cells = Array.from({length: cols * rows}, () => fill[Math.floor(rand() * fill.length)]);
      placed.forEach(p => p.cells.forEach((c, i) => { cells[c] = p.word[i]; }));
      const all = lines(cells, cols, rows);
      if (placed.every(p => count(all, p.word) === 1) && !RUDE.some(r => count(all, r)))
        return {cols, rows, cells, placed, gold: [], ice: [], bonus: null, spin: spin ? turns(cells.length, 'lesson') : null};
    }
  }

  // A playable puzzle: listed words plus one unlisted bonus word.
  function puzzle(level, bonusPool, seed, lang) {
    const rand = rng('bonus:' + seed);
    const listed = level.words;
    const room = Math.min(level.tier.cols, level.tier.rows, 7);
    const bonus = !level.tier.easy && shuffle(bonusPool, rand).find(t => t[0].length <= room && !listed.some(w => clash(w[0], t[0])));
    const terms = bonus ? listed.concat([bonus]) : listed;
    const p = {...grid(terms.map(t => t[0]), level.tier, seed, lang), words: listed, bonus: bonus || null};
    return {...specials(p, seed, level.tier.gold, level.tier.ice), spin: level.spin ? turns(p.cells.length, seed) : null};
  }

  // One puzzle a day, the same for everyone, mixing every edition.
  function daily(data, date, lang) {
    const rand = rng(`daily:${lang}:${date}`);
    const all = shuffle(Object.values(data).flat().flatMap(t => t.words), rand);
    const tier = DAILY;
    const words = pick(all, tier, [], tier.count);
    return puzzle({tier, words}, all.filter(t => !words.includes(t)), `daily:${lang}:${date}`, lang);
  }

  // Rush gets harder in two ways. How large a board gets depends on the screen: the game asks for the
  // largest size whose tiles are still easy to touch. More backward words and more false starts depend
  // only on the board number, so they are the same on every device.
  // Short side, long side, words.
  const SIZES = [[6, 7, 4], [7, 8, 5], [7, 9, 6], [8, 9, 6], [9, 10, 7], [10, 11, 8]];
  // The size that board number `board` (from 0) would like to have: it grows from the third board on.
  const rushSize = board => Math.min(Math.max(0, board - 1), SIZES.length - 1);
  function rush(terms, seed, lang, recent, board = 0, size = rushSize(board), wide = false) {
    const [short, long, count] = SIZES[size];
    const tier = {cols: wide ? long : short, rows: wide ? short : long, count, fixed: true,
      back: board && Math.min(0.7, 0.5 + 0.05 * Math.max(0, board - 2)), decoys: Math.min(4, 2 + Math.floor(board / 3))};
    // Larger boards take longer to search, so their words are worth more points and time.
    const worth = Math.sqrt(short * long / (SIZES[0][0] * SIZES[0][1]));
    for (let round = 0; ; round++) {
      const usable = shuffle(terms.filter(t => t[0].length <= 7), rng(`rush:${seed}:${round}`));
      const words = pick(usable.filter(t => !recent.has(t[0])), tier, [], count);
      if (words.length < count) pick(usable, tier, words, count);
      // Several long words can be too much for a board that may not grow: draw others, and in the end fewer.
      words.length = Math.min(words.length, Math.max(3, count - Math.max(0, round - 6)));
      try { return {...specials({...grid(words.map(t => t[0]), tier, `rush:${seed}:${round}`, lang), words, bonus: null}, seed, 1, 0), worth}; } catch (e) { /* next round */ }
    }
  }

  // Quiz questions: a term with four definitions, or every third time a definition with four terms.
  // The wrong answers come from the same topic. Terms that clearly share their wording with the right one are
  // left out, so only one answer fits. `again` holds terms missed earlier: some of them come first.
  const STOP = new Set('with that from which into this than when have more other their used such between through dari yang dan untuk dengan pada dalam atau oleh ke di'.split(' '));
  const terms = s => new Set(s.toLowerCase().split(/[^a-z]+/).filter(w => w.length > 3 && !STOP.has(w)));
  const alike = (a, b) => { const x = terms(a), y = terms(b), n = [...x].filter(w => y.has(w)).length; return n / Math.max(1, Math.min(x.size, y.size)) >= 0.5; };
  // A definition that repeats the start of its own term gives the answer away.
  const tells = ([word, clue], other = clue) => other.toUpperCase().includes(word.slice(0, Math.min(5, word.length)));
  function quiz(topics, seed, again = new Set(), count = 10) {
    const rand = rng('quiz:' + seed), seen = new Set(), out = [];
    const pool = shuffle(topics.flatMap(t => t.words.map(term => ({term, topic: t}))), rand).filter(q => !tells(q.term));
    const old = pool.filter(q => again.has(q.term[0])).slice(0, 3);
    for (const {term, topic} of old.concat(pool)) {
      if (out.length === count) break;
      if (seen.has(term[0])) continue;
      const wrong = [];
      // Definitions of about the same length, or the longest one would stand out.
      const near = shuffle(topic.words, rand).sort((a, b) => Math.round(Math.abs(a[1].length - term[1].length) / 15) - Math.round(Math.abs(b[1].length - term[1].length) / 15));
      for (const w of near) {
        if (wrong.length === 3) break;
        if ([term, ...wrong].some(v => v[0] === w[0] || clash(v[0], w[0]) || alike(v[1], w[1])) || tells(w) || tells(term, w[1]) || tells(w, term[1])) continue;
        wrong.push(w);
      }
      if (wrong.length < 3) continue;
      seen.add(term[0]);
      out.push({term, options: shuffle([term, ...wrong], rand), reverse: out.length % 3 === 2});
    }
    return shuffle(out, rand);
  }

  // Cells on the straight line nearest to a drag from a to b.
  function line(a, b, cols, rows) {
    const ax = a % cols, ay = Math.floor(a / cols), bx = b % cols, by = Math.floor(b / cols);
    const dx = bx - ax, dy = by - ay;
    if (!dx && !dy) return [a];
    const oct = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
    const sx = Math.round(Math.cos(oct * Math.PI / 4)), sy = Math.round(Math.sin(oct * Math.PI / 4));
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    const out = [];
    for (let i = 0, x = ax, y = ay; i <= steps && x >= 0 && y >= 0 && x < cols && y < rows; i++, x += sx, y += sy) out.push(y * cols + x);
    return out;
  }

  root.Engine = {levels, redraw, lesson, puzzle, daily, rush, rushSize, quiz, iceLeft, line, count, lines};
})(typeof window === 'undefined' ? globalThis : window);
