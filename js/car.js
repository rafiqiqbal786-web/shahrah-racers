import * as THREE from '../lib/three.module.min.js';
import { modelOf } from './models.js';
import { COLORS, FINISHES, RIMS, RIM_COLORS, CALIPER_COLORS, GLOW_COLORS, LAMP_COLORS, TINTS, NITRO_FLAMES, PLATE_STYLES, factoryBuild } from './data.js';
import { wrapTexture, WRAP_TILE } from './wraps.js';

// Material slots of the lofted body panels.
const PAINT = 0, GLASS = 1, SECOND = 2, CARBON = 3, WELL = 4;
const SHAPE = { belt: 0.9, ride: 0.17, wheel: 0.35, tail: 0, haunch: 0.02, bow: 0.2, mid: false, ev: false };
const TYRE_WIDTH = 0.26, RIDE_DROP = 0.028;
// Gap between a tyre and its wheel arch, and the sharpest fold (as a cosine) that still shades as a smooth curve.
const ARCH_GAP = 0.055, SMOOTH = Math.cos(0.56);
const matrix = new THREE.Matrix4(), spot = new THREE.Vector3(), turn = new THREE.Quaternion(), euler = new THREE.Euler(), ONE = new THREE.Vector3(1, 1, 1);

function canvasTexture(width, height, draw, repeat) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  return texture;
}

const carbonWeave = canvasTexture(16, 16, (g) => {
  g.fillStyle = '#101113';
  g.fillRect(0, 0, 16, 16);
  g.fillStyle = '#2a2c31';
  g.fillRect(0, 0, 8, 8);
  g.fillRect(8, 8, 8, 8);
}, [10, 10]);
const meshWeave = canvasTexture(32, 32, (g) => {
  g.fillStyle = '#050506';
  g.fillRect(0, 0, 32, 32);
  g.strokeStyle = '#6d7178';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 16); g.lineTo(16, 0); g.lineTo(32, 16); g.lineTo(16, 32); g.closePath();
  g.stroke();
}, [9, 4]);
const slats = canvasTexture(32, 8, (g) => {
  const shine = g.createLinearGradient(0, 0, 32, 0);
  shine.addColorStop(0, '#0a0a0b');
  shine.addColorStop(0.35, '#f4f6f8');
  shine.addColorStop(0.7, '#9da2a9');
  shine.addColorStop(1, '#0a0a0b');
  g.fillStyle = shine;
  g.fillRect(0, 0, 32, 8);
}, [11, 1]);
const glowSpot = canvasTexture(64, 64, (g) => {
  const fade = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  fade.addColorStop(0, 'rgba(255,255,255,0.9)');
  fade.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = fade;
  g.fillRect(0, 0, 64, 64);
});
const shadowSpot = canvasTexture(64, 128, (g) => {
  g.filter = 'blur(7px)';
  g.fillStyle = 'rgba(0,0,0,0.85)';
  g.beginPath();
  g.roundRect(11, 12, 42, 104, 12);
  g.fill();
});
const tyreLetters = canvasTexture(256, 256, (g) => {
  g.translate(128, 128);
  g.fillStyle = '#e9e9e6';
  g.font = 'bold 26px sans-serif';
  g.textAlign = 'center';
  [...'SHAHRAH RACING ★ SHAHRAH RACING ★ '].forEach((letter, k, all) => {
    g.save();
    g.rotate((k / all.length) * Math.PI * 2);
    g.fillText(letter, 0, -100);
    g.restore();
  });
});

const tyreTread = canvasTexture(32, 64, (g) => {
  g.fillStyle = '#19191a';
  g.fillRect(0, 0, 32, 64);
  g.fillStyle = '#2b2b2d';
  g.fillRect(0, 14, 32, 2);
  g.fillRect(0, 48, 32, 2);
  g.strokeStyle = '#040404';
  g.lineWidth = 3;
  for (const x of [0, 16, 32]) {
    g.beginPath();
    g.moveTo(x - 6, 26); g.lineTo(x + 2, 32); g.lineTo(x - 6, 38);
    g.stroke();
  }
  g.fillStyle = '#040404';
  g.fillRect(0, 31, 32, 2);
}, [30, 1]);
// The game's own badge: a gold ring round a rising chevron and a star.
const emblemArt = canvasTexture(64, 64, (g) => {
  g.fillStyle = '#0c0d10';
  g.beginPath();
  g.arc(32, 32, 31, 0, 7);
  g.fill();
  g.strokeStyle = g.fillStyle = '#e2b53a';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(32, 32, 28, 0, 7);
  g.stroke();
  g.lineWidth = 6;
  g.lineJoin = 'miter';
  for (const y of [44, 32]) {
    g.beginPath();
    g.moveTo(14, y + 6); g.lineTo(32, y - 8); g.lineTo(50, y + 6);
    g.stroke();
  }
  g.beginPath();
  g.arc(32, 14, 4, 0, 7);
  g.fill();
});
const glassCracks = canvasTexture(256, 256, (g) => {
  g.fillStyle = '#000';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#fff';
  for (const [cx, cy] of [[70, 90], [190, 170]]) for (let k = 0; k < 13; k++) {
    let x = cx, y = cy, a = (k / 13) * Math.PI * 2;
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(x, y);
    for (let step = 0; step < 7; step++) {
      a += Math.sin(k * 7 + step * 3) * 0.5;
      x += Math.cos(a) * 16;
      y += Math.sin(a) * 16;
      g.lineTo(x, y);
    }
    g.stroke();
  }
}, [1.6, 1.6]);
const dialArt = canvasTexture(256, 64, (g) => {
  g.fillStyle = '#05060a';
  g.fillRect(0, 0, 256, 64);
  for (const [x, hue] of [[66, '#ff6a3c'], [190, '#37c8ff']]) {
    g.strokeStyle = '#d9d4c7';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, 36, 24, Math.PI * 0.8, Math.PI * 2.2);
    g.stroke();
    g.strokeStyle = hue;
    g.beginPath();
    g.moveTo(x, 36); g.lineTo(x + 14, 18);
    g.stroke();
  }
});
const screenArt = canvasTexture(128, 80, (g) => {
  g.fillStyle = '#0a1622';
  g.fillRect(0, 0, 128, 80);
  g.strokeStyle = '#2f7fb8';
  g.lineWidth = 2;
  for (const y of [18, 40, 62]) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y - 14, 80, y + 14, 128, y - 4); g.stroke(); }
  g.strokeStyle = '#f2b705';
  g.lineWidth = 4;
  g.beginPath(); g.moveTo(20, 80); g.bezierCurveTo(40, 40, 90, 50, 104, 0); g.stroke();
});

const trim = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.6 });
const carbon = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: carbonWeave, roughness: 0.35, metalness: 0.4, clearcoat: 1 });
// Flat decals sit a hair in front of the panel behind them; the depth offset stops them flickering at a distance.
const DECAL = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
const mesh = new THREE.MeshStandardMaterial({ map: meshWeave, roughness: 0.4, metalness: 0.7, ...DECAL });
const chromeSlats = new THREE.MeshStandardMaterial({ map: slats, roughness: 0.15, metalness: 1, ...DECAL });
const chrome = new THREE.MeshStandardMaterial({ color: 0xd5d9de, roughness: 0.12, metalness: 1 });
const rubber = new THREE.MeshStandardMaterial({ map: tyreTread, roughness: 0.9 });
const seam = new THREE.MeshStandardMaterial({ color: 0x08090a, roughness: 0.7, ...DECAL });
const emblem = new THREE.MeshStandardMaterial({ map: emblemArt, roughness: 0.25, metalness: 0.6, transparent: true, ...DECAL });
const reflector = new THREE.MeshStandardMaterial({ color: 0xb01218, roughness: 0.25, metalness: 0.3, ...DECAL });
const reverse = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, emissive: 0xffffff, emissiveIntensity: 0.25, roughness: 0.2, ...DECAL });
const dials = new THREE.MeshBasicMaterial({ map: dialArt });
const display = new THREE.MeshBasicMaterial({ map: screenArt });
const steel = new THREE.MeshStandardMaterial({ color: 0x8a8e94, roughness: 0.35, metalness: 0.9 });
const alloy = new THREE.MeshStandardMaterial({ color: 0xb9bdc4, roughness: 0.25, metalness: 0.9 });
const indicator = new THREE.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0xff7a00, emissiveIntensity: 0.4, roughness: 0.3, ...DECAL });
const lettering = new THREE.MeshBasicMaterial({ map: tyreLetters, transparent: true, side: THREE.DoubleSide, ...DECAL });
const cloth = new THREE.MeshStandardMaterial({ color: 0x1b1c20, roughness: 0.85 });
const helmet = new THREE.MeshStandardMaterial({ color: 0xe9e9e6, roughness: 0.25 });
const contact = new THREE.MeshBasicMaterial({ map: shadowSpot, transparent: true, depthWrite: false, ...DECAL });

