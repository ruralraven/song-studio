import { getKeyById, midiToFreq } from './music.js';

// Create procedural stereo reverb impulse response
function createReverbImpulse(ctx, duration = 2.0, decay = 2.4) {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(rate * duration));
  const impulse = ctx.createBuffer(2, length, rate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) {
      const env = Math.pow(1 - i / length, decay);
      data[i] = (Math.random() * 2 - 1) * env * 0.65;
    }
  }
  return impulse;
}

// Create waveshaper curve for radio / monster warmth
function makeDistortionCurve(amount = 35) {
  const samples = 1024;
  const curve = new Float32Array(samples);
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

// Create short white noise buffer for drums
function getNoiseBuffer(ctx) {
  if (ctx._ssNoiseBuf) return ctx._ssNoiseBuf;
  const length = Math.floor(ctx.sampleRate * 0.5);
  const buf = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  ctx._ssNoiseBuf = buf;
  return buf;
}

function getReverbBuffer(ctx) {
  if (ctx._ssRevBuf) return ctx._ssRevBuf;
  ctx._ssRevBuf = createReverbImpulse(ctx, 2.1, 2.5);
  return ctx._ssRevBuf;
}

// --- Synthesized Drums ---
export function playKick(ctx, time, gain, dest) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(155, time);
  osc.frequency.exponentialRampToValueAtTime(42, time + 0.13);
  g.gain.setValueAtTime(gain * 0.95, time);
  g.gain.exponentialRampToValueAtTime(0.001, time + 0.28);
  osc.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + 0.3);
}

export function playSnare(ctx, time, gain, dest) {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 1100;
  const ng = ctx.createGain();
  ng.gain.setValueAtTime(gain * 0.65, time);
  ng.gain.exponentialRampToValueAtTime(0.001, time + 0.16);
  noise.connect(filter);
  filter.connect(ng);
  ng.connect(dest);
  noise.start(time);
  noise.stop(time + 0.18);

  const osc = ctx.createOscillator();
  const og = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(195, time);
  osc.frequency.exponentialRampToValueAtTime(105, time + 0.08);
  og.gain.setValueAtTime(gain * 0.45, time);
  og.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
  osc.connect(og);
  og.connect(dest);
  osc.start(time);
  osc.stop(time + 0.12);
}

export function playHiHat(ctx, time, gain, dest) {
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.value = 7200;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain * 0.34, time);
  g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
  noise.connect(filter);
  filter.connect(g);
  g.connect(dest);
  noise.start(time);
  noise.stop(time + 0.065);
}

export function playClap(ctx, time, gain, dest) {
  for (let i = 0; i < 3; i++) {
    const t = time + i * 0.011;
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
    filter.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain * (i === 2 ? 0.55 : 0.3), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (i === 2 ? 0.14 : 0.025));
    noise.connect(filter);
    filter.connect(g);
    g.connect(dest);
    noise.start(t);
    noise.stop(t + 0.16);
  }
}

export function playMetronomeClick(ctx, time, accent, dest) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = accent ? 1180 : 820;
  g.gain.setValueAtTime(accent ? 0.32 : 0.18, time);
  g.gain.exponentialRampToValueAtTime(0.001, time + 0.055);
  osc.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + 0.06);
}

// --- Synthesized Instruments ---
export function playPianoNote(ctx, midi, time, dur, gain, dest) {
  const freq = midiToFreq(midi);
  const g = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(Math.min(4800, freq * 7), time);
  filter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 2.2), time + Math.min(dur, 0.8));

  const osc1 = ctx.createOscillator();
  osc1.type = 'triangle';
  osc1.frequency.setValueAtTime(freq, time);

  const osc2 = ctx.createOscillator();
  osc2.type = 'sine';
  osc2.frequency.setValueAtTime(freq * 2, time);
  const g2 = ctx.createGain();
  g2.gain.value = 0.28;

  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(gain * 0.28, time + 0.012);
  g.gain.exponentialRampToValueAtTime(gain * 0.12, time + Math.min(0.28, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0008, time + dur + 0.14);

  osc1.connect(filter);
  osc2.connect(g2);
  g2.connect(filter);
  filter.connect(g);
  g.connect(dest);

  osc1.start(time);
  osc2.start(time);
  osc1.stop(time + dur + 0.18);
  osc2.stop(time + dur + 0.18);
}

