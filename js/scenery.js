// Scenery beside the road: trees, rocks, city blocks, villages, street lamps, signs, people and landmarks.
import * as THREE from '../lib/three.module.min.js';
import { BARRIER_GAP, SNOW, hash, noise, seeded, canvasTexture, grain, glowTexture, ribbon, instances } from './kit.js';

const STALL_SIGNS = [['FRIES', '#c8102e'], ['CHAI', '#0b7a4b'], ['MOCHI', '#5b3a1e'], ['BUN KABAB', '#e8590c'], ['GOLA GANDA', '#1456c8'], ['PAAN', '#7a0b5e']];
const STALL_CANOPIES = [0xd8243c, 0xf2b705, 0x1e7fd6, 0x15a05a, 0xe8590c];
const CLOTHES = [0xe9e6dc, 0x9fb2c4, 0x6b7a5e, 0xb8a98a, 0x3d4a66, 0xc9c2b2, 0x8a3b4a, 0x2f6f73, 0xd9b24c];
const SKIN = [0xb98a62, 0xa5754f, 0xc99a72, 0x8f6443];
const HEADWEAR = [0x161413, 0x161413, 0x2a201a, 0xf0ece2, 0x7a1f3a, 0x1f5f4a, 0xc9a227];
const TREE_SIZE = { pine: [7, 15], palm: [8, 11], leaf: [10, 11] };
const SHARP_BEND = 0.0075;
// Crown lights of the skyline towers and the glow of lit bridge steel: colours brighter than white, so they bloom.
const CROWNS = [[0.3, 1.8, 2.6], [2.6, 0.5, 1.6], [2.6, 1.5, 0.4], [1.8, 1.9, 2.2]];
const BRIDGE_GLOW = { stay: 0x7fd8ff, arch: 0xfff1d8, cable: 0xbfd8ff };
// Hoardings for made-up brands: [name, slogan, colour].
const ADS = [
  ['TOOFAN TYRES', 'Grip the storm', '#b3141f'], ['CHAI SHAI', 'Kadak, every time', '#0b6b4b'], ['SITARA MOBILE', 'Signal on every peak', '#1a3fa8'],
  ['MARKHOR MOTOR OIL', 'Engine ka dost', '#c8780a'], ['BURRAQ AIR', 'Fly north tonight', '#35215f'], ['SHAHRAH COLA', 'Pyaas bujhao', '#141414'],
];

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
        const a = -Math.PI * (0.02 + (frond / 14) * 0.96), ex = 128 + Math.cos(a) * 122;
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

// A billboard, road sign or banner: bold lines of text centred on a coloured board with a thin border.
function boardTexture(lines, background, ink = '#fff', width = 512, height = 192) {
  const texture = canvasTexture(width, height, (g) => {
    g.fillStyle = background;
    g.fillRect(0, 0, width, height);
    g.strokeStyle = g.fillStyle = ink;
    g.lineWidth = height / 32;
    g.strokeRect(g.lineWidth, g.lineWidth, width - 2 * g.lineWidth, height - 2 * g.lineWidth);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    lines.forEach((line, k) => {
      g.font = `bold ${Math.round((height * (k ? 0.5 : 0.8)) / lines.length)}px sans-serif`;
      g.fillText(line, width / 2, (height * (k + 0.5)) / lines.length + (k ? -height * 0.04 : height * 0.04), width * 0.9);
    });
  });
  texture.wrapS = THREE.ClampToEdgeWrapping;
  return texture;
}

// Row of arrows pointing right, as on the boards round the outside of a bend.
function chevronTexture() {
  return canvasTexture(128, 64, (g) => {
    g.fillStyle = '#f2c005';
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#111';
    for (const x of [6, 48, 90]) {
      g.beginPath();
      g.moveTo(x, 4); g.lineTo(x + 16, 4); g.lineTo(x + 32, 32); g.lineTo(x + 16, 60); g.lineTo(x, 60); g.lineTo(x + 16, 32);
      g.fill();
    }
  });
}

function clockTexture() {
  return canvasTexture(128, 128, (g) => {
    g.fillStyle = '#f4efe1';
    g.beginPath();
    g.arc(64, 64, 62, 0, 7);
    g.fill();
    g.strokeStyle = '#1a1a1a';
    g.lineWidth = 5;
    g.stroke();
    for (let hour = 0; hour < 12; hour++) {
      const a = (hour / 12) * Math.PI * 2;
      g.beginPath();
      g.moveTo(64 + Math.sin(a) * 48, 64 - Math.cos(a) * 48);
      g.lineTo(64 + Math.sin(a) * 57, 64 - Math.cos(a) * 57);
      g.stroke();
    }
    g.lineCap = 'round';
    for (const [a, reach, width] of [[1.0, 30, 7], [4.4, 46, 4]]) {
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(64, 64);
      g.lineTo(64 + Math.sin(a) * reach, 64 - Math.cos(a) * reach);
      g.stroke();
    }
  });
}

// Building fronts, painted near-white so each copy can be tinted. kind: flats (balconies, air conditioners),
// office (ribbon windows), glass (curtain wall), shops (shutters under signboards), house (door and windows).
// The lit version is black except for the windows that glow at night.
const FACADES = {
  flats: { size: [256, 512], floors: 12, bays: 5 },
  office: { size: [256, 512], floors: 14, bays: 4 },
  glass: { size: [256, 512], floors: 22, bays: 8 },
  tower: { size: [128, 512], floors: 46, bays: 9 },
  shops: { size: [256, 128], floors: 2, bays: 4 },
  house: { size: [128, 64], floors: 1, bays: 3 },
};
const SHOP_SIGNS = [['GENERAL STORE', '#c8102e'], ['MOBILE ZONE', '#1456c8'], ['DARZI · TAILORS', '#0b7a4b'], ['MEDICAL', '#e8590c']];
const WINDOW_GLOW = ['#ffd58a', '#ffe9c4', '#cfe4ff', '#ffc46b'];

