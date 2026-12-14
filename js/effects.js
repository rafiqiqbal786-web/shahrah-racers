import * as THREE from '../lib/three.module.min.js';

const dot = (() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const g = canvas.getContext('2d'), fade = g.createRadialGradient(16, 16, 1, 16, 16, 16);
  fade.addColorStop(0, 'rgba(255,255,255,1)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(canvas);
})();

// Pool of soft particles that drift, fade and die: tyre smoke, dust, sparks.
class Puffs {
  constructor(scene, count, size, blending, life) {
    this.count = count;
    this.life = life;
    this.next = 0;
    this.age = new Float32Array(count).fill(life);
    this.velocity = new Float32Array(count * 3);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(count * 4), 4));
    this.points = new THREE.Points(this.geo, new THREE.PointsMaterial({ size, map: dot, vertexColors: true, transparent: true, depthWrite: false, blending }));
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  emit(x, y, z, vx, vy, vz, r, g, b) {
    const k = this.next;
    this.next = (k + 1) % this.count;
    this.age[k] = 0;
    this.geo.attributes.position.setXYZ(k, x, y, z);
    this.geo.attributes.color.setXYZW(k, r, g, b, 1);
    this.velocity.set([vx, vy, vz], k * 3);
  }

  update(dt) {
    const { position, color } = this.geo.attributes;
    for (let k = 0; k < this.count; k++) {
      if (this.age[k] >= this.life) continue;
      this.age[k] += dt;
      position.setXYZ(k, position.getX(k) + this.velocity[k * 3] * dt, position.getY(k) + this.velocity[k * 3 + 1] * dt, position.getZ(k) + this.velocity[k * 3 + 2] * dt);
      color.setW(k, Math.max(0, 1 - this.age[k] / this.life) * 0.6);
    }
    position.needsUpdate = color.needsUpdate = true;
  }
}

// Tyre marks: a ring buffer of dark quads laid on the road behind sliding wheels.
class Skids {
  constructor(scene, quads) {
    this.quads = quads;
    this.next = 0;
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(quads * 18), 3));
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ color: 0x050505, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  // Lays one strip from a to b (Vector3), half a tyre wide across the given right vector.
  lay(a, b, right) {
    const w = 0.13, x = right.x * w, z = right.z * w, at = this.next * 18;
    this.geo.attributes.position.array.set([a.x - x, a.y, a.z - z, a.x + x, a.y, a.z + z, b.x - x, b.y, b.z - z, b.x - x, b.y, b.z - z, a.x + x, a.y, a.z + z, b.x + x, b.y, b.z + z], at);
    this.geo.attributes.position.needsUpdate = true;
    this.next = (this.next + 1) % this.quads;
  }
}

const TRAIL_POINTS = 16, TRAIL_STEP = 0.4, TRAIL_WIDTH = 0.035;
// Colours brighter than white so the streaks bloom: tail-lamp red, and the blue of a nitro burn.
const TRAIL_RED = [1.7, 0.1, 0.06], TRAIL_BOOST = [0.4, 1.1, 2.2];

// Light trail: a ribbon of light drawn out behind one tail lamp at speed, fading along its length.
class Trail {
  constructor(scene) {
    const index = [];
    for (let k = 0; k < TRAIL_POINTS - 1; k++) index.push(k * 2, k * 2 + 1, k * 2 + 2, k * 2 + 1, k * 2 + 3, k * 2 + 2);
    this.path = [];
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(TRAIL_POINTS * 6), 3));
    this.geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(TRAIL_POINTS * 6), 3));
    this.geo.setIndex(index);
    this.mesh = new THREE.Mesh(this.geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  // at: the lamp now, right: the car's right vector, strength: 0..1, tone: one of the trail colours.
  update(at, right, strength, tone) {
    const { path } = this, jump = path.length ? path[0].distanceTo(at) : Infinity;
    this.mesh.visible = strength > 0.02;
    if (jump > 6) path.length = 0;
    if (jump > TRAIL_STEP) {
      path.unshift(at.clone());
      path.length = Math.min(path.length, TRAIL_POINTS - 1);
    }
    if (!this.mesh.visible) return;
    const { position, color } = this.geo.attributes, x = right.x * TRAIL_WIDTH, z = right.z * TRAIL_WIDTH;
    for (let k = 0; k < TRAIL_POINTS; k++) {
      const point = k ? path[Math.min(k - 1, path.length - 1)] : at, glow = strength * (1 - k / (TRAIL_POINTS - 1)) ** 2;
      position.setXYZ(k * 2, point.x - x, point.y, point.z - z);
      position.setXYZ(k * 2 + 1, point.x + x, point.y, point.z + z);
      color.setXYZ(k * 2, tone[0] * glow, tone[1] * glow, tone[2] * glow);
      color.setXYZ(k * 2 + 1, tone[0] * glow, tone[1] * glow, tone[2] * glow);
    }
    position.needsUpdate = color.needsUpdate = true;
  }
}

const FALL = { rain: { count: 1500, speed: 34, streak: 0.8 }, snow: { count: 1300, speed: 2.4, streak: 0 } };
const FALL_BOX = new THREE.Vector3(34, 20, 34);
const wrap = (value, size) => ((value % size) + size) % size - size / 2;

