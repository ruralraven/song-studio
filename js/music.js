// Music theory, presets, Style Wheel, Topic Jar, and Vocal Styles

export const KEYS = [
  { id: 'C_maj', name: 'C Major', root: 60, minor: false, scale: [0, 2, 4, 5, 7, 9, 11, 12], chords: [[0,4,7],[7,11,14],[9,12,16],[5,9,12]] },
  { id: 'G_maj', name: 'G Major', root: 55, minor: false, scale: [0, 2, 4, 5, 7, 9, 11, 12], chords: [[0,4,7],[7,11,14],[9,12,16],[5,9,12]] },
  { id: 'F_maj', name: 'F Major', root: 53, minor: false, scale: [0, 2, 4, 5, 7, 9, 11, 12], chords: [[0,4,7],[7,11,14],[9,12,16],[5,9,12]] },
  { id: 'D_maj', name: 'D Major', root: 62, minor: false, scale: [0, 2, 4, 5, 7, 9, 11, 12], chords: [[0,4,7],[7,11,14],[9,12,16],[5,9,12]] },
  { id: 'A_min', name: 'A Minor', root: 57, minor: true,  scale: [0, 2, 3, 5, 7, 8, 10, 12], chords: [[0,3,7],[8,12,15],[3,7,10],[10,14,17]] },
  { id: 'D_min', name: 'D Minor', root: 62, minor: true,  scale: [0, 2, 3, 5, 7, 8, 10, 12], chords: [[0,3,7],[8,12,15],[3,7,10],[10,14,17]] },
  { id: 'E_min', name: 'E Minor', root: 52, minor: true,  scale: [0, 2, 3, 5, 7, 8, 10, 12], chords: [[0,3,7],[8,12,15],[3,7,10],[10,14,17]] },
  { id: 'Fs_min', name: 'F# Minor', root: 54, minor: true, scale: [0, 2, 3, 5, 7, 8, 10, 12], chords: [[0,3,7],[8,12,15],[3,7,10],[10,14,17]] },
];

export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function getKeyById(id) {
  return KEYS.find(k => k.id === id) || KEYS[0];
}

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function midiToName(midi) {
  return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}

