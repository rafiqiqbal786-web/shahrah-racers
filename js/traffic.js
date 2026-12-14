import * as THREE from '../lib/three.module.min.js';
import { box, wheel, contactShadow, lampGlow } from './car.js';

export const TRAFFIC_KINDS = ['rickshaw', 'bus', 'truck', 'bike', 'van'];

const ART = ['#d8243c', '#f2b705', '#0b9a5c', '#1e7fd6', '#e8590c', '#e84393', '#f4efe4'];
const BODY = [0x1d7a3a, 0x1e5fb0, 0xc9a227, 0x8a1c1c, 0xe9e6dc, 0x3a3d44];
const dark = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.5 });
const steel = new THREE.MeshStandardMaterial({ color: 0x8d9198, roughness: 0.4, metalness: 0.8 });
const skin = new THREE.MeshStandardMaterial({ color: 0xb98a62, roughness: 0.8 });
const headGlow = lampGlow(0xfff0cc), tailGlow = lampGlow(0xff2a1a);

function seededPick(seed) {
  let state = seed * 7919 + 13;
  return (list) => list[(state = (state * 1103515245 + 12345) >>> 0) % list.length];
}

// Painted panel in the style of Pakistani truck and bus art: bands, diamonds and flowers.
function artTexture(pick, windows) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const g = canvas.getContext('2d');
  g.fillStyle = pick(ART);
  g.fillRect(0, 0, 512, 128);
  for (let band = 0; band < 3; band++) {
    g.fillStyle = pick(ART);
    g.fillRect(0, 14 + band * 38, 512, 10);
  }
  for (let x = 16; x < 512; x += 40) {
    g.fillStyle = pick(ART);
    g.beginPath();
    g.moveTo(x, 44); g.lineTo(x + 14, 62); g.lineTo(x, 80); g.lineTo(x - 14, 62);
    g.fill();
    g.fillStyle = pick(ART);
    g.beginPath();
    g.arc(x + 20, 104, 8, 0, 7);
    g.fill();
  }
  if (windows) {
    g.fillStyle = '#1a2230';
    for (let x = 10; x < 500; x += 62) g.fillRect(x, 26, 52, 40);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addWheels(group, spots, scale, width = 1) {
  const wheels = [];
  for (const [x, z] of spots) {
    const spin = wheel();
    spin.scale.set(scale * width, scale, scale);
    spin.position.set(x, 0.33 * scale, z);
    group.add(spin);
    wheels.push(spin);
  }
  return { wheels, steer: [], radius: 0.33 * scale };
}

const BUILDERS = {
  rickshaw(group, pick) {
    const paint = new THREE.MeshStandardMaterial({ color: pick(BODY), roughness: 0.5 });
    group.add(box(paint, 1.3, 0.7, 1.9, 0, 0.7, -0.2), box(dark, 1.32, 0.7, 1.7, 0, 1.4, -0.3), box(paint, 0.8, 0.75, 0.7, 0, 0.72, 1.05), box(steel, 0.9, 0.5, 0.04, 0, 1.3, 0.72));
    return { ...addWheels(group, [[0, 1.2], [-0.6, -0.8], [0.6, -0.8]], 0.7), len: 2.8, wid: 1.4 };
  },
  bus(group, pick) {
    const side = new THREE.MeshStandardMaterial({ map: artTexture(pick, true), roughness: 0.6 }), paint = new THREE.MeshStandardMaterial({ color: pick(BODY), roughness: 0.6 });
    group.add(new THREE.Mesh(new THREE.BoxGeometry(2.5, 2.5, 8.5), [side, side, paint, dark, paint, paint]));
    group.children[0].position.y = 1.8;
    group.add(box(dark, 2.2, 0.9, 0.05, 0, 2.2, 4.26), box(steel, 2.3, 0.25, 6, 0, 3.15, -0.5));
    return { ...addWheels(group, [[-1.1, 2.8], [1.1, 2.8], [-1.1, -2.6], [1.1, -2.6]], 1.45), len: 8.6, wid: 2.5 };
  },
  truck(group, pick) {
    const art = new THREE.MeshStandardMaterial({ map: artTexture(pick, false), roughness: 0.6 }), paint = new THREE.MeshStandardMaterial({ color: pick(BODY), roughness: 0.6 });
    group.add(box(paint, 2.4, 2.1, 2, 0, 1.75, 2.9), box(dark, 2.1, 0.8, 0.05, 0, 2.2, 3.91), box(art, 2.5, 1, 1.6, 0, 3.3, 3.1), box(art, 2.5, 2.7, 5.6, 0, 2.1, -1), box(steel, 2.2, 0.3, 7.6, 0, 0.75, 0));
    return { ...addWheels(group, [[-1.1, 2.9], [1.1, 2.9], [-1.1, -1.6], [1.1, -1.6], [-1.1, -2.9], [1.1, -2.9]], 1.5), len: 8.2, wid: 2.5 };
  },
  bike(group, pick) {
    const cloth = new THREE.MeshStandardMaterial({ color: pick([0xe9e6dc, 0x9fb2c4, 0x6b7a5e, 0x3d4a66]), roughness: 0.9 });
    const tank = new THREE.MeshStandardMaterial({ color: pick([0xb3202e, 0x15161a, 0x1e5fb0]), roughness: 0.4 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), skin);
    head.position.set(0, 1.62, 0.05);
    group.add(box(dark, 0.14, 0.35, 1.3, 0, 0.55, 0), box(tank, 0.26, 0.2, 0.5, 0, 0.82, 0.2), box(dark, 0.6, 0.04, 0.04, 0, 1.05, 0.55), box(cloth, 0.42, 0.62, 0.28, 0, 1.2, -0.05), box(cloth, 0.4, 0.2, 0.5, 0, 0.85, -0.25), head);
    return { ...addWheels(group, [[0, 0.68], [0, -0.68]], 0.9, 0.45), len: 2.1, wid: 0.8 };
  },
  van(group, pick) {
    const paint = new THREE.MeshStandardMaterial({ color: pick([0xe9e6dc, 0xd9d6cc, 0x8d9198, 0x1e5fb0]), roughness: 0.5 });
    group.add(box(paint, 1.5, 1.45, 3.3, 0, 1, 0), box(dark, 1.52, 0.42, 2.9, 0, 1.38, 0.1), box(dark, 1.3, 0.45, 0.05, 0, 1.36, 1.64), box(dark, 1.5, 0.14, 0.1, 0, 0.4, 1.66));
    return { ...addWheels(group, [[-0.68, 1.1], [0.68, 1.1], [-0.68, -1.1], [0.68, -1.1]], 0.8), len: 3.4, wid: 1.5 };
  },
};

// Returns a vehicle facing +z. userData matches a race car's, plus len and wid in metres.
export function buildTraffic(kind, seed) {
  const group = new THREE.Group();
  group.userData = BUILDERS[kind](group, seededPick(seed));
  group.traverse((node) => { node.castShadow = node.isMesh; });
  // Head and tail lamps that glow once the race switches them on in the dark.
  const { len, wid } = group.userData, beams = new THREE.Group();
  for (const side of [-1, 1]) for (const [material, z] of [[headGlow, len / 2], [tailGlow, -len / 2]]) {
    if (kind === 'bike' && side > 0) continue;
    const glow = new THREE.Sprite(material);
    glow.position.set(kind === 'bike' ? 0 : side * wid * 0.36, 0.85, z);
    beams.add(glow);
  }
  beams.visible = false;
  group.userData.beams = beams;
  group.add(contactShadow(wid, len), beams);
  return group;
}
