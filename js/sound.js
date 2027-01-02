// All sound is made here in code: marimba and bell notes in a small room, and a small band that plays js/songs.js.
// The effects stay on one pentatonic scale, so they always fit the music.
(function (root) {
  'use strict';
  const SCALE = [0, 2, 4, 7, 9]; // C major pentatonic
  const note = step => 261.63 * 2 ** (Math.floor(step / 5) + SCALE[((step % 5) + 5) % 5] / 12);

  function create(ctx) {
    const master = ctx.createGain(), limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -10; limit.ratio.value = 8; limit.attack.value = 0.003;
    master.gain.value = 1.5;
    master.connect(limit).connect(ctx.destination);

    // A short soft echo of a room, from fading noise.
    const len = Math.floor(ctx.sampleRate * 1.6), room = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = room.getChannelData(c);
      for (let i = 0, low = 0; i < len; i++) d[i] = (low += ((Math.random() * 2 - 1) - low) * 0.35) * (1 - i / len) ** 3;
    }
    const reverb = ctx.createConvolver(), wet = ctx.createGain();
    reverb.buffer = room; wet.gain.value = 0.55;
    reverb.connect(wet).connect(master);
    const fx = ctx.createGain();
    fx.connect(master); fx.connect(reverb);

    // One struck note: partials are [frequency ratio, level, seconds to fade].
    function strike(bus, freq, at, level, partials, pan = 0) {
      const out = ctx.createGain(), side = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      out.gain.value = level;
      if (side) { side.pan.value = pan; out.connect(side).connect(bus); } else out.connect(bus);
      partials.forEach(([ratio, amp, fade]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = freq * ratio;
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(amp, at + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0005, at + fade);
        o.connect(g).connect(out);
        o.start(at); o.stop(at + fade + 0.02);
      });
    }
    const MARIMBA = [[1, 1, 0.55], [3.93, 0.28, 0.16], [9.2, 0.07, 0.05]];
    const BELL = [[1, 0.8, 1.3], [2.01, 0.35, 0.9], [3.01, 0.16, 0.5], [5.4, 0.06, 0.25]];
    const KALIMBA = [[1, 0.9, 1.5], [2, 0.18, 0.7], [5.9, 0.05, 0.12]];

    // The owl calls "yoo-hoo": a hummed voice whose filter closes from "ee" to "oo", a third higher on the first note.
    function call(from, to, at, len, breathy) {
      const o = ctx.createOscillator(), shake = ctx.createOscillator(), depth = ctx.createGain(), mouth = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(from, at);
      o.frequency.exponentialRampToValueAtTime(to, at + len * 0.35);
      o.frequency.setValueAtTime(to, at + len * 0.7);
      o.frequency.exponentialRampToValueAtTime(to * 0.93, at + len);
      shake.frequency.value = 6.5; depth.gain.value = to * 0.012;
      shake.connect(depth).connect(o.frequency);
      mouth.type = 'lowpass'; mouth.Q.value = 3;
      mouth.frequency.setValueAtTime(breathy ? 900 : 2600, at);
      mouth.frequency.exponentialRampToValueAtTime(800, at + len * 0.4);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(0.2, at + 0.05);
      g.gain.setValueAtTime(0.2, at + len * 0.6);
      g.gain.linearRampToValueAtTime(0, at + len);
      o.connect(mouth).connect(g).connect(fx);
      for (const x of [o, shake]) { x.start(at); x.stop(at + len + 0.02); }
      if (!breathy) return;
      const air = ctx.createBufferSource(), band = ctx.createBiquadFilter(), puff = ctx.createGain();
      air.buffer = room; band.type = 'bandpass'; band.frequency.value = 1100;
      puff.gain.setValueAtTime(0.25, at - 0.05);
      puff.gain.exponentialRampToValueAtTime(0.001, at + 0.09);
      air.connect(band).connect(puff).connect(fx);
      air.start(at - 0.05); air.stop(at + 0.1);
    }

    const effects = {
      owl: t => { call(note(6), note(7), t, 0.26, false); call(note(6), note(5), t + 0.33, 0.52, true); },
      // Each further letter in a drag climbs one step.
      letter: (t, n) => strike(fx, note(Math.min(n, 11)), t, 0.3, MARIMBA, (n - 4) / 14),
      // Each word found in a level starts a little higher than the last.
      found: (t, n) => [0, 2, 4, 7].forEach((s, i) => {
        strike(fx, note(3 + (n % 4) + s), t + i * 0.075, 0.26, MARIMBA, (i - 1.5) / 5);
        if (i === 3) strike(fx, note(8 + (n % 4) + s - 3), t + i * 0.075, 0.12, BELL);
      }),
      bonus: t => [5, 7, 9, 10, 12, 14, 15].forEach((s, i) => strike(fx, note(s), t + i * 0.055, 0.16, BELL, (i % 2 ? 0.4 : -0.4))),
      hint: t => [9, 12].forEach((s, i) => strike(fx, note(s), t + i * 0.13, 0.17, BELL)),
      // Quiet wooden knock: a miss should not feel like a scolding.
      miss: t => [130, 104].forEach((f, i) => strike(fx, f, t + i * 0.09, 0.3, [[1, 1, 0.16], [2.6, 0.3, 0.05]])),
      ice: t => [17, 14, 19, 12].forEach((s, i) => strike(fx, note(s) * 1.02, t + i * 0.035, 0.12, [[1, 0.7, 0.3], [2.76, 0.5, 0.18], [5.4, 0.3, 0.08]])),
      fever: t => [0, 2, 4, 5, 7, 9, 10, 12, 14, 15].forEach((s, i) => { strike(fx, note(s), t + i * 0.045, 0.2, MARIMBA, (i - 5) / 8); if (i > 6) strike(fx, note(s), t + 0.45, 0.12, BELL); }),
      tick: t => strike(fx, note(10), t, 0.2, [[1, 1, 0.07]]),
      tap: t => strike(fx, note(5), t, 0.26, MARIMBA),
      win: t => {
        [0, 2, 3, 5, 7, 8, 10].forEach((s, i) => strike(fx, note(s), t + i * 0.09, 0.24, MARIMBA, (i - 3) / 6));
        [5, 7, 8, 10].forEach(s => strike(fx, note(s), t + 0.68, 0.16, BELL, (s - 7) / 5));
        [15, 17, 18, 20].forEach((s, i) => strike(fx, note(s), t + 0.85 + i * 0.08, 0.05, BELL, i % 2 ? 0.5 : -0.5));
      },
    };

    // ---- The band -------------------------------------------------------------
    const NAMES = {c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11};
    const pitch = name => 261.63 * 2 ** ((NAMES[name[0]] + 12 * (name[1] - 4)) / 12);
    const CHORDS = {C: [0, 4, 7], Dm: [2, 5, 9], Em: [4, 7, 11], F: [5, 9, 12], G: [-5, -1, 2], Am: [-3, 0, 4],
      Cj: [0, 4, 7, 11], Dm7: [2, 5, 9, 12], Em7: [4, 7, 11, 14], Fj: [5, 9, 12, 16], Am7: [-3, 0, 4, 7]};
    const hz = semi => 261.63 * 2 ** (semi / 12);
    // A tone through a filter that closes: plucked string, electric piano or synth, by its settings.
    function tone(bus, freq, at, level, type, fade, bright, pan = 0) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(), side = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      o.type = type; o.frequency.value = freq;
      f.type = 'lowpass';
      f.frequency.setValueAtTime(Math.min(freq * bright, 9000), at);
      f.frequency.exponentialRampToValueAtTime(freq * 1.5, at + fade);
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level, at + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0005, at + fade);
      o.connect(f).connect(g);
      if (side) { side.pan.value = pan; g.connect(side).connect(bus); } else g.connect(bus);
      o.start(at); o.stop(at + fade + 0.02);
    }
    const VOICES = {
      marimba: (b, f, t, v, p) => strike(b, f, t, v, MARIMBA, p),
      kalimba: (b, f, t, v, p) => strike(b, f, t, v, KALIMBA, p),
      bell: (b, f, t, v, p) => strike(b, f, t, v, BELL, p),
      pluck: (b, f, t, v, p) => tone(b, f, t, v, 'sawtooth', 0.34, 6, p),
      keys: (b, f, t, v, p) => { tone(b, f, t, v, 'triangle', 1.3, 5, p); tone(b, f * 2, t, v * 0.25, 'sine', 0.7, 4, p); },
      synth: (b, f, t, v, p) => { tone(b, f, t, v, 'square', 0.24, 5, p); tone(b, f * 1.006, t, v * 0.6, 'sawtooth', 0.24, 4, -p); },
    };
    function sweep(bus, from, to, at, level, fade, type = 'sine') {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from, at);
      o.frequency.exponentialRampToValueAtTime(to, at + fade * 0.6);
      g.gain.setValueAtTime(level, at);
      g.gain.exponentialRampToValueAtTime(0.0005, at + fade);
      o.connect(g).connect(bus);
      o.start(at); o.stop(at + fade + 0.02);
    }
    const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), grain = hiss.getChannelData(0);
    for (let i = 0; i < grain.length; i++) grain[i] = Math.random() * 2 - 1;
    function noise(bus, at, level, fade, type, freq, q = 0.8) {
      const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      n.buffer = hiss; f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(level, at);
      g.gain.exponentialRampToValueAtTime(0.0005, at + fade);
      n.connect(f).connect(g).connect(bus);
      n.start(at, Math.random() * 0.8); n.stop(at + fade + 0.02);
    }
    const DRUMS = {
      kick: (b, t, v) => { sweep(b, 160, 52, t, 0.38 * v, 0.24); sweep(b, 420, 110, t, 0.12 * v, 0.06, 'triangle'); },
      hat: (b, t, v) => noise(b, t, 0.1 * v, 0.045, 'highpass', 7500),
      shaker: (b, t, v) => noise(b, t, 0.055 * v, 0.07, 'bandpass', 6000, 1.2),
      snare: (b, t, v) => { noise(b, t, 0.2 * v, 0.14, 'bandpass', 2200); sweep(b, 230, 160, t, 0.14 * v, 0.1, 'triangle'); },
      clap: (b, t, v) => { for (const d of [0, 0.011, 0.023]) noise(b, t + d, 0.24 * v, d ? 0.13 : 0.03, 'bandpass', 1500, 1.3); },
      snap: (b, t, v) => noise(b, t, 0.3 * v, 0.06, 'bandpass', 2600, 4),
      block: (b, t, v) => strike(b, v > 0.8 ? 880 : 660, t, 0.13 * v, [[1, 1, 0.07], [2.7, 0.3, 0.03]]),
      bubble: (b, t, v) => { const f = 500 + Math.random() * 500; sweep(b, f, f * 2.2, t, 0.09 * v, 0.1); },
    };
    function pad(bus, freq, at, long, level) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = freq;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(level, at + long * 0.35);
      g.gain.setValueAtTime(level, at + long * 0.8);
      g.gain.linearRampToValueAtTime(0, at + long * 1.2);
      o.connect(g).connect(bus);
      o.start(at); o.stop(at + long * 1.2 + 0.02);
    }

    // Each song has its own way out, so that one can fade while the next begins. Drums stay out of the echo.
    function stage() {
      const band = ctx.createGain(), drums = ctx.createGain(), send = ctx.createGain();
      send.gain.value = 0.5;
      band.connect(master); band.connect(send).connect(reverb); drums.connect(master);
      const both = [band, drums, send];
      for (const g of [band, drums]) g.gain.value = 0;
      return {band, drums,
        fade(to, secs) { for (const g of [band, drums]) { g.gain.cancelScheduledValues(ctx.currentTime); g.gain.setTargetAtTime(to, ctx.currentTime, secs); } },
        close: () => both.forEach(g => g.disconnect())};
    }
    const length = song => song.form.length * song.a.length + (song.intro || 0);
    // Plays bar number n of a song and returns how long it lasts. heat 1 adds a layer (Fever), rushing makes it faster.
    function bar(out, song, n, at, heat = 0, rushing = 1) {
      const beats = song.beats || 4, half = 30 / song.bpm / rushing, long = half * beats * 2, intro = song.intro || 0;
      const round = Math.floor(n / length(song)), at8 = n - round * length(song), opening = at8 < intro;
      const k = opening ? at8 : at8 - intro, part = song.form[Math.floor(k / 8)], tune = part === '-' ? 'a' : part, line = song[tune][k % 8];
      const chord = CHORDS[song.chords[tune].split(' ')[k % 8]];
      const when = i => at + i * half + (i % 2 ? (song.swing || 0) * half : 0);
      const [lead, loud] = song.lead, [comp, soft] = song.comp;
      if (!opening && part !== '-') line.forEach((name, i) => {
        if (name === '.') return;
        const f = pitch(name), v = loud * (i % 4 ? 0.82 : 1) * (0.92 + Math.random() * 0.16);
        VOICES[lead](out.band, f, when(i), v, 0.12);
        // From the second round on, some bars get a soft second voice an octave up.
        if (heat || (round % 2 && k % 4 > 1 && i % 4 === 0)) VOICES.bell(out.band, f * 2, when(i), loud * 0.22, -0.35);
      });
      // The part without a tune leaves room: the chord notes wander instead, a little differently each time.
      if (!opening && part === '-') for (let i = 0; i < beats * 2; i += 2) if (Math.random() < 0.6) VOICES[lead](out.band, hz(chord[Math.floor(Math.random() * 3)] + 12), when(i), loud * 0.6, Math.random() - 0.5);
      [...song.broken].forEach((c, i) => {
        if (c === '.') return;
        const notes = c === 'a' ? chord : [chord[+c]];
        notes.forEach((x, m) => VOICES[comp](out.band, hz(x), when(i) + m * 0.012, soft, m ? 0.3 : -0.3));
      });
      const root = chord[0] > 4 ? chord[0] - 24 : chord[0] - 12;
      [...song.bass].forEach((c, i) => {
        if (c === '.') return;
        const f = hz(root + {1: 0, 5: 7, 8: 12}[c]);
        // The octave above keeps the bass audible on a phone speaker.
        tone(out.band, f, when(i), 0.17, 'triangle', Math.min(half * 2.6, 0.7), 4); tone(out.band, f * 2, when(i), 0.045, 'sawtooth', Math.min(half * 2, 0.4), 3);
      });
      if (song.pad) chord.forEach(x => pad(out.band, hz(x), at, long, song.pad));
      const drums = heat && song.hot ? {...song.drums, ...song.hot} : song.drums, fill = k % 8 === 7 && !opening;
      for (const [name, steps] of Object.entries(drums)) [...steps].forEach((c, i) => {
        if (c === '.' || (part === '-' && name === 'kick' && k % 8 < 4 && song.intro)) return;
        const t = when(i / 2 - (i % 2) / 2) + (i % 2 ? half / 2 : 0);
        DRUMS[name](out.drums, t, (c === 'x' ? 1 : 0.5) * (0.9 + Math.random() * 0.2));
      });
      if (fill && song.intro) for (let i = 0; i < 4; i++) DRUMS.snare(out.drums, at + long - half * (2 - i / 2), 0.5 + i * 0.15);
      return long;
    }
    return {effects, bar, stage, length};
  }

  const VOLUME = 0.62;
  let ctx, kit, timer, stage, name = 'home', now = '', fast = '', count = 0, nextBar = 0, heat = 0, pace = 1, started = false, enabled = {sound: true, music: true};
  // Browsers only allow audio after a touch, so this runs inside input handlers.
  function wake() {
    try {
      if (!ctx) { ctx = new (root.AudioContext || root.webkitAudioContext)(); kit = create(ctx); }
      if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
      return true;
    } catch (e) { return false; }
  }
  function play(name, n = 0) {
    if (enabled.sound && wake()) kit.effects[name](ctx.currentTime + 0.005, n);
  }
  // Puts the current song on, from its start; the one before fades out.
  function begin(title) {
    if (title === 'rush') {
      const others = root.FAST.filter(x => x !== fast);
      title = fast = others[Math.floor(Math.random() * others.length)];
    }
    const rush = root.FAST.includes(title);
    if (stage) { const old = stage; old.fade(0, 0.18); setTimeout(old.close, 2500); }
    now = title; count = 0;
    stage = kit.stage();
    stage.fade(VOLUME, rush ? 0.05 : 0.6);
    nextBar = ctx.currentTime + (rush ? 0.15 : 0.4);
  }
  // The bars are written a little ahead of time, so a busy moment in the game leaves no gap.
  function schedule() {
    if (ctx.state !== 'running') return;
    const song = root.SONGS[now];
    if (nextBar < ctx.currentTime) nextBar = ctx.currentTime + 0.1;
    while (nextBar < ctx.currentTime + 0.9) {
      // After two rounds a calm song makes way for the next one, so a long level does not wear it out.
      if (root.CALM.includes(now) && count >= 2 * kit.length(song)) return begin(root.CALM[(root.CALM.indexOf(now) + 1) % root.CALM.length]);
      nextBar += kit.bar(stage, song, count++, nextBar, heat, pace);
    }
  }
  function update() {
    const on = started && enabled.music;
    if (!on && !timer) return;
    if (!wake()) return;
    if (on && !timer) { begin(name); schedule(); timer = setInterval(schedule, 250); }
    if (!on) { clearInterval(timer); timer = null; const old = stage; stage = null; old.fade(0, 0.2); setTimeout(old.close, 2500); }
  }
  root.Sound = {
    create, play,
    set(options) { enabled = options; update(); },
    // Chooses the song. The same one just goes on, except that every game of Rush starts another one.
    song(title) {
      const same = title === name && title !== 'rush';
      name = title; heat = 0; pace = 1;
      if (timer && !same) { begin(title); schedule(); }
    },
    // Rush answers to the game: an extra layer in Fever, and in the last 20 seconds a beat that keeps getting faster,
    // up to 1.4 times but never past 200 beats a minute. Words that win time calm it down again.
    mood(hot, left) {
      heat = hot ? 1 : 0;
      const top = Math.min(1.4, 200 / (root.SONGS[now]?.bpm || 140));
      pace = 1 + (top - 1) * Math.min(1, Math.max(0, (20 - left) / 18));
    },
    get pace() { return pace; },
    // Call on every touch: the first one starts the music.
    unlock() {
      if (enabled.sound || enabled.music) wake();
      if (!started) { started = true; update(); }
    },
    get playing() { return !!timer && ctx.state === 'running'; },
    get title() { return now; },
  };
  if (root.document) document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume().catch(() => {});
  });
})(typeof window === 'undefined' ? globalThis : window);
