import * as THREE from '../lib/three.module.min.js';
import { CARS, DRIVERS, STAGES, PRIZE_SHARE, QUICK_PRIZE, stagePrize, byId } from './data.js';
import { save, persist } from './save.js';
import { Garage } from './garage.js';
import { Race } from './race.js';
import { initInput, readInput, requestTilt, steeringHint } from './input.js';
import { startAudio, setVolume, driveAudio, silence } from './audio.js';
import { initUI, show, drawHud, showResults, setMinimap, paintOf, formatTime } from './ui.js';

const QUALITY = { low: 0.6, medium: 1, high: Math.min(devicePixelRatio, 2) };
const SHADOW_SIZE = { low: 1024, medium: 2048, high: 4096 };
const RESULTS_DELAY = 2.5;

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const garage = new Garage(renderer);
let race = null, config = null, paused = false, reported = false, last = performance.now();

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  for (const camera of [garage.camera, race?.camera]) {
    if (!camera) continue;
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
}

function applySettings() {
  renderer.setPixelRatio(QUALITY[save.quality]);
  resize();
  setVolume(save.volume);
}

function endRace() {
  race?.dispose();
  race = null;
  silence();
}

function start(next) {
  endRace();
  config = next;
  const car = byId(CARS, save.car);
  race = new Race(renderer, config, byId(DRIVERS, save.driver), car, paintOf(car), SHADOW_SIZE[save.quality]);
  setMinimap(race.track);
  paused = reported = false;
  resize();
  show('hud');
}

function togglePause() {
  if (!race || reported) return;
  paused = !paused;
  show(paused ? 'pause' : 'hud');
  if (paused) silence();
}

function report() {
  reported = true;
  silence();
  const order = race.standings(), place = order.indexOf(race.player) + 1, best = race.player.bestLap;
  const share = PRIZE_SHARE[place - 1] ?? 0.1, podium = place <= PRIZE_SHARE.length;
  let prize = 0, title = `Finished P${place}`;
  if (config.mode === 'career') {
    prize = Math.round(stagePrize(config.stage) * share);
    title = podium ? `Stage ${config.stage + 1} cleared · P${place}` : `P${place} · finish in the top 3 to advance`;
    if (podium) {
      save.medals[config.stage] = Math.min(save.medals[config.stage] ?? place, place);
      save.stage = Math.max(save.stage, Math.min(config.stage + 1, STAGES.length - 1));
    }
  } else if (config.mode === 'quick') {
    prize = Math.round(QUICK_PRIZE * (config.difficulty + 1) * share);
  } else {
    title = 'Time trial complete';
  }
  const key = `${config.track}-${config.night ? 'night' : 'day'}`, record = Math.min(save.bestLap[key] ?? Infinity, best ?? Infinity);
  if (Number.isFinite(record)) save.bestLap[key] = record;
  save.credits += prize;
  persist();
  showResults({
    title,
    rows: order.map((r, k) => ({ place: k + 1, name: r.name, car: r.car, time: r.finish === null ? 'Racing' : formatTime(r.finish), me: r.isPlayer })),
    reward: [prize ? `+${prize.toLocaleString()} credits` : '', best ? `Best lap ${formatTime(best)}` : '', Number.isFinite(record) ? `Map record ${formatTime(record)}` : ''].filter(Boolean).join(' · '),
    canNext: config.mode === 'career' && podium && config.stage + 1 < STAGES.length,
  });
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (race) {
    if (!paused) {
      race.update(dt, readInput());
      if (!reported) {
        const hud = race.hud();
        drawHud(hud, race.racers, race.state === 'countdown' ? steeringHint() : '');
        driveAudio(race.sound(hud.rpm));
        if (race.state === 'finished' && race.clock - race.player.finish > RESULTS_DELAY) report();
      }
    }
    renderer.render(race.scene, race.camera);
  } else {
    garage.update(dt);
    renderer.render(garage.scene, garage.camera);
  }
  requestAnimationFrame(frame);
}

initInput((action) => (action === 'pause' ? togglePause() : race?.action(action)));
initUI({
  showCar: (car, paint) => garage.show(car, paint),
  start,
  pause: togglePause,
  restart: () => start(config),
  next: () => start({ mode: 'career', stage: config.stage + 1, traffic: true, ...STAGES[config.stage + 1] }),
  quit: () => { endRace(); show('home'); },
  settings: applySettings,
  click: () => { startAudio(save.volume); requestTilt(); },
});
const saved = byId(CARS, save.car);
garage.show(saved, paintOf(saved));
addEventListener('resize', resize);
applySettings();
requestAnimationFrame(frame);
