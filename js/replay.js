// Instant replay: a rolling record of where every vehicle was, played back through trackside cameras.
import * as THREE from '../lib/three.module.min.js';

const RATE = 20, SECONDS = 30, FRAMES = RATE * SECONDS, FIELDS = 6, SHOT_SECONDS = 4.5;
const { clamp } = THREE.MathUtils;
const from = new THREE.Vector3(), ahead = new THREE.Vector3();

export class Recorder {
  // slots: how many vehicles each frame holds.
  constructor(slots) {
    this.slots = slots;
    this.data = new Float32Array(FRAMES * slots * FIELDS);
    this.head = this.filled = this.wait = 0;
  }

  get length() {
    return Math.max(0, this.filled - 1) / RATE;
  }

  // meshes: one per slot, undefined where a vehicle has not joined yet.
  capture(dt, meshes) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait += 1 / RATE;
    meshes.forEach((mesh, slot) => {
      const at = (this.head * this.slots + slot) * FIELDS;
      if (mesh) this.data.set([mesh.position.x, mesh.position.y, mesh.position.z, mesh.rotation.y, mesh.rotation.x, mesh.visible ? 1 : 0], at);
      else this.data[at + 5] = 0;
    });
    this.head = (this.head + 1) % FRAMES;
    this.filled = Math.min(FRAMES, this.filled + 1);
  }

  // Offsets into the data of the two frames around time t (seconds from the start of the record) and the blend between them.
  span(t, slot) {
    const f = clamp(t * RATE, 0, this.filled - 1), a = Math.floor(f), b = Math.min(a + 1, this.filled - 1), first = this.head - this.filled + FRAMES;
    const offset = (frame) => (((first + frame) % FRAMES) * this.slots + slot) * FIELDS;
    return [offset(a), offset(b), f - a];
  }

  // Where one vehicle was at time t.
  position(t, slot, out) {
    const [a, b, u] = this.span(t, slot), d = this.data;
    return out.set(d[a] + (d[b] - d[a]) * u, d[a + 1] + (d[b + 1] - d[a + 1]) * u, d[a + 2] + (d[b + 2] - d[a + 2]) * u);
  }

  // Puts every vehicle back where it was at time t.
  pose(t, meshes) {
    meshes.forEach((mesh, slot) => {
      if (!mesh) return;
      const [a, b, u] = this.span(t, slot), d = this.data;
      this.position(t, slot, mesh.position);
      mesh.rotation.y = d[a + 3] + Math.atan2(Math.sin(d[b + 3] - d[a + 3]), Math.cos(d[b + 3] - d[a + 3])) * u;
      mesh.rotation.x = d[a + 4] + (d[b + 4] - d[a + 4]) * u;
      mesh.visible = d[a + 5] > 0;
    });
  }
}

// Television-style coverage of one car: a trackside camera it drives past, a low orbit, then a helicopter.
export class Director {
  constructor() {
    this.shot = -1;
    this.eye = new THREE.Vector3();
  }

  // t: replay time, slot: the car to follow, mesh: its mesh (already posed for time t).
  frame(camera, recorder, t, slot, mesh) {
    const shot = Math.floor(t / SHOT_SECONDS), kind = shot % 3, heading = mesh.rotation.y;
    if (shot !== this.shot) {
      this.shot = shot;
      recorder.position(t + SHOT_SECONDS * 0.5, slot, from);
      recorder.position(t + SHOT_SECONDS * 0.5 + 0.2, slot, ahead).sub(from).setY(0);
      if (ahead.lengthSq() < 1e-4) ahead.set(Math.sin(heading), 0, Math.cos(heading));
      ahead.normalize();
      this.eye.set(from.x + ahead.z * 6, from.y + 2.4, from.z - ahead.x * 6);
    }
    if (kind === 0) camera.position.copy(this.eye);
    else if (kind === 1) camera.position.set(mesh.position.x + Math.sin(heading + 2.5 + t * 0.25) * 6.5, mesh.position.y + 1.1, mesh.position.z + Math.cos(heading + 2.5 + t * 0.25) * 6.5);
    else camera.position.set(mesh.position.x - Math.sin(heading) * 16, mesh.position.y + 20, mesh.position.z - Math.cos(heading) * 16);
    camera.fov = [40, 50, 42][kind];
    camera.updateProjectionMatrix();
    camera.lookAt(mesh.position.x, mesh.position.y + 0.7, mesh.position.z);
  }
}
