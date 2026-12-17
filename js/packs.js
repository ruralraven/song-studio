// Music theory, 6 Pro Studio Themes, 10 Pad Colors, 8 Genre Sound Packs, 9 Vocal Styles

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

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function midiToFreq(midi) { return 440 * Math.pow(2, (midi - 69) / 12); }
export function midiToName(midi) { return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1); }
export function getKeyById(id) { return KEYS.find(k => k.id === id) || KEYS[0]; }

export const STUDIO_THEMES = [
  {
    id: 'coral',
    name: 'Remixlive Coral',
    accent: '#e85d3f',
    accent2: '#f59e0b',
    bg: '#0b0d12',
    surface: '#131620',
    surface2: '#1a1f2d',
    border: '#272f42',
  },
  {
    id: 'cyber',
    name: 'Neon Cyber',
    accent: '#06b6d4',
    accent2: '#ec4899',
    bg: '#090b12',
    surface: '#111524',
    surface2: '#181e33',
    border: '#26314f',
  },
  {
    id: 'crystal',
    name: 'Crystal Cave',
    accent: '#8b5cf6',
    accent2: '#38bdf8',
    bg: '#0a0914',
    surface: '#131124',
    surface2: '#1b1833',
    border: '#2c2752',
  },
  {
    id: 'gold',
    name: 'Midnight Gold',
    accent: '#eab308',
    accent2: '#f97316',
    bg: '#0b0b0c',
    surface: '#151412',
    surface2: '#1f1d19',
    border: '#332e24',
  },
  {
    id: 'emerald',
    name: 'Emerald Matrix',
    accent: '#10b981',
    accent2: '#34d399',
    bg: '#080e0c',
    surface: '#0f1a16',
    surface2: '#162620',
    border: '#233c32',
  },
  {
    id: 'ocean',
    name: 'Ocean Pulse',
    accent: '#3b82f6',
    accent2: '#22d3ee',
    bg: '#080d16',
    surface: '#0f1726',
    surface2: '#172236',
    border: '#243554',
  },
];

export const PAD_COLORS = [
  { id: 'coral', hex: '#e85d3f', name: 'Coral' },
  { id: 'amber', hex: '#f59e0b', name: 'Amber' },
  { id: 'emerald', hex: '#10b981', name: 'Emerald' },
  { id: 'cyan', hex: '#06b6d4', name: 'Cyan' },
  { id: 'blue', hex: '#3b82f6', name: 'Cobalt' },
  { id: 'violet', hex: '#8b5cf6', name: 'Violet' },
  { id: 'magenta', hex: '#ec4899', name: 'Magenta' },
  { id: 'crimson', hex: '#ef4444', name: 'Crimson' },
  { id: 'lime', hex: '#84cc16', name: 'Lime' },
  { id: 'slate', hex: '#64748b', name: 'Titanium' },
];

export const COLUMNS = [
  { id: 0, role: 'drums', label: 'DRUMS', defaultColor: '#f59e0b' },
  { id: 1, role: 'bass', label: 'BASS / 808', defaultColor: '#8b5cf6' },
  { id: 2, role: 'chords', label: 'CHORDS', defaultColor: '#10b981' },
  { id: 3, role: 'lead', label: 'LEAD / FX', defaultColor: '#06b6d4' },
  { id: 4, role: 'voice', label: 'VOICE', defaultColor: '#ef4444' },
];

export const SCENES = [
  { row: 0, id: 'A', label: 'A', desc: 'Intro' },
  { row: 1, id: 'B', label: 'B', desc: 'Verse' },
  { row: 2, id: 'C', label: 'C', desc: 'Drop' },
  { row: 3, id: 'D', label: 'D', desc: 'Outro' },
];

export const TIMBRES = {
  drums: [
    { id: 'studio', name: 'Studio Punch' },
    { id: 'trap808', name: 'Trap 808' },
    { id: 'edm', name: 'Festival EDM' },
    { id: 'lofi', name: 'Lo-Fi Dust' },
    { id: 'chiptune', name: 'Arcade 8-Bit' },
  ],
  bass: [
    { id: 'sub808', name: '808 Glide' },
    { id: 'reese', name: 'Reese Bass' },
    { id: 'pluck', name: 'Funk Pluck' },
    { id: 'acid', name: 'Synth Acid' },
  ],
  chords: [
    { id: 'epiano', name: 'Electric Piano' },
    { id: 'supersaw', name: 'Supersaw Pad' },
    { id: 'strings', name: 'Cinema Strings' },
    { id: 'acoustic', name: 'Acoustic Strum' },
  ],
  lead: [
    { id: 'arp', name: 'Crystal Arp' },
    { id: 'lead', name: 'Hyper Lead' },
    { id: 'bell', name: 'Neon Bell' },
    { id: 'sfx', name: 'DJ FX Hit' },
  ],
};

