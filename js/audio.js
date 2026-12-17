import { getKeyById, midiToFreq } from './packs.js';

function createReverbImpulse(ctx, duration = 2.0, decay = 2.5) {
  const sr = ctx.sampleRate;
  const len = Math.max(1, Math.floor(sr * duration));
  const buf = ctx.createBuffer(2, len, sr);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay) * 0.62;
    }
  }
  return buf;
}

function makeSoftClipCurve(drive = 1.6) {
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = Math.tanh(x * drive);
  }
  return curve;
}

function makeDistortionCurve(amount = 40) {
  const n = 1024;
  const curve = new Float32Array(n);
  const deg = Math.PI / 180;
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

function getNoiseBuffer(ctx) {
  if (ctx._ssNoise) return ctx._ssNoise;
  const len = Math.floor(ctx.sampleRate * 0.7);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  ctx._ssNoise = buf;
  return buf;
}

function getReverbBuffer(ctx) {
  if (ctx._ssRev) return ctx._ssRev;
  ctx._ssRev = createReverbImpulse(ctx, 2.1, 2.5);
  return ctx._ssRev;
}

// --- PRO LAYERED DRUMS ---
export function playProKick(ctx, time, gain, timbre, dest) {
  const isTrap = timbre === 'trap808';
  const isEdm = timbre === 'edm';
  const isChip = timbre === 'chiptune';
  const isLofi = timbre === 'lofi';

  const bus = ctx.createGain();
  bus.gain.value = gain;

  const shaper = ctx.createWaveShaper();
  shaper.curve = makeSoftClipCurve(isEdm ? 2.4 : isTrap ? 2.1 : 1.5);

  // Sub body
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = isChip ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(isEdm ? 185 : isLofi ? 130 : 165, time);
  osc.frequency.exponentialRampToValueAtTime(isTrap ? 38 : isEdm ? 46 : 44, time + (isTrap ? 0.16 : 0.11));

  const decay = isTrap ? 0.44 : isEdm ? 0.30 : isLofi ? 0.24 : 0.32;
  g.gain.setValueAtTime(1.0, time);
  g.gain.exponentialRampToValueAtTime(0.001, time + decay);
  osc.connect(g);
  g.connect(shaper);

  // Transient click punch
  if (!isLofi) {
    const click = ctx.createOscillator();
    const cg = ctx.createGain();
    click.type = 'triangle';
    click.frequency.setValueAtTime(2800, time);
    click.frequency.exponentialRampToValueAtTime(320, time + 0.018);
    cg.gain.setValueAtTime(isEdm ? 0.55 : 0.35, time);
    cg.gain.exponentialRampToValueAtTime(0.001, time + 0.022);
    click.connect(cg);
    cg.connect(shaper);
    click.start(time);
    click.stop(time + 0.03);
  }

  shaper.connect(bus);
  bus.connect(dest);
  osc.start(time);
  osc.stop(time + decay + 0.04);
}

export function playProSnare(ctx, time, gain, timbre, dest) {
  const isLofi = timbre === 'lofi';
  const isChip = timbre === 'chiptune';

  // Crispy filtered noise crack
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = isLofi ? 'bandpass' : 'highpass';
  hp.frequency.value = isLofi ? 1600 : 1250;
  const ng = ctx.createGain();
  const nDur = isLofi ? 0.14 : 0.20;
  ng.gain.setValueAtTime(gain * 0.72, time);
  ng.gain.exponentialRampToValueAtTime(0.001, time + nDur);
  noise.connect(hp);
  hp.connect(ng);
  ng.connect(dest);
  noise.start(time);
  noise.stop(time + nDur + 0.02);

  // Tuned snare shell body
  const body = ctx.createOscillator();
  const bg = ctx.createGain();
  body.type = isChip ? 'square' : 'triangle';
  body.frequency.setValueAtTime(215, time);
  body.frequency.exponentialRampToValueAtTime(115, time + 0.075);
  bg.gain.setValueAtTime(gain * 0.52, time);
  bg.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
  body.connect(bg);
  bg.connect(dest);
  body.start(time);
  body.stop(time + 0.13);
}

export function playProHat(ctx, time, gain, open, timbre, dest) {
  const dur = open ? 0.24 : 0.055;
  const noise = ctx.createBufferSource();
  noise.buffer = getNoiseBuffer(ctx);
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = timbre === 'lofi' ? 5200 : 7600;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain * (open ? 0.36 : 0.30), time);
  g.gain.exponentialRampToValueAtTime(0.001, time + dur);
  noise.connect(hp);
  hp.connect(g);
  g.connect(dest);
  noise.start(time);
  noise.stop(time + dur + 0.02);

  // Subtle metallic FM shimmer
  if (timbre !== 'lofi') {
    const m = ctx.createOscillator();
    const mg = ctx.createGain();
    m.type = 'square';
    m.frequency.value = open ? 6400 : 8100;
    mg.gain.setValueAtTime(gain * 0.06, time);
    mg.gain.exponentialRampToValueAtTime(0.0008, time + dur * 0.7);
    m.connect(mg);
    mg.connect(dest);
    m.start(time);
    m.stop(time + dur);
  }
}

export function playProClap(ctx, time, gain, dest) {
  for (let i = 0; i < 4; i++) {
    const t = time + i * 0.009;
    const noise = ctx.createBufferSource();
    noise.buffer = getNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1750;
    bp.Q.value = 1.3;
    const g = ctx.createGain();
    const isLast = i === 3;
    g.gain.setValueAtTime(gain * (isLast ? 0.62 : 0.28), t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isLast ? 0.16 : 0.022));
    noise.connect(bp);
    bp.connect(g);
    g.connect(dest);
    noise.start(t);
    noise.stop(t + 0.18);
  }
}

// --- PRO SYNTHS & BASS ---
export function playProBass(ctx, midi, time, dur, gain, timbre, dest) {
  const freq = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  const g = ctx.createGain();

  if (timbre === 'sub808') {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.15, time);
    osc.frequency.exponentialRampToValueAtTime(freq, time + 0.045);
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeSoftClipCurve(1.9);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gain * 0.62, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, time + Math.max(0.28, dur + 0.15));
    osc.connect(shaper);
    shaper.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + Math.max(0.32, dur + 0.18));
    return;
  }

  if (timbre === 'reese') {
    filter.frequency.setValueAtTime(750, time);
    filter.frequency.exponentialRampToValueAtTime(220, time + dur);
    filter.Q.value = 2.4;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gain * 0.34, time + 0.018);
    g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.08);
    filter.connect(g);
    g.connect(dest);
    for (const det of [-10, 10]) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, time);
      osc.detune.setValueAtTime(det, time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.1);
    }
    return;
  }

  // Pluck / Acid
  const osc = ctx.createOscillator();
  osc.type = timbre === 'acid' ? 'sawtooth' : 'triangle';
  filter.frequency.setValueAtTime(timbre === 'acid' ? 1900 : 1200, time);
  filter.frequency.exponentialRampToValueAtTime(240, time + Math.min(0.25, dur));
  filter.Q.value = timbre === 'acid' ? 4.5 : 1.0;
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(gain * 0.42, time + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.06);
  osc.connect(filter);
  filter.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + dur + 0.08);
}