export function playStringsChord(ctx, midis, time, dur, gain, mode, dest) {
  const master = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = mode === 'staccato' ? 2400 : 1850;
  filter.Q.value = 0.7;

  const atk = mode === 'swell' ? Math.min(dur * 0.55, 0.85) : mode === 'staccato' ? 0.025 : 0.28;
  const rel = mode === 'staccato' ? 0.1 : 0.35;

  master.gain.setValueAtTime(0.0001, time);
  master.gain.linearRampToValueAtTime(gain * 0.15, time + atk);
  master.gain.setValueAtTime(gain * 0.15, Math.max(time + atk, time + dur - 0.05));
  master.gain.exponentialRampToValueAtTime(0.0008, time + dur + rel);

  filter.connect(master);
  master.connect(dest);

  for (const m of midis) {
    const freq = midiToFreq(m);
    for (const det of [-6, 6]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(det, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + rel + 0.05);
    }
  }
}

export function playAcousticOrBass(ctx, midi, time, dur, gain, mode, dest) {
  const freq = midiToFreq(midi);
  const g = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';

  const osc = ctx.createOscillator();
  if (mode === 'bass') {
    osc.type = 'sawtooth';
    filter.frequency.setValueAtTime(420, time);
    filter.frequency.exponentialRampToValueAtTime(160, time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gain * 0.34, time + 0.015);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.08);
  } else if (mode === 'pulse') {
    osc.type = 'square';
    filter.frequency.setValueAtTime(1600, time);
    filter.frequency.exponentialRampToValueAtTime(380, time + dur);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gain * 0.16, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.05);
  } else {
    osc.type = 'triangle';
    filter.frequency.setValueAtTime(2800, time);
    filter.frequency.exponentialRampToValueAtTime(650, time + Math.min(0.35, dur));
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gain * 0.26, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.12);
  }

  osc.connect(filter);
  filter.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + dur + 0.14);
}

// Determine which tracks are audible given mute/solo flags
export function getAudibleTracks(tracks) {
  const anySolo = Object.values(tracks).some(t => t.solo);
  const out = {};
  for (const [id, t] of Object.entries(tracks)) {
    out[id] = anySolo ? (t.solo && !t.muted) : !t.muted;
  }
  return out;
}

