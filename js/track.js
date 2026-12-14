import * as THREE from '../lib/three.module.min.js';
import { skyDome } from './sky.js';
import { buildScenery } from './scenery.js';
import { BARRIER_GAP, SNOW, hash, noise, seeded, canvasTexture, grain, glowTexture, ribbon, instances } from './kit.js';

const STEP = 4;
const TERRAIN_ROWS = [0, 3, 12, 30, 60, 110, 170];
const TERRAIN_REACH = TERRAIN_ROWS.at(-1);
const BARRIER_HEIGHT = 0.85, BARRIER_DEPTH = 0.4;
const SHADOW_RANGE = 70;
const NARROW_RAMP = 30;
const STRIKE_EVERY = 9;
// Barrier light strips as colours brighter than white, so they bloom: [outside, inside] of the loop.
const NEON = [[0.25, 1.7, 2.6], [2.8, 1.1, 0.25]];
// Bridges: samples over which the banks fall away under each end of the deck, and half the width of the water below.
const BANK = 6, WATER_REACH = 190;
const { clamp } = THREE.MathUtils;

// Tarmac with lane lines. Two-way roads get a solid yellow centre line; one-way highways only white dashes.
function roadTexture(lanes, oneWay) {
  return canvasTexture(512, 1024, (g) => {
    const lane = 472 / lanes;
    g.fillStyle = '#34363a';
    g.fillRect(0, 0, 512, 1024);
    for (let k = 0; k < lanes; k++) for (const wheel of [0.28, 0.72]) {
      const x = 20 + (k + wheel) * lane, half = lane * 0.2, track = g.createLinearGradient(x - half, 0, x + half, 0);
      track.addColorStop(0, 'rgba(0,0,0,0)');
      track.addColorStop(0.5, 'rgba(0,0,0,0.2)');
      track.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = track;
      g.fillRect(x - half, 0, half * 2, 1024);
    }
    g.fillStyle = '#d9d6cb';
    g.fillRect(16, 0, 8, 1024);
    g.fillRect(488, 0, 8, 1024);
    for (let k = 1; k < lanes; k++) {
      const centre = !oneWay && k === lanes / 2;
      g.fillStyle = centre ? '#c99a1a' : '#d9d6cb';
      g.fillRect(20 + k * lane - 3, 0, centre ? 7 : 6, centre ? 1024 : 400);
    }
    grain(g, 512, 1024, 26000, 3, 0.16);
    g.strokeStyle = 'rgba(12,12,13,0.5)';
    for (let k = 0; k < 7; k++) {
      g.beginPath();
      g.moveTo(hash(k, 11) * 512, hash(k, 12) * 1024);
      for (let j = 1; j < 6; j++) g.lineTo(hash(k, 11) * 512 + (hash(k, j) - 0.5) * 120, hash(k, 12) * 1024 + j * 26);
      g.stroke();
    }
  });
}

function barrierTexture([first, second]) {
  return canvasTexture(256, 64, (g) => {
    g.fillStyle = first;
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = second;
    g.fillRect(128, 0, 128, 64);
    const dirt = g.createLinearGradient(0, 0, 0, 64);
    dirt.addColorStop(0, 'rgba(40,34,26,0.55)');
    dirt.addColorStop(0.5, 'rgba(40,34,26,0.1)');
    g.fillStyle = dirt;
    g.fillRect(0, 0, 256, 64);
    grain(g, 256, 64, 2500, 4, 0.25);
  });
}

function detailTexture() {
  return canvasTexture(256, 256, (g) => {
    g.fillStyle = '#d2d2d2';
    g.fillRect(0, 0, 256, 256);
    grain(g, 256, 256, 9000, 7, 0.16);
  });
}

function checkerTexture() {
  return canvasTexture(128, 16, (g) => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) {
      g.fillStyle = (x + y) % 2 ? '#111' : '#eee';
      g.fillRect(x * 8, y * 8, 8, 8);
    }
  });
}

