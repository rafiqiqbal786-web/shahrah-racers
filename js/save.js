// Player progress and settings, kept in this browser's localStorage.
import { CARS, factoryBuild, byId } from './data.js';

const KEY = 'shahrah-racers-save-v3';
const DEFAULTS = {
  credits: 0, xp: 0, car: 'shaheen', builds: {}, driver: 'zaryab', stars: {}, bestLap: {},
  stats: { events: 0, wins: 0, topSpeed: 0, nearMisses: 0, drift: 0, takedowns: 0, escapes: 0, distance: 0, stars: 0, perfectStarts: 0, draft: 0, weather: 0, dragWins: 0, photos: 0, dailies: 0, bestScore: 0, bestCombo: 0, bestStreak: 0 },
  daily: { date: '', stars: 0 }, tasks: { date: '', tally: {}, paid: [], cleared: '', streak: 0 }, boards: {}, plate: '', mirror: false,
  volume: 0.6, music: 0.3, quality: 'high', steering: 'tilt', tilt: 24, units: 'kmh', autoGas: true, assist: true, view: 0, vibrate: true, sharp: true,
};

function load() {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY)), stored = { ...DEFAULTS, ...kept };
    // Saves from before the sharp graphics levels may hold a level the old auto step-down chose: start again from the best.
    if (!kept?.sharp) stored.quality = DEFAULTS.quality;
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

// The player's build of a car: the factory look with their changes and their number plate on top.
export const buildOf = (car) => ({ ...factoryBuild(car), ...save.builds[car.id], plate: save.plate });

// Best time-trial lap of each map ({ time, samples }), stored apart from the main save because it is large.
const ghostKey = (track) => `shahrah-racers-ghost-${track}`;

export function loadGhost(track) {
  try {
    return JSON.parse(localStorage.getItem(ghostKey(track)));
  } catch {
    return null;
  }
}

export function storeGhost(track, ghost) {
  try {
    localStorage.setItem(ghostKey(track), JSON.stringify(ghost));
  } catch {
    // Without storage the ghost only lasts for this visit.
  }
}
