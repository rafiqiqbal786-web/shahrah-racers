import * as THREE from '../lib/three.module.min.js';

const BELT = 0.88, WHEEL_R = 0.33, PAINT = 0, GLASS = 1;

const glass = new THREE.MeshPhysicalMaterial({ color: 0x0c1218, roughness: 0.05, metalness: 0.6, clearcoat: 1 });
const trim = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.6 });
const chrome = new THREE.MeshStandardMaterial({ color: 0xd5d9de, roughness: 0.15, metalness: 1 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x0d0d0e, roughness: 0.9 });
const alloy = new THREE.MeshStandardMaterial({ color: 0xb9bdc4, roughness: 0.3, metalness: 0.9 });
const headlamp = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff2cc, emissiveIntensity: 1.6, roughness: 0.1 });
const indicator = new THREE.MeshStandardMaterial({ color: 0xff8a1a, emissive: 0xff7a00, emissiveIntensity: 0.4, roughness: 0.3 });

// Tyre with rounded shoulders, spun from its cross-section; axle along x.
const tyreGeo = new THREE.LatheGeometry([[0.2, -0.12], [0.3, -0.12], [WHEEL_R, -0.07], [WHEEL_R, 0.07], [0.3, 0.12], [0.2, 0.12]].map(([r, y]) => new THREE.Vector2(r, y)), 24).rotateZ(Math.PI / 2);
const rimGeo = new THREE.CylinderGeometry(0.215, 0.215, 0.2, 20).rotateZ(Math.PI / 2);
const spokeGeo = new THREE.BoxGeometry(0.245, 0.05, 0.36);
const archGeo = new THREE.CircleGeometry(WHEEL_R + 0.07, 24);

function plateTexture(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 40;
  const g = canvas.getContext('2d');
  g.fillStyle = '#f1efe6';
  g.fillRect(0, 0, 128, 40);
  g.strokeStyle = g.fillStyle = '#16171a';
  g.lineWidth = 3;
  g.strokeRect(2, 2, 124, 36);
  g.font = 'bold 24px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, 64, 22, 112);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Closed cross-section from a half outline (bottom centre, up the right side, to top centre).
function ring(half, z) {
  const mirror = half.slice(1, -1).reverse().map(([x, y]) => [-x, y]);
  return [...half, ...mirror].map(([x, y]) => [x, y, z]);
}

// Skins a surface over a row of cross-sections. materialOf(band, segment) picks the material group.
function loft(rings, materialOf) {
  const count = rings[0].length, buckets = [[], []];
  for (let s = 0; s < rings.length - 1; s++) for (let k = 0; k < count; k++) {
    const a = s * count + k, b = s * count + ((k + 1) % count), c = a + count, d = b + count;
    buckets[materialOf(s, k)].push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(rings.flat(2), 3));
  geo.setIndex(buckets.flat());
  geo.addGroup(0, buckets[0].length, PAINT);
  geo.addGroup(buckets[0].length, buckets[1].length, GLASS);
  geo.computeVertexNormals();
  return geo;
}

// Lower body section: rounded sill, widest at mid height, shoulder line, crowned top.
function bodySection(z, w, bottom, top, crown = 0.02) {
  return ring([
    [0, bottom], [w * 0.8, bottom], [w * 0.97, bottom + 0.07], [w, bottom + (top - bottom) * 0.45],
    [w * 0.985, top - 0.09], [w * 0.94, top - 0.012], [w * 0.55, top + crown * 0.8], [0, top + crown],
  ], z);
}

// Cabin section: glass sides leaning in to the roof rail, then the roof skin.
function cabinSection(z, base, roof, height) {
  const y = BELT - 0.03;
  return ring([[0, y], [base, y], [base - (base - roof) * 0.9, y + height * 0.86], [roof * 0.86, y + height * 0.975], [0, y + height]], z);
}

export function box(material, w, h, d, x, y, z) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  return mesh;
}

export function wheel() {
  const group = new THREE.Group();
  group.add(new THREE.Mesh(tyreGeo, rubber), new THREE.Mesh(rimGeo, trim));
  for (let k = 0; k < 5; k++) {
    const spoke = new THREE.Mesh(spokeGeo, alloy);
    spoke.rotation.x = (k / 5) * Math.PI;
    group.add(spoke);
  }
  return group;
}