function facadeTexture(kind, lit) {
  const { size: [width, height], floors, bays } = FACADES[kind], rng = seeded(kind.length * 31 + floors), glazed = kind === 'glass' || kind === 'tower';
  return canvasTexture(width, height, (g) => {
    g.fillStyle = lit ? '#000' : glazed ? '#5b7890' : '#e6e2d8';
    g.fillRect(0, 0, width, height);
    const fh = height / floors, bw = width / bays;
    for (let floor = 0; floor < floors; floor++) for (let bay = 0; bay < bays; bay++) {
      const x = bay * bw, y = floor * fh, on = rng() < (kind === 'glass' ? 0.3 : 0.5) && (kind !== 'tower' || Math.floor(rng() * 5 + floor / 3) % 4 > 0), ground = floor === floors - 1;
      // A window: glass by day; in the lit picture a lamp-lit room of its own brightness, split by a mullion.
      const pane = (px, py, pw, ph, day) => {
        if (lit && !on) return;
        g.globalAlpha = lit ? 0.3 + rng() * 0.7 : 1;
        g.fillStyle = lit ? WINDOW_GLOW[Math.floor(rng() * WINDOW_GLOW.length)] : day;
        g.fillRect(x + px * bw, y + py * fh, pw * bw, ph * fh);
        g.globalAlpha = 1;
        g.fillStyle = lit ? '#000' : 'rgba(20,24,30,0.5)';
        if (pw > 0.5) g.fillRect(x + (px + pw / 2) * bw - 1, y + py * fh, 2, ph * fh);
      };
      if (glazed) pane(0.06, 0.08, 0.88, 0.84, `hsl(${205 + rng() * 14},${28 + rng() * 14}%,${30 + rng() * 22}%)`);
      else if (kind === 'office') pane(0, 0.22, 1, 0.5, '#27384a');
      else if (kind === 'shops' && ground) {
        pane(0.06, 0.38, 0.88, 0.62, rng() < 0.4 ? '#7d8288' : '#2a2f36');
        // The signboard is in both pictures, so after dark it is a lit sign.
        const [text, color] = SHOP_SIGNS[bay % SHOP_SIGNS.length];
        g.fillStyle = color;
        g.fillRect(x + 2, y + 2, bw - 4, fh * 0.32);
        g.fillStyle = '#fff';
        g.font = 'bold 11px sans-serif';
        g.textAlign = 'center';
        g.fillText(text, x + bw / 2, y + fh * 0.24, bw - 8);
      } else if (kind === 'house' && bay === 1) {
        if (!lit) { g.fillStyle = '#5a4230'; g.fillRect(x + bw * 0.3, y + fh * 0.4, bw * 0.4, fh * 0.6); }
      } else {
        pane(0.22, 0.25, 0.56, 0.5, '#2c3a4a');
        if (lit) continue;
        if (kind === 'flats') {
          g.fillStyle = 'rgba(40,36,30,0.55)';
          g.fillRect(x + bw * 0.1, y + fh * 0.8, bw * 0.8, fh * 0.14);
          if (rng() < 0.3) { g.fillStyle = '#c9c9c4'; g.fillRect(x + bw * 0.62, y + fh * 0.56, bw * 0.24, fh * 0.2); }
          if (rng() < 0.25) { g.fillStyle = `hsl(${rng() * 360},45%,55%)`; g.fillRect(x + bw * 0.22, y + fh * 0.25, bw * 0.28, fh * 0.5); }
        }
      }
    }
    if (lit) return;
    if (kind === 'house') { g.fillStyle = 'rgba(70,64,58,0.6)'; g.fillRect(0, height * 0.84, width, height * 0.16); }
    const streaks = g.createLinearGradient(0, 0, 0, height);
    streaks.addColorStop(0, 'rgba(60,52,40,0.28)');
    streaks.addColorStop(0.3, 'rgba(60,52,40,0)');
    streaks.addColorStop(1, 'rgba(60,52,40,0.22)');
    g.fillStyle = streaks;
    g.fillRect(0, 0, width, height);
    grain(g, width, height, width * 12, 3, 0.14);
  });
}

// Wall material for one kind of building; windows glow once the lamps are on.
function facade(kind, lit, extra = {}) {
  const material = new THREE.MeshStandardMaterial({ map: facadeTexture(kind, false), roughness: 0.9, ...extra });
  if (lit) Object.assign(material, { emissive: new THREE.Color(0xffffff), emissiveMap: facadeTexture(kind, true), emissiveIntensity: 1.3 });
  return material;
}

// Unit box standing on the ground whose top and bottom use a plain roof material instead of the facade.
function blockGeometry() {
  return new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
}

const lapGap = (a, b, n) => Math.abs(((a - b + n * 1.5) % n) - n / 2);

// Group standing beside the road at lap fraction f, turned so its local +z faces the road.
function site(track, f, side, off) {
  const i = Math.floor(f * track.count), at = track.spot(i, side, off), r = track.right[i], group = new THREE.Group();
  group.position.set(at.x, at.y, at.z);
  group.rotation.y = Math.atan2(-side * r.x, -side * r.z);
  track.group.add(group);
  return group;
}

// Group on the road centre at sample i, with local +z along the direction of travel.
function across(track, i) {
  const group = new THREE.Group(), t = track.tan[i];
  group.position.copy(track.pos[i]);
  group.rotation.y = Math.atan2(t.x, t.z);
  track.group.add(group);
  return group;
}

