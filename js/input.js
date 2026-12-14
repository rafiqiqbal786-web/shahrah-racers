// Driving input. By default the car accelerates by itself, so the driver only steers, brakes and uses nitro.
// Steering comes from the keyboard, from tilting the phone, or from touching the left/right half of the screen.
import { save } from './save.js';
import { across } from './screen.js';

const HOLD = {
  KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyS: 'brake', ArrowDown: 'brake',
  Space: 'hand', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyN: 'nitro', KeyW: 'gas', ArrowUp: 'gas', KeyB: 'back',
};
const TAP = { KeyC: 'camera', KeyR: 'reset', KeyH: 'horn', Escape: 'pause', KeyP: 'pause' };
const DEAD_ZONE = 0.12;

const held = new Set(), touches = new Map();
let tilt = null;
// TILT_REST: share of the tilt range around level that counts as straight ahead.
const TILT_REST = 0.03, TILT_CURVE = 1.35, TILT_FOLLOW = 0.4;

// The phone is held like a steering wheel, so gravity lies mostly along one screen axis and swings toward the
// other as the wheel turns. Measuring that swing against the dominant axis gives the same direction whichever
// way up the phone is held and whichever sign the browser reports gravity with (iOS and Android differ).
function onMotion(event) {
  const g = event.accelerationIncludingGravity;
  if (g?.x == null) return;
  const swing = Math.abs(g.x) > Math.abs(g.y) ? Math.sign(g.x) * g.y : -Math.sign(g.y) * g.x;
  const lean = Math.max(-1, Math.min(1, swing / 9.81 / Math.sin((save.tilt * Math.PI) / 180)));
  // Fine near the middle, full lock at the full angle: small hand movements hold a line instead of twitching the car.
  const wheel = Math.sign(lean) * Math.max(0, (Math.abs(lean) - TILT_REST) / (1 - TILT_REST)) ** TILT_CURVE;
  // The motion sensor is noisy, so each reading only moves the wheel part of the way.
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
  const touch = Math.max(-1, Math.min(1, [...touches.values()].reduce((sum, side) => sum + side, 0)));
  const gas = held.has('gas') || press(7);
  return {
    steer: keys || touch || (Math.abs(stick) > DEAD_ZONE ? stick : 0) || (tiltActive() ? tilt : 0),
    gas, brake: held.has('brake') || press(6), hand: held.has('hand') || press(1), back: held.has('back') || press(3),
    nitro: held.has('nitro') || press(0),
  };
}