export function playProChord(ctx, midis, time, dur, gain, timbre, dest) {
  const master = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';

  const isSaw = timbre === 'supersaw';
  const isStrings = timbre === 'strings';
  const isAcoustic = timbre === 'acoustic';

  filter.frequency.setValueAtTime(isSaw ? 3400 : isStrings ? 2100 : 2800, time);
  filter.frequency.exponentialRampToValueAtTime(isSaw ? 1100 : 1200, time + Math.min(dur, 0.9));

  const atk = isStrings ? Math.min(0.32, dur * 0.4) : 0.012;
  const rel = isStrings ? 0.35 : 0.16;

  master.gain.setValueAtTime(0.0001, time);
  master.gain.linearRampToValueAtTime(gain * (isSaw ? 0.15 : 0.22), time + atk);
  master.gain.exponentialRampToValueAtTime(0.0008, time + dur + rel);

  filter.connect(master);
  master.connect(dest);

  midis.forEach((m, idx) => {
    const f = midiToFreq(m);
    const t0 = isAcoustic ? time + idx * 0.016 : time;
    const detunes = isSaw ? [-9, 0, 9] : isStrings ? [-6, 6] : [0];
    for (const det of detunes) {
      const osc = ctx.createOscillator();
      osc.type = (isSaw || isStrings) ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      osc.detune.setValueAtTime(det, t0);
      osc.connect(filter);
      osc.start(t0);
      osc.stop(t0 + dur + rel + 0.04);
    }
    if (timbre === 'epiano') {
      const tine = ctx.createOscillator();
      const tg = ctx.createGain();
      tine.type = 'sine';
      tine.frequency.setValueAtTime(f * 2, t0);
      tg.gain.setValueAtTime(0.22, t0);
      tg.gain.exponentialRampToValueAtTime(0.001, t0 + Math.min(0.35, dur));
      tine.connect(tg);
      tg.connect(filter);
      tine.start(t0);
      tine.stop(t0 + Math.min(0.4, dur + 0.05));
    }
  });
}

export function playProLead(ctx, midi, time, dur, gain, timbre, dest) {
  if (timbre === 'sfx') {
    // Punchy DJ Impact / Laser FX
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.45);
    g.gain.setValueAtTime(gain * 0.42, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.48);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + 0.5);
    return;
  }

  const f = midiToFreq(midi);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(timbre === 'bell' ? 5200 : 3400, time);
  filter.frequency.exponentialRampToValueAtTime(900, time + Math.min(dur, 0.35));

  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, time);
  g.gain.linearRampToValueAtTime(gain * 0.24, time + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, time + dur + 0.12);
  filter.connect(g);
  g.connect(dest);

  const osc = ctx.createOscillator();
  osc.type = timbre === 'bell' ? 'sine' : timbre === 'arp' ? 'square' : 'sawtooth';
  osc.frequency.setValueAtTime(f, time);
  osc.connect(filter);
  osc.start(time);
  osc.stop(time + dur + 0.14);
}

export function playMetronomeClick(ctx, time, accent, dest) {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = accent ? 1240 : 840;
  g.gain.setValueAtTime(accent ? 0.26 : 0.15, time);
  g.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
  osc.connect(g);
  g.connect(dest);
  osc.start(time);
  osc.stop(time + 0.055);
}

// --- SCHEDULE ONE PAD FOR A SINGLE 16TH STEP ---
export function schedulePadStep(ctx, pad, stepInSong, time, stepDur, state, dest) {
  if (!pad || pad.mode === 'voice' || pad.mode === 'oneshot') return;
  const bar = Math.floor(stepInSong / 16) % 4;
  const s = stepInSong % 16;
  const key = getKeyById(state.keyId);
  const chord = key.chords[bar].map(semi => key.root + semi);
  const pitchShiftSemis = Math.round(12 * Math.log2(pad.pitch || 1.0));
  const v = pad.volume ?? 0.85;

  if (pad.role === 'drums') {
    const g = pad.drumGrid;
    if (!g) return;
    if (g[0][s]) playProKick(ctx, time, v, pad.timbre, dest);
    if (g[1][s]) playProSnare(ctx, time, v, pad.timbre, dest);
    if (g[2][s]) playProHat(ctx, time, v * (s % 2 === 1 ? 0.72 : 1.0), g[2][s] === 2, pad.timbre, dest);
    if (g[3][s]) playProClap(ctx, time, v, dest);
  } else if (pad.role === 'bass') {
    const deg = pad.notes?.[s];
    if (deg !== undefined && deg >= 0) {
      const semi = key.scale[deg % key.scale.length] || 0;
      const rootOffset = key.chords[bar][0];
      const midi = key.root - 12 + rootOffset + semi + pitchShiftSemis;
      playProBass(ctx, midi, time, stepDur * 2.2, v, pad.timbre, dest);
    }
  } else if (pad.role === 'chords') {
    const pat = pad.chordPattern || 'chords';
    if (pat === 'off') return;
    const notes = chord.map(m => m + pitchShiftSemis);
    if (pat === 'lush' && s === 0) {
      playProChord(ctx, notes, time, stepDur * 15.5, v, pad.timbre, dest);
    } else if (pat === 'chords' && (s === 0 || s === 8)) {
      playProChord(ctx, notes, time, stepDur * 7.2, v, pad.timbre, dest);
    } else if (pat === 'bouncy' && (s % 4 === 0 || s === 14)) {
      playProChord(ctx, notes, time, stepDur * 2.2, v, pad.timbre, dest);
    } else if (pat === 'anthem' && (s === 0 || s === 3 || s === 6 || s === 8 || s === 11 || s === 14)) {
      playProChord(ctx, notes, time, stepDur * 2.0, v * 1.05, pad.timbre, dest);
    } else if (pat === 'emotional') {
      if (s === 0) playProChord(ctx, notes, time, stepDur * 10.5, v, pad.timbre, dest);
      else if (s === 10) playProLead(ctx, notes[2] + 12, time, stepDur * 4.0, v * 0.8, 'bell', dest);
    }
  } else if (pad.role === 'lead') {
    const deg = pad.notes?.[s];
    if (deg !== undefined && deg >= 0) {
      const semi = key.scale[deg % key.scale.length] || 0;
      const midi = key.root + 12 + semi + pitchShiftSemis;
      playProLead(ctx, midi, time, stepDur * 1.8, v, pad.timbre, dest);
    }
  }
}