// Schedule a single 16th-note step (0..63 across 4 bars)
export function scheduleStep(ctx, stepIdx, time, stepDur, state, dest) {
  const audible = getAudibleTracks(state.tracks);
  const bar = Math.floor(stepIdx / 16) % 4;
  const barStep = stepIdx % 16;
  const key = getKeyById(state.keyId);
  const chord = key.chords[bar].map(semi => key.root + semi);

  if (state.metronome && barStep % 4 === 0) {
    playMetronomeClick(ctx, time, barStep === 0, dest);
  }

  if (audible.drums) {
    const v = state.tracks.drums.volume;
    if (state.drums[0][barStep]) playKick(ctx, time, v, dest);
    if (state.drums[1][barStep]) playSnare(ctx, time, v, dest);
    if (state.drums[2][barStep]) playHiHat(ctx, time, v, dest);
    if (state.drums[3][barStep]) playClap(ctx, time, v, dest);
  }

  if (audible.piano && state.pianoPattern !== 'off') {
    const v = state.tracks.piano.volume;
    const pat = state.pianoPattern;
    if (pat === 'chords') {
      if (barStep === 0 || barStep === 8) {
        chord.forEach(m => playPianoNote(ctx, m, time, stepDur * 7.5, v, dest));
      }
    } else if (pat === 'bouncy') {
      if (barStep % 4 === 0 || barStep === 14) {
        chord.forEach(m => playPianoNote(ctx, m, time, stepDur * 2.4, v, dest));
      }
    } else if (pat === 'arpeggio') {
      if (barStep % 2 === 0) {
        const arpNotes = [chord[0], chord[1], chord[2], chord[0] + 12];
        const note = arpNotes[(barStep / 2) % arpNotes.length];
        playPianoNote(ctx, note, time, stepDur * 2.2, v * 1.1, dest);
      }
    } else if (pat === 'emotional') {
      if (barStep === 0) {
        chord.forEach((m, i) => playPianoNote(ctx, m, time + i * 0.035, stepDur * 11, v, dest));
      } else if (barStep === 10) {
        playPianoNote(ctx, chord[2] + 12, time, stepDur * 4.5, v * 0.9, dest);
      } else if (barStep === 14) {
        playPianoNote(ctx, chord[1] + 12, time, stepDur * 2.5, v * 0.85, dest);
      }
    }
  }

  if (audible.strings && state.stringsPattern !== 'off') {
    const v = state.tracks.strings.volume;
    const pat = state.stringsPattern;
    if (pat === 'lush' || pat === 'swell') {
      if (barStep === 0) {
        playStringsChord(ctx, chord.map(m => m + 12), time, stepDur * 15.5, v, pat, dest);
      }
    } else if (pat === 'staccato') {
      if (barStep === 0 || barStep === 4 || barStep === 8 || barStep === 12) {
        playStringsChord(ctx, chord.map(m => m + 12), time, stepDur * 2.2, v, 'staccato', dest);
      }
    }
  }

  if (audible.acoustic && state.acousticPattern !== 'off') {
    const v = state.tracks.acoustic.volume;
    const pat = state.acousticPattern;
    if (pat === 'bass') {
      const bassNote = chord[0] - 12;
      if (barStep === 0 || barStep === 6 || barStep === 8 || barStep === 12) {
        playAcousticOrBass(ctx, bassNote, time, stepDur * 3.5, v, 'bass', dest);
      }
    } else if (pat === 'pulse') {
      if (barStep % 2 === 0) {
        const n = (barStep % 4 === 0) ? chord[0] - 12 : chord[0];
        playAcousticOrBass(ctx, n, time, stepDur * 1.6, v, 'pulse', dest);
      }
    } else if (pat === 'strum') {
      if (barStep === 0 || barStep === 6 || barStep === 10 || barStep === 12) {
        chord.forEach((m, i) => {
          playAcousticOrBass(ctx, m, time + i * 0.018, stepDur * 4.5, v * 0.72, 'strum', dest);
        });
      }
    }
  }
}

