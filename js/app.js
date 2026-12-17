import {
  KEYS,
  getKeyById,
  midiToName,
  DRUM_PRESETS,
  DRUM_NAMES,
  PIANO_PATTERNS,
  STRINGS_PATTERNS,
  ACOUSTIC_PATTERNS,
  STYLE_WHEEL,
  TOPIC_JAR,
  VOCAL_STYLES,
  cloneGrid,
} from './music.js';
import { StudioEngine, getAudibleTracks, exportSongWav } from './audio.js';
import { saveState, loadState, saveVocalPcm, loadVocalPcm } from './storage.js';

const engine = new StudioEngine();

function makeDefaultState() {
  return {
    title: 'Neon Dreams',
    styleId: 'pop',
    bpm: 120,
    keyId: 'C_maj',
    loop: true,
    metronome: false,
    countIn: true,
    recordWithBeat: true,
    drums: cloneGrid(DRUM_PRESETS.pop.grid),
    pianoPattern: 'bouncy',
    stringsPattern: 'swell',
    acousticPattern: 'strum',
    tracks: {
      drums: { volume: 0.85, muted: false, solo: false },
      piano: { volume: 0.78, muted: false, solo: false },
      strings: { volume: 0.65, muted: false, solo: false },
      acoustic: { volume: 0.72, muted: false, solo: false },
      voice: { volume: 0.95, muted: false, solo: false },
    },
    vocal: {
      style: 'studio',
      pitch: 1.0,
      echo: 0.1,
      reverb: 0.22,
      fx: 0.0,
    },
    voiceOffset: 0.0,
  };
}

let state = makeDefaultState();
const saved = loadState();
if (saved) {
  state = {
    ...state,
    ...saved,
    tracks: { ...state.tracks, ...(saved.tracks || {}) },
    vocal: { ...state.vocal, ...(saved.vocal || {}) },
  };
  if (!Array.isArray(state.drums) || state.drums.length !== 4) {
    state.drums = cloneGrid(DRUM_PRESETS.pop.grid);
  }
}

const $ = (id) => document.getElementById(id);
const btnPlay = $('btn-play');
const btnStop = $('btn-stop');
const btnRecTop = $('btn-rec-top');
const btnRecMain = $('btn-record-main');
const btnSampleVoice = $('btn-sample-voice');
const btnPreviewVoice = $('btn-preview-voice');
const btnClearVoice = $('btn-clear-voice');
const btnBpmDown = $('btn-bpm-down');
const btnBpmUp = $('btn-bpm-up');
const bpmValEl = $('bpm-val');
const keySelect = $('key-select');
const btnLoop = $('btn-loop');
const btnMetro = $('btn-metro');
const btnOpenWheel = $('btn-open-wheel');
const btnExport = $('btn-export');
const songTitleInput = $('song-title');
const styleBadge = $('style-badge');
const statusPill = $('status-pill');
const playhead = $('playhead');

const voiceEmptyHint = $('voice-empty-hint');
const voiceClipBox = $('voice-clip-box');
const voiceClipLabel = $('voice-clip-label');
const voiceClipDur = $('voice-clip-dur');
const voiceWaveCanvas = $('voice-wave-canvas');

const chkCountIn = $('chk-countin');
const chkRecBeat = $('chk-rec-beat');
const micMeterFill = $('mic-meter-fill');
const sliderOffset = $('slider-offset');
const valOffset = $('val-offset');

const sliderPitch = $('slider-pitch');
const sliderEcho = $('slider-echo');
const sliderReverb = $('slider-reverb');
const sliderFx = $('slider-fx');
const valPitch = $('val-pitch');
const valEcho = $('val-echo');
const valReverb = $('val-reverb');
const valFx = $('val-fx');

const wheelModal = $('wheel-modal');
const wheelCanvas = $('wheel-canvas');
const btnSpinWheel = $('btn-spin-wheel');
const wheelResult = $('wheel-result');
const topicSlip = $('topic-slip');
const btnPullTopic = $('btn-pull-topic');
const countInOverlay = $('countin-overlay');
const countInNum = $('countin-num');
const toastEl = $('toast');

