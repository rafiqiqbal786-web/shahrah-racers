import * as THREE from '../lib/three.module.min.js';
import { skyDome } from './sky.js';

const STEP = 4;
const TERRAIN_ROWS = [0, 3, 12, 30, 60, 110, 170];
const TERRAIN_REACH = TERRAIN_ROWS.at(-1);
const BARRIER_GAP = 2.6, BARRIER_HEIGHT = 0.85, BARRIER_DEPTH = 0.4;
const SHADOW_RANGE = 70;
const SNOW = new THREE.Color(0xf4f6f8);
const NARROW_RAMP = 30;
const STALL_SIGNS = [['FRIES', '#c8102e'], ['CHAI', '#0b7a4b'], ['MOCHI', '#5b3a1e'], ['BUN KABAB', '#e8590c'], ['GOLA GANDA', '#1456c8'], ['PAAN', '#7a0b5e']];
const STALL_CANOPIES = [0xd8243c, 0xf2b705, 0x1e7fd6, 0x15a05a, 0xe8590c];
const CLOTHES = [0xe9e6dc, 0x9fb2c4, 0x6b7a5e, 0xb8a98a, 0x3d4a66, 0xc9c2b2];
const TREE_SIZE = { pine: [7, 15], palm: [8, 11], leaf: [10, 11] };

function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  return texture;
}