function piece(group, geo, material, x, y, z) {
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

// Pointed arch standing on the ground, used as a dark doorway panel.
function archGeometry(width, height, depth) {
  const w = width / 2, shape = new THREE.Shape();
  shape.moveTo(-w, 0);
  shape.lineTo(-w, height * 0.55);
  shape.quadraticCurveTo(-w, height * 0.9, 0, height);
  shape.quadraticCurveTo(w, height * 0.9, w, height * 0.55);
  shape.lineTo(w, 0);
  return new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
}

function plants(track, rng, pick) {
  const { trees: spec } = track.def.theme, n = track.count, trees = [], [treeW, treeH] = TREE_SIZE[spec.kind];
  const grow = (at) => {
    const size = 0.75 + rng() * 0.6;
    trees.push({ ...at, y: at.y - 0.3, w: treeW * size, h: treeH * size, turn: rng() * 6 });
  };
  if (spec.near) {
    const gap = Math.floor((2 * n) / spec.count);
    for (let i = 0; i < n; i += gap) for (const side of [-1, 1]) if (track.open(i)) grow(track.spot(i, side, 6));
  } else {
    for (let k = 0; k < spec.count; k++) grow(pick(130));
  }
  const foliage = new THREE.MeshLambertMaterial({ map: treeTexture(spec.kind), alphaTest: 0.5 });
  track.group.add(instances(crossGeometry(), foliage, trees));
}

// Karachi: tinted towers and flats in three styles with water tanks on the roofs, and a shop row along the road.
function city(track, rng) {
  const { theme } = track.def, n = track.count, lit = track.time.lit, sites = [...(theme.landmarks ?? []).map(([, f]) => f), ...(theme.flyovers ?? [])].map((f) => f * n);
  const roof = new THREE.MeshStandardMaterial({ color: 0x77736b, roughness: 1 }), wrap = (material) => [material, material, roof, roof, material, material];
  const styles = [
    { kind: 'flats', share: 0.5, w: [14, 24], h: [14, 34], material: facade('flats', lit) },
    { kind: 'office', share: 0.3, w: [16, 26], h: [30, 62], material: facade('office', lit) },
    { kind: 'glass', share: 0.2, w: [18, 26], h: [60, 130], material: facade('glass', lit, { roughness: 0.15, metalness: 0.7 }) },
  ];
  const tanks = [];
  for (const style of styles) {
    const towers = [];
    for (let k = 0; k < theme.buildings * style.share; k++) {
      const i = Math.floor(rng() * n), at = track.spot(i, theme.sides[k % theme.sides.length], 30 + rng() * 140), t = track.tan[i];
      if (sites.some((s) => lapGap(i, s, n) < 24) || track.gorge[i]) continue;
      const w = style.w[0] + rng() * (style.w[1] - style.w[0]), h = style.h[0] + rng() ** 2 * (style.h[1] - style.h[0]), turn = Math.atan2(t.x, t.z) + (rng() - 0.5) * 0.3;
      const tint = style.kind === 'glass' ? new THREE.Color().setHSL(0.55 + rng() * 0.08, 0.25, 0.7 + rng() * 0.3) : new THREE.Color().setHSL(0.06 + rng() * 0.08, 0.1 + rng() * 0.2, 0.55 + rng() * 0.4);
      towers.push({ ...at, y: at.y - 1, w, h, turn, tint });
      if (style.kind !== 'glass') tanks.push({ x: at.x + (rng() - 0.5) * w * 0.5, y: at.y - 1 + h, z: at.z + (rng() - 0.5) * w * 0.5, s: 1 + rng() * 0.5, tint: new THREE.Color(rng() < 0.5 ? 0x1f4f9a : 0x1a1a1c) });
    }
    track.group.add(instances(blockGeometry(), wrap(style.material), towers));
  }
  track.group.add(instances(new THREE.CylinderGeometry(1, 1, 1.8, 10).translate(0, 0.9, 0), new THREE.MeshStandardMaterial({ roughness: 0.6 }), tanks, false));

  const shops = [];
  for (const side of theme.sides) for (let i = 0; i < n; i += 3) {
    if (track.narrow[i] || track.narrow[(i + 8) % n] || track.narrow[(i + n - 8) % n] || sites.some((s) => lapGap(i, s, n) < 8) || track.gorge[i] || rng() < 0.25) continue;
    const at = track.spot(i, side, 13 + rng() * 2), t = track.tan[i];
    shops.push({ ...at, y: at.y - 0.5, w: 11.6, h: 6.5 + rng() * 1.5, d: 8, turn: Math.atan2(t.x, t.z) + Math.PI / 2, tint: new THREE.Color().setHSL(0.08 + rng() * 0.1, 0.12, 0.7 + rng() * 0.3) });
  }
  track.group.add(instances(blockGeometry(), wrap(facade('shops', lit)), shops));
}

// Skyline: distant skyscrapers with lit windows. After dark each has a band of coloured light round its crown and
// some carry a mast with a red beacon.
function skyline(track, rng) {
  const { theme } = track.def, n = track.count, lit = track.time.lit, base = Math.min(track.floorY, track.minY + theme.baseY) - 2;
  const roof = new THREE.MeshStandardMaterial({ color: 0x3c4048, roughness: 0.8 }), glass = facade('tower', lit, { roughness: 0.18, metalness: 0.7 });
  const towers = [], crowns = [], masts = [], beacons = [];
  for (let k = 0; k < theme.towers; k++) {
    const i = Math.floor(rng() * n), side = theme.sides[k % theme.sides.length], off = track.halfWidth + 150 + rng() * (side > 0 ? 220 : 380);
    const p = track.pos[i], r = track.right[i], t = track.tan[i], x = p.x + r.x * side * off, z = p.z + r.z * side * off;
    const w = 22 + rng() * 22, d = w * (0.7 + rng() * 0.5), h = 80 + rng() ** 1.7 * 200, turn = Math.atan2(t.x, t.z) + (rng() - 0.5) * 0.6, top = base + h;
    towers.push({ x, y: base, z, w, h, d, turn, tint: new THREE.Color().setHSL(0.55 + rng() * 0.1, 0.2 + rng() * 0.2, 0.55 + rng() * 0.4) });
    crowns.push({ x, y: top, z, w: w + 0.6, h: 1.6, d: d + 0.6, turn, tint: new THREE.Color(...CROWNS[k % CROWNS.length]) });
    if (k % 3) continue;
    masts.push({ x, y: top, z, w: 0.9, h: 26, d: 0.9 });
    beacons.push(x, top + 27, z);
  }
  track.group.add(instances(blockGeometry(), [glass, glass, roof, roof, glass, glass], towers, false), instances(blockGeometry(), roof, masts, false));
  if (!lit) return;
  track.group.add(instances(blockGeometry(), new THREE.MeshBasicMaterial(), crowns, false));
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(beacons, 3));
  track.group.add(new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTexture(), color: 0xff2a1a, size: 22, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
}

// Hill villages: clusters of small houses with tin roofs (or flat mud roofs in the Khyber).
function houses(track, rng) {
  const spec = track.def.theme.houses, n = track.count, walls = [], roofs = [];
  for (let c = 0; c < spec.clusters; c++) {
    const centre = Math.floor(rng() * n);
    for (let k = 0; k < spec.count / spec.clusters; k++) {
      const i = (centre + Math.floor((rng() - 0.5) * 60) + n) % n;
      if (track.gorge[i]) continue;
      const side = rng() < 0.7 ? -1 : 1, at = track.spot(i, side, 13 + rng() * 75), r = track.right[i];
      const w = 6 + rng() * 5, d = 5 + rng() * 3, h = rng() < 0.3 ? 6 : 3.2, turn = Math.atan2(-side * r.x, -side * r.z) + (rng() - 0.5) * 0.5;
      walls.push({ ...at, y: at.y - 3, w, h: h + 3, d, turn, tint: new THREE.Color(spec.walls[Math.floor(rng() * spec.walls.length)]) });
      roofs.push({ ...at, y: at.y + h, w: w * 1.12, h: spec.flat ? 0.35 : 1.6 + rng(), d: d * 1.12, turn, tint: new THREE.Color(spec.roofs[Math.floor(rng() * spec.roofs.length)]) });
    }
  }
  const lid = new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: spec.flat ? 0 : 0.4 });
  const roofGeo = spec.flat ? blockGeometry() : new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0);
  track.group.add(instances(blockGeometry(), facade('house', track.time.lit), walls), instances(roofGeo, lid, roofs));
}