// --- PRO VOCAL & REAL-AUDIO DSP CHAIN (Live + Offline WAV Export) ---
export function scheduleVocalPadBuffer(ctx, buffer, pad, startTime, vocalSettings, bpm, latencyOffsetSec, dest, activeNodes = null) {
  if (!buffer) return;
  const style = (vocalSettings && vocalSettings.style) || pad.vocalStyle || 'natural';
  const pitch = Math.max(0.55, Math.min(1.65, Number(vocalSettings?.pitch ?? pad.pitch) || 1.0));
  const echoAmt = Math.max(0, Math.min(1, Number(vocalSettings?.echo) || 0));
  const reverbAmt = Math.max(0, Math.min(1, Number(vocalSettings?.reverb) || 0));
  const fxAmt = Math.max(0, Math.min(1, Number(vocalSettings?.fx) || 0));

  const trimStart = Math.max(0, Math.min(0.95, Number(pad.trimStart) || 0)) * buffer.duration;
  const trimEnd = Math.max(trimStart + 0.05, Math.min(1.0, Number(pad.trimEnd ?? 1.0)) * buffer.duration);
  const clipDur = Math.max(0.05, trimEnd - trimStart);

  const reg = (node) => { if (activeNodes) activeNodes.push(node); return node; };

  // Compute safe start time + offset if latency compensation is negative
  const rawWhen = startTime + (latencyOffsetSec || 0);
  let when = rawWhen;
  let bufOffset = trimStart;
  let playDur = clipDur;
  if (rawWhen < ctx.currentTime) {
    const skip = ctx.currentTime - rawWhen;
    when = ctx.currentTime;
    bufOffset = Math.min(trimEnd - 0.02, trimStart + skip * pitch);
    playDur = Math.max(0.02, trimEnd - bufOffset);
  }

  // Natural (No FX): 100% pure uncolored real recording!
  if (style === 'natural' && echoAmt < 0.02 && reverbAmt < 0.02 && fxAmt < 0.02 && Math.abs(pitch - 1.0) < 0.01) {
    const src = reg(ctx.createBufferSource());
    src.buffer = buffer;
    const g = ctx.createGain();
    g.gain.value = (pad.volume ?? 0.92);
    src.connect(g);
    g.connect(dest);
    src.start(when, bufOffset, playDur);
    return;
  }

  const preBus = ctx.createGain();
  preBus.gain.value = 1.0;

  const addSrc = (rateMult, detuneCents, gainVal, delaySec = 0) => {
    const src = reg(ctx.createBufferSource());
    src.buffer = buffer;
    src.playbackRate.value = Math.max(0.5, Math.min(2.0, pitch * rateMult));
    if (src.detune) src.detune.value = detuneCents;
    const g = ctx.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(preBus);
    src.start(when + delaySec, bufOffset, playDur);
  };

  if (style === 'choir') {
    addSrc(1.0, 0, 0.72, 0);
    addSrc(1.0, -14, 0.44 + fxAmt * 0.14, 0.012);
    addSrc(1.0, 15, 0.44 + fxAmt * 0.14, 0.022);
    if (fxAmt > 0.25) addSrc(1.25, 0, 0.22 * fxAmt, 0.018);
  } else if (style === 'pop') {
    addSrc(1.0, 0, 0.88, 0);
    if (fxAmt > 0.1) {
      addSrc(1.0, 11, 0.26 * fxAmt, 0.014);
      addSrc(1.0, -11, 0.26 * fxAmt, 0.019);
    }
  } else {
    addSrc(1.0, 0, 1.0, 0);
  }

  let head = preBus;

  if (style === 'studio' || style === 'pop' || style === 'chipmunk') {
    const eq = ctx.createBiquadFilter();
    eq.type = 'highshelf';
    eq.frequency.value = style === 'chipmunk' ? 2800 : 4200;
    eq.gain.value = style === 'pop' ? 4.5 : style === 'chipmunk' ? 5.0 : 2.5;
    head.connect(eq);
    head = eq;
  } else if (style === 'monster') {
    const low = ctx.createBiquadFilter();
    low.type = 'lowshelf';
    low.frequency.value = 180;
    low.gain.value = 8 + fxAmt * 4;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(14 + fxAmt * 28);
    head.connect(low);
    low.connect(shaper);
    head = shaper;
  } else if (style === 'radio') {
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1450;
    bp.Q.value = 1.65;
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(25 + fxAmt * 65);
    const boost = ctx.createGain();
    boost.gain.value = 1.3;
    head.connect(bp);
    bp.connect(shaper);
    shaper.connect(boost);
    head = boost;
  } else if (style === 'robot') {
    const ringGain = ctx.createGain();
    ringGain.gain.value = 0;
    const carrier = reg(ctx.createOscillator());
    carrier.type = 'sine';
    carrier.frequency.value = 55 + fxAmt * 70;
    const depth = ctx.createGain();
    depth.gain.value = 0.9;
    carrier.connect(depth);
    depth.connect(ringGain.gain);
    carrier.start(when);
    carrier.stop(when + playDur / pitch + 2.0);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1200;
    bp.Q.value = 1.1;

    const mix = ctx.createGain();
    const dry = ctx.createGain();
    dry.gain.value = Math.max(0.15, 1 - fxAmt * 0.85);
    const wet = ctx.createGain();
    wet.gain.value = 0.35 + fxAmt * 0.95;

    head.connect(dry);
    dry.connect(mix);
    head.connect(ringGain);
    ringGain.connect(bp);
    bp.connect(wet);
    wet.connect(mix);
    head = mix;
  } else if (style === 'alien') {
    const fl = ctx.createDelay(0.1);
    fl.delayTime.value = 0.012;
    const lfo = reg(ctx.createOscillator());
    lfo.type = 'sine';
    lfo.frequency.value = 2.8 + fxAmt * 5.2;
    const lg = ctx.createGain();
    lg.gain.value = 0.004 + fxAmt * 0.006;
    lfo.connect(lg);
    lg.connect(fl.delayTime);
    lfo.start(when);
    lfo.stop(when + playDur / pitch + 2.0);

    const mix = ctx.createGain();
    head.connect(mix);
    const wet = ctx.createGain();
    wet.gain.value = 0.55 + fxAmt * 0.35;
    head.connect(fl);
    fl.connect(wet);
    wet.connect(mix);
    head = mix;
  }

  // Studio Vocal Compressor
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -18;
  comp.ratio.value = 4.2;
  comp.attack.value = 0.006;
  comp.release.value = 0.14;
  head.connect(comp);

  if (echoAmt > 0.02) {
    const delay = ctx.createDelay(1.5);
    delay.delayTime.value = Math.min(0.75, (60 / Math.max(60, bpm || 120)) * 0.5);
    const fb = ctx.createGain();
    fb.gain.value = Math.min(0.68, 0.14 + echoAmt * 0.52);
    const damp = ctx.createBiquadFilter();
    damp.type = 'lowpass';
    damp.frequency.value = 3200;
    const wet = ctx.createGain();
    wet.gain.value = echoAmt * 0.72;
    head.connect(delay);
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(wet);
    wet.connect(comp);
  }

  if (reverbAmt > 0.02) {
    const conv = ctx.createConvolver();
    conv.buffer = getReverbBuffer(ctx);
    const wet = ctx.createGain();
    wet.gain.value = reverbAmt * 0.78;
    head.connect(conv);
    conv.connect(wet);
    wet.connect(comp);
  }

  const out = ctx.createGain();
  out.gain.value = (pad.volume ?? 0.92) * 1.1;
  comp.connect(out);
  out.connect(dest);
}

