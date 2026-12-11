import * as THREE from '../lib/three.module.min.js';
import { COLORS, FINISHES, RIMS, RIM_COLORS, CALIPER_COLORS, GLOW_COLORS, LAMP_COLORS, TINTS, NITRO_FLAMES, factoryBuild } from './data.js';

// Material slots of the lofted body panels.
const PAINT = 0, GLASS = 1, SECOND = 2, CARBON = 3;
const SHAPE = { belt: 0.9, ride: 0.17, wheel: 0.35, tail: 0, haunch: 0.02, mid: false, ev: false };
const TYRE_WIDTH = 0.26, RIDE_DROP = 0.028;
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

const trim = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.6 });
const carbon = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: carbonWeave, roughness: 0.35, metalness: 0.4, clearcoat: 1 });
const mesh = new THREE.MeshStandardMaterial({ map: meshWeave, roughness: 0.4, metalness: 0.7 });
const chromeSlats = new THREE.MeshStandardMaterial({ map: slats, roughness: 0.15, metalness: 1 });
const chrome = new THREE.MeshStandardMaterial({ color: 0xd5d9de, roughness: 0.12, metalness: 1 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.9 });
const steel = new THREE.MeshStandardMaterial({ color: 0x8a8e94, roughness: 0.35, metalness: 0.9 });
const alloy = new THREE.MeshStandardMaterial({ color: 0xb9bdc4, roughness: 0.25, metalness: 0.9 });
const indicator = new THREE.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0xff7a00, emissiveIntensity: 0.4, roughness: 0.3 });
const lettering = new THREE.MeshBasicMaterial({ map: tyreLetters, transparent: true, side: THREE.DoubleSide });