// Rain streaks or snowflakes in a box that follows the camera. Each drop keeps its place in the world and wraps
// round to the far side of the box when the camera leaves it behind.
class Fall {
  constructor(scene, kind) {
    const { count, speed, streak } = FALL[kind], rain = streak > 0;
    this.count = count;
    this.speed = speed;
    this.streak = streak;
    this.time = 0;
    this.seed = Float32Array.from({ length: count * 3 }, () => Math.random());
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * (rain ? 6 : 3)), 3));
    this.mesh = rain
      ? new THREE.LineSegments(this.geo, new THREE.LineBasicMaterial({ color: 0xb4bfd0, transparent: true, opacity: 0.42, depthWrite: false }))
      : new THREE.Points(this.geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, map: dot, transparent: true, opacity: 0.9, depthWrite: false }));
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
  }

  update(dt, eye, shown) {
    this.mesh.visible = shown;
    if (!shown) return;
    this.time += dt;
    const { seed, streak } = this, out = this.geo.attributes.position.array, sway = streak ? 0 : 1;
    for (let k = 0, at = 0; k < this.count; k++) {
      const x = eye.x + wrap(seed[k * 3] * FALL_BOX.x + Math.sin(this.time + k) * sway * 0.4 - eye.x, FALL_BOX.x);
      const y = eye.y + wrap(seed[k * 3 + 1] * FALL_BOX.y - this.time * this.speed * (0.8 + seed[k * 3] * 0.4) - eye.y, FALL_BOX.y);
      const z = eye.z + wrap(seed[k * 3 + 2] * FALL_BOX.z - eye.z, FALL_BOX.z);
      out[at++] = x; out[at++] = y; out[at++] = z;
      if (streak) { out[at++] = x + 0.05; out[at++] = y + streak; out[at++] = z; }
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}

const SMOKE = [0.85, 0.85, 0.85], DUST = [0.62, 0.52, 0.38], SPRAY = [0.72, 0.76, 0.82];
const rearLeft = new THREE.Vector3(), rearRight = new THREE.Vector3(), side = new THREE.Vector3(), nose = new THREE.Vector3(), lamp = new THREE.Vector3();

// All of a race's particle effects, driven from the player's car each frame.
export class Effects {
  // fall: 'rain', 'snow' or nothing. wet: tyres throw up spray.
  constructor(fall, wet) {
    this.group = new THREE.Group();
    this.smoke = new Puffs(this.group, 260, 1.5, THREE.NormalBlending, 1.1);
    this.sparks = new Puffs(this.group, 90, 0.22, THREE.AdditiveBlending, 0.45);
    this.skids = new Skids(this.group, 500);
    this.trails = [new Trail(this.group), new Trail(this.group)];
    this.fall = fall ? new Fall(this.group, fall) : null;
    this.wet = wet;
    this.last = null;
  }

  // sliding: 0..1 tyre slip, dusty: off the tarmac, speed in m/s, hurt: 0..1 damage, covered: under a roof,
  // trail: 0..1 strength of the tail-lamp light trails, boost: nitro is burning.
  update(dt, mesh, { sliding, dusty, speed, hurt, covered, trail, boost }, eye) {
    const { len, wid } = mesh.userData;
    mesh.updateMatrixWorld();
    mesh.localToWorld(rearLeft.set(-wid * 0.42, 0.04, -len * 0.31));
    mesh.localToWorld(rearRight.set(wid * 0.42, 0.04, -len * 0.31));
    side.subVectors(rearRight, rearLeft).normalize();
    // The tail-lamp glows are the second and fourth of a car's lamp sprites.
    this.trails.forEach((streak, k) => streak.update(mesh.localToWorld(lamp.copy(mesh.userData.beams.children[1 + k * 2].position)), side, trail, boost ? TRAIL_BOOST : TRAIL_RED));
    const marking = sliding > 0.35 && !dusty;
    if (marking && this.last) {
      this.skids.lay(this.last[0], rearLeft, side);
      this.skids.lay(this.last[1], rearRight, side);
    }
    this.last = marking ? [rearLeft.clone(), rearRight.clone()] : null;
    const spray = this.wet && !covered && speed > 12, puff = (from, tone, lift) => this.smoke.emit(from.x, from.y + 0.2, from.z, (Math.random() - 0.5) * 2, lift + Math.random(), (Math.random() - 0.5) * 2, ...tone);
    if ((sliding > 0.3 || spray || (dusty && speed > 8)) && Math.random() < dt * 60) puff(Math.random() < 0.5 ? rearLeft : rearRight, dusty ? DUST : sliding > 0.3 ? SMOKE : SPRAY, 1);
    // A battered engine smokes from under the bonnet: grey at first, black when it is nearly done.
    if (hurt > 0.45 && Math.random() < dt * 40 * hurt) {
      const shade = hurt > 0.75 ? 0.08 : 0.4;
      puff(mesh.localToWorld(nose.set(0, 0.7, len * 0.3)), [shade, shade, shade], 2);
    }
    this.smoke.update(dt);
    this.sparks.update(dt);
    this.fall?.update(dt, eye, !covered);
  }

  burst(at, amount) {
    for (let k = 0; k < amount; k++) this.sparks.emit(at.x, at.y + 0.4, at.z, (Math.random() - 0.5) * 9, Math.random() * 5, (Math.random() - 0.5) * 9, 1, 0.7, 0.25);
  }
}