// --- Vocal DSP Chain (Live + Offline Export!) ---
export function scheduleVocalChain(ctx, buffer, startTime, offsetSec, vocal, trackVolume, bpm, dest, activeNodes = null) {
  if (!buffer) return;
  const style = vocal.style || 'studio';
  const pitch = Math.max(0.55, Math.min(1.65, Number(vocal.pitch) || 1.0));
  const echoAmt = Math.max(0, Math.min(1, Number(vocal.echo) || 0));
  const reverbAmt = Math.max(0, Math.min(1, Number(vocal.reverb) || 0));
  const fxAmt = Math.max(0, Math.min(1, Number(vocal.fx) || 0));

  const reg = (node) => { if (activeNodes) activeNodes.push(node); return node; };

  const preBus = ctx.createGain();
  preBus.gain.value = 1.0;

  const addVoiceSource = (rateMult, detuneCents, gainVal, startDelay = 0) => {
    const src = reg(ctx.createBufferSource());
    src.buffer = buffer;
    src.playbackRate.value = Math.max(0.5, Math.min(2.0, pitch * rateMult));
    if (src.detune) src.detune.value = detuneCents;
    const g = ctx.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(preBus);
    src.start(startTime + Math.max(0, offsetSec) + startDelay);
    return src;
  };

  if (style === 'choir') {
    addVoiceSource(1.0, 0, 0.75, 0);
    addVoiceSource(1.0, -14, 0.45 + fxAmt * 0.15, 0.012);
    addVoiceSource(1.0, 15, 0.45 + fxAmt * 0.15, 0.022);
    if (fxAmt > 0.25) {
      addVoiceSource(1.25, 0, 0.22 * fxAmt, 0.018);
    }
  } else if (style === 'pop') {
    addVoiceSource(1.0, 0, 0.88, 0);
    if (fxAmt > 0.1) {
      addVoiceSource(1.0, 11, 0.28 * fxAmt, 0.014);
      addVoiceSource(1.0, -11, 0.28 * fxAmt, 0.019);
    }
  } else {
    addVoiceSource(1.0, 0, 1.0, 0);
  }

  let chainHead = preBus;

  if (style === 'studio' || style === 'pop' || style === 'chipmunk') {
    const eq = ctx.createBiquadFilter();
    eq.type = 'highshelf';
    eq.frequency.value = style === 'chipmunk' ? 2800 : 4200;
    eq.gain.value = style === 'pop' ? 4.5 : style === 'chipmunk' ? 5.0 : 2.5;
    chainHead.connect(eq);
    chainHead = eq;
  } else if (style === 'monster') {
    const low = ctx.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = 180;
    low.gain.value = 8 + fxAmt * 4;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(12 + fxAmt * 30);
    chainHead.connect(low);
    low.connect(shaper);
    chainHead = shaper;
  } else if (style === 'radio') {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1450;
    bp.Q.value = 1.65;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(25 + fxAmt * 65);
    const boost = ctx.createGain();
    boost.gain.value = 1.35;
    chainHead.connect(bp);
    bp.connect(shaper);
    shaper.connect(boost);
    chainHead = boost;
  } else if (style === 'robot') {
    const ringGain = ctx.createGain();
    ringGain.gain.value = 0.0;
    const carrier = reg(ctx.createOscillator());
    carrier.type = 'sine';
    carrier.frequency.value = 55 + fxAmt * 70;
    const carrierDepth = ctx.createGain();
    carrierDepth.gain.value = 0.9;
    carrier.connect(carrierDepth);
    carrierDepth.connect(ringGain.gain);
    carrier.start(startTime);
    carrier.stop(startTime + (buffer.duration / pitch) + Math.max(0, offsetSec) + 2.5);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1200;
    bp.Q.value = 1.1;

    const mix = ctx.createGain();
    const dryRobot = ctx.createGain();
    dryRobot.gain.value = Math.max(0.15, 1 - fxAmt * 0.85);
    const wetRobot = ctx.createGain();
    wetRobot.gain.value = 0.35 + fxAmt * 0.95;

    chainHead.connect(dryRobot);
    dryRobot.connect(mix);

    chainHead.connect(ringGain);
    ringGain.connect(bp);
    bp.connect(wetRobot);
    wetRobot.connect(mix);
    chainHead = mix;
  } else if (style === 'alien') {
    const flDelay = ctx.createDelay(0.1);
    flDelay.delayTime.value = 0.012;
    const lfo = reg(ctx.createOscillator());
    lfo.type = 'sine';
    lfo.frequency.value = 2.8 + fxAmt * 5.2;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.004 + fxAmt * 0.006;
    lfo.connect(lfoGain);
    lfoGain.connect(flDelay.delayTime);
    lfo.start(startTime);
    lfo.stop(startTime + (buffer.duration / pitch) + Math.max(0, offsetSec) + 2.5);

    const mix = ctx.createGain();
    chainHead.connect(mix);
    const wet = ctx.createGain();
    wet.gain.value = 0.55 + fxAmt * 0.35;
    chainHead.connect(flDelay);
    flDelay.connect(wet);
    wet.connect(mix);
    chainHead = mix;
  }

  const outBus = ctx.createGain();
  outBus.gain.value = trackVolume * 1.15;

  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 4;

  chainHead.connect(comp);

  if (echoAmt > 0.02) {
    const delay = ctx.createDelay(1.5);
    const beatSec = 60 / Math.max(60, Math.min(200, bpm || 120));
    delay.delayTime.value = Math.min(0.75, beatSec * 0.5);
    const fb = ctx.createGain();
    fb.gain.value = Math.min(0.68, 0.14 + echoAmt * 0.52);
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 3200;
    const wetEcho = ctx.createGain();
    wetEcho.gain.value = echoAmt * 0.72;

    chainHead.connect(delay);
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(wetEcho);
    wetEcho.connect(comp);
  }

  if (reverbAmt > 0.02) {
    const conv = ctx.createConvolver();
    conv.buffer = getReverbBuffer(ctx);
    const wetRev = ctx.createGain();
    wetRev.gain.value = reverbAmt * 0.78;
    chainHead.connect(conv);
    conv.connect(wetRev);
    wetRev.connect(comp);
  }

  comp.connect(outBus);
  outBus.connect(dest);
}

