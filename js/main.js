import * as THREE from '../lib/three.module.min.js';
import { CARS, DRIVERS, EVENTS, ACHIEVEMENTS, PHOTO_FILTERS, QUICK_PRIZE, DAILY_BONUS, eventPrize, levelOf, byId } from './data.js';
import { save, persist, buildOf, loadGhost, storeGhost } from './save.js';
import { Garage } from './garage.js';
import { Race } from './race.js';
import { Post } from './post.js';
import { viewSize, dragOf, fitPage } from './screen.js';
import { initInput, readInput, requestTilt, lockLandscape, controlsHint, driftHint } from './input.js';
import { startAudio, setVolume, setMusic, driveAudio, silence } from './audio.js';
import { initUI, show, drawHud, showResults, setMinimap, careerEvent, formatTime, today } from './ui.js';
import { BOARDS, record } from './boards.js';
import { bankTasks } from './daily.js';
import { drawLens } from './lens.js';
import { loadModels } from './models.js';

// Pixels drawn per screen point. Every level stays above 1 on a phone screen so the picture is never blurry;
// the lower levels save their time on shadows and glow instead.
const QUALITY = { low: Math.min(devicePixelRatio, 1.25), medium: Math.min(devicePixelRatio, 1.6), high: Math.min(devicePixelRatio, 2) };
const SHADOW_SIZE = { low: 512, medium: 1024, high: 2048 };
const RESULTS_DELAY = 2.5;
// Phones that cannot hold SMOOTH_FPS over PROBE seconds of racing are stepped down one graphics level.
const SMOOTH_FPS = 30, PROBE = 6, STEP_DOWN = { high: 'medium', medium: 'low' };
const MIRROR = { top: 112, left: 0.35, width: 0.3, aspect: 3.2 };

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('stage'), antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const post = new Post(renderer);
const garage = new Garage(renderer, () => !race);
const canvas = renderer.domElement;
// photo: the photo-mode camera ({ yaw, pitch, zoom, look }) while it is open. ghost: the stored best lap a time trial started with.
let race = null, config = null, paused = false, reported = false, photo = null, ghost = null, last = performance.now(), probe = { frames: 0, time: 0 };

function resize() {
  fitPage();
  const { width, height } = viewSize();
  renderer.setSize(width, height, false);
  post.resize(save.quality !== 'low');
  garage.frame(width, height);
  for (const camera of [garage.camera, race?.camera]) {
    if (!camera) continue;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  }
}

function applySettings() {
  renderer.setPixelRatio(QUALITY[save.quality]);
  resize();
  setVolume(save.volume);
  setMusic(save.music);
}

// A slow frame rate feels like slow steering, so a struggling phone trades picture quality for speed by itself.
function watchSpeed(seconds) {
  // A long gap is the page coming back from the background, not a slow phone.
  if (seconds > 0.5) probe = { frames: 0, time: 0 };
  probe.frames++;
  probe.time += seconds;
  if (probe.time < PROBE) return;
  if (probe.frames / probe.time < SMOOTH_FPS && STEP_DOWN[save.quality] && matchMedia('(pointer: coarse)').matches) {
    save.quality = STEP_DOWN[save.quality];
    persist();
    document.getElementById('quality').value = save.quality;
    applySettings();
  }
  probe = { frames: 0, time: 0 };
}

// Free ride has no finish, so what was done in it is banked when the player leaves.
function endRace() {
  if (race && !reported && config.mode === 'free') report(false);
  race?.dispose();
  race = null;
  silence();
}

function start(next) {
  endRace();
  config = next;
  const car = byId(CARS, save.car);
  ghost = config.mode === 'trial' ? loadGhost(config.track) : null;
  race = new Race(renderer, config, byId(DRIVERS, save.driver), car, buildOf(car), { shadowSize: SHADOW_SIZE[save.quality], autoGas: save.autoGas, assist: save.assist, vibrate: save.vibrate, mirror: save.mirror, view: save.view, ghost, launch: start });
  setMinimap(race.track);
  paused = reported = false;
  document.body.classList.toggle('drag', config.mode === 'drag');
  document.getElementById('gasPad').textContent = config.mode === 'drag' ? 'SHIFT' : 'GAS';
  resize();
  show('hud');
}

function togglePause() {
  if (!race || reported) return;
  if (photo) return setPhoto(false);
  paused = !paused;
  show(paused ? 'pause' : 'hud');
  if (paused) silence();
}

// Photo mode: the paused race seen through a camera the player drags round the car.
function setPhoto(on) {
  photo = on ? { yaw: race.player.mesh.rotation.y + 2.4, pitch: 0.2, zoom: 7, look: 0 } : null;
  canvas.style.filter = '';
  show(on ? 'photo' : 'pause');
}

