// Player progress and settings, kept in this browser's localStorage.
import { CARS, factoryBuild, byId } from './data.js';

const KEY = 'shahrah-racers-save-v3';
const DEFAULTS = {
  credits: 0, xp: 0, car: 'shaheen', builds: {}, driver: 'zaryab', stars: {}, bestLap: {},
  stats: { events: 0, wins: 0, topSpeed: 0, nearMisses: 0, drift: 0, takedowns: 0, escapes: 0, distance: 0, stars: 0, perfectStarts: 0, draft: 0 },
  volume: 0.6, music: 0.3, quality: 'high', steering: 'tilt', tilt: 24, units: 'kmh', autoGas: true, view: 0, vibrate: true,
};

function load() {
  try {
    const stored = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
    stored.stats = { ...DEFAULTS.stats, ...stored.stats };
    return byId(CARS, stored.car) ? stored : { ...stored, car: DEFAULTS.car };
  } catch {
    return structuredClone(DEFAULTS);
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

// The player's build of a car: the factory look with their changes on top.
export const buildOf = (car) => ({ ...factoryBuild(car), ...save.builds[car.id] });
