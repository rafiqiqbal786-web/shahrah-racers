// Synthesised sound: engine, tyre skid, wind, impacts and countdown beeps. No audio files.

let ctx, master, engine, skid, wind;

function noiseSource() {
  const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  source.start();
  return source;
}

function noiseVoice(type, frequency) {
  const filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  filter.type = type;
  filter.frequency.value = frequency;
  gain.gain.value = 0;
  noiseSource().connect(filter).connect(gain).connect(master);
  return { filter, gain };
}

// Must be called from a click: browsers only allow audio to start on a user gesture.
export function startAudio(volume) {
  if (ctx) return;
  ctx = new AudioContext();
  master = ctx.createGain();
  master.gain.value = volume;
  master.connect(ctx.destination);

  const filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  filter.type = 'lowpass';
  gain.gain.value = 0;
  filter.connect(gain).connect(master);
  const voices = [['sawtooth', 1], ['square', 0.5], ['sawtooth', 2.01]].map(([type, ratio]) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.connect(filter);
    osc.start();
    return { osc, ratio };
  });
  engine = { voices, filter, gain };
  skid = noiseVoice('bandpass', 1900);
  wind = noiseVoice('lowpass', 500);
}

export function setVolume(volume) {
  if (master) master.gain.value = volume;
}

// rpm, throttle, slip and speed are all 0..1.
export function driveAudio({ rpm, throttle, slip, speed, boost }) {
  if (!ctx) return;
  const now = ctx.currentTime, base = 48 + rpm * 150;
  for (const { osc, ratio } of engine.voices) osc.frequency.setTargetAtTime(base * ratio, now, 0.04);
  engine.filter.frequency.setTargetAtTime(500 + rpm * 2600 + throttle * 900, now, 0.05);
  engine.gain.gain.setTargetAtTime(0.07 + throttle * 0.09, now, 0.08);
  skid.gain.gain.setTargetAtTime(Math.min(0.25, slip * 0.3), now, 0.05);
  wind.gain.gain.setTargetAtTime(speed * speed * 0.3 + (boost ? 0.15 : 0), now, 0.1);
  wind.filter.frequency.setTargetAtTime(400 + speed * 1400, now, 0.1);
}

export function silence() {
  if (!ctx) return;
  for (const gain of [engine.gain, skid.gain, wind.gain]) gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
}

export function beep(frequency, seconds) {
  if (!ctx) return;
  const osc = ctx.createOscillator(), gain = ctx.createGain(), now = ctx.currentTime;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.25, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  osc.connect(gain).connect(master);
  osc.start();
  osc.stop(now + seconds);
}

export function thump(strength) {
  if (!ctx) return;
  const filter = ctx.createBiquadFilter(), gain = ctx.createGain(), source = noiseSource(), now = ctx.currentTime;
  filter.type = 'lowpass';
  filter.frequency.value = 300;
  gain.gain.setValueAtTime(Math.min(0.8, strength), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  source.connect(filter).connect(gain).connect(master);
  source.stop(now + 0.3);
}
