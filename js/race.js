import * as THREE from '../lib/three.module.min.js';
import { CARS, RIVALS, DIFFICULTY, TRACKS, TIMES, WEATHERS, TRAFFIC_SPEED, TRAFFIC_SIGHT, TARGETS, COMBO_MAX, COMBO_TIME, lanesOf, POLICE_CAR, factoryBuild, tunedStats, byId } from './data.js';
import { Track } from './track.js';
import { buildCar, buildGhost, disposeCar, box } from './car.js';
import { buildTraffic } from './traffic.js';
import { environment, dispose } from './sky.js';
import { Effects } from './effects.js';
import { Recorder, Director } from './replay.js';
import { beep, thump, chime, horn, thunder } from './audio.js';

const BRAKE = 26, RIVAL_BRAKE = 18, COAST = 4, COUNTDOWN = 3;
const GEARS = [0.17, 0.3, 0.45, 0.62, 0.8, 1.2];
const TRAFFIC_PAINT = [21, 22, 24, 19, 10];
const NEAR_MISS_BONUS = 0.6, PICKUP_BONUS = 1, PICKUPS = 6, PICKUP_REST = 8;
const DRAFT_RANGE = 28, CHECKPOINTS = 8, TRAPS = [0.15, 0.4, 0.65, 0.9], KNOCKOUT_EVERY = 22, STUN = 2.5, MAX_COPS = 6, WRECK_TIME = 2.2;
const VIEWS = ['chase', 'far', 'hood', 'bumper'];
const HORN_RANGE = 70, GHOST_STEP = 0.1, SLIDE = 14;
// How quickly the front wheels follow the controls, and the chase camera follows the car (per second).
const STEER_RATE = 18, CAMERA_RATE = 9;
// Score: share of top speed above which driving flat out pays points, and the points per metre it pays.
const FLAT_OUT = 0.85, FLAT_OUT_PAY = 0.2;
// Brightness of tail lamps: lamps off, lamps on, braking.
const TAIL = { off: 0.9, on: 2.6, brake: 7 };
// Drifting: slowest speed (m/s) it works at, widest slide angle (rad), how much tighter the car turns, seconds the
// slide outlasts the controls, and how sharp a bend (1/m) has to be for the DRIFT prompt.
const DRIFT_SPEED = 14, DRIFT_ANGLE = 0.62, DRIFT_TURN = 1.3, DRIFT_HOLD = 0.25, DRIFT_BEND = 0.006;
// Rivals: sideways speed limit (m/s) and how quickly they reach it; they cannot move sideways while standing still.
const RIVAL_SWERVE = 5, RIVAL_SETTLE = 3;
// Drag racing: metres to run, top speed of each gear as a share of the car's, and the rev band of a perfect shift.
const DRAG_LENGTH = 800, DRAG_GEARS = [0.2, 0.36, 0.52, 0.68, 0.85, 1.2], DRAG_ZONE = [0.84, 0.97];
const round = (value) => Math.round(value * 100) / 100;
const { clamp } = THREE.MathUtils;
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const grade = (value, targets) => targets.filter((target) => value >= target).length;
const aim = new THREE.Vector3(), spot = new THREE.Vector3();
const canGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.7, 14), canMaterial = new THREE.MeshBasicMaterial({ color: 0x35c8ff });

export class Race {
  // config: { mode, track, light, weather, laps (0 = endless), rivals, difficulty, traffic, time (s, timed modes), boss (rival index) }
  // options: { shadowSize, autoGas, vibrate, mirror, view (index into the camera list), ghost (best time-trial lap here, or null) }
  constructor(renderer, config, driver, carDef, build, options) {
    this.config = config;
    this.options = options;
    this.clock = -COUNTDOWN;
    this.state = 'countdown';
    this.view = VIEWS[options.view];
    this.shake = this.orbit = 0;
    this.note = { text: '', until: 0 };
    this.popups = [];
    this.drag = config.mode === 'drag';
    this.replay = null;
    const light = TIMES[config.light], weather = WEATHERS[config.weather];
    this.weather = weather;
    this.track = new Track(byId(TRACKS, config.track), light, weather);
    this.scene = new THREE.Scene();
    this.scene.fog = this.track.fog;
    this.scene.environment = environment(renderer, this.track.sky);
    this.scene.environmentIntensity = light.env;
    this.effects = new Effects(weather.fall, weather.wet === 1);
    this.scene.add(this.track.group, this.effects.group);
    this.track.sun.shadow.mapSize.setScalar(options.shadowSize);
    this.camera = new THREE.PerspectiveCamera(62, renderer.domElement.width / renderer.domElement.height, 0.4, 12000);
    this.mirror = options.mirror ? new THREE.PerspectiveCamera(48, 3.2, 0.4, 4000) : null;
    this.rear = null;

    const { mods } = driver, pace = DIFFICULTY[config.difficulty].pace, stats = tunedStats(carDef, build);
    const top = (stats.top / 3.6) * (mods.top ?? 1), accel = stats.accel * (mods.accel ?? 1), grip = stats.grip * (mods.grip ?? 1) * weather.grip;
    const cast = config.boss === undefined ? [...RIVALS].sort(() => Math.random() - 0.5).slice(0, config.rivals) : [RIVALS[config.boss]];
    this.racers = [];
    cast.forEach((who, k) => {
      const def = byId(CARS, who.car), skill = pace * (0.95 + who.skill + 0.05 * (1 - k / Math.max(1, cast.length - 1)));
      this.addRacer(k, { name: who.name, car: def.name, mesh: buildCar(def, { ...factoryBuild(def), ...who.look }), top: top * skill, accel: accel * skill, grip: grip * skill * 0.9, lane: (k % 3 - 1) * 1.6 });
    });
    const nitro = stats.nitro * (mods.nitro ?? 1);
    const p = this.addRacer(cast.length, { name: driver.name, car: carDef.name, mesh: buildCar(carDef, build), top, accel, grip, lane: 0, isPlayer: true });
    Object.assign(p, {
      nitroMax: nitro, nitro, brake: BRAKE * stats.brake * (mods.brake ?? 1), bonus: mods.bonus ?? 1, voice: carDef.voice, boost: false, free: 0, steer: 0, slip: 0, lap: 0,
      lapStart: 0, bestLap: null, wrong: false, braking: false, offRoad: false, draft: false, health: 100, wreck: 0, score: 0, combo: { mult: 1, left: 0, best: 1 }, vx: 0, vz: 0,
      sliding: 0, loose: 0, hold: 0, slipAngle: 0, lean: 0, dive: 0,
      loc: { i: 0, f: 0, lateral: 0, y: 0, dist: 0 }, drift: { points: 0, time: 0, idle: 0 },
      tally: { nearMisses: 0, takedowns: 0, drift: 0, topSpeed: 0, perfectStarts: 0, draft: 0, distance: 0 },
    });
    this.player = p;
    p.gloss = { roughness: p.mesh.userData.paint.roughness, clearcoat: p.mesh.userData.paint.clearcoat };
    if (this.drag) {
      for (const r of this.racers) Object.assign(r, { s: this.track.length - 8, lane: r.lat });
      Object.assign(p, { gear: 0, shiftHeld: false });
    }
    this.resetPlayer(this.track.place(p.s, p.lat, aim), p.lat);
    this.camH = p.h;
    const gate = this.track.length / CHECKPOINTS;
    this.rule = { timeLeft: config.time ?? (gate / (top * 0.6)) * 1.6 + 3, allow: gate / (top * 0.6), gate: Math.floor(p.s / gate) + 1, count: 0, trapSum: 0, traps: 0, progress: 1, knockout: KNOCKOUT_EVERY, busted: 0, heat: 1, finishAt: p.s + DRAG_LENGTH };
    this.cops = [];
    this.traffic = config.traffic ? this.spawnTraffic() : [];
    this.pickups = config.mode === 'trial' ? [] : this.spawnPickups();
    this.recorder = new Recorder(this.racers.length + MAX_COPS + this.traffic.length);
    this.director = new Director();
    if (config.mode === 'trial') {
      this.ghost = { best: options.ghost, lap: [], wait: 0, mesh: buildGhost(carDef, build) };
      this.ghost.mesh.visible = false;
      this.scene.add(this.ghost.mesh);
    }
    if (light.lit) {
      this.lamp = new THREE.SpotLight(p.mesh.userData.lampHex, 500, 220, 0.5, 1, 1.1);
      this.lamp.position.set(0, 0.9, 1.4);
      this.lamp.target.position.set(0, -0.4, 30);
      p.mesh.add(this.lamp, this.lamp.target);
    }
    this.lit = Boolean(light.lit);
    for (const mesh of this.vehicles()) if (mesh) mesh.userData.beams.visible = this.lit;
    this.update(0, null);
  }