let toastTimer = null;
let recAnimId = null;
let recAnalyser = null;
let wheelAngle = 0;
let wheelSpinning = false;
let lastExport = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.remove('hidden');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add('hidden'), 2800);
}

function setStatus(text) {
  statusPill.textContent = text;
}

function persist() {
  saveState(state);
}

function unlockAudioOnce() {
  engine.ensureContext();
}
window.addEventListener('pointerdown', unlockAudioOnce, { once: true, passive: true });
window.addEventListener('keydown', unlockAudioOnce, { once: true, passive: true });

function initControls() {
  keySelect.innerHTML = KEYS.map(k => '<option value="' + k.id + '">' + k.name + '</option>').join('');
  keySelect.value = state.keyId;

  const drumPresetsEl = $('drum-presets');
  drumPresetsEl.innerHTML = Object.entries(DRUM_PRESETS)
    .map(([id, p]) => '<button class="preset-pill" data-dpreset="' + id + '">' + p.name + '</button>')
    .join('');

  drumPresetsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-dpreset]');
    if (!btn) return;
    const preset = DRUM_PRESETS[btn.dataset.dpreset];
    if (!preset) return;
    state.drums = cloneGrid(preset.grid);
    renderDrumGrid();
    renderTimelineLanes();
    persist();
    showToast('Beat loaded: ' + preset.name);
  });

  const vGrid = $('vocal-styles-grid');
  vGrid.innerHTML = VOCAL_STYLES.map(v =>
    '<button class="vstyle-btn" data-vstyle="' + v.id + '">' +
      '<div class="vstyle-top"><span>' + v.icon + '</span><span>' + v.name + '</span></div>' +
      '<div class="vstyle-desc">' + v.desc + '</div>' +
    '</button>'
  ).join('');

  vGrid.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-vstyle]');
    if (!btn) return;
    applyVocalStyle(btn.dataset.vstyle, true);
  });

  renderPatternGroup('piano-patterns', PIANO_PATTERNS, () => state.pianoPattern, (id) => {
    state.pianoPattern = id;
    renderAll();
    persist();
  });
  renderPatternGroup('strings-patterns', STRINGS_PATTERNS, () => state.stringsPattern, (id) => {
    state.stringsPattern = id;
    renderAll();
    persist();
  });
  renderPatternGroup('acoustic-patterns', ACOUSTIC_PATTERNS, () => state.acousticPattern, (id) => {
    state.acousticPattern = id;
    renderAll();
    persist();
  });
}

function renderPatternGroup(containerId, list, getActive, onPick) {
  const el = $(containerId);
  el.innerHTML = list.map(p => '<button class="pat-btn" data-pat="' + p.id + '">' + p.name + '</button>').join('');
  el.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-pat]');
    if (!btn) return;
    onPick(btn.dataset.pat);
  });
  el._update = () => {
    const cur = getActive();
    el.querySelectorAll('.pat-btn').forEach(b => b.classList.toggle('active', b.dataset.pat === cur));
  };
}

function applyVocalStyle(styleId, previewIfLoaded = false) {
  const preset = VOCAL_STYLES.find(v => v.id === styleId) || VOCAL_STYLES[0];
  state.vocal = {
    style: preset.id,
    pitch: preset.pitch,
    echo: preset.echo,
    reverb: preset.reverb,
    fx: preset.fx,
  };
  renderVocalUI();
  renderVoiceWaveform();
  persist();
  if (previewIfLoaded && engine.voiceBuffer && !engine.isPlaying) {
    engine.previewVoice(state);
    setStatus('Voice style: ' + preset.name);
  }
}

