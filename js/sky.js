import * as THREE from '../lib/three.module.min.js';

const RADIUS = 5000;

// Gradient sky sphere: horizon colour at eye level blending to the top colour overhead.
export function skyDome(top, horizon) {
  const geo = new THREE.SphereGeometry(RADIUS, 24, 16);
  const pos = geo.attributes.position, colors = [];
  const low = new THREE.Color(horizon), high = new THREE.Color(top), mix = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    mix.lerpColors(low, high, Math.sqrt(Math.max(0, pos.getY(i) / RADIUS)));
    colors.push(mix.r, mix.g, mix.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
}

// Reflection/ambient map baked from a sky dome, so paint and glass reflect the sky.
export function environment(renderer, dome) {
  const scene = new THREE.Scene();
  scene.add(dome.clone());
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