// 16-step drum patterns: [kick, snare, hihat, clap]
export const DRUM_PRESETS = {
  pop: {
    name: 'Pop',
    grid: [
      [1,0,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,0], // Kick
      [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], // Snare
      [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,1], // Hi-Hat
      [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0], // Clap
    ]
  },
  hiphop: {
    name: 'Hip-Hop',
    grid: [
      [1,0,0,0, 0,0,0,1, 0,0,1,0, 0,0,0,0],
      [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      [1,0,1,0, 1,0,1,0, 1,0,1,1, 1,0,1,0],
      [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,1],
    ]
  },
  trap: {
    name: 'Trap',
    grid: [
      [1,0,0,0, 0,0,1,0, 0,0,1,0, 0,0,0,1],
      [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,0,0],
      [1,1,1,0, 1,1,1,1, 1,0,1,1, 1,1,1,1],
      [0,0,0,0, 0,0,0,0, 1,0,0,0, 0,0,1,0],
    ]
  },
  lofi: {
    name: 'Lo-Fi',
    grid: [
      [1,0,0,0, 0,0,0,0, 0,0,1,0, 0,0,0,0],
      [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      [1,0,0,1, 1,0,1,0, 1,0,0,1, 1,0,1,0],
      [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    ]
  },
  rock: {
    name: 'Rock',
    grid: [
      [1,0,0,0, 0,0,1,0, 1,0,1,0, 0,0,0,0],
      [0,0,0,0, 1,0,0,0, 0,0,0,0, 1,0,0,0],
      [1,0,1,0, 1,0,1,0, 1,0,1,0, 1,0,1,0],
      [0,0,0,0, 0,0,0,0, 0,0,0,0, 1,0,0,0],
    ]
  },
  clear: {
    name: 'Clear',
    grid: [
      [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
      [0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,0,0],
    ]
  }
};

export const DRUM_NAMES = [
  { id: 'kick', label: 'Kick', icon: '🥁', color: '#f59e0b' },
  { id: 'snare', label: 'Snare', icon: '🪘', color: '#fb923c' },
  { id: 'hihat', label: 'Hi-Hat', icon: '✨', color: '#fbbf24' },
  { id: 'clap', label: 'Clap', icon: '👏', color: '#f97316' },
];

export const PIANO_PATTERNS = [
  { id: 'chords', name: 'Block Chords' },
  { id: 'arpeggio', name: 'Arpeggio' },
  { id: 'bouncy', name: 'Bouncy' },
  { id: 'emotional', name: 'Emotional' },
  { id: 'off', name: 'Off' },
];

export const STRINGS_PATTERNS = [
  { id: 'lush', name: 'Lush Pad' },
  { id: 'swell', name: 'Swell' },
  { id: 'staccato', name: 'Staccato' },
  { id: 'off', name: 'Off' },
];

export const ACOUSTIC_PATTERNS = [
  { id: 'strum', name: 'Acoustic Strum' },
  { id: 'bass', name: 'Deep Bass' },
  { id: 'pulse', name: 'Synth Pulse' },
  { id: 'off', name: 'Off' },
];

export const STYLE_WHEEL = [
  {
    id: 'anime',
    name: 'Anime Epic',
    emoji: '⚡',
    color: '#ef4444',
    bpm: 136,
    key: 'D_min',
    drums: 'rock',
    piano: 'emotional',
    strings: 'lush',
    acoustic: 'pulse',
    vocalStyle: 'pop',
    desc: 'Fast, dramatic chords with soaring strings!'
  },
  {
    id: 'pop',
    name: 'Pop Anthem',
    emoji: '🌟',
    color: '#f59e0b',
    bpm: 120,
    key: 'C_maj',
    drums: 'pop',
    piano: 'bouncy',
    strings: 'swell',
    acoustic: 'strum',
    vocalStyle: 'pop',
    desc: 'Bright, catchy hook ready for big singing!'
  },
  {
    id: 'hiphop',
    name: 'Hip-Hop Bounce',
    emoji: '🎤',
    color: '#22c55e',
    bpm: 94,
    key: 'A_min',
    drums: 'hiphop',
    piano: 'chords',
    strings: 'staccato',
    acoustic: 'bass',
    vocalStyle: 'studio',
    desc: 'Head-nodding beat with deep bass!'
  },
  {
    id: 'lofi',
    name: 'Lo-Fi Chill',
    emoji: '🎧',
    color: '#06b6d4',
    bpm: 80,
    key: 'F_maj',
    drums: 'lofi',
    piano: 'emotional',
    strings: 'lush',
    acoustic: 'strum',
    vocalStyle: 'radio',
    desc: 'Warm, relaxed study-beat vibes!'
  },
  {
    id: 'space',
    name: 'Space Synth',
    emoji: '🚀',
    color: '#6366f1',
    bpm: 112,
    key: 'E_min',
    drums: 'trap',
    piano: 'arpeggio',
    strings: 'swell',
    acoustic: 'pulse',
    vocalStyle: 'alien',
    desc: 'Cosmic glowing synths and sci-fi echoes!'
  },
  {
    id: 'campfire',
    name: 'Acoustic Campfire',
    emoji: '🎸',
    color: '#ec4899',
    bpm: 100,
    key: 'G_maj',
    drums: 'lofi',
    piano: 'chords',
    strings: 'lush',
    acoustic: 'strum',
    vocalStyle: 'studio',
    desc: 'Cozy strummed guitar and warm chords!'
  },
  {
    id: 'rock',
    name: 'Rock Energy',
    emoji: '🔥',
    color: '#f97316',
    bpm: 132,
    key: 'D_maj',
    drums: 'rock',
    piano: 'bouncy',
    strings: 'staccato',
    acoustic: 'bass',
    vocalStyle: 'echo',
    desc: 'Loud punchy drums and energetic drive!'
  },
  {
    id: 'arcade',
    name: 'Arcade Rush',
    emoji: '👾',
    color: '#a855f7',
    bpm: 140,
    key: 'C_maj',
    drums: 'trap',
    piano: 'arpeggio',
    strings: 'staccato',
    acoustic: 'pulse',
    vocalStyle: 'robot',
    desc: 'Super-fast video game energy!'
  },
];

export const TOPIC_JAR = [
  '1000 Years',
  'Midnight Island',
  'Rocket Ship',
  'Neon Dreams',
  'Crystal Cave',
  'Pixel Hero',
  'Storm Chaser',
  'Skate Park',
  'Starlight',
  'Time Machine',
  'Sky Glider',
  'Laser Quest',
];

export const VOCAL_STYLES = [
  {
    id: 'studio',
    name: 'Studio Clean',
    icon: '🎙️',
    desc: 'Crisp & warm pro mic sound',
    pitch: 1.0,
    echo: 0.1,
    reverb: 0.22,
    fx: 0.0
  },
  {
    id: 'pop',
    name: 'Pop Star',
    icon: '⭐',
    desc: 'Bright shimmer & stage hall',
    pitch: 1.0,
    echo: 0.22,
    reverb: 0.42,
    fx: 0.35
  },
  {
    id: 'robot',
    name: 'Robot',
    icon: '🤖',
    desc: 'Metallic sci-fi android voice',
    pitch: 1.0,
    echo: 0.15,
    reverb: 0.18,
    fx: 0.85
  },
  {
    id: 'echo',
    name: 'Big Echo',
    icon: '🏔️',
    desc: 'Huge canyon bounce delay',
    pitch: 1.0,
    echo: 0.78,
    reverb: 0.55,
    fx: 0.2
  },
  {
    id: 'chipmunk',
    name: 'Chipmunk',
    icon: '🐿️',
    desc: 'Super high & squeaky fun',
    pitch: 1.45,
    echo: 0.12,
    reverb: 0.2,
    fx: 0.15
  },
  {
    id: 'monster',
    name: 'Deep Monster',
    icon: '🦖',
    desc: 'Giant booming bass voice',
    pitch: 0.72,
    echo: 0.2,
    reverb: 0.38,
    fx: 0.45
  },
  {
    id: 'radio',
    name: 'Old Radio',
    icon: '📻',
    desc: 'Vintage megaphone crackle',
    pitch: 1.0,
    echo: 0.05,
    reverb: 0.1,
    fx: 0.75
  },
  {
    id: 'alien',
    name: 'Space Alien',
    icon: '🛸',
    desc: 'Wobbly laser-wave flanger',
    pitch: 1.12,
    echo: 0.48,
    reverb: 0.5,
    fx: 0.9
  },
  {
    id: 'choir',
    name: 'Choir / Harmony',
    icon: '🎶',
    desc: 'Layered harmony singers',
    pitch: 1.0,
    echo: 0.28,
    reverb: 0.68,
    fx: 0.65
  },
];

export function cloneGrid(grid) {
  return grid.map(row => row.slice());
}