// Street lamps on alternating sides. Once lit, each head gets a soft halo and throws a pool of light on the road.
function lamps(track) {
  const gap = track.def.theme.lamps, n = track.count, lit = track.time.lit, hw = track.halfWidth, poles = [], halos = [], pools = [];
  for (let i = 0; i < n; i += gap) {
    if (!track.open(i)) continue;
    const side = (i / gap) % 2 ? 1 : -1, r = track.right[i], at = track.spot(i, side, 3.4), p = track.pos[i];
    poles.push({ ...at, s: 1, turn: Math.atan2(side * r.z, -side * r.x) });
    halos.push(at.x - side * r.x * 1.8, at.y + 7.9, at.z - side * r.z * 1.8);
    pools.push({ x: p.x + side * r.x * (hw - 2.5), y: p.y + 0.07, z: p.z + side * r.z * (hw - 2.5), w: 20, h: 1 });
  }
  track.group.add(instances(new THREE.CylinderGeometry(0.1, 0.14, 8, 6).translate(0, 4, 0), new THREE.MeshStandardMaterial({ color: 0x4a4d55, roughness: 0.6 }), poles));
  const head = new THREE.MeshBasicMaterial({ color: lit ? 0xffd9a0 : 0xbfc2c8, fog: !lit });
  track.group.add(instances(new THREE.BoxGeometry(2.2, 0.18, 0.5).translate(1.1, 8, 0), head, poles, false));
  if (!lit) return;
  const glow = glowTexture(), light = { map: glow, color: 0xffc98a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(halos, 3));
  track.group.add(new THREE.Points(geo, new THREE.PointsMaterial({ ...light, size: 7 })));
  track.group.add(instances(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ ...light, opacity: track.weather.wet ? 0.5 : 0.28 }), pools, false));
}

function peaks(track, rng) {
  const { theme } = track.def, haze = track.fog.color, rock = new THREE.Color(theme.far).lerp(haze, 0.45), snow = SNOW.clone().lerp(haze, 0.3);
  const cone = roughen(new THREE.ConeGeometry(1, 1, 22, 9).translate(0, 0.5, 0), 0.7, 9), pos = cone.attributes.position, colors = [];
  for (let i = 0; i < pos.count; i++) {
    const white = (theme.peakSnow || track.weather.white) && pos.getY(i) > 0.5 + noise(pos.getX(i) * 6, pos.getZ(i) * 6) * 0.25;
    colors.push(...(white ? snow : rock).toArray());
  }
  cone.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  const list = [];
  for (let k = 0; k < theme.peaks; k++) {
    const a = (k / theme.peaks) * Math.PI * 2 + rng(), dist = 2300 + rng() * 900;
    list.push({ x: Math.cos(a) * dist, y: track.minY - 60, z: Math.sin(a) * dist, w: 700 + rng() * 600, h: 450 + rng() * 650, turn: rng() * 6 });
  }
  track.group.add(instances(cone, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }), list, false));
}

// Standing figures in shalwar kameez: legs, long tunic, arms, head and hair, cap or dupatta.
// people: [{ x, y, z, h (height scale), turn }]
function crowd(track, people, rng) {
  const cloth = () => new THREE.MeshStandardMaterial({ roughness: 0.9 }), dress = people.map(() => new THREE.Color(CLOTHES[Math.floor(rng() * CLOTHES.length)]));
  const part = (geo, tint) => track.group.add(instances(geo, cloth(), people.map((person, k) => ({ ...person, w: 1, tint: tint(k) }))));
  part(new THREE.BoxGeometry(0.3, 0.75, 0.2).translate(0, 0.375, 0), (k) => dress[k].clone().lerp(new THREE.Color(0xf0ece2), 0.5));
  part(new THREE.CylinderGeometry(0.16, 0.25, 0.85, 10).translate(0, 1.0, 0), (k) => dress[k]);
  part(new THREE.BoxGeometry(0.56, 0.58, 0.13).translate(0, 1.1, 0), (k) => dress[k]);
  part(new THREE.SphereGeometry(0.125, 10, 8).translate(0, 1.56, 0), () => new THREE.Color(SKIN[Math.floor(rng() * SKIN.length)]));
  part(new THREE.SphereGeometry(0.135, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 1.57, -0.012), () => new THREE.Color(HEADWEAR[Math.floor(rng() * HEADWEAR.length)]));
}

// Karachi street life: stalls and people crowding onto the road, over patched and potholed tarmac.
function bazaars(track) {
  const rng = seeded(11), hw = track.halfWidth, full = Math.max(...track.narrow);
  const damage = ribbon(track.count, 2, (i, r, raw, data) => {
    const p = track.pos[i], right = track.right[i], lat = track.narrow[i] && r ? hw : -hw;
    data.pos.push(p.x + right.x * lat, p.y + 0.04, p.z + right.z * lat);
    data.uv.push(r * 2, (raw * track.step) / 9);
  });
  const patches = new THREE.Mesh(damage, new THREE.MeshStandardMaterial({ map: damageTexture(), transparent: true, roughness: 1, depthWrite: false }));
  patches.receiveShadow = true;
  track.group.add(patches);

  const stalls = STALL_SIGNS.map(() => []), people = [];
  for (let i = 0; i < track.count; i += 2) {
    if (track.narrow[i] < full) continue;
    const p = track.pos[i], r = track.right[i], lat = track.wall - full + 1.7, turn = Math.atan2(r.x, r.z) + Math.PI;
    const at = { x: p.x + r.x * lat, y: p.y, z: p.z + r.z * lat, s: 1, turn, tint: new THREE.Color(STALL_CANOPIES[Math.floor(rng() * STALL_CANOPIES.length)]) };
    stalls[Math.floor(rng() * stalls.length)].push(at);
    for (let k = rng() * 3; k > 0; k--) {
      const side = lat - 1.5 + rng() * 0.8, along = (rng() - 0.5) * 5, t = track.tan[i];
      people.push({ x: p.x + r.x * side + t.x * along, y: p.y, z: p.z + r.z * side + t.z * along, h: 0.85 + rng() * 0.25, turn: turn + Math.PI + (rng() - 0.5) * 2 });
    }
  }
  const all = stalls.flat(), tinted = () => new THREE.MeshStandardMaterial({ roughness: 0.9 });
  const wood = all.map((stall) => ({ ...stall, tint: new THREE.Color(0x8a6a44) }));
  track.group.add(instances(new THREE.BoxGeometry(2.4, 1, 1.5).translate(0, 0.5, 0), tinted(), wood));
  track.group.add(instances(new THREE.BoxGeometry(3, 0.12, 2.2).translate(0, 2.35, 0.2), tinted(), all));
  const poles = [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]].map(([x, z]) => new THREE.BoxGeometry(0.07, 1.4, 0.07).translate(x, 1.65, z));
  for (const pole of poles) track.group.add(instances(pole, tinted(), wood));
  STALL_SIGNS.forEach(([text, background], k) => {
    const sign = new THREE.MeshBasicMaterial({ map: signTexture(text, background) });
    track.group.add(instances(new THREE.PlaneGeometry(2.6, 0.6).translate(0, 2.75, 1.3), sign, stalls[k].map(({ tint, ...stall }) => stall), false));
  });
  crowd(track, people, rng);
}