// --- Synthesize a musical formant Demo Voice Clip ("Try Sample Voice") ---
export function generateDemoVoiceBuffer(ctx, keyId = 'C_maj', bpm = 120) {
  const key = getKeyById(keyId);
  const beatSec = 60 / Math.max(60, Math.min(200, bpm));
  const dur = Math.min(6.0, beatSec * 8);
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);

  const notes = [
    { start: 0.0, len: 0.22, semi: key.scale[0] + 12, f1: 730, f2: 1100 },
    { start: 0.25, len: 0.22, semi: key.scale[2] + 12, f1: 520, f2: 900 },
    { start: 0.50, len: 0.22, semi: key.scale[4] + 12, f1: 310, f2: 2200 },
    { start: 0.75, len: 0.23, semi: key.scale[2] + 12, f1: 660, f2: 1700 },
  ];

  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / sr;
    const normT = t / dur;
    let sample = 0;
    for (const n of notes) {
      if (normT >= n.start && normT < n.start + n.len) {
        const localT = (normT - n.start) / n.len;
        const baseFreq = midiToFreq(key.root + n.semi - 12);
        const vibrato = 1 + Math.sin(t * 2 * Math.PI * 5.6) * 0.014;
        const freq = baseFreq * vibrato;
        phase += (2 * Math.PI * freq) / sr;
        const env = Math.sin(Math.min(1, localT * 6) * Math.PI * 0.5) * Math.pow(1 - Math.max(0, (localT - 0.7) / 0.3), 1.4);
        const fund = Math.sin(phase) * 0.45;
        const h1 = Math.sin(phase * Math.round(n.f1 / baseFreq)) * 0.32;
        const h2 = Math.sin(phase * Math.round(n.f2 / baseFreq)) * 0.18;
        const breath = (Math.random() * 2 - 1) * 0.025;
        sample = (fund + h1 + h2 + breath) * env * 0.78;
        break;
      }
    }
    data[i] = sample;
  }
  return buf;
}

// --- Encode AudioBuffer to 16-bit Stereo PCM WAV ---
export function audioBufferToWavBlob(buffer) {
  const numCh = buffer.numberOfChannels;
  const sr = buffer.sampleRate;
  const numFrames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = numCh * bytesPerSample;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (off, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let peak = 0;
  const channels = [];
  for (let c = 0; c < numCh; c++) {
    const chData = buffer.getChannelData(c);
    channels.push(chData);
    for (let i = 0; i < numFrames; i++) {
      const a = Math.abs(chData[i]);
      if (a > peak) peak = a;
    }
  }
  const norm = peak > 0.98 ? 0.96 / peak : 1.0;

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i] * norm));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([ab], { type: 'audio/wav' });
}

// --- Offline WAV Export of Full Mixed Song ---
export async function exportSongWav(state, voiceBuffer) {
  const sr = 44100;
  const stepDur = (60 / state.bpm) / 4;
  const loopDur = stepDur * 64;
  const pitch = Math.max(0.55, Math.min(1.65, Number(state.vocal.pitch) || 1.0));
  const voiceDur = voiceBuffer ? (voiceBuffer.duration / pitch) + Math.max(0, state.voiceOffset || 0) : 0;
  const totalDur = Math.max(loopDur, Math.min(loopDur * 2, voiceDur + 0.8)) + 0.6;
  const totalSamples = Math.ceil(totalDur * sr);

  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const offCtx = new OfflineCtx(2, totalSamples, sr);

  const master = offCtx.createGain();
  master.gain.value = 0.88;
  master.connect(offCtx.destination);

  const exportState = { ...state, metronome: false };
  const totalSteps = Math.ceil(loopDur / stepDur) * (totalDur > loopDur + 1.0 ? 2 : 1);
  for (let s = 0; s < totalSteps; s++) {
    const t = s * stepDur;
    if (t < totalDur - 0.5) {
      scheduleStep(offCtx, s, t, stepDur, exportState, master);
    }
  }

  const audible = getAudibleTracks(state.tracks);
  if (voiceBuffer && audible.voice) {
    scheduleVocalChain(
      offCtx,
      voiceBuffer,
      0,
      state.voiceOffset || 0,
      state.vocal,
      state.tracks.voice.volume,
      state.bpm,
      master
    );
  }

  const rendered = await offCtx.startRendering();
  const blob = audioBufferToWavBlob(rendered);
  const safeName = (state.title || 'my-song')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'song-studio';
  return {
    blob,
    size: blob.size,
    duration: rendered.duration,
    filename: safeName + '.wav',
  };
}