function plateTexture(text) {
  return canvasTexture(128, 40, (g) => {
    g.fillStyle = '#f1efe6';
    g.fillRect(0, 0, 128, 40);
    g.strokeStyle = g.fillStyle = '#16171a';
    g.lineWidth = 3;
    g.strokeRect(2, 2, 124, 36);
    g.font = 'bold 24px sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 64, 22, 112);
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

// Skins a surface over a row of cross-sections. slotOf(band, segment) picks the material slot.
function loft(rings, slotOf) {
  const count = rings[0].length, buckets = [[], [], [], []];
  for (let s = 0; s < rings.length - 1; s++) for (let k = 0; k < count; k++) {
    const a = s * count + k, b = s * count + ((k + 1) % count), c = a + count, d = b + count;
    buckets[slotOf(s, k)].push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(rings.flat(2), 3));
  geo.setIndex(buckets.flat());
  let start = 0;
  buckets.forEach((bucket, slot) => {
    geo.addGroup(start, bucket.length, slot);
    start += bucket.length;
  });
  geo.computeVertexNormals();
  return geo;
}

// Lower body section: flat floor, rounded sill, widest below the shoulder, crowned top. 20 segments around.
function bodyRing(z, w, bottom, top, crown) {
  const h = top - bottom;
  return ring([
    [0, bottom], [w * 0.6, bottom], [w * 0.86, bottom + 0.015], [w * 0.97, bottom + 0.07], [w, bottom + h * 0.4], [w * 0.995, bottom + h * 0.66],
    [w * 0.965, top - 0.07], [w * 0.89, top - 0.016], [w * 0.6, top + crown * 0.7], [w * 0.3, top + crown * 0.95], [0, top + crown],
  ], z);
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
  parts.add(rimMaterial, new THREE.CylinderGeometry(0.06, 0.06, TYRE_WIDTH, 12).rotateZ(Math.PI / 2));
  for (const x of [-half * 0.97, half * 0.97]) parts.add(rimMaterial, new THREE.TorusGeometry(inner, 0.014, 6, 28).rotateY(Math.PI / 2), x);
  if (rim.dish) parts.add(rimMaterial, new THREE.CylinderGeometry(inner * 0.97, inner * 0.97, TYRE_WIDTH * 0.5, 24).rotateZ(Math.PI / 2));
  const spokeMaterial = rim.dish ? trim : rimMaterial;
  for (let k = 0; k < rim.spokes; k++) for (const lean of rim.twin ? [-0.11, 0.11] : [0]) {
    parts.add(spokeMaterial, new THREE.BoxGeometry(TYRE_WIDTH * 0.97, inner, rim.width).translate(0, inner / 2, 0), 0, 0, 0, (k / rim.spokes) * Math.PI * 2 + lean);
  }
  if (letters) for (const x of [-half - 0.002, half + 0.002]) parts.add(lettering, new THREE.RingGeometry(inner, radius, 32).rotateY(Math.PI / 2), x);
  return parts.bake(new THREE.Group());
}

function paintMaterial(colorIndex, finishIndex) {
  const { name, ...finish } = FINISHES[finishIndex], color = new THREE.Color(COLORS[colorIndex].hex);
  if (name === 'Chrome') color.lerp(new THREE.Color(0xffffff), 0.7);
  return new THREE.MeshPhysicalMaterial({ color, clearcoatRoughness: 0.06, ...finish });
}

// Returns a car facing +z with its wheels on y = 0. build: see DEFAULT_BUILD in data.js (defaults to the factory look).
// userData: wheels (spin on x), steer (front pivots, turn on y), tail (brake light material), radius,
// eye (bonnet camera position), flames (nitro flame meshes), paint (body paint material), len and wid in metres.
export function buildCar(def, build = factoryBuild(def)) {
  const shape = { ...SHAPE, ...def.shape }, { L, W, H, hood, deck, rakeF, rakeR, nose, belt, ride, wheel: R, haunch, mid } = shape;
  const half = L / 2, w = W / 2, cowl = half - L * hood, tail = -half + L * deck, rise = H - belt;
  const axleF = half - L * 0.18, axleR = -half + L * 0.19, hoodFront = belt - nose, deckTop = belt + 0.02 + shape.tail;
  const livery = build.livery, stripe = livery === 1 || livery === 3, twoTone = livery === 2 || livery === 3;

  const paint = paintMaterial(build.paint, build.finish), second = paintMaterial(build.second, build.finish);
  const glass = new THREE.MeshPhysicalMaterial({ color: TINTS[build.tint].hex, roughness: 0.03, metalness: 0.9, clearcoat: 1 });
  const lampHex = LAMP_COLORS[build.lamps].hex;
  const headlamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: lampHex, emissiveIntensity: 2.2, roughness: 0.1 });
  const tailLamp = new THREE.MeshStandardMaterial({ color: 0x7a0a0a, emissive: 0xff1010, emissiveIntensity: 0.6, roughness: 0.3 });
  const rimMaterial = new THREE.MeshStandardMaterial({ color: RIM_COLORS[build.rimColor].hex, roughness: 0.25, metalness: 0.9 });
  const caliper = new THREE.MeshStandardMaterial({ color: CALIPER_COLORS[build.caliper].hex, roughness: 0.4, metalness: 0.3 });
  const plate = new THREE.MeshBasicMaterial({ map: plateTexture(build.plate || def.plate) });

  // Plan width, bonnet/deck height and floor height along the car.
  const widthAt = (z) => w * (1 - 0.1 * (1 - Math.min(1, (half - z) / 1.2)) ** 2 - 0.07 * (1 - Math.min(1, (z + half) / 0.9)) ** 2) + haunch * Math.exp(-(((z - axleR) / 0.55) ** 2));
  const topAt = (z) => (z > cowl ? belt - nose * ((z - cowl) / (half - cowl)) ** 1.7 : z > tail ? belt + (0.02 * (cowl - z)) / (cowl - tail) : belt + 0.02 + (shape.tail * (tail - z)) / (tail + half || 1));
  const floorAt = (z) => ride + 0.07 * (1 - Math.min(1, (half - z) / 0.3)) ** 2 + 0.12 * (1 - Math.min(1, (z + half) / 0.35)) ** 2;

  const stations = 44, rings = [], zs = [];
  for (let k = 0; k <= stations; k++) {
    const z = half * Math.cos((Math.PI * k) / stations), bottom = floorAt(z), top = topAt(z), middle = (bottom + top) / 2;
    const round = Math.sqrt(1 - (1 - Math.min(1, (half - z) / 0.16, (z + half) / 0.14)) ** 2), sx = 0.74 + 0.26 * round, sy = 0.82 + 0.18 * round;
    rings.push(bodyRing(z, widthAt(z), bottom, top, 0.025).map(([x, y]) => [x * sx, middle + (y - middle) * sy, z]));
    zs.push(z);
  }
  for (const [end, at] of [[rings[0], 0], [rings.at(-1), rings.length + 1]]) {
    const middle = (end[0][1] + end[10][1]) / 2;
    rings.splice(at, 0, end.map(([x, y, z]) => [x * 0.02, middle + (y - middle) * 0.02, z]));
  }
  zs.unshift(half);
  zs.push(-half);
  const body = new THREE.Mesh(loft(rings, (band, segment) => {
    const z = (zs[band] + zs[band + 1]) / 2, capped = Math.abs(z) > half - 0.2;
    if (segment >= 8 && segment <= 11 && z > cowl && build.hood === 3 && !capped) return CARBON;
    if (stripe && (segment === 9 || segment === 10) && !capped) return SECOND;
    if (twoTone && ((segment >= 1 && segment <= 4) || (segment >= 15 && segment <= 18))) return SECOND;
    return PAINT;
  }), [paint, glass, second, carbon]);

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
  }), [paint, glass, second, carbon]);

  const parts = new Parts(), faceMiddle = (hoodFront + floorAt(half)) / 2, faceH = (hoodFront - floorAt(half)) * 0.82, faceBottom = faceMiddle - faceH / 2, wide = build.fenders === 1;
  const face = half + 0.004, nosePlan = widthAt(half) * 0.74;

  // Front: grille, intakes, lamps, plate.
  const grilleY = faceBottom + faceH * 0.66;
  if (shape.grille === 'tall') {
    parts.slab(chrome, W * 0.31, faceH * 0.78, 0.07, 0, faceBottom + faceH * 0.63, half - 0.01);
    parts.add(chromeSlats, new THREE.PlaneGeometry(W * 0.27, faceH * 0.68), 0, faceBottom + faceH * 0.62, half + 0.027);
    parts.slab(chrome, 0.03, 0.07, 0.03, 0, hoodFront + 0.09, half - 0.03);
  } else if (shape.grille === 'oval') {
    parts.slab(chrome, W * 0.5, faceH * 0.44, 0.04, 0, grilleY, half - 0.012);
    parts.add(mesh, new THREE.PlaneGeometry(W * 0.47, faceH * 0.38), 0, grilleY, half + 0.01);
  } else if (shape.grille === 'twin') {
    for (const side of [-1, 1]) {
      parts.slab(chrome, W * 0.2, faceH * 0.36, 0.04, side * W * 0.115, grilleY, half - 0.012);
      parts.add(mesh, new THREE.PlaneGeometry(W * 0.18, faceH * 0.31), side * W * 0.115, grilleY, half + 0.01);
    }
  } else if (shape.grille === 'bar') {
    parts.add(mesh, new THREE.PlaneGeometry(W * 0.6, faceH * 0.26), 0, grilleY, face);
  } else if (shape.grille === 'slim') {
    parts.slab(trim, W * 0.5, 0.035, 0.03, 0, grilleY, half - 0.008);
  }
  parts.add(mesh, new THREE.PlaneGeometry(W * 0.44, faceH * 0.24), 0, faceBottom + faceH * 0.2, face);
  parts.add(plate, new THREE.PlaneGeometry(0.44, 0.13), 0, faceBottom + faceH * 0.2, face + 0.004);
  parts.add(plate, new THREE.PlaneGeometry(0.44, 0.13), 0, ride + 0.3, -half - 0.006, 0, Math.PI);
  for (const side of [-1, 1]) {
    const lampY = faceBottom + faceH - 0.1, cornerX = side * nosePlan * 0.97, swing = side * 0.6;
    if (shape.lamps === 'slit' && mid) {
      // Supercar lamps lie back along the top of the front wings.
      const z = half - 0.42, x = side * widthAt(z) * 0.7, slope = -Math.atan((topAt(z - 0.2) - topAt(z + 0.2)) / 0.4);
      parts.slab(trim, W * 0.11, 0.02, 0.44, x, topAt(z) + 0.012, z, slope, side * -0.16);
      parts.slab(headlamp, W * 0.035, 0.024, 0.4, x + side * W * 0.03, topAt(z) + 0.014, z, slope, side * -0.16);
      parts.slab(headlamp, W * 0.05, 0.03, 0.1, x - side * W * 0.02, topAt(z + 0.1) + 0.012, z + 0.1, slope, side * -0.16);
    } else if (shape.lamps === 'slit') {
      parts.slab(trim, W * 0.25, 0.09, 0.05, cornerX, lampY + 0.03, half - 0.07, 0, swing, side * -0.1);
      parts.slab(headlamp, W * 0.22, 0.028, 0.06, cornerX, lampY + 0.05, half - 0.07, 0, swing, side * -0.1);
      parts.slab(headlamp, W * 0.1, 0.02, 0.06, cornerX - side * W * 0.05, lampY + 0.012, half - 0.05, 0, swing, side * -0.1);
    } else if (shape.lamps === 'box') {
      parts.slab(chrome, W * 0.23, 0.13, 0.05, cornerX, lampY + 0.02, half - 0.07, 0, swing);
      parts.slab(headlamp, W * 0.2, 0.1, 0.06, cornerX, lampY + 0.02, half - 0.07, 0, swing);
    } else {
      for (const [x, size] of shape.lamps === 'quad' ? [[0.78, 0.085], [0.42, 0.065]] : [[0.72, 0.09]]) {
        parts.drum(chrome, size + 0.014, 0.05, side * nosePlan * x, lampY, half - 0.012);
        parts.drum(headlamp, size, 0.06, side * nosePlan * x, lampY, half - 0.012);
      }
    }
    parts.slab(indicator, 0.1, 0.03, 0.04, side * nosePlan * 0.98, faceBottom + faceH * 0.42, half - 0.14, 0, side * 0.9);
    if (shape.grille === 'slim' || mid) parts.add(mesh, new THREE.PlaneGeometry(W * 0.17, faceH * 0.3), side * nosePlan * 0.84, faceBottom + faceH * 0.22, half - 0.045, 0, side * 0.45);

    // Rear lamps.
    const rearX = side * widthAt(-half) * 0.74, rearY = deckTop - 0.13, back = -half - 0.004;
    if (shape.rear === 'bar') parts.slab(tailLamp, W * 0.37, 0.04, 0.04, side * W * 0.18, rearY, -half + 0.012);
    else if (shape.rear === 'slit') parts.slab(tailLamp, W * 0.3, 0.065, 0.05, rearX * 0.76, rearY, -half + 0.045, 0, side * -0.4);
    else if (shape.rear === 'box') parts.slab(tailLamp, W * 0.09, 0.26, 0.05, rearX * 0.94, rearY - 0.06, -half + 0.05, 0, side * -0.5);
    else for (const x of [0.86, 0.5]) parts.drum(tailLamp, 0.07, 0.05, rearX * x, rearY, back + 0.01 + (x > 0.6 ? 0.04 : 0));
    parts.slab(indicator, 0.08, 0.03, 0.04, rearX * 1.1, rearY - 0.09, -half + 0.12, 0, side * -0.9);

    // Mirrors, door handles, door seams, sills.
    const shoulder = widthAt(cowl - 0.3);
    parts.slab(trim, 0.12, 0.02, 0.05, side * (shoulder * 0.93 + 0.04), belt + 0.03, cowl - 0.3);
    parts.slab(paint, 0.07, 0.085, 0.14, side * (shoulder * 0.93 + 0.12), belt + 0.06, cowl - 0.3);
    if (!mid) for (const z of [pillar + 0.36, pillar - 0.56]) if (z > tail + 0.2) parts.slab(chrome, 0.012, 0.022, 0.13, side * (widthAt(z) * 0.985), belt - 0.11, z);
    if (mid) parts.add(trim, new THREE.PlaneGeometry(0.3, (belt - ride) * 0.26), side * (widthAt(axleR + 0.72) + 0.004), ride + (belt - ride) * 0.42, axleR + 0.72, 0, side * Math.PI / 2);
    // Door shut lines: thin dark seams down the body side at the front and rear edge of each door.
    for (const z of [cowl - 0.05, pillar, pillar - 0.92]) {
      if (z > axleR + R + 0.12) parts.slab(trim, 0.008, belt - ride - 0.2, 0.012, side * (widthAt(z) * 0.996), (belt + ride) / 2 - 0.01, z);
    }
    const sillLength = axleF - axleR - 2 * R - 0.16, sillZ = (axleF + axleR) / 2;
    if (build.skirts === 0) parts.slab(trim, 0.04, 0.05, sillLength, side * (w - 0.01), ride + 0.04, sillZ);
    if (build.skirts === 1) parts.slab(paint, 0.09, 0.1, sillLength, side * (w + 0.005), ride + 0.05, sillZ);
    if (build.skirts === 2) {
      parts.slab(carbon, 0.17, 0.022, sillLength + 0.1, side * (w + 0.03), ride + 0.015, sillZ);
      parts.slab(carbon, 0.02, 0.12, 0.2, side * (w + 0.1), ride + 0.07, sillZ - sillLength / 2);
    }

    // Front canards and splitter end plates.
    if (build.front === 2) {
      for (const y of [0.1, 0.24]) parts.slab(carbon, 0.2, 0.014, 0.26, side * (nosePlan + 0.07), faceBottom + y, half - 0.24, 0.25, side * 0.5, side * -0.2);
      parts.slab(carbon, 0.016, 0.1, 0.3, side * W * 0.48, ride + 0.02, half - 0.1);
    }
    if (build.hood === 1) parts.add(mesh, new THREE.PlaneGeometry(0.16, (half - cowl) * 0.34).rotateX(-Math.PI / 2), side * W * 0.2, topAt(cowl + (half - cowl) * 0.42) + 0.022, cowl + (half - cowl) * 0.42);
  }
  if (shape.rear !== 'box') parts.slab(trim, W * 0.7, 0.1, 0.02, 0, deckTop - 0.13, -half + 0.002);
  parts.add(mesh, new THREE.PlaneGeometry(W * 0.62, 0.15), 0, ride + 0.2, -half - 0.003, 0, Math.PI);

  // Body kit: splitter, diffuser, bonnet scoop, spoiler.
  if (build.front === 0) parts.slab(trim, W * 0.78, 0.03, 0.14, 0, ride + 0.07, half - 0.05);
  else parts.slab(carbon, W * (build.front === 1 ? 0.9 : 0.98), 0.024, build.front === 1 ? 0.3 : 0.42, 0, ride + 0.035, half - 0.06);
  if (build.rear > 0) {
    const fins = build.rear === 1 ? 4 : 7, depth = build.rear === 1 ? 0.3 : 0.46;
    parts.slab(carbon, W * 0.8, 0.02, depth, 0, ride + 0.1, -half + depth / 2 - 0.08, 0.22);
    for (let k = 0; k < fins; k++) parts.slab(carbon, 0.018, 0.13, depth, (k / (fins - 1) - 0.5) * W * 0.7, ride + 0.07, -half + depth / 2 - 0.08, 0.22);
    if (build.rear === 2) parts.slab(tailLamp, 0.05, 0.09, 0.03, 0, ride + 0.16, -half - 0.1);
  }
  if (build.hood === 2) {
    const z = cowl + (half - cowl) * 0.4;
    parts.slab(paint, W * 0.26, 0.07, (half - cowl) * 0.5, 0, topAt(z) + 0.04, z, -nose / (half - cowl) * 0.8);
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

  // Exhaust tips and the nitro flames that fire from them.
  const tipY = build.exhaust === 2 ? ride + 0.26 : ride + 0.17;
  const tips = shape.ev ? [] : [[0.26], [0.2, 0.31], [0.045]][build.exhaust].flatMap((x) => [[-x * W, tipY], [x * W, tipY]]);
  for (const [x, y] of tips) {
    parts.drum(chrome, 0.05, 0.16, x, y, -half - 0.01);
    parts.drum(trim, 0.04, 0.165, x, y, -half - 0.012);
  }
  const flameMaterial = new THREE.MeshBasicMaterial({ color: NITRO_FLAMES[build.flame].hex, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false });
  const flames = (tips.length ? tips : [[-W * 0.2, ride + 0.2], [W * 0.2, ride + 0.2]]).map(([x, y]) => {
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.07, 1.1, 10).rotateX(-Math.PI / 2).translate(0, 0, -0.55), flameMaterial);
    flame.position.set(x, y, -half - 0.08);
    flame.visible = false;
    return flame;
  });

  const shell = parts.bake(new THREE.Group());
  shell.add(body, cabin);
  shell.position.y = -build.ride * RIDE_DROP;
  const car = new THREE.Group();
  car.add(shell, ...flames);

  // Wheels with brake calipers, dark wheel wells and painted arch flares.
  const wheels = [], steer = [], rim = RIMS[build.rims], spin = wheel(R, rim, rimMaterial, build.tyres === 1), wells = new Parts();
  for (const z of [axleF, axleR]) for (const side of [-1, 1]) {
    const pivot = new THREE.Group(), rolling = spin.clone(), x = widthAt(z) + (wide ? 0.035 : 0);
    pivot.position.set(side * (x - TYRE_WIDTH / 2 + 0.035), R, z);
    pivot.add(rolling, box(caliper, 0.07, R * 0.36, R * 0.5, side * 0.07, R * 0.26, R * 0.42));
    car.add(pivot);
    wheels.push(rolling);
    if (z > 0) steer.push(pivot);
    wells.add(trim, new THREE.CircleGeometry(R + 0.055, 28), side * (x - (wide ? 0.035 : 0) + 0.002), R + 0.01, z, 0, side * Math.PI / 2);
    wells.add(paint, new THREE.TorusGeometry(R + 0.065, wide ? 0.05 : 0.02, 8, 24, Math.PI).rotateY(Math.PI / 2), side * (x - (wide ? 0.03 : 0.012)), R + 0.01, z);
  }
  shell.add(...wells.bake(new THREE.Group()).children);

  if (build.glow > 0) {
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.9, L * 1.25).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowSpot, color: GLOW_COLORS[build.glow].hex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    neon.position.y = 0.04;
    car.add(neon);
  }

  car.traverse((node) => { node.castShadow = node.isMesh && node.material.blending !== THREE.AdditiveBlending; });
  car.userData = { wheels, steer, tail: tailLamp, paint, radius: R, eye: new THREE.Vector3(0, belt + 0.26, cowl + 0.25), flames, len: L, wid: W, lampHex };
  return car;
}

const SHARED = new Set([trim, carbon, mesh, chromeSlats, chrome, rubber, steel, alloy, indicator, lettering, carbonWeave, meshWeave, slats, glowSpot, tyreLetters]);

// Translucent single-colour copy of a car: the time-trial ghost.
export function buildGhost(def, build) {
  const car = buildCar(def, build), shade = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.3, depthWrite: false });
  car.traverse((node) => {
    if (!node.isMesh) return;
    const [first, ...rest] = [].concat(node.material);
    node.visible = first.blending !== THREE.AdditiveBlending && !car.userData.flames.includes(node);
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

// Frees one vehicle's own geometry, materials and textures; shared parts stay alive.
export function disposeCar(car) {
  car.traverse((node) => {
    node.geometry?.dispose();
    for (const material of [].concat(node.material ?? [])) {
      if (SHARED.has(material)) continue;
      if (material.map && !SHARED.has(material.map)) material.map.dispose();
      material.dispose();
    }
  });
}