// Sign that shines by itself once the lamps are on.
function signMaterial(map, lit) {
  return new THREE.MeshStandardMaterial({ map, roughness: 0.6, emissive: new THREE.Color(0xffffff), emissiveMap: map, emissiveIntensity: lit ? 0.9 : 0.15 });
}

// Chevron boards round the outside of sharp bends, advertising hoardings, green place-name signs and a welcome arch.
function signs(track, rng) {
  const { theme } = track.def, n = track.count, lit = track.time.lit, hw = track.halfWidth;
  const steel = new THREE.MeshStandardMaterial({ color: 0x5a5e66, roughness: 0.5, metalness: 0.6 }), back = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.8 });
  const faced = (map) => [back, back, back, back, signMaterial(map, lit), back];

  const boards = { '-1': [], 1: [] }, posts = [];
  for (let i = 0; i < n; i += 5) {
    const bend = track.turn[i], side = bend > 0 ? -1 : 1, t = track.tan[i];
    if (Math.abs(bend) < SHARP_BEND || !track.open(i) || (side > 0 && track.narrow[i])) continue;
    const at = { ...track.spot(i, side, BARRIER_GAP + 1.5), s: 1, turn: Math.atan2(-t.x, -t.z) + side * 0.5 };
    boards[side].push(at);
    posts.push(at);
  }
  const arrows = chevronTexture(), mirrored = arrows.clone();
  mirrored.repeat.x = -1;
  mirrored.needsUpdate = true;
  for (const [side, map] of [[-1, arrows], [1, mirrored]]) {
    track.group.add(instances(new THREE.PlaneGeometry(1.7, 0.85).translate(0, 1.55, 0), new THREE.MeshStandardMaterial({ map, roughness: 0.5, side: THREE.DoubleSide }), boards[side], false));
  }
  track.group.add(instances(new THREE.BoxGeometry(0.08, 1.2, 0.08).translate(0, 0.6, -0.05), steel, posts, false));

  ADS.forEach(([title, line, background], k) => {
    const f = (k + 0.35 + rng() * 0.3) / ADS.length, i = Math.floor(f * n), side = k % 2 ? 1 : -1;
    if (!track.open(i) || track.narrow[i]) return;
    const hoarding = site(track, f, side, side > 0 && theme.buildings ? 5.5 : 9);
    const panel = piece(hoarding, new THREE.BoxGeometry(13, 5.4, 0.4), faced(boardTexture([title, line], background, '#fff', 512, 208)), 0, 9.5, 0);
    panel.rotation.y = side * 0.88;
    for (const x of [-0.5, 0.5]) piece(hoarding, new THREE.CylinderGeometry(0.22, 0.22, 12, 8), steel, x * Math.cos(0.88) * 8, 3, -side * x * Math.sin(0.88) * 8);
  });

  theme.places.forEach(([name, urdu, km], k) => {
    const f = (k + 0.6) / theme.places.length, i = Math.floor(f * n);
    if (!track.open(i) || track.narrow[i]) return;
    const sign = site(track, f, -1, BARRIER_GAP + 2.6);
    piece(sign, new THREE.BoxGeometry(4.6, 1.9, 0.12), faced(boardTexture([`${name}  ${km}`, urdu], '#0b6b3a')), 0, 3.6, 0).rotation.y = -1.1;
    for (const x of [-1.6, 1.6]) piece(sign, new THREE.BoxGeometry(0.12, 4.4, 0.12), steel, x * Math.cos(1.1), 2.2, x * Math.sin(1.1));
  });

  const arch = across(track, Math.floor(n * 0.5)), span = 2 * (hw + BARRIER_GAP + 1);
  if (!track.covered(Math.floor(n * 0.5))) {
    const banner = [back, back, back, back, back, signMaterial(boardTexture([`WELCOME TO ${theme.town}`, theme.motto], '#123f8a', '#fff', 1024, 128), lit)];
    piece(arch, new THREE.BoxGeometry(span, 2.2, 0.4), banner, 0, 8.3, 0);
    for (const x of [-span / 2, span / 2]) piece(arch, new THREE.BoxGeometry(0.5, 9.4, 0.5), steel, x, 4.7, 0);
  }
}

// Concrete avalanche gallery roofing a stretch of mountain road, with a strip of lights along the crown.
function tunnel(track) {
  const [from, to] = track.tunnel, reach = track.halfWidth + BARRIER_GAP + 0.9;
  const arch = [[-1, -1], [-1, 4.4], [-0.72, 6.2], [-0.3, 7], [0.3, 7], [0.72, 6.2], [1, 4.4], [1, -1]];
  const shell = ribbon(to - from, arch.length, (i, r, raw, data) => {
    const p = track.pos[i], right = track.right[i], [lat, up] = arch[r];
    data.pos.push(p.x + right.x * lat * reach, p.y + up, p.z + right.z * lat * reach);
    data.uv.push((raw * track.step) / 2, r * 2);
  }, from, track.count);
  const concrete = new THREE.MeshStandardMaterial({ color: 0x77746f, map: track.detail, roughness: 0.95, side: THREE.DoubleSide });
  const tube = new THREE.Mesh(shell, concrete);
  tube.castShadow = tube.receiveShadow = true;
  const strip = ribbon(to - from, 2, (i, r, raw, data) => {
    const p = track.pos[i], right = track.right[i], lat = r ? 0.3 : -0.3;
    data.pos.push(p.x + right.x * lat, p.y + 6.93, p.z + right.z * lat);
  }, from, track.count);
  track.group.add(tube, new THREE.Mesh(strip, new THREE.MeshBasicMaterial({ color: 0xffe2b0, side: THREE.DoubleSide })));
  for (const end of [from, to]) {
    const portal = across(track, end % track.count);
    piece(portal, new THREE.BoxGeometry(2 * reach + 3, 2, 1.2), concrete, 0, 7.6, 0);
    for (const side of [-1, 1]) piece(portal, new THREE.BoxGeometry(1.5, 9, 1.2), concrete, side * (reach + 0.75), 3.5, 0);
  }
}

// Straight members (beams, cables, hangers) between pairs of points, drawn in one call. list: [[from, to, thickness]].
function struts(list, material) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), material, list.length), dummy = new THREE.Object3D();
  list.forEach(([from, to, thick], k) => {
    dummy.position.lerpVectors(from, to, 0.5);
    dummy.lookAt(to);
    dummy.scale.set(thick, thick, from.distanceTo(to));
    dummy.updateMatrix();
    mesh.setMatrixAt(k, dummy.matrix);
  });
  mesh.castShadow = true;
  return mesh;
}

