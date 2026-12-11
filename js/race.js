import * as THREE from '../lib/three.module.min.js';
import { CARS, RIVALS, DIFFICULTY, TRACKS, TRAFFIC_SPEED, TRAFFIC_LANES, factoryBuild, tunedStats, byId } from './data.js';
import { Track } from './track.js';
import { buildCar, disposeCar } from './car.js';
import { buildTraffic } from './traffic.js';
import { environment, dispose } from './sky.js';
import { beep, thump } from './audio.js';

const BRAKE = 26, RIVAL_BRAKE = 18, COUNTDOWN = 3;
const GEARS = [0.17, 0.3, 0.45, 0.62, 0.8, 1.2];
const TRAFFIC_PAINT = [21, 22, 24, 19, 10];
const NEAR_MISS_BONUS = 0.6;
const { clamp } = THREE.MathUtils;
const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const aim = new THREE.Vector3();

export class Race {
  // config: { track, night, laps (0 = endless), rivals, difficulty, traffic }
  constructor(renderer, config, driver, carDef, build, shadowSize) {
    this.config = config;
    this.clock = -COUNTDOWN;
    this.state = 'countdown';
    this.view = 'chase';
    this.shake = 0;
    this.note = { text: '', until: 0 };
    this.track = new Track(byId(TRACKS, config.track), config.night);
    this.scene = new THREE.Scene();
    this.scene.fog = this.track.fog;
    this.scene.environment = environment(renderer, this.track.dome);
    this.scene.environmentIntensity = config.night ? 1.5 : 0.7;
    this.scene.add(this.track.group);
    this.track.sun.shadow.mapSize.setScalar(shadowSize);
    this.camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.4, 12000);