function renderTransport() {
  bpmValEl.textContent = String(state.bpm);
  keySelect.value = state.keyId;
  songTitleInput.value = state.title;
  btnLoop.classList.toggle('active', state.loop);
  btnMetro.classList.toggle('active', state.metronome);
  chkCountIn.checked = state.countIn;
  chkRecBeat.checked = state.recordWithBeat;

  const st = STYLE_WHEEL.find(s => s.id === state.styleId) || STYLE_WHEEL[1];
  styleBadge.textContent = st.emoji + ' ' + st.name;
}

function renderTrackControls() {
  const audible = getAudibleTracks(state.tracks);
  for (const [id, t] of Object.entries(state.tracks)) {
    const row = document.querySelector('.track-row[data-track="' + id + '"]');
    if (!row) continue;
    row.classList.toggle('dimmed', !audible[id]);
    row.querySelector('.t-mute').classList.toggle('active', t.muted);
    row.querySelector('.t-solo').classList.toggle('active', t.solo);
    row.querySelector('.vol-slider').value = String(t.volume);
  }
}

function renderTimelineLanes() {
  const key = getKeyById(state.keyId);
  const chordLabels = key.chords.map(c => midiToName(key.root + c[0]).replace(/\d+$/, '') + (key.minor ? 'm' : ''));

  const drumHits = state.drums.reduce((sum, r) => sum + r.filter(Boolean).length, 0);
  $('lane-drums').innerHTML = [0, 1, 2, 3].map(bar => {
    if (drumHits === 0) return '<div class="clip-block clip-drums" style="opacity:0.25">Empty</div>';
    const bars = Array.from({ length: 8 }, (_, i) => {
      const h = (state.drums[0][i * 2] ? 100 : state.drums[1][i * 2] ? 80 : state.drums[2][i * 2] ? 45 : 15);
      return '<i style="height:' + h + '%"></i>';
    }).join('');
    return '<div class="clip-block clip-drums"><span>Beat Bar ' + (bar + 1) + '</span><div class="clip-bars">' + bars + '</div></div>';
  }).join('');

  $('lane-piano').innerHTML = [0, 1, 2, 3].map(bar => {
    if (state.pianoPattern === 'off') return '<div class="clip-block clip-piano" style="opacity:0.2">Off</div>';
    return '<div class="clip-block clip-piano"><span>Piano · ' + chordLabels[bar] + '</span><div class="clip-bars"><i style="height:85%"></i><i style="height:55%"></i><i style="height:90%"></i><i style="height:60%"></i></div></div>';
  }).join('');

  $('lane-strings').innerHTML = [0, 1, 2, 3].map(bar => {
    if (state.stringsPattern === 'off') return '<div class="clip-block clip-strings" style="opacity:0.2">Off</div>';
    return '<div class="clip-block clip-strings"><span>Strings · ' + chordLabels[bar] + '</span><div class="clip-bars"><i style="height:40%"></i><i style="height:70%"></i><i style="height:95%"></i><i style="height:80%"></i></div></div>';
  }).join('');

  $('lane-acoustic').innerHTML = [0, 1, 2, 3].map(bar => {
    if (state.acousticPattern === 'off') return '<div class="clip-block clip-acoustic" style="opacity:0.2">Off</div>';
    const lbl = state.acousticPattern === 'bass' ? 'Bass' : state.acousticPattern === 'pulse' ? 'Synth' : 'Acoustic';
    return '<div class="clip-block clip-acoustic"><span>' + lbl + ' · ' + chordLabels[bar] + '</span><div class="clip-bars"><i style="height:90%"></i><i style="height:40%"></i><i style="height:75%"></i><i style="height:50%"></i></div></div>';
  }).join('');
}