// What stands above each kind of bridge deck. rail(i, side, up) is a point over the deck edge; each builder fills
// beams with [from, to, thickness] and lights with points that glow at night, and returns the colour of its steel.
const SPANS = {
  // Steel through truss: top and bottom chords, posts, diagonals and portal beams over the road.
  truss(track, { from, to }, rail, beams, lights) {
    const top = 7.2, panels = Math.floor((to - from) / 2);
    for (let k = 0; k <= panels; k++) {
      const i = from + k * 2, inner = k > 0 && k < panels;
      for (const side of [-1, 1]) {
        if (k < panels) {
          beams.push([rail(i, side, 1), rail(i + 2, side, 1), 0.5]);
          if (k > 0 && k < panels - 1) beams.push([rail(i, side, top), rail(i + 2, side, top), 0.5]);
          beams.push(k % 2 || k === panels - 1 ? [rail(i, side, top), rail(i + 2, side, 1), 0.36] : [rail(i, side, 1), rail(i + 2, side, top), 0.36]);
        }
        if (inner) beams.push([rail(i, side, 1), rail(i, side, top), 0.3]);
      }
      if (inner) {
        beams.push([rail(i, -1, top), rail(i, 1, top), 0.4]);
        if (k < panels - 1) beams.push([rail(i, k % 2 ? -1 : 1, top), rail(i + 2, k % 2 ? 1 : -1, top), 0.2]);
        if (k % 2) lights.push(rail(i, -1, top - 0.4), rail(i, 1, top - 0.4));
      }
    }
    return 0x7d3327;
  },

  // Bowstring arch: a steel rib over each side of the deck, hangers down to it and bracing between the ribs.
  arch(track, { from, to }, rail, beams, lights) {
    const count = to - from, height = (k) => 1 + 17 * 4 * (k / count) * (1 - k / count);
    for (let k = 0; k < count; k++) {
      for (const side of [-1, 1]) {
        beams.push([rail(from + k, side, height(k)), rail(from + k + 1, side, height(k + 1)), 0.9]);
        if (k && k % 2 === 0) beams.push([rail(from + k, side, 1), rail(from + k, side, height(k)), 0.14]);
      }
      if (k % 3 === 0 && height(k) > 8) {
        beams.push([rail(from + k, -1, height(k)), rail(from + k, 1, height(k)), 0.45]);
        lights.push(rail(from + k, -1, height(k) - 0.6), rail(from + k, 1, height(k) - 0.6));
      }
    }
    return 0xe4e2da;
  },

  // Suspension bridge: two concrete towers, a main cable draped over them on each side and hangers down to the deck.
  cable(track, { from, to, floor }, rail, beams, lights) {
    const count = to - from, first = Math.round(count * 0.22), second = count - first, peak = 34, edge = track.halfWidth + BARRIER_GAP + 1.4;
    const concrete = new THREE.MeshStandardMaterial({ color: 0xb9b6ad, map: track.detail, roughness: 0.9 });
    const height = (k) => {
      if (k < first) return 1 + (peak - 1) * (k / first) ** 1.5;
      if (k > second) return 1 + (peak - 1) * ((count - k) / first) ** 1.5;
      return 5 + (peak - 5) * ((2 * (k - first)) / (second - first) - 1) ** 2;
    };
    for (let k = 0; k < count; k++) for (const side of [-1, 1]) {
      beams.push([rail(from + k, side, height(k)), rail(from + k + 1, side, height(k + 1)), 0.4]);
      if (k && k !== first && k !== second) beams.push([rail(from + k, side, 1), rail(from + k, side, height(k)), 0.1]);
      if (k % 2 === 0) lights.push(rail(from + k, side, height(k) + 0.3));
    }
    for (const k of [first, second]) {
      const tower = across(track, (from + k) % track.count), base = floor - track.pos[(from + k) % track.count].y;
      for (const side of [-1, 1]) piece(tower, new THREE.BoxGeometry(2.2, peak + 1.5 - base, 3.4), concrete, side * edge, (peak + 1.5 + base) / 2, 0);
      for (const y of [peak - 1, peak * 0.55, -3]) piece(tower, new THREE.BoxGeometry(2 * edge, 2.2, 2.6), concrete, 0, y, 0);
    }
    return 0x2f3238;
  },

  // Cable-stayed bridge: an H-shaped concrete pylon at a third and two thirds of the deck, each with fans of straight stays.
  stay(track, { from, to, floor }, rail, beams, lights) {
    const count = to - from, reach = Math.round(count * 0.27), peak = 46, edge = track.halfWidth + BARRIER_GAP + 1.4;
    const concrete = new THREE.MeshStandardMaterial({ color: 0xc4c1b8, map: track.detail, roughness: 0.9 });
    for (const share of [0.3, 0.7]) {
      const k = from + Math.round(count * share), tower = across(track, k % track.count), base = floor - track.pos[k % track.count].y;
      for (const side of [-1, 1]) {
        piece(tower, new THREE.BoxGeometry(2.4, peak + 1.5 - base, 3.6), concrete, side * edge, (peak + 1.5 + base) / 2, 0);
        for (let j = 2; j <= reach; j += 2) for (const way of [-1, 1]) beams.push([rail(k, side, peak - 1 - (1 - j / reach) * peak * 0.4), rail(k + way * j, side, 1), 0.16]);
        lights.push(rail(k, side, peak + 2));
      }
      for (const y of [peak - 2, peak * 0.58, -3]) piece(tower, new THREE.BoxGeometry(2 * edge, 2.2, 2.8), concrete, 0, y, 0);
    }
    return 0xe8ecf0;
  },
};