function plateTexture(text, [back, ink]) {
  return canvasTexture(128, 40, (g) => {
    g.fillStyle = back;
    g.fillRect(0, 0, 128, 40);
    g.strokeStyle = g.fillStyle = ink;
    g.lineWidth = 3;
    g.strokeRect(2, 2, 124, 36);
    g.font = 'bold 24px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 64, 22, 112);
  });
}

// Chrome lettering of a car's name for its tail.
function nameTexture(text) {
  return canvasTexture(256, 32, (g) => {
    g.font = '600 24px Rajdhani, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#e4e7ec';
    g.fillText(text.toUpperCase().split('').join(' '), 128, 17, 250);
  });
}

// Joins primitive geometries into one, so a whole car needs only one draw call per material.
function merge(geos) {
  const flat = geos.map((geo) => (geo.index ? geo.toNonIndexed() : geo)), out = new THREE.BufferGeometry();
  const total = flat.reduce((sum, geo) => sum + geo.attributes.position.count, 0);
  for (const [name, size] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const data = new Float32Array(total * size);
    let at = 0;
    for (const geo of flat) {
      data.set(geo.attributes[name].array, at);
      at += geo.attributes[name].array.length;
    }
    out.setAttribute(name, new THREE.BufferAttribute(data, size));
  }
  for (const geo of [...geos, ...flat]) geo.dispose();
  return out;
}

// Collects placed parts by material and bakes them into merged meshes.
class Parts {
  bins = new Map();

  add(material, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    geo.applyMatrix4(matrix.compose(spot.set(x, y, z), turn.setFromEuler(euler.set(rx, ry, rz)), ONE));
    if (!this.bins.has(material)) this.bins.set(material, []);
    this.bins.get(material).push(geo);
  }

  slab(material, w, h, d, x, y, z, rx, ry, rz) {
    this.add(material, new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz);
  }

  // Round part with its axis along z (lamps, exhaust tips).
  drum(material, radius, depth, x, y, z) {
    this.add(material, new THREE.CylinderGeometry(radius, radius, depth, 18).rotateX(Math.PI / 2), x, y, z);
  }

  bake(group) {
    for (const [material, geos] of this.bins) group.add(new THREE.Mesh(merge(geos), material));
    return group;
  }
}

// Closed cross-section from a half outline (bottom centre, up the right side, to top centre).
function ring(half, z) {
  const mirror = half.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  return [...half, ...mirror].map(([x, y]) => [x, y, z]);
}

// Gives every corner of every triangle its own normal: the average of the faces that meet there, leaving out any
// that fold away by more than the SMOOTH limit. Curved panels shade smoothly; creases, arch lips and edges stay crisp.
function crease(geo) {
  const flat = geo.toNonIndexed(), at = flat.attributes.position.array, corners = at.length / 3, faces = new Float32Array(corners), sizes = new Float32Array(corners / 3), meeting = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let f = 0; f < corners / 3; f++) {
    a.fromArray(at, f * 9);
    b.fromArray(at, f * 9 + 3).sub(a);
    c.fromArray(at, f * 9 + 6).sub(a);
    b.cross(c).toArray(faces, f * 3);
    sizes[f] = b.length();
  }
  for (let v = 0; v < corners; v++) {
    const key = `${Math.round(at[v * 3] * 500)},${Math.round(at[v * 3 + 1] * 500)},${Math.round(at[v * 3 + 2] * 500)}`;
    if (!meeting.has(key)) meeting.set(key, []);
    meeting.get(key).push(v);
  }
  const normals = new Float32Array(at.length);
  for (const group of meeting.values()) for (const v of group) {
    const f = Math.floor(v / 3);
    a.fromArray(faces, f * 3);
    c.set(0, 0, 0);
    for (const other of group) {
      const g = Math.floor(other / 3);
      if (b.fromArray(faces, g * 3).dot(a) > SMOOTH * sizes[f] * sizes[g]) c.add(b);
    }
    c.normalize().toArray(normals, v * 3);
  }
  flat.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geo.dispose();
  return flat;
}

// Doubles the points of a closed section, rounding it: each new point lies on the smooth curve through its four neighbours.
function refine(ring) {
  const n = ring.length;
  return ring.flatMap((b, k) => {
    const a = ring[(k + n - 1) % n], c = ring[(k + 1) % n], d = ring[(k + 2) % n];
    return [b, b.map((value, axis) => (9 * (value + c[axis]) - a[axis] - d[axis]) / 16)];
  });
}

