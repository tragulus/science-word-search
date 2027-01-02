// The background music, written out as notes. js/sound.js plays it.
// One string of eight half beats per bar (six in the waltz): a note, "." for a rest. Every tune is in C major or A minor,
// the family of the sound effects, so a found word always fits what is playing.
(function (root) {
  'use strict';
  const bars = text => text.trim().split('\n').map(line => line.trim().split(/\s+/));
  // bpm: speed. swing: how late every second half beat comes. chords: one per bar, for the parts a and b.
  // form: the order of the parts; a dash plays the part without its tune. lead, comp: [instrument, loudness].
  // broken: how the chord is spread over the half beats (0 is its lowest note). bass: 1 the root, 5 the fifth, 8 the octave.
  // drums: sixteen steps a bar (twelve in the waltz): x loud, o soft.
  const SONGS = {
    home: {bpm: 96, form: 'aba-b', lead: ['kalimba', 0.2], comp: ['marimba', 0.075], broken: '0.2.1.2.', bass: '1...5...', pad: 0.03,
      drums: {kick: 'x.......x.......', shaker: 'o.x.o.x.o.x.o.x.', snap: '....o.......o...'},
      chords: {a: 'C Am F G C Am G C', b: 'F C G Am F C Dm G'},
      a: bars(`
        e5 . g5 . a5 g5 e5 .
        c5 . e5 . g5 . . .
        a5 . g5 . f5 . a5 .
        g5 . d5 . b4 . . .
        e5 . g5 . a5 g5 e5 .
        c5 . e5 . a5 . . .
        b4 . d5 . g5 f5 d5 .
        c5 . . . e5 . . .`),
      b: bars(`
        a5 . . a5 g5 . f5 .
        g5 . e5 . c5 . . .
        b4 . d5 . g5 . . .
        e5 . . . c5 . . .
        a5 . . a5 c6 . a5 .
        g5 . e5 . g5 . . .
        f5 . d5 . f5 . a5 .
        g5 . . . . . . .`)},
    // A slow heartbeat under a gentle bell
    medicine: {bpm: 76, form: 'aba-', lead: ['bell', 0.16], comp: ['kalimba', 0.1], broken: '0.1.2.1.', bass: '1.......', pad: 0.045,
      drums: {kick: 'x..o....x..o....', shaker: '....o.......o...'},
      chords: {a: 'Am F C G Am F G C', b: 'F G Em Am F G C C'},
      a: bars(`
        a4 . c5 . e5 . . .
        f5 . e5 . c5 . . .
        g4 . c5 . e5 . d5 .
        d5 . . . b4 . . .
        a4 . c5 . e5 . a5 .
        g5 . f5 . c5 . . .
        b4 . d5 . g5 . d5 .
        c5 . . . . . . .`),
      b: bars(`
        a5 . . . g5 . f5 .
        g5 . . . d5 . . .
        g5 . . . e5 . b4 .
        c5 . . . e5 . . .
        f5 . a5 . c6 . . .
        b5 . g5 . d5 . . .
        e5 . . . g5 . . .
        c5 . . . . . . .`)},
    // A walk in the woods: wooden bars and blocks
    biology: {bpm: 108, swing: 0.14, form: 'aba-b', lead: ['marimba', 0.27], comp: ['pluck', 0.06], broken: '.12..12.', bass: '1..15.8.', pad: 0,
      drums: {kick: 'x.......x.......', block: '..o...x...o...o.', shaker: 'o.o.x.o.o.o.x.o.'},
      chords: {a: 'C C F F G F C G', b: 'Am Em F C Dm Am F G'},
      a: bars(`
        c5 e5 g5 . e5 . g5 .
        a5 . g5 . e5 . . .
        f5 a5 c6 . a5 . f5 .
        g5 . f5 . c5 . . .
        d5 . g5 . b5 . g5 .
        a5 . f5 . c5 . f5 .
        e5 g5 c6 . g5 . e5 .
        d5 . . . g4 . . .`),
      b: bars(`
        e5 . a5 . e5 c5 a4 .
        g5 . e5 . b4 . . .
        c5 . f5 . a5 . f5 .
        g5 . . e5 c5 . . .
        d5 . f5 . a5 . d5 .
        c5 . e5 . a5 . . .
        a5 g5 f5 . c5 . f5 .
        g5 . b5 . d6 . . .`)},
    // Rising bubbles
    chemistry: {bpm: 100, form: 'aba-', lead: ['bell', 0.16], comp: ['pluck', 0.095], broken: '01210121', bass: '1..1..5.', pad: 0.03,
      drums: {kick: 'x.....x...x.....', bubble: '...x.....o..x...', shaker: '..o...o...o...o.'},
      chords: {a: 'Am G F G Am G F C', b: 'F G Am C F G C G'},
      a: bars(`
        e5 . . c5 . . e5 .
        d5 . . b4 . . d5 .
        c5 . . a4 . . c5 .
        b4 . d5 . g5 . . .
        e5 . . a5 . . e5 .
        d5 . . g5 . . d5 .
        f5 . e5 . c5 . a4 .
        g4 . c5 . e5 . . .`),
      b: bars(`
        a5 . f5 . c5 . . .
        b5 . g5 . d5 . . .
        c6 . a5 . e5 . . .
        g5 . . . e5 . . .
        a5 . . g5 f5 . . .
        g5 . . f5 d5 . . .
        e5 . g5 . c6 . . .
        b5 . . . g5 . . .`)},
    // An engine that keeps running
    physics: {bpm: 112, form: 'aba-b', lead: ['pluck', 0.29], comp: ['marimba', 0.07], broken: '0.120.12', bass: '11.11.8.', pad: 0.025,
      drums: {kick: 'x...x...x...x...', hat: '..o...o...o...o.', snap: '....x.......x...'},
      chords: {a: 'C G Am F C G F C', b: 'Am F C G Am F G G'},
      a: bars(`
        c5 . c5 . g5 . e5 .
        d5 . d5 . g5 . . .
        c5 . c5 . a5 . g5 .
        f5 . . . c5 . . .
        e5 . e5 . g5 . c6 .
        b5 . g5 . d5 . . .
        a5 . f5 . c5 . f5 .
        e5 . . . c5 . . .`),
      b: bars(`
        a5 . . a5 . . e5 .
        f5 . . f5 . . a5 .
        g5 . . g5 . . e5 .
        d5 . . . g5 . . .
        a5 . . c6 . . a5 .
        a5 . . f5 . . c5 .
        b4 . d5 . g5 . b5 .
        d6 . . . b5 . . .`)},
    // A waltz of the planets
    astronomy: {bpm: 88, beats: 3, form: 'aba-', lead: ['bell', 0.13], comp: ['kalimba', 0.09], broken: '..1.2.', bass: '1.....', pad: 0.05,
      drums: {kick: 'x...........', shaker: '....o...o...'},
      chords: {a: 'C Em F C F Em Dm G', b: 'Am Em F C Am Em F G'},
      a: bars(`
        g5 . . . e5 .
        g5 . . . b5 .
        a5 . . . c6 .
        g5 . . . . .
        a5 . f5 . c5 .
        g5 . e5 . b4 .
        f5 . . . a5 .
        g5 . . . . .`),
      b: bars(`
        e5 . a5 . c6 .
        b5 . . . g5 .
        a5 . . . f5 .
        e5 . . . . .
        e5 . a5 . c6 .
        d6 . b5 . g5 .
        c6 . a5 . f5 .
        g5 . . . d5 .`)},
    // Late evening, lazy drums
    psychology: {bpm: 82, swing: 0.2, form: 'aba-', lead: ['kalimba', 0.19], comp: ['keys', 0.07], broken: 'a..a....', bass: '1..5..1.', pad: 0,
      drums: {kick: 'x......x..x.....', snare: '....o.......o...', hat: 'o.o.o.o.o.o.o.o.'},
      chords: {a: 'Fj Em7 Dm7 Cj Fj Em7 Dm7 Cj', b: 'Am7 Dm7 G Cj Am7 Dm7 G Cj'},
      a: bars(`
        a5 . . g5 . e5 c5 .
        b4 . . d5 . . g5 .
        f5 . . e5 . c5 a4 .
        g4 . . b4 . . e5 .
        a5 . . c6 . a5 g5 .
        e5 . . g5 . . b4 .
        d5 . f5 . a5 . f5 .
        e5 . . . . . . .`),
      b: bars(`
        c6 . . b5 . a5 e5 .
        f5 . . a5 . . d5 .
        g5 . . f5 . d5 b4 .
        e5 . . . g5 . . .
        c6 . . a5 . e5 c5 .
        d5 . . f5 . . a5 .
        b5 . . g5 . d5 . .
        c5 . . . . . . .`)},
    // Tiptoes and finger snaps
    quiz: {bpm: 116, swing: 0.1, form: 'aba-b', lead: ['pluck', 0.32], comp: ['marimba', 0.12], broken: '..a...a.', bass: '1...5...', pad: 0,
      drums: {kick: 'x.......x.......', snap: '....x.......x...', block: '......o.......oo'},
      chords: {a: 'Am Am Dm Am F G Am Am', b: 'F C G Am F C Dm G'},
      a: bars(`
        a4 . c5 . e5 . . c5
        a4 . . . e5 . . .
        d5 . f5 . a5 . . f5
        e5 . . . c5 . . .
        f5 . a5 . c6 . a5 .
        g5 . b5 . d6 . b5 .
        a5 . e5 . c5 . e5 .
        a4 . . . . . . .`),
      b: bars(`
        c6 . . a5 f5 . . .
        g5 . . e5 c5 . . .
        b5 . . g5 d5 . . .
        e5 . a5 . . . . .
        a5 . f5 . a5 . c6 .
        g5 . e5 . g5 . . .
        f5 . d5 . f5 . a5 .
        b5 . g5 . d5 . . .`)},
    // Against the clock: a dance beat on every count. It opens with two bars of drums and bass.
    rush: {bpm: 140, intro: 2, form: 'abab-', lead: ['synth', 0.18], comp: ['pluck', 0.11], broken: '0.12.012', bass: '1818181.', pad: 0,
      drums: {kick: 'x...x...x...x...', hat: '..x...x...x...xo', clap: '....x.......x...'},
      hot: {hat: 'xoxoxoxoxoxoxoxo', clap: '....x..o....x.oo'},
      chords: {a: 'Am F C G Am F G Am', b: 'F G Am C F G Am G'},
      a: bars(`
        a5 . a5 c6 . a5 . e5
        f5 . f5 a5 . f5 . c5
        g5 . g5 c6 . g5 . e5
        d5 . g5 . b5 . d6 .
        a5 . a5 c6 . a5 . e5
        c6 . a5 f5 . a5 . c6
        b5 . g5 . d5 . g5 b5
        a5 . . e5 a5 . . .`),
      b: bars(`
        c6 . c6 . a5 . f5 .
        b5 . b5 . g5 . d5 .
        c6 . c6 . e6 . c6 .
        g5 . . e5 . . g5 .
        a5 c6 a5 f5 a5 c6 a5 f5
        b5 d6 b5 g5 b5 d6 b5 g5
        e6 . c6 . a5 . c6 .
        b5 . d6 . g5 . b5 .`)},
    // Rush has four songs; every game gets another one. Breakbeat with a funky bass:
    rushFunk: {bpm: 124, swing: 0.08, intro: 2, form: 'abab-', lead: ['pluck', 0.32], comp: ['keys', 0.08], broken: '..a..a.a', bass: '1.81.518', pad: 0,
      drums: {kick: 'x..x......x..x..', snare: '....x..o.o..x..o', hat: 'x.o.x.o.x.o.x.oo'},
      hot: {hat: 'xoxoxoxoxoxoxoxo', clap: '....x.......x..x'},
      chords: {a: 'Dm G Am Am Dm G C Am', b: 'F G Em Am F G Am Am'},
      a: bars(`
        d5 f5 . a5 . f5 d5 .
        g5 . . f5 d5 . b4 .
        c5 e5 . a5 . e5 c5 .
        e5 . . . . g5 a5 .
        d5 f5 . a5 . c6 a5 .
        b5 . . g5 d5 . g5 .
        g5 e5 . c5 . e5 g5 .
        a5 . . . . . . .`),
      b: bars(`
        c6 . a5 . f5 . a5 c6
        b5 . g5 . d5 . . .
        b5 . g5 . e5 . g5 b5
        c6 . . a5 e5 . . .
        a5 . a5 f5 . a5 c6 .
        b5 . b5 g5 . b5 d6 .
        c6 a5 e5 . c6 a5 e5 .
        a5 . . . a5 . . .`)},
    // Drum and bass: racing drums under a long, calm tune
    rushRace: {bpm: 168, intro: 2, form: 'abab-', lead: ['synth', 0.17], comp: ['bell', 0.06], broken: '0.1.2.1.', bass: '1..1..5.', pad: 0.03,
      drums: {kick: 'x.........x.....', snare: '....x..o.o..x...', hat: 'x.x.x.x.x.x.x.x.'},
      hot: {kick: 'x.....x...x...x.', hat: 'xoxoxoxoxoxoxoxo'},
      chords: {a: 'Am Am F F C C G G', b: 'F F G G Am Am Em G'},
      a: bars(`
        a5 . . . e5 . . .
        c6 . . b5 a5 . . .
        a5 . . . f5 . . .
        c5 . f5 . a5 . . .
        g5 . . . e5 . . .
        c6 . . a5 g5 . . .
        d5 . . . g5 . . .
        b5 . . . d6 . b5 .`),
      b: bars(`
        a5 . c6 . a5 . f5 .
        c6 . . . a5 . . .
        b5 . d6 . b5 . g5 .
        d6 . . . b5 . . .
        c6 . e6 . c6 . a5 .
        e6 . . . c6 . . .
        b5 . g5 . e5 . g5 .
        d6 . b5 . g5 . d5 .`)},
    // A carnival: samba drums and marimbas
    rushSamba: {bpm: 132, intro: 2, form: 'abab-', lead: ['marimba', 0.27], comp: ['pluck', 0.1], broken: 'a..a..a.', bass: '1..51..5', pad: 0,
      drums: {kick: 'x..ox..ox..ox..o', shaker: 'xooxxooxxooxxoox', block: 'x..x..x...x.x...', snap: '....x.......x...'},
      hot: {clap: 'x..x..x...x.x...', hat: '..x...x...x...x.'},
      chords: {a: 'C C F G C Am Dm G', b: 'F G C Am F G C C'},
      a: bars(`
        g5 . g5 e5 . g5 . c6
        . g5 . e5 c5 . e5 .
        a5 . a5 f5 . a5 . c6
        . b5 . g5 d5 . g5 .
        g5 . g5 e5 . g5 . c6
        . a5 . e5 c5 . e5 .
        f5 a5 . d5 f5 . a5 .
        g5 . b5 . d6 . . .`),
      b: bars(`
        c6 . a5 c6 . a5 f5 .
        d6 . b5 d6 . b5 g5 .
        e6 . c6 e6 . c6 g5 .
        c6 . a5 . e5 . . .
        f5 a5 c6 a5 f5 a5 c6 a5
        g5 b5 d6 b5 g5 b5 d6 b5
        c6 . g5 . e5 . g5 .
        c6 . . . c6 . . .`)},
  };
  // One of these follows the other during a long level, starting with the song of the edition.
  root.SONGS = SONGS;
  root.FAST = ['rush', 'rushFunk', 'rushRace', 'rushSamba'];
  root.CALM = ['medicine', 'biology', 'chemistry', 'physics', 'astronomy', 'psychology'];
})(typeof window === 'undefined' ? globalThis : window);
