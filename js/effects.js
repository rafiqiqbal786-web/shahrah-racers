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

const SMOKE = [0.85, 0.85, 0.85], DUST = [0.62, 0.52, 0.38];
const rearLeft = new THREE.Vector3(), rearRight = new THREE.Vector3(), side = new THREE.Vector3();

// All of a race's particle effects, driven from the player's car each frame.
export class Effects {
  constructor() {
    this.group = new THREE.Group();
    this.smoke = new Puffs(this.group, 220, 1.5, THREE.NormalBlending, 1.1);
    this.sparks = new Puffs(this.group, 90, 0.22, THREE.AdditiveBlending, 0.45);
    this.skids = new Skids(this.group, 500);
    this.last = null;
  }

  // sliding: 0..1 tyre slip, dusty: off the tarmac.
  update(dt, mesh, sliding, dusty, speed) {
    const { len, wid } = mesh.userData;
    mesh.updateMatrixWorld();
    mesh.localToWorld(rearLeft.set(-wid * 0.42, 0.04, -len * 0.31));
    mesh.localToWorld(rearRight.set(wid * 0.42, 0.04, -len * 0.31));
    const marking = sliding > 0.35 && !dusty;
    if (marking && this.last) {
      side.subVectors(rearRight, rearLeft).normalize();
      this.skids.lay(this.last[0], rearLeft, side);
      this.skids.lay(this.last[1], rearRight, side);
    }
    this.last = marking ? [rearLeft.clone(), rearRight.clone()] : null;
    if ((sliding > 0.3 || (dusty && speed > 8)) && Math.random() < dt * 60) {
      const from = Math.random() < 0.5 ? rearLeft : rearRight, tone = dusty ? DUST : SMOKE;
      this.smoke.emit(from.x, from.y + 0.2, from.z, (Math.random() - 0.5) * 2, 1 + Math.random(), (Math.random() - 0.5) * 2, ...tone);
    }
    this.smoke.update(dt);
    this.sparks.update(dt);
  }

  burst(at, amount) {
    for (let k = 0; k < amount; k++) this.sparks.emit(at.x, at.y + 0.4, at.z, (Math.random() - 0.5) * 9, Math.random() * 5, (Math.random() - 0.5) * 9, 1, 0.7, 0.25);
  }
}