// Scatters semi-transparent specks so flat colours read as a worn, grainy surface.
function grain(g, width, height, count, size, alpha) {
  for (let k = 0; k < count; k++) {
    const shade = hash(k, 7) > 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${shade},${shade},${shade},${alpha * hash(k, 3)})`;
    g.fillRect(hash(k, 1) * width, hash(k, 2) * height, 1 + hash(k, 5) * size, 1 + hash(k, 6) * size);
  }
}

function roadTexture() {
  return canvasTexture(512, 1024, (g) => {
    g.fillStyle = '#34363a';
    g.fillRect(0, 0, 512, 1024);
    for (const x of [70, 185, 325, 440]) {
      const track = g.createLinearGradient(x - 34, 0, x + 34, 0);
      track.addColorStop(0, 'rgba(0,0,0,0)');
      track.addColorStop(0.5, 'rgba(0,0,0,0.22)');
      track.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = track;
      g.fillRect(x - 34, 0, 68, 1024);
    }
    g.fillStyle = '#d9d6cb';
    g.fillRect(16, 0, 8, 1024);
    g.fillRect(488, 0, 8, 1024);
    g.fillRect(126, 0, 6, 400);
    g.fillRect(380, 0, 6, 400);
    g.fillStyle = '#c99a1a';
    g.fillRect(253, 0, 7, 1024);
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

function windowTexture(lit) {
  return canvasTexture(64, 128, (g) => {
    g.fillStyle = lit ? '#000' : '#8d8a82';
    g.fillRect(0, 0, 64, 128);
    for (let row = 0; row < 12; row++) for (let col = 0; col < 5; col++) {
      const on = hash(row * 7 + 1, col * 13 + 5) > 0.45;
      if (lit && !on) continue;
      g.fillStyle = lit ? '#ffd58a' : '#2c3a4a';
      g.fillRect(4 + col * 12, 4 + row * 10.4, 8, 6);
    }
    if (!lit) grain(g, 64, 128, 500, 3, 0.2);
  });
}

function damageTexture() {
  return canvasTexture(256, 256, (g) => {
    for (let k = 0; k < 26; k++) {
      const x = hash(k, 3) * 230, y = hash(k, 4) * 230, w = 14 + hash(k, 5) * 60, h = 10 + hash(k, 6) * 44;
      g.fillStyle = k % 3 ? 'rgba(16,16,18,0.6)' : 'rgba(96,92,84,0.55)';
      if (k % 4) g.fillRect(x, y, w, h);
      else { g.beginPath(); g.ellipse(x + 20, y + 20, w / 3, h / 3, k, 0, 7); g.fill(); }
    }
    g.strokeStyle = 'rgba(8,8,8,0.7)';
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      g.moveTo(hash(k, 8) * 256, hash(k, 9) * 256);
      for (let j = 1; j < 5; j++) g.lineTo(hash(k, 8) * 256 + (hash(k, j) - 0.5) * 90, hash(k, 9) * 256 + j * 16);
      g.stroke();
    }
  });
}

function signTexture(text, background) {
  const texture = canvasTexture(128, 32, (g) => {
    g.fillStyle = background;
    g.fillRect(0, 0, 128, 32);
    g.fillStyle = '#fff';
    g.font = 'bold 22px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 64, 17, 120);
  });
  texture.wrapS = THREE.ClampToEdgeWrapping;
  return texture;
}

function checkerTexture() {
  return canvasTexture(128, 16, (g) => {
    for (let x = 0; x < 16; x++) for (let y = 0; y < 2; y++) {
      g.fillStyle = (x + y) % 2 ? '#111' : '#eee';
      g.fillRect(x * 8, y * 8, 8, 8);
    }
  });
}

// Tree painted from thousands of small leaf dabs, used on crossed upright cards.
function treeTexture(kind) {
  return canvasTexture(256, 512, (g) => {
    const rng = seeded(kind.length * 97);
    const dab = (x, y, r, hue, light) => {
      g.fillStyle = `hsl(${hue},${32 + rng() * 22}%,${light}%)`;
      g.beginPath();
      g.ellipse(x, y, r, r * 0.65, rng() * 3, 0, 7);
      g.fill();
    };
    g.fillStyle = kind === 'palm' ? '#6f5d47' : '#3a2a1d';
    if (kind === 'pine') {
      g.fillRect(121, 380, 14, 132);
      for (let k = 0; k < 1700; k++) {
        const t = rng() ** 0.7, reach = (6 + t * 112) * (0.72 + 0.28 * Math.sin(t * 30)), x = 128 + (rng() * 2 - 1) * reach;
        dab(x, 16 + t * 440, 4 + rng() * 7, 120 + rng() * 30, 9 + rng() * 15 + (x < 128 ? 6 : 0));
      }
    } else if (kind === 'leaf') {
      g.fillRect(117, 290, 22, 222);
      for (let k = 0; k < 2000; k++) {
        const a = rng() * 6.283, r = Math.sqrt(rng()), x = 128 + Math.cos(a) * r * 118, y = 185 + Math.sin(a) * r * 170;
        dab(x, y, 5 + rng() * 9, 80 + rng() * 40, 13 + rng() * 20 + (y < 150 ? 7 : 0));
      }
    } else {
      g.fillRect(120, 150, 16, 362);
      g.lineCap = 'round';
      for (let frond = 0; frond < 15; frond++) {
        const a = -Math.PI * (0.02 + (frond / 14) * 0.96), ex = 128 + Math.cos(a) * 122, ey = 150 + Math.sin(a) * 95 + 60;
        for (let step = 0; step <= 22; step++) {
          const t = step / 22, x = 128 + (ex - 128) * t, y = 150 + Math.sin(a) * 95 * Math.sin(t * Math.PI * 0.9) * 1.2 + 60 * t * t;
          g.strokeStyle = `hsl(${95 + rng() * 30},45%,${16 + rng() * 16}%)`;
          g.lineWidth = 3;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x + (rng() - 0.5) * 14, y + 14 + rng() * 16);
          g.stroke();
        }
      }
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

function glowTexture() {
  return canvasTexture(128, 128, (g) => {
    const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, 'rgba(255,255,255,1)');
    glow.addColorStop(0.12, 'rgba(255,244,214,0.9)');
    glow.addColorStop(0.4, 'rgba(255,230,170,0.18)');
    glow.addColorStop(1, 'rgba(255,230,170,0)');
    g.fillStyle = glow;
    g.fillRect(0, 0, 128, 128);
  });
}

// Two upright cards crossed at right angles, drawn from both sides and lit as if facing the sky.
function crossGeometry() {
  const geo = new THREE.BufferGeometry();
  const quad = (c, s) => [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]].flatMap(([x, y]) => [x * c, y, x * s]);
  geo.setAttribute('position', new THREE.Float32BufferAttribute([...quad(1, 0), ...quad(0, 1)], 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0, 1], 2));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(8).fill([0, 1, 0]).flat(), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3, 2, 1, 0, 3, 2, 0, 4, 5, 6, 4, 6, 7, 6, 5, 4, 7, 6, 4]);
  return geo;
}

// Rough boulder or mountain: a smooth shape pushed in and out by noise.
function roughen(geo, amount, seed) {
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), k = 1 - amount / 2 + noise(x * 3 + seed, z * 3 + y * 2) * amount;
    pos.setXYZ(i, x * k, y, z * k);
  }
  geo.computeVertexNormals();
  return geo;
}

// Builds a strip of quads that follows the whole loop. put() writes one vertex per row.
function ribbon(count, rows, put) {
  const data = { pos: [], uv: [], color: [] }, index = [];
  for (let i = 0; i <= count; i++) for (let r = 0; r < rows; r++) put(i % count, r, i, data);
  for (let i = 0; i < count; i++) for (let r = 0; r < rows - 1; r++) {
    const a = i * rows + r, b = a + rows;
    index.push(a, a + 1, b, a + 1, b + 1, b);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
  if (data.uv.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
  if (data.color.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(data.color, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}

function instances(geo, material, items, castShadow = true) {
  const mesh = new THREE.InstancedMesh(geo, material, items.length), dummy = new THREE.Object3D();
  items.forEach((item, k) => {
    dummy.position.set(item.x, item.y, item.z);
    dummy.rotation.y = item.turn ?? 0;
    dummy.scale.set(item.w ?? item.s, item.h ?? item.s, item.w ?? item.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(k, dummy.matrix);
    if (item.tint) mesh.setColorAt(k, item.tint);
  });
  mesh.castShadow = castShadow;
  return mesh;
}

export class Track {
  constructor(def, night) {
    this.def = def;
    this.night = night;
    this.halfWidth = def.width / 2;
    this.wall = this.halfWidth + 1.6;
    this.group = new THREE.Group();
    this.sky = new THREE.Group();
    this.group.add(this.sky);
    this.detail = detailTexture();
    this.buildPath();
    this.buildAtmosphere();
    this.buildRoad();
    this.buildTerrain();
    this.buildScenery();
    if (def.theme.bazaars) this.buildBazaars();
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
    for (const [from, to, metres] of theme.bazaars ?? []) {
      for (let i = Math.floor(from * n); i < to * n; i++) this.narrow[i] = metres * Math.min(1, (i - from * n) / NARROW_RAMP, (to * n - i) / NARROW_RAMP);
    }
  }

  // Furthest a car's centre may sit from the road centre on the given side at sample i.
  limit(i, side) {
    return side > 0 ? this.wall - this.narrow[i] : this.wall;
  }

  // Road-relative position to world space. s is metres along the lap, lat is metres right of centre.
  place(s, lat, out) {
    const f = (((s % this.length) + this.length) % this.length) / this.step, i = Math.floor(f) % this.count;
    out.lerpVectors(this.pos[i], this.pos[(i + 1) % this.count], f - Math.floor(f)).addScaledVector(this.right[i], lat);
    return i;
  }

  // Nearest road sample to a world point, searched around the last known sample.
  locate(x, z, hint, out) {
    let best = hint, bestDist = Infinity;
    for (let o = -12; o <= 12; o++) {
      const i = (hint + o + this.count) % this.count, p = this.pos[i], d = (p.x - x) ** 2 + (p.z - z) ** 2;
      if (d < bestDist) { bestDist = d; best = i; }
    }
    const p = this.pos[best], t = this.tan[best], r = this.right[best], dx = x - p.x, dz = z - p.z;
    const along = dx * t.x + dz * t.z;
    out.i = best;
    out.lateral = dx * r.x + dz * r.z;
    out.y = p.y + t.y * along;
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
    return { x, y: p.y + (target - p.y) * ease + bumps, z, ease };
  }

  buildAtmosphere() {
    const theme = this.def.theme, night = this.night;
    const [top, horizon] = theme.sky[night ? 'night' : 'day'];
    this.dome = skyDome(top, horizon);
    this.sky.add(this.dome);
    this.fog = new THREE.FogExp2(horizon, theme.fog[night ? 1 : 0]);
    this.sunDir = night ? new THREE.Vector3(-0.3, 0.55, -0.5).normalize() : new THREE.Vector3(0.45, 0.7, 0.3).normalize();
    const overlay = { fog: false, transparent: true, depthWrite: false };
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({ ...overlay, map: glowTexture(), color: night ? 0xcfd8ff : 0xffffff, blending: THREE.AdditiveBlending }));
    disc.position.copy(this.sunDir).multiplyScalar(4400);
    disc.scale.setScalar(night ? 700 : 2200);
    const clouds = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ ...overlay, map: cloudTexture(), color: night ? 0x56607a : 0xffffff, opacity: night ? 0.5 : 1 }));
    clouds.position.y = 1100;
    this.sky.add(disc, clouds);
    if (night) {
      const rng = seeded(7), stars = [];
      for (let k = 0; k < 900; k++) {
        const a = rng() * Math.PI * 2, up = 0.05 + rng() * 0.95, flat = Math.sqrt(1 - up * up);
        stars.push(Math.cos(a) * flat * 4600, up * 4600, Math.sin(a) * flat * 4600);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(stars, 3));
      this.sky.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, fog: false })));
    }
    const hemi = night
      ? new THREE.HemisphereLight(0x6a7fae, 0x1a1c24, 2.4 * theme.nightGlow)
      : new THREE.HemisphereLight(0xdfeaff, theme.ground, 1.3);
    // The sun (or moon) casts shadows in a box that follows the player; see aimSun().
    this.sun = new THREE.DirectionalLight(night ? 0x9fb4ff : 0xfff1d6, night ? 1 : 2.8);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, { left: -SHADOW_RANGE, right: SHADOW_RANGE, top: SHADOW_RANGE, bottom: -SHADOW_RANGE, near: 1, far: 500 });
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.06;
    this.group.add(hemi, this.sun, this.sun.target);
  }

  aimSun(focus) {
    this.sun.target.position.copy(focus);
    this.sun.position.copy(focus).addScaledVector(this.sunDir, 220);
  }

  buildRoad() {
    const hw = this.halfWidth, theme = this.def.theme;
    const road = ribbon(this.count, 2, (i, r, raw, data) => {
      const p = this.pos[i], right = this.right[i], lat = r ? hw : -hw;
      data.pos.push(p.x + right.x * lat, p.y + 0.02, p.z + right.z * lat);
      data.uv.push(r, (raw * this.step) / 12);
    });
    const surface = new THREE.Mesh(road, new THREE.MeshStandardMaterial({ map: roadTexture(), roughness: 0.8 }));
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
    const ground = new THREE.Color(theme.ground), far = new THREE.Color(theme.far), shoulder = new THREE.Color(theme.shoulder), mix = new THREE.Color();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: this.detail, roughness: 1 });
    for (const side of [-1, 1]) {
      // Rows always run left to right across the direction of travel so faces point up.
      const order = side < 0 ? [...TERRAIN_ROWS].reverse() : TERRAIN_ROWS;
      const geo = ribbon(this.count, rows, (i, r, raw, data) => {
        const off = order[r], at = this.spot(i, side, off);
        data.pos.push(at.x, at.y, at.z);
        data.uv.push(at.x / 9, at.z / 9);
        if (off <= 3) mix.copy(shoulder);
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
    this.group.add(new THREE.Mesh(floor, new THREE.MeshStandardMaterial({ color: theme.inner, roughness: 0.25, metalness: 0.3, side: THREE.DoubleSide })));

    const base = new THREE.Mesh(new THREE.CircleGeometry(7000, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: theme.base, roughness: 0.3, metalness: 0.3 }));
    base.position.y = this.minY + theme.baseY;
    this.group.add(base);
  }

  buildScenery() {
    const theme = this.def.theme, night = this.night, rng = seeded(this.def.radius), n = this.count;
    const pick = (maxOff, side = rng() < 0.5 ? -1 : 1) => this.spot(Math.floor(rng() * n), side, 6 + rng() ** 1.5 * maxOff);

    const trees = [], [treeW, treeH] = TREE_SIZE[theme.trees.kind];
    const grow = (at) => {
      const size = 0.75 + rng() * 0.6;
      trees.push({ ...at, y: at.y - 0.3, w: treeW * size, h: treeH * size, turn: rng() * 6 });
    };
    if (theme.trees.near) {
      const gap = Math.floor((2 * n) / theme.trees.count);
      for (let i = 0; i < n; i += gap) for (const side of [-1, 1]) grow(this.spot(i, side, 6));
    } else {
      for (let k = 0; k < theme.trees.count; k++) grow(pick(130));
    }
    const foliage = new THREE.MeshLambertMaterial({ map: treeTexture(theme.trees.kind), alphaTest: 0.5 });
    this.group.add(instances(crossGeometry(), foliage, trees));

    if (theme.rocks) {
      const rocks = [];
      for (let k = 0; k < theme.rocks; k++) rocks.push({ ...pick(150), s: 0.6 + rng() ** 2 * 5, turn: rng() * 6 });
      const stone = new THREE.MeshStandardMaterial({ color: theme.far, map: this.detail, roughness: 1 });
      this.group.add(instances(roughen(new THREE.IcosahedronGeometry(1, 2), 0.5, 3), stone, rocks));
    }

    if (theme.buildings) {
      const towers = [];
      for (let k = 0; k < theme.buildings; k++) {
        const at = this.spot(Math.floor(rng() * n), 1, 26 + rng() * 140), w = 14 + rng() * 12;
        towers.push({ ...at, y: at.y - 1, w, h: w * (1.2 + rng() ** 2 * 4), turn: rng() * 6, tint: new THREE.Color().setHSL(0.08 + rng() * 0.06, 0.15, 0.55 + rng() * 0.35) });
      }
      const material = new THREE.MeshStandardMaterial({ map: windowTexture(false), roughness: 0.9 });
      if (night) Object.assign(material, { emissive: new THREE.Color(0xffffff), emissiveMap: windowTexture(true), emissiveIntensity: 1.6 });
      this.group.add(instances(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), material, towers));
    }

    if (theme.lamps) {
      const poles = [];
      for (let i = 0; i < n; i += theme.lamps) {
        const side = (i / theme.lamps) % 2 ? 1 : -1, r = this.right[i];
        poles.push({ ...this.spot(i, side, 3.4), s: 1, turn: Math.atan2(side * r.z, -side * r.x) });
      }
      this.group.add(instances(new THREE.CylinderGeometry(0.1, 0.14, 8, 6).translate(0, 4, 0), new THREE.MeshStandardMaterial({ color: 0x4a4d55, roughness: 0.6 }), poles));
      const head = new THREE.MeshBasicMaterial({ color: night ? 0xffd9a0 : 0xbfc2c8, fog: !night });
      this.group.add(instances(new THREE.BoxGeometry(2.2, 0.18, 0.5).translate(1.1, 8, 0), head, poles, false));
    }

    if (theme.peaks) {
      const horizon = new THREE.Color(theme.sky[night ? 'night' : 'day'][1]), rock = new THREE.Color(theme.far).lerp(horizon, 0.45), snow = SNOW.clone().lerp(horizon, 0.3);
      const cone = roughen(new THREE.ConeGeometry(1, 1, 22, 9).translate(0, 0.5, 0), 0.7, 9), pos = cone.attributes.position, colors = [];
      for (let i = 0; i < pos.count; i++) {
        const white = theme.peakSnow && pos.getY(i) > 0.5 + noise(pos.getX(i) * 6, pos.getZ(i) * 6) * 0.25;
        colors.push(...(white ? snow : rock).toArray());
      }
      cone.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      const peaks = [];
      for (let k = 0; k < theme.peaks; k++) {
        const a = (k / theme.peaks) * Math.PI * 2 + rng(), dist = 2300 + rng() * 900;
        peaks.push({ x: Math.cos(a) * dist, y: this.minY - 60, z: Math.sin(a) * dist, w: 700 + rng() * 600, h: 450 + rng() * 650, turn: rng() * 6 });
      }
      this.group.add(instances(cone, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }), peaks, false));
    }
  }

  // Karachi street life: stalls and people crowding onto the road, over patched and potholed tarmac.
  buildBazaars() {
    const rng = seeded(11), hw = this.halfWidth, full = Math.max(...this.narrow);
    const damage = ribbon(this.count, 2, (i, r, raw, data) => {
      const p = this.pos[i], right = this.right[i], lat = this.narrow[i] && r ? hw : -hw;
      data.pos.push(p.x + right.x * lat, p.y + 0.04, p.z + right.z * lat);
      data.uv.push(r * 2, (raw * this.step) / 9);
    });
    const patches = new THREE.Mesh(damage, new THREE.MeshStandardMaterial({ map: damageTexture(), transparent: true, roughness: 1, depthWrite: false }));
    patches.receiveShadow = true;
    this.group.add(patches);

    const stalls = STALL_SIGNS.map(() => []), people = [];
    for (let i = 0; i < this.count; i += 2) {
      if (this.narrow[i] < full) continue;
      const p = this.pos[i], r = this.right[i], lat = this.wall - full + 1.7, turn = Math.atan2(r.x, r.z) + Math.PI;
      const at = { x: p.x + r.x * lat, y: p.y, z: p.z + r.z * lat, s: 1, turn, tint: new THREE.Color(STALL_CANOPIES[Math.floor(rng() * STALL_CANOPIES.length)]) };
      stalls[Math.floor(rng() * stalls.length)].push(at);
      for (let k = rng() * 3; k > 0; k--) {
        const side = lat - 1.5 + rng() * 0.8, along = (rng() - 0.5) * 5, t = this.tan[i];
        people.push({ x: p.x + r.x * side + t.x * along, y: p.y, z: p.z + r.z * side + t.z * along, w: 1, h: 0.85 + rng() * 0.25, tint: new THREE.Color(CLOTHES[Math.floor(rng() * CLOTHES.length)]) });
      }
    }
    const all = stalls.flat(), tinted = () => new THREE.MeshStandardMaterial({ roughness: 0.9 });
    const wood = all.map((stall) => ({ ...stall, tint: new THREE.Color(0x8a6a44) }));
    this.group.add(instances(new THREE.BoxGeometry(2.4, 1, 1.5).translate(0, 0.5, 0), tinted(), wood));
    this.group.add(instances(new THREE.BoxGeometry(3, 0.12, 2.2).translate(0, 2.35, 0.2), tinted(), all));
    const poles = [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]].map(([x, z]) => new THREE.BoxGeometry(0.07, 1.4, 0.07).translate(x, 1.65, z));
    for (const pole of poles) this.group.add(instances(pole, tinted(), wood));
    STALL_SIGNS.forEach(([text, background], k) => {
      const sign = new THREE.MeshBasicMaterial({ map: signTexture(text, background) });
      this.group.add(instances(new THREE.PlaneGeometry(2.6, 0.6).translate(0, 2.75, 1.3), sign, stalls[k].map(({ tint, ...stall }) => stall), false));
    });
    this.group.add(instances(new THREE.CapsuleGeometry(0.22, 0.95, 4, 10).translate(0, 0.72, 0), tinted(), people));
    this.group.add(instances(new THREE.SphereGeometry(0.16, 10, 8).translate(0, 1.58, 0), tinted(), people.map((person) => ({ ...person, tint: new THREE.Color(0xb98a62) }))));
  }
}