  addRacer(slot, racer) {
    const hw = this.track.halfWidth;
    Object.assign(racer, { len: racer.mesh.userData.len, wid: racer.mesh.userData.wid, s: this.track.length - 8 - slot * 6, lat: (slot % 2 ? 1 : -1) * hw * 0.42, v: 0, drift: 0, stun: 0, finish: null });
    racer.mesh.rotation.order = 'YXZ';
    this.scene.add(racer.mesh);
    this.racers.push(racer);
    return racer;
  }

  // Everyday vehicles spread around the lap, clear of the start grid. Every fifth one comes the other way in the far lane.
  spawnTraffic() {
    const { theme } = this.track.def, { count, mix } = theme.traffic, { back, forth } = lanesOf(theme), L = this.track.length, list = [];
    for (let k = 0; k < count; k++) {
      const kind = mix[Math.floor(Math.random() * mix.length)], [slow, fast] = TRAFFIC_SPEED[kind], dir = back.length && k % 5 === 4 ? -1 : 1;
      const mesh = kind === 'car' ? buildCar(CARS[k % 5], { ...factoryBuild(CARS[k % 5]), paint: TRAFFIC_PAINT[k % 5], wing: 0, hood: 0, livery: 0 }) : buildTraffic(kind, k);
      const lane = (dir < 0 ? back[0] : forth[k % forth.length]) * this.track.halfWidth, cruise = (slow + Math.random() * (fast - slow)) / 3.6;
      const vehicle = { mesh, lane, lat: lane, dir, cruise, v: cruise * dir, drift: 0, passed: false, ahead: false, hurry: 0, s: 100 + ((k + Math.random() * 0.6) / count) * (L - 300), len: mesh.userData.len, wid: mesh.userData.wid };
      mesh.rotation.order = 'YXZ';
      this.scene.add(mesh);
      list.push(vehicle);
    }
    return list;
  }

  // Nitro canisters floating over the road; driving through one tops up the boost.
  spawnPickups() {
    return Array.from({ length: PICKUPS }, (_, k) => {
      const can = new THREE.Mesh(canGeo, canMaterial), s = ((k + 0.5) / PICKUPS) * this.track.length, lat = ((k % 3) - 1) * this.track.halfWidth * 0.45;
      this.track.place(s, lat, can.position);
      can.position.y += 0.9;
      can.rotation.z = 0.4;
      this.scene.add(can);
      return { mesh: can, s, lat, rest: 0 };
    });
  }

  // A police car joins the chase behind the player, blue and red lights flashing.
  spawnCop() {
    const def = byId(CARS, POLICE_CAR), p = this.player, mesh = buildCar(def, { ...factoryBuild(def), paint: 19, livery: 2, second: 24, wing: 0 });
    const bar = [0xff1a1a, 0x1a5cff].map((hex, k) => {
      const light = box(new THREE.MeshStandardMaterial({ color: hex, emissive: hex }), 0.32, 0.09, 0.16, (k - 0.5) * 0.36, def.shape.H + 0.06, -0.1);
      mesh.add(light);
      return light.material;
    });
    mesh.rotation.order = 'YXZ';
    mesh.userData.beams.visible = this.lit;
    this.scene.add(mesh);
    this.cops.push({ mesh, bar, isCop: true, name: 'Police', len: def.shape.L, wid: def.shape.W, s: p.s - 70 - this.cops.length * 14, lat: 0, lane: (this.cops.length % 3 - 1) * 2.4, v: p.v, drift: 0, stun: 0, finish: null, top: p.top * 1.1, accel: p.accel * 1.3, grip: p.grip });
  }

  // Puts the player on the road at sample i, stopped and facing along the lap.
  resetPlayer(i, lat) {
    const p = this.player, t = this.track.tan[i], at = this.track.pos[i], r = this.track.right[i];
    Object.assign(p, { x: at.x + r.x * lat, z: at.z + r.z * lat, h: Math.atan2(t.x, t.z), vx: 0, vz: 0, v: 0, sliding: 0, loose: 0 });
    this.track.locate(p.x, p.z, i, p.loc);
    p.y = p.loc.y;
  }

  action(name) {
    if (name === 'camera') this.view = VIEWS[(VIEWS.indexOf(this.view) + 1) % VIEWS.length];
    if (name === 'reset' && this.state === 'racing' && !this.drag) this.resetPlayer(this.player.loc.i, 0);
    if (name === 'horn' && this.state === 'racing') this.honk();
  }

  // The horn makes traffic ahead in the player's lane pull over to the other lane.
  honk() {
    horn();
    const p = this.player, lanes = lanesOf(this.track.def.theme).forth.map((lane) => lane * this.track.halfWidth);
    for (const t of this.traffic) {
      const gap = this.lapGap(t.s - p.s);
      if (t.dir < 0 || gap < 0 || gap > HORN_RANGE || Math.abs(t.lat - p.lat) > 2.5) continue;
      t.lane = lanes.reduce((a, b) => (Math.abs(a - p.lat) > Math.abs(b - p.lat) ? a : b));
      t.hurry = 2.5;
    }
  }

