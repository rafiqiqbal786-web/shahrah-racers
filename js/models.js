// Real 3D car models (models/*.glb, made from the sources by tools/models.mjs; credits in CREDITS.md). Each file is
// loaded once and sorted into merged parts that car.js dresses with a car's own paint, glass, lamps and rims.
import * as THREE from '../lib/three.module.min.js';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { MeshoptDecoder } from '../lib/meshopt_decoder.module.js';
import { WRAP_TILE } from './wraps.js';

// seat: the driver's eyes, eye: the bonnet camera, both in the car's own frame (x across, y up, z forward, metres).
export const MODELS = {
  hypercar: { seat: [-0.24, 0.93, 0.35], eye: [0, 0.8, 1.75] },
  endurance: { seat: [-0.16, 0.9, 0.4], eye: [0, 0.82, 1.5] },
  wedge: { seat: [-0.33, 1.06, 0], eye: [0, 0.86, 1.2] },
  rally: { seat: [-0.38, 1.5, 0.3], eye: [0, 1.32, 1.45] },
};
const LEVELS = ['', '-lite'], TRIM_GLOW = 0.35;
const WHEEL = /_Wheel_([FR][LR])_/, RIM = /Wheel_Disc|Metal_Brushed|DiscDark/;
// What a part is, from its material's name: the game swaps these materials for the car's own.
const ROLES = [[/Paint/, 'paint'], [/Glass/, 'glass'], [/Light_Red/, 'tail'], [/Light_White/, 'head']];
const loaded = new Map(), ORIGIN = new THREE.Vector3(), point = new THREE.Vector3(), normalTurn = new THREE.Matrix3(), span = new THREE.Box3();

// Merges meshes into one geometry with plain positions and normals in metres, measured from `origin`.
// sides: the triangles are sorted into a left group and a right group (lamps, so one side can be put out).
function join(meshes, origin, sides) {
  const position = [], normal = [], left = [], right = [];
  for (const mesh of meshes) {
    const { attributes, index } = mesh.geometry, base = position.length / 3;
    normalTurn.getNormalMatrix(mesh.matrixWorld);
    for (let k = 0; k < attributes.position.count; k++) {
      point.fromBufferAttribute(attributes.position, k).applyMatrix4(mesh.matrixWorld).sub(origin);
      position.push(point.x, point.y, point.z);
      point.fromBufferAttribute(attributes.normal, k).applyMatrix3(normalTurn).normalize();
      normal.push(point.x, point.y, point.z);
    }
    for (let k = 0; k < index.count; k += 3) {
      const corners = [index.getX(k) + base, index.getX(k + 1) + base, index.getX(k + 2) + base];
      (sides && position[corners[0] * 3] + position[corners[1] * 3] + position[corners[2] * 3] < 0 ? left : right).push(...corners);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  geometry.setIndex([...left, ...right]);
  if (sides) {
    geometry.addGroup(0, left.length, 0);
    geometry.addGroup(left.length, right.length, 1);
  }
  return geometry;
}

// Sorts a loaded scene into { body: [{ role, material, geometry }], wheels: [{ centre, radius, parts }], len, wid,
// head, tail (boxes round the lamps) }. Body parts are in the car's frame, wheel parts round their wheel's centre.
function sort(scene) {
  scene.updateMatrixWorld(true);
  const bins = new Map(), box = new THREE.Box3().setFromObject(scene);
  scene.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const wheel = (WHEEL.exec(mesh.name) ?? WHEEL.exec(mesh.parent.name))?.[1] ?? '', { name } = mesh.material;
    const front = span.setFromObject(mesh).getCenter(point).z > 0;
    let role = wheel && RIM.test(name) ? 'rim' : ROLES.find(([match]) => match.test(name))?.[1] ?? '';
    // White lights on the wheels or away from the front (wing tips) are trim with a soft glow, not headlamps.
    if (role === 'head' && (wheel || !front)) {
      role = '';
      mesh.material.emissiveIntensity = TRIM_GLOW;
    }
    const key = `${wheel}|${role || mesh.material.uuid}`;
    if (!bins.has(key)) bins.set(key, { wheel, role, material: mesh.material, meshes: [] });
    bins.get(key).meshes.push(mesh);
  });
  const wheels = new Map(), body = [], lamps = { head: new THREE.Box3(), tail: new THREE.Box3() };
  for (const bin of bins.values()) {
    if (!bin.wheel || wheels.has(bin.wheel)) continue;
    const round = new THREE.Box3();
    for (const other of bins.values()) if (other.wheel === bin.wheel) for (const mesh of other.meshes) round.expandByObject(mesh);
    wheels.set(bin.wheel, { centre: round.getCenter(new THREE.Vector3()), radius: (round.max.y - round.min.y) / 2, parts: [] });
  }
  for (const { wheel, role, material, meshes } of bins.values()) {
    const lamp = role === 'head' || role === 'tail', geometry = join(meshes, wheel ? wheels.get(wheel).centre : ORIGIN, lamp);
    if (lamp) lamps[role].setFromBufferAttribute(geometry.attributes.position);
    if (role === 'paint') {
      // Wraps are laid on from the side, in metres, like the wraps of the code-built bodies.
      const at = geometry.attributes.position;
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: at.count }, (_, k) => [at.getZ(k) / WRAP_TILE, at.getY(k) / WRAP_TILE]).flat(), 2));
    }
    (wheel ? wheels.get(wheel).parts : body).push({ role, material, geometry });
  }
  return { body, wheels: [...wheels.values()], len: box.max.z - box.min.z, wid: box.max.x - box.min.x, ...lamps };
}

// Loads every model. A file that fails to load leaves its cars with their code-built bodies.
export function loadModels() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  return Promise.allSettled(Object.keys(MODELS).flatMap((name) => LEVELS.map((level) =>
    loader.loadAsync(`models/${name}${level}.glb`).then(({ scene }) => loaded.set(name + level, { ...sort(scene), ...MODELS[name] })))));
}

// The sorted model called `name`, or undefined when it is not loaded. fine: the detailed copy (player, garage).
export const modelOf = (name, fine) => loaded.get(name + LEVELS[fine ? 0 : 1]);