    const { mods } = driver, pace = DIFFICULTY[config.difficulty].pace, stats = tunedStats(carDef, build);
    const top = (stats.top / 3.6) * (mods.top ?? 1), accel = stats.accel * (mods.accel ?? 1), grip = stats.grip * (mods.grip ?? 1);
    const cast = [...RIVALS].sort(() => Math.random() - 0.5).slice(0, config.rivals);
    this.racers = [];
    cast.forEach((who, k) => {
      const def = byId(CARS, who.car), skill = pace * (0.95 + who.skill + 0.05 * (1 - k / Math.max(1, cast.length - 1)));
      this.addRacer(k, { name: who.name, car: def.name, mesh: buildCar(def, { ...factoryBuild(def), ...who.look }), top: top * skill, accel: accel * skill, grip: grip * skill * 0.9, lane: (k % 3 - 1) * 1.6 });
    });
    const nitro = stats.nitro * (mods.nitro ?? 1);
    const p = this.addRacer(cast.length, { name: driver.name, car: carDef.name, mesh: buildCar(carDef, build), top, accel, grip, lane: 0, isPlayer: true });
    Object.assign(p, {
      nitroMax: nitro, nitro, brake: BRAKE * stats.brake * (mods.brake ?? 1), bonus: mods.bonus ?? 1, boost: false, steer: 0, slip: 0, lap: 0,
      lapStart: 0, bestLap: null, wrong: false, braking: false, vx: 0, vz: 0, loc: { i: 0, lateral: 0, y: 0, dist: 0 },
    });
    this.player = p;
    this.resetPlayer(this.track.place(p.s, p.lat, aim), p.lat);
    this.camH = p.h;
    this.traffic = config.traffic ? this.spawnTraffic() : [];
    if (config.night) {
      const lamp = new THREE.SpotLight(p.mesh.userData.lampHex, 500, 220, 0.5, 1, 1.1);
      lamp.position.set(0, 0.9, 1.4);
      lamp.target.position.set(0, -0.4, 30);
      p.mesh.add(lamp, lamp.target);
    }
    this.update(0, null);
  }

  addRacer(slot, racer) {
    const hw = this.track.halfWidth;
    Object.assign(racer, { len: racer.mesh.userData.len, wid: racer.mesh.userData.wid, s: this.track.length - 8 - slot * 6, lat: (slot % 2 ? 1 : -1) * hw * 0.42, v: 0, drift: 0, finish: null });
    racer.mesh.rotation.order = 'YXZ';
    this.scene.add(racer.mesh);
    this.racers.push(racer);
    return racer;
  }

  // Everyday vehicles spread around the lap, clear of the start grid, each cruising in a lane.
  spawnTraffic() {
    const { count, mix } = this.track.def.theme.traffic, L = this.track.length, list = [];
    for (let k = 0; k < count; k++) {
      const kind = mix[Math.floor(Math.random() * mix.length)], [slow, fast] = TRAFFIC_SPEED[kind];
      const mesh = kind === 'car' ? buildCar(CARS[k % 5], { ...factoryBuild(CARS[k % 5]), paint: TRAFFIC_PAINT[k % 5], wing: 0, hood: 0, livery: 0 }) : buildTraffic(kind, k);
      const lane = TRAFFIC_LANES[k % TRAFFIC_LANES.length] * this.track.halfWidth, cruise = (slow + Math.random() * (fast - slow)) / 3.6;
      const vehicle = { mesh, lane, lat: lane, cruise, v: cruise, drift: 0, passed: false, s: 100 + ((k + Math.random() * 0.6) / count) * (L - 300), len: mesh.userData.len, wid: mesh.userData.wid };
      mesh.rotation.order = 'YXZ';
      this.scene.add(mesh);
      list.push(vehicle);
    }
    return list;
  }

  // Puts the player on the road at sample i, stopped and facing along the lap.
  resetPlayer(i, lat) {
    const p = this.player, t = this.track.tan[i], at = this.track.pos[i], r = this.track.right[i];
    Object.assign(p, { x: at.x + r.x * lat, z: at.z + r.z * lat, h: Math.atan2(t.x, t.z), vx: 0, vz: 0, v: 0 });
    this.track.locate(p.x, p.z, i, p.loc);
    p.y = p.loc.y;
  }

  action(name) {
    if (name === 'camera') this.view = this.view === 'chase' ? 'hood' : 'chase';
    if (name === 'reset' && this.state === 'racing') this.resetPlayer(this.player.loc.i, 0);
  }

  lapGap(d) {
    const L = this.track.length;
    return ((d % L) + 1.5 * L) % L - L / 2;
  }

  update(dt, input) {
    const before = Math.ceil(-this.clock);
    this.clock += dt;
    if (this.state === 'countdown') {
      const now = Math.ceil(-this.clock);
      if (now !== before) beep(now > 0 ? 440 : 880, now > 0 ? 0.15 : 0.5);
      if (this.clock >= 0) this.state = 'racing';
    }
    if (this.clock >= 0) {
      for (const r of this.racers) {
        if (r === this.player && this.state === 'racing') this.drivePlayer(dt, input);
        else this.driveRival(r, dt);
      }
      for (const t of this.traffic) this.driveTraffic(t, dt);
      this.contacts();
    }
    for (const r of this.racers) this.pose(r, dt);
    for (const t of this.traffic) this.pose(t, dt);
    this.track.aimSun(this.player.mesh.position);
    this.updateCamera(dt);
  }

  drivePlayer(dt, input) {
    const p = this.player, track = this.track;
    p.steer += (input.steer - p.steer) * Math.min(1, dt * 8);
    const speed = Math.abs(p.v);
    const yaw = Math.min(2 * Math.min(1, speed / 7), p.grip / Math.max(speed, 1)) * (input.hand ? 1.7 : 1);
    p.h -= p.steer * yaw * Math.sign(p.v) * dt;
    const sin = Math.sin(p.h), cos = Math.cos(p.h);
    let vf = p.vx * sin + p.vz * cos, vl = p.vz * sin - p.vx * cos;

    const offRoad = Math.abs(p.lat) > track.halfWidth;
    p.boost = input.nitro && p.nitro > 0 && vf > 5;
    p.nitro = p.boost ? Math.max(0, p.nitro - dt) : Math.min(p.nitroMax, p.nitro + dt * 0.15);
    p.braking = input.brake;
    const top = p.top * (p.boost ? 1.12 : 1) * (offRoad ? 0.6 : 1);
    // The car accelerates by itself; the driver only steers, brakes and fires the nitro.
    if (p.braking) vf = Math.max(0, vf - p.brake * dt);
    else vf += (vf < 0 ? BRAKE : p.accel * (p.boost ? 1.8 : 1) * Math.max(0, 1 - (vf / top) ** 2)) * dt;
    if (vf > top) vf -= (vf - top) * 2 * dt;
    if (track.narrow[p.loc.i] && vf > 20) this.shake = Math.max(this.shake, 0.05);
    vf -= Math.sign(vf) * Math.min(Math.abs(vf), Math.abs(vl) * 0.6 * dt);
    vl *= Math.exp(-(input.hand ? 1.5 : offRoad ? 4 : 9) * dt);
    p.slip = Math.abs(vl);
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
        if (into > 3) this.bump(into / 30);
      }
    }
    const n = track.count;
    if (prev > n * 0.75 && loc.i < n * 0.25) this.crossLine();
    else if (prev < n * 0.25 && loc.i > n * 0.75) p.lap--;
    p.wrong = p.vx * t.x + p.vz * t.z < -3;
    p.lat = loc.lateral;
    p.y = loc.y;
    p.v = p.vx * Math.sin(p.h) + p.vz * Math.cos(p.h);
    p.s = p.lap * track.length + loc.dist;
  }

  crossLine() {
    const p = this.player;
    p.lap++;
    if (p.lap > 1) p.bestLap = Math.min(p.bestLap ?? Infinity, this.clock - p.lapStart);
    p.lapStart = this.clock;
    if (this.config.laps && p.lap > this.config.laps) {
      p.finish = this.clock;
      this.state = 'finished';
    }
  }

  bump(strength) {
    thump(strength);
    this.shake = Math.min(1, this.shake + strength);
  }

  // Rivals (and the player's car after the finish) follow the road in lap coordinates.
  driveRival(r, dt) {
    const track = this.track, n = track.count, L = track.length, laps = this.config.laps;
    const i = Math.floor((((r.s % L) + L) % L) / track.step) % n;
    let top = r.top;
    if (r.finish !== null) top *= 0.5;
    else if (!r.isPlayer) {
      const lead = r.s - this.player.s;
      top *= lead > 150 ? 0.94 : lead < -150 ? 1.05 : 1;
    }
    let allow = top;
    const reach = Math.ceil((r.v * r.v / (2 * RIVAL_BRAKE) + 20) / track.step);
    for (let k = 0; k < reach; k += 2) {
      const bend = Math.abs(track.turn[(i + k) % n]);
      if (bend > 1e-4) allow = Math.min(allow, Math.sqrt(r.grip / bend + 1.6 * RIVAL_BRAKE * k * track.step));
    }
    r.v = r.v < allow ? Math.min(allow, r.v + r.accel * Math.max(0, 1 - (r.v / top) ** 2) * dt) : Math.max(allow, r.v - RIVAL_BRAKE * dt);

    const edge = track.halfWidth - 1.4, look = (i + Math.round(r.v * 0.9 / track.step)) % n;
    let target = clamp(track.turn[look] * 700, -1, 1) * edge * 0.7 + r.lane;
    for (const list of [this.racers, this.traffic]) for (const other of list) {
      const gap = this.lapGap(other.s - r.s);
      if (other !== r && gap > 0 && gap < 14 + other.len + r.v * 0.25 && Math.abs(other.lat - r.lat) < other.wid / 2 + 1.5) target = other.lat + (other.lat > 0 ? -1 : 1) * (other.wid / 2 + 2);
    }
    const slide = clamp(clamp(target, -edge, edge - track.narrow[look]) - r.lat, -5 * dt, 5 * dt);
    r.lat += slide;
    r.drift = dt > 0 ? slide / dt : 0;
    r.s += r.v * dt / Math.max(0.6, 1 - r.lat * track.turn[i]);
    if (laps && r.finish === null && r.s >= (laps + 1) * L) r.finish = this.clock;
  }

  driveTraffic(t, dt) {
    const track = this.track;
    let limit = t.cruise;
    for (const other of this.traffic) {
      const gap = this.lapGap(other.s - t.s);
      if (other !== t && gap > 0 && gap < 10 + other.len && Math.abs(other.lat - t.lat) < 2) limit = Math.min(limit, other.v);
    }
    t.v += clamp(limit - t.v, -8 * dt, 3 * dt);
    t.lat += clamp(t.lane - t.lat, -dt, dt);
    t.s += t.v * dt;
    const ahead = this.lapGap(t.s - this.player.s);
    if (Math.abs(ahead) > 40) t.passed = false;
  }

  get manual() {
    return this.state === 'racing';
  }

  contacts() {
    const list = [...this.racers, ...this.traffic], racers = this.racers.length, p = this.player;
    for (let a = 0; a < racers; a++) for (let b = a + 1; b < list.length; b++) {
      const ra = list[a], rb = list[b], ds = this.lapGap(ra.s - rb.s), dl = ra.lat - rb.lat;
      const reach = (ra.len + rb.len) / 2, width = (ra.wid + rb.wid) / 2;
      if (Math.abs(ds) >= reach || Math.abs(dl) >= width) {
        // Squeezing past traffic at speed without touching it refills some nitro.
        if (ra === p && b >= racers && !rb.passed && Math.abs(ds) < reach && Math.abs(dl) < width + 1.2 && p.v - rb.v > 12) {
          rb.passed = true;
          p.nitro = Math.min(p.nitroMax, p.nitro + NEAR_MISS_BONUS * p.bonus);
          this.note = { text: 'NEAR MISS', until: this.clock + 1 };
        }
        continue;
      }
      const push = ((width - Math.abs(dl)) / 2) * (dl >= 0 ? 1 : -1);
      this.shove(ra, push);
      this.shove(rb, -push);
      const [back, front] = ds < 0 ? [ra, rb] : [rb, ra];
      if (back.v > front.v) {
        if ((ra.isPlayer || rb.isPlayer) && back.v - front.v > 2) this.bump((back.v - front.v) / 30);
        const mid = (back.v + front.v) / 2;
        this.setSpeed(back, mid - 1);
        this.setSpeed(front, mid + 1);
      }
    }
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
    const { mesh } = r, { wheels, steer, tail, radius } = mesh.userData, track = this.track;
    let t, turn = 0;
    if (r === this.player && this.state !== 'finished') {
      t = track.tan[r.loc.i];
      mesh.position.set(r.x, r.y, r.z);
      mesh.rotation.y = r.h;
      turn = -r.steer * 0.4;
      tail.emissiveIntensity = r.braking ? 4 : 0.6;
      for (const flame of mesh.userData.flames) {
        flame.visible = r.boost;
        flame.scale.z = 0.7 + Math.random() * 0.6;
      }
    } else {
      t = track.tan[track.place(r.s, r.lat, mesh.position)];
      mesh.rotation.y = Math.atan2(t.x, t.z) - Math.atan2(r.drift, Math.max(r.v, 25));
    }
    mesh.rotation.x = -Math.asin(t.y) * Math.cos(mesh.rotation.y - Math.atan2(t.x, t.z));
    for (const pivot of steer) pivot.rotation.y = turn;
    for (const wheel of wheels) wheel.rotation.x += r.v * dt / radius;
  }

  updateCamera(dt) {
    const p = this.player, mesh = p.mesh, camera = this.camera, frac = Math.min(1, Math.abs(p.v) / p.top);
    camera.fov += (62 + frac * 18 + (p.boost ? 7 : 0) - camera.fov) * Math.min(1, dt * 4);
    camera.updateProjectionMatrix();
    if (this.view === 'hood') {
      mesh.updateMatrixWorld();
      mesh.localToWorld(camera.position.copy(mesh.userData.eye));
      mesh.localToWorld(aim.set(0, 0.9, 40));
    } else {
      this.camH += wrapAngle(mesh.rotation.y - this.camH) * Math.min(1, dt * 6);
      const sin = Math.sin(this.camH), cos = Math.cos(this.camH), back = 6.4 + frac * 1.6;
      camera.position.set(mesh.position.x - sin * back, mesh.position.y + 2.5, mesh.position.z - cos * back);
      aim.set(mesh.position.x + sin * 8, mesh.position.y + 1.1, mesh.position.z + cos * 8);
    }
    camera.position.x += (Math.random() - 0.5) * this.shake;
    camera.position.y += (Math.random() - 0.5) * this.shake;
    this.shake *= Math.exp(-6 * dt);
    camera.lookAt(aim);
    this.track.sky.position.copy(camera.position);
  }

  // Race order: finishers by time, then everyone else by distance covered.
  standings() {
    return [...this.racers].sort((a, b) => (a.finish ?? Infinity) - (b.finish ?? Infinity) || b.s - a.s);
  }

  hud() {
    const p = this.player, frac = Math.abs(p.v) / p.top, shown = Math.ceil(-this.clock);
    const gear = Math.max(0, GEARS.findIndex((limit) => frac < limit)), low = gear ? GEARS[gear - 1] : 0;
    let message = '';
    if (this.state === 'countdown') message = String(shown);
    else if (this.state === 'finished') message = 'FINISH';
    else if (this.clock < 1) message = 'GO!';
    else if (p.wrong) message = 'WRONG WAY';
    else if (this.clock < this.note.until) message = this.note.text;
    return {
      kmh: Math.round(Math.abs(p.v) * 3.6), gear: gear + 1, rpm: 0.25 + 0.75 * (frac - low) / (GEARS[gear] - low),
      nitro: p.nitro / p.nitroMax, position: this.standings().indexOf(p) + 1, total: this.racers.length,
      lap: clamp(p.lap, 1, this.config.laps || Infinity), laps: this.config.laps, time: Math.max(0, p.finish ?? this.clock),
      lapTime: p.lap > 0 && this.state === 'racing' ? this.clock - p.lapStart : 0, best: p.bestLap, message, warn: p.wrong,
    };
  }

  sound(rpm) {
    const p = this.player;
    return { rpm, throttle: this.manual && !p.braking ? 1 : 0.2, slip: Math.min(1, p.slip / 12), speed: Math.min(1, Math.abs(p.v) / 110), boost: p.boost };
  }

  dispose() {
    dispose(this.track.group);
    for (const r of [...this.racers, ...this.traffic]) disposeCar(r.mesh);
    this.scene.environment.dispose();
  }
}