// Skins a surface over a row of cross-sections. slotOf(band, segment) picks the material slot, counting segments of the
// sections as given. fine: the sections are rounded with twice the points first (player and rival cars; traffic goes without).
function loft(sections, slotOf, fine) {
  const rings = fine ? sections.map(refine) : sections, step = fine ? 2 : 1, count = rings[0].length, top = count / 2, buckets = [[], [], [], [], []], uv = [];
  // Wrap coordinates in metres: along the car, and round the section away from the top centre line (mirrored left and right).
  for (const ring of rings) {
    const run = [0];
    for (let k = 1; k < count; k++) run.push(run[k - 1] + Math.hypot(ring[k][0] - ring[k - 1][0], ring[k][1] - ring[k - 1][1]));
    for (let k = 0; k < count; k++) uv.push(ring[k][2] / WRAP_TILE, Math.abs(run[k] - run[top]) / WRAP_TILE);
  }
  for (let s = 0; s < rings.length - 1; s++) for (let k = 0; k < count; k++) {
    const a = s * count + k, b = s * count + ((k + 1) % count), c = a + count, d = b + count;
    buckets[slotOf(s, Math.floor(k / step))].push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(rings.flat(2), 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(buckets.flat());
  let start = 0;
  buckets.forEach((bucket, slot) => {
    geo.addGroup(start, bucket.length, slot);
    start += bucket.length;
  });
  return crease(geo);
}

// Lower body section: flat floor, sharp sill, a door hollowed under a shoulder line, crowned top. 20 segments around.
// arch: height of the wheel arch at this section (0 away from the wheels). There the floor and sill lift to the
// arch and the wing above swells to clear the tyre.
function bodyRing(z, w, bottom, top, crown, arch) {
  const h = top - bottom, half = [
    [0, bottom], [w * 0.62, bottom], [w * 0.9, bottom + 0.012], [w * 0.975, bottom + 0.09], [w * 0.968, bottom + h * 0.36], [w, bottom + h * 0.62],
    [w * 0.965, top - 0.085], [w * 0.93, top - 0.03], [w * 0.8, top + crown * 0.45], [w * 0.42, top + crown * 0.9], [0, top + crown],
  ];
  if (arch > bottom) {
    for (const k of [1, 2, 3]) half[k][1] = arch;
    [0.012, 0.03, 0.05, 0.068, 0.074].forEach((clear, k) => { half[k + 4][1] = Math.max(half[k + 4][1], arch + clear); });
  }
  return ring(half, z);
}

// Cabin section: glass sides leaning in to the roof rail, then the roof skin. 10 segments around.
function cabinRing(z, y, base, roof, h) {
  return ring([[0, y], [base, y], [base + (roof - base) * 0.88, y + h * 0.86], [roof * 0.9, y + h * 0.97], [roof * 0.5, y + h * 0.995], [0, y + h]], z);
}

export function box(material, w, h, d, x, y, z) {
  const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  part.position.set(x, y, z);
  return part;
}

// Spinning wheel with its axle along x: low-profile tyre, barrel, brake disc and a spoked rim.
export function wheel(radius = 0.33, rim = RIMS[0], rimMaterial = alloy, letters = false) {
  const inner = radius * 0.7, half = TYRE_WIDTH / 2, parts = new Parts();
  const profile = [[inner, -half], [radius - 0.035, -half], [radius, -half + 0.045], [radius, half - 0.045], [radius - 0.035, half], [inner, half]];
  parts.add(rubber, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 28).rotateZ(Math.PI / 2));
  parts.add(trim, new THREE.CylinderGeometry(inner, inner, TYRE_WIDTH * 0.8, 24, 1, true).rotateZ(Math.PI / 2));
  parts.add(steel, new THREE.CylinderGeometry(inner * 0.8, inner * 0.8, 0.03, 24).rotateZ(Math.PI / 2));
  parts.add(trim, new THREE.CylinderGeometry(inner * 0.36, inner * 0.36, 0.06, 16).rotateZ(Math.PI / 2));
  parts.add(rimMaterial, new THREE.CylinderGeometry(0.06, 0.06, TYRE_WIDTH, 12).rotateZ(Math.PI / 2));
  parts.add(chrome, new THREE.CylinderGeometry(0.032, 0.032, TYRE_WIDTH + 0.016, 12).rotateZ(Math.PI / 2));
  for (let k = 0; k < 5; k++) parts.add(chrome, new THREE.CylinderGeometry(0.011, 0.011, TYRE_WIDTH + 0.008, 6).rotateZ(Math.PI / 2), 0, Math.cos(k * 1.2566) * 0.085, Math.sin(k * 1.2566) * 0.085);
  for (const x of [-half * 0.97, half * 0.97]) parts.add(rimMaterial, new THREE.TorusGeometry(inner, 0.014, 6, 28).rotateY(Math.PI / 2), x);
  if (rim.dish) parts.add(rimMaterial, new THREE.CylinderGeometry(inner * 0.97, inner * 0.97, TYRE_WIDTH * 0.5, 24).rotateZ(Math.PI / 2));
  const spokeMaterial = rim.dish ? trim : rimMaterial;
  for (let k = 0; k < rim.spokes; k++) for (const lean of rim.twin ? [-0.11, 0.11] : [0]) {
    parts.add(spokeMaterial, new THREE.BoxGeometry(TYRE_WIDTH * 0.97, inner, rim.width).translate(0, inner / 2, 0), 0, 0, 0, (k / rim.spokes) * Math.PI * 2 + lean);
  }
  if (letters) for (const x of [-half - 0.002, half + 0.002]) parts.add(lettering, new THREE.RingGeometry(inner, radius, 32).rotateY(Math.PI / 2), x);
  return parts.bake(new THREE.Group());
}

// wrap: index into WRAPS (0 = plain paint). A wrap is a picture in the paint and second colours laid over the whole body.
function paintMaterial(colorIndex, finishIndex, wrap = 0, secondIndex = 0) {
  const { name, ...finish } = FINISHES[finishIndex], color = new THREE.Color(COLORS[colorIndex].hex);
  if (name === 'Chrome') color.lerp(new THREE.Color(0xffffff), 0.7);
  if (!wrap) return new THREE.MeshPhysicalMaterial({ color, clearcoatRoughness: 0.06, ...finish });
  return new THREE.MeshPhysicalMaterial({ map: wrapTexture(wrap, `#${color.getHexString()}`, `#${COLORS[secondIndex].hex.toString(16).padStart(6, '0')}`), clearcoatRoughness: 0.06, ...finish });
}

// Material of a lamp's glow in the dark, for sprites.
export const lampGlow = (color) => new THREE.SpriteMaterial({ map: glowSpot, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });

// Soft dark patch on the road under a vehicle of the given width and length.
export function contactShadow(width, length) {
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.5, length * 1.22).rotateX(-Math.PI / 2), contact);
  shadow.position.y = 0.03;
  return shadow;
}