// --- DEMO SAMPLE VOICE GENERATOR (Formant melody for testing) ---
export function generateDemoVoiceBuffer(ctx, keyId = 'C_maj', bpm = 120) {
  const key = getKeyById(keyId);
  const beatSec = 60 / Math.max(60, Math.min(200, bpm));
  const dur = Math.min(6.0, beatSec * 8);
  const sr = ctx.sampleRate;
  const len = Math.floor(sr * dur);
  const buf = ctx.createBuffer(1, len, sr);
  const data = buf.getChannelData(0);

  const notes = [
    { start: 0.0,  len: 0.22, semi: key.scale[0] + 12, f1: 730, f2: 1100 },
    { start: 0.25, len: 0.22, semi: key.scale[2] + 12, f1: 520, f2: 900  },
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
        const lt = (normT - n.start) / n.len;
        const baseFreq = midiToFreq(key.root + n.semi - 12);
        const freq = baseFreq * (1 + Math.sin(t * 2 * Math.PI * 5.6) * 0.014);
        phase += (2 * Math.PI * freq) / sr;
        const env = Math.sin(Math.min(1, lt * 6) * Math.PI * 0.5) * Math.pow(1 - Math.max(0, (lt - 0.7) / 0.3), 1.4);
        sample = (Math.sin(phase) * 0.45 + Math.sin(phase * Math.round(n.f1 / baseFreq)) * 0.32 + Math.sin(phase * Math.round(n.f2 / baseFreq)) * 0.18) * env * 0.78;
        break;
      }
    }
    data[i] = sample;
  }
  return buf;
}