function nextLook() {
  photo.look = (photo.look + 1) % PHOTO_FILTERS.length;
  canvas.style.filter = PHOTO_FILTERS[photo.look][1];
  return PHOTO_FILTERS[photo.look][0];
}

// Saves the current view, with the chosen look and the game's name in the corner, as a picture file.
function snap() {
  const picture = document.createElement('canvas'), g = picture.getContext('2d'), link = document.createElement('a');
  post.render(race.scene, race.camera);
  picture.width = canvas.width;
  picture.height = canvas.height;
  g.filter = PHOTO_FILTERS[photo.look][1];
  g.drawImage(canvas, 0, 0);
  g.filter = 'none';
  g.font = `600 ${Math.round(picture.height * 0.04)}px Teko, sans-serif`;
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.textAlign = 'right';
  g.fillText('SHAHRAH RACERS', picture.width - picture.height * 0.03, picture.height * 0.97);
  picture.toBlob((blob) => {
    link.href = URL.createObjectURL(blob);
    link.download = `shahrah-racers-${Date.now()}.jpg`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }, 'image/jpeg', 0.92);
  save.stats.photos++;
  persist();
}

// Turns the finished event into stars, credits, XP, lifetime stats, leaderboard entries, daily tasks and any newly
// earned achievements. results: show the results screen.
function report(results = true) {
  reported = true;
  silence();
  const outcome = race.result(), { tally, score, combo, bestLap: best } = race.player, career = config.event !== undefined, daily = config.daily !== undefined, stats = save.stats;
  const earned = new Set(ACHIEVEMENTS.filter((a) => a.test(stats))), levelBefore = levelOf(save.xp), scored = !['trial', 'free'].includes(config.mode);
  const prize = (scored ? (career ? eventPrize(config.event, outcome.stars) : QUICK_PRIZE * outcome.stars) * (daily ? DAILY_BONUS : 1) : 0) + (config.mode === 'trial' ? 0 : Math.round(score / 40));
  const xp = scored ? 100 + outcome.stars * 150 + Math.round(score / 80) : 20;
  if (career) save.stars[config.event] = Math.max(save.stars[config.event] ?? 0, outcome.stars);
  if (daily) {
    if (save.daily.date !== config.daily) save.daily = { date: config.daily, stars: 0 };
    stats.dailies += outcome.stars > 0 && save.daily.stars === 0 ? 1 : 0;
    save.daily.stars = Math.max(save.daily.stars, outcome.stars);
  }
  if (race.ghost && race.ghost.best !== ghost) storeGhost(config.track, race.ghost.best);
  const key = `${config.track}-${config.light}`, lapRecord = Math.min(save.bestLap[key] ?? Infinity, best ?? Infinity);
  if (Number.isFinite(lapRecord)) save.bestLap[key] = lapRecord;
  save.credits += prize;
  save.xp += xp;
  stats.events++;
  stats.wins += outcome.place === 1 ? 1 : 0;
  const escapes = tally.escapes + (config.mode === 'pursuit' && outcome.stars ? 1 : 0), carName = byId(CARS, save.car).name;
  stats.escapes += escapes;
  stats.dragWins += config.mode === 'drag' && outcome.place === 1 ? 1 : 0;
  stats.weather += config.weather === 'clear' ? 0 : 1;
  stats.topSpeed = Math.max(stats.topSpeed, tally.topSpeed);
  stats.bestScore = Math.max(stats.bestScore, Math.round(score));
  stats.bestCombo = Math.max(stats.bestCombo, combo.best);
  stats.distance += tally.distance / 1000;
  stats.stars = Object.values(save.stars).reduce((sum, count) => sum + count, 0);
  for (const name of ['nearMisses', 'drift', 'takedowns', 'perfectStarts', 'draft']) stats[name] += tally[name];
  // Leaderboards: each result that makes the player's best on this map is entered and its place reported.
  const entries = [['lap', best], ['speed', Math.round(tally.topSpeed)], ['rush', config.mode === 'rush' ? Math.round(score) : 0], ['drift', config.mode === 'drift' ? Math.round(tally.drift) : 0]];
  const places = entries.filter(([, value]) => value).map(([board, value]) => [board, record(board, config.track, value, carName)]).filter(([, place]) => place);
  const tasks = bankTasks(today(), { ...tally, distance: tally.distance / 1000, escapes, events: 1, wins: outcome.place === 1 ? 1 : 0, score });
  persist();
  if (!results) return;
  const order = race.standings(), awards = ACHIEVEMENTS.filter((a) => a.test(stats) && !earned.has(a)).map((a) => `Achievement: ${a.name}`);
  showResults({
    title: outcome.title, starCount: scored ? outcome.stars : null,
    rows: order.length > 1 ? order.map((r, k) => ({ place: k + 1, name: r.name, car: r.car, time: r.outAt !== undefined ? 'Out' : r.finish !== null ? formatTime(r.finish) : config.mode === 'elimination' ? 'Winner' : 'Racing', me: r.isPlayer })) : [],
    lines: [prize ? `+${prize.toLocaleString()} credits` : '', `+${xp} XP`, levelOf(save.xp) > levelBefore ? `Driver level ${levelOf(save.xp)}` : '', score ? `Score ${Math.round(score).toLocaleString()}` : '', combo.best > 1 ? `Best combo x${combo.best}` : '',
      tally.nearMisses ? `${tally.nearMisses} near misses` : '', tally.takedowns ? `${tally.takedowns} takedowns` : '', `Top speed ${Math.round(tally.topSpeed)} km/h`,
      best ? `Best lap ${formatTime(best)}` : '', Number.isFinite(lapRecord) ? `Map record ${formatTime(lapRecord)}` : '',
      ...places.map(([board, place]) => `Leaderboard: P${place} for ${byId(BOARDS, board).name.toLowerCase()}`), ...tasks, ...awards].filter(Boolean),
    canNext: career && outcome.stars > 0 && config.event + 1 < EVENTS.length,
  });
}

