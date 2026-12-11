import * as THREE from '../lib/three.module.min.js';
import { CARS, DRIVERS, EVENTS, ACHIEVEMENTS, QUICK_PRIZE, eventPrize, levelOf, byId } from './data.js';
import { save, persist, buildOf } from './save.js';
import { Garage } from './garage.js';
import { Race } from './race.js';
import { initInput, readInput, requestTilt, steeringHint } from './input.js';
import { startAudio, setVolume, setMusic, driveAudio, silence } from './audio.js';
import { initUI, show, drawHud, showResults, setMinimap, careerEvent, formatTime } from './ui.js';

const QUALITY = { low: 0.6, medium: 1, high: Math.min(devicePixelRatio, 2) };
const SHADOW_SIZE = { low: 1024, medium: 2048, high: 4096 };
const RESULTS_DELAY = 2.5;

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('view'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const garage = new Garage(renderer, () => !race);
let race = null, config = null, paused = false, reported = false, last = performance.now();

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  garage.frame(innerWidth, innerHeight);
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
  setMusic(save.music);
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
  race = new Race(renderer, config, byId(DRIVERS, save.driver), car, buildOf(car), { shadowSize: SHADOW_SIZE[save.quality], autoGas: save.autoGas, vibrate: save.vibrate, view: save.view });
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

// Turns the finished event into stars, credits, XP, lifetime stats and any newly earned achievements.
function report() {
  reported = true;
  silence();
  const outcome = race.result(), { tally, style, bestLap: best } = race.player, career = config.event !== undefined, stats = save.stats;
  const earned = new Set(ACHIEVEMENTS.filter((a) => a.test(stats))), levelBefore = levelOf(save.xp), scored = !['trial', 'free'].includes(config.mode);
  const prize = scored ? (career ? eventPrize(config.event, outcome.stars) : QUICK_PRIZE * outcome.stars) + Math.round(style / 10) : 0;
  const xp = scored ? 100 + outcome.stars * 150 + Math.round(style / 20) : 20;
  if (career) save.stars[config.event] = Math.max(save.stars[config.event] ?? 0, outcome.stars);
  const key = `${config.track}-${config.night ? 'night' : 'day'}`, record = Math.min(save.bestLap[key] ?? Infinity, best ?? Infinity);
  if (Number.isFinite(record)) save.bestLap[key] = record;
  save.credits += prize;
  save.xp += xp;
  stats.events++;
  stats.wins += outcome.place === 1 ? 1 : 0;
  stats.escapes += config.mode === 'pursuit' && outcome.stars ? 1 : 0;
  stats.topSpeed = Math.max(stats.topSpeed, tally.topSpeed);
  stats.distance += tally.distance / 1000;
  stats.stars = Object.values(save.stars).reduce((sum, count) => sum + count, 0);
  for (const name of ['nearMisses', 'drift', 'takedowns', 'perfectStarts', 'draft']) stats[name] += tally[name];
  persist();
  const order = race.standings(), awards = ACHIEVEMENTS.filter((a) => a.test(stats) && !earned.has(a)).map((a) => `Achievement: ${a.name}`);
  showResults({
    title: outcome.title, starCount: scored ? outcome.stars : null,
    rows: order.length > 1 ? order.map((r, k) => ({ place: k + 1, name: r.name, car: r.car, time: r.outAt !== undefined ? 'Out' : r.finish !== null ? formatTime(r.finish) : config.mode === 'elimination' ? 'Winner' : 'Racing', me: r.isPlayer })) : [],
    lines: [prize ? `+${prize.toLocaleString()} credits` : '', `+${xp} XP`, levelOf(save.xp) > levelBefore ? `Driver level ${levelOf(save.xp)}` : '', style ? `Style ${Math.round(style).toLocaleString()}` : '',
      tally.nearMisses ? `${tally.nearMisses} near misses` : '', tally.takedowns ? `${tally.takedowns} takedowns` : '', `Top speed ${Math.round(tally.topSpeed)} km/h`,
      best ? `Best lap ${formatTime(best)}` : '', Number.isFinite(record) ? `Map record ${formatTime(record)}` : '', ...awards].filter(Boolean),
    canNext: career && outcome.stars > 0 && config.event + 1 < EVENTS.length,
  });
}

// Minimap dots: rivals red, police blue, nitro cyan, the player on top in yellow.
function dots() {
  return [
    ...race.pickups.filter((can) => can.mesh.visible).map((can) => ({ mesh: can.mesh, color: '#37c8ff', size: 2 })),
    ...race.racers.filter((r) => !r.isPlayer && r.outAt === undefined).map((r) => ({ mesh: r.mesh, color: '#d8243c', size: 3.5 })),
    ...race.cops.map((cop) => ({ mesh: cop.mesh, color: '#3d7bff', size: 4 })),
    { mesh: race.player.mesh, color: '#f2b705', size: 5 },
  ];
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (race) {
    if (!paused) {
      race.update(dt, readInput());
      if (!reported) {
        const hud = race.hud();
        drawHud(hud, dots(), race.state === 'countdown' ? steeringHint() : '');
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
  showCar: (car, build) => garage.show(car, build),
  start,
  pause: togglePause,
  restart: () => start(config),
  next: () => start(careerEvent(config.event + 1)),
  quit: () => { endRace(); show('home'); },
  settings: applySettings,
  click: () => { startAudio(save.volume); requestTilt(); },
});
const saved = byId(CARS, save.car);
garage.show(saved, buildOf(saved));
addEventListener('resize', resize);
applySettings();
requestAnimationFrame(frame);