// Bridges over the rivers: a concrete box girder under the road on piers, with the span's steelwork above it.
function bridges(track) {
  const edge = track.halfWidth + BARRIER_GAP + 0.8, n = track.count, concrete = new THREE.MeshStandardMaterial({ color: 0x8f8c85, map: track.detail, roughness: 0.95, side: THREE.DoubleSide });
  const rail = (i, side, up) => {
    const p = track.pos[i % n], right = track.right[i % n];
    return new THREE.Vector3(p.x + right.x * side * edge, p.y + up, p.z + right.z * side * edge);
  };
  for (const bridge of track.bridges) {
    const { from, to, kind, floor } = bridge, section = [[-1, 0.01], [-1, -1.8], [-0.55, -2.6], [0.55, -2.6], [1, -1.8], [1, 0.01]], piers = [], beams = [], lights = [];
    const girder = new THREE.Mesh(ribbon(to - from, section.length, (i, r, raw, data) => {
      const p = track.pos[i], right = track.right[i], [lat, up] = section[r];
      data.pos.push(p.x + right.x * lat * (edge + 0.4), p.y + up, p.z + right.z * lat * (edge + 0.4));
      data.uv.push((raw * track.step) / 3, r);
    }, from, n), concrete);
    girder.castShadow = girder.receiveShadow = true;
    for (let i = from + 5; i <= to - 5; i += kind === 'cable' || kind === 'stay' ? 400 : 7) {
      const p = track.pos[i], t = track.tan[i];
      piers.push({ x: p.x, y: floor - 2, z: p.z, w: track.halfWidth * 1.1, h: p.y - floor, d: 2.6, turn: Math.atan2(t.x, t.z) });
    }
    const paint = SPANS[kind](track, bridge, rail, beams, lights);
    const steel = new THREE.MeshStandardMaterial({ color: paint, roughness: 0.55, metalness: 0.5 });
    if (track.time.lit && track.def.theme.neon) Object.assign(steel, { emissive: new THREE.Color(BRIDGE_GLOW[kind]), emissiveIntensity: 1.3 });
    track.group.add(girder, struts(beams, steel));
    if (piers.length) track.group.add(instances(blockGeometry(), concrete, piers));
    if (track.time.lit) {
      const geo = new THREE.BufferGeometry().setFromPoints(lights);
      track.group.add(new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTexture(), color: kind === 'cable' ? 0xcfe2ff : 0xffc98a, size: 5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    }
  }
}

// Elevated expressway crossing over the track on concrete piers, with a green direction sign facing the drivers.
function flyover(track, f) {
  const g = across(track, Math.floor(f * track.count)), reach = track.halfWidth + BARRIER_GAP, length = 2 * reach + 520, lit = track.time.lit;
  const concrete = new THREE.MeshStandardMaterial({ color: 0x9a978f, map: track.detail, roughness: 0.95 });
  piece(g, new THREE.BoxGeometry(length, 1.5, 12), concrete, 0, 7.6, 0);
  for (const z of [-5.8, 5.8]) piece(g, new THREE.BoxGeometry(length, 1, 0.4), concrete, 0, 8.8, z);
  for (let x = reach + 2.2; x < length / 2; x += 34) for (const side of [-1, 1]) {
    piece(g, new THREE.BoxGeometry(2, 14, 7), concrete, side * x, 0, 0);
    piece(g, new THREE.BoxGeometry(3.4, 1.2, 11), concrete, side * x, 6.4, 0);
  }
  const board = signMaterial(boardTexture(['SHAHRAH-E-FAISAL  ↑', 'شاہراہ فیصل'], '#0b6b3a', '#fff', 512, 160), lit);
  piece(g, new THREE.PlaneGeometry(9, 2.8).rotateY(Math.PI), board, 0, 8.2, -6.05).castShadow = false;
}

// Steel footbridge over the road, as on Karachi's big roads: truss sides, stairs at both ends and a banner.
function footbridge(track, f, k) {
  const g = across(track, Math.floor(f * track.count)), reach = track.halfWidth + BARRIER_GAP + 1.6, [title, line, background] = ADS[k % ADS.length];
  const steel = new THREE.MeshStandardMaterial({ color: k % 2 ? 0x1f5fa8 : 0xd9a514, roughness: 0.5, metalness: 0.4 }), tread = new THREE.MeshStandardMaterial({ color: 0x55585f, roughness: 0.8 });
  const beams = [], at = (x, y, z) => new THREE.Vector3(x, y, z);
  piece(g, new THREE.BoxGeometry(2 * reach, 0.25, 2.6), tread, 0, 6.1, 0);
  for (const z of [-1.3, 1.3]) {
    for (const y of [6.2, 7.5]) beams.push([at(-reach, y, z), at(reach, y, z), 0.14]);
    for (let x = -reach, lean = 0; x < reach - 0.1; x += reach / 5, lean++) beams.push([at(x, lean % 2 ? 7.5 : 6.2, z), at(x + reach / 5, lean % 2 ? 6.2 : 7.5, z), 0.08]);
  }
  for (const side of [-1, 1]) {
    for (const z of [-1.3, 1.3]) beams.push([at(side * reach, -3, z), at(side * reach, 7.5, z), 0.3]);
    const stairs = piece(g, new THREE.BoxGeometry(12.6, 0.3, 2.2), tread, side * (reach + 6.1), 3.05, 0);
    stairs.rotation.z = side * -0.5;
    for (const z of [-1.1, 1.1]) beams.push([at(side * reach, 7.2, z), at(side * (reach + 11.4), 1, z), 0.08]);
  }
  g.add(struts(beams, steel));
  const banner = signMaterial(boardTexture([title, line], background, '#fff', 512, 96), track.time.lit);
  piece(g, new THREE.PlaneGeometry(2 * reach - 3, 1.25).rotateY(Math.PI), banner, 0, 6.88, -1.42).castShadow = false;
}

// One-off monuments. Each is built from a few lit primitives beside (or across) the road.
const LANDMARKS = {
  // Fairground big wheel on an A-frame, with cabins round the rim; after dark the rim and spokes are lines of light.
  wheel(track, f, side) {
    const g = site(track, f, side, 64), lit = track.time.lit, radius = 30, hub = new THREE.Vector3(0, radius + 5, 0), spokes = [], legs = [], cabins = [];
    const paint = (hex, glow) => (lit ? new THREE.MeshBasicMaterial({ color: new THREE.Color(...glow) }) : new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5, metalness: 0.4 }));
    const rim = paint(0xe8e4da, [2.6, 0.5, 1.7]);
    for (const z of [-1.3, 1.3]) {
      piece(g, new THREE.TorusGeometry(radius, 0.35, 6, 72), rim, 0, hub.y, z);
      for (const x of [-13, 13]) legs.push([new THREE.Vector3(x, -3, z * 3), new THREE.Vector3(0, hub.y, z), 0.9]);
    }
    for (let k = 0; k < 18; k++) {
      const a = (k / 18) * Math.PI * 2, x = Math.cos(a) * radius, y = hub.y + Math.sin(a) * radius;
      spokes.push([hub, new THREE.Vector3(x, y, 0), 0.22]);
      cabins.push({ x, y: y - 3.2, z: 0, w: 2.4, h: 2.6, d: 2.2, tint: new THREE.Color().setHSL(k / 18, 0.7, 0.5) });
    }
    g.add(struts(spokes, paint(0xcfd3da, [0.3, 1.5, 2.2])), struts(legs, new THREE.MeshStandardMaterial({ color: 0xd8dadd, roughness: 0.5, metalness: 0.4 })), instances(blockGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.5 }), cabins));
  },

  // White marble mausoleum: stepped podium, tapered hall with a pointed arch on every side, and a dome.
  mausoleum(track, f) {
    const g = site(track, f, 1, 78), lit = track.time.lit;
    const marble = new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: 0.45, emissive: 0xfff0d0, emissiveIntensity: lit ? 0.4 : 0 });
    const shade = new THREE.MeshStandardMaterial({ color: 0x33291f, roughness: 0.8 });
    piece(g, new THREE.BoxGeometry(70, 4, 70), marble, 0, 0, 0);
    piece(g, new THREE.BoxGeometry(50, 2, 50), marble, 0, 3, 0);
    piece(g, new THREE.CylinderGeometry(16, 20, 27, 4).rotateY(Math.PI / 4), marble, 0, 17.5, 0);
    for (let k = 0; k < 4; k++) piece(g, archGeometry(10, 17, 1.4).translate(0, 0, 12.6).rotateY((k * Math.PI) / 2), shade, 0, 4, 0);
    piece(g, new THREE.CylinderGeometry(13.6, 13.6, 2, 32), marble, 0, 32, 0);
    piece(g, new THREE.SphereGeometry(13, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), marble, 0, 33, 0);
  },

  // Sandstone clock tower with a face on each side and a pointed roof.
  clock(track, f) {
    const g = site(track, f, 1, 22), stone = new THREE.MeshStandardMaterial({ color: 0xb89466, map: track.detail, roughness: 0.9 });
    const face = new THREE.MeshBasicMaterial({ map: clockTexture(), fog: !track.time.lit });
    piece(g, new THREE.BoxGeometry(9, 7, 9), stone, 0, 2.5, 0);
    piece(g, new THREE.BoxGeometry(6, 24, 6), stone, 0, 18, 0);
    piece(g, new THREE.BoxGeometry(7, 6.5, 7), stone, 0, 33.2, 0);
    for (let k = 0; k < 4; k++) piece(g, new THREE.CircleGeometry(2.6, 28).translate(0, 0, 3.56).rotateY((k * Math.PI) / 2), face, 0, 33.2, 0).castShadow = false;
    piece(g, new THREE.ConeGeometry(5.2, 10, 4).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ color: 0x5c3a2a, roughness: 0.7 }), 0, 41.4, 0);
  },

  // Whitewashed mosque with a green dome and two minarets.
  mosque(track, f) {
    const g = site(track, f, -1, 46), lit = track.time.lit;
    const white = new THREE.MeshStandardMaterial({ color: 0xf3f1ea, roughness: 0.6, emissive: 0xfff0d0, emissiveIntensity: lit ? 0.35 : 0 });
    const green = new THREE.MeshStandardMaterial({ color: 0x1f7a4d, roughness: 0.4, metalness: 0.2 }), shade = new THREE.MeshStandardMaterial({ color: 0x2b2620, roughness: 0.8 });
    piece(g, new THREE.BoxGeometry(40, 12, 30), white, 0, -4, 0);
    piece(g, new THREE.BoxGeometry(30, 9, 20), white, 0, 6.5, 0);
    for (let k = -2; k <= 2; k++) piece(g, archGeometry(3.4, 6.5, 0.5), shade, k * 5.4, 2, 9.8);
    piece(g, new THREE.CylinderGeometry(6.4, 6.4, 2, 24), white, 0, 12, 0);
    piece(g, new THREE.SphereGeometry(6, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1), green, 0, 13, 0);
    for (const x of [-17, 17]) {
      piece(g, new THREE.CylinderGeometry(1.1, 1.4, 28, 12), white, x, 16, 9);
      piece(g, new THREE.CylinderGeometry(2, 2, 0.6, 12), white, x, 23, 9);
      piece(g, new THREE.ConeGeometry(1.5, 5, 12), green, x, 32.5, 9);
    }
  },

  // Stone gateway over the road: two battlemented towers joined by a bridge, in the style of the Khyber gate.
  gate(track, f) {
    const g = across(track, Math.floor(f * track.count)), stone = new THREE.MeshStandardMaterial({ color: 0xb59a6e, map: track.detail, roughness: 0.95 });
    const offset = track.halfWidth + BARRIER_GAP + 4.6, span = 2 * offset - 8;
    for (const side of [-1, 1]) {
      piece(g, new THREE.BoxGeometry(8, 16, 8), stone, side * offset, 7, 0);
      piece(g, new THREE.BoxGeometry(5.4, 4, 5.4), stone, side * offset, 17, 0);
      for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) piece(g, new THREE.BoxGeometry(1.6, 1.5, 1.6), stone, side * offset + x * 3.2, 15.7, z * 3.2);
    }
    piece(g, new THREE.BoxGeometry(span, 4.5, 5), stone, 0, 11.2, 0);
    for (let k = 0; k < 7; k++) piece(g, new THREE.BoxGeometry(span / 13, 1.2, 1), stone, (k - 3) * (span / 6.5), 14, -2);
    const plaque = signMaterial(boardTexture(['BAB-E-KHYBER', 'باب خیبر'], '#e9e1cf', '#3a2a18', 512, 128), track.time.lit);
    piece(g, new THREE.PlaneGeometry(span * 0.6, 2.6).rotateY(Math.PI), plaque, 0, 11.2, -2.56);
  },

  // Hill fort: a walled square with round corner towers above the road.
  fort(track, f) {
    const g = site(track, f, -1, 95), stone = new THREE.MeshStandardMaterial({ color: 0xa88c62, map: track.detail, roughness: 0.95 });
    piece(g, new THREE.BoxGeometry(56, 40, 56), stone, 0, -8, 0);
    piece(g, new THREE.BoxGeometry(18, 46, 8), stone, 0, -6, 26);
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) piece(g, new THREE.CylinderGeometry(6.5, 7.5, 48, 12), stone, x * 28, -6, z * 28);
  },
};