function renderVoiceWaveform() {
  const hasVoice = !!engine.voiceBuffer;
  voiceEmptyHint.classList.toggle('hidden', hasVoice);
  voiceClipBox.classList.toggle('hidden', !hasVoice);
  btnPreviewVoice.disabled = !hasVoice;
  btnClearVoice.disabled = !hasVoice;

  if (!hasVoice) return;

  const vStyle = VOCAL_STYLES.find(v => v.id === state.vocal.style) || VOCAL_STYLES[0];
  voiceClipLabel.textContent = vStyle.icon + ' Voice · ' + vStyle.name;
  voiceClipDur.textContent = engine.voiceBuffer.duration.toFixed(1) + 's';

  const loopDur = (60 / state.bpm) * 16;
  const leftPct = Math.min(70, ((state.voiceOffset || 0) / loopDur) * 100);
  const widthPct = Math.max(18, Math.min(100 - leftPct, ((engine.voiceBuffer.duration / (state.vocal.pitch || 1)) / loopDur) * 100));
  voiceClipBox.style.marginLeft = leftPct + '%';
  voiceClipBox.style.width = widthPct + '%';

  const canvas = voiceWaveCanvas;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(240, canvas.clientWidth || 480);
  const h = Math.max(32, canvas.clientHeight || 42);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  const data = engine.voiceBuffer.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / w));
  const mid = h / 2;

  ctx.fillStyle = '#ffe4e6';
  for (let x = 0; x < w; x += 2) {
    let min = 1, max = -1;
    const start = x * step;
    for (let j = 0; j < step && start + j < data.length; j += Math.max(1, Math.floor(step / 12))) {
      const v = data[start + j];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const amp = Math.max(2, (max - min) * mid * 0.92);
    ctx.fillRect(x, mid - amp / 2, 1.5, amp);
  }
}

function renderVocalUI() {
  document.querySelectorAll('.vstyle-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.vstyle === state.vocal.style);
  });
  sliderPitch.value = String(state.vocal.pitch);
  sliderEcho.value = String(state.vocal.echo);
  sliderReverb.value = String(state.vocal.reverb);
  sliderFx.value = String(state.vocal.fx);
  sliderOffset.value = String(state.voiceOffset || 0);

  valPitch.textContent = Number(state.vocal.pitch).toFixed(2) + 'x';
  valEcho.textContent = Math.round(state.vocal.echo * 100) + '%';
  valReverb.textContent = Math.round(state.vocal.reverb * 100) + '%';
  valFx.textContent = Math.round(state.vocal.fx * 100) + '%';
  valOffset.textContent = Number(state.voiceOffset || 0).toFixed(1) + 's';
}

function renderDrumGrid() {
  const gridEl = $('drum-grid');
  gridEl.innerHTML = DRUM_NAMES.map((d, r) => {
    const pads = state.drums[r].map((on, c) => {
      const cls = 'step-pad' + (on ? ' on' : '') + (c % 4 === 0 ? ' beat-start' : '');
      return '<button class="' + cls + '" data-r="' + r + '" data-c="' + c + '" aria-label="' + d.label + ' step ' + (c + 1) + '"></button>';
    }).join('');
    return '<div class="drum-row"><button class="drum-lbl" data-drow="' + r + '">' + d.icon + ' ' + d.label + '</button>' + pads + '</div>';
  }).join('');
}

function renderKeyboard() {
  const key = getKeyById(state.keyId);
  $('kb-key-name').textContent = key.name;
  const kb = $('mini-keyboard');
  kb.innerHTML = key.scale.map(semi => {
    const midi = key.root + semi;
    const name = midiToName(midi);
    return '<button class="kb-key" data-midi="' + midi + '">' + name + '</button>';
  }).join('');
}

function renderInstrumentPatterns() {
  if ($('piano-patterns')._update) $('piano-patterns')._update();
  if ($('strings-patterns')._update) $('strings-patterns')._update();
  if ($('acoustic-patterns')._update) $('acoustic-patterns')._update();
}

function renderAll() {
  renderTransport();
  renderTrackControls();
  renderTimelineLanes();
  renderVocalUI();
  renderVoiceWaveform();
  renderDrumGrid();
  renderInstrumentPatterns();
  renderKeyboard();
}

