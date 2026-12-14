// Rain on the camera lens: drops that land on the picture and are blown across it by speed. From the cockpit they sit
// on the windscreen, and a wiper sweeps them away.
const MAX_DROPS = 46, PER_SECOND = 34, WIPE_EVERY = 1.5, WIPE_TIME = 0.35, WIDTH = 480, HEIGHT = 270;
const canvas = document.getElementById('lens'), g = canvas.getContext('2d');
let drops = [], wipe = 0;

// wet: rain is falling on the car, speed: 0..1, inside: the cockpit camera is in use.
export function drawLens(dt, wet, speed, inside) {
  if (!wet && !drops.length) return;
  if (wet && drops.length < MAX_DROPS && Math.random() < dt * PER_SECOND) drops.push({ x: Math.random() * WIDTH, y: Math.random() * HEIGHT, r: 3 + Math.random() * 6, age: 0 });
  wipe = inside && wet ? (wipe + dt) % WIPE_EVERY : WIPE_TIME;
  // The wiper arm swings from the bottom centre; each sweep clears the glass.
  const sweeping = wipe < WIPE_TIME, angle = Math.PI * (1.1 + 0.8 * (wipe / WIPE_TIME));
  if (sweeping) drops = drops.filter((drop) => Math.atan2(drop.y - HEIGHT, drop.x - WIDTH / 2) + 2 * Math.PI > angle);
  g.clearRect(0, 0, WIDTH, HEIGHT);
  for (const drop of drops) {
    drop.age += dt;
    drop.x += ((drop.x - WIDTH / 2) / WIDTH) * speed * 420 * dt;
    drop.y += (14 + speed * 60) * (drop.r / 6) * dt * (drop.y < HEIGHT / 2 && speed > 0.5 ? -1 : 1);
    g.fillStyle = 'rgba(205,220,240,0.17)';
    g.beginPath();
    g.ellipse(drop.x, drop.y, drop.r, drop.r * 1.25, 0, 0, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.4)';
    g.beginPath();
    g.arc(drop.x - drop.r * 0.3, drop.y - drop.r * 0.45, drop.r * 0.24, 0, 7);
    g.fill();
  }
  drops = drops.filter((drop) => drop.age < 3.5 && drop.x > -10 && drop.x < WIDTH + 10 && drop.y > -10 && drop.y < HEIGHT + 10);
  if (!sweeping) return;
  g.strokeStyle = '#08090b';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(WIDTH / 2, HEIGHT + 10);
  g.lineTo(WIDTH / 2 + Math.cos(angle) * 300, HEIGHT + 10 + Math.sin(angle) * 300);
  g.stroke();
}
