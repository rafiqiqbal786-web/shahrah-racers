import * as THREE from '../lib/three.module.min.js';
import { buildCar, disposeCar } from './car.js';
import { viewSize, dragOf } from './screen.js';

const IDLE_SPIN = 0.3, RESUME_AFTER = 2.5;

// Photo-studio surroundings baked into a reflection map: dark room, pale wall band, big overhead softbox, side light strips.
function studio(renderer) {
  const scene = new THREE.Scene(), light = (hex, w, h, x, y, z) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide }));
    panel.position.set(x, y, z);
    panel.lookAt(0, 0, 0);
    scene.add(panel);
  };
  scene.add(new THREE.Mesh(new THREE.BoxGeometry(60, 30, 60), new THREE.MeshBasicMaterial({ color: 0x23262d, side: THREE.BackSide })));
  // A pale band round the walls at car height, so the body sides have something to reflect.
  scene.add(new THREE.Mesh(new THREE.CylinderGeometry(28, 28, 5, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x8a909c, side: THREE.BackSide })));
  light(0xffffff, 16, 7, 0, 12, 0);
  light(0xdfe8ff, 3, 16, -14, 4, 4);
  light(0xfff0dc, 3, 16, 14, 4, -4);
  light(0xffffff, 22, 1.2, 0, 5, 14);
  light(0xffffff, 22, 1.2, 0, 3, -14);
  const pmrem = new THREE.PMREMGenerator(renderer), texture = pmrem.fromScene(scene, 0.02).texture;
  pmrem.dispose();
  return texture;
}

// Showroom scene shown behind the menus: the selected car on a turntable that can be dragged round.
export class Garage {
  // active(): whether the showroom is on screen, so drags elsewhere are ignored.
  constructor(renderer, active) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0c0d11);
    this.scene.environment = studio(renderer);
    this.scene.environmentIntensity = 1.6;
    this.camera = new THREE.PerspectiveCamera(34, viewSize().width / viewSize().height, 0.1, 100);
    this.camera.position.set(6.4, 2.2, 7.8);
    this.camera.lookAt(0, 0.35, 0);
    this.idle = RESUME_AFTER;

    const floor = new THREE.Mesh(new THREE.CircleGeometry(6, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a2d34, roughness: 0.3, metalness: 0.5 }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(6, 6.1, 96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2b705 }));
    ring.position.y = 0.01;
    const key = new THREE.DirectionalLight(0xffffff, 3);
    key.position.set(3, 7, 4);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(2048);
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
    floor.receiveShadow = true;
    this.scene.add(floor, ring, key, new THREE.HemisphereLight(0xffffff, 0x3a3d46, 1.1));

    const canvas = renderer.domElement;
    canvas.addEventListener('pointermove', (event) => {
      if (!event.buttons || !active() || !this.car) return;
      this.car.rotation.y += dragOf(event).x * 0.008;
      this.idle = 0;
    });
  }

  // Keeps the car in the part of the screen the garage panel leaves free: left on wide screens, top on tall ones.
  frame(width, height) {
    const wide = width > height;
    this.camera.setViewOffset(width, height, wide ? width * 0.2 : 0, wide ? 0 : height * 0.22, width, height);
  }

  show(def, build) {
    const heading = this.car?.rotation.y ?? 0.6;
    if (this.car) {
      this.scene.remove(this.car);
      disposeCar(this.car);
    }
    this.car = buildCar(def, build);
    this.car.rotation.y = heading;
    this.scene.add(this.car);
  }

  update(dt) {
    this.idle += dt;
    if (this.idle > RESUME_AFTER) this.car.rotation.y += dt * IDLE_SPIN;
  }
}
