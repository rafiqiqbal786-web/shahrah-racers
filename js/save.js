// Player progress and settings, kept in this browser's localStorage.

const KEY = 'shahrah-racers-save';
const DEFAULTS = {
  credits: 0, owned: ['saif'], car: 'saif', paint: {}, driver: 'zaryab',
  stage: 0, medals: {}, bestLap: {}, volume: 0.6, quality: 'high', steering: 'tilt', tiltInvert: false,
};

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...DEFAULTS };
  }
}

export const save = load();

export function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(save));
  } catch {
    // Storage can be unavailable (private mode); the game still runs for this visit.
  }
}
