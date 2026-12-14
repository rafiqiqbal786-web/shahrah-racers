// Synthesised sound: an engine with a character per car (turbo whistle, blow-off, exhaust crackle), tyre skid, wind,
// siren, impacts, beeps and a music loop. No audio files.
import { ENGINES } from './data.js';

// tune: the engine character now playing. gear and throttle: as they were on the last frame, to hear shifts and lifts.
let ctx, master, noise, engine, turbo, skid, wind, rain, siren, music, tune = null, gear = 0, throttle = 0;

const TEMPO = 0.117, BASS = [55, 55, 65.4, 55, 73.4, 55, 82.4, 65.4, 55, 55, 98, 82.4, 73.4, 65.4, 55, 49];

// One second of white noise, shared by every hiss, rumble and crack.
function noiseSource() {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = ctx.createBufferSource();
  source.buffer = noise;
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
  // Four oscillators, each with its own level, tuned by setEngine. A slow oscillator wobbles the loudness for uneven-firing engines.
  const voices = Array.from({ length: 4 }, () => {
    const osc = ctx.createOscillator(), level = ctx.createGain();
    osc.connect(level).connect(filter);
    osc.start();
    return { osc, level, ratio: 1 };
  });
  const lump = { osc: ctx.createOscillator(), depth: ctx.createGain() };
  lump.depth.gain.value = 0;
  lump.osc.connect(lump.depth).connect(gain.gain);
  lump.osc.start();
  engine = { voices, filter, gain, lump };
  turbo = { osc: ctx.createOscillator(), gain: ctx.createGain() };
  turbo.gain.gain.value = 0;
  turbo.osc.connect(turbo.gain).connect(master);
  turbo.osc.start();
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

function setEngine(next) {
  tune = next;
  engine.voices.forEach((voice, k) => {
    const [type, ratio, level] = tune.voices[k] ?? ['sine', 1, 0];
    voice.osc.type = type;
    voice.ratio = ratio;
    voice.level.gain.value = level;
  });
}

// Short burst of filtered noise starting at time `at`: impacts, blow-off valves, exhaust pops.
function burst(type, frequency, level, seconds, at = ctx.currentTime) {
  const filter = ctx.createBiquadFilter(), gain = ctx.createGain(), source = noiseSource();
  filter.type = type;
  filter.frequency.value = frequency;
  gain.gain.setValueAtTime(level, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + seconds);
  source.connect(filter).connect(gain).connect(master);
  source.stop(at + seconds + 0.05);
}

// Lifting off or changing up at high revs: turbo engines dump their boost with a hiss, and unburnt fuel crackles in the exhaust.
function overrun(now) {
  if (tune.turbo > 0.3) burst('highpass', 3200, 0.1 * tune.turbo, 0.28, now);
  if (Math.random() > tune.pops) return;
  for (let k = 0, at = now + 0.06; k < 2 + Math.random() * 4; k++, at += 0.05 + Math.random() * 0.07) burst('lowpass', 500 + Math.random() * 900, 0.3, 0.06, at);
}

// rpm, throttle, slip and speed are all 0..1. engine: key of ENGINES, voice: the car's own pitch, gear: the gear shown on
// the HUD. siren: police nearby. rain: falling on the car.
export function driveAudio({ rpm, gear: nowGear, engine: key, throttle: nowThrottle, slip, speed, boost, voice, siren: wail, rain: wet }) {
  if (!ctx) return;
  if (tune !== ENGINES[key]) setEngine(ENGINES[key]);
  const now = ctx.currentTime, base = (48 + rpm * 150) * voice, changedUp = nowGear > gear, lifted = nowThrottle < 0.5 && throttle >= 0.5;
  if ((changedUp || lifted) && rpm > 0.55) overrun(now);
  // A gear change cuts the power for an instant.
  if (changedUp) engine.gain.gain.setValueAtTime(0.02, now);
  gear = nowGear;
  throttle = nowThrottle;
  siren.osc.frequency.setTargetAtTime(now % 1 < 0.5 ? 650 : 880, now, 0.05);
  siren.gain.gain.setTargetAtTime(wail ? 0.05 : 0, now, 0.1);
  for (const { osc, ratio } of engine.voices) osc.frequency.setTargetAtTime(base * ratio, now, 0.04);
  engine.lump.osc.frequency.setTargetAtTime(base / 2, now, 0.04);
  engine.lump.depth.gain.setTargetAtTime(tune.lump * (0.02 + nowThrottle * 0.04), now, 0.08);
  engine.filter.frequency.setTargetAtTime(500 + rpm * 2600 + nowThrottle * 900, now, 0.05);
  engine.gain.gain.setTargetAtTime(0.045 + nowThrottle * 0.055, now, 0.08);
  turbo.osc.frequency.setTargetAtTime(1800 + rpm * 4200, now, 0.2);
  turbo.gain.gain.setTargetAtTime(tune.turbo * nowThrottle * rpm * rpm * 0.03, now, 0.25);
  skid.gain.gain.setTargetAtTime(Math.min(0.25, slip * 0.3), now, 0.05);
  wind.gain.gain.setTargetAtTime(speed * speed * 0.3 + (boost ? 0.15 : 0), now, 0.1);
  wind.filter.frequency.setTargetAtTime(400 + speed * 1400, now, 0.1);
  rain.gain.gain.setTargetAtTime(wet ? 0.07 + speed * 0.05 : 0, now, 0.3);
}

export function silence() {
  if (!ctx) return;
  for (const gain of [engine.gain, engine.lump.depth, turbo.gain, skid.gain, wind.gain, rain.gain, siren.gain]) gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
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
  if (ctx) burst('lowpass', 140, 0.9, 3, ctx.currentTime + 0.3);
}

export function thump(strength) {
  if (ctx) burst('lowpass', 300, Math.min(0.8, strength), 0.25);
}

// Glass and plastic breaking: a lamp or the windscreen going in a crash.
export function smash() {
  if (ctx) burst('highpass', 4200, 0.35, 0.22);
}