// Everything that stands beside the road: plants, rocks, buildings, lamps, signs, people and landmarks.
export function buildScenery(track) {
  const { theme } = track.def, rng = seeded(track.def.radius), n = track.count;
  // A random spot beside the road, never in the river under a bridge.
  const pick = (maxOff, side = rng() < 0.5 ? -1 : 1) => {
    let i = Math.floor(rng() * n);
    while (track.gorge[i]) i = Math.floor(rng() * n);
    return track.spot(i, side, 6 + rng() ** 1.5 * maxOff);
  };
  plants(track, rng, pick);
  if (theme.rocks) {
    const rocks = [];
    for (let k = 0; k < theme.rocks; k++) rocks.push({ ...pick(150), s: 0.6 + rng() ** 2 * 5, turn: rng() * 6 });
    const stone = new THREE.MeshStandardMaterial({ color: new THREE.Color(theme.far).lerp(SNOW, (track.weather.white ?? 0) * 0.6), map: track.detail, roughness: 1 });
    track.group.add(instances(roughen(new THREE.IcosahedronGeometry(1, 2), 0.5, 3), stone, rocks));
  }
  if (theme.buildings) city(track, rng);
  if (theme.towers) skyline(track, rng);
  if (theme.houses) houses(track, rng);
  if (theme.lamps) lamps(track);
  if (theme.peaks) peaks(track, rng);
  if (theme.bazaars) bazaars(track);
  if (track.tunnel[1] > track.tunnel[0]) tunnel(track);
  bridges(track);
  for (const f of theme.flyovers ?? []) flyover(track, f);
  (theme.footbridges ?? []).forEach((f, k) => footbridge(track, f, k));
  signs(track, rng);
  for (const [kind, f, side] of theme.landmarks ?? []) LANDMARKS[kind](track, f, side);
}
