// Driving input. By default the car accelerates by itself, so the driver only steers, brakes and uses nitro.
// Steering comes from the keyboard, from tilting the phone, or from touching the left/right half of the screen
// (touches steer only when tilt steering is off, so a resting thumb never turns the car).
import { save } from './save.js';
import { across, turned } from './screen.js';

const HOLD = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'brake', ArrowDown: 'brake',
  Space: 'hand', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyN: 'nitro', KeyW: 'gas', ArrowUp: 'gas', KeyB: 'back',
};
const TAP = { KeyC: 'camera', KeyR: 'reset', KeyH: 'horn', Escape: 'pause', KeyP: 'pause' };
const DEAD_ZONE = 0.12;

const held = new Set(), touches = new Map();
// tilt: the wheel position from the motion sensor (-1..1), null until the sensor reports.
// up: the sign the sensor gives gravity along the picture's up-down axis, remembered while the phone lies too flat to tell.
let tilt = null, up = 0;
// TILT_REST: share of the tilt range around level that counts as straight ahead. UPRIGHT: gravity (m/s²) along the
// picture's up-down axis above which the phone shows which way up it is held.
const TILT_REST = 0.04, TILT_CURVE = 1.2, TILT_FOLLOW = 0.6, UPRIGHT = 2.5;
const APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// Steering is the angle between the picture's left-right axis and the horizon: lower the right hand to steer right.
// That angle reads the same whether the phone is held upright like a wheel or lying nearly flat like a tray, so the
// direction can never flip in the middle of a turn. Which device axis runs across the picture comes from the screen's
// orientation; which way is up comes from gravity whenever the phone is upright enough, and until then from the
// orientation (Apple devices report gravity with the opposite sign).
function onMotion(event) {
  const g = event.accelerationIncludingGravity;
  if (g?.x == null) return;
  const angle = screen.orientation?.angle ?? 0, sideways = turned() || angle % 180 !== 0;
  const rise = sideways ? g.x : g.y, run = sideways ? g.y : -g.x;
  if (Math.abs(rise) > UPRIGHT) up = Math.sign(rise);
  else if (!up) up = (angle >= 180 ? -1 : 1) * (APPLE ? -1 : 1);
  const lean = Math.max(-1, Math.min(1, (up * Math.atan2(run, Math.hypot(rise, g.z ?? 0)) * 180) / Math.PI / save.tilt));
  // Fine near the middle, full lock at the full angle: small hand movements hold a line instead of twitching the car.
  const wheel = Math.sign(lean) * Math.max(0, (Math.abs(lean) - TILT_REST) / (1 - TILT_REST)) ** TILT_CURVE;
  // The motion sensor is noisy, so each reading only moves the wheel most of the way.
  tilt = (tilt ?? wheel) + (wheel - (tilt ?? wheel)) * TILT_FOLLOW;
}

export function initInput(onAction) {
  addEventListener('keydown', (event) => {
    if (HOLD[event.code]) { held.add(HOLD[event.code]); event.preventDefault(); }
    else if (TAP[event.code] && !event.repeat) onAction(TAP[event.code]);
  });
  addEventListener('keyup', (event) => held.delete(HOLD[event.code]));
  addEventListener('blur', () => { held.clear(); touches.clear(); });
  addEventListener('devicemotion', onMotion);

  for (const button of document.querySelectorAll('[data-act]')) {
    const act = button.dataset.act;
    button.addEventListener('pointerdown', (event) => { held.add(act); button.setPointerCapture(event.pointerId); });
    for (const type of ['pointerup', 'pointercancel']) button.addEventListener(type, () => held.delete(act));
  }
  for (const button of document.querySelectorAll('[data-tap]')) button.addEventListener('pointerdown', () => onAction(button.dataset.tap));
  const zone = document.getElementById('steerZone');
  zone.addEventListener('pointerdown', (event) => { touches.set(event.pointerId, across(event) < 0.5 ? -1 : 1); zone.setPointerCapture(event.pointerId); });
  for (const type of ['pointerup', 'pointercancel']) zone.addEventListener(type, (event) => touches.delete(event.pointerId));
}

// iPhones only deliver motion data after the player allows it from a tap.
export function requestTilt() {
  if (typeof DeviceMotionEvent?.requestPermission === 'function') DeviceMotionEvent.requestPermission().catch(() => {});
}

const tiltActive = () => tilt !== null && save.steering === 'tilt';

const onPhone = () => matchMedia('(pointer: coarse)').matches;

// On a phone the game goes full screen and pins the screen sideways, so tilting to steer cannot flip it upright.
// Browsers only allow this from a tap; until then, and where it is not allowed (iPhones), screen.js turns the page.
export function lockLandscape() {
  if (!onPhone() || document.fullscreenElement) return;
  document.documentElement.requestFullscreen?.({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
}

// How to drift, in the words of the controls the player has.
export const driftHint = () => (onPhone() ? 'Hold DRIFT and steer to slide round the bend' : 'Hold SPACE and steer to slide round the bend');

export function controlsHint() {
  const steering = !onPhone() ? 'Steer with A D or the arrow keys' : tiltActive() ? 'Tilt to steer' : 'Touch left or right side to steer';
  return `${steering} · ${driftHint()}`;
}

// A connected gamepad adds to everything. (With auto-accelerate on, the race treats the gas control as a second nitro button.)
export function readInput() {
  const pad = navigator.getGamepads?.().find(Boolean), press = (k) => Boolean(pad?.buttons[k]?.pressed), stick = pad?.axes[0] ?? 0;
  const keys = (held.has('right') ? 1 : 0) - (held.has('left') ? 1 : 0);
  const touch = tiltActive() ? 0 : Math.max(-1, Math.min(1, [...touches.values()].reduce((sum, side) => sum + side, 0)));
  const gas = held.has('gas') || press(7);
  return {
    steer: keys || touch || (Math.abs(stick) > DEAD_ZONE ? stick : 0) || (tiltActive() ? tilt : 0),
    gas, brake: held.has('brake') || press(6), hand: held.has('hand') || press(1), back: held.has('back') || press(3),
    nitro: held.has('nitro') || press(0),
  };
}