// --- 16-BIT STEREO WAV ENCODER ---
export function audioBufferToWavBlob(buffer) {
  const numCh = buffer.numberOfChannels;
  const sr = buffer.sampleRate;
  const numFrames = buffer.length;
  const blockAlign = numCh * 2;
  const dataSize = numFrames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const wStr = (off, str) => { for (let i = 0; i < str.length; i++) view.setUint8(off + i, str.charCodeAt(i)); };
  wStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  wStr(8, 'WAVE');
  wStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  wStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let peak = 0;
  const chs = [];
  for (let c = 0; c < numCh; c++) {
    const d = buffer.getChannelData(c);
    chs.push(d);
    for (let i = 0; i < numFrames; i++) {
      const a = Math.abs(d[i]);
      if (a > peak) peak = a;
    }
  }
  const norm = peak > 0.98 ? 0.96 / peak : 1.0;

  let off = 44;
  for (let i = 0; i < numFrames; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, chs[c][i] * norm));
      view.setInt16(off, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      off += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

// --- OFFLINE WAV EXPORT (Full Multi-Minute Song OR Active 4-Bar Loop) ---
export async function exportSongWav(state, padBuffers, exportMode = 'auto') {
  const sr = 44100;
  const stepDur = (60 / state.bpm) / 4;
  const barDur = stepDur * 16;
  const swing = Number(state.swing) || 0;
  const latSec = (Number(state.mic?.latencyMs) || 0) / 1000;

  const useFull = exportMode === 'full' || (exportMode === 'auto' && state.playMode === 'song' && state.arrangement?.length > 0);

  let totalBars = 4;
  if (useFull) {
    totalBars = state.arrangement.reduce((sum, p) => sum + (p.bars || 4), 0);
  }
  // Safe mobile-RAM cap at 300s (5 minutes)
  const rawDur = totalBars * barDur + 1.0;
  const totalDur = Math.min(300, Math.max(barDur * 2, rawDur));
  const maxSteps = Math.floor((totalDur - 0.8) / stepDur);

  const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  const offCtx = new OfflineCtx(2, Math.ceil(totalDur * sr), sr);

  // Master Bus Compressor + Limiter
  const masterIn = offCtx.createGain();
  masterIn.gain.value = 0.88;
  const mCfg = state.mastering && state.mastering.enabled && !state.mastering.bypass ? state.mastering : null;
  const mLow = offCtx.createBiquadFilter(); mLow.type = 'lowshelf'; mLow.frequency.value = 110; mLow.gain.value = mCfg ? (mCfg.lowDb || 0) : 0;
  const mMid = offCtx.createBiquadFilter(); mMid.type = 'peaking'; mMid.frequency.value = 1800; mMid.Q.value = 0.9; mMid.gain.value = mCfg ? (mCfg.midDb || 0) : 0;
  const mHigh = offCtx.createBiquadFilter(); mHigh.type = 'highshelf'; mHigh.frequency.value = 6500; mHigh.gain.value = mCfg ? (mCfg.highDb || 0) : 0;

  const comp = offCtx.createDynamicsCompressor();
  comp.threshold.value = mCfg ? (mCfg.compThresh ?? -14) : -10;
  comp.ratio.value = mCfg ? (mCfg.compRatio ?? 4.2) : 3.5;
  const lim = offCtx.createWaveShaper();
  lim.curve = makeSoftClipCurve(mCfg ? (mCfg.warmth || 1.25) : 1.15);
  masterIn.connect(mLow);
  mLow.connect(mMid);
  mMid.connect(mHigh);
  mHigh.connect(comp);
  comp.connect(lim);
  lim.connect(offCtx.destination);

  const padMap = new Map(state.pads.map(p => [p.id, p]));

  const scheduleRange = (activePads, startBar, barsCount) => {
    const startStep = startBar * 16;
    const endStep = Math.min(maxSteps, (startBar + barsCount) * 16);

    for (let s = startStep; s < endStep; s++) {
      const swingOff = (s % 2 === 1) ? swing * stepDur * 0.5 : 0;
      const t = s * stepDur + swingOff;
      if (t >= totalDur - 0.4) break;
      for (const pad of activePads) {
        schedulePadStep(offCtx, pad, s, t, stepDur, state, masterIn);
      }
    }

    // Schedule Voice / Mic pads in this section according to their loopBars (0 = once per section, or every N bars)
    for (const pad of activePads) {
      if (pad.mode !== 'voice') continue;
      const buf = padBuffers[pad.id];
      if (!buf) continue;
      const loopBars = Number(pad.loopBars ?? 4);
      const stepBars = loopBars > 0 ? loopBars : barsCount;
      for (let b = 0; b < barsCount; b += stepBars) {
        const when = (startBar + b) * barDur;
        if (when >= totalDur - 0.4) break;
        const vSettings = pad.id === state.selectedVoicePadId ? state.vocal : { ...state.vocal, style: pad.vocalStyle || 'natural' };
        scheduleVocalPadBuffer(offCtx, buf, pad, when, vSettings, state.bpm, latSec, masterIn);
      }
    }
  };

  if (useFull) {
    let curBar = 0;
    for (const part of state.arrangement) {
      const activePads = (part.padIds || []).map(id => padMap.get(id)).filter(Boolean);
      scheduleRange(activePads, curBar, part.bars || 4);
      curBar += (part.bars || 4);
      if (curBar * barDur >= totalDur - 0.5) break;
    }
    if (padBuffers['__full_song_vocal__']) {
      const fullPad = { id: '__full_song_vocal__', volume: 0.96, pitch: 1.0, trimStart: 0, trimEnd: 1, vocalStyle: state.vocal.style };
      scheduleVocalPadBuffer(offCtx, padBuffers['__full_song_vocal__'], fullPad, 0, state.vocal, state.bpm, latSec, masterIn);
    }
  } else {
    const activePads = state.pads.filter(p => p.active);
    scheduleRange(activePads, 0, 4);
  }

  const rendered = await offCtx.startRendering();
  const blob = audioBufferToWavBlob(rendered);
  const safeName = (state.title || 'song-studio').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'song-studio';
  return {
    blob,
    size: blob.size,
    duration: rendered.duration,
    filename: safeName + (useFull ? '-full.wav' : '-loop.wav'),
  };
}

// --- LIVE STUDIO ENGINE ---
export class RemixEngine {
  constructor() {
    this.ctx = null;
    this.masterIn = null;
    this.analyser = null;

    // Live DJ XY FX nodes
    this.fxFilter = null;
    this.fxDelay = null;
    this.fxDelayFb = null;
    this.fxDelayWet = null;
    this.fxRevConv = null;
    this.fxRevWet = null;
    this.fxFlange = null;
    this.fxFlangeLfo = null;
    this.fxFlangeWet = null;
    this.fxDrive = null;
    this.fxDriveWet = null;
    this.fxDry = null;
    this.fxStutterGain = null;
    this.fxStutterLfo = null;
    this.fxStutterDepth = null;

    this.isPlaying = false;
    this.isRecording = false;
    this.padBuffers = {}; // padId -> AudioBuffer

    this._timer = null;
    this._nextStepTime = 0;
    this._currentStep = 0;
    this._activeVocalNodes = [];

    // Mic recording state
    this._stream = null;
    this._micSource = null;
    this._micHpf = null;
    this._micGain = null;
    this._micAnalyser = null;
    this._micProc = null;
    this._micSink = null;
    this._recChunks = [];
    this._recSampleRate = 44100;
    this._recMaxSamples = 44100 * 300; // up to 300s (5 minutes) continuous recording
    this._recCollected = 0;
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();

      this.masterIn = this.ctx.createGain();
      this.masterIn.gain.value = 0.88;

      // Live DJ XY FX Chain
      this.fxFilter = this.ctx.createBiquadFilter();
      this.fxFilter.type = 'lowpass';
      this.fxFilter.frequency.value = 20000;
      this.fxFilter.Q.value = 0.7;

      this.fxStutterGain = this.ctx.createGain();
      this.fxStutterGain.gain.value = 1.0;

      this.fxDry = this.ctx.createGain();
      this.fxDry.gain.value = 1.0;

      // Echo Delay
      this.fxDelay = this.ctx.createDelay(1.5);
      this.fxDelay.delayTime.value = 0.25;
      this.fxDelayFb = this.ctx.createGain();
      this.fxDelayFb.gain.value = 0.0;
      this.fxDelayWet = this.ctx.createGain();
      this.fxDelayWet.gain.value = 0.0;
      this.fxFilter.connect(this.fxDelay);
      this.fxDelay.connect(this.fxDelayFb);
      this.fxDelayFb.connect(this.fxDelay);
      this.fxDelay.connect(this.fxDelayWet);

      // Reverb
      this.fxRevConv = this.ctx.createConvolver();
      this.fxRevConv.buffer = getReverbBuffer(this.ctx);
      this.fxRevWet = this.ctx.createGain();
      this.fxRevWet.gain.value = 0.0;
      this.fxFilter.connect(this.fxRevConv);
      this.fxRevConv.connect(this.fxRevWet);

      // Flanger
      this.fxFlange = this.ctx.createDelay(0.05);
      this.fxFlange.delayTime.value = 0.008;
      this.fxFlangeLfo = this.ctx.createOscillator();
      this.fxFlangeLfo.frequency.value = 1.2;
      const flDepth = this.ctx.createGain();
      flDepth.gain.value = 0.005;
      this.fxFlangeLfo.connect(flDepth);
      flDepth.connect(this.fxFlange.delayTime);
      this.fxFlangeLfo.start();
      this.fxFlangeWet = this.ctx.createGain();
      this.fxFlangeWet.gain.value = 0.0;
      this.fxFilter.connect(this.fxFlange);
      this.fxFlange.connect(this.fxFlangeWet);

      // Drive / Crunch
      this.fxDrive = this.ctx.createWaveShaper();
      this.fxDrive.curve = makeDistortionCurve(80);
      this.fxDriveWet = this.ctx.createGain();
      this.fxDriveWet.gain.value = 0.0;
      this.fxFilter.connect(this.fxDrive);
      this.fxDrive.connect(this.fxDriveWet);

      // Stutter LFO
      this.fxStutterLfo = this.ctx.createOscillator();
      this.fxStutterLfo.type = 'square';
      this.fxStutterLfo.frequency.value = 8;
      this.fxStutterDepth = this.ctx.createGain();
      this.fxStutterDepth.gain.value = 0.0;
      this.fxStutterLfo.connect(this.fxStutterDepth);
      this.fxStutterDepth.connect(this.fxStutterGain.gain);
      this.fxStutterLfo.start();

      // Producer Bot 3-Band Mastering EQ + Master Bus Glue Compressor + Limiter
      this.masterLow = this.ctx.createBiquadFilter();
      this.masterLow.type = 'lowshelf';
      this.masterLow.frequency.value = 110;
      this.masterLow.gain.value = 0;

      this.masterMid = this.ctx.createBiquadFilter();
      this.masterMid.type = 'peaking';
      this.masterMid.frequency.value = 1800;
      this.masterMid.Q.value = 0.9;
      this.masterMid.gain.value = 0;

      this.masterHigh = this.ctx.createBiquadFilter();
      this.masterHigh.type = 'highshelf';
      this.masterHigh.frequency.value = 6500;
      this.masterHigh.gain.value = 0;

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -10;
      comp.ratio.value = 3.5;
      comp.attack.value = 0.005;
      comp.release.value = 0.14;
      this.masterComp = comp;

      const lim = this.ctx.createWaveShaper();
      lim.curve = makeSoftClipCurve(1.15);
      this.masterLim = lim;

      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;

      this.masterIn.connect(this.fxFilter);
      this.fxFilter.connect(this.fxDry);
      this.fxDry.connect(this.fxStutterGain);
      this.fxDelayWet.connect(this.fxStutterGain);
      this.fxRevWet.connect(this.fxStutterGain);
      this.fxFlangeWet.connect(this.fxStutterGain);
      this.fxDriveWet.connect(this.fxStutterGain);

      this.fxStutterGain.connect(this.masterLow);
      this.masterLow.connect(this.masterMid);
      this.masterMid.connect(this.masterHigh);
      this.masterHigh.connect(comp);
      comp.connect(lim);
      lim.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMastering(cfg) {
    if (!this.ctx || !this.masterLow) return;
    const now = this.ctx.currentTime;
    const on = cfg && cfg.enabled && !cfg.bypass;
    this.masterLow.gain.setTargetAtTime(on ? (cfg.lowDb || 0) : 0, now, 0.03);
    this.masterMid.gain.setTargetAtTime(on ? (cfg.midDb || 0) : 0, now, 0.03);
    this.masterHigh.gain.setTargetAtTime(on ? (cfg.highDb || 0) : 0, now, 0.03);
    if (this.masterComp) {
      this.masterComp.threshold.setTargetAtTime(on ? (cfg.compThresh ?? -14) : -10, now, 0.03);
      this.masterComp.ratio.setTargetAtTime(on ? (cfg.compRatio ?? 4.2) : 3.5, now, 0.03);
    }
    if (this.masterLim) {
      this.masterLim.curve = makeSoftClipCurve(on ? (cfg.warmth || 1.25) : 1.15);
    }
  }

  // Update Live DJ XY FX in real time
  setDjFx(mode, x, y, active) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    // Reset all wet sends smoothly
    this.fxFilter.type = 'lowpass';
    this.fxFilter.frequency.setTargetAtTime(20000, now, 0.02);
    this.fxFilter.Q.setTargetAtTime(0.7, now, 0.02);
    this.fxDelayWet.gain.setTargetAtTime(0, now, 0.03);
    this.fxDelayFb.gain.setTargetAtTime(0, now, 0.03);
    this.fxRevWet.gain.setTargetAtTime(0, now, 0.03);
    this.fxFlangeWet.gain.setTargetAtTime(0, now, 0.03);
    this.fxDriveWet.gain.setTargetAtTime(0, now, 0.03);
    this.fxDry.gain.setTargetAtTime(1.0, now, 0.02);
    this.fxStutterDepth.gain.setTargetAtTime(0, now, 0.02);
    this.fxStutterGain.gain.setTargetAtTime(1.0, now, 0.02);

    if (!active) return;

    if (mode === 'filter') {
      const freq = 140 * Math.pow(120, x);
      this.fxFilter.frequency.setTargetAtTime(Math.min(18000, freq), now, 0.015);
      this.fxFilter.Q.setTargetAtTime(0.8 + y * 14, now, 0.015);
    } else if (mode === 'echo') {
      this.fxDelay.delayTime.setTargetAtTime(0.08 + x * 0.55, now, 0.02);
      this.fxDelayFb.gain.setTargetAtTime(0.15 + y * 0.65, now, 0.02);
      this.fxDelayWet.gain.setTargetAtTime(0.25 + y * 0.65, now, 0.02);
    } else if (mode === 'stutter') {
      this.fxStutterLfo.frequency.setTargetAtTime(2 + x * 18, now, 0.015);
      this.fxStutterGain.gain.setTargetAtTime(1.0 - y * 0.45, now, 0.015);
      this.fxStutterDepth.gain.setTargetAtTime(y * 0.48, now, 0.015);
    } else if (mode === 'reverb') {
      this.fxRevWet.gain.setTargetAtTime(x * 0.95, now, 0.02);
      this.fxFilter.frequency.setTargetAtTime(1600 + y * 16000, now, 0.02);
    } else if (mode === 'flanger') {
      this.fxFlangeLfo.frequency.setTargetAtTime(0.4 + x * 7.5, now, 0.02);
      this.fxFlangeWet.gain.setTargetAtTime(0.2 + y * 0.75, now, 0.02);
    } else if (mode === 'bitcrush') {
      this.fxDriveWet.gain.setTargetAtTime(0.2 + x * 0.85, now, 0.02);
      this.fxDry.gain.setTargetAtTime(Math.max(0.15, 1 - x * 0.75), now, 0.02);
      this.fxFilter.frequency.setTargetAtTime(900 + y * 9000, now, 0.02);
    }
  }

  setPadPcm(padId, samples, sampleRate) {
    const ctx = this.ensureContext();
    const sr = sampleRate || ctx.sampleRate;
    const buf = ctx.createBuffer(1, samples.length, sr);
    buf.getChannelData(0).set(samples);
    this.padBuffers[padId] = buf;
    return buf;
  }

  getPadPcm(padId) {
    const buf = this.padBuffers[padId];
    if (!buf) return null;
    return { samples: new Float32Array(buf.getChannelData(0)), sampleRate: buf.sampleRate };
  }

  clearPadBuffer(padId) {
    delete this.padBuffers[padId];
  }

  loadSampleVoiceIntoPad(padId, keyId, bpm) {
    const ctx = this.ensureContext();
    const buf = generateDemoVoiceBuffer(ctx, keyId, bpm);
    this.padBuffers[padId] = buf;
    return buf;
  }

  async decodeAudioFileToPad(padId, file) {
    const ctx = this.ensureContext();
    const arr = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arr);
    // Mix down to mono Float32Array for consistent storage & waveform display
    const len = decoded.length;
    const mono = new Float32Array(len);
    const chs = decoded.numberOfChannels;
    for (let c = 0; c < chs; c++) {
      const d = decoded.getChannelData(c);
      for (let i = 0; i < len; i++) mono[i] += d[i] / chs;
    }
    return this.setPadPcm(padId, mono, decoded.sampleRate);
  }

  stopVocalNodes() {
    for (const n of this._activeVocalNodes) {
      try { n.stop(); } catch (e) {}
      try { n.disconnect(); } catch (e) {}
    }
    this._activeVocalNodes = [];
  }

  triggerOneShot(pad, state) {
    const ctx = this.ensureContext();
    const t = ctx.currentTime + 0.005;
    if (pad.mode === 'voice' && this.padBuffers[pad.id]) {
      const vSettings = pad.id === state.selectedVoicePadId ? state.vocal : { ...state.vocal, style: pad.vocalStyle || 'natural' };
      scheduleVocalPadBuffer(ctx, this.padBuffers[pad.id], pad, t, vSettings, state.bpm, 0, this.masterIn, this._activeVocalNodes);
      return;
    }
    if (pad.role === 'drums') playProKick(ctx, t, pad.volume ?? 0.9, pad.timbre, this.masterIn);
    else if (pad.role === 'bass') playProBass(ctx, getKeyById(state.keyId).root - 12, t, 0.35, pad.volume ?? 0.85, pad.timbre, this.masterIn);
    else if (pad.role === 'chords') {
      const key = getKeyById(state.keyId);
      playProChord(ctx, key.chords[0].map(s => key.root + s), t, 0.6, pad.volume ?? 0.8, pad.timbre, this.masterIn);
    } else {
      playProLead(ctx, getKeyById(state.keyId).root + 12, t, 0.45, pad.volume ?? 0.8, pad.timbre || 'sfx', this.masterIn);
    }
  }

  previewPadVoice(pad, state) {
    const buf = this.padBuffers[pad.id];
    if (!buf) return;
    const ctx = this.ensureContext();
    this.stopVocalNodes();
    const vSettings = pad.id === state.selectedVoicePadId ? state.vocal : { ...state.vocal, style: pad.vocalStyle || 'natural' };
    scheduleVocalPadBuffer(ctx, buf, pad, ctx.currentTime + 0.02, vSettings, state.bpm, 0, this.masterIn, this._activeVocalNodes);
  }

  playCountBeep(accent) {
    const ctx = this.ensureContext();
    playMetronomeClick(ctx, ctx.currentTime + 0.005, accent, this.masterIn);
  }

  // Compute which Arrangement Part is active at a given bar index
  getPartAtBar(state, barIdx) {
    if (!state.arrangement || state.arrangement.length === 0) return null;
    let acc = 0;
    for (let i = 0; i < state.arrangement.length; i++) {
      const part = state.arrangement[i];
      const len = part.bars || 4;
      if (barIdx < acc + len) {
        return { part, index: i, barInPart: barIdx - acc, partBars: len };
      }
      acc += len;
    }
    return null;
  }

  startPlayback(getState, onStep, onStop) {
    const ctx = this.ensureContext();
    this.stopPlayback();
    this.isPlaying = true;
    this._currentStep = 0;
    this._nextStepTime = ctx.currentTime + 0.05;

    const triggerVoicePads = (pads, when, barIdx, isPartStart, state) => {
      const latSec = (Number(state.mic?.latencyMs) || 0) / 1000;
      for (const pad of pads) {
        if (pad.mode !== 'voice') continue;
        const buf = this.padBuffers[pad.id];
        if (!buf) continue;
        const lb = Number(pad.loopBars ?? 4);
        const shouldFire = lb === 0 ? isPartStart : (barIdx % lb === 0);
        if (shouldFire) {
          const vSettings = pad.id === state.selectedVoicePadId ? state.vocal : { ...state.vocal, style: pad.vocalStyle || 'natural' };
          scheduleVocalPadBuffer(ctx, buf, pad, when, vSettings, state.bpm, latSec, this.masterIn, this._activeVocalNodes);
        }
      }
    };

    const lookahead = 0.12;
    this._timer = setInterval(() => {
      if (!this.isPlaying) return;
      const s = getState();
      const stepDur = (60 / s.bpm) / 4;
      const swing = Number(s.swing) || 0;
      const isSong = s.playMode === 'song' && s.arrangement?.length > 0;
      const totalSongBars = isSong ? s.arrangement.reduce((sum, p) => sum + (p.bars || 4), 0) : 4;
      const totalSteps = totalSongBars * 16;

      while (this._nextStepTime < ctx.currentTime + lookahead) {
        const step = this._currentStep;
        if (step >= totalSteps) {
          if (s.loop && !isSong) {
            this._currentStep = 0;
            continue;
          } else {
            this.stopPlayback();
            if (onStop) onStop();
            return;
          }
        }

        const barIdx = Math.floor(step / 16);
        const barStep = step % 16;
        const swingOff = (step % 2 === 1) ? swing * stepDur * 0.5 : 0;
        const when = this._nextStepTime + swingOff;

        let activePads;
        let partInfo = null;
        if (isSong) {
          partInfo = this.getPartAtBar(s, barIdx);
          const idSet = new Set(partInfo?.part?.padIds || []);
          activePads = s.pads.filter(p => idSet.has(p.id));
        } else {
          activePads = s.pads.filter(p => p.active);
        }

        if (s.metronome && barStep % 4 === 0) {
          playMetronomeClick(ctx, when, barStep === 0, this.masterIn);
        }

        if (barStep === 0) {
          const isPartStart = isSong ? (partInfo?.barInPart === 0) : (barIdx === 0);
          triggerVoicePads(activePads, when, barIdx, isPartStart, s);
          if (isSong && barIdx === 0 && this.padBuffers['__full_song_vocal__'] && !this._muteFullSongVocal) {
            const fullPad = { id: '__full_song_vocal__', volume: 0.96, pitch: 1.0, trimStart: 0, trimEnd: 1, vocalStyle: s.vocal.style };
            const latSec = (Number(s.mic?.latencyMs) || 0) / 1000;
            scheduleVocalPadBuffer(ctx, this.padBuffers['__full_song_vocal__'], fullPad, when, s.vocal, s.bpm, latSec, this.masterIn, this._activeVocalNodes);
          }
        }

        for (const pad of activePads) {
          schedulePadStep(ctx, pad, step, when, stepDur, s, this.masterIn);
        }

        const uiDelay = Math.max(0, (when - ctx.currentTime) * 1000);
        const snapPartIdx = partInfo ? partInfo.index : -1;
        setTimeout(() => {
          if (this.isPlaying && onStep) onStep(step, totalSteps, snapPartIdx);
        }, uiDelay);

        this._nextStepTime += stepDur;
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

  // --- PRO MICROPHONE RECORDING (Up to 120s Free-Length, 85Hz HPF, Input Gain, Auto-Normalize) ---
  async startMicRecording(micSettings) {
    const ctx = this.ensureContext();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Microphone is not supported in this browser.');
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          autoGainControl: false,
          echoCancellation: !!micSettings?.noiseFilter,
          noiseSuppression: !!micSettings?.noiseFilter,
        }
      });
    } catch (e) {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    }

    this._stream = stream;
    this._micSource = ctx.createMediaStreamSource(stream);

    // 85Hz High-Pass Filter to cut desk rumble & breath pops
    this._micHpf = ctx.createBiquadFilter();
    this._micHpf.type = 'highpass';
    this._micHpf.frequency.value = micSettings?.hpf85 ? 85 : 20;

    // Input Gain
    this._micGain = ctx.createGain();
    this._micGain.gain.value = Number(micSettings?.inputGain) || 1.2;

    this._micAnalyser = ctx.createAnalyser();
    this._micAnalyser.fftSize = 1024;

    this._recChunks = [];
    this._recCollected = 0;
    this._recSampleRate = ctx.sampleRate;
    this._recMaxSamples = ctx.sampleRate * 300; // 300s (5 min) max

    this._micProc = ctx.createScriptProcessor(2048, 1, 1);
    this._micProc.onaudioprocess = (ev) => {
      if (!this.isRecording) return;
      if (this._recCollected >= this._recMaxSamples) return;
      const inp = ev.inputBuffer.getChannelData(0);
      this._recChunks.push(new Float32Array(inp));
      this._recCollected += inp.length;
    };

    this._micSink = ctx.createGain();
    this._micSink.gain.value = 0;

    this._micSource.connect(this._micHpf);
    this._micHpf.connect(this._micGain);
    this._micGain.connect(this._micAnalyser);
    this._micGain.connect(this._micProc);
    this._micProc.connect(this._micSink);
    this._micSink.connect(ctx.destination);

    this.isRecording = true;
    return this._micAnalyser;
  }

  updateLiveMicGain(val) {
    if (this._micGain && this.ctx) {
      this._micGain.gain.setTargetAtTime(Number(val) || 1.0, this.ctx.currentTime, 0.02);
    }
  }

  stopMicRecording(padId, autoNormalize = true) {
    this.isRecording = false;
    for (const node of [this._micProc, this._micGain, this._micHpf, this._micSource, this._micSink]) {
      if (node) { try { node.disconnect(); } catch (e) {} }
    }
    if (this._micProc) this._micProc.onaudioprocess = null;
    this._micProc = this._micGain = this._micHpf = this._micSource = this._micSink = this._micAnalyser = null;

    if (this._stream) {
      this._stream.getTracks().forEach(t => t.stop());
      this._stream = null;
    }

    const totalLen = this._recChunks.reduce((acc, c) => acc + c.length, 0);
    if (totalLen < 256) return null;

    const merged = new Float32Array(totalLen);
    let off = 0;
    for (const c of this._recChunks) {
      merged.set(c, off);
      off += c.length;
    }
    this._recChunks = [];

    // Auto-Normalize cleanly to -1 dBFS (0.89)
    if (autoNormalize) {
      let peak = 0;
      for (let i = 0; i < merged.length; i++) {
        const a = Math.abs(merged[i]);
        if (a > peak) peak = a;
      }
      if (peak > 0.004) {
        const scale = Math.min(8.0, 0.89 / peak);
        for (let i = 0; i < merged.length; i++) merged[i] *= scale;
      }
    }

    return this.setPadPcm(padId, merged, this._recSampleRate);
  }
}