// Helper to build a 4-row drum grid [kick, snare, closedHat, clap/openHat]
function dGrid(k, s, h, c) {
  return [k, s, h, c].map(str => str.replace(/\s+/g, '').split('').map(ch => ch === '1' ? 1 : ch === '2' ? 2 : 0));
}

// Helper to build a 16-step melody/bass step array (-1 = rest, 0..7 = scale degree)
function nPat(arr) { return arr.slice(0, 16); }

export const GENRE_PACKS = [
  {
    id: 'real_mic',
    name: 'My Recording Pads (Empty)',
    pureMic: true,
    bpm: 110,
    keyId: 'C_maj',
    swing: 0.0,
    vocalStyle: 'natural',
    desc: '100% real microphone recordings — zero artificial synth sounds. Record claps, guitar, beatbox, and vocals onto any pad.',
    drumTimbre: 'studio',
    bassTimbre: 'sub808',
    chordsTimbre: 'acoustic',
    leadTimbre: 'lead',
    micSlots: [
      ['Beatbox / Kick', 'Bass / Hum', 'Chords / Guitar', 'Shaker / FX', 'Main Voice'],
      ['Snare / Tap', 'Low Hum', 'Guitar Strum', 'Claps / Snaps', 'Chorus Voice'],
      ['Full Beatbox', 'Sub Voice', 'Melody / Whistle', 'Riser / SFX', 'Harmony'],
      ['Rim / Click', 'Foot Stomp', 'Acoustic Pick', 'Sound FX', 'Ad-Lib'],
    ],
    drums: [
      { name: 'Desk Kick', grid: dGrid('0000 0000 0000 0000', '0000 0000 0000 0000', '0000 0000 0000 0000', '0000 0000 0000 0000') },
      { name: 'Snare Tap', grid: dGrid('0000 0000 0000 0000', '0000 0000 0000 0000', '0000 0000 0000 0000', '0000 0000 0000 0000') },
      { name: 'Full Beatbox', grid: dGrid('0000 0000 0000 0000', '0000 0000 0000 0000', '0000 0000 0000 0000', '0000 0000 0000 0000') },
      { name: 'Rim Click', grid: dGrid('0000 0000 0000 0000', '0000 0000 0000 0000', '0000 0000 0000 0000', '0000 0000 0000 0000') },
    ],
    bass: [
      { name: 'Beatbox 1', notes: nPat([-1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]) },
      { name: 'Bass Hum', notes: nPat([-1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]) },
      { name: 'Low Hum', notes: nPat([-1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]) },
      { name: 'Foot Stomp', notes: nPat([-1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]) },
    ],
    chords: [
      { name: 'Claps', pattern: 'off' },
      { name: 'Guitar 1', pattern: 'off' },
      { name: 'Guitar Strum', pattern: 'off' },
      { name: 'Acoustic Pick', pattern: 'off' },
    ],
    lead: [
      { name: 'Shaker', notes: nPat([-1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'voice' },
      { name: 'Snap Groove', notes: nPat([-1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'voice' },
      { name: 'Whistle', notes: nPat([-1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'voice' },
      { name: 'Sound FX', notes: nPat([-1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'voice' },
    ],
  },
  {
    id: 'edm',
    name: 'EDM Festival',
    bpm: 128,
    keyId: 'F_maj',
    swing: 0.04,
    vocalStyle: 'pop',
    desc: 'Four-on-the-floor kick, pumping supersaw drops, bright festival arps',
    drumTimbre: 'edm',
    bassTimbre: 'reese',
    chordsTimbre: 'supersaw',
    leadTimbre: 'arp',
    drums: [
      { name: 'Intro Pulse', grid: dGrid('1000 1000 1000 1000', '0000 0000 0000 0000', '0010 0010 0010 0010', '0000 0000 0000 0000') },
      { name: 'Build Snare', grid: dGrid('1000 1000 1000 1000', '0000 1000 0000 1010', '1010 1010 1010 1111', '0000 1000 0000 1000') },
      { name: 'Main Drop',   grid: dGrid('1000 1000 1000 1000', '0000 1000 0000 1000', '0020 0020 0020 0021', '0000 1000 0000 1000') },
      { name: 'Half-Time',   grid: dGrid('1000 0010 0000 0000', '0000 0000 1000 0000', '1010 1010 1010 1010', '0000 0000 1000 0000') },
    ],
    bass: [
      { name: 'Sub Pedal',   notes: nPat([0,-1,-1,-1, 0,-1,-1,-1, 0,-1,-1,-1, 0,-1,-1,-1]) },
      { name: 'Offbeat Pump',notes: nPat([-1,-1,0,-1, -1,-1,0,-1, -1,-1,2,-1, -1,-1,4,-1]) },
      { name: 'Drop Drive',  notes: nPat([0,-1,0,0, -1,0,-1,0, 4,-1,4,2, -1,0,-1,2]) },
      { name: 'Outro Sub',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, 4,-1,-1,-1, -1,-1,-1,-1]) },
    ],
    chords: [
      { name: 'Warm Swell',  pattern: 'lush' },
      { name: 'Stab Rhythm', pattern: 'bouncy' },
      { name: 'Anthem Saw',  pattern: 'anthem' },
      { name: 'Soft Keys',   pattern: 'emotional' },
    ],
    lead: [
      { name: 'Pluck Arp',   notes: nPat([0,2,4,7, 4,2,0,2, 4,7,4,2, 0,4,2,0]), mode: 'loop' },
      { name: 'Sky Melody',  notes: nPat([4,-1,4,5, 4,-1,2,-1, 0,-1,2,4, 2,-1,-1,-1]), mode: 'loop' },
      { name: 'Drop Lead',   notes: nPat([7,-1,5,4, -1,4,5,7, 4,-1,2,4, 0,-1,2,-1]), mode: 'loop' },
      { name: 'Impact FX',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'oneshot', timbre: 'sfx' },
    ],
  },
  {
    id: 'trap',
    name: 'Hip-Hop Trap',
    bpm: 138,
    keyId: 'A_min',
    swing: 0.14,
    vocalStyle: 'studio',
    desc: 'Hard 808 glides, rolling trap hi-hats, moody dark keys',
    drumTimbre: 'trap808',
    bassTimbre: 'sub808',
    chordsTimbre: 'epiano',
    leadTimbre: 'bell',
    drums: [
      { name: 'Sparse Hat',  grid: dGrid('1000 0000 0010 0000', '0000 0000 1000 0000', '1010 1010 1010 1011', '0000 0000 0000 0000') },
      { name: 'Trap Roll',   grid: dGrid('1000 0010 0000 0100', '0000 0000 1000 0000', '1011 1010 1110 1011', '0000 0000 1000 0010') },
      { name: 'Heavy 808',   grid: dGrid('1000 0010 0010 0001', '0000 0000 1000 0000', '1110 1111 1011 1111', '0000 0000 1000 0000') },
      { name: 'Bounce Cut',  grid: dGrid('1000 0000 0010 0000', '0000 1000 0000 1000', '1010 1010 1010 1010', '0000 1000 0000 1000') },
    ],
    bass: [
      { name: '808 Intro',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, 0,-1,-1,-1, -1,-1,2,-1]) },
      { name: '808 Bounce',  notes: nPat([0,-1,-1,-1, -1,-1,0,-1, -1,-1,3,-1, -1,2,-1,-1]) },
      { name: '808 Glide',   notes: nPat([0,-1,-1,0, -1,-1,5,-1, 0,-1,3,-1, 2,-1,0,-1]) },
      { name: 'Sub Fade',    notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]) },
    ],
    chords: [
      { name: 'Dark Keys',   pattern: 'emotional' },
      { name: 'Trap Chords', pattern: 'chords' },
      { name: 'Cinema Pad',  pattern: 'lush' },
      { name: 'Soft Pluck',  pattern: 'bouncy' },
    ],
    lead: [
      { name: 'Ice Bells',   notes: nPat([0,-1,4,-1, 2,-1,0,-1, 5,-1,4,-1, 2,-1,-1,-1]), mode: 'loop' },
      { name: 'Dark Arp',    notes: nPat([0,2,4,2, 0,2,5,4, 0,2,4,2, 7,5,4,2]), mode: 'loop' },
      { name: 'Hook Bell',   notes: nPat([7,-1,-1,5, 4,-1,2,-1, 0,-1,2,4, -1,-1,-1,-1]), mode: 'loop' },
      { name: 'Sub Drop FX', notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'oneshot', timbre: 'sfx' },
    ],
  },
  {
    id: 'anime',
    name: 'Anime Epic',
    bpm: 142,
    keyId: 'D_min',
    swing: 0.02,
    vocalStyle: 'pop',
    desc: 'Soaring emotional strings, fast driving rock-synth drums, heroic leads',
    drumTimbre: 'studio',
    bassTimbre: 'acid',
    chordsTimbre: 'strings',
    leadTimbre: 'lead',
    drums: [
      { name: 'Hero March',  grid: dGrid('1000 0010 1000 0000', '0000 1000 0000 1000', '1010 1010 1010 1010', '0000 0000 0000 0000') },
      { name: 'Fast Drive',  grid: dGrid('1000 0010 1010 0000', '0000 1000 0000 1000', '1111 1111 1111 1111', '0000 1000 0000 1000') },
      { name: 'Boss Battle', grid: dGrid('1010 0010 1010 0100', '0000 1000 0000 1010', '1121 1121 1121 1121', '0000 1000 0000 1000') },
      { name: 'Cinematic',   grid: dGrid('1000 0000 1000 0000', '0000 0000 0000 1000', '0000 0000 0000 0000', '0000 0000 0000 1000') },
    ],
    bass: [
      { name: '8th Pulse',   notes: nPat([0,0,0,0, 0,0,0,0, 0,0,0,0, 0,0,2,0]) },
      { name: 'Hero Run',    notes: nPat([0,-1,0,2, 3,-1,2,0, 4,-1,4,5, 4,-1,2,-1]) },
      { name: 'Octave Fury', notes: nPat([0,7,0,7, 0,7,0,7, 5,7,5,7, 4,7,2,0]) },
      { name: 'Deep Hold',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, 0,-1,-1,-1, -1,-1,-1,-1]) },
    ],
    chords: [
      { name: 'Strings Swell', pattern: 'lush' },
      { name: 'Emotional',     pattern: 'emotional' },
      { name: 'Epic Stabs',    pattern: 'anthem' },
      { name: 'Piano End',     pattern: 'chords' },
    ],
    lead: [
      { name: 'Sky Theme',   notes: nPat([0,-1,2,4, 5,-1,4,2, 4,-1,-1,-1, 7,-1,5,-1]), mode: 'loop' },
      { name: 'Speed Arp',   notes: nPat([0,2,4,7, 5,4,2,0, 0,2,4,7, 5,7,4,2]), mode: 'loop' },
      { name: 'Climax Lead', notes: nPat([7,-1,7,5, 4,-1,5,7, 4,-1,2,0, 2,-1,4,-1]), mode: 'loop' },
      { name: 'Power Hit',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'oneshot', timbre: 'sfx' },
    ],
  },
  {
    id: 'pop',
    name: 'Pop Anthem',
    bpm: 120,
    keyId: 'C_maj',
    swing: 0.06,
    vocalStyle: 'pop',
    desc: 'Radio-ready pop drums, warm electric piano, shimmering chorus hook',
    drumTimbre: 'studio',
    bassTimbre: 'pluck',
    chordsTimbre: 'epiano',
    leadTimbre: 'arp',
    drums: [
      { name: 'Snap Beat',   grid: dGrid('1000 0000 1000 0000', '0000 0000 0000 0000', '1010 1010 1010 1010', '0000 1000 0000 1000') },
      { name: 'Pop Groove',  grid: dGrid('1000 0010 1000 0000', '0000 1000 0000 1000', '1010 1010 1010 1011', '0000 1000 0000 1000') },
      { name: 'Chorus Hit',  grid: dGrid('1000 0010 1010 0000', '0000 1000 0000 1000', '1020 1020 1020 1021', '0000 1000 0000 1010') },
      { name: 'Stripped',    grid: dGrid('1000 0000 0000 0000', '0000 0000 1000 0000', '0010 0010 0010 0010', '0000 0000 1000 0000') },
    ],
    bass: [
      { name: 'Smooth Root', notes: nPat([0,-1,-1,-1, -1,-1,0,-1, 0,-1,-1,-1, -1,-1,2,-1]) },
      { name: 'Funky Pluck', notes: nPat([0,-1,0,-1, -1,2,4,-1, 0,-1,0,-1, -1,4,2,-1]) },
      { name: 'Chorus Bass', notes: nPat([0,-1,0,0, -1,0,2,4, 0,-1,0,0, -1,4,2,0]) },
      { name: 'Soft Sub',    notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, 4,-1,-1,-1, -1,-1,-1,-1]) },
    ],
    chords: [
      { name: 'Warm Rhodes', pattern: 'chords' },
      { name: 'Bouncy Pop',  pattern: 'bouncy' },
      { name: 'Big Chorus',  pattern: 'anthem' },
      { name: 'Ballad Keys', pattern: 'emotional' },
    ],
    lead: [
      { name: 'Sparkle Arp', notes: nPat([0,2,4,2, 4,7,4,2, 0,2,4,2, 5,4,2,0]), mode: 'loop' },
      { name: 'Catchy Hook', notes: nPat([4,-1,2,0, -1,2,4,-1, 5,-1,4,2, 0,-1,-1,-1]), mode: 'loop' },
      { name: 'Top Synth',   notes: nPat([7,-1,4,5, 4,-1,2,4, 7,-1,4,2, 0,-1,2,-1]), mode: 'loop' },
      { name: 'Air Riser',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'oneshot', timbre: 'sfx' },
    ],
  },
  {
    id: 'lofi',
    name: 'Lo-Fi Chill',
    bpm: 82,
    keyId: 'F_maj',
    swing: 0.22,
    vocalStyle: 'radio',
    desc: 'Swung dusty boom-bap drums, warm cozy Rhodes chords, mellow bell melodies',
    drumTimbre: 'lofi',
    bassTimbre: 'pluck',
    chordsTimbre: 'epiano',
    leadTimbre: 'bell',
    drums: [
      { name: 'Vinyl Hats',  grid: dGrid('1000 0000 0000 0000', '0000 1000 0000 1000', '1001 1010 1001 1010', '0000 0000 0000 0000') },
      { name: 'Chill Boom',  grid: dGrid('1000 0001 0010 0000', '0000 1000 0000 1000', '1010 1010 1010 1010', '0000 0000 0000 0000') },
      { name: 'Head Nod',    grid: dGrid('1000 0010 0010 0000', '0000 1000 0000 1001', '1001 1010 1001 1011', '0000 0000 0000 1000') },
      { name: 'Late Night',  grid: dGrid('1000 0000 0010 0000', '0000 0000 0000 1000', '1000 1000 1000 1000', '0000 0000 0000 0000') },
    ],
    bass: [
      { name: 'Warm Sub',    notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, 0,-1,-1,-1, -1,-1,-1,-1]) },
      { name: 'Jazz Walk',   notes: nPat([0,-1,-1,2, -1,-1,4,-1, 2,-1,-1,0, -1,-1,4,-1]) },
      { name: 'Deep Groove', notes: nPat([0,-1,-1,-1, 0,-1,2,-1, 4,-1,-1,-1, 2,-1,0,-1]) },
      { name: 'Soft Root',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]) },
    ],
    chords: [
      { name: 'Cozy Rhodes', pattern: 'emotional' },
      { name: 'Lo-Fi Keys',  pattern: 'chords' },
      { name: 'Warm Pad',    pattern: 'lush' },
      { name: 'Soft Strum',  pattern: 'bouncy' },
    ],
    lead: [
      { name: 'Rain Bells',  notes: nPat([4,-1,-1,2, -1,-1,0,-1, 2,-1,-1,-1, 4,-1,-1,-1]), mode: 'loop' },
      { name: 'Dream Arp',   notes: nPat([0,-1,2,-1, 4,-1,7,-1, 4,-1,2,-1, 0,-1,-1,-1]), mode: 'loop' },
      { name: 'Nostalgia',   notes: nPat([7,-1,-1,5, 4,-1,-1,2, 0,-1,2,-1, -1,-1,-1,-1]), mode: 'loop' },
      { name: 'Tape Chime',  notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'oneshot', timbre: 'sfx' },
    ],
  },
  {
    id: 'dubstep',
    name: 'Dubstep Bass',
    bpm: 140,
    keyId: 'E_min',
    swing: 0.05,
    vocalStyle: 'monster',
    desc: 'Half-time slamming snares, filthy reese bass wobbles, sci-fi synth stabs',
    drumTimbre: 'edm',
    bassTimbre: 'reese',
    chordsTimbre: 'supersaw',
    leadTimbre: 'lead',
    drums: [
      { name: 'Tension',     grid: dGrid('1000 0000 0000 0000', '0000 0000 1000 0000', '1000 1000 1000 1000', '0000 0000 1000 0000') },
      { name: 'Riser Build', grid: dGrid('1000 1000 1010 1111', '0000 1000 0000 1010', '1010 1010 1111 1111', '0000 0000 1000 1010') },
      { name: 'Heavy Drop',  grid: dGrid('1000 0010 0000 0010', '0000 0000 1000 0000', '1020 1020 1020 1020', '0000 0000 1000 0000') },
      { name: 'Breakbeat',   grid: dGrid('1000 0000 0010 0000', '0000 1000 0000 1000', '1010 1010 1010 1010', '0000 1000 0000 1000') },
    ],
    bass: [
      { name: 'Sub Growl',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, 0,-1,-1,-1, 2,-1,-1,-1]) },
      { name: 'Wobble 1',    notes: nPat([0,-1,0,-1, 2,-1,0,-1, 3,-1,2,-1, 0,-1,-1,-1]) },
      { name: 'Filth Drop',  notes: nPat([0,0,-1,0, 3,-1,0,0, -1,5,3,2, 0,-1,2,0]) },
      { name: 'Deep Rumble', notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]) },
    ],
    chords: [
      { name: 'Dark Atmos',  pattern: 'lush' },
      { name: 'Tension Saw', pattern: 'chords' },
      { name: 'Drop Stabs',  pattern: 'anthem' },
      { name: 'Outro Pad',   pattern: 'emotional' },
    ],
    lead: [
      { name: 'Laser Arp',   notes: nPat([0,4,7,4, 0,4,7,5, 0,4,7,4, 3,2,0,-1]), mode: 'loop' },
      { name: 'Cyber Lead',  notes: nPat([7,-1,5,-1, 3,-1,2,-1, 0,-1,3,-1, 2,-1,0,-1]), mode: 'loop' },
      { name: 'Scream Cut',  notes: nPat([7,7,-1,5, 7,-1,3,-1, 5,5,-1,3, 2,-1,0,-1]), mode: 'loop' },
      { name: 'Bass Drop',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'oneshot', timbre: 'sfx' },
    ],
  },
  {
    id: 'arcade',
    name: 'Arcade Chiptune',
    bpm: 144,
    keyId: 'C_maj',
    swing: 0.0,
    vocalStyle: 'robot',
    desc: 'High-energy retro game drums, square-wave arps, pixel-hero melodies',
    drumTimbre: 'chiptune',
    bassTimbre: 'acid',
    chordsTimbre: 'supersaw',
    leadTimbre: 'arp',
    drums: [
      { name: 'Level 1',     grid: dGrid('1000 0010 1000 0000', '0000 1000 0000 1000', '1010 1010 1010 1010', '0000 0000 0000 0000') },
      { name: 'Speed Run',   grid: dGrid('1000 1000 1000 1000', '0000 1000 0000 1000', '1111 1111 1111 1111', '0000 1000 0000 1000') },
      { name: 'Boss Rush',   grid: dGrid('1010 0010 1010 0010', '0000 1000 0000 1010', '1111 1111 1111 1111', '0000 1000 0000 1010') },
      { name: 'Victory',     grid: dGrid('1000 0000 1010 0000', '0000 1000 0000 1000', '1010 1010 1010 1010', '0000 1000 0000 1000') },
    ],
    bass: [
      { name: '8-Bit Pulse', notes: nPat([0,-1,0,-1, 0,-1,0,-1, 4,-1,4,-1, 2,-1,4,-1]) },
      { name: 'Octave Hop',  notes: nPat([0,7,0,7, 2,7,2,7, 4,7,4,7, 5,7,4,2]) },
      { name: 'Turbo Bass',  notes: nPat([0,0,7,0, 0,0,7,0, 4,4,7,4, 5,4,2,0]) },
      { name: 'Clear Bass',  notes: nPat([0,-1,-1,-1, 4,-1,-1,-1, 2,-1,-1,-1, 0,-1,-1,-1]) },
    ],
    chords: [
      { name: 'Chip Stabs',  pattern: 'bouncy' },
      { name: 'Power Chord', pattern: 'chords' },
      { name: 'Hyper Saw',   pattern: 'anthem' },
      { name: 'Dream Pad',   pattern: 'lush' },
    ],
    lead: [
      { name: 'Coin Arp',    notes: nPat([0,2,4,7, 4,2,0,2, 4,7,5,4, 2,4,2,0]), mode: 'loop' },
      { name: 'Hero Theme',  notes: nPat([0,2,4,-1, 7,-1,5,4, 2,-1,4,2, 0,-1,-1,-1]), mode: 'loop' },
      { name: 'Hyper Lead',  notes: nPat([7,5,4,2, 4,5,7,-1, 7,5,4,5, 7,-1,4,-1]), mode: 'loop' },
      { name: 'Laser Zap',   notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'oneshot', timbre: 'sfx' },
    ],
  },
  {
    id: 'rock',
    name: 'Rock Energy',
    bpm: 130,
    keyId: 'D_maj',
    swing: 0.04,
    vocalStyle: 'echo',
    desc: 'Punchy acoustic studio drums, driving rock bass, anthem chords & guitar strums',
    drumTimbre: 'studio',
    bassTimbre: 'pluck',
    chordsTimbre: 'acoustic',
    leadTimbre: 'lead',
    drums: [
      { name: 'Rock Intro',  grid: dGrid('1000 0010 1000 0000', '0000 1000 0000 1000', '1010 1010 1010 1010', '0000 0000 0000 0000') },
      { name: 'Drive Beat',  grid: dGrid('1000 0010 1010 0000', '0000 1000 0000 1000', '1020 1020 1020 1020', '0000 1000 0000 1000') },
      { name: 'Stadium Hit', grid: dGrid('1010 0010 1010 0000', '0000 1000 0000 1010', '1121 1121 1121 1121', '0000 1000 0000 1000') },
      { name: 'Acoustic',    grid: dGrid('1000 0000 1000 0000', '0000 0000 0000 1000', '1010 1010 1010 1010', '0000 0000 0000 0000') },
    ],
    bass: [
      { name: 'Rock 8ths',   notes: nPat([0,-1,0,-1, 0,-1,0,-1, 0,-1,0,-1, 2,-1,4,-1]) },
      { name: 'Riff Bass',   notes: nPat([0,-1,0,2, 4,-1,2,0, 0,-1,0,4, 2,-1,0,-1]) },
      { name: 'Chorus Pump', notes: nPat([0,0,0,0, 0,0,2,4, 0,0,0,0, 4,4,2,0]) },
      { name: 'Outro Ring',  notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, 0,-1,-1,-1, -1,-1,-1,-1]) },
    ],
    chords: [
      { name: 'Acoustic',    pattern: 'bouncy' },
      { name: 'Power Strum', pattern: 'chords' },
      { name: 'Anthem Wall', pattern: 'anthem' },
      { name: 'Warm Strings',pattern: 'lush' },
    ],
    lead: [
      { name: 'Guitar Riff', notes: nPat([0,-1,2,4, -1,4,2,0, 4,-1,5,4, 2,-1,0,-1]), mode: 'loop' },
      { name: 'Solo Run',    notes: nPat([4,5,7,-1, 5,4,2,-1, 0,2,4,5, 7,-1,-1,-1]), mode: 'loop' },
      { name: 'Arena Hook',  notes: nPat([7,-1,7,-1, 5,-1,4,-1, 2,-1,4,5, 4,-1,-1,-1]), mode: 'loop' },
      { name: 'Crash Impact',notes: nPat([0,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1, -1,-1,-1,-1]), mode: 'oneshot', timbre: 'sfx' },
    ],
  },
];