  // Nitro button, or the accelerator when the car accelerates by itself (in a drag race that pedal shifts gear instead).
  fire(input) {
    return input.nitro || (!this.drag && this.options.autoGas && input.gas);
  }

  // Every vehicle mesh in a fixed order, with gaps where police cars have not joined yet.
  vehicles() {
    return [...this.racers, ...Array.from({ length: MAX_COPS }, (_, k) => this.cops[k]), ...this.traffic].map((vehicle) => vehicle?.mesh);
  }

  // Instant replay of the last half minute through the director's cameras, looping until it is switched off.
  setReplay(on) {
    this.replay = on ? 0 : null;
    this.director.shot = -1;
  }

  showReplay(dt) {
    const meshes = this.vehicles();
    this.replay = (this.replay + dt) % this.recorder.length;
    this.recorder.pose(this.replay, meshes);
    for (const mesh of meshes) for (const wheel of mesh?.userData.wheels ?? []) wheel.rotation.x += dt * 40;
    this.director.frame(this.camera, this.recorder, this.replay, this.racers.indexOf(this.player), this.player.mesh);
    this.track.aimSun(this.player.mesh.position);
    this.track.sky.position.copy(this.camera.position);
  }

  // Photo mode: the camera orbits the stopped car. yaw and pitch in radians, zoom in metres.
  framePhoto({ yaw, pitch, zoom }) {
    const at = this.player.mesh.position, flat = Math.cos(pitch) * zoom, camera = this.camera;
    camera.position.set(at.x + Math.sin(yaw) * flat, at.y + 0.5 + Math.sin(pitch) * zoom, at.z + Math.cos(yaw) * flat);
    camera.fov = 42;
    camera.updateProjectionMatrix();
    camera.lookAt(at.x, at.y + 0.5, at.z);
    this.track.sky.position.copy(camera.position);
  }

  lapGap(d) {
    const L = this.track.length;
    return ((d % L) + 1.5 * L) % L - L / 2;
  }

  say(text, seconds = 1.2) {
    this.note = { text, until: this.clock + seconds };
  }

  // A stunt scores its points times the combo multiplier, then raises the multiplier a step and restarts its clock.
  award(label, points) {
    const p = this.player, combo = p.combo, total = Math.round(points * combo.mult);
    p.score += total;
    combo.mult = Math.min(COMBO_MAX, combo.mult + 1);
    combo.best = Math.max(combo.best, combo.mult);
    combo.left = COMBO_TIME;
    this.popups.push({ label, points: total });
  }

  // The combo runs out a few seconds after the last stunt; holding the car flat out on the road pays by the metre.
  keepScore(dt) {
    const p = this.player, combo = p.combo;
    if ((combo.left -= dt) <= 0) combo.mult = 1;
    if (p.v > p.top * FLAT_OUT && !p.offRoad) p.score += p.v * dt * FLAT_OUT_PAY * combo.mult;
  }

  // Speed as the camera feels it: 0 below half of top speed, 1 flat out.
  get rush() {
    return this.state === 'racing' ? clamp((Math.abs(this.player.v) / this.player.top - 0.5) * 2, 0, 1) : 0;
  }

  update(dt, input) {
    if (this.replay !== null) return this.showReplay(dt);
    const before = Math.ceil(-this.clock), p = this.player;
    this.clock += dt;
    if (this.state === 'countdown') {
      const now = Math.ceil(-this.clock);
      if (now !== before) beep(now > 0 ? 440 : 880, now > 0 ? 0.15 : 0.5);
      if (this.clock >= 0) this.state = 'racing';
    }
    if (input && this.clock < 0.45) this.watchLaunch(input);
    if (this.clock >= 0) {
      for (const r of this.racers) {
        if (r.outAt !== undefined) continue;
        if (r !== p || this.state !== 'racing') this.driveRival(r, dt);
        else if (p.wreck > 0) this.recover(dt);
        else if (this.drag) this.driveDrag(dt, input);
        else this.drivePlayer(dt, input);
      }
      for (const cop of this.cops) this.driveRival(cop, dt);
      for (const t of this.traffic) this.driveTraffic(t, dt);
      this.contacts();
      if (this.state === 'racing') {
        this.rules(dt);
        this.keepScore(dt);
      }
    }
    for (const r of [...this.racers, ...this.cops, ...this.traffic]) this.pose(r, dt);
    for (const can of this.pickups) {
      can.rest -= dt;
      can.mesh.visible = can.rest <= 0;
      can.mesh.rotation.y += dt * 3;
    }
    if (this.track.storm(dt)) thunder();
    this.effects.update(dt, p.mesh, { sliding: this.manual ? Math.min(1, p.slip / 9 + p.loose) : 0, dusty: p.offRoad, speed: Math.abs(p.v), hurt: 1 - p.health / 100, covered: this.track.covered(p.loc.i), trail: this.lit || p.boost ? Math.min(1, Math.abs(p.v) / 40) : 0, boost: p.boost }, this.camera.position);
    this.track.aimSun(p.mesh.position);
    this.updateCamera(dt, input);
    this.recorder.capture(dt, this.vehicles());
  }

  // Firing the nitro in the instant the lights go out gives a free burst of boost.
  watchLaunch(input) {
    const p = this.player, fire = this.fire(input);
    if (fire && !this.nitroHeld && this.clock > -0.25 && !p.tally.perfectStarts) {
      p.tally.perfectStarts = 1;
      p.free = 1.6;
      this.say('PERFECT START');
      this.award('PERFECT START', 200);
      chime();
    }
    this.nitroHeld = fire;
  }

