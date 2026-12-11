// Player progress and settings, kept in this browser's localStorage.
import { CARS, factoryBuild, byId } from './data.js';

const KEY = 'shahrah-racers-save-v3';
const DEFAULTS = {
  credits: 0, car: 'shaheen', builds: {}, driver: 'zaryab', medals: {}, bestLap: {},
  volume: 0.6, quality: 'high', steering: 'tilt',
};

function load() {
  try {
    const stored = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) };
    return byId(CARS, stored.car) ? stored : { ...stored, car: DEFAULTS.car };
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

// The player's build of a car: the factory look with their changes on top.
export const buildOf = (car) => ({ ...factoryBuild(car), ...save.builds[car.id] });
