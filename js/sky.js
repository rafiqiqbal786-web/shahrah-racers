import * as THREE from '../lib/three.module.min.js';

const RADIUS = 5000;

// Gradient sky sphere: horizon colour at eye level blending to the top colour overhead. At sunrise and sunset
// the horizon toward the sun (sunDir) burns with the glow colour.
export function skyDome(top, horizon, sunDir, glow) {
  const geo = new THREE.SphereGeometry(RADIUS, 48, 24);
  const pos = geo.attributes.position, colors = [], mix = new THREE.Color(), dir = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    dir.fromBufferAttribute(pos, i).normalize();
    const up = Math.max(0, dir.y);
    mix.lerpColors(horizon, top, Math.sqrt(up));
    if (glow) mix.lerp(glow, (0.25 + 0.75 * Math.max(0, dir.dot(sunDir)) ** 3) * (1 - up) ** 5);
    colors.push(mix.r, mix.g, mix.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
}

// Reflection/ambient map baked from the whole sky (dome, sun and clouds), so paint, glass and wet roads reflect it.
export function environment(renderer, sky) {
  const scene = new THREE.Scene();
  scene.add(sky.clone());
  const pmrem = new THREE.PMREMGenerator(renderer);
  const texture = pmrem.fromScene(scene, 0, 1, RADIUS * 1.2).texture;
  pmrem.dispose();
  return texture;
}

export function dispose(root) {
  root.traverse((node) => {
    node.geometry?.dispose();
    for (const material of [].concat(node.material ?? [])) {
      for (const value of Object.values(material)) if (value?.isTexture) value.dispose();
      material.dispose();
    }
  });
}