// Minimap dots: rivals red, police blue, nitro cyan, the player on top in yellow.
function dots() {
  return [
    ...race.pickups.filter((can) => can.mesh.visible).map((can) => ({ mesh: can.mesh, color: '#37c8ff', size: 2 })),
    ...race.racers.filter((r) => !r.isPlayer && r.outAt === undefined).map((r) => ({ mesh: r.mesh, color: '#d8243c', size: 3.5 })),
    ...[...race.cops, ...race.blocks.filter((block) => block.outAt === undefined)].map((cop) => ({ mesh: cop.mesh, color: '#3d7bff', size: 4 })),
    { mesh: race.player.mesh, color: '#f2b705', size: 5 },
  ];
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  if (race && !paused && !reported) watchSpeed((now - last) / 1000);
  last = now;
  if (race) {
    if (!paused) {
      race.update(dt, readInput());
      if (!reported) {
        const hud = race.hud();
        drawHud(hud, dots(), config.mode === 'drag' ? '' : race.state === 'countdown' ? controlsHint() : hud.learn ? driftHint() : '');
        driveAudio(race.sound(hud.rpm));
        drawLens(dt, hud.wet, Math.min(1, hud.kmh / 300), hud.inside);
        if (race.state === 'finished' && race.clock - race.player.finish > RESULTS_DELAY) report();
      }
    }
    if (photo) race.framePhoto(photo);
    post.render(race.scene, race.camera, paused ? 0 : race.rush, race.player.boost && !paused ? 1 : 0);
    const rear = !paused && !reported ? race.rear : null;
    document.getElementById('mirrorFrame').hidden = !rear;
    if (rear) {
      // The mirror is a second, small picture from a camera looking back, drawn in a window near the top of the screen.
      const view = viewSize(), width = Math.round(view.width * MIRROR.width), height = Math.round(width / MIRROR.aspect), x = Math.round(view.width * MIRROR.left), y = view.height - MIRROR.top - height;
      renderer.setScissorTest(true);
      renderer.setScissor(x, y, width, height);
      renderer.setViewport(x, y, width, height);
      renderer.render(race.scene, rear);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, view.width, view.height);
    }
  } else {
    garage.update(dt);
    post.render(garage.scene, garage.camera);
  }
  requestAnimationFrame(frame);
}

initInput((action) => (action === 'pause' ? togglePause() : race?.action(action)));
await loadModels();
initUI({
  showCar: (car, build) => garage.show(car, build),
  start,
  pause: togglePause,
  restart: () => start(config),
  next: () => start(careerEvent(config.event + 1)),
  quit: () => { endRace(); show('home'); },
  replay: (on) => { race.setReplay(on); show(on ? 'replay' : 'results'); },
  photo: setPhoto,
  photoLook: nextLook,
  photoZoom: (zoom) => { photo.zoom = zoom; },
  snap,
  settings: applySettings,
  click: () => { startAudio(save.volume); requestTilt(); lockLandscape(); },
});
const saved = byId(CARS, save.car);
garage.show(saved, buildOf(saved));
canvas.addEventListener('pointermove', (event) => {
  if (!photo || !event.buttons) return;
  const drag = dragOf(event);
  photo.yaw -= drag.x * 0.008;
  photo.pitch = Math.min(1.3, Math.max(0.03, photo.pitch + drag.y * 0.006));
});
addEventListener('resize', resize);
applySettings();
requestAnimationFrame(frame);