// Returns a car facing +z with its wheels on y = 0. build: see DEFAULT_BUILD in data.js (defaults to the factory look). fine: false builds a lighter body for traffic.
// userData: wheels (spin on x), steer (front pivots, turn on y), shell (the body, which rolls and pitches on the
// wheels), shadow (contact shadow), beams (lamp glows, off until switched on: head left, tail left, head right, tail
// right), tailGlow, head and tail (lamp materials, [left, right]), radius, eye (bonnet camera position), seat (the
// driver's eyes), helm (steering wheel, turns on z), cockpit (fittings for the cockpit camera), flames (nitro flame
// meshes), paint, glass and body (for damage), len and wid in metres.
export function buildCar(def, build = factoryBuild(def), fine = true) {
  const shape = { ...SHAPE, ...def.shape }, { L, W, H, hood, deck, rakeF, rakeR, nose, belt, ride, wheel: R, haunch, mid } = shape;
  const half = L / 2, w = W / 2, cowl = half - L * hood, tail = -half + L * deck, rise = H - belt;
  const axleF = half - L * 0.18, axleR = -half + L * 0.19, hoodFront = belt - nose, deckTop = belt + 0.02 + shape.tail;
  const livery = build.livery, stripe = livery === 1 || livery === 3, twoTone = livery === 2 || livery === 3;

  const paint = paintMaterial(build.paint, build.finish, build.wrap, build.second);
  const glass = new THREE.MeshStandardMaterial({ color: TINTS[build.tint].hex, roughness: 0.02, metalness: 0.75, transparent: true, opacity: 0.82, envMapIntensity: 1.5, emissive: 0xffffff, emissiveMap: glassCracks, emissiveIntensity: 0 });
  const lampHex = LAMP_COLORS[build.lamps].hex;
  // One lamp material per side (left, right), so a crash can put a single lamp out.
  const headLamps = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: lampHex, emissiveIntensity: 2.2, roughness: 0.1, ...DECAL }));
  const tailLamps = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0x7a0a0a, emissive: 0xff1010, emissiveIntensity: 0.6, roughness: 0.3, ...DECAL }));
  const rimMaterial = new THREE.MeshStandardMaterial({ color: RIM_COLORS[build.rimColor].hex, roughness: 0.25, metalness: 0.9 });
  const model = def.model && modelOf(def.model, fine);
  if (model) return fromModel(model, build, { paint, glass, head: headLamps, tail: tailLamps, rim: rimMaterial }, lampHex);
  const second = paintMaterial(build.second, build.finish);
  const caliper = new THREE.MeshStandardMaterial({ color: CALIPER_COLORS[build.caliper].hex, roughness: 0.4, metalness: 0.3 });
  const plate = new THREE.MeshBasicMaterial({ map: plateTexture(build.plate || def.plate, PLATE_STYLES[build.plateStyle].inks), ...DECAL });
  const script = new THREE.MeshStandardMaterial({ map: nameTexture(def.name), transparent: true, roughness: 0.2, metalness: 0.9, ...DECAL });

  // Plan width, bonnet/deck height and floor height along the car.
  const widthAt = (z) => w * (1 - 0.1 * (1 - Math.min(1, (half - z) / 1.2)) ** 2 - 0.07 * (1 - Math.min(1, (z + half) / 0.9)) ** 2) + haunch * Math.exp(-(((z - axleR) / 0.55) ** 2)) + (0.012 + haunch * 0.4) * Math.exp(-(((z - axleF) / 0.5) ** 2));
  const topAt = (z) => (z > cowl ? belt - nose * ((z - cowl) / (half - cowl)) ** 1.7 : z > tail ? belt + (0.02 * (cowl - z)) / (cowl - tail) : belt + 0.02 + (shape.tail * (tail - z)) / (tail + half || 1));
  const floorAt = (z) => ride + 0.07 * (1 - Math.min(1, (half - z) / 0.3)) ** 2 + 0.12 * (1 - Math.min(1, (z + half) / 0.35)) ** 2;

  // Sections along the car: packed toward both ends, plus a fan through each wheel arch and a pair at each arch edge.
  const archR = R + ARCH_GAP, drop = build.ride * RIDE_DROP, cuts = [];
  for (let k = 0; k <= 44; k++) cuts.push(half * Math.cos((Math.PI * k) / 44));
  for (const axle of [axleF, axleR]) {
    for (let k = 0; k <= 12; k++) cuts.push(axle + archR * Math.cos((Math.PI * k) / 12));
    cuts.push(axle + archR + 0.006, axle - archR - 0.006);
  }
  const zs = cuts.sort((a, b) => b - a).filter((z, k, all) => k === 0 || all[k - 1] - z > 0.003), rings = [];
  // Seen from above the nose and tail are bowed: past the wheel arches the corners sweep back toward the wheels.
  const noseFrom = axleF + archR + 0.02, tailFrom = axleR - archR - 0.02, nosePlan = widthAt(half) * 0.74, tailPlan = widthAt(-half) * 0.74;
  const bowF = Math.min(shape.bow, 0.55 * (half - noseFrom)), bowR = Math.min(shape.bow * 0.5, 0.4 * (tailFrom + half));
  const bowAt = (x, z) => (z > noseFrom ? -bowF * ((z - noseFrom) / (half - noseFrom)) ** 1.3 * Math.min(1, Math.abs(x) / nosePlan) ** 2
    : z < tailFrom ? bowR * ((tailFrom - z) / (tailFrom + half)) ** 1.3 * Math.min(1, Math.abs(x) / tailPlan) ** 2 : 0);
  // Distance from the middle of the car to its nose (end 1) or tail (end -1) surface at x across, and how far that surface is turned there.
  const endZ = (x, end) => half - (end > 0 ? bowF : bowR) * Math.min(1, Math.abs(x) / (end > 0 ? nosePlan : tailPlan)) ** 2;
  const endTurn = (x, end) => Math.atan((2 * (end > 0 ? bowF : bowR) * x) / (end > 0 ? nosePlan : tailPlan) ** 2);
  // Height of the wheel arch above a point z along the car, or 0 away from the wheels.
  const archAt = (z) => Math.max(...[axleF, axleR].map((axle) => (Math.abs(z - axle) <= archR + 1e-6 ? R + drop + Math.sqrt(Math.max(0, archR ** 2 - (z - axle) ** 2)) : 0)));
  for (const z of zs) {
    const bottom = floorAt(z), top = topAt(z), middle = (bottom + top) / 2;
    const round = Math.sqrt(1 - (1 - Math.min(1, (half - z) / 0.16, (z + half) / 0.14)) ** 2), sx = 0.74 + 0.26 * round, sy = 0.82 + 0.18 * round;
    rings.push(bodyRing(z, widthAt(z), bottom, top, 0.025, archAt(z)).map(([x, y]) => [x * sx, middle + (y - middle) * sy, z + bowAt(x * sx, z)]));
  }
  // Each end is closed by rings shrinking to its centre, which carry the bow across the whole face.
  for (const end of [1, -1]) {
    const last = end > 0 ? rings[0] : rings.at(-1), middle = (last[0][1] + last[10][1]) / 2;
    for (const size of [0.8, 0.55, 0.3, 0.02]) {
      const cap = last.map(([x, y]) => [x * size, middle + (y - middle) * size, end * endZ(x * size, end)]);
      if (end > 0) rings.unshift(cap);
      else rings.push(cap);
      if (end > 0) zs.unshift(half);
      else zs.push(-half);
    }
  }
  const body = new THREE.Mesh(loft(rings, (band, segment) => {
    const z = (zs[band] + zs[band + 1]) / 2, capped = Math.abs(z) > half - 0.2;
    if ((segment < 3 || segment > 16) && archAt(z)) return WELL;
    if (segment >= 8 && segment <= 11 && z > cowl && build.hood === 3 && !capped) return CARBON;
    if (stripe && (segment === 9 || segment === 10) && !capped) return SECOND;
    if (twoTone && ((segment >= 1 && segment <= 4) || (segment >= 15 && segment <= 18))) return SECOND;
    return PAINT;
  }, fine), [paint, glass, second, carbon, trim]);

  // Greenhouse: curved screens rising to the roof, black B-pillar, optional carbon or glass roof.
  const span = cowl - tail, peak = Math.min(1, span / (rise * (rakeF + rakeR))), roofShare = mid ? 0.7 : 0.78;
  const lift = (z) => Math.min(1, Math.max(0, Math.min((cowl - z) / (rise * rakeF), (z - tail) / (rise * rakeR))) / peak);
  const roofFront = cowl - rise * rakeF * peak, roofRear = tail + rise * rakeR * peak, pillar = (roofFront + roofRear) / 2 - 0.1;
  const cabinRings = [], cabinZ = [], bands = 26;
  for (let k = 0; k <= bands; k++) {
    const z = cowl - (span * k) / bands, up = 1 - (1 - lift(z)) ** 1.5, h = Math.max(0.02, rise * up), base = widthAt(z) * 0.93;
    cabinRings.push(cabinRing(z, topAt(z) - 0.03, base, base * (1 - (1 - roofShare) * up), h));
    cabinZ.push(z);
  }
  const roofSlot = [livery === 4 ? SECOND : PAINT, CARBON, GLASS][build.roof];
  const cabin = new THREE.Mesh(loft(cabinRings, (band, segment) => {
    const z = (cabinZ[band] + cabinZ[band + 1]) / 2, front = z > (roofFront + roofRear) / 2;
    const side = segment === 1 || segment === 8, rail = segment === 2 || segment === 7;
    if (segment === 0 || segment === 9) return CARBON;
    if (rail) return PAINT;
    if (lift(z) < 0.93) return side && !front && rakeR < 1.2 ? PAINT : GLASS;
    if (side) return cabinZ[band] >= pillar && pillar > cabinZ[band + 1] ? CARBON : GLASS;
    return stripe && (segment === 4 || segment === 5) && build.roof === 0 ? SECOND : roofSlot;
  }, fine), [paint, glass, second, carbon]);

  // Cabin seen through the glass: dark deck and dashboard, two seats, and the driver at the wheel on the right.
  const parts = new Parts(), seatZ = Math.min(pillar + 0.3, cowl - rise * rakeF - 0.25), seatX = widthAt(seatZ) * 0.4, seatH = rise * 0.5;
  parts.slab(cloth, widthAt(pillar) * 1.66, 0.02, span * 0.9, 0, belt + 0.036, (cowl + tail) / 2);
  parts.slab(cloth, widthAt(cowl) * 1.6, 0.09, 0.34, 0, belt + 0.07, cowl - 0.32);
  for (const side of [-1, 1]) {
    parts.slab(cloth, 0.4, seatH, 0.1, side * seatX, belt + 0.04 + seatH / 2, seatZ - 0.12, -0.2);
    parts.slab(cloth, 0.2, rise * 0.2, 0.08, side * seatX, belt + 0.04 + seatH + rise * 0.1, seatZ - 0.18);
  }
  parts.slab(cloth, 0.34, rise * 0.42, 0.2, -seatX, belt + 0.04 + rise * 0.21, seatZ);
  parts.add(helmet, new THREE.SphereGeometry(Math.min(0.125, rise * 0.24), 14, 10), -seatX, belt + 0.04 + rise * 0.6, seatZ + 0.03);
  // The steering wheel turns with the front wheels; the driver's gloves ride on its rim.
  const { column, helm } = steeringWheel(-seatX, belt + 0.11, seatZ + 0.52);

  // Cockpit fittings, shown only to the cockpit camera: screen pillars, roof lining, door tops, instruments.
  const inside = new Parts(), a = new THREE.Vector3(), b = new THREE.Vector3(), roofHalf = widthAt(roofFront) * 0.93 * roofShare, base = widthAt(cowl) * 0.93;
  for (const side of [-1, 1]) {
    a.set(side * base, topAt(cowl) - 0.03, cowl);
    b.set(side * roofHalf, topAt(roofFront) - 0.03 + rise * 0.96, roofFront);
    const beam = new THREE.BoxGeometry(0.07, 0.07, a.distanceTo(b));
    beam.lookAt(spot.subVectors(b, a));
    inside.add(cloth, beam, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    inside.slab(cloth, 0.06, 0.12, span * 0.62, side * widthAt(pillar) * 0.9, belt + 0.05, pillar + 0.1);
  }
  inside.slab(cloth, roofHalf * 2, 0.02, roofFront - roofRear + 0.1, 0, H - 0.035, (roofFront + roofRear) / 2);
  inside.slab(cloth, roofHalf * 2, 0.05, 0.08, 0, H - 0.05, roofFront - 0.02);
  inside.slab(trim, 0.2, 0.055, 0.02, 0, H - 0.11, roofFront - 0.12);
  instruments(inside, -seatX, belt + 0.13, seatZ + 0.675);
  inside.add(display, new THREE.PlaneGeometry(0.2, 0.12).rotateY(Math.PI), 0, belt + 0.08, cowl - 0.5);
  const cockpit = inside.bake(new THREE.Group()), cabinLight = new THREE.PointLight(0xfff1e0, 0.5, 2.5);
  cabinLight.position.set(0, H - 0.1, seatZ + 0.3);
  cockpit.add(cabinLight);
  cockpit.visible = false;

  const faceMiddle = (hoodFront + floorAt(half)) / 2, faceH = (hoodFront - floorAt(half)) * 0.82, faceBottom = faceMiddle - faceH / 2, wide = build.fenders === 1;
  const rearMiddle = (deckTop + floorAt(-half)) / 2, rearH = (deckTop - floorAt(-half)) * 0.82, rearBottom = rearMiddle - rearH / 2;
  const N = nosePlan, T = tailPlan, sporty = def.class !== 'Luxury' && def.class !== 'SUV';

  // Panel bent to the bow of the nose (end 1) or tail (end -1): x0 to x1 across, y0 to y1 up, `out` metres proud of the body.
  const skin = (material, x0, x1, y0, y1, end = 1, out = 0.005) => {
    const geo = new THREE.PlaneGeometry(1, 1, Math.max(1, Math.ceil((x1 - x0) / 0.1)), 1), at = geo.attributes.position;
    for (let k = 0; k < at.count; k++) {
      const x = (x0 + x1) / 2 + at.getX(k) * (x1 - x0) * end;
      at.setXYZ(k, x, (y0 + y1) / 2 + at.getY(k) * (y1 - y0), end * (endZ(x, end) + out));
    }
    geo.computeVertexNormals();
    parts.add(material, geo);
  };
  // The same panel on both sides of the car, from lo to hi out from the centre line. A pair of materials is [left, right].
  const both = (material, lo, hi, y0, y1, end = 1, out = 0.005) => [-1, 1].forEach((side, k) => skin(Array.isArray(material) ? material[k] : material, side > 0 ? lo : -hi, side > 0 ? hi : -lo, y0, y1, end, out));
  // Round lamp or bezel set into an end of the car.
  const disc = (material, radius, depth, x, y, end = 1) => parts.add(material, new THREE.CylinderGeometry(radius, radius, depth, 18).rotateX(Math.PI / 2), x, y, end * endZ(x, end), 0, end * endTurn(x, end));
  // Flat blade under an end of the car whose leading edge follows the bow: half-width, height, thickness, how far it juts out and how deep it is.
  const shelf = (material, reach, y, thick, lip, depth, end = 1) => {
    const geo = new THREE.BoxGeometry(1, thick, 1, 12, 1, 1), at = geo.attributes.position;
    for (let k = 0; k < at.count; k++) {
      const x = at.getX(k) * 2 * reach;
      at.setXYZ(k, x, y + at.getY(k), end * (endZ(x, end) + lip - (0.5 - at.getZ(k) * end) * depth));
    }
    parts.add(material, geo);
  };

  // Front: grille, intakes, badge, plate.
  const grilleY = faceBottom + faceH * 0.66, lampY = faceBottom + faceH - 0.1, low = (share) => faceBottom + faceH * share;
  if (shape.grille === 'tall') {
    skin(chrome, -N * 0.42, N * 0.42, low(0.24), low(1.02), 1, 0.012);
    skin(chromeSlats, -N * 0.37, N * 0.37, low(0.28), low(0.97), 1, 0.02);
    parts.slab(chrome, 0.03, 0.07, 0.03, 0, hoodFront + 0.09, half - 0.03);
  } else if (shape.grille === 'oval') {
    skin(chrome, -N * 0.66, N * 0.66, grilleY - faceH * 0.22, grilleY + faceH * 0.22, 1, 0.006);
    skin(mesh, -N * 0.62, N * 0.62, grilleY - faceH * 0.19, grilleY + faceH * 0.19, 1, 0.012);
  } else if (shape.grille === 'twin') {
    both(chrome, N * 0.03, N * 0.58, grilleY - faceH * 0.18, grilleY + faceH * 0.18, 1, 0.006);
    both(mesh, N * 0.06, N * 0.55, grilleY - faceH * 0.15, grilleY + faceH * 0.15, 1, 0.012);
  } else if (shape.grille === 'bar') {
    skin(mesh, -N * 0.82, N * 0.82, grilleY - faceH * 0.13, grilleY + faceH * 0.13, 1, 0.006);
    skin(chrome, -N * 0.82, N * 0.82, grilleY + faceH * 0.13, grilleY + faceH * 0.13 + 0.014, 1, 0.01);
  } else if (shape.grille === 'slim') {
    skin(trim, -N * 0.62, N * 0.62, grilleY - 0.02, grilleY + 0.02);
  }
  skin(mesh, -N * 0.46, N * 0.46, low(0.05), low(0.33));
  parts.add(plate, new THREE.PlaneGeometry(0.44, 0.13), 0, low(0.2), half + 0.012);
  parts.add(plate, new THREE.PlaneGeometry(0.44, 0.13), 0, rearBottom + rearH * 0.45, -half - 0.014, 0, Math.PI);
  if (shape.grille !== 'tall') parts.add(emblem, new THREE.CircleGeometry(0.05, 20), 0, low(0.93), half + 0.012);
  if (sporty) {
    both(mesh, N * 0.56, N * 0.94, low(0.06), low(0.36));
    both(headLamps, N * 0.58, N * 0.92, low(0.385), low(0.385) + 0.014, 1, 0.008);
  } else {
    [-1, 1].forEach((side, k) => {
      disc(chrome, 0.056, 0.03, side * N * 0.76, low(0.2));
      disc(headLamps[k], 0.043, 0.04, side * N * 0.76, low(0.2));
    });
  }

  // Headlamps.
  if (shape.lamps === 'slit' && !mid) {
    both(trim, N * 0.42, N * 0.99, lampY - 0.035, lampY + 0.085);
    both(headLamps, N * 0.46, N * 0.97, lampY + 0.03, lampY + 0.07, 1, 0.009);
    both(headLamps, N * 0.5, N * 0.74, lampY - 0.02, lampY + 0.012, 1, 0.009);
  } else if (shape.lamps === 'box') {
    both(chrome, N * 0.5, N * 0.99, lampY - 0.05, lampY + 0.09);
    both(headLamps, N * 0.53, N * 0.96, lampY - 0.035, lampY + 0.075, 1, 0.009);
  } else if (shape.lamps !== 'slit') {
    for (const [x, size] of shape.lamps === 'quad' ? [[0.76, 0.085], [0.4, 0.065]] : [[0.72, 0.09]]) [-1, 1].forEach((side, k) => {
      disc(chrome, size + 0.014, 0.05, side * N * x, lampY);
      disc(headLamps[k], size, 0.06, side * N * x, lampY);
    });
  }
  both(indicator, N * 0.84, N * 0.99, low(0.44), low(0.44) + 0.03, 1, 0.007);

  // Rear: dark valance, lamp clusters, reversing lamps, reflectors, badge and the car's name.
  const tailY = rearBottom + rearH * 0.74;
  skin(trim, -T * 0.94, T * 0.94, rearBottom + 0.01, rearBottom + rearH * 0.3, -1, 0.004);
  skin(trim, -0.26, 0.26, rearBottom + rearH * 0.45 - 0.085, rearBottom + rearH * 0.45 + 0.085, -1);
  if (shape.rear === 'bar') {
    skin(trim, -T * 0.93, T * 0.93, tailY - 0.05, tailY + 0.05, -1);
    both(tailLamps, T * 0.1, T * 0.9, tailY - 0.018, tailY + 0.018, -1, 0.009);
    both(tailLamps, T * 0.78, T * 0.9, tailY - 0.042, tailY + 0.042, -1, 0.009);
  } else if (shape.rear === 'slit') {
    both(trim, T * 0.28, T * 0.985, tailY - 0.055, tailY + 0.055, -1);
    both(tailLamps, T * 0.32, T * 0.96, tailY - 0.004, tailY + 0.038, -1, 0.009);
    both(tailLamps, T * 0.5, T * 0.96, tailY - 0.04, tailY - 0.02, -1, 0.009);
    both(reverse, T * 0.32, T * 0.46, tailY - 0.04, tailY - 0.02, -1, 0.009);
  } else if (shape.rear === 'box') {
    both(chrome, T * 0.64, T * 0.99, tailY - 0.2, tailY + 0.07, -1);
    both(tailLamps, T * 0.67, T * 0.96, tailY - 0.07, tailY + 0.055, -1, 0.009);
    both(indicator, T * 0.67, T * 0.96, tailY - 0.125, tailY - 0.085, -1, 0.009);
    both(reverse, T * 0.67, T * 0.96, tailY - 0.185, tailY - 0.14, -1, 0.009);
  } else {
    both(trim, T * 0.28, T * 0.985, tailY - 0.092, tailY + 0.092, -1);
    for (const [x, size] of [[0.8, 0.072], [0.47, 0.062]]) [-1, 1].forEach((side, k) => {
      disc(chrome, size + 0.012, 0.03, side * T * x, tailY, -1);
      disc(tailLamps[k], size, 0.04, side * T * x, tailY, -1);
    });
  }
  if (shape.rear !== 'box') both(indicator, T * 0.86, T * 0.98, tailY - 0.09, tailY - 0.066, -1, 0.007);
  both(reflector, T * 0.55, T * 0.82, rearBottom + rearH * 0.19, rearBottom + rearH * 0.19 + 0.026, -1, 0.008);
  parts.add(emblem, new THREE.CircleGeometry(0.05, 20), 0, tailY + (shape.rear === 'bar' ? 0 : 0.02), -half - 0.012, 0, Math.PI);
  parts.add(script, new THREE.PlaneGeometry(0.6, 0.075), 0, rearBottom + rearH * 0.63, -half - 0.01, 0, Math.PI);
  if (!mid) parts.slab(tailLamps[0], 0.36, 0.016, 0.03, 0, H - 0.006, roofRear + 0.01);
  if (sporty && build.rear === 0) for (let k = 0; k < 4; k++) parts.slab(trim, 0.016, rearH * 0.2, 0.12, (k - 1.5) * T * 0.3, rearBottom + rearH * 0.12, -half + 0.03);

  // Windscreen wipers and the bonnet's shut lines.
  for (const x of [-0.3, 0.14]) parts.slab(trim, 0.4, 0.012, 0.02, x, topAt(cowl) + 0.022, cowl - 0.06, 0, 0, 0.06);
  for (const side of [-1, 1]) for (let k = 0; k < 6; k++) {
    const length = (cowl - 0.02 - noseFrom) / 6, z = cowl - 0.02 - (k + 0.5) * length, d = length / 2;
    parts.slab(seam, 0.01, 0.004, length * 1.02, side * 0.6 * widthAt(z), topAt(z) + 0.019, z, -Math.atan((topAt(z + d) - topAt(z - d)) / length), side * Math.atan((0.6 * (widthAt(z + d) - widthAt(z - d))) / length));
  }

  // A door shut line: a thin dark seam that follows the hollow and shoulder of the body side at z along the car.
  const doorSeam = (side, z) => {
    const across = widthAt(z), bottom = floorAt(z), h = topAt(z) - bottom, line = [[0.975, bottom + 0.09], [0.968, bottom + h * 0.36], [1, bottom + h * 0.62], [0.965, bottom + h - 0.085]];
    for (let k = 0; k < 3; k++) {
      const [x0, y0] = line[k], [x1, y1] = line[k + 1], dx = (x1 - x0) * across;
      parts.slab(seam, 0.006, Math.hypot(dx, y1 - y0), 0.012, side * (((x0 + x1) / 2) * across + 0.001), (y0 + y1) / 2, z, 0, 0, -side * Math.atan(dx / (y1 - y0)));
    }
  };

  [-1, 1].forEach((side, k) => {
    if (shape.lamps === 'slit' && mid) {
      // Supercar lamps lie back along the top of the front wings.
      const z = half - 0.42, x = side * widthAt(z) * 0.7, slope = Math.atan((topAt(z - 0.2) - topAt(z + 0.2)) / 0.4);
      parts.slab(trim, W * 0.11, 0.02, 0.44, x, topAt(z) + 0.012, z, slope, side * -0.16);
      parts.slab(headLamps[k], W * 0.06, 0.026, 0.4, x + side * W * 0.025, topAt(z) + 0.014, z, slope, side * -0.16);
      parts.slab(headLamps[k], W * 0.05, 0.03, 0.1, x - side * W * 0.02, topAt(z + 0.1) + 0.012, z + 0.1, slope, side * -0.16);
    }

    // Mirrors, door handles, side vents, door seams, sills.
    const shoulder = widthAt(cowl - 0.3), ventZ = axleF - R - 0.26;
    parts.slab(trim, 0.12, 0.02, 0.05, side * (shoulder * 0.93 + 0.04), belt + 0.03, cowl - 0.3);
    parts.slab(paint, 0.07, 0.085, 0.14, side * (shoulder * 0.93 + 0.12), belt + 0.06, cowl - 0.3);
    if (!mid) for (const z of [pillar + 0.36, pillar - 0.56]) if (z > tail + 0.2) parts.slab(chrome, 0.012, 0.022, 0.13, side * (widthAt(z) * 0.975), belt - 0.11, z);
    if (mid) parts.add(trim, new THREE.PlaneGeometry(0.3, (belt - ride) * 0.26), side * (widthAt(axleR + 0.72) * 0.975 + 0.004), ride + (belt - ride) * 0.42, axleR + 0.72, 0, side * Math.PI / 2);
    else if (sporty) {
      parts.add(mesh, new THREE.PlaneGeometry(0.2, 0.06), side * (widthAt(ventZ) + 0.003), ride + (belt - ride) * 0.62, ventZ, 0, side * Math.PI / 2);
      parts.slab(chrome, 0.008, 0.012, 0.22, side * (widthAt(ventZ) + 0.002), ride + (belt - ride) * 0.62 + 0.036, ventZ);
    }
    for (const z of [cowl - 0.05, pillar, pillar - 0.92]) if (z > axleR + R + 0.12) doorSeam(side, z);
    const sillLength = axleF - axleR - 2 * R - 0.16, sillZ = (axleF + axleR) / 2;
    if (build.skirts === 0) parts.slab(trim, 0.04, 0.05, sillLength, side * (w - 0.01), ride + 0.04, sillZ);
    if (build.skirts === 1) parts.slab(paint, 0.09, 0.1, sillLength, side * (w + 0.005), ride + 0.05, sillZ);
    if (build.skirts === 2) {
      parts.slab(carbon, 0.17, 0.022, sillLength + 0.1, side * (w + 0.03), ride + 0.015, sillZ);
      parts.slab(carbon, 0.02, 0.12, 0.2, side * (w + 0.1), ride + 0.07, sillZ - sillLength / 2);
    }

    // Front canards and splitter end plates.
    if (build.front === 2) {
      for (const y of [0.1, 0.24]) parts.slab(carbon, 0.2, 0.014, 0.26, side * (N + 0.07), faceBottom + y, endZ(N, 1) - 0.1, 0.25, side * 0.5, side * -0.2);
      parts.slab(carbon, 0.016, 0.1, 0.3, side * W * 0.48, ride + 0.02, endZ(N, 1) - 0.05);
    }
    if (build.hood === 1) parts.add(mesh, new THREE.PlaneGeometry(0.16, (half - cowl) * 0.34).rotateX(-Math.PI / 2), side * W * 0.2, topAt(cowl + (half - cowl) * 0.42) + 0.022, cowl + (half - cowl) * 0.42);
  });

  // Body kit: splitter, diffuser, bonnet scoop, spoiler.
  if (build.front === 0) shelf(trim, W * 0.39, ride + 0.07, 0.03, 0.025, 0.14);
  else shelf(carbon, W * (build.front === 1 ? 0.45 : 0.49), ride + 0.035, 0.024, build.front === 1 ? 0.09 : 0.15, build.front === 1 ? 0.3 : 0.42);
  if (build.rear > 0) {
    const fins = build.rear === 1 ? 4 : 7, depth = build.rear === 1 ? 0.3 : 0.44, z = -half + depth / 2 - 0.03;
    parts.slab(carbon, W * 0.64, 0.02, depth, 0, rearBottom + 0.01, z, 0.22);
    for (let k = 0; k < fins; k++) parts.slab(carbon, 0.018, 0.09, depth, (k / (fins - 1) - 0.5) * W * 0.58, rearBottom + 0.045, z, 0.22);
    if (build.rear === 2) parts.slab(tailLamps[0], 0.05, 0.08, 0.03, 0, rearBottom + 0.06, -half - 0.06);
  }
  if (build.hood === 2) {
    const z = cowl + (half - cowl) * 0.4;
    parts.slab(paint, W * 0.26, 0.07, (half - cowl) * 0.5, 0, topAt(z) + 0.04, z, nose / (half - cowl) * 0.8);
    parts.slab(trim, W * 0.22, 0.04, 0.02, 0, topAt(z + (half - cowl) * 0.25) + 0.035, z + (half - cowl) * 0.25);
  }
  if (mid) for (let k = 0; k < 4; k++) parts.slab(trim, W * 0.42, 0.012, 0.09, 0, deckTop + 0.022, tail - 0.12 - k * 0.13, 0.3);
  else parts.slab(trim, 0.03, 0.05, 0.16, 0, H + 0.02, roofRear + 0.25);

  const hatch = deck < 0.04 && rakeR < 1.5, wingY = hatch ? H - 0.04 : deckTop, wingZ = hatch ? roofRear - 0.06 : -half + 0.15;
  if (build.wing === 1) parts.slab(paint, W * 0.84, 0.03, 0.17, 0, wingY + 0.035, wingZ, -0.12);
  if (build.wing === 2) parts.slab(paint, W * 0.86, 0.028, 0.17, 0, wingY + 0.05, wingZ - 0.04, -0.5);
  if (build.wing >= 3) {
    const [height, chord, reach, skin] = [[0.2, 0.22, 0.84, paint], [0.36, 0.34, 1.02, carbon], [Math.max(0.5, H - wingY + 0.02), 0.36, 0.96, paint]][build.wing - 3];
    parts.slab(skin, W * reach, 0.03, chord, 0, wingY + height, wingZ - 0.04, -0.1);
    for (const side of [-1, 1]) {
      parts.slab(build.wing === 4 ? carbon : trim, 0.03, height, 0.1, side * W * 0.27, wingY + height / 2, wingZ);
      if (build.wing >= 4) parts.slab(skin, 0.02, 0.2, chord + 0.06, side * W * reach * 0.5, wingY + height + 0.03, wingZ - 0.04);
    }
    if (build.wing === 5) parts.slab(chrome, W * reach, 0.03, 0.012, 0, wingY + height + 0.028, wingZ - 0.04 - chord / 2);
  }

  // Exhaust tips in bezels through the valance, and the nitro flames that fire from them.
  const tipY = rearBottom + rearH * (build.exhaust === 2 ? 0.27 : 0.14);
  const tips = shape.ev ? [] : [[0.26], [0.2, 0.31], [0.045]][build.exhaust].flatMap((x) => [[-x * W, tipY], [x * W, tipY]]);
  for (const [x, y] of tips) {
    const z = -endZ(x, -1);
    parts.drum(chrome, 0.05, 0.16, x, y, z - 0.01);
    parts.drum(trim, 0.04, 0.165, x, y, z - 0.012);
    parts.add(trim, new THREE.TorusGeometry(0.064, 0.013, 6, 16), x, y, z - 0.004);
  }
  const flameMaterial = flameGlow(build);
  const flames = (tips.length ? tips : [[-W * 0.2, ride + 0.2], [W * 0.2, ride + 0.2]]).map(([x, y]) => nitroFlame(flameMaterial, x, y, -half - 0.08));

  const shell = parts.bake(new THREE.Group());
  shell.add(body, cabin, column, cockpit);
  shell.position.y = -build.ride * RIDE_DROP;
  const car = new THREE.Group();
  car.add(shell, ...flames);

  // Wheels with brake calipers, sitting inside the arches, and a painted lip round each arch.
  const wheels = [], steer = [], rim = RIMS[build.rims], spin = wheel(R, rim, rimMaterial, build.tyres === 1), lips = new Parts();
  for (const z of [axleF, axleR]) for (const side of [-1, 1]) {
    const pivot = new THREE.Group(), rolling = spin.clone(), x = widthAt(z) + (wide ? 0.035 : 0);
    pivot.position.set(side * (x - TYRE_WIDTH / 2 - 0.012), R, z);
    pivot.add(rolling, box(caliper, 0.07, R * 0.36, R * 0.5, side * 0.07, R * 0.26, R * 0.42));
    car.add(pivot);
    wheels.push(rolling);
    if (z > 0) steer.push(pivot);
    lips.add(paint, new THREE.TorusGeometry(archR, wide ? 0.05 : 0.018, 8, 24, Math.PI).rotateY(Math.PI / 2), side * (x - (wide ? 0.03 : 0.014)), R + drop, z);
  }
  shell.add(...lips.bake(new THREE.Group()).children);

  car.userData = {
    wheels, steer, shell, head: headLamps, tail: tailLamps, paint, glass, body, helm, cockpit, radius: R, flames, len: L, wid: W, lampHex,
    eye: new THREE.Vector3(0, belt + 0.26, cowl + 0.25), seat: new THREE.Vector3(-seatX, belt + 0.04 + rise * 0.62, seatZ + 0.2),
  };
  return ground(car, build, [w * 0.68, hoodFront - 0.08, endZ(w * 0.68, 1) + 0.05], [w * 0.68, tailY, -endZ(w * 0.68, -1) - 0.05]);
}