function updatePlayhead(step) {
  const lane = $('lane-drums');
  const tracksWrap = $('daw-tracks');
  const lanesWidth = lane ? lane.clientWidth : 1;
  const wrapWidth = tracksWrap ? tracksWrap.clientWidth : 1;
  const pct = (step / 64) * 100;
  playhead.classList.add('active');
  playhead.style.left = 'calc(' + pct + '% * (' + lanesWidth + ' / ' + Math.max(1, wrapWidth) + '))';

  const barStep = step % 16;
  document.querySelectorAll('.step-pad.now').forEach(el => el.classList.remove('now'));
  document.querySelectorAll('.step-pad[data-c="' + barStep + '"]').forEach(el => el.classList.add('now'));
}

function clearPlayhead() {
  playhead.classList.remove('active');
  document.querySelectorAll('.step-pad.now').forEach(el => el.classList.remove('now'));
}

function togglePlay() {
  if (engine.isPlaying) {
    stopAll();
    return;
  }
  btnPlay.classList.add('playing');
  btnPlay.textContent = '⏸ Playing';
  setStatus('Playing song...');
  engine.startPlayback(
    () => state,
    (step) => updatePlayhead(step),
    () => {
      btnPlay.classList.remove('playing');
      btnPlay.textContent = '▶ Play';
      clearPlayhead();
      setStatus('Finished playing');
    }
  );
}

function stopAll() {
  if (engine.isRecording) {
    finishRecording();
  }
  engine.stopPlayback();
  btnPlay.classList.remove('playing');
  btnPlay.textContent = '▶ Play';
  clearPlayhead();
  setStatus('Stopped');
}

function runCountIn() {
  return new Promise((resolve) => {
    const beatMs = (60 / state.bpm) * 1000;
    const labels = ['4', '3', '2', '1', 'GO!'];
    let idx = 0;
    countInOverlay.classList.remove('hidden');

    const tick = () => {
      countInNum.textContent = labels[idx];
      engine.playCountBeep(idx === 4);
      idx++;
      if (idx < labels.length) {
        setTimeout(tick, beatMs);
      } else {
        setTimeout(() => {
          countInOverlay.classList.add('hidden');
          resolve();
        }, Math.min(350, beatMs * 0.5));
      }
    };
    tick();
  });
}

function startMeterLoop() {
  if (!recAnalyser) return;
  const data = new Uint8Array(recAnalyser.frequencyBinCount);
  const draw = () => {
    if (!engine.isRecording || !recAnalyser) {
      micMeterFill.style.width = '0%';
      return;
    }
    recAnalyser.getByteTimeDomainData(data);
    let peak = 0;
    for (let i = 0; i < data.length; i++) {
      const v = Math.abs(data[i] - 128) / 128;
      if (v > peak) peak = v;
    }
    micMeterFill.style.width = Math.min(100, Math.round(peak * 180)) + '%';
    recAnimId = requestAnimationFrame(draw);
  };
  recAnimId = requestAnimationFrame(draw);
}

async function toggleRecording() {
  if (engine.isRecording) {
    finishRecording();
    return;
  }

  engine.stopPlayback();
  btnPlay.classList.remove('playing');
  btnPlay.textContent = '▶ Play';

  try {
    setStatus('Asking for mic...');
    recAnalyser = await engine.startMicRecording();
    if (state.countIn) {
      engine.isRecording = false;
      await runCountIn();
      engine._recChunks = [];
      engine.isRecording = true;
    }

    btnRecTop.classList.add('recording');
    btnRecMain.classList.add('recording');
    btnRecMain.innerHTML = '<span class="rec-dot"></span> Stop Recording';
    setStatus('🔴 Recording voice...');
    startMeterLoop();

    if (state.recordWithBeat) {
      const prevVoiceMuted = state.tracks.voice.muted;
      state.tracks.voice.muted = true;
      engine.startPlayback(
        () => state,
        (step) => updatePlayhead(step),
        () => {
          state.tracks.voice.muted = prevVoiceMuted;
        }
      );
      engine._restoreVoiceMute = () => { state.tracks.voice.muted = prevVoiceMuted; };
    }
  } catch (err) {
    setStatus('Mic unavailable — try Sample Voice!');
    showToast('Mic blocked or missing. Tap "Try Sample Voice" to test effects!');
  }
}

