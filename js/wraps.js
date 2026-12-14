// Body wraps: two-colour pictures that cover a car's whole body. Drawn in code and tiled every WRAP_TILE metres.
// Across the picture is along the car; up the picture runs from the centre line of the bonnet down to the sills.
import * as THREE from '../lib/three.module.min.js';

export const WRAP_TILE = 2.4;
const SIZE = 512, TRUCK_ART = ['#e02b2b', '#f5c518', '#1f9d55', '#1c6fd1', '#f4f1e6', '#ff7a1a'];

// Repeatable random numbers, so a wrap looks the same every time it is drawn.
function dice(seed) {
  let state = seed;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

// Runs a drawing nine times, shifted by one picture in every direction, so shapes that cross an edge come back on the other side.
function tiled(g, draw) {
  for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) {
    g.save();
    g.translate(dx, dy);
    draw();
    g.restore();
  }
}

function flames(g, ink) {
  const roll = dice(11);
  g.fillStyle = ink;
  tiled(g, () => {
    for (let k = 0; k < 7; k++) {
      const y = 170 + k * 34 + roll() * 12, reach = 260 + roll() * 200, x = 470 - roll() * 60;
      g.beginPath();
      g.moveTo(x, y - 20);
      g.bezierCurveTo(x - reach * 0.4, y - 44, x - reach * 0.7, y + 26, x - reach, y - 8);
      g.bezierCurveTo(x - reach * 0.6, y + 40, x - reach * 0.3, y + 4, x, y + 22);
      g.fill();
    }
    g.fillRect(440, 150, 80, 262);
  });
}

function tiger(g, ink) {
  const roll = dice(23);
  g.fillStyle = ink;
  tiled(g, () => {
    for (let k = 0; k < 16; k++) {
      const x = k * 32 + roll() * 14, top = roll() * 120, length = 190 + roll() * 240, lean = 50 + roll() * 60, thick = 8 + roll() * 12;
      g.beginPath();
      g.moveTo(x, top);
      g.bezierCurveTo(x + lean, top + length * 0.3, x - lean * 0.5, top + length * 0.6, x + lean * 0.4, top + length);
      g.bezierCurveTo(x - lean * 0.5 + thick, top + length * 0.6, x + lean + thick, top + length * 0.3, x + thick * 0.4, top);
      g.fill();
    }
  });
}

function camo(g, ink, base) {
  const roll = dice(37);
  tiled(g, () => {
    for (let k = 0; k < 34; k++) {
      const x = roll() * SIZE, y = roll() * SIZE, size = 26 + roll() * 44;
      g.fillStyle = [ink, base, '#00000055'][k % 3];
      g.beginPath();
      for (let corner = 0; corner <= 8; corner++) {
        const a = (corner / 8) * Math.PI * 2, r = size * (0.6 + roll() * 0.7);
        g.lineTo(x + Math.cos(a) * r * 1.5, y + Math.sin(a) * r);
      }
      g.fill();
    }
  });
}

function checker(g, ink) {
  g.fillStyle = ink;
  for (let x = 0; x < 8; x++) for (let y = 0; y < 8; y++) if ((x + y) % 2) g.fillRect(x * 64, y * 64, 64, 64);
}

// Pakistani truck art: bright borders, rows of diamonds and flowers.
function truckArt(g, ink) {
  const band = (y, h, color) => { g.fillStyle = color; g.fillRect(0, y, SIZE, h); };
  band(0, 26, ink);
  band(226, 60, ink);
  band(486, 26, ink);
  for (const y of [26, 216, 286, 476]) band(y, 10, TRUCK_ART[1]);
  for (let k = 0; k < 8; k++) {
    const x = k * 64 + 32;
    for (const [y, size] of [[126, 44], [386, 44]]) {
      g.fillStyle = TRUCK_ART[k % 4];
      g.beginPath();
      g.moveTo(x, y - size); g.lineTo(x + 30, y); g.lineTo(x, y + size); g.lineTo(x - 30, y);
      g.fill();
      g.fillStyle = TRUCK_ART[4];
      g.beginPath();
      g.arc(x, y, 9, 0, 7);
      g.fill();
    }
    for (let petal = 0; petal < 6; petal++) {
      g.fillStyle = TRUCK_ART[petal % 2 ? 5 : 0];
      g.beginPath();
      g.ellipse(x + Math.cos(petal * 1.047) * 12, 256 + Math.sin(petal * 1.047) * 12, 9, 5, petal * 1.047, 0, 7);
      g.fill();
    }
    g.fillStyle = TRUCK_ART[1];
    g.beginPath();
    g.arc(x, 256, 6, 0, 7);
    g.fill();
  }
}

// Eight cells across and five double rows up, squeezed a little so the cells meet across the picture's edges.
function honeycomb(g, ink) {
  const step = SIZE / 8, r = step / Math.sqrt(3);
  g.strokeStyle = ink;
  g.lineWidth = 5;
  g.scale(1, SIZE / (15 * r));
  for (let row = -1; row < 12; row++) for (let col = -1; col < 10; col++) {
    const x = col * step + (row % 2 ? step / 2 : 0), y = row * r * 1.5;
    g.beginPath();
    for (let corner = 0; corner <= 6; corner++) g.lineTo(x + Math.sin(corner * 1.0472) * r, y + Math.cos(corner * 1.0472) * r);
    g.stroke();
  }
}

function speedLines(g, ink) {
  const roll = dice(53);
  g.fillStyle = ink;
  tiled(g, () => {
    for (let k = 0; k < 26; k++) {
      const x = roll() * SIZE, y = roll() * SIZE, length = 120 + roll() * 300, thick = 3 + roll() * 12;
      g.beginPath();
      g.moveTo(x, y); g.lineTo(x - length, y + thick / 2); g.lineTo(x, y + thick);
      g.fill();
    }
  });
}

// In the order of WRAPS in data.js, after 'None'.
const PAINTERS = [flames, tiger, camo, checker, truckArt, honeycomb, speedLines];

// base and ink are CSS colours: the body paint and the second colour.
export function wrapTexture(index, base, ink) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  canvas.width = canvas.height = SIZE;
  g.fillStyle = base;
  g.fillRect(0, 0, SIZE, SIZE);
  PAINTERS[index - 1](g, ink, base);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}