// The steering wheel (helm, turns on z) on its raked column at a spot; the driver's gloves ride on its rim.
function steeringWheel(x, y, z) {
  const parts = new Parts(), column = new THREE.Group();
  parts.add(trim, new THREE.TorusGeometry(0.15, 0.017, 8, 24));
  parts.slab(trim, 0.3, 0.035, 0.02, 0, 0, 0);
  parts.slab(trim, 0.035, 0.15, 0.02, 0, -0.075, 0);
  parts.add(emblem, new THREE.CircleGeometry(0.04, 16).rotateY(Math.PI), 0, 0, -0.012);
  for (const side of [-1, 1]) parts.add(cloth, new THREE.SphereGeometry(0.04, 8, 6), side * 0.145, 0.03, -0.01);
  const helm = parts.bake(new THREE.Group());
  column.position.set(x, y, z);
  column.rotation.x = -0.35;
  column.add(helm);
  return { column, helm };
}

// The instrument binnacle with its dials facing the driver at a spot.
function instruments(parts, x, y, z) {
  parts.slab(cloth, 0.4, 0.1, 0.16, x, y, z + 0.085);
  parts.add(dials, new THREE.PlaneGeometry(0.34, 0.085).rotateY(Math.PI), x, y, z);
}

const flameGlow = (build) => new THREE.MeshBasicMaterial({ color: NITRO_FLAMES[build.flame].hex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });

function nitroFlame(material, x, y, z) {
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.1, 10).rotateX(-Math.PI / 2).translate(0, 0, -0.55), material);
  flame.position.set(x, y, z);
  flame.visible = false;
  return flame;
}

// Finishes a car whose userData holds its parts: the soft shadow where it meets the road, the lamp glows the race
// switches on in the dark (head and tail: [x, y, z] of the right-hand lamp), underglow neon, and which parts cast shadows.
function ground(car, build, head, tail) {
  const data = car.userData, shadow = contactShadow(data.wid, data.len), beams = new THREE.Group(), tailGlow = lampGlow(0xff2a1a), headGlow = lampGlow(data.lampHex);
  for (const side of [-1, 1]) for (const [material, size, [x, y, z]] of [[headGlow, 1.1, head], [tailGlow, 0.55, tail]]) {
    const glow = new THREE.Sprite(material);
    glow.position.set(side * x, y, z);
    glow.scale.setScalar(size);
    beams.add(glow);
  }
  beams.visible = false;
  car.add(shadow, beams);
  if (build.glow > 0) {
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(data.wid * 1.9, data.len * 1.25).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowSpot, color: GLOW_COLORS[build.glow].hex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    neon.position.y = 0.04;
    car.add(neon);
  }
  car.traverse((node) => { node.castShadow = node.isMesh && node.material.depthWrite !== false && node.parent !== data.cockpit; });
  Object.assign(data, { shadow, beams, tailGlow });
  return car;
}