  drivePlayer(dt, input) {
    const p = this.player, track = this.track;
    p.steer += (input.steer - p.steer) * Math.min(1, dt * STEER_RATE);
    const speed = Math.abs(p.v), turning = Math.abs(p.steer) > 0.2;
    p.offRoad = Math.abs(p.lat) > track.halfWidth;
    // A drift starts with the handbrake while steering at speed. It lasts while the handbrake is held or the wheel
    // stays turned into the slide, and ends when the car is straightened, slowed down or leaves the road.
    if (input.hand && turning && speed > DRIFT_SPEED && !p.offRoad) p.sliding = Math.sign(p.steer);
    p.hold = p.sliding && (input.hand || p.steer * p.sliding > 0.2) ? DRIFT_HOLD : p.hold - dt;
    if (p.hold <= 0 || speed < DRIFT_SPEED * 0.6 || p.offRoad) p.sliding = 0;
    p.loose += ((p.sliding ? 1 : 0) - p.loose) * Math.min(1, dt * 5);

    // Slip angle: how far the car is travelling to the right of where its nose points.
    const sin0 = Math.sin(p.h), cos0 = Math.cos(p.h), slip = speed > 3 ? Math.atan2(p.vz * sin0 - p.vx * cos0, Math.abs(p.vx * sin0 + p.vz * cos0)) : 0;
    const yaw = Math.min(2 * Math.min(1, speed / 7), p.grip / Math.max(speed, 1)) * (1 + (DRIFT_TURN - 1) * p.loose);
    // In a drift the nose swings out to a slide angle: half of the full angle with the wheel straight, all of it
    // with the wheel turned into the bend, none with full opposite lock.
    const angle = DRIFT_ANGLE * (0.5 + 0.5 * clamp(p.steer * p.sliding, -1, 1)), path = p.steer * yaw * Math.sign(p.v || 1);
    const rate = path + p.loose * clamp((slip + p.sliding * angle) * 3, -1.4, 1.4);
    p.h -= rate * dt;
    p.slipAngle = slip;
    const sin = Math.sin(p.h), cos = Math.cos(p.h);
    let vf = p.vx * sin + p.vz * cos, vl = p.vz * sin - p.vx * cos;

    p.free = Math.max(0, p.free - dt);
    p.boost = p.free > 0 || (this.fire(input) && p.nitro > 0 && vf > 5);
    if (p.free <= 0) p.nitro = p.boost ? Math.max(0, p.nitro - dt) : Math.min(p.nitroMax, p.nitro + dt * 0.15);
    p.braking = input.brake || (input.hand && !p.sliding);
    this.slipstream(dt);
    const top = p.top * (p.boost ? 1.12 : 1) * (p.offRoad ? 0.6 : 1) * (p.draft ? 1.05 : 1) * (p.health < 35 ? 0.92 : 1), before = vf;
    // The handbrake alone locks the rear wheels: a weaker brake than the pedal. Held through a drift it only trims speed.
    if (input.brake) vf = Math.max(0, vf - p.brake * dt);
    else if (input.hand) vf = Math.max(0, vf - p.brake * (p.sliding ? 0.12 : 0.55) * dt);
    else if (this.options.autoGas || input.gas || p.boost) vf += (vf < 0 ? BRAKE : p.accel * (p.boost ? 1.8 : 1) * Math.max(0, 1 - (vf / top) ** 2)) * dt;
    else vf -= Math.sign(vf) * Math.min(Math.abs(vf), COAST * dt);
    if (vf > top) vf -= (vf - top) * 2 * dt;
    if (track.narrow[p.loc.i] && vf > 20) this.shake = Math.max(this.shake, 0.05);
    // Sideways grip turns the car's travel toward its nose without costing speed. In a drift the grip is cut to just
    // what holds the car at its slide angle.
    const hold = SLIDE * this.weather.grip ** 2, loose = Math.min(hold, Math.max(0.7, Math.abs(path) / Math.tan(Math.max(0.12, angle)))), pace = Math.hypot(vf, vl);
    vl *= Math.exp(-(p.offRoad ? 4 : hold + (loose - hold) * p.loose) * dt);
    vf = (vf < 0 ? -1 : 1) * Math.sqrt(Math.max(0, pace * pace - vl * vl));
    // Sliding tyres scrub speed off, far less in a held drift than in a skid.
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), Math.abs(vl) * (0.6 - 0.5 * p.loose) * dt);
    p.slip = Math.abs(vl);
    // Weight shifts: the body rolls out of a bend, dives under braking and squats under power.
    p.lean += (clamp(rate * speed * 0.0022, -0.075, 0.075) - p.lean) * Math.min(1, dt * 6);
    p.dive += (clamp(dt > 0 ? (before - vf) / dt * 0.0022 : 0, -0.022, 0.05) - p.dive) * Math.min(1, dt * 6);
    p.vx = vf * sin - vl * cos;
    p.vz = vf * cos + vl * sin;
    p.x += p.vx * dt;
    p.z += p.vz * dt;

    const prev = p.loc.i, loc = track.locate(p.x, p.z, prev, p.loc), t = track.tan[loc.i];
    const side = Math.sign(loc.lateral), wall = track.limit(loc.i, side), over = Math.abs(loc.lateral) - wall;
    if (over > 0) {
      const r = track.right[loc.i], into = (p.vx * r.x + p.vz * r.z) * side;
      p.x -= r.x * side * over;
      p.z -= r.z * side * over;
      loc.lateral = side * wall;
      // Scraping a wall steers the nose back along the road so the car never stays pinned.
      const along = Math.atan2(t.x, t.z), facing = Math.cos(p.h - along) < 0 ? along + Math.PI : along;
      p.h += wrapAngle(facing - p.h) * Math.min(1, dt * 3 + Math.max(0, into) * 0.04);
      if (into > 0) {
        const keep = 1 - Math.min(0.5, into / 50);
        p.vx = (p.vx - r.x * side * into * 1.3) * keep;
        p.vz = (p.vz - r.z * side * into * 1.3) * keep;
        if (into > 3) {
          this.bump(into / 30);
          this.hurt(into * 0.7);
          p.drift.points = 0;
        }
      }
    }
    // Driving onto or off a bridge: the expansion joint thumps under the wheels.
    if (Boolean(track.gorge[prev]) !== Boolean(track.gorge[loc.i]) && speed > 10) {
      thump(0.25);
      this.shake = Math.max(this.shake, 0.12);
    }
    const n = track.count;
    if (prev > n * 0.75 && loc.i < n * 0.25) this.crossLine();
    else if (prev < n * 0.25 && loc.i > n * 0.75) p.lap--;
    p.wrong = p.vx * t.x + p.vz * t.z < -3;
    p.lat = loc.lateral;
    p.y = loc.y;
    p.v = p.vx * Math.sin(p.h) + p.vz * Math.cos(p.h);
    p.s = p.lap * track.length + loc.dist;
    p.tally.distance += Math.abs(p.v) * dt;
    p.tally.topSpeed = Math.max(p.tally.topSpeed, p.v * 3.6);
    this.scoreDrift(dt);
    if (this.ghost) this.runGhost(dt);
    for (const can of this.pickups) {
      if (can.rest > 0 || Math.abs(this.lapGap(can.s - p.s)) > 3.5 || Math.abs(can.lat - p.lat) > 2) continue;
      can.rest = PICKUP_REST;
      p.nitro = Math.min(p.nitroMax, p.nitro + PICKUP_BONUS);
      this.say('NITRO');
      chime();
    }
  }

  // Drag race: the car holds its lane by itself. The driver launches, shifts up in the green rev band and fires the
  // nitro. Shifting too early bogs the engine, too late hits the limiter; a perfect shift gives a free burst of boost.
  driveDrag(dt, input) {
    const p = this.player, track = this.track, rpm = p.v / (p.top * DRAG_GEARS[p.gear]);
    if (input.gas && !p.shiftHeld && p.gear < DRAG_GEARS.length - 1) {
      const perfect = rpm >= DRAG_ZONE[0] && rpm <= DRAG_ZONE[1];
      p.gear++;
      if (perfect) {
        p.free = 0.7;
        this.award('PERFECT SHIFT', 150);
        chime();
      } else this.say(rpm < DRAG_ZONE[0] ? 'EARLY SHIFT' : 'LATE SHIFT', 0.8);
    }
    p.shiftHeld = input.gas;
    p.free = Math.max(0, p.free - dt);
    p.boost = p.free > 0 || (input.nitro && p.nitro > 0);
    if (p.free <= 0 && p.boost) p.nitro = Math.max(0, p.nitro - dt);
    const top = p.top * (p.boost ? 1.12 : 1), limit = p.top * DRAG_GEARS[p.gear], band = p.gear > 0 && p.v < limit * 0.4 ? 0.6 : 1.1;
    p.v = Math.min(limit, p.v + p.accel * (p.boost ? 1.8 : 1) * band * Math.max(0, 1 - (p.v / top) ** 2) * dt);
    p.s += p.v * dt;
    p.loc.i = track.index(p.s);
    p.tally.distance += p.v * dt;
    p.tally.topSpeed = Math.max(p.tally.topSpeed, p.v * 3.6);
  }

  // Time trial ghost: records this lap ten times a second and shows the best lap so far as a translucent car.
  runGhost(dt) {
    const g = this.ghost, p = this.player, f = (this.clock - p.lapStart) / GHOST_STEP, k = Math.floor(f) * 4, u = f - Math.floor(f), best = g.best?.samples;
    if (p.lap < 1) return;
    if ((g.wait -= dt) <= 0) {
      g.wait += GHOST_STEP;
      g.lap.push(round(p.x), round(p.y), round(p.z), round(p.h));
    }
    g.mesh.visible = Boolean(best) && k + 7 < best.length;
    if (!g.mesh.visible) return;
    g.mesh.position.set(best[k] + (best[k + 4] - best[k]) * u, best[k + 1] + (best[k + 5] - best[k + 1]) * u, best[k + 2] + (best[k + 6] - best[k + 2]) * u);
    g.mesh.rotation.y = best[k + 3] + wrapAngle(best[k + 7] - best[k + 3]) * u;
  }

  // Tucking in close behind another racer cuts the drag: more top speed and a slow nitro refill.
  slipstream(dt) {
    const p = this.player, was = p.draft;
    p.draft = p.v > 30 && this.racers.some((r) => {
      const gap = r.s - p.s;
      return r !== p && r.outAt === undefined && gap > 3 && gap < DRAFT_RANGE && Math.abs(r.lat - p.lat) < 1.6;
    });
    if (!p.draft) return;
    p.tally.draft += dt;
    p.nitro = Math.min(p.nitroMax, p.nitro + dt * 0.3);
    if (!was) this.say('SLIPSTREAM');
  }

  // Sliding sideways at speed builds points and a combo; they are banked when the car straightens, lost on a wall.
  scoreDrift(dt) {
    const p = this.player, d = p.drift;
    if (p.slip > 3.5 && Math.abs(p.v) > 14 && !p.offRoad) {
      d.time += dt;
      d.idle = 0;
      d.points += p.slip * Math.abs(p.v) * 0.25 * dt * (1 + Math.floor(d.time / 2));
    } else if (d.time > 0 && (d.idle += dt) > 0.8) {
      if (d.points >= 20) {
        p.tally.drift += d.points;
        p.nitro = Math.min(p.nitroMax, p.nitro + (d.points / 400) * p.bonus);
        this.award('DRIFT', d.points);
      }
      p.drift = { points: 0, time: 0, idle: 0 };
    }
  }

  crossLine() {
    const p = this.player;
    p.lap++;
    if (p.lap > 1) {
      const lap = this.clock - p.lapStart;
      if (lap < (p.bestLap ?? Infinity)) this.say('BEST LAP');
      p.bestLap = Math.min(p.bestLap ?? Infinity, lap);
      if (this.ghost && lap < (this.ghost.best?.time ?? Infinity)) this.ghost.best = { time: lap, samples: this.ghost.lap };
    }
    if (this.ghost) Object.assign(this.ghost, { lap: [], wait: 0 });
    p.lapStart = this.clock;
    if (this.config.laps && p.lap > this.config.laps) this.end();
    else if (p.lap === this.config.laps && p.lap > 1) this.say('FINAL LAP', 2);
  }

  end() {
    this.player.tally.drift += this.player.drift.points;
    // From here the autopilot drives the car, and drift holds its sideways speed like any rival's.
    this.player.drift = 0;
    this.player.finish = this.clock;
    this.player.boost = false;
    this.state = 'finished';
  }

  bump(strength) {
    thump(strength);
    if (this.options.vibrate) navigator.vibrate?.(50);
    this.shake = Math.min(1, this.shake + strength);
    this.effects.burst(this.player.mesh.position, Math.round(4 + strength * 20));
  }

  // Damage: a tired car loses top speed, a dead one is wrecked and put back on the road after a pause.
  hurt(amount) {
    const p = this.player;
    if (p.wreck > 0 || this.state !== 'racing') return;
    p.health = Math.max(0, p.health - amount);
    p.combo.left = 0;
    this.wear();
    if (p.health > 0) return;
    if (this.config.mode === 'pursuit') return this.end();
    p.wreck = WRECK_TIME;
    this.say('WRECKED', WRECK_TIME);
  }

  // Damage shows: the paint loses its shine and, below 40% health, a headlamp fails (the engine smoke is in effects.js).
  wear() {
    const p = this.player, paint = p.mesh.userData.paint, worn = 1 - p.health / 100;
    paint.roughness = p.gloss.roughness + worn * 0.55;
    paint.clearcoat = p.gloss.clearcoat * (1 - worn);
    if (this.lamp) this.lamp.intensity = p.health < 40 ? 220 : 500;
  }

  recover(dt) {
    const p = this.player;
    p.vx = p.vz = p.v = 0;
    p.wreck -= dt;
    if (p.wreck > 0) return;
    this.resetPlayer(p.loc.i, 0);
    p.health = 70;
    this.wear();
  }

  // Mode rules that run on the clock: knockouts, checkpoints, speed traps and the police.
  rules(dt) {
    const p = this.player, rule = this.rule, { mode, time } = this.config, L = this.track.length;
    if (this.drag) {
      for (const r of this.racers) if (r.finish === null && r.s >= rule.finishAt) r.finish = this.clock;
      if (p.finish !== null) this.end();
    }
    if (mode === 'elimination' && (rule.knockout -= dt) <= 0) {
      const active = this.standings().filter((r) => r.outAt === undefined), last = active.at(-1);
      rule.knockout = KNOCKOUT_EVERY;
      last.outAt = this.clock;
      if (last === p || active.length === 2) return this.end();
      last.mesh.visible = false;
      this.say(`${last.name.split(' ')[0].toUpperCase()} IS OUT`, 2);
    }
    if (mode === 'checkpoint' && p.s / (L / CHECKPOINTS) >= rule.gate) {
      rule.gate++;
      rule.timeLeft += rule.allow;
      this.say(`CHECKPOINT +${rule.allow.toFixed(1)}s`);
      chime();
    }
    if (mode === 'speedtrap') {
      const progress = p.loc.dist / L;
      for (const trap of TRAPS) {
        if (rule.progress >= trap || progress < trap || progress - rule.progress > 0.5 || p.lap < 1) continue;
        rule.trapSum += p.v * 3.6;
        rule.traps++;
        this.say(`SPEED TRAP ${Math.round(p.v * 3.6)}`);
        chime();
      }
      rule.progress = progress;
    }
    if (mode === 'pursuit') {
      rule.heat = Math.min(5, 1 + Math.floor((time - rule.timeLeft) / 20));
      if (this.cops.length < Math.min(MAX_COPS, rule.heat + 1)) this.spawnCop();
      const cornered = Math.abs(p.v) < 14 && this.cops.some((cop) => Math.abs(cop.s - p.s) < 9 && Math.abs(cop.lat - p.lat) < 4);
      rule.busted = clamp(rule.busted + (cornered ? dt / 3 : -dt / 2), 0, 1);
      if (rule.busted >= 1) return this.end();
    }
    if (mode === 'checkpoint' || mode === 'overtake' || mode === 'pursuit' || mode === 'rush') {
      rule.timeLeft = Math.max(0, rule.timeLeft - dt);
      if (rule.timeLeft === 0) this.end();
    }
  }

  // Rivals, police and the player's car after the finish follow the road in lap coordinates.
  driveRival(r, dt) {
    const track = this.track, n = track.count, L = track.length, laps = this.config.laps, p = this.player;
    const i = track.index(r.s), chase = r.isCop ? p.s - r.s : 0;
    let top = r.top;
    if (r.isCop) {
      if (chase > 220) r.s = p.s - 90;
      top = chase > 6 ? Math.min(r.top, p.v + chase * 0.6 + 8) : chase > -30 ? Math.max(6, p.v) : Math.max(6, p.v * 0.7);
    } else if (r.finish !== null) top *= 0.5;
    else if (!r.isPlayer) {
      const lead = r.s - p.s;
      top *= lead > 150 ? 0.94 : lead < -150 ? 1.05 : 1;
    }
    if (r.stun > 0) {
      r.stun -= dt;
      top *= 0.4;
    }
    let allow = top;
    const reach = Math.ceil((r.v * r.v / (2 * RIVAL_BRAKE) + 20) / track.step);
    for (let k = 0; k < reach; k += 2) {
      const bend = Math.abs(track.turn[(i + k) % n]);
      if (bend > 1e-4) allow = Math.min(allow, Math.sqrt(r.grip / bend + 1.6 * RIVAL_BRAKE * k * track.step));
    }
    r.braking = r.v > allow + 0.5;
    r.v = r.v < allow ? Math.min(allow, r.v + r.accel * Math.max(0, 1 - (r.v / top) ** 2) * dt) : Math.max(allow, r.v - RIVAL_BRAKE * dt);

    const edge = track.halfWidth - 1.4, look = (i + Math.round(r.v * 0.9 / track.step)) % n;
    let target = r.isCop && Math.abs(chase) < 30 ? p.lat : this.drag ? r.lane : clamp(track.turn[look] * 700, -1, 1) * edge * 0.7 + r.lane;
    for (const list of [this.racers, this.traffic]) for (const other of list) {
      const gap = this.lapGap(other.s - r.s), horizon = 14 + other.len + Math.max(r.v * 0.25, (r.v - other.v) * 0.6);
      if (other === r || other.outAt !== undefined || (r.isCop && other === p)) continue;
      // The dodge keeps applying at the spot it steers to, so the car settles there instead of weaving in and out.
      if (gap > 0 && gap < horizon && Math.abs(other.lat - r.lat) < other.wid / 2 + 2.4) target = other.lat + (other.lat > 0 ? -1 : 1) * (other.wid / 2 + 2);
    }
    const swerve = RIVAL_SWERVE * Math.min(1, r.v / 12), want = clamp((clamp(target, -edge, edge - track.narrow[look]) - r.lat) * 2, -swerve, swerve);
    r.drift += (want - r.drift) * Math.min(1, dt * RIVAL_SETTLE);
    r.lat += r.drift * dt;
    r.s += r.v * dt / Math.max(0.6, 1 - r.lat * track.turn[i]);
    if (laps && r.finish === null && !r.isCop && r.s >= (laps + 1) * L) r.finish = this.clock;
  }

  driveTraffic(t, dt) {
    let limit = t.cruise;
    for (const other of this.traffic) {
      const gap = this.lapGap(other.s - t.s) * t.dir;
      if (other !== t && other.dir === t.dir && gap > 0 && gap < 10 + other.len && Math.abs(other.lat - t.lat) < 2) limit = Math.min(limit, Math.abs(other.v));
    }
    t.v += clamp(limit * t.dir - t.v, -8 * dt, 8 * dt);
    const ease = (t.hurry > 0 ? 4 : 1) * dt;
    t.hurry -= dt;
    t.lat += clamp(t.lane - t.lat, -ease, ease);
    t.s += t.v * dt;
    const ahead = this.lapGap(t.s - this.player.s);
    if (Math.abs(ahead) > 40) t.passed = false;
    if (t.ahead && ahead <= 0 && ahead > -30 && t.dir > 0 && this.state === 'racing') {
      this.rule.count++;
      if (!t.passed) this.award('OVERTAKE', 50);
    }
    t.ahead = ahead > 0;
    t.mesh.visible = Math.abs(ahead) < TRAFFIC_SIGHT;
  }

  get manual() {
    return this.state === 'racing';
  }

  contacts() {
    const movers = [...this.racers.filter((r) => r.outAt === undefined), ...this.cops], list = [...movers, ...this.traffic], p = this.player;
    for (let a = 0; a < movers.length; a++) for (let b = a + 1; b < list.length; b++) {
      const ra = list[a], rb = list[b], ds = this.lapGap(ra.s - rb.s), dl = ra.lat - rb.lat;
      const reach = (ra.len + rb.len) / 2, width = (ra.wid + rb.wid) / 2;
      if (Math.abs(ds) >= reach || Math.abs(dl) >= width) {
        // Squeezing past traffic at speed without touching it refills some nitro; oncoming traffic pays double.
        if (ra === p && b >= movers.length && !rb.passed && Math.abs(ds) < reach && Math.abs(dl) < width + 1.2 && p.v - rb.v > 12) {
          const oncoming = rb.dir < 0;
          rb.passed = true;
          p.nitro = Math.min(p.nitroMax, p.nitro + NEAR_MISS_BONUS * p.bonus * (oncoming ? 2 : 1));
          p.tally.nearMisses++;
          this.award(oncoming ? 'ONCOMING NEAR MISS' : 'NEAR MISS', (oncoming ? 200 : 100) + Math.round(p.v * 1.8));
        }
        continue;
      }
      const push = ((width - Math.abs(dl)) / 2) * (dl >= 0 ? 1 : -1);
      this.shove(ra, push);
      this.shove(rb, -push);
      const [back, front] = ds < 0 ? [ra, rb] : [rb, ra], closing = back.v - front.v;
      if (closing <= 0) continue;
      if (ra === p && closing > 2 && this.manual) {
        this.bump(closing / 30);
        // Ramming a rival or a police car from behind takes it down; anything else costs the player health.
        if (back === p && b < movers.length && closing > 6 && rb.stun <= 0) this.takedown(rb);
        else this.hurt(closing * (rb.isCop ? 1.1 : 0.7));
      }
      const mid = (back.v + front.v) / 2;
      this.setSpeed(back, mid - 1);
      this.setSpeed(front, mid + 1);
    }
  }

  takedown(victim) {
    const p = this.player;
    victim.stun = STUN;
    p.nitro = Math.min(p.nitroMax, p.nitro + 1.5 * p.bonus);
    p.tally.takedowns++;
    this.award('TAKEDOWN', 500);
  }

  shove(r, d) {
    r.lat += d;
    if (r.isPlayer && this.manual) {
      const right = this.track.right[r.loc.i];
      r.x += right.x * d;
      r.z += right.z * d;
    }
  }

  setSpeed(r, v) {
    if (r.isPlayer && this.manual && r.v > 1) {
      r.vx *= v / r.v;
      r.vz *= v / r.v;
    }
    r.v = v;
  }

  pose(r, dt) {
    const { mesh } = r, { wheels, steer, tail, flames, radius, shell } = mesh.userData, track = this.track, own = r === this.player;
    let t, turn = 0;
    if (tail) {
      tail.emissiveIntensity = r.braking ? TAIL.brake : this.lit ? TAIL.on : TAIL.off;
      mesh.userData.tailGlow.opacity = r.braking ? 1 : 0.4;
    }
    if (own) {
      for (const flame of flames) {
        flame.visible = r.boost;
        flame.scale.z = 0.7 + Math.random() * 0.6;
      }
    }
    if (own && this.state !== 'finished' && !this.drag) {
      t = track.heading(r.loc.i, r.loc.f, aim);
      mesh.position.set(r.x, r.y, r.z);
      mesh.rotation.y = r.h;
      // The front wheels follow the steering; in a slide they point where the car is going (opposite lock).
      turn = clamp(-r.steer * 0.4 * (1 - r.loose) - r.slipAngle * r.loose, -0.6, 0.6);
      shell.rotation.set(r.dive, 0, -r.lean);
    } else {
      track.place(r.s, r.lat, mesh.position);
      t = track.dir;
      // The player's own car only has a sideways drift speed once the autopilot takes over after the finish.
      const drift = own && this.state !== 'finished' ? 0 : r.drift;
      mesh.rotation.y = Math.atan2(t.x, t.z) - Math.atan2(drift, Math.max(Math.abs(r.v), 25)) + (r.dir < 0 ? Math.PI : 0) + (r.stun > 0 ? Math.sin(r.stun * 9) * 0.25 : 0);
      if (shell) shell.rotation.set(0, 0, clamp(-track.turn[track.index(r.s)] * r.v * r.v * 0.0022, -0.06, 0.06));
    }
    if (r.isCop) r.bar.forEach((light, k) => { light.emissiveIntensity = Math.sin(this.clock * 14 + k * Math.PI) > 0 ? 6 : 0.2; });
    mesh.rotation.x = -Math.asin(t.y) * Math.cos(mesh.rotation.y - Math.atan2(t.x, t.z));
    for (const pivot of steer) pivot.rotation.y = turn;
    for (const wheel of wheels) wheel.rotation.x += (Math.abs(r.v) * dt) / radius;
  }

  // Chase cameras swing round the car during the countdown and after the finish, and flip to look behind.
  updateCamera(dt, input) {
    const p = this.player, mesh = p.mesh, camera = this.camera, frac = Math.min(1, Math.abs(p.v) / p.top), behind = input?.back ? Math.PI : 0;
    camera.fov += (62 + frac * 18 + (p.boost ? 7 : 0) - camera.fov) * Math.min(1, dt * 4);
    camera.updateProjectionMatrix();
    this.orbit = this.state === 'countdown' ? (-this.clock / COUNTDOWN) * 2.6 : this.state === 'finished' ? this.orbit + dt * 0.5 : 0;
    const onboard = (this.view === 'hood' || this.view === 'bumper') && this.state === 'racing';
    this.rear = onboard ? this.mirror : null;
    if (onboard) {
      mesh.updateMatrixWorld();
      mesh.localToWorld(this.view === 'hood' ? camera.position.copy(mesh.userData.eye) : camera.position.set(0, 0.55, p.len * 0.5));
      mesh.localToWorld(aim.set(0, 0.9, behind ? -40 : 40));
      if (this.mirror) {
        this.mirror.position.copy(camera.position);
        this.mirror.lookAt(mesh.localToWorld(spot.set(0, 0.9, -40)));
      }
    } else {
      const far = this.view === 'far';
      // In a slide the camera stays behind the direction of travel, so the car is seen turned across the road.
      this.camH += wrapAngle(mesh.rotation.y - p.slipAngle * p.loose * 0.75 - this.camH) * Math.min(1, dt * CAMERA_RATE);
      const heading = this.camH + this.orbit + behind, sin = Math.sin(heading), cos = Math.cos(heading), back = (far ? 9.5 : 6.4) + frac * 1.6;
      camera.position.set(mesh.position.x - sin * back, mesh.position.y + (far ? 3.6 : 2.5), mesh.position.z - cos * back);
      aim.set(mesh.position.x + sin * 8, mesh.position.y + 1.1, mesh.position.z + cos * 8);
    }
    camera.position.x += (Math.random() - 0.5) * this.shake;
    camera.position.y += (Math.random() - 0.5) * this.shake;
    this.shake *= Math.exp(-6 * dt);
    camera.lookAt(aim);
    this.track.sky.position.copy(camera.position);
  }

  // Race order: finishers by time, then cars still running by distance, then knocked-out cars (latest out first).
  standings() {
    const alive = (r) => r.outAt ?? Infinity, timed = this.config.mode !== 'elimination';
    return [...this.racers].sort((a, b) => (timed && (a.finish ?? Infinity) - (b.finish ?? Infinity)) || (alive(a) === alive(b) ? 0 : alive(b) - alive(a)) || b.s - a.s);
  }

  // How the event went: stars (0 to 3) and a headline for the results screen.
  result() {
    const p = this.player, rule = this.rule, { mode, laps } = this.config, place = this.standings().indexOf(p) + 1;
    if (mode === 'race' || mode === 'elimination') return { place, stars: Math.max(0, 4 - place), title: `Finished P${place}` };
    if (mode === 'drag') {
      const lost = p.finish - Math.min(...this.racers.map((r) => r.finish ?? Infinity));
      return { place, stars: place === 1 ? 3 : lost < 0.5 ? 1 : 0, title: place === 1 ? `Drag won in ${p.finish.toFixed(2)} s` : `Beaten by ${lost.toFixed(2)} s` };
    }
    if (mode === 'duel') return { place, stars: place === 1 ? 3 : 0, title: place === 1 ? 'Boss beaten' : 'The boss wins' };
    if (mode === 'drift') return { stars: grade(p.tally.drift, TARGETS.drift), title: `${Math.round(p.tally.drift).toLocaleString()} drift points` };
    if (mode === 'overtake') return { stars: grade(rule.count, TARGETS.overtake), title: `${rule.count} overtakes` };
    if (mode === 'rush') return { stars: grade(p.score, TARGETS.rush), title: `${Math.round(p.score).toLocaleString()} points` };
    if (mode === 'speedtrap') {
      const average = rule.traps ? rule.trapSum / rule.traps : 0;
      return { stars: grade(average / (p.top * 3.6), TARGETS.speedtrap), title: `Average trap speed ${Math.round(average)} km/h` };
    }
    if (mode === 'checkpoint') {
      const done = p.lap > laps;
      return { stars: done ? 1 + grade(rule.timeLeft, [5, 12]) : 0, title: done ? `Finished with ${rule.timeLeft.toFixed(1)}s in hand` : 'Out of time' };
    }
    if (mode === 'pursuit') {
      const free = rule.busted < 1 && p.health > 0;
      return { stars: free ? 1 + grade(p.health, [40, 75]) : 0, title: free ? 'Escaped' : p.health > 0 ? 'Busted' : 'Wrecked' };
    }
    return { stars: 0, title: mode === 'trial' ? 'Time trial complete' : 'Drive over' };
  }

  goal() {
    const p = this.player, rule = this.rule, { mode, laps } = this.config, left = `${Math.ceil(rule.timeLeft)}s`;
    if (mode === 'elimination') return `Knockout in ${Math.ceil(rule.knockout)}s`;
    if (mode === 'drift') return `Drift ${Math.round(p.tally.drift).toLocaleString()} / ${TARGETS.drift[2].toLocaleString()}`;
    if (mode === 'overtake') return `Overtakes ${rule.count} / ${TARGETS.overtake[2]} · ${left}`;
    if (mode === 'rush') return `Target ${TARGETS.rush.find((target) => p.score < target)?.toLocaleString() ?? 'beaten'} · ${left}`;
    if (mode === 'checkpoint') return `Time left ${rule.timeLeft.toFixed(1)}s`;
    if (mode === 'pursuit') return `Heat ${'★'.repeat(rule.heat)} · escape in ${left}`;
    if (mode === 'speedtrap') return `Traps ${rule.traps} / ${TRAPS.length * laps}`;
    return '';
  }

  // True while a sharp bend is coming up fast and the car is not sliding yet: the moment to press DRIFT.
  bendAhead() {
    const p = this.player, track = this.track, i = (p.loc.i + Math.round(p.v * 0.9 / track.step)) % track.count;
    return this.state === 'racing' && !this.drag && !p.sliding && p.v > DRIFT_SPEED * 2 && Math.abs(track.turn[i]) > DRIFT_BEND;
  }

  hud() {
    const p = this.player, frac = Math.abs(p.v) / p.top, shown = Math.ceil(-this.clock), { places } = this.track.def.theme, order = this.standings().filter((r) => r.outAt === undefined);
    const gear = this.drag ? p.gear : Math.max(0, GEARS.findIndex((limit) => frac < limit)), low = gear ? GEARS[gear - 1] : 0;
    const rpm = this.drag ? Math.min(1, frac / DRAG_GEARS[gear]) : 0.25 + 0.75 * (frac - low) / (GEARS[gear] - low), lap = clamp(p.lap, 1, this.config.laps || Infinity);
    let message = '';
    if (this.state === 'countdown') message = String(shown);
    else if (this.state === 'finished') message = 'FINISH';
    else if (this.clock < 1 && this.clock >= this.note.until) message = 'GO!';
    else if (p.wrong) message = 'WRONG WAY';
    else if (this.clock < this.note.until) message = this.note.text;
    else if (this.drag && rpm >= DRAG_ZONE[0] && gear < DRAG_GEARS.length - 1) message = 'SHIFT';
    else if (p.drift.points > 20) message = `DRIFT ${Math.round(p.drift.points)} x${1 + Math.floor(p.drift.time / 2)}`;
    return {
      kmh: (this.manual && !this.drag ? Math.hypot(p.vx, p.vz) : Math.abs(p.v)) * 3.6, gear: gear + 1, rpm, zone: this.drag ? DRAG_ZONE : null,
      nitro: p.nitro / p.nitroMax, position: order.indexOf(p) + 1, total: order.length,
      lap: this.drag ? `${Math.max(0, Math.round(this.rule.finishAt - p.s))} m` : this.config.laps ? `Lap ${lap}/${this.config.laps}` : `Lap ${lap}`, time: Math.max(0, p.finish ?? this.clock),
      lapTime: p.lap > 0 && this.state === 'racing' ? this.clock - p.lapStart : 0, best: p.bestLap, message, warn: p.wrong || p.wreck > 0, big: this.state !== 'racing' || this.clock < 1,
      goal: this.goal(), bend: this.bendAhead(), learn: this.bendAhead() && !p.tally.drift && !p.drift.time, health: p.health / 100, busted: this.rule.busted, boost: p.boost, draft: p.draft,
      score: Math.round(p.score), combo: p.combo.mult, comboLeft: Math.max(0, p.combo.left / COMBO_TIME), popups: this.popups.splice(0),
      place: places[Math.floor((p.loc.i / this.track.count) * places.length)][0], trip: p.tally.distance / 1000,
      tower: order.slice(0, 8).map((r) => ({ name: r.name.split(' ')[0], gap: r === p ? 0 : Math.round(r.s - p.s), me: r === p })),
    };
  }

  sound(rpm) {
    const p = this.player;
    return { rpm, throttle: this.manual && !p.braking ? 1 : 0.2, slip: Math.min(1, p.slip / 12), speed: Math.min(1, Math.abs(p.v) / 110), boost: p.boost, voice: p.voice, siren: this.cops.length > 0 && this.manual, rain: this.weather.fall === 'rain' && !this.track.covered(p.loc.i) };
  }

  dispose() {
    dispose(this.track.group);
    dispose(this.effects.group);
    for (const r of [...this.racers, ...this.cops, ...this.traffic]) disposeCar(r.mesh);
    if (this.ghost) disposeCar(this.ghost.mesh);
    this.scene.environment.dispose();
  }
}
