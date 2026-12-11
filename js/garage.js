import * as THREE from '../lib/three.module.min.js';
import { buildCar, disposeCar } from './car.js';
import { skyDome, environment } from './sky.js';

// Showroom scene shown behind the menus, with the selected car on a turntable.
export class Garage {
  constructor(renderer) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0c10);
    this.scene.environment = environment(renderer, skyDome(0x1a1d24, 0xe6e9f0));
    this.camera = new THREE.PerspectiveCamera(36, innerWidth / innerHeight, 0.1, 100);
    this.camera.position.set(6.2, 2.3, 7.6);
    this.camera.lookAt(0, -0.9, 0);

    const floor = new THREE.Mesh(new THREE.CircleGeometry(5.5, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x17191f, roughness: 0.35, metalness: 0.6 }));
    const ring = new THREE.Mesh(new THREE.RingGeometry(5.5, 5.62, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf2b705 }));
    ring.position.y = 0.01;
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(3, 6, 4);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(2048);
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
    floor.receiveShadow = true;
    this.scene.add(floor, ring, key, new THREE.HemisphereLight(0xffffff, 0x20222a, 0.8));
  }

  show(def, paintHex) {
    if (this.car) {
      this.scene.remove(this.car);
      disposeCar(this.car);
    }
    this.car = buildCar(def, paintHex);
    this.car.rotation.y = 0.6;
    this.scene.add(this.car);
  }

  update(dt) {
    this.car.rotation.y += dt * 0.35;
  }
}