// A car from a real 3D model (see models.js), dressed in this build's materials ({ paint, glass, head, tail, rim },
// by part role). It answers to the race exactly like a code-built car; the body-kit options do not apply to it.
function fromModel(model, build, dress, lampHex) {
  const car = new THREE.Group(), shell = new THREE.Group(), wheels = [], steer = [], [seatX, seatY, seatZ] = model.seat;
  let body;
  for (const { role, material, geometry } of model.body) {
    SHARED.add(material).add(geometry);
    // The painted panels are this car's own copy, so a crash can dent them.
    const mesh = new THREE.Mesh(role === 'paint' ? geometry.clone() : geometry, dress[role] ?? material);
    if (role === 'paint') body = mesh;
    shell.add(mesh);
  }
  for (const { centre, parts } of model.wheels) {
    const pivot = new THREE.Group(), rolling = new THREE.Group();
    for (const { role, material, geometry } of parts) {
      SHARED.add(material).add(geometry);
      rolling.add(new THREE.Mesh(geometry, dress[role] ?? material));
    }
    pivot.position.copy(centre);
    pivot.add(rolling);
    car.add(pivot);
    wheels.push(rolling);
    if (centre.z > 0) steer.push(pivot);
  }
  // What the cockpit camera sees: the wheel, the instruments and a screen, lit by a cabin lamp.
  const { column, helm } = steeringWheel(seatX, seatY - 0.22, seatZ + 0.32), inside = new Parts(), cabinLight = new THREE.PointLight(0xfff1e0, 0.5, 2.5);
  instruments(inside, seatX, seatY - 0.2, seatZ + 0.475);
  inside.add(display, new THREE.PlaneGeometry(0.2, 0.12).rotateY(Math.PI), 0, seatY - 0.25, seatZ + 0.5);
  const cockpit = inside.bake(new THREE.Group()), flameMaterial = flameGlow(build);
  cabinLight.position.set(0, seatY + 0.08, seatZ + 0.1);
  cockpit.add(column, cabinLight);
  cockpit.visible = false;
  const flames = [-1, 1].map((side) => nitroFlame(flameMaterial, side * model.wid * 0.2, 0.3, -model.len / 2 - 0.08));
  shell.add(cockpit);
  car.add(shell, ...flames);
  car.userData = {
    wheels, steer, shell, head: dress.head, tail: dress.tail, paint: dress.paint, glass: dress.glass, body, helm, cockpit, radius: model.wheels[0].radius, flames,
    len: model.len, wid: model.wid, lampHex, eye: new THREE.Vector3(...model.eye), seat: new THREE.Vector3(...model.seat),
  };
  const lampAt = (box, z) => [Math.max(box.max.x, -box.min.x) * 0.7, (box.min.y + box.max.y) / 2, z];
  return ground(car, build, lampAt(model.head, model.head.max.z + 0.05), lampAt(model.tail, model.tail.min.z - 0.05));
}

