// Synthesised sound: engine, tyre skid, wind, siren, impacts, beeps and a music loop. No audio files.

let ctx, master, engine, skid, wind, rain, siren, music;

const TEMPO = 0.117, BASS = [55, 55, 65.4, 55, 73.4, 55, 82.4, 65.4, 55, 55, 98, 82.4, 73.4, 65.4, 55, 49];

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
  rain = noiseVoice('highpass', 2600);

  siren = { osc: ctx.createOscillator(), gain: ctx.createGain() };
  siren.osc.type = 'square';
  siren.gain.gain.value = 0;
  siren.osc.connect(siren.gain).connect(master);
  siren.osc.start();

  music = { gain: ctx.createGain(), step: 0, at: ctx.currentTime + 0.1 };
  music.gain.gain.value = musicVolume;
  music.gain.connect(ctx.destination);
  setInterval(scheduleMusic, 90);
}

function tone(type, frequency, at, seconds, level, slideTo) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, at);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, at + seconds);
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  osc.connect(gain).connect(music.gain);
  osc.start(at);
  osc.stop(at + seconds);
}

// Driving synth loop: a sixteen-step bass line with a kick on every beat and an off-beat stab.
function scheduleMusic() {
  while (music.at < ctx.currentTime + 0.3) {
    const step = music.step++ % 32, note = BASS[step % 16] * (step >= 16 ? 1.5 : 1);
    tone('sawtooth', note, music.at, TEMPO * 0.9, 0.16);
    if (step % 4 === 0) tone('sine', 150, music.at, 0.16, 0.5, 40);
    if (step % 4 === 2) tone('square', note * 4, music.at, 0.05, 0.05);
    music.at += TEMPO;
  }
}

let musicVolume = 0;

export function setMusic(volume) {
  musicVolume = volume;
  if (music) music.gain.gain.value = volume;
}

export function setVolume(volume) {
  if (master) master.gain.value = volume;
}

// rpm, throttle, slip and speed are all 0..1. voice scales the engine pitch per car. siren: police nearby. rain: falling on the car.
export function driveAudio({ rpm, throttle, slip, speed, boost, voice, siren: wail, rain: wet }) {
  if (!ctx) return;
  const now = ctx.currentTime, base = (48 + rpm * 150) * voice;
  siren.osc.frequency.setTargetAtTime(now % 1 < 0.5 ? 650 : 880, now, 0.05);
  siren.gain.gain.setTargetAtTime(wail ? 0.05 : 0, now, 0.1);
  for (const { osc, ratio } of engine.voices) osc.frequency.setTargetAtTime(base * ratio, now, 0.04);
  engine.filter.frequency.setTargetAtTime(500 + rpm * 2600 + throttle * 900, now, 0.05);
  engine.gain.gain.setTargetAtTime(0.07 + throttle * 0.09, now, 0.08);
  skid.gain.gain.setTargetAtTime(Math.min(0.25, slip * 0.3), now, 0.05);
  wind.gain.gain.setTargetAtTime(speed * speed * 0.3 + (boost ? 0.15 : 0), now, 0.1);
  wind.filter.frequency.setTargetAtTime(400 + speed * 1400, now, 0.1);
  rain.gain.gain.setTargetAtTime(wet ? 0.07 + speed * 0.05 : 0, now, 0.3);
}

export function silence() {
  if (!ctx) return;
  for (const gain of [engine.gain, skid.gain, wind.gain, rain.gain, siren.gain]) gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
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

// Two rising notes: pickups, checkpoints and bonuses.
export function chime() {
  beep(880, 0.12);
  setTimeout(() => beep(1320, 0.18), 90);
}

// Two-tone car horn.
export function horn() {
  if (!ctx) return;
  const gain = ctx.createGain(), now = ctx.currentTime;
  gain.gain.setValueAtTime(0.14, now + 0.36);
  gain.gain.linearRampToValueAtTime(0, now + 0.44);
  gain.connect(master);
  for (const frequency of [415, 520]) {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = frequency;
    osc.connect(gain);
    osc.start();
    osc.stop(now + 0.45);
  }
}

// Long low rumble after a lightning strike.
export function thunder() {
  if (!ctx) return;
  const filter = ctx.createBiquadFilter(), gain = ctx.createGain(), source = noiseSource(), now = ctx.currentTime;
  filter.type = 'lowpass';
  filter.frequency.value = 140;
  gain.gain.setValueAtTime(0.9, now + 0.3);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 3);
  source.connect(filter).connect(gain).connect(master);
  source.stop(now + 3.1);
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