export const VOCAL_STYLES = [
  { id: 'natural',  name: 'Natural (No FX)', desc: '100% pure uncolored recording',  pitch: 1.0,  echo: 0.0,  reverb: 0.0,  fx: 0.0  },
  { id: 'studio',   name: 'Studio Clean',    desc: 'Warm presence EQ & studio comp', pitch: 1.0,  echo: 0.08, reverb: 0.22, fx: 0.0  },
  { id: 'pop',      name: 'Pop Star',        desc: 'Air shimmer & doubled hall',     pitch: 1.0,  echo: 0.22, reverb: 0.42, fx: 0.35 },
  { id: 'robot',    name: 'Robot',           desc: 'Ring-mod android resonance',     pitch: 1.0,  echo: 0.14, reverb: 0.18, fx: 0.85 },
  { id: 'echo',     name: 'Big Echo',        desc: 'Tempo-synced canyon delay',      pitch: 1.0,  echo: 0.78, reverb: 0.55, fx: 0.2  },
  { id: 'chipmunk', name: 'Chipmunk',        desc: 'High pitch bright sparkle',      pitch: 1.45, echo: 0.12, reverb: 0.20, fx: 0.15 },
  { id: 'monster',  name: 'Deep Monster',    desc: 'Sub-bass pitch & warm drive',    pitch: 0.72, echo: 0.20, reverb: 0.38, fx: 0.45 },
  { id: 'radio',    name: 'Old Radio',       desc: 'Vintage bandpass saturation',    pitch: 1.0,  echo: 0.05, reverb: 0.10, fx: 0.75 },
  { id: 'alien',    name: 'Space Alien',     desc: 'LFO flanger & sci-fi tail',      pitch: 1.12, echo: 0.48, reverb: 0.50, fx: 0.90 },
  { id: 'choir',    name: 'Choir / Harmony', desc: 'Layered detuned vocal stack',    pitch: 1.0,  echo: 0.28, reverb: 0.68, fx: 0.65 },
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

export const DJ_FX_MODES = [
  { id: 'filter',   name: 'Filter Sweep', xLabel: 'Cutoff',   yLabel: 'Resonance' },
  { id: 'echo',     name: 'Echo Delay',   xLabel: 'Time',     yLabel: 'Feedback'  },
  { id: 'stutter',  name: 'Beat Stutter', xLabel: 'Rate',     yLabel: 'Depth'     },
  { id: 'reverb',   name: 'Space Reverb', xLabel: 'Mix',      yLabel: 'Tone'      },
  { id: 'flanger',  name: 'Jet Flanger',  xLabel: 'Speed',    yLabel: 'Depth'     },
  { id: 'bitcrush', name: 'Lo-Fi Crunch', xLabel: 'Drive',    yLabel: 'Filter'    },
];

export function buildDefaultArrangement(pads, isPureMic = false) {
  if (isPureMic) {
    return [
      { id: 'part_1', name: 'Pattern 1', bars: 4, padIds: [], lyrics: '' },
      { id: 'part_2', name: 'Pattern 2', bars: 4, padIds: [], lyrics: '' },
      { id: 'part_3', name: 'Pattern 3', bars: 8, padIds: [], lyrics: '' },
      { id: 'part_4', name: 'Pattern 4', bars: 4, padIds: [], lyrics: '' },
    ];
  }
  const rowIds = (r) => pads.filter(p => p.row === r && (p.col < 4 || p.row === 0)).map(p => p.id);
  return [
    { id: 'part_1', name: 'Pattern 1 (Intro)',  bars: 4, padIds: pads.filter(p => p.row === 0 && (p.col === 0 || p.col === 2)).map(p => p.id), lyrics: '' },
    { id: 'part_2', name: 'Pattern 2 (Verse)',  bars: 8, padIds: pads.filter(p => p.row === 1 && p.col < 3).concat(pads.filter(p => p.row === 0 && p.col === 4)).map(p => p.id), lyrics: '' },
    { id: 'part_3', name: 'Pattern 3 (Chorus)', bars: 8, padIds: rowIds(2), lyrics: '' },
    { id: 'part_4', name: 'Pattern 4 (Outro)',  bars: 4, padIds: pads.filter(p => p.row === 3 && (p.col === 0 || p.col === 2)).map(p => p.id), lyrics: '' },
  ];
}

export function buildPadsForPack(packId) {
  const pack = GENRE_PACKS.find(p => p.id === packId) || GENRE_PACKS[1];
  if (pack.pureMic) {
    const pads = [];
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 5; col++) {
        pads.push({
          id: 'p_' + row + '_' + col,
          row, col,
          role: COLUMNS[col].role,
          mode: 'voice',
          name: pack.micSlots[row][col],
          color: COLUMNS[col].defaultColor,
          timbre: 'voice',
          volume: 0.92,
          pitch: 1.0,
          fxSend: 0.0,
          active: false,
          drumGrid: [Array(16).fill(0), Array(16).fill(0), Array(16).fill(0), Array(16).fill(0)],
          notes: Array(16).fill(-1),
          chordPattern: 'off',
          vocalStyle: 'natural',
          trimStart: 0.0,
          trimEnd: 1.0,
          loopBars: 4, // 0 = free-length, 1/2/4/8/16 = synced bars
        });
      }
    }
    return pads;
  }
  const voiceNames = ['Vox Hook', 'Vox Chorus', 'Vox Ad-Lib', 'Vox Drop'];
  const pads = [];
  for (let row = 0; row < 4; row++) {
    // Col 0: Drums
    const d = pack.drums[row];
    pads.push({
      id: 'p_' + row + '_0',
      row, col: 0,
      role: 'drums',
      mode: 'loop',
      name: d.name,
      color: COLUMNS[0].defaultColor,
      timbre: pack.drumTimbre,
      volume: 0.9,
      pitch: 1.0,
      fxSend: 0.1,
      active: row === 1, // Verse active by default
      drumGrid: d.grid.map(r => r.slice()),
      notes: Array(16).fill(-1),
      chordPattern: 'chords',
      vocalStyle: pack.vocalStyle,
      trimStart: 0.0,
      trimEnd: 1.0,
      loopBars: 4,
    });
    // Col 1: Bass
    const b = pack.bass[row];
    pads.push({
      id: 'p_' + row + '_1',
      row, col: 1,
      role: 'bass',
      mode: 'loop',
      name: b.name,
      color: COLUMNS[1].defaultColor,
      timbre: pack.bassTimbre,
      volume: 0.85,
      pitch: 1.0,
      fxSend: 0.05,
      active: row === 1,
      drumGrid: [Array(16).fill(0), Array(16).fill(0), Array(16).fill(0), Array(16).fill(0)],
      notes: b.notes.slice(),
      chordPattern: 'chords',
      vocalStyle: pack.vocalStyle,
      trimStart: 0.0,
      trimEnd: 1.0,
      loopBars: 4,
    });
    // Col 2: Chords
    const c = pack.chords[row];
    pads.push({
      id: 'p_' + row + '_2',
      row, col: 2,
      role: 'chords',
      mode: 'loop',
      name: c.name,
      color: COLUMNS[2].defaultColor,
      timbre: pack.chordsTimbre,
      volume: 0.78,
      pitch: 1.0,
      fxSend: 0.2,
      active: row === 1,
      drumGrid: [Array(16).fill(0), Array(16).fill(0), Array(16).fill(0), Array(16).fill(0)],
      notes: Array(16).fill(-1),
      chordPattern: c.pattern,
      vocalStyle: pack.vocalStyle,
      trimStart: 0.0,
      trimEnd: 1.0,
      loopBars: 4,
    });
    // Col 3: Lead / FX
    const l = pack.lead[row];
    pads.push({
      id: 'p_' + row + '_3',
      row, col: 3,
      role: 'lead',
      mode: l.mode || 'loop',
      name: l.name,
      color: COLUMNS[3].defaultColor,
      timbre: l.timbre || pack.leadTimbre,
      volume: 0.75,
      pitch: 1.0,
      fxSend: 0.25,
      active: false,
      drumGrid: [Array(16).fill(0), Array(16).fill(0), Array(16).fill(0), Array(16).fill(0)],
      notes: l.notes.slice(),
      chordPattern: 'chords',
      vocalStyle: pack.vocalStyle,
      trimStart: 0.0,
      trimEnd: 1.0,
      loopBars: 4,
    });
    // Col 4: Voice Pad
    pads.push({
      id: 'p_' + row + '_4',
      row, col: 4,
      role: 'voice',
      mode: 'voice',
      name: voiceNames[row],
      color: COLUMNS[4].defaultColor,
      timbre: 'voice',
      volume: 0.95,
      pitch: 1.0,
      fxSend: 0.2,
      active: row === 0,
      drumGrid: [Array(16).fill(0), Array(16).fill(0), Array(16).fill(0), Array(16).fill(0)],
      notes: Array(16).fill(-1),
      chordPattern: 'chords',
      vocalStyle: pack.vocalStyle,
      trimStart: 0.0,
      trimEnd: 1.0,
      loopBars: 4,
    });
  }
  return pads;
}