// --- Live Studio Audio Engine ---
export class StudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.isPlaying = false;
    this.isRecording = false;
    this.voiceBuffer = null;

    this._timer = null;
    this._nextStepTime = 0;
    this._currentStep = 0;
    this._startTime = 0;
    this._activeVocalNodes = [];

    this._mediaStream = null;
    this._recSource = null;
    this._recAnalyser = null;
    this._recProcessor = null;
    this._recChunks = [];
    this._recSampleRate = 44100;
    this._recSink = null;
    this._mediaRecorder = null;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.88;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  getSupportedMimeType() {
    if (typeof MediaRecorder === 'undefined') return '';
    const types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
    for (const t of types) {
      try {
        if (MediaRecorder.isTypeSupported(t)) return t;
      } catch (e) {}
    }
    return '';
  }

  setVoicePcm(samples, sampleRate) {
    const ctx = this.ensureContext();
    const sr = sampleRate || ctx.sampleRate;
    const buf = ctx.createBuffer(1, samples.length, sr);
    buf.getChannelData(0).set(samples);
    this.voiceBuffer = buf;
    return buf;
  }

  getVoicePcm() {
    if (!this.voiceBuffer) return null;
    return {
      samples: new Float32Array(this.voiceBuffer.getChannelData(0)),
      sampleRate: this.voiceBuffer.sampleRate,
    };
  }

  clearVoice() {
    this.stopVocalNodes();
    this.voiceBuffer = null;
  }

  loadDemoVoice(keyId, bpm) {
    const ctx = this.ensureContext();
    this.voiceBuffer = generateDemoVoiceBuffer(ctx, keyId, bpm);
    return this.voiceBuffer;
  }

  playKeyboardNote(midi) {
    const ctx = this.ensureContext();
    playPianoNote(ctx, midi, ctx.currentTime + 0.005, 0.55, 0.9, this.master);
  }

  playDrumPreview(row) {
    const ctx = this.ensureContext();
    const t = ctx.currentTime + 0.005;
    if (row === 0) playKick(ctx, t, 0.9, this.master);
    else if (row === 1) playSnare(ctx, t, 0.9, this.master);
    else if (row === 2) playHiHat(ctx, t, 0.9, this.master);
    else playClap(ctx, t, 0.9, this.master);
  }

  playCountBeep(accent) {
    const ctx = this.ensureContext();
    playMetronomeClick(ctx, ctx.currentTime + 0.005, accent, this.master);
  }

  stopVocalNodes() {
    for (const n of this._activeVocalNodes) {
      try { n.stop(); } catch (e) {}
      try { n.disconnect(); } catch (e) {}
    }
    this._activeVocalNodes = [];
  }

  previewVoice(state) {
    if (!this.voiceBuffer) return;
    const ctx = this.ensureContext();
    this.stopVocalNodes();
    scheduleVocalChain(
      ctx,
      this.voiceBuffer,
      ctx.currentTime + 0.03,
      0,
      state.vocal,
      state.tracks.voice.volume,
      state.bpm,
      this.master,
      this._activeVocalNodes
    );
  }

  startPlayback(getState, onStep, onStop) {
    const ctx = this.ensureContext();
    this.stopPlayback();
    this.isPlaying = true;

    const state = getState();
    this._currentStep = 0;
    this._startTime = ctx.currentTime + 0.06;
    this._nextStepTime = this._startTime;

    const triggerVoiceIfAudible = (startAt) => {
      const s = getState();
      const audible = getAudibleTracks(s.tracks);
      if (this.voiceBuffer && audible.voice) {
        this.stopVocalNodes();
        scheduleVocalChain(
          ctx,
          this.voiceBuffer,
          startAt,
          s.voiceOffset || 0,
          s.vocal,
          s.tracks.voice.volume,
          s.bpm,
          this.master,
          this._activeVocalNodes
        );
      }
    };

    triggerVoiceIfAudible(this._startTime);

    const lookahead = 0.12;
    this._timer = setInterval(() => {
      if (!this.isPlaying) return;
      const s = getState();
      const sDur = (60 / s.bpm) / 4;

      while (this._nextStepTime < ctx.currentTime + lookahead) {
        const step = this._currentStep;
        const when = this._nextStepTime;

        if (step === 64) {
          if (s.loop) {
            this._currentStep = 0;
            triggerVoiceIfAudible(when);
            continue;
          } else {
            this.stopPlayback();
            if (onStop) onStop();
            return;
          }
        }

        scheduleStep(ctx, step, when, sDur, s, this.master);
        const uiDelay = Math.max(0, (when - ctx.currentTime) * 1000);
        setTimeout(() => {
          if (this.isPlaying && onStep) onStep(step);
        }, uiDelay);

        this._nextStepTime += sDur;
        this._currentStep++;
      }
    }, 25);
  }

  stopPlayback() {
    this.isPlaying = false;
    if (this._timer) {
      clearInterval(this._timer);
      this._timer = null;
    }
    this.stopVocalNodes();
  }

  async startMicRecording() {
    const ctx = this.ensureContext();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone is not supported in this browser.');
    }

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      }
    });

    this._mediaStream = stream;
    this._recSource = ctx.createMediaStreamSource(stream);
    this._recAnalyser = ctx.createAnalyser();
    this._recAnalyser.fftSize = 1024;
    this._recChunks = [];
    this._recSampleRate = ctx.sampleRate;

    const bufferSize = 2048;
    this._recProcessor = ctx.createScriptProcessor(bufferSize, 1, 1);
    this._recProcessor.onaudioprocess = (ev) => {
      if (!this.isRecording) return;
      const input = ev.inputBuffer.getChannelData(0);
      this._recChunks.push(new Float32Array(input));
    };

    this._recSink = ctx.createGain();
    this._recSink.gain.value = 0.0;

    this._recSource.connect(this._recAnalyser);
    this._recSource.connect(this._recProcessor);
    this._recProcessor.connect(this._recSink);
    this._recSink.connect(ctx.destination);

    const mime = this.getSupportedMimeType();
    if (typeof MediaRecorder !== 'undefined') {
      try {
        this._mediaRecorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
        this._mediaRecorder.start();
      } catch (e) {
        this._mediaRecorder = null;
      }
    }

    this.isRecording = true;
    return this._recAnalyser;
  }

  stopMicRecording() {
    this.isRecording = false;
    if (this._mediaRecorder && this._mediaRecorder.state !== 'inactive') {
      try { this._mediaRecorder.stop(); } catch (e) {}
    }
    this._mediaRecorder = null;

    if (this._recProcessor) {
      try { this._recProcessor.disconnect(); } catch (e) {}
      this._recProcessor.onaudioprocess = null;
      this._recProcessor = null;
    }
    if (this._recSource) {
      try { this._recSource.disconnect(); } catch (e) {}
      this._recSource = null;
    }
    if (this._recSink) {
      try { this._recSink.disconnect(); } catch (e) {}
      this._recSink = null;
    }
    if (this._mediaStream) {
      this._mediaStream.getTracks().forEach(t => t.stop());
      this._mediaStream = null;
    }
    this._recAnalyser = null;

    const totalLen = this._recChunks.reduce((acc, c) => acc + c.length, 0);
    if (totalLen < 256) return null;

    const merged = new Float32Array(totalLen);
    let off = 0;
    for (const c of this._recChunks) {
      merged.set(c, off);
      off += c.length;
    }
    this._recChunks = [];

    return this.setVoicePcm(merged, this._recSampleRate);
  }
}
