import { ICONS } from './icons.js';
import {
  KEYS,
  getKeyById,
  midiToName,
  STUDIO_THEMES,
  PAD_COLORS,
  COLUMNS,
  SCENES,
  TIMBRES,
  GENRE_PACKS,
  VOCAL_STYLES,
  TOPIC_JAR,
  DJ_FX_MODES,
  buildPadsForPack,
  buildDefaultArrangement,
} from './packs.js';
import { RemixEngine, exportSongWav, analyzeSongMix } from './audio.js';
import {
  saveState,
  loadState,
  listSavedSets,
  saveNamedSet,
  deleteNamedSet,
  savePadVocalPcm,
  loadAllPadVocals,
} from './storage.js';

const engine = new RemixEngine();

function makeDefaultState(packId = 'real_mic') {
  const pack = GENRE_PACKS.find(p => p.id === packId) || GENRE_PACKS[0];
  const pads = buildPadsForPack(pack.id);
  return {
    title: 'My Track',
    packId: pack.id,
    themeId: 'coral',
    gridSize: (typeof window !== 'undefined' && window.innerWidth <= 520) ? '3x4' : '4x5',
    vizMode: 'spectrum',
    bpm: pack.bpm,
    keyId: pack.keyId,
    swing: pack.swing,
    playMode: 'loop',
    loop: true,
    metronome: false,
    layerMode: pack.pureMic ? true : false,
    fingerMode: false,
    activeScene: 0,
    selectedPartIdx: 0,
    selectedVoicePadId: 'p_0_0',
    pads,
    arrangement: buildDefaultArrangement(pads, !!pack.pureMic),
    mastering: {
      enabled: false,
      bypass: false,
      lowDb: 0,
      midDb: 0,
      highDb: 0,
      compThresh: -10,
      compRatio: 3.5,
      warmth: 1.15,
    },
    vocal: {
      style: pack.vocalStyle || 'natural',
      pitch: 1.0,
      echo: 0.0,
      reverb: 0.0,
      fx: 0.0,
    },
    mic: {
      inputGain: 1.2,
      latencyMs: 0,
      countIn: true,
      silentCountIn: true,
      recordWithBeat: true,
      hpf85: true,
      autoNormalize: true,
      noiseFilter: false,
    },
    fx: {
      mode: 'filter',
      x: 0.5,
      y: 0.5,
      hold: false,
      engaged: false,
    },
  };
}

let state = makeDefaultState('real_mic');
const saved = loadState();
if (saved && Array.isArray(saved.pads) && saved.pads.length === 20) {
  state = {
    ...state,
    ...saved,
    vocal: { ...state.vocal, ...(saved.vocal || {}) },
    mic: { ...state.mic, ...(saved.mic || {}) },
    fx: { ...state.fx, ...(saved.fx || {}) },
    mastering: { ...state.mastering, ...(saved.mastering || {}) },
  };
  if (!Array.isArray(state.arrangement) || state.arrangement.length === 0) {
    state.arrangement = buildDefaultArrangement(state.pads);
  }
}

const $ = (id) => document.getElementById(id);

let editMode = false;
let editingPadId = null;
let playingPartIdx = -1;
let currentStep = 0;
let toastTimer = null;
let micAnalyser = null;
let micMeterRaf = null;
let wheelAngle = 0;
let wheelSpinning = false;
let lastExport = null;
let recordingPadId = null;
let recordingFullLyrics = false;
let recStartMs = 0;
let recTimerInt = null;
let producerUndoSnap = null;

function persist() { saveState(state); }

function showToast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.add('hidden'), 2600);
}

function setStatus(msg) {
  const el = $('status-readout');
  if (el) el.textContent = msg;
}

function injectIcons() {
  document.querySelectorAll('[data-ic]').forEach(el => {
    const k = el.dataset.ic;
    if (ICONS[k]) el.innerHTML = ICONS[k];
  });
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m + ':' + (r < 10 ? '0' : '') + r;
}

function getTotalSongStats() {
  const totalBars = (state.arrangement || []).reduce((sum, p) => sum + (p.bars || 4), 0);
  const barSec = (60 / state.bpm) * 4;
  return { totalBars, totalSec: totalBars * barSec };
}

function applyTheme(themeId) {
  const t = STUDIO_THEMES.find(x => x.id === themeId) || STUDIO_THEMES[0];
  state.themeId = t.id;
  const r = document.documentElement.style;
  r.setProperty('--bg', t.bg);
  r.setProperty('--surface', t.surface);
  r.setProperty('--surface-2', t.surface2);
  r.setProperty('--border', t.border);
  r.setProperty('--accent', t.accent);
  r.setProperty('--accent-2', t.accent2);
  document.querySelectorAll('.theme-card').forEach(b => b.classList.toggle('active', b.dataset.theme === t.id));
}

function getGridDims() {
  if (state.gridSize === '3x4') return { rows: 4, cols: 3 };
  if (state.gridSize === '4x4') return { rows: 4, cols: 4 };
  return { rows: 4, cols: 5 };
}

function getPadById(id) {
  return state.pads.find(p => p.id === id);
}