// Returns a car facing +z with its wheels on y = 0.
// userData: wheels (spin on x), steer (front pivots, turn on y), tail (brake light material), radius,
// eye (bonnet camera position).
export function buildCar(def, paintHex) {
  const { L, W, H, hood, deck, rakeF, rakeR, wing, nose, bumper } = def.shape, half = L / 2, w = W / 2;
  const cowl = half - L * hood, tail = -half + L * deck, rise = H - BELT;
  const roofFront = cowl - rise * rakeF, roofRear = tail + rise * rakeR, pillar = (roofFront + roofRear) / 2 - 0.1;
  const hoodFront = BELT - nose, deckTop = BELT - 0.02;
  const paint = new THREE.MeshPhysicalMaterial({ color: paintHex, roughness: 0.35, metalness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08 });
  const tailLamp = new THREE.MeshStandardMaterial({ color: 0x7a0a0a, emissive: 0xff1010, emissiveIntensity: 0.5, roughness: 0.3 });
  const bumperMaterial = bumper === 'black' ? trim : paint;
  const car = new THREE.Group();

  const body = new THREE.Mesh(loft([
    bodySection(half, w * 0.05, 0.45, 0.5, 0),
    bodySection(half - 0.02, w * 0.9, 0.3, hoodFront - 0.03),
    bodySection(half - 0.22, w * 0.975, 0.25, hoodFront),
    bodySection(half - 0.7, w, 0.23, hoodFront + (BELT - hoodFront) * 0.35),
    bodySection(cowl, w, 0.23, BELT),
    bodySection(tail, w, 0.23, BELT),
    bodySection(-half + 0.25, w * 0.985, 0.26, deckTop),
    bodySection(-half + 0.02, w * 0.91, 0.32, deckTop - 0.05),
    bodySection(-half, w * 0.05, 0.5, 0.55, 0),
  ], () => PAINT), paint);

  // Segments 1 and 6 are the side windows, 2 and 5 the roof rails and pillars, 3 and 4 the roof and screens.
  const thickRear = rakeR < 1.2;
  const cabin = new THREE.Mesh(loft([
    cabinSection(cowl - 0.02, w * 0.9, w * 0.88, 0.03),
    cabinSection(roofFront, w * 0.93, w * 0.76, rise),
    cabinSection(pillar + 0.06, w * 0.94, w * 0.77, rise),
    cabinSection(pillar - 0.06, w * 0.94, w * 0.77, rise),
    cabinSection(roofRear, w * 0.93, w * 0.75, rise),
    cabinSection(tail + 0.02, w * 0.9, w * 0.86, 0.03),
  ], (band, segment) => {
    const side = segment === 1 || segment === 6, rail = segment === 2 || segment === 5, screen = band === 0 || band === 4;
    if (rail || band === 2) return PAINT;
    if (side) return band === 4 && thickRear ? PAINT : GLASS;
    return screen ? GLASS : PAINT;
  }), [paint, glass]);
  car.add(body, cabin);

  car.add(box(bumperMaterial, W * 0.95, 0.15, 0.14, 0, 0.4, half - 0.04));
  car.add(box(bumperMaterial, W * 0.95, 0.15, 0.14, 0, 0.42, -half + 0.04));
  car.add(box(trim, W * 0.9, 0.05, 0.2, 0, 0.24, half - 0.14));
  car.add(box(trim, W * 0.42, 0.1, 0.04, 0, hoodFront - 0.16, half - 0.005));
  car.add(box(chrome, W * 0.44, 0.012, 0.045, 0, hoodFront - 0.105, half - 0.005));
  const plate = new THREE.MeshBasicMaterial({ map: plateTexture(def.plate) });
  for (const [z, turn] of [[half + 0.032, 0], [-half - 0.032, Math.PI]]) {
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.14), plate);
    tag.position.set(0, 0.41, z);
    tag.rotation.y = turn;
    car.add(tag);
  }
  for (const side of [-1, 1]) {
    car.add(box(headlamp, W * 0.2, 0.11, 0.04, side * W * 0.33, hoodFront - 0.16, half - 0.005));
    car.add(box(indicator, W * 0.07, 0.1, 0.04, side * W * 0.455, hoodFront - 0.165, half - 0.03));
    car.add(box(tailLamp, W * 0.24, 0.12, 0.04, side * W * 0.31, deckTop - 0.2, -half + 0.005));
    car.add(box(indicator, W * 0.06, 0.12, 0.04, side * W * 0.45, deckTop - 0.2, -half + 0.03));
    car.add(box(trim, 0.02, 0.035, L * 0.52, side * (w + 0.002), 0.52, 0));
    car.add(box(trim, 0.05, 0.1, L * 0.5, side * (w - 0.02), 0.25, 0));
    car.add(box(paint, 0.16, 0.09, 0.08, side * (w + 0.04), BELT + 0.07, cowl - 0.32));
    for (const z of [pillar + 0.42, pillar - 0.5]) car.add(box(chrome, 0.015, 0.025, 0.12, side * (w - 0.002), BELT - 0.14, z));
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 10).rotateX(Math.PI / 2), chrome);
    pipe.position.set(side * W * 0.24, 0.3, -half + 0.02);
    car.add(pipe);
  }

  if (wing === 'lip') car.add(box(paint, W * 0.9, 0.035, 0.2, 0, deckTop + 0.05, -half + 0.13));
  if (wing === 'big') {
    car.add(box(trim, W * 0.96, 0.035, 0.34, 0, BELT + 0.36, -half + 0.2));
    for (const side of [-1, 1]) {
      car.add(box(trim, 0.04, 0.36, 0.12, side * W * 0.3, BELT + 0.18, -half + 0.22));
      car.add(box(trim, 0.025, 0.15, 0.4, side * W * 0.48, BELT + 0.38, -half + 0.2));
    }
  }

  const wheels = [], steer = [];
  for (const z of [half - L * 0.19, -half + L * 0.2]) for (const side of [-1, 1]) {
    const pivot = new THREE.Group(), spin = wheel();
    pivot.position.set(side * (w - 0.09), WHEEL_R, z);
    pivot.add(spin);
    const arch = new THREE.Mesh(archGeo, trim);
    arch.position.set(side * (w + 0.004), WHEEL_R, z);
    arch.rotation.y = side * Math.PI / 2;
    car.add(pivot, arch);
    wheels.push(spin);
    if (z > 0) steer.push(pivot);
  }

  car.traverse((node) => { node.castShadow = node.isMesh; });
  car.userData = { wheels, steer, tail: tailLamp, radius: WHEEL_R, eye: new THREE.Vector3(0, BELT + 0.24, cowl + 0.3) };
  return car;
}

const SHARED = new Set([glass, trim, chrome, rubber, alloy, headlamp, indicator, tyreGeo, rimGeo, spokeGeo, archGeo]);

// Frees one vehicle's own geometry, materials and textures; shared parts stay alive.
export function disposeCar(car) {
  car.traverse((node) => {
    if (node.geometry && !SHARED.has(node.geometry)) node.geometry.dispose();
    for (const material of [].concat(node.material ?? [])) {
      if (SHARED.has(material)) continue;
      material.map?.dispose();
      material.dispose();
    }
  });
}