const DENT_REACH = 0.9, MAX_DENTS = 10;

// Pushes the body panels in round a point (x across, z along, in the car's own frame) by up to `depth` metres and
// roughens their shading, leaving a crumpled dent. A car takes MAX_DENTS of them.
export function dent(car, x, z, depth) {
  const data = car.userData, at = data.body.geometry.attributes.position, normal = data.body.geometry.attributes.normal, reach = Math.hypot(x, z);
  if ((data.dents = (data.dents ?? 0) + 1) > MAX_DENTS) return;
  for (let k = 0; k < at.count; k++) {
    const px = at.getX(k), pz = at.getZ(k), near = 1 - Math.hypot(px - x, pz - z) / DENT_REACH;
    if (near <= 0) continue;
    // The same crinkle for every corner that shares this spot, so the panels stay joined.
    const crinkle = Math.abs(Math.sin(px * 91.7 + at.getY(k) * 37.3 + pz * 53.1) * 43758.5) % 1, push = depth * near * near * (0.5 + crinkle);
    at.setXYZ(k, px - (x / reach) * push, at.getY(k) - push * 0.15, pz - (z / reach) * push);
    normal.setXYZ(k, normal.getX(k) + (crinkle - 0.5) * near, normal.getY(k), normal.getZ(k) + (0.5 - crinkle) * near);
  }
  at.needsUpdate = normal.needsUpdate = true;
}

const SHARED = new Set([trim, carbon, mesh, chromeSlats, chrome, rubber, steel, alloy, indicator, lettering, cloth, helmet, contact, seam, emblem, reflector, reverse, dials, display,
  carbonWeave, meshWeave, slats, glowSpot, shadowSpot, tyreLetters, tyreTread, emblemArt, glassCracks, dialArt, screenArt]);

// Translucent single-colour copy of a car: the time-trial ghost.
export function buildGhost(def, build) {
  const car = buildCar(def, build), shade = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.3, depthWrite: false });
  car.traverse((node) => {
    if (!node.isMesh) return;
    const [first, ...rest] = [].concat(node.material);
    node.visible = first.depthWrite && !car.userData.flames.includes(node);
    for (const material of [first, ...rest]) {
      if (SHARED.has(material)) continue;
      if (material.map && !SHARED.has(material.map)) material.map.dispose();
      material.dispose();
    }
    node.material = shade;
    node.castShadow = false;
  });
  return car;
}

// Frees one vehicle's own geometry, materials and textures; shared parts (and the loaded models' parts) stay alive.
export function disposeCar(car) {
  car.traverse((node) => {
    if (!SHARED.has(node.geometry)) node.geometry?.dispose();
    for (const material of [].concat(node.material ?? [])) {
      if (SHARED.has(material)) continue;
      if (material.map && !SHARED.has(material.map)) material.map.dispose();
      material.dispose();
    }
  });
}