// --- WAVEFORM DRAWER ---
function drawWaveformOnCanvas(canvas, buffer, color = '#f1f5f9', trimStart = 0, trimEnd = 1) {
  if (!canvas || !buffer) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(90, canvas.clientWidth || canvas.width || 160);
  const h = Math.max(24, canvas.clientHeight || canvas.height || 32);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const data = buffer.getChannelData(0);
  const i0 = Math.floor(Math.max(0, trimStart) * data.length);
  const i1 = Math.max(i0 + 1, Math.floor(Math.min(1, trimEnd) * data.length));
  const span = i1 - i0;
  const step = Math.max(1, Math.floor(span / w));
  const mid = h / 2;

  ctx.fillStyle = color;
  for (let x = 0; x < w; x += 2) {
    let min = 1, max = -1;
    const base = i0 + x * step;
    for (let j = 0; j < step && base + j < i1; j += Math.max(1, Math.floor(step / 8))) {
      const v = data[base + j];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const amp = Math.max(2, (max - min) * mid * 0.92);
    ctx.fillRect(x, mid - amp / 2, 1.5, amp);
  }
}

// --- RENDERERS ---
function renderTransport() {
  $('bpm-val').textContent = String(state.bpm);
  $('key-select').value = state.keyId;
  $('pack-select').value = state.packId;
  $('song-title').value = state.title;
  $('btn-metro').classList.toggle('active', state.metronome);
  $('btn-mode-loop').classList.toggle('active', state.playMode === 'loop');
  $('btn-mode-song').classList.toggle('active', state.playMode === 'song');
  $('btn-edit-mode').classList.toggle('active', editMode);
  $('btn-layer-mode').classList.toggle('active', state.layerMode);
  $('btn-finger-mode').classList.toggle('active', state.fingerMode);
  $('btn-pure-mic').classList.toggle('active', state.packId === 'real_mic');

  const stats = getTotalSongStats();
  const elapsed = (currentStep / 16) * (60 / state.bpm) * 4;
  $('song-time-readout').textContent = formatTime(elapsed) + ' / ' + formatTime(stats.totalSec);
  $('arrange-total-badge').textContent = stats.totalBars + ' BARS · ' + formatTime(stats.totalSec);
}

function renderPadMatrix() {
  const { rows, cols } = getGridDims();
  const headEl = $('col-headers');
  const gridEl = $('pad-grid');
  headEl.className = 'col-headers cols-' + cols;
  gridEl.className = 'pad-grid cols-' + cols;

  // When 3x4 or 4x4, still include Voice column as last column so Jackson always has Voice Pads visible!
  const visibleCols = cols === 3 ? [0, 2, 4] : cols === 4 ? [0, 1, 2, 4] : [0, 1, 2, 3, 4];
  headEl.innerHTML = visibleCols.map(c => '<div class="col-head">' + COLUMNS[c].label + '</div>').join('');

  const html = [];
  for (let r = 0; r < rows; r++) {
    for (const c of visibleCols) {
      const pad = state.pads.find(p => p.row === r && p.col === c);
      if (!pad) continue;
      const hasBuf = !!engine.padBuffers[pad.id];
      const isRecNow = engine.isRecording && recordingPadId === pad.id;
      const modeLbl = isRecNow ? 'RECORDING' : pad.mode === 'voice' ? (hasBuf ? (engine.padBuffers[pad.id].duration.toFixed(1) + 's REC') : 'EMPTY SLOT') : pad.mode === 'oneshot' ? 'ONE-SHOT' : 'LOOP';
      const cls = 'pad' + (pad.active ? ' active' : '') + (editMode ? ' editing' : '') + (isRecNow ? ' recording-now' : '');

      let visualHtml = '';
      if (isRecNow) {
        const elap = ((Date.now() - recStartMs) / 1000).toFixed(1);
        visualHtml = '<div class="pad-rec-live"><span class="pad-rec-timer" data-rec-timer="' + pad.id + '">REC ' + elap + 's</span><span class="pad-rec-stop">Tap pad to stop</span></div>';
      } else if (pad.mode === 'voice') {
        visualHtml = hasBuf
          ? '<canvas class="pad-wave" data-wave="' + pad.id + '"></canvas>'
          : '<div class="pad-empty-mic">Tap pad to record</div>';
      } else {
        const heights = pad.role === 'drums'
          ? Array.from({ length: 8 }, (_, i) => (pad.drumGrid[0][i * 2] ? 95 : pad.drumGrid[1][i * 2] ? 75 : pad.drumGrid[2][i * 2] ? 42 : 14))
          : Array.from({ length: 8 }, (_, i) => {
              const n = pad.notes[i * 2];
              return (n !== undefined && n >= 0) ? (30 + (n % 8) * 9) : (pad.role === 'chords' ? 55 + (i % 2) * 20 : 14);
            });
        visualHtml = '<div class="pad-bars">' + heights.map(h => '<i style="height:' + h + '%"></i>').join('') + '</div>';
      }

      html.push(
        '<div class="' + cls + '" data-pad="' + pad.id + '" style="--pad-color:' + pad.color + '">' +
          '<div class="pad-top">' +
            '<div class="pad-meta">' +
              '<span class="pad-type">' + modeLbl + '</span>' +
              '<span class="pad-name">' + pad.name + '</span>' +
            '</div>' +
            '<div class="pad-corner-btns">' +
              '<button class="pad-mini-btn rec-ready" data-pad-rec="' + pad.id + '" title="Record Mic Into Pad">' + ICONS.mic + '</button>' +
              '<button class="pad-mini-btn" data-pad-edit="' + pad.id + '" title="Customize Pad">' + ICONS.edit + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="pad-visual">' + visualHtml + '</div>' +
          '<div class="pad-prog-track"><div class="pad-prog-fill" data-prog="' + pad.id + '"></div></div>' +
        '</div>'
      );
    }
  }
  gridEl.innerHTML = html.join('');

  // Draw waveforms for recorded pads
  gridEl.querySelectorAll('canvas[data-wave]').forEach(cv => {
    const pad = getPadById(cv.dataset.wave);
    const buf = engine.padBuffers[cv.dataset.wave];
    if (pad && buf) drawWaveformOnCanvas(cv, buf, '#f8fafc', pad.trimStart || 0, pad.trimEnd ?? 1);
  });

  // Render Scene Buttons (A, B, C, D)
  $('scene-buttons').innerHTML = SCENES.map(sc =>
    '<button class="scene-btn' + (state.activeScene === sc.row ? ' active' : '') + '" data-scene="' + sc.row + '">' +
      '<strong>' + sc.label + '</strong>' +
      '<span>' + sc.desc + '</span>' +
    '</button>'
  ).join('');
}

function renderArrangement() {
  const listEl = $('arrange-list');
  listEl.innerHTML = state.arrangement.map((part, idx) => {
    const isNow = idx === playingPartIdx && engine.isPlaying && state.playMode === 'song';
    return (
      '<div class="part-row' + (isNow ? ' playing-part' : '') + '" data-part-idx="' + idx + '">' +
        '<span class="part-num">' + (idx + 1) + '</span>' +
        '<input class="part-name-in" data-part-name="' + idx + '" type="text" value="' + part.name.replace(/"/g, '&quot;') + '" maxlength="28" />' +
        '<select class="hw-select" data-part-bars="' + idx + '">' +
          [2, 4, 8, 16].map(b => '<option value="' + b + '"' + (part.bars === b ? ' selected' : '') + '>' + b + ' Bars</option>').join('') +
        '</select>' +
        '<span class="part-pads-count">' + (part.padIds?.length || 0) + ' pads</span>' +
        '<div class="part-actions">' +
          '<button class="btn btn-surface btn-sm" data-part-launch="' + idx + '">Launch</button>' +
          '<button class="btn btn-outline-accent btn-sm" data-part-capture="' + idx + '">Capture Active Pads</button>' +
          '<button class="btn btn-surface btn-sm" data-part-dup="' + idx + '" title="Duplicate">' + ICONS.copy + '</button>' +
          '<button class="btn btn-danger-outline btn-sm" data-part-del="' + idx + '" title="Remove">' + ICONS.trash + '</button>' +
        '</div>' +
      '</div>'
    );
  }).join('');
  renderTransport();
}

function renderFxUI() {
  $('fx-mode-pills').innerHTML = DJ_FX_MODES.map(m =>
    '<button class="pill-btn' + (state.fx.mode === m.id ? ' active' : '') + '" data-fxmode="' + m.id + '">' + m.name + '</button>'
  ).join('');

  $('btn-fx-hold').classList.toggle('active', state.fx.hold);
  $('xy-pad').classList.toggle('engaged', state.fx.engaged);
  const mode = DJ_FX_MODES.find(m => m.id === state.fx.mode) || DJ_FX_MODES[0];
  const px = Math.round(state.fx.x * 100);
  const py = Math.round(state.fx.y * 100);
  $('xy-puck').style.left = px + '%';
  $('xy-puck').style.top = (100 - py) + '%';
  $('xy-cross-x').style.left = px + '%';
  $('xy-cross-y').style.top = (100 - py) + '%';
  $('xy-label-x').textContent = mode.xLabel + ': ' + px + '%';
  $('xy-label-y').textContent = mode.yLabel + ': ' + py + '%';

  $('fx-quick-vocal').innerHTML = VOCAL_STYLES.map(v =>
    '<button class="vstyle-btn' + (state.vocal.style === v.id ? ' active' : '') + '" data-vstyle="' + v.id + '">' +
      '<span class="vstyle-name">' + v.name + '</span>' +
      '<span class="vstyle-desc">' + v.desc + '</span>' +
    '</button>'
  ).join('');
}

function renderVoiceStudio() {
  const sel = $('voice-pad-select');
  sel.innerHTML = state.pads.map(p => {
    const has = engine.padBuffers[p.id] ? ' [Recorded ' + engine.padBuffers[p.id].duration.toFixed(1) + 's]' : '';
    return '<option value="' + p.id + '">' + COLUMNS[p.col].label + ' — ' + p.name + has + '</option>';
  }).join('');
  sel.value = state.selectedVoicePadId;

  const pad = getPadById(state.selectedVoicePadId) || state.pads[4];
  const buf = engine.padBuffers[pad.id];
  $('btn-preview-voice').disabled = !buf;
  $('btn-clear-voice').disabled = !buf;
  $('voice-loop-bars').value = String(pad.loopBars ?? 4);
  $('voice-wave-title').textContent = buf ? (pad.name.toUpperCase() + ' · RECORDED') : (pad.name.toUpperCase() + ' · EMPTY');
  $('voice-wave-dur').textContent = buf ? (buf.duration.toFixed(2) + 's') : '0.0s';

  const cv = $('voice-studio-wave');
  if (buf) {
    drawWaveformOnCanvas(cv, buf, '#e85d3f', pad.trimStart || 0, pad.trimEnd ?? 1);
  } else {
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cv.width, cv.height);
  }

  // Mic sliders & checkboxes
  $('slider-mic-gain').value = String(state.mic.inputGain);
  $('val-mic-gain').textContent = Number(state.mic.inputGain).toFixed(2) + 'x';
  $('slider-mic-lat').value = String(state.mic.latencyMs);
  $('val-mic-lat').textContent = state.mic.latencyMs + ' ms';
  $('chk-countin').checked = state.mic.countIn;
  $('chk-silent-count').checked = state.mic.silentCountIn;
  $('chk-rec-beat').checked = state.mic.recordWithBeat;
  $('chk-hpf85').checked = state.mic.hpf85;
  $('chk-autonorm').checked = state.mic.autoNormalize;
  $('chk-noise-filter').checked = state.mic.noiseFilter;

  // Vocal styles + sliders
  $('vocal-styles-grid').innerHTML = VOCAL_STYLES.map(v =>
    '<button class="vstyle-btn' + (state.vocal.style === v.id ? ' active' : '') + '" data-vstyle="' + v.id + '">' +
      '<span class="vstyle-name">' + v.name + '</span>' +
      '<span class="vstyle-desc">' + v.desc + '</span>' +
    '</button>'
  ).join('');

  $('slider-pitch').value = String(state.vocal.pitch);
  $('val-pitch').textContent = Number(state.vocal.pitch).toFixed(2) + 'x';
  $('slider-echo').value = String(state.vocal.echo);
  $('val-echo').textContent = Math.round(state.vocal.echo * 100) + '%';
  $('slider-reverb').value = String(state.vocal.reverb);
  $('val-reverb').textContent = Math.round(state.vocal.reverb * 100) + '%';
  $('slider-fx').value = String(state.vocal.fx);
  $('val-fx').textContent = Math.round(state.vocal.fx * 100) + '%';
}

function renderCustomize() {
  $('theme-grid').innerHTML = STUDIO_THEMES.map(t =>
    '<button class="theme-card' + (state.themeId === t.id ? ' active' : '') + '" data-theme="' + t.id + '">' +
      '<span class="theme-dot" style="background:' + t.accent + '"></span>' +
      '<span>' + t.name + '</span>' +
    '</button>'
  ).join('');

  document.querySelectorAll('#grid-size-pills .pill-btn').forEach(b => b.classList.toggle('active', b.dataset.gsize === state.gridSize));
  document.querySelectorAll('#viz-style-pills .pill-btn').forEach(b => b.classList.toggle('active', b.dataset.vmode === state.vizMode));
  $('slider-swing').value = String(state.swing);
  $('val-swing').textContent = Math.round(state.swing * 100) + '%';

  const sets = listSavedSets();
  $('saved-sets-list').innerHTML = sets.length === 0
    ? '<p class="panel-sub">No saved sets yet. Customize your pads and save a set above.</p>'
    : sets.map(s =>
        '<div class="set-item">' +
          '<div class="set-meta"><strong>' + s.name + '</strong><span>' + s.bpm + ' BPM · ' + (s.packId || 'custom') + '</span></div>' +
          '<div class="part-actions">' +
            '<button class="btn btn-surface btn-sm" data-load-set="' + s.id + '">Load</button>' +
            '<button class="btn btn-danger-outline btn-sm" data-del-set="' + s.id + '">' + ICONS.trash + '</button>' +
          '</div>' +
        '</div>'
      ).join('');
}

function syncActivePadsToSelectedPattern() {
  const idx = Math.max(0, Math.min((state.arrangement?.length || 1) - 1, state.selectedPartIdx || 0));
  if (state.arrangement[idx]) {
    state.arrangement[idx].padIds = state.pads.filter(p => p.active).map(p => p.id);
  }
}

function selectPattern(idx) {
  if (!state.arrangement || !state.arrangement[idx]) return;
  state.selectedPartIdx = idx;
  const idSet = new Set(state.arrangement[idx].padIds || []);
  state.pads.forEach(p => { p.active = idSet.has(p.id); });
  renderPadMatrix();
  renderPatternChain();
  renderLyricsStudio();
  persist();
}

function renderPatternChain() {
  const wrap = $('pattern-chain-chips');
  if (!wrap) return;
  const parts = state.arrangement || [];
  const sel = Math.max(0, Math.min(parts.length - 1, state.selectedPartIdx || 0));
  const items = [];
  parts.forEach((p, idx) => {
    if (idx > 0) items.push('<span class="pchain-arrow">-&gt;</span>');
    const isSel = idx === sel;
    const isPlay = engine.isPlaying && state.playMode === 'song' && idx === playingPartIdx;
    items.push(
      '<button class="pchain-chip' + (isSel ? ' selected' : '') + (isPlay ? ' playing-now' : '') + '" data-chain-idx="' + idx + '">' +
        '<span>' + p.name + '</span>' +
        '<span class="pchain-bars">' + (p.bars || 4) + 'b</span>' +
      '</button>'
    );
  });
  wrap.innerHTML = items.join('');
}

function updateTeleprompter(partIdx) {
  const banner = $('live-lyrics-banner');
  if (!banner) return;
  const idx = (partIdx >= 0 && state.arrangement[partIdx]) ? partIdx : (state.selectedPartIdx || 0);
  const part = state.arrangement[idx];
  const txt = (part && part.lyrics || '').trim();
  if (txt && (engine.isPlaying || engine.isRecording)) {
    $('live-lyrics-part').textContent = part.name;
    $('live-lyrics-text').textContent = txt;
    banner.classList.remove('hidden');
  } else {
    banner.classList.add('hidden');
  }
}

function renderLyricsStudio() {
  const tabs = $('lyrics-part-tabs');
  const ta = $('lyrics-textarea');
  if (!tabs || !ta) return;
  const parts = state.arrangement || [];
  const sel = Math.max(0, Math.min(parts.length - 1, state.selectedPartIdx || 0));
  tabs.innerHTML = parts.map((p, idx) =>
    '<button class="pill-btn' + (idx === sel ? ' active' : '') + '" data-lyrics-idx="' + idx + '">' + p.name + '</button>'
  ).join('');
  ta.value = parts[sel]?.lyrics || '';

  const fullBuf = engine.padBuffers['__full_song_vocal__'];
  $('btn-solo-full-lyrics').disabled = !fullBuf;
  $('btn-clear-full-lyrics').disabled = !fullBuf;
  $('full-vocal-wave-wrap').classList.toggle('hidden', !fullBuf);
  if (fullBuf) {
    $('full-vocal-dur').textContent = fullBuf.duration.toFixed(1) + 's';
    drawWaveformOnCanvas($('full-vocal-canvas'), fullBuf, '#e85d3f', 0, 1);
  }
}

function renderProducerUI() {
  const m = state.mastering || { enabled: false, bypass: false, lowDb: 0, midDb: 0, highDb: 0 };
  const on = m.enabled && !m.bypass;
  $('m-status').textContent = on ? 'MASTERED' : (m.enabled ? 'ORIGINAL (A/B)' : 'ORIGINAL');
  $('m-low').textContent = (on ? (m.lowDb >= 0 ? '+' : '') + m.lowDb.toFixed(1) : '0.0') + ' dB';
  $('m-mid').textContent = (on ? (m.midDb >= 0 ? '+' : '') + m.midDb.toFixed(1) : '0.0') + ' dB';
  $('m-high').textContent = (on ? (m.highDb >= 0 ? '+' : '') + m.highDb.toFixed(1) : '0.0') + ' dB';
  $('m-comp').textContent = on ? (m.compRatio.toFixed(1) + ':1') : 'OFF';
  $('btn-prod-ab').disabled = !m.enabled;
  $('btn-prod-ab').textContent = m.bypass ? 'Compare: Before (Original)' : 'Compare: After (Mastered)';
  $('btn-prod-ab').classList.toggle('active', m.enabled && !m.bypass);
  $('btn-prod-undo').disabled = !producerUndoSnap && !m.enabled;
  engine.setMastering(m);
}

function pushProducerMessage(text) {
  const feed = $('prod-chat-feed');
  if (!feed) return;
  const div = document.createElement('div');
  div.className = 'prod-msg';
  div.innerHTML = '<div class="prod-sender">GROK PRODUCER</div><div class="prod-body"></div>';
  div.querySelector('.prod-body').textContent = text;
  feed.prepend(div);
}

function runProducerTouch(mode = 'full') {
  if (!producerUndoSnap) {
    producerUndoSnap = {
      padVolumes: state.pads.map(p => ({ id: p.id, volume: p.volume })),
      vocal: { ...state.vocal },
      mastering: { ...state.mastering },
      hpf85: state.mic.hpf85,
    };
  }
  const report = analyzeSongMix(state, engine.padBuffers);
  const actions = [];

  // Balance recorded pad levels based on real RMS/peak measurements
  if (mode === 'full' || mode === 'balance') {
    for (const st of report.padStats) {
      const p = getPadById(st.id);
      if (!p) continue;
      if (st.quiet) {
        p.volume = Math.min(1.0, Number(((p.volume || 0.85) + 0.14).toFixed(2)));
        actions.push('Boosted quiet recording "' + st.name + '" (RMS ' + st.rmsDb + ' dB) so it cuts through clearly.');
      } else if (st.hot) {
        p.volume = Math.max(0.62, Number(((p.volume || 0.9) - 0.12).toFixed(2)));
        actions.push('Tamed loud peak on "' + st.name + '" (Peak ' + st.peakDb + ' dB) for clean headroom.');
      }
    }
    if (actions.length === 0) {
      // Gently balance drums/bass vs voice headroom
      state.pads.forEach(p => {
        if (p.role === 'drums') p.volume = 0.88;
        else if (p.role === 'bass') p.volume = 0.82;
        else if (p.role === 'chords') p.volume = 0.74;
        else if (p.role === 'voice') p.volume = 0.96;
      });
      actions.push('Balanced pad headroom so drums punch and vocals sit cleanly on top.');
    }
  }

  if (mode === 'full') {
    state.mastering = { enabled: true, bypass: false, lowDb: 2.2, midDb: 0.8, highDb: 2.6, compThresh: -15, compRatio: 4.2, warmth: 1.28 };
    state.mic.hpf85 = true;
    actions.push('Applied 3-band mastering EQ (+2.2 dB low warmth, +0.8 dB presence, +2.6 dB air) + 4.2:1 studio glue compression.');
  } else if (mode === 'punch') {
    state.mastering = { enabled: true, bypass: false, lowDb: 3.4, midDb: -0.6, highDb: 3.0, compThresh: -16, compRatio: 4.8, warmth: 1.35 };
    actions.push('Dialed in punchier low-end (+3.4 dB sub warmth), scooped mud (-0.6 dB mid), and added crisp top clarity (+3.0 dB).');
  } else if (mode === 'vocals') {
    state.mastering = { enabled: true, bypass: false, lowDb: 0.6, midDb: 1.8, highDb: 3.2, compThresh: -14, compRatio: 3.8, warmth: 1.18 };
    state.mic.hpf85 = true;
    if (state.vocal.style === 'natural') {
      state.vocal.reverb = Math.max(state.vocal.reverb || 0, 0.14);
    }
    actions.push('Enabled 85 Hz rumble filter, boosted vocal presence (+1.8 dB mid / +3.2 dB air), and added subtle studio polish.');
  } else if (mode === 'balance') {
    state.mastering = { enabled: true, bypass: false, lowDb: 1.2, midDb: 0.4, highDb: 1.4, compThresh: -13, compRatio: 3.4, warmth: 1.18 };
    actions.push('Added gentle glue compression (3.4:1) to lock your mix levels together.');
  }

  const header = 'Analyzed ' + report.patternCount + ' pattern(s), ' + report.recordedCount + ' recorded clip(s), ' + report.bpm + ' BPM' + (report.isPureMic ? ' (Pure Mic Mode — zero synth sounds added).' : '.');
  pushProducerMessage(header + '\n• ' + actions.join('\n• '));
  renderProducerUI();
  renderVoiceStudio();
  persist();
  showToast('Grok Producer applied final touches!');
}

function renderAll() {
  applyTheme(state.themeId);
  renderTransport();
  renderPadMatrix();
  renderPatternChain();
  renderArrangement();
  renderFxUI();
  renderVoiceStudio();
  renderLyricsStudio();
  renderProducerUI();
  renderCustomize();
}

// --- PAD CUSTOMIZER MODAL ---
function openPadCustomizer(padId) {
  const pad = getPadById(padId);
  if (!pad) return;
  editingPadId = padId;
  $('pad-modal-title').textContent = 'Customize Pad — ' + pad.name;
  $('pe-name').value = pad.name;
  $('pe-mode').value = pad.mode;
  $('pe-vol').value = String(pad.volume ?? 0.9);
  $('pe-val-vol').textContent = Math.round((pad.volume ?? 0.9) * 100) + '%';
  $('pe-pitch').value = String(pad.pitch ?? 1.0);
  $('pe-val-pitch').textContent = Number(pad.pitch ?? 1.0).toFixed(2) + 'x';

  // Colors
  $('pe-colors').innerHTML = PAD_COLORS.map(c =>
    '<button class="swatch' + (pad.color === c.hex ? ' active' : '') + '" data-pcolor="' + c.hex + '" style="background:' + c.hex + '" title="' + c.name + '"></button>'
  ).join('');

  // Timbre dropdown
  const timbres = TIMBRES[pad.role] || TIMBRES.lead;
  $('pe-timbre').innerHTML = timbres.map(t => '<option value="' + t.id + '">' + t.name + '</option>').join('');
  $('pe-timbre').value = pad.timbre || timbres[0].id;

  // Vocal style dropdown
  $('pe-vstyle').innerHTML = VOCAL_STYLES.map(v => '<option value="' + v.id + '">' + v.name + '</option>').join('');
  $('pe-vstyle').value = pad.vocalStyle || 'natural';

  $('pe-tstart').value = String(pad.trimStart || 0);
  $('pe-val-tstart').textContent = Math.round((pad.trimStart || 0) * 100) + '%';
  $('pe-tend').value = String(pad.trimEnd ?? 1);
  $('pe-val-tend').textContent = Math.round((pad.trimEnd ?? 1) * 100) + '%';
  $('pe-loop-bars').value = String(pad.loopBars ?? 4);

  const isVoice = pad.mode === 'voice';
  $('pe-timbre-wrap').classList.toggle('hidden', isVoice);
  $('pe-pattern-section').classList.toggle('hidden', isVoice);
  $('pe-voice-section').classList.toggle('hidden', !isVoice);

  if (!isVoice) renderPadPatternEditor(pad);
  $('pad-modal').classList.remove('hidden');
}

function renderPadPatternEditor(pad) {
  const ed = $('pe-pattern-editor');
  if (pad.role === 'drums') {
    $('pe-pattern-lbl').textContent = '16-STEP DRUM PATTERN';
    const labels = ['KICK', 'SNARE', 'HI-HAT', 'CLAP'];
    ed.innerHTML = labels.map((lbl, r) => {
      const cells = pad.drumGrid[r].map((v, c) =>
        '<button class="pe-cell' + (v ? ' on' : '') + '" data-dr="' + r + '" data-dc="' + c + '"></button>'
      ).join('');
      return '<div class="pe-row"><span class="pe-row-lbl">' + lbl + '</span>' + cells + '</div>';
    }).join('');
  } else if (pad.role === 'chords') {
    $('pe-pattern-lbl').textContent = 'CHORD RHYTHM PATTERN';
    const pats = [
      { id: 'lush', name: 'Lush Pad' },
      { id: 'chords', name: 'Block Chords' },
      { id: 'bouncy', name: 'Bouncy Stabs' },
      { id: 'anthem', name: 'Anthem Rhythm' },
      { id: 'emotional', name: 'Emotional Keys' },
      { id: 'off', name: 'Off' },
    ];
    ed.innerHTML = '<div class="pill-grid">' + pats.map(p =>
      '<button class="pill-btn' + (pad.chordPattern === p.id ? ' active' : '') + '" data-cpat="' + p.id + '">' + p.name + '</button>'
    ).join('') + '</div>';
  } else {
    $('pe-pattern-lbl').textContent = '16-STEP MELODY / BASS GRID';
    const key = getKeyById(state.keyId);
    const rows = [7, 5, 4, 2, 0];
    ed.innerHTML = rows.map(deg => {
      const nName = midiToName(key.root + key.scale[deg]);
      const cells = Array.from({ length: 16 }, (_, c) =>
        '<button class="pe-cell' + (pad.notes[c] === deg ? ' on' : '') + '" data-ndeg="' + deg + '" data-nc="' + c + '"></button>'
      ).join('');
      return '<div class="pe-row"><span class="pe-row-lbl">' + nName + '</span>' + cells + '</div>';
    }).join('');
  }
}

// --- PLAYBACK & SCENE LAUNCH ---
function launchScene(row) {
  state.activeScene = row;
  state.pads.forEach(p => {
    if (p.col < 4) p.active = (p.row === row);
  });
  renderPadMatrix();
  persist();
  setStatus('Scene ' + SCENES[row].label + ' (' + SCENES[row].desc + ')');
  if (!engine.isPlaying) startPlay();
}

function togglePad(padId) {
  const pad = getPadById(padId);
  if (!pad) return;

  if (editMode) {
    openPadCustomizer(padId);
    return;
  }

  // If currently recording onto this pad, tapping it stops recording!
  if (engine.isRecording && recordingPadId === padId) {
    finishRecording();
    return;
  }

  // If this is an empty recording slot, tapping the whole pad immediately records into it!
  if (pad.mode === 'voice' && !engine.padBuffers[pad.id]) {
    startOrStopRecording(pad.id);
    return;
  }

  if (state.fingerMode || pad.mode === 'oneshot') {
    engine.triggerOneShot(pad, state);
    const el = document.querySelector('.pad[data-pad="' + padId + '"]');
    if (el) {
      el.classList.add('active');
      setTimeout(() => el.classList.remove('active'), 160);
    }
    return;
  }

  if (!state.layerMode && !pad.active) {
    state.pads.forEach(p => { if (p.col === pad.col) p.active = false; });
  }
  pad.active = !pad.active;
  syncActivePadsToSelectedPattern();
  renderPadMatrix();
  renderPatternChain();
  renderArrangement();
  persist();

  if (pad.active && !engine.isPlaying) {
    startPlay();
  }
}

function startPlay() {
  $('btn-play').classList.add('playing');
  $('btn-play').innerHTML = ICONS.pause + '<span>Playing</span>';
  setStatus(state.playMode === 'song' ? 'Playing Full Song' : 'Playing Live Loop');

  engine.startPlayback(
    () => state,
    (step, totalSteps, partIdx) => {
      currentStep = step;
      if (partIdx !== playingPartIdx) {
        playingPartIdx = partIdx;
        if (state.playMode === 'song') {
          renderArrangement();
          renderPatternChain();
          updateTeleprompter(partIdx);
        }
      }
      const barNum = Math.floor(step / 16) + 1;
      const beatNum = Math.floor((step % 16) / 4) + 1;
      $('bar-readout').textContent = 'BAR ' + barNum + '.' + beatNum;

      const stats = getTotalSongStats();
      const elapsed = (step / 16) * (60 / state.bpm) * 4;
      $('song-time-readout').textContent = formatTime(elapsed) + ' / ' + formatTime(stats.totalSec);

      // Update pad progress bars
      const pct = (((step % 64) + 1) / 64) * 100;
      document.querySelectorAll('.pad.active .pad-prog-fill').forEach(el => {
        el.style.width = pct + '%';
      });
    },
    () => {
      stopAll();
      setStatus('Song finished');
    }
  );
}

function stopAll() {
  if (engine.isRecording) finishRecording();
  engine.stopPlayback();
  currentStep = 0;
  playingPartIdx = -1;
  $('btn-play').classList.remove('playing');
  $('btn-play').innerHTML = ICONS.play + '<span>Play</span>';
  $('bar-readout').textContent = 'BAR 1.1';
  document.querySelectorAll('.pad-prog-fill').forEach(el => { el.style.width = '0%'; });
  renderArrangement();
  renderPatternChain();
  updateTeleprompter(-1);
  setStatus('Stopped');
}

// --- COUNT-IN & MICROPHONE RECORDING ---
function runCountIn() {
  return new Promise(resolve => {
    const beatMs = (60 / state.bpm) * 1000;
    const labels = ['4', '3', '2', '1', 'REC'];
    let i = 0;
    $('countin-sub').textContent = state.mic.silentCountIn ? 'SILENT VISUAL COUNT-IN' : 'AUDIBLE COUNT-IN';
    $('countin-overlay').classList.remove('hidden');

    const tick = () => {
      $('countin-num').textContent = labels[i];
      if (!state.mic.silentCountIn) engine.playCountBeep(i === 4);
      i++;
      if (i < labels.length) setTimeout(tick, beatMs);
      else setTimeout(() => { $('countin-overlay').classList.add('hidden'); resolve(); }, Math.min(300, beatMs * 0.45));
    };
    tick();
  });
}

function startMicMeterLoop() {
  if (!micAnalyser) return;
  const buf = new Uint8Array(micAnalyser.frequencyBinCount);
  const leds = Array.from(document.querySelectorAll('#mic-led-bar .led'));
  const loop = () => {
    if (!engine.isRecording || !micAnalyser) {
      leds.forEach(l => l.classList.remove('on'));
      $('mic-db-val').textContent = '-inf dB';
      return;
    }
    micAnalyser.getByteTimeDomainData(buf);
    let peak = 0;
    for (let i = 0; i < buf.length; i++) {
      const a = Math.abs(buf[i] - 128) / 128;
      if (a > peak) peak = a;
    }
    const db = peak > 0.0005 ? Math.max(-48, 20 * Math.log10(peak)) : -48;
    $('mic-db-val').textContent = db <= -47 ? '-inf dB' : (db.toFixed(1) + ' dB');
    const lit = Math.round(((db + 48) / 48) * leds.length);
    leds.forEach((l, idx) => l.classList.toggle('on', idx < lit));
    micMeterRaf = requestAnimationFrame(loop);
  };
  micMeterRaf = requestAnimationFrame(loop);
}

async function startOrStopRecording(targetPadId = null, isFullLyrics = false) {
  if (engine.isRecording) {
    finishRecording();
    return;
  }

  recordingFullLyrics = !!isFullLyrics;
  if (!isFullLyrics) {
    if (targetPadId) state.selectedVoicePadId = targetPadId;
    recordingPadId = state.selectedVoicePadId;
  } else {
    recordingPadId = '__full_song_vocal__';
  }

  const pad = !isFullLyrics ? (getPadById(recordingPadId) || state.pads[0]) : null;
  engine.stopPlayback();
  $('btn-play').classList.remove('playing');
  $('btn-play').innerHTML = ICONS.play + '<span>Play</span>';

  try {
    setStatus('Opening mic...');
    micAnalyser = await engine.startMicRecording(state.mic);

    if (state.mic.countIn) {
      engine.isRecording = false;
      await runCountIn();
      engine._recChunks = [];
      engine._recCollected = 0;
      engine.isRecording = true;
    }

    recStartMs = Date.now();
    $('btn-rec-top').classList.add('recording');
    $('btn-rec-main').classList.add('recording');
    $('btn-rec-main').innerHTML = ICONS.stop + '<span>Stop Rec</span>';
    if (recordingFullLyrics) {
      $('btn-rec-full-lyrics').classList.add('recording');
      $('btn-rec-full-lyrics').innerHTML = ICONS.stop + '<span>Stop Lyrics Recording</span>';
      setStatus('Recording Full Lyrics Over Pattern Chain...');
    } else {
      setStatus('Recording -> ' + pad.name);
      renderPadMatrix();
      if (recTimerInt) clearInterval(recTimerInt);
      recTimerInt = setInterval(() => {
        const el = document.querySelector('[data-rec-timer="' + pad.id + '"]');
        if (el) el.textContent = 'REC ' + ((Date.now() - recStartMs) / 1000).toFixed(1) + 's';
      }, 100);
    }

    startMicMeterLoop();

    if (recordingFullLyrics) {
      state.playMode = 'song';
      engine._muteFullSongVocal = true;
      renderTransport();
      startPlay();
    } else if (state.mic.recordWithBeat) {
      pad.active = false;
      engine.startPlayback(() => state, () => {}, () => {});
    }
  } catch (err) {
    recordingPadId = null;
    recordingFullLyrics = false;
    setStatus('Mic blocked or unavailable');
    showToast('Mic permission needed — or use "Load Test Vocal" / "Import Audio File".');
  }
}

function finishRecording() {
  if (micMeterRaf) cancelAnimationFrame(micMeterRaf);
  micMeterRaf = null;
  if (recTimerInt) clearInterval(recTimerInt);
  recTimerInt = null;
  engine._muteFullSongVocal = false;
  engine.stopPlayback();

  const targetId = recordingFullLyrics ? '__full_song_vocal__' : (recordingPadId || state.selectedVoicePadId);
  const wasFull = recordingFullLyrics;
  recordingPadId = null;
  recordingFullLyrics = false;

  const buf = engine.stopMicRecording(targetId, state.mic.autoNormalize);
  $('btn-rec-top').classList.remove('recording');
  $('btn-rec-main').classList.remove('recording');
  $('btn-rec-main').innerHTML = ICONS.rec + '<span>Record Mic</span>';
  $('btn-rec-full-lyrics').classList.remove('recording');
  $('btn-rec-full-lyrics').innerHTML = ICONS.rec + '<span>Record Lyrics Over Pattern Chain</span>';

  if (buf) {
    const pcm = engine.getPadPcm(targetId);
    if (pcm) savePadVocalPcm(targetId, pcm.samples, pcm.sampleRate);
    if (wasFull) {
      renderLyricsStudio();
      setStatus('Recorded full-song lyrics (' + buf.duration.toFixed(1) + 's)');
      showToast('Saved full-song lyrics track (' + buf.duration.toFixed(1) + 's)! Press Play Full Song to hear it.');
    } else {
      const pad = getPadById(targetId);
      if (pad) {
        pad.mode = 'voice';
        pad.active = true;
        syncActivePadsToSelectedPattern();
      }
      renderPadMatrix();
      renderPatternChain();
      renderArrangement();
      renderVoiceStudio();
      persist();
      setStatus('Recorded ' + buf.duration.toFixed(1) + 's onto ' + (pad ? pad.name : targetId));
      showToast('Saved ' + buf.duration.toFixed(1) + 's recording onto "' + (pad ? pad.name : targetId) + '"');
    }
  } else {
    renderPadMatrix();
    setStatus('Recording too short');
  }
}

// --- MASTER VISUALIZER & LED LOOP ---
function startVisualizerLoop() {
  const cv = $('viz-canvas');
  const ctx = cv.getContext('2d');
  const masterLeds = Array.from(document.querySelectorAll('#master-led-meter .led'));
  const freq = new Uint8Array(128);
  const time = new Uint8Array(128);

  const frame = () => {
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);

    if (engine.analyser && engine.isPlaying) {
      engine.analyser.getByteFrequencyData(freq);
      engine.analyser.getByteTimeDomainData(time);

      let peak = 0;
      for (let i = 0; i < time.length; i++) {
        const a = Math.abs(time[i] - 128) / 128;
        if (a > peak) peak = a;
      }
      const lit = Math.min(masterLeds.length, Math.round(peak * masterLeds.length * 1.6));
      masterLeds.forEach((l, i) => l.classList.toggle('on', i < lit));

      const accent = getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#e85d3f';
      const accent2 = getComputedStyle(document.documentElement).getPropertyValue('--accent-2').trim() || '#f59e0b';

      if (state.vizMode === 'spectrum') {
        const bars = 28;
        const bw = w / bars;
        for (let i = 0; i < bars; i++) {
          const val = freq[i * 2] / 255;
          const bh = Math.max(2, val * (h - 4));
          ctx.fillStyle = val > 0.72 ? accent2 : accent;
          ctx.fillRect(i * bw + 1, h - bh - 2, bw - 2, bh);
        }
      } else if (state.vizMode === 'wave') {
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < time.length; i++) {
          const x = (i / (time.length - 1)) * w;
          const y = (time[i] / 255) * h;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      } else if (state.vizMode === 'pulse') {
        const r = Math.max(3, peak * 14);
        ctx.strokeStyle = accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = accent2;
        ctx.beginPath();
        ctx.arc(w / 2, h / 2, r * 1.7, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else {
      masterLeds.forEach(l => l.classList.remove('on'));
      if (state.vizMode !== 'off') {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(4, h / 2 - 0.5, w - 8, 1);
      }
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// --- STYLE WHEEL ---
const WHEEL_PACKS = GENRE_PACKS.filter(p => !p.pureMic);

function drawWheel(angle = 0) {
  const cv = $('wheel-canvas');
  const ctx = cv.getContext('2d');
  const w = cv.width, h = cv.height, cx = w / 2, cy = h / 2, r = w / 2 - 5;
  const n = WHEEL_PACKS.length;
  const slice = (Math.PI * 2) / n;
  const colors = ['#e85d3f', '#f59e0b', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#ef4444'];

  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const a0 = angle + i * slice - Math.PI / 2;
    const a1 = a0 + slice;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a0, a1);
    ctx.closePath();
    ctx.fillStyle = colors[i % colors.length];
    ctx.fill();
    ctx.strokeStyle = '#0b0d12';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a0 + slice / 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#fff';
    ctx.font = '700 11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(WHEEL_PACKS[i].name.split(' ')[0], r - 12, 4);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, 20, 0, Math.PI * 2);
  ctx.fillStyle = '#131620';
  ctx.fill();
  ctx.strokeStyle = '#e85d3f';
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function loadPack(packId) {
  const pack = GENRE_PACKS.find(p => p.id === packId) || GENRE_PACKS[1];
  state.packId = pack.id;
  state.bpm = pack.bpm;
  state.keyId = pack.keyId;
  state.swing = pack.swing;
  state.pads = buildPadsForPack(pack.id);
  state.layerMode = !!pack.pureMic;
  state.selectedPartIdx = 0;
  state.arrangement = buildDefaultArrangement(state.pads, !!pack.pureMic);
  applyVocalStyle(pack.vocalStyle || 'natural', false);
  renderAll();
  persist();
  setStatus('Loaded pack: ' + pack.name);
}

function spinWheel() {
  if (wheelSpinning) return;
  wheelSpinning = true;
  $('btn-spin-wheel').disabled = true;

  const idx = Math.floor(Math.random() * WHEEL_PACKS.length);
  const slice = (Math.PI * 2) / WHEEL_PACKS.length;
  const targetOffset = (Math.PI * 2) - (idx + 0.5) * slice;
  const start = wheelAngle % (Math.PI * 2);
  const end = 4 * Math.PI * 2 + targetOffset;
  const t0 = performance.now();

  const anim = (now) => {
    const p = Math.min(1, (now - t0) / 1000);
    wheelAngle = start + (end - start) * (1 - Math.pow(1 - p, 3));
    drawWheel(wheelAngle);
    if (p < 1) requestAnimationFrame(anim);
    else {
      wheelSpinning = false;
      $('btn-spin-wheel').disabled = false;
      const pk = WHEEL_PACKS[idx];
      loadPack(pk.id);
      $('wheel-result').textContent = pk.name + ' — ' + pk.bpm + ' BPM · ' + getKeyById(pk.keyId).name;
      showToast('Loaded pack: ' + pk.name);
    }
  };
  requestAnimationFrame(anim);
}

function applyVocalStyle(styleId, preview = false) {
  const preset = VOCAL_STYLES.find(v => v.id === styleId) || VOCAL_STYLES[0];
  state.vocal = {
    style: preset.id,
    pitch: preset.pitch,
    echo: preset.echo,
    reverb: preset.reverb,
    fx: preset.fx,
  };
  const pad = getPadById(state.selectedVoicePadId);
  if (pad) pad.vocalStyle = preset.id;
  renderVoiceStudio();
  renderFxUI();
  persist();
  if (preview && pad && engine.padBuffers[pad.id] && !engine.isPlaying) {
    engine.previewPadVoice(pad, state);
  }
}

async function handleExport(mode = 'auto') {
  const btn = $('btn-export');
  btn.disabled = true;
  setStatus('Rendering WAV...');
  try {
    const res = await exportSongWav(state, engine.padBuffers, mode);
    const hdrBuf = await res.blob.slice(0, 12).arrayBuffer();
    const hdr = new TextDecoder().decode(new Uint8Array(hdrBuf));
    lastExport = { size: res.size, duration: res.duration, filename: res.filename, header: hdr };

    const url = URL.createObjectURL(res.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    setStatus('Exported ' + res.filename);
    showToast('Downloaded ' + res.filename + ' (' + Math.round(res.size / 1024) + ' KB)');
    return lastExport;
  } catch (err) {
    setStatus('Export failed');
    showToast('Export error: ' + err.message);
    return null;
  } finally {
    btn.disabled = false;
  }
}

// --- WIRE ALL EVENTS ---
function bindEvents() {
  const unlock = () => engine.ensureContext();
  window.addEventListener('pointerdown', unlock, { once: true, passive: true });

  // Populate static selects
  $('key-select').innerHTML = KEYS.map(k => '<option value="' + k.id + '">' + k.name + '</option>').join('');
  $('pack-select').innerHTML = GENRE_PACKS.map(p => '<option value="' + p.id + '">' + p.name + '</option>').join('');

  // Tabs
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('.nav-tab').forEach(t => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.dataset.view === target));
      if (target === 'pads') renderPadMatrix();
      if (target === 'voice') renderVoiceStudio();
    });
  });

  // Transport
  $('btn-play').addEventListener('click', () => engine.isPlaying ? stopAll() : startPlay());
  $('btn-stop').addEventListener('click', stopAll);
  $('btn-rec-top').addEventListener('click', () => startOrStopRecording());
  $('btn-rec-main').addEventListener('click', () => startOrStopRecording());

  $('btn-mode-loop').addEventListener('click', () => { state.playMode = 'loop'; renderTransport(); persist(); });
  $('btn-mode-song').addEventListener('click', () => { state.playMode = 'song'; renderTransport(); persist(); });

  $('btn-bpm-down').addEventListener('click', () => { state.bpm = Math.max(60, state.bpm - 2); renderTransport(); persist(); });
  $('btn-bpm-up').addEventListener('click', () => { state.bpm = Math.min(180, state.bpm + 2); renderTransport(); persist(); });
  $('key-select').addEventListener('change', (e) => { state.keyId = e.target.value; persist(); });
  $('pack-select').addEventListener('change', (e) => { loadPack(e.target.value); });
  $('song-title').addEventListener('input', (e) => { state.title = e.target.value; persist(); });
  $('btn-metro').addEventListener('click', () => { state.metronome = !state.metronome; renderTransport(); persist(); });

  $('btn-pure-mic').addEventListener('click', () => {
    loadPack('real_mic');
    showToast('Pure Mic Mode active — zero artificial synth sounds. Tap any pad mic icon to record!');
  });

  // Pad Toolbar
  $('btn-edit-mode').addEventListener('click', () => { editMode = !editMode; renderTransport(); renderPadMatrix(); });
  $('btn-layer-mode').addEventListener('click', () => { state.layerMode = !state.layerMode; renderTransport(); persist(); });
  $('btn-finger-mode').addEventListener('click', () => { state.fingerMode = !state.fingerMode; renderTransport(); persist(); });
  $('btn-stop-all-pads').addEventListener('click', () => {
    state.pads.forEach(p => { p.active = false; });
    renderPadMatrix();
    persist();
  });

  // Pad Grid clicks
  $('pad-grid').addEventListener('click', (e) => {
    const recBtn = e.target.closest('[data-pad-rec]');
    if (recBtn) {
      e.stopPropagation();
      startOrStopRecording(recBtn.dataset.padRec);
      return;
    }
    const editBtn = e.target.closest('[data-pad-edit]');
    if (editBtn) {
      e.stopPropagation();
      openPadCustomizer(editBtn.dataset.padEdit);
      return;
    }
    const padEl = e.target.closest('.pad');
    if (padEl) togglePad(padEl.dataset.pad);
  });

  $('scene-buttons').addEventListener('click', (e) => {
    const b = e.target.closest('[data-scene]');
    if (b) launchScene(Number(b.dataset.scene));
  });

  // Song Arrangement Events
  $('btn-add-part').addEventListener('click', () => {
    const activeIds = state.pads.filter(p => p.active).map(p => p.id);
    state.arrangement.push({
      id: 'part_' + Date.now(),
      name: 'Pattern ' + (state.arrangement.length + 1),
      bars: 8,
      padIds: activeIds,
      lyrics: '',
    });
    renderArrangement();
    renderPatternChain();
    renderLyricsStudio();
    persist();
  });

  $('btn-play-full-song').addEventListener('click', () => {
    state.playMode = 'song';
    renderTransport();
    startPlay();
  });

  $('arrange-list').addEventListener('input', (e) => {
    const nameIn = e.target.closest('[data-part-name]');
    if (nameIn) {
      state.arrangement[Number(nameIn.dataset.partName)].name = nameIn.value;
      persist();
    }
  });

  $('arrange-list').addEventListener('change', (e) => {
    const barSel = e.target.closest('[data-part-bars]');
    if (barSel) {
      state.arrangement[Number(barSel.dataset.partBars)].bars = Number(barSel.value);
      renderArrangement();
      persist();
    }
  });

  $('arrange-list').addEventListener('click', (e) => {
    const launchBtn = e.target.closest('[data-part-launch]');
    if (launchBtn) {
      const part = state.arrangement[Number(launchBtn.dataset.partLaunch)];
      const set = new Set(part.padIds || []);
      state.pads.forEach(p => { p.active = set.has(p.id); });
      renderPadMatrix();
      if (!engine.isPlaying) startPlay();
      showToast('Launched part: ' + part.name);
      return;
    }
    const capBtn = e.target.closest('[data-part-capture]');
    if (capBtn) {
      const idx = Number(capBtn.dataset.partCapture);
      state.arrangement[idx].padIds = state.pads.filter(p => p.active).map(p => p.id);
      renderArrangement();
      persist();
      showToast('Captured active pads into ' + state.arrangement[idx].name);
      return;
    }
    const dupBtn = e.target.closest('[data-part-dup]');
    if (dupBtn) {
      const idx = Number(dupBtn.dataset.partDup);
      const copy = JSON.parse(JSON.stringify(state.arrangement[idx]));
      copy.id = 'part_' + Date.now();
      copy.name = copy.name + ' (Copy)';
      state.arrangement.splice(idx + 1, 0, copy);
      renderArrangement();
      persist();
      return;
    }
    const delBtn = e.target.closest('[data-part-del]');
    if (delBtn && state.arrangement.length > 1) {
      state.arrangement.splice(Number(delBtn.dataset.partDel), 1);
      renderArrangement();
      persist();
    }
  });

  // Live DJ XY FX Pad
  $('fx-mode-pills').addEventListener('click', (e) => {
    const b = e.target.closest('[data-fxmode]');
    if (!b) return;
    state.fx.mode = b.dataset.fxmode;
    if (state.fx.engaged) engine.setDjFx(state.fx.mode, state.fx.x, state.fx.y, true);
    renderFxUI();
    persist();
  });

  $('btn-fx-hold').addEventListener('click', () => {
    state.fx.hold = !state.fx.hold;
    renderFxUI();
    persist();
  });

  $('btn-fx-reset').addEventListener('click', () => {
    state.fx.engaged = false;
    state.fx.hold = false;
    state.fx.x = 0.5;
    state.fx.y = 0.5;
    engine.setDjFx(state.fx.mode, 0.5, 0.5, false);
    renderFxUI();
    persist();
  });

  const xyPad = $('xy-pad');
  let xyDragging = false;
  const updateXY = (clientX, clientY) => {
    const rect = xyPad.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / Math.max(1, rect.height)));
    state.fx.x = x;
    state.fx.y = y;
    state.fx.engaged = true;
    engine.ensureContext();
    engine.setDjFx(state.fx.mode, x, y, true);
    renderFxUI();
  };
  xyPad.addEventListener('pointerdown', (e) => { xyDragging = true; xyPad.setPointerCapture?.(e.pointerId); updateXY(e.clientX, e.clientY); });
  xyPad.addEventListener('pointermove', (e) => { if (xyDragging) updateXY(e.clientX, e.clientY); });
  const endXY = () => {
    if (!xyDragging) return;
    xyDragging = false;
    if (!state.fx.hold) {
      state.fx.engaged = false;
      engine.setDjFx(state.fx.mode, state.fx.x, state.fx.y, false);
      renderFxUI();
    }
  };
  xyPad.addEventListener('pointerup', endXY);
  xyPad.addEventListener('pointercancel', endXY);

  // Voice Studio & Quick Vocal Switchers
  const handleVStyleClick = (e) => {
    const b = e.target.closest('[data-vstyle]');
    if (b) applyVocalStyle(b.dataset.vstyle, true);
  };
  $('vocal-styles-grid').addEventListener('click', handleVStyleClick);
  $('fx-quick-vocal').addEventListener('click', handleVStyleClick);

  $('voice-pad-select').addEventListener('change', (e) => {
    state.selectedVoicePadId = e.target.value;
    renderVoiceStudio();
    persist();
  });

  $('btn-sample-voice').addEventListener('click', () => {
    const pad = getPadById(state.selectedVoicePadId) || state.pads[4];
    pad.mode = 'voice';
    pad.active = true;
    const buf = engine.loadSampleVoiceIntoPad(pad.id, state.keyId, state.bpm);
    const pcm = engine.getPadPcm(pad.id);
    if (pcm) savePadVocalPcm(pad.id, pcm.samples, pcm.sampleRate);
    engine.previewPadVoice(pad, state);
    renderPadMatrix();
    renderVoiceStudio();
    persist();
    showToast('Loaded test vocal (' + buf.duration.toFixed(1) + 's) onto ' + pad.name);
  });

  $('btn-preview-voice').addEventListener('click', () => {
    const pad = getPadById(state.selectedVoicePadId);
    if (pad) engine.previewPadVoice(pad, state);
  });

  $('btn-clear-voice').addEventListener('click', () => {
    const pad = getPadById(state.selectedVoicePadId);
    if (!pad) return;
    engine.clearPadBuffer(pad.id);
    savePadVocalPcm(pad.id, null, 44100);
    renderPadMatrix();
    renderVoiceStudio();
    showToast('Cleared audio from ' + pad.name);
  });

  $('input-audio-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const pad = getPadById(state.selectedVoicePadId) || state.pads[4];
    try {
      const buf = await engine.decodeAudioFileToPad(pad.id, file);
      pad.mode = 'voice';
      pad.active = true;
      const pcm = engine.getPadPcm(pad.id);
      if (pcm) savePadVocalPcm(pad.id, pcm.samples, pcm.sampleRate);
      renderPadMatrix();
      renderVoiceStudio();
      persist();
      showToast('Imported ' + file.name + ' (' + buf.duration.toFixed(1) + 's) onto ' + pad.name);
    } catch (err) {
      showToast('Could not decode audio file');
    }
    e.target.value = '';
  });

  $('voice-loop-bars').addEventListener('change', (e) => {
    const pad = getPadById(state.selectedVoicePadId);
    if (pad) { pad.loopBars = Number(e.target.value); persist(); }
  });

  $('slider-mic-gain').addEventListener('input', (e) => {
    state.mic.inputGain = Number(e.target.value);
    engine.updateLiveMicGain(state.mic.inputGain);
    renderVoiceStudio();
    persist();
  });
  $('slider-mic-lat').addEventListener('input', (e) => {
    state.mic.latencyMs = Number(e.target.value);
    renderVoiceStudio();
    persist();
  });

  $('chk-countin').addEventListener('change', (e) => { state.mic.countIn = e.target.checked; persist(); });
  $('chk-silent-count').addEventListener('change', (e) => { state.mic.silentCountIn = e.target.checked; persist(); });
  $('chk-rec-beat').addEventListener('change', (e) => { state.mic.recordWithBeat = e.target.checked; persist(); });
  $('chk-hpf85').addEventListener('change', (e) => { state.mic.hpf85 = e.target.checked; persist(); });
  $('chk-autonorm').addEventListener('change', (e) => { state.mic.autoNormalize = e.target.checked; persist(); });
  $('chk-noise-filter').addEventListener('change', (e) => { state.mic.noiseFilter = e.target.checked; persist(); });

  const bindDsp = (id, key) => {
    $(id).addEventListener('input', (e) => {
      state.vocal[key] = Number(e.target.value);
      renderVoiceStudio();
      persist();
    });
  };
  bindDsp('slider-pitch', 'pitch');
  bindDsp('slider-echo', 'echo');
  bindDsp('slider-reverb', 'reverb');
  bindDsp('slider-fx', 'fx');

  // Customize Tab
  $('theme-grid').addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme]');
    if (!b) return;
    applyTheme(b.dataset.theme);
    persist();
  });
  $('grid-size-pills').addEventListener('click', (e) => {
    const b = e.target.closest('[data-gsize]');
    if (!b) return;
    state.gridSize = b.dataset.gsize;
    renderCustomize();
    renderPadMatrix();
    persist();
  });
  $('viz-style-pills').addEventListener('click', (e) => {
    const b = e.target.closest('[data-vmode]');
    if (!b) return;
    state.vizMode = b.dataset.vmode;
    renderCustomize();
    persist();
  });
  $('slider-swing').addEventListener('input', (e) => {
    state.swing = Number(e.target.value);
    renderCustomize();
    persist();
  });

  $('btn-save-set').addEventListener('click', () => {
    const name = $('input-set-name').value.trim() || state.title || 'My Set';
    saveNamedSet(name, state);
    $('input-set-name').value = '';
    renderCustomize();
    showToast('Saved set: ' + name);
  });

  $('saved-sets-list').addEventListener('click', (e) => {
    const loadBtn = e.target.closest('[data-load-set]');
    if (loadBtn) {
      const found = listSavedSets().find(s => s.id === loadBtn.dataset.loadSet);
      if (found && found.state) {
        state = JSON.parse(JSON.stringify(found.state));
        renderAll();
        persist();
        showToast('Loaded set: ' + found.name);
      }
      return;
    }
    const delBtn = e.target.closest('[data-del-set]');
    if (delBtn) {
      deleteNamedSet(delBtn.dataset.delSet);
      renderCustomize();
    }
  });

  $('btn-reset-pack').addEventListener('click', () => {
    loadPack(state.packId);
    showToast('Reset pads to pack defaults');
  });

  // Pad Customizer Modal Events
  const closePadModal = () => $('pad-modal').classList.add('hidden');
  $('btn-close-pad-modal').addEventListener('click', closePadModal);
  $('pad-modal-backdrop').addEventListener('click', closePadModal);

  $('pe-name').addEventListener('input', (e) => {
    const p = getPadById(editingPadId);
    if (p) { p.name = e.target.value; renderPadMatrix(); persist(); }
  });
  $('pe-mode').addEventListener('change', (e) => {
    const p = getPadById(editingPadId);
    if (p) { p.mode = e.target.value; openPadCustomizer(p.id); renderPadMatrix(); persist(); }
  });
  $('pe-timbre').addEventListener('change', (e) => {
    const p = getPadById(editingPadId);
    if (p) { p.timbre = e.target.value; persist(); }
  });
  $('pe-colors').addEventListener('click', (e) => {
    const sw = e.target.closest('[data-pcolor]');
    const p = getPadById(editingPadId);
    if (sw && p) {
      p.color = sw.dataset.pcolor;
      $('pe-colors').querySelectorAll('.swatch').forEach(s => s.classList.toggle('active', s === sw));
      renderPadMatrix();
      persist();
    }
  });
  $('pe-vol').addEventListener('input', (e) => {
    const p = getPadById(editingPadId);
    if (p) { p.volume = Number(e.target.value); $('pe-val-vol').textContent = Math.round(p.volume * 100) + '%'; persist(); }
  });
  $('pe-pitch').addEventListener('input', (e) => {
    const p = getPadById(editingPadId);
    if (p) { p.pitch = Number(e.target.value); $('pe-val-pitch').textContent = p.pitch.toFixed(2) + 'x'; persist(); }
  });
  $('pe-tstart').addEventListener('input', (e) => {
    const p = getPadById(editingPadId);
    if (p) { p.trimStart = Math.min(Number(e.target.value), (p.trimEnd ?? 1) - 0.05); $('pe-val-tstart').textContent = Math.round(p.trimStart * 100) + '%'; renderPadMatrix(); persist(); }
  });
  $('pe-tend').addEventListener('input', (e) => {
    const p = getPadById(editingPadId);
    if (p) { p.trimEnd = Math.max(Number(e.target.value), (p.trimStart || 0) + 0.05); $('pe-val-tend').textContent = Math.round(p.trimEnd * 100) + '%'; renderPadMatrix(); persist(); }
  });
  $('pe-loop-bars').addEventListener('change', (e) => {
    const p = getPadById(editingPadId);
    if (p) { p.loopBars = Number(e.target.value); persist(); }
  });
  $('pe-vstyle').addEventListener('change', (e) => {
    const p = getPadById(editingPadId);
    if (p) { p.vocalStyle = e.target.value; persist(); }
  });
  $('pe-btn-rec').addEventListener('click', () => {
    const id = editingPadId;
    closePadModal();
    startOrStopRecording(id);
  });
  $('pe-btn-sample').addEventListener('click', () => {
    const p = getPadById(editingPadId);
    if (!p) return;
    p.mode = 'voice';
    p.active = true;
    engine.loadSampleVoiceIntoPad(p.id, state.keyId, state.bpm);
    const pcm = engine.getPadPcm(p.id);
    if (pcm) savePadVocalPcm(p.id, pcm.samples, pcm.sampleRate);
    renderPadMatrix();
    renderVoiceStudio();
    persist();
    showToast('Loaded test vocal onto ' + p.name);
  });
  $('pe-btn-clear').addEventListener('click', () => {
    const p = getPadById(editingPadId);
    if (!p) return;
    engine.clearPadBuffer(p.id);
    savePadVocalPcm(p.id, null, 44100);
    renderPadMatrix();
    renderVoiceStudio();
  });

  $('pe-pattern-editor').addEventListener('click', (e) => {
    const p = getPadById(editingPadId);
    if (!p) return;
    const dCell = e.target.closest('[data-dr]');
    if (dCell) {
      const r = Number(dCell.dataset.dr), c = Number(dCell.dataset.dc);
      p.drumGrid[r][c] = p.drumGrid[r][c] ? 0 : 1;
      dCell.classList.toggle('on', !!p.drumGrid[r][c]);
      renderPadMatrix();
      persist();
      return;
    }
    const cPat = e.target.closest('[data-cpat]');
    if (cPat) {
      p.chordPattern = cPat.dataset.cpat;
      renderPadPatternEditor(p);
      renderPadMatrix();
      persist();
      return;
    }
    const nCell = e.target.closest('[data-ndeg]');
    if (nCell) {
      const deg = Number(nCell.dataset.ndeg), c = Number(nCell.dataset.nc);
      p.notes[c] = p.notes[c] === deg ? -1 : deg;
      renderPadPatternEditor(p);
      renderPadMatrix();
      persist();
    }
  });

  // Style Wheel Modal
  const closeWheel = () => $('wheel-modal').classList.add('hidden');
  $('btn-open-wheel').addEventListener('click', () => {
    $('topic-slip').textContent = state.title || 'Neon Dreams';
    $('wheel-modal').classList.remove('hidden');
    drawWheel(wheelAngle);
  });
  $('btn-close-wheel').addEventListener('click', closeWheel);
  $('wheel-backdrop').addEventListener('click', closeWheel);
  $('btn-wheel-done').addEventListener('click', closeWheel);
  $('btn-spin-wheel').addEventListener('click', spinWheel);
  $('btn-pull-topic').addEventListener('click', () => {
    const others = TOPIC_JAR.filter(t => t !== state.title);
    state.title = others[Math.floor(Math.random() * others.length)] || TOPIC_JAR[0];
    $('topic-slip').textContent = state.title;
    $('song-title').value = state.title;
    persist();
  });

  // Pattern Chain Strip Events
  $('pattern-chain-chips').addEventListener('click', (e) => {
    const chip = e.target.closest('[data-chain-idx]');
    if (chip) selectPattern(Number(chip.dataset.chainIdx));
  });

  $('btn-chain-add').addEventListener('click', () => {
    const activeIds = state.pads.filter(p => p.active).map(p => p.id);
    const nextNum = state.arrangement.length + 1;
    state.arrangement.push({
      id: 'part_' + Date.now(),
      name: 'Pattern ' + nextNum,
      bars: 4,
      padIds: activeIds,
      lyrics: '',
    });
    state.selectedPartIdx = state.arrangement.length - 1;
    renderPatternChain();
    renderArrangement();
    renderLyricsStudio();
    persist();
    showToast('Added Pattern ' + nextNum + ' to chain');
  });

  $('btn-chain-play').addEventListener('click', () => {
    state.playMode = 'song';
    renderTransport();
    startPlay();
  });

  // Lyrics Studio Events
  $('lyrics-part-tabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-lyrics-idx]');
    if (b) selectPattern(Number(b.dataset.lyricsIdx));
  });

  $('lyrics-textarea').addEventListener('input', (e) => {
    const idx = Math.max(0, Math.min(state.arrangement.length - 1, state.selectedPartIdx || 0));
    if (state.arrangement[idx]) {
      state.arrangement[idx].lyrics = e.target.value;
      persist();
    }
  });

  $('btn-rec-full-lyrics').addEventListener('click', () => startOrStopRecording(null, true));
  $('btn-solo-full-lyrics').addEventListener('click', () => {
    if (!engine.padBuffers['__full_song_vocal__']) return;
    const dummyPad = { id: '__full_song_vocal__', volume: 0.96, pitch: 1.0, trimStart: 0, trimEnd: 1, vocalStyle: state.vocal.style };
    engine.previewPadVoice(dummyPad, state);
  });
  $('btn-clear-full-lyrics').addEventListener('click', () => {
    engine.clearPadBuffer('__full_song_vocal__');
    savePadVocalPcm('__full_song_vocal__', null, 44100);
    renderLyricsStudio();
    showToast('Cleared full-song lyrics track');
  });

  // Grok Producer Bot Events
  $('btn-prod-analyze').addEventListener('click', () => runProducerTouch('full'));
  document.querySelectorAll('[data-prod-touch]').forEach(btn => {
    btn.addEventListener('click', () => runProducerTouch(btn.dataset.prodTouch));
  });

  $('btn-prod-ab').addEventListener('click', () => {
    if (!state.mastering?.enabled) return;
    state.mastering.bypass = !state.mastering.bypass;
    renderProducerUI();
    persist();
    showToast(state.mastering.bypass ? 'Listening: Original (Before)' : 'Listening: Mastered (After)');
  });

  $('btn-prod-undo').addEventListener('click', () => {
    if (producerUndoSnap) {
      for (const pv of producerUndoSnap.padVolumes) {
        const p = getPadById(pv.id);
        if (p) p.volume = pv.volume;
      }
      state.vocal = { ...producerUndoSnap.vocal };
      state.mic.hpf85 = producerUndoSnap.hpf85;
      producerUndoSnap = null;
    }
    state.mastering = { enabled: false, bypass: false, lowDb: 0, midDb: 0, highDb: 0, compThresh: -10, compRatio: 3.5, warmth: 1.15 };
    renderProducerUI();
    renderVoiceStudio();
    persist();
    pushProducerMessage('Restored your original mix levels and bypassed mastering EQ.');
    showToast('Restored original mix');
  });

  // Exports
  $('btn-export').addEventListener('click', () => handleExport('auto'));
  $('btn-export-full').addEventListener('click', () => handleExport('full'));
  $('btn-export-loop').addEventListener('click', () => handleExport('loop'));
}

async function boot() {
  injectIcons();
  bindEvents();
  renderAll();
  drawWheel(0);
  startVisualizerLoop();

  const savedVocals = await loadAllPadVocals();
  let restoredCount = 0;
  for (const [padId, rec] of Object.entries(savedVocals)) {
    if (rec && rec.samples && rec.samples.length > 0) {
      engine.setPadPcm(padId, rec.samples, rec.sampleRate);
      restoredCount++;
    }
  }
  if (restoredCount > 0) {
    renderPadMatrix();
    renderVoiceStudio();
    renderLyricsStudio();
    setStatus('Restored ' + restoredCount + ' recorded track(s)');
  }

  window.SongStudio = {
    get state() { return state; },
    get engine() { return engine; },
    get lastExport() { return lastExport; },
    exportWav: handleExport,
  };
}

boot();