// --- REAL AUDIO ANALYSIS FOR GROK PRODUCER BOT ---
export function analyzeSongMix(state, padBuffers) {
  const activePads = state.pads.filter(p => p.active);
  const recordedIds = Object.keys(padBuffers || {});
  const padStats = [];

  for (const id of recordedIds) {
    const buf = padBuffers[id];
    if (!buf) continue;
    const d = buf.getChannelData(0);
    let peak = 0;
    let sumSq = 0;
    const stride = Math.max(1, Math.floor(d.length / 24000));
    let count = 0;
    for (let i = 0; i < d.length; i += stride) {
      const v = d[i];
      const a = Math.abs(v);
      if (a > peak) peak = a;
      sumSq += v * v;
      count++;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, count));
    const peakDb = peak > 0.0001 ? 20 * Math.log10(peak) : -60;
    const rmsDb = rms > 0.0001 ? 20 * Math.log10(rms) : -60;
    const padObj = state.pads.find(p => p.id === id);
    padStats.push({
      id,
      name: id === '__full_song_vocal__' ? 'Full-Song Lyrics Track' : (padObj ? padObj.name : id),
      duration: buf.duration,
      peakDb: Number(peakDb.toFixed(1)),
      rmsDb: Number(rmsDb.toFixed(1)),
      quiet: rmsDb < -22,
      hot: peakDb > -1.0,
    });
  }

  return {
    isPureMic: state.packId === 'real_mic',
    bpm: state.bpm,
    patternCount: (state.arrangement || []).length,
    activePadCount: activePads.length,
    recordedCount: padStats.length,
    padStats,
    hasFullLyricsTrack: !!padBuffers?.['__full_song_vocal__'],
  };
}
