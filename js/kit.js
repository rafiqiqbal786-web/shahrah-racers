// Shared building blocks for the world: noise, seeded random numbers, painted textures, strips and instances.
import * as THREE from '../lib/three.module.min.js';

// Metres from the road edge to the barrier, and the colour of snow.
export const BARRIER_GAP = 2.6;
export const SNOW = new THREE.Color(0xf4f6f8);

export function hash(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function noise(x, z) {
  const xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi;
  const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
  const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function seeded(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTexture(width, height, draw) {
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
export function grain(g, width, height, count, size, alpha) {
  for (let k = 0; k < count; k++) {
    const shade = hash(k, 7) > 0.5 ? 255 : 0;
    g.fillStyle = `rgba(${shade},${shade},${shade},${alpha * hash(k, 3)})`;
    g.fillRect(hash(k, 1) * width, hash(k, 2) * height, 1 + hash(k, 5) * size, 1 + hash(k, 6) * size);
  }
}

export function glowTexture() {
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

// Builds a strip of quads along the road. put() writes one vertex per row. By default it follows the whole loop;
// start and total make it cover only count samples of a loop that has total samples.
export function ribbon(count, rows, put, start = 0, total = count) {
  const data = { pos: [], uv: [], color: [] }, index = [];
  for (let i = start; i <= start + count; i++) for (let r = 0; r < rows; r++) put(i % total, r, i, data);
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

// One draw call for many copies. items: [{ x, y, z, turn, s or w/h/d, tint }].
export function instances(geo, material, items, castShadow = true) {
  const mesh = new THREE.InstancedMesh(geo, material, items.length), dummy = new THREE.Object3D();
  items.forEach((item, k) => {
    dummy.position.set(item.x, item.y, item.z);
    dummy.rotation.y = item.turn ?? 0;
    dummy.scale.set(item.w ?? item.s, item.h ?? item.s, item.d ?? item.w ?? item.s);
    dummy.updateMatrix();
    mesh.setMatrixAt(k, dummy.matrix);
    if (item.tint) mesh.setColorAt(k, item.tint);
  });
  mesh.castShadow = castShadow;
  return mesh;
}