function finishRecording() {
  if (recAnimId) cancelAnimationFrame(recAnimId);
  recAnimId = null;
  micMeterFill.style.width = '0%';

  if (engine._restoreVoiceMute) {
    engine._restoreVoiceMute();
    engine._restoreVoiceMute = null;
  }
  engine.stopPlayback();
  clearPlayhead();

  const buf = engine.stopMicRecording();
  btnRecTop.classList.remove('recording');
  btnRecMain.classList.remove('recording');
  btnRecMain.innerHTML = '<span class="rec-dot"></span> Record Voice';

  if (buf) {
    renderVoiceWaveform();
    const pcm = engine.getVoicePcm();
    if (pcm) saveVocalPcm(pcm.samples, pcm.sampleRate);
    setStatus('Voice recorded (' + buf.duration.toFixed(1) + 's)!');
    showToast('🎤 Voice added to your song! Tap Play to hear it!');
  } else {
    setStatus('Recording too short');
  }
}

function drawWheel(angle = 0) {
  const canvas = wheelCanvas;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const cx = w / 2;
  const cy = h / 2;
  const r = w / 2 - 6;
  const n = STYLE_WHEEL.length;
  const slice = (Math.PI * 2) / n;

  ctx.clearRect(0, 0, w, h);
  for (let i = 0; i < n; i++) {
    const start = angle + i * slice - Math.PI / 2;
    const end = start + slice;
    const item = STYLE_WHEEL[i];

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, start, end);
    ctx.closePath();
    ctx.fillStyle = item.color;
    ctx.fill();
    ctx.strokeStyle = '#0c0f16';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(start + slice / 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillText(item.emoji + ' ' + item.name.split(' ')[0], r - 12, 4);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#141925';
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function applyWheelStyle(item) {
  state.styleId = item.id;
  state.bpm = item.bpm;
  state.keyId = item.key;
  state.drums = cloneGrid(DRUM_PRESETS[item.drums].grid);
  state.pianoPattern = item.piano;
  state.stringsPattern = item.strings;
  state.acousticPattern = item.acoustic;
  applyVocalStyle(item.vocalStyle, false);
  renderAll();
  persist();
  wheelResult.innerHTML = '<strong>' + item.emoji + ' ' + item.name + '</strong> — ' + item.bpm + ' BPM · ' + getKeyById(item.key).name + '<br><small>' + item.desc + '</small>';
  setStatus('Loaded style: ' + item.name);
}

function spinWheel() {
  if (wheelSpinning) return;
  wheelSpinning = true;
  btnSpinWheel.disabled = true;

  const targetIdx = Math.floor(Math.random() * STYLE_WHEEL.length);
  const n = STYLE_WHEEL.length;
  const slice = (Math.PI * 2) / n;
  const finalOffset = (Math.PI * 2) - (targetIdx + 0.5) * slice;
  const spins = 4 * Math.PI * 2;
  const startAngle = wheelAngle % (Math.PI * 2);
  const endAngle = spins + finalOffset;
  const duration = 1100;
  const t0 = performance.now();

  const step = (now) => {
    const p = Math.min(1, (now - t0) / duration);
    const ease = 1 - Math.pow(1 - p, 3);
    wheelAngle = startAngle + (endAngle - startAngle) * ease;
    drawWheel(wheelAngle);
    if (p < 1) {
      requestAnimationFrame(step);
    } else {
      wheelSpinning = false;
      btnSpinWheel.disabled = false;
      applyWheelStyle(STYLE_WHEEL[targetIdx]);
      showToast('🎡 Style: ' + STYLE_WHEEL[targetIdx].name + '!');
    }
  };
  requestAnimationFrame(step);
}

function pullTopic() {
  const others = TOPIC_JAR.filter(t => t !== state.title);
  const pick = others[Math.floor(Math.random() * others.length)] || TOPIC_JAR[0];
  state.title = pick;
  topicSlip.textContent = pick;
  songTitleInput.value = pick;
  persist();
  showToast('🏺 Song Topic: "' + pick + '"');
}

async function handleExportWav() {
  btnExport.disabled = true;
  btnExport.textContent = '⏳ Rendering...';
  setStatus('Mixing WAV file...');
  try {
    const res = await exportSongWav(state, engine.voiceBuffer);
    const headerBuf = await res.blob.slice(0, 12).arrayBuffer();
    const headerStr = new TextDecoder().decode(new Uint8Array(headerBuf));
    lastExport = {
      size: res.size,
      duration: res.duration,
      filename: res.filename,
      header: headerStr,
    };

    const url = URL.createObjectURL(res.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = res.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);

    setStatus('Exported ' + res.filename + ' (' + Math.round(res.size / 1024) + ' KB)');
    showToast('⬇️ Downloaded ' + res.filename + '!');
    return lastExport;
  } catch (err) {
    setStatus('Export failed');
    showToast('Could not export WAV: ' + err.message);
    return null;
  } finally {
    btnExport.disabled = false;
    btnExport.textContent = '⬇️ Export WAV';
  }
}

function bindEvents() {
  btnPlay.addEventListener('click', togglePlay);
  btnStop.addEventListener('click', stopAll);
  btnRecTop.addEventListener('click', toggleRecording);
  btnRecMain.addEventListener('click', toggleRecording);

  btnSampleVoice.addEventListener('click', () => {
    const buf = engine.loadDemoVoice(state.keyId, state.bpm);
    renderVoiceWaveform();
    const pcm = engine.getVoicePcm();
    if (pcm) saveVocalPcm(pcm.samples, pcm.sampleRate);
    engine.previewVoice(state);
    setStatus('Sample voice loaded (' + buf.duration.toFixed(1) + 's)');
    showToast('✨ Sample Voice added! Try switching Voice Tones!');
  });

  btnPreviewVoice.addEventListener('click', () => {
    if (!engine.voiceBuffer) return;
    engine.previewVoice(state);
    setStatus('Previewing voice...');
  });

  btnClearVoice.addEventListener('click', () => {
    engine.clearVoice();
    saveVocalPcm(null, 44100);
    renderVoiceWaveform();
    setStatus('Voice cleared');
    showToast('🗑 Voice clip cleared');
  });

  btnBpmDown.addEventListener('click', () => {
    state.bpm = Math.max(60, state.bpm - 4);
    renderTransport();
    renderVoiceWaveform();
    persist();
  });
  btnBpmUp.addEventListener('click', () => {
    state.bpm = Math.min(170, state.bpm + 4);
    renderTransport();
    renderVoiceWaveform();
    persist();
  });

  keySelect.addEventListener('change', () => {
    state.keyId = keySelect.value;
    renderTimelineLanes();
    renderKeyboard();
    persist();
  });

  btnLoop.addEventListener('click', () => {
    state.loop = !state.loop;
    renderTransport();
    persist();
  });

  btnMetro.addEventListener('click', () => {
    state.metronome = !state.metronome;
    renderTransport();
    persist();
  });

  songTitleInput.addEventListener('input', () => {
    state.title = songTitleInput.value;
    topicSlip.textContent = state.title || 'My Song';
    persist();
  });

  chkCountIn.addEventListener('change', () => { state.countIn = chkCountIn.checked; persist(); });
  chkRecBeat.addEventListener('change', () => { state.recordWithBeat = chkRecBeat.checked; persist(); });

  $('daw-tracks').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action]');
    if (!btn) return;
    const t = state.tracks[btn.dataset.track];
    if (!t) return;
    if (btn.dataset.action === 'mute') t.muted = !t.muted;
    if (btn.dataset.action === 'solo') t.solo = !t.solo;
    renderTrackControls();
    persist();
  });

  $('daw-tracks').addEventListener('input', (e) => {
    const slider = e.target.closest('.vol-slider');
    if (!slider) return;
    const t = state.tracks[slider.dataset.track];
    if (!t) return;
    t.volume = Number(slider.value);
    persist();
  });

  const bindVocalSlider = (el, prop) => {
    el.addEventListener('input', () => {
      state.vocal[prop] = Number(el.value);
      renderVocalUI();
      renderVoiceWaveform();
      persist();
    });
  };
  bindVocalSlider(sliderPitch, 'pitch');
  bindVocalSlider(sliderEcho, 'echo');
  bindVocalSlider(sliderReverb, 'reverb');
  bindVocalSlider(sliderFx, 'fx');

  sliderOffset.addEventListener('input', () => {
    state.voiceOffset = Number(sliderOffset.value);
    renderVocalUI();
    renderVoiceWaveform();
    persist();
  });

  $('drum-grid').addEventListener('click', (e) => {
    const pad = e.target.closest('.step-pad');
    if (pad) {
      const r = Number(pad.dataset.r);
      const c = Number(pad.dataset.c);
      state.drums[r][c] = state.drums[r][c] ? 0 : 1;
      pad.classList.toggle('on', !!state.drums[r][c]);
      if (state.drums[r][c]) engine.playDrumPreview(r);
      renderTimelineLanes();
      persist();
      return;
    }
    const lbl = e.target.closest('.drum-lbl');
    if (lbl) {
      engine.playDrumPreview(Number(lbl.dataset.drow));
    }
  });

  $('mini-keyboard').addEventListener('pointerdown', (e) => {
    const keyBtn = e.target.closest('.kb-key');
    if (!keyBtn) return;
    keyBtn.classList.add('pressed');
    engine.playKeyboardNote(Number(keyBtn.dataset.midi));
    setTimeout(() => keyBtn.classList.remove('pressed'), 180);
  });

  document.querySelectorAll('.d-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.dtab;
      document.querySelectorAll('.d-tab').forEach(t => t.classList.toggle('active', t === tab));
      document.querySelectorAll('.dock-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === target));
    });
  });

  document.querySelectorAll('.m-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.mtab;
      document.querySelectorAll('.m-tab').forEach(t => t.classList.toggle('active', t === tab));
      $('panel-tracks').classList.toggle('active', target === 'tracks');
      document.querySelectorAll('.dock-panel').forEach(p => p.classList.toggle('active', p.dataset.panel === target));
      if (target === 'tracks') renderVoiceWaveform();
    });
  });

  const openWheel = () => {
    topicSlip.textContent = state.title || 'Neon Dreams';
    wheelModal.classList.remove('hidden');
    drawWheel(wheelAngle);
  };
  const closeWheel = () => wheelModal.classList.add('hidden');

  btnOpenWheel.addEventListener('click', openWheel);
  $('btn-close-wheel').addEventListener('click', closeWheel);
  $('wheel-backdrop').addEventListener('click', closeWheel);
  $('btn-use-and-close').addEventListener('click', closeWheel);
  btnSpinWheel.addEventListener('click', spinWheel);
  btnPullTopic.addEventListener('click', pullTopic);

  btnExport.addEventListener('click', handleExportWav);

  window.addEventListener('resize', () => {
    if (engine.voiceBuffer) renderVoiceWaveform();
  });
}

async function boot() {
  initControls();
  bindEvents();
  renderAll();
  drawWheel(0);

  const savedPcm = await loadVocalPcm();
  if (savedPcm && savedPcm.samples && savedPcm.samples.length > 0) {
    engine.setVoicePcm(savedPcm.samples, savedPcm.sampleRate);
    renderVoiceWaveform();
    setStatus('Restored your saved voice clip!');
  }

  window.SongStudio = {
    get state() { return state; },
    get engine() { return engine; },
    get lastExport() { return lastExport; },
    exportWav: handleExportWav,
  };
}

boot();