function cloudTexture() {
  const texture = canvasTexture(512, 512, (g) => {
    const rng = seeded(5);
    for (let k = 0; k < 150; k++) {
      const a = rng() * 6.283, r = rng() * 200, x = 256 + Math.cos(a) * r, y = 256 + Math.sin(a) * r, size = 14 + rng() * 34;
      const puff = g.createRadialGradient(x, y, 0, x, y, size);
      puff.addColorStop(0, `rgba(255,255,255,${0.1 + rng() * 0.22})`);
      puff.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = puff;
      g.fillRect(x - size, y - size, size * 2, size * 2);
    }
  });
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// Roughness of a wet road: mirror-smooth puddles in the wheel tracks and hollows, damp tarmac between them.
function puddleTexture() {
  const texture = canvasTexture(256, 512, (g) => {
    g.fillStyle = '#5a5a5a';
    g.fillRect(0, 0, 256, 512);
    for (let k = 0; k < 90; k++) {
      const x = hash(k, 21) * 256, y = hash(k, 22) * 512, w = 14 + hash(k, 23) * 46, pool = g.createRadialGradient(x, y, 0, x, y, w);
      pool.addColorStop(0, 'rgba(12,12,12,0.95)');
      pool.addColorStop(0.7, 'rgba(12,12,12,0.7)');
      pool.addColorStop(1, 'rgba(12,12,12,0)');
      g.fillStyle = pool;
      g.save();
      g.translate(x, y);
      g.scale(0.6, 1.8);
      g.translate(-x, -y);
      g.fillRect(x - w, y - w, w * 2, w * 2);
      g.restore();
    }
    grain(g, 256, 512, 5000, 3, 0.2);
  });
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

export class Track {
  // time and weather: entries of TIMES and WEATHERS in data.js.
  constructor(def, time, weather) {
    this.def = def;
    this.time = time;
    this.weather = weather;
    this.halfWidth = def.width / 2;
    this.wall = this.halfWidth + 1.6;
    this.flash = 0;
    this.dir = new THREE.Vector3();
    this.group = new THREE.Group();
    this.sky = new THREE.Group();
    this.group.add(this.sky);
    this.detail = detailTexture();
    this.buildPath();
    this.buildAtmosphere();
    this.buildRoad();
    this.buildTerrain();
    buildScenery(this);
  }

  buildPath() {
    const { radius, wobble, hills, theme } = this.def, control = [];
    for (let j = 0; j < 160; j++) {
      const a = (j / 160) * Math.PI * 2;
      let r = 1, y = 0;
      for (const [waves, amount, phase] of wobble) r += amount * Math.sin(waves * a + phase);
      for (const [waves, metres, phase] of hills) y += metres * Math.sin(waves * a + phase);
      control.push(new THREE.Vector3(Math.cos(a) * r * radius, y, Math.sin(a) * r * radius));
    }
    const curve = new THREE.CatmullRomCurve3(control, true, 'centripetal');
    this.count = Math.round(curve.getLength() / STEP);
    this.pos = curve.getSpacedPoints(this.count).slice(0, this.count);
    this.step = this.pos[0].distanceTo(this.pos[1]);
    this.length = this.step * this.count;
    const n = this.count;
    this.tan = this.pos.map((p, i) => this.pos[(i + 1) % n].clone().sub(this.pos[(i + n - 1) % n]).normalize());
    this.right = this.tan.map((t) => new THREE.Vector3(-t.z, 0, t.x).normalize());
    // Signed curvature (1/m), positive when the road bends to the right, smoothed over 5 samples.
    const raw = this.tan.map((t, i) => this.tan[(i + 1) % n].clone().sub(t).dot(this.right[i]) / this.step);
    this.turn = raw.map((_, i) => (raw[(i + n - 2) % n] + raw[(i + n - 1) % n] + raw[i] + raw[(i + 1) % n] + raw[(i + 2) % n]) / 5);
    this.minY = Math.min(...this.pos.map((p) => p.y));
    this.floorY = this.minY - theme.drop;
    // Metres of road taken over by bazaar stalls on the inside edge, ramped in and out of each zone.
    this.narrow = new Float32Array(n);
    this.tunnel = (theme.tunnel ?? [0, 0]).map((f) => Math.round(f * n));
    // Bridges: [{ from, to (samples), kind, floor (height of the ground under the deck) }]. gorge is how far the land
    // has fallen away under each sample (0 = normal ground, 1 = the gorge floor).
    this.gorge = new Float32Array(n);
    this.bridges = (theme.bridges ?? []).map(([start, end, kind]) => {
      const from = Math.round(start * n), to = Math.round(end * n), floor = Math.min(...this.pos.slice(from, to + 1).map((p) => p.y)) - theme.gorge;
      for (let i = from; i <= to; i++) this.gorge[i] = Math.min(1, (i - from) / BANK, (to - i) / BANK);
      return { from, to, kind, floor };
    });
    for (const [from, to, metres] of theme.bazaars ?? []) {
      for (let i = Math.floor(from * n); i < to * n; i++) this.narrow[i] = metres * Math.min(1, (i - from * n) / NARROW_RAMP, (to * n - i) / NARROW_RAMP);
    }
  }

  // Furthest a car's centre may sit from the road centre on the given side at sample i.
  limit(i, side) {
    return side > 0 ? this.wall - this.narrow[i] : this.wall;
  }

  // Road sample at s metres along the lap.
  index(s) {
    return Math.floor((((s % this.length) + this.length) % this.length) / this.step) % this.count;
  }

  // Direction of the road f samples past sample i (f from -1 to 1), blended between samples so it turns smoothly.
  heading(i, f, out) {
    const n = this.count;
    return out.lerpVectors(this.tan[i], this.tan[(i + (f < 0 ? n - 1 : 1)) % n], Math.abs(f)).normalize();
  }

  // Road-relative position to world space. s is metres along the lap, lat is metres right of centre. Leaves the
  // road's direction at that spot in this.dir and returns the road sample.
  place(s, lat, out) {
    const f = (((s % this.length) + this.length) % this.length) / this.step, i = Math.floor(f) % this.count, dir = this.heading(i, f - Math.floor(f), this.dir);
    out.lerpVectors(this.pos[i], this.pos[(i + 1) % this.count], f - Math.floor(f));
    out.x -= dir.z * lat / Math.hypot(dir.x, dir.z);
    out.z += dir.x * lat / Math.hypot(dir.x, dir.z);
    return i;
  }

  // Nearest road sample to a world point, searched around the last known sample. out.f is how far past the sample
  // the point is, in samples (-0.5 to 0.5).
  locate(x, z, hint, out) {
    let best = hint, bestDist = Infinity;
    for (let o = -12; o <= 12; o++) {
      const i = (hint + o + this.count) % this.count, p = this.pos[i], d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bestDist) { bestDist = d; best = i; }
    }
    const n = this.count, p = this.pos[best], t = this.tan[best], r = this.right[best], dx = x - p.x, dz = z - p.z;
    const along = dx * t.x + dz * t.z, f = clamp(along / this.step, -1, 1);
    out.i = best;
    out.f = f;
    out.lateral = dx * r.x + dz * r.z;
    out.y = p.y + (this.pos[(best + (f < 0 ? n - 1 : 1)) % n].y - p.y) * Math.abs(f);
    out.dist = best * this.step + along;
    return out;
  }

  // Land height beside the road. side is -1 (outside of the loop) or 1 (inside), off is metres past the road edge.
  spot(i, side, off) {
    const p = this.pos[i], r = this.right[i], theme = this.def.theme, d = side * (this.halfWidth + off);
    const x = p.x + r.x * d, z = p.z + r.z * d;
    const t = Math.max(0, off - 3) / (TERRAIN_REACH - 3), ease = t * t * (3 - 2 * t);
    const target = side > 0 ? this.floorY : p.y + theme.rise;
    const bumps = (noise(x * 0.02, z * 0.02) - 0.5) * theme.rough * Math.min(1, t * 4);
    const y = p.y + (target - p.y) * ease + bumps, g = this.gorge[i];
    if (!g) return { x, y, z, ease };
    const floor = this.bridges.find((bridge) => i >= bridge.from && i <= bridge.to).floor + noise(x * 0.05, z * 0.05) * 3;
    return { x, y: y + (Math.min(y, floor) - y) * g * g * (3 - 2 * g), z, ease };
  }

  // Whether sample i is ordinary open roadside: not in a tunnel and not on a bridge.
  open(i) {
    return !this.covered(i) && !this.gorge[i];
  }

  buildAtmosphere() {
    const { theme } = this.def, { time, weather } = this, grey = weather.grey ?? 0;
    const [top, horizon] = (time.sky ?? theme.sky[time.dark ? 'night' : 'day']).map((hex) => new THREE.Color(hex));
    const overcast = new THREE.Color(time.dark ? 0x0b0d12 : time.glow ? 0x6e6668 : 0x9aa1a8);
    top.lerp(overcast, grey);
    horizon.lerp(overcast, grey * 0.85);
    const glow = time.glow ? new THREE.Color(time.glow).lerp(horizon, grey) : null;
    this.sunDir = new THREE.Vector3(...time.sun).normalize();
    this.sky.add(skyDome(top, horizon, this.sunDir, glow));
    this.fog = new THREE.FogExp2(horizon.clone().lerp(top, glow ? 0.35 : 0), theme.fog[time.dark ? 1 : 0] * weather.fog);

    const overlay = { fog: false, transparent: true, depthWrite: false };
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ ...overlay, map: glowTexture(), color: time.dark ? 0xcfd8ff : time.light, opacity: 1 - grey, blending: THREE.AdditiveBlending }));
    disc.position.copy(this.sunDir).multiplyScalar(4400);
    disc.scale.setScalar(time.dark ? 700 : glow ? 3200 : 2200);
    this.sky.add(disc);

    // Cloud bank: scattered flat puffs that pick up the sunset colour and close in when the weather turns.
    const rng = seeded(this.def.radius + 3), puffs = [], tint = new THREE.Color(time.dark ? 0x56607a : 0xffffff);
    if (glow) tint.lerp(glow, 0.5);
    tint.lerp(overcast, grey).multiplyScalar(1 - grey * 0.35);
    for (let k = 0; k < 24 + grey * 70; k++) {
      const a = rng() * Math.PI * 2, dist = 500 + rng() * 3700;
      puffs.push({ x: Math.cos(a) * dist, y: 620 + rng() * 420, z: Math.sin(a) * dist, w: 800 + rng() * 1400, h: 1, turn: rng() * 6 });
    }
    const cloud = new THREE.MeshBasicMaterial({ ...overlay, map: cloudTexture(), color: tint, opacity: time.dark ? 0.5 : 0.95 });
    this.sky.add(instances(new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), cloud, puffs, false));

    if (time.dark && grey < 0.5) {
      const stars = [];
      for (let k = 0; k < 900; k++) {
        const a = rng() * Math.PI * 2, up = 0.05 + rng() * 0.95, flat = Math.sqrt(1 - up * up);
        stars.push(Math.cos(a) * flat * 4600, up * 4600, Math.sin(a) * flat * 4600);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
      this.sky.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })));
    }

    // Overcast weather trades direct sun for soft light from the whole sky.
    this.fill = time.dark ? time.fill * theme.nightGlow : time.fill * (1 + grey * 0.5);
    this.hemi = time.dark
      ? new THREE.HemisphereLight(0x6a7fae, 0x1a1c24, this.fill)
      : new THREE.HemisphereLight(new THREE.Color(0xdfeaff).lerp(horizon, glow ? 0.5 : grey * 0.5), theme.ground, this.fill);
    // The sun (or moon) casts shadows in a box that follows the player; see aimSun().
    this.sun = new THREE.DirectionalLight(time.light, time.power * (1 - grey * 0.8));
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, { left: -SHADOW_RANGE, right: SHADOW_RANGE, top: SHADOW_RANGE, bottom: -SHADOW_RANGE, near: 1, far: 500 });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.06;
    this.group.add(this.hemi, this.sun, this.sun.target);
  }

  aimSun(focus) {
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.sunDir, 220);
  }

  // Lightning in stormy weather: the sky light flickers. Returns true on the frame a bolt strikes.
  storm(dt) {
    const strike = Boolean(this.weather.storm) && Math.random() < dt / STRIKE_EVERY;
    this.flash = strike ? 1 : Math.max(0, this.flash - dt * 3);
    this.hemi.intensity = this.fill + this.flash * (Math.random() < 0.7 ? 7 : 0);
    return strike;
  }

  // Whether road sample i is under a tunnel roof.
  covered(i) {
    return i >= this.tunnel[0] && i < this.tunnel[1];
  }

  buildRoad() {
    const hw = this.halfWidth, theme = this.def.theme;
    const road = ribbon(this.count, 2, (i, r, raw, data) => {
      const p = this.pos[i], right = this.right[i], lat = r ? hw : -hw;
      data.pos.push(p.x + right.x * lat, p.y + 0.02, p.z + right.z * lat);
      data.uv.push(r, (raw * this.step) / 12);
    });
    const wet = this.weather.wet ?? 0, tarmac = new THREE.MeshStandardMaterial({ map: roadTexture(theme.lanes ?? 4, theme.oneWay), roughness: 0.72 - wet * 0.3 });
    if (wet === 1) Object.assign(tarmac, { roughness: 1, roughnessMap: puddleTexture(), color: new THREE.Color(0x9a9da3) });
    const surface = new THREE.Mesh(road, tarmac);
    surface.receiveShadow = true;
    this.group.add(surface);

    const concrete = new THREE.MeshStandardMaterial({ map: barrierTexture(theme.barrier), roughness: 0.9, side: THREE.DoubleSide });
    const profile = [[0, 0, 0], [0.08, BARRIER_HEIGHT, 1], [BARRIER_DEPTH - 0.08, BARRIER_HEIGHT, 1], [BARRIER_DEPTH, 0, 0]];
    for (const side of [-1, 1]) {
      const barrier = ribbon(this.count, profile.length, (i, r, raw, data) => {
        const p = this.pos[i], right = this.right[i], [out, up, v] = profile[r], lat = side * (hw + BARRIER_GAP + out);
        data.pos.push(p.x + right.x * lat, p.y + up, p.z + right.z * lat);
        data.uv.push((raw * this.step) / 5, v);
      });
      const wall = new THREE.Mesh(barrier, concrete);
      wall.castShadow = wall.receiveShadow = true;
      this.group.add(wall);
    }

    // City maps after dark: a strip of light along the top of each barrier, cold on one side and warm on the other.
    if (theme.neon && this.time.lit) {
      for (const [side, color] of [[-1, NEON[0]], [1, NEON[1]]]) {
        const strip = ribbon(this.count, 2, (i, r, raw, data) => {
          const p = this.pos[i], right = this.right[i], lat = side * (hw + BARRIER_GAP + 0.14 + r * 0.12);
          data.pos.push(p.x + right.x * lat, p.y + BARRIER_HEIGHT + 0.03, p.z + right.z * lat);
        });
        this.group.add(new THREE.Mesh(strip, new THREE.MeshBasicMaterial({ color: new THREE.Color(...color), side: THREE.DoubleSide })));
      }
    }

    const span = 2 * (hw + BARRIER_GAP), heading = Math.atan2(this.tan[0].x, this.tan[0].z);
    const gantry = new THREE.Group();
    const banner = new THREE.Mesh(new THREE.BoxGeometry(span, 1.4, 0.3), new THREE.MeshBasicMaterial({ map: checkerTexture() }));
    banner.position.y = 7;
    gantry.add(banner);
    const postMaterial = new THREE.MeshStandardMaterial({ color: 0x3a3d44, roughness: 0.6 });
    for (const x of [-span / 2, span / 2]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.4, 7.7, 0.4), postMaterial);
      post.position.set(x, 3.85, 0);
      gantry.add(post);
    }
    gantry.position.copy(this.pos[0]);
    gantry.rotation.y = heading;
    this.group.add(gantry);
  }

  buildTerrain() {
    const theme = this.def.theme, rows = TERRAIN_ROWS.length;
    const white = this.weather.white ?? 0, [ground, far, shoulder] = [theme.ground, theme.far, theme.shoulder].map((hex) => new THREE.Color(hex).lerp(SNOW, white)), mix = new THREE.Color();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: this.detail, roughness: 1 });
    for (const side of [-1, 1]) {
      // Rows always run left to right across the direction of travel so faces point up.
      const order = side < 0 ? [...TERRAIN_ROWS].reverse() : TERRAIN_ROWS;
      const geo = ribbon(this.count, rows, (i, r, raw, data) => {
        const off = order[r], at = this.spot(i, side, off);
        data.pos.push(at.x, at.y, at.z);
        data.uv.push(at.x / 9, at.z / 9);
        if (off <= 3 && !this.gorge[i]) mix.copy(shoulder);
        else if (theme.snowLine !== undefined && at.y - this.minY > theme.snowLine + noise(at.x * 0.03, at.z * 0.03) * 16) mix.copy(SNOW);
        else mix.lerpColors(ground, far, at.ease);
        mix.multiplyScalar(0.85 + noise(at.x * 0.06, at.z * 0.06) * 0.3);
        data.color.push(mix.r, mix.g, mix.b);
      });
      const land = new THREE.Mesh(geo, material);
      land.receiveShadow = true;
      this.group.add(land);
    }

    // Valley floor (lake or land) filling the inside of the loop.
    const fan = [0, this.floorY, 0], index = [];
    for (let i = 0; i < this.count; i++) {
      const at = this.spot(i, 1, TERRAIN_REACH);
      fan.push(at.x, at.y - 0.2, at.z);
      index.push(0, 1 + i, 1 + ((i + 1) % this.count));
    }
    const floor = new THREE.BufferGeometry();
    floor.setAttribute('position', new THREE.Float32BufferAttribute(fan, 3));
    floor.setIndex(index);
    floor.computeVertexNormals();
    const water = new THREE.MeshStandardMaterial({ color: theme.inner, roughness: 0.25, metalness: 0.3, side: THREE.DoubleSide });
    this.group.add(new THREE.Mesh(floor, water));
    // The river (or dry bed) that each bridge crosses.
    for (const bridge of this.bridges) {
      this.group.add(new THREE.Mesh(ribbon(bridge.to - bridge.from, 2, (i, r, raw, data) => {
        const p = this.pos[i], right = this.right[i], lat = r ? WATER_REACH : -WATER_REACH;
        data.pos.push(p.x + right.x * lat, bridge.floor + 2, p.z + right.z * lat);
      }, bridge.from, this.count), water));
    }

    const base = new THREE.Mesh(new THREE.CircleGeometry(7000, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: theme.base, roughness: 0.3, metalness: 0.3 }));
    base.position.y = this.minY + theme.baseY;
    this.group.add(base);
  }
}
