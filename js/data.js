// All tunable game content: cars, drivers, maps, stages.

export const COLORS = [
  ['Rosso Red', 0xc8102e], ['Blood Maroon', 0x5a0d16], ['Sunset Orange', 0xe8590c], ['Mango Yellow', 0xf2b705], ['Lime Venom', 0x8fd400],
  ['Emerald', 0x0b7a4b], ['Racing Green', 0x0f3d2a], ['Teal Lagoon', 0x0e8c8c], ['Sky Blue', 0x4aa8e8], ['Indus Blue', 0x1456c8],
  ['Midnight Blue', 0x0d1b3d], ['Royal Purple', 0x5b2a86], ['Orchid', 0xb04fc4], ['Hot Pink', 0xe8368f], ['Rose Gold', 0xc98f7f],
  ['Champagne', 0xcdb891], ['Desert Sand', 0xb89a6a], ['Bronze', 0x8a5a2b], ['Chocolate', 0x3b2418], ['Pearl White', 0xeeeeea],
  ['Ivory', 0xe6dcc3], ['Silver', 0xb9bdc4], ['Gunmetal', 0x4a4f57], ['Nardo Grey', 0x7d8187], ['Midnight Black', 0x121316],
  ['Gold', 0xd4a017], ['Copper', 0xb5562c], ['Ice Mint', 0x9fe0c9], ['Lavender', 0x9a8fd6], ['Burnt Crimson', 0x8e1b1b],
].map(([name, hex]) => ({ name, hex }));

export const FINISHES = [
  { name: 'Gloss', roughness: 0.28, metalness: 0.25, clearcoat: 1 },
  { name: 'Metallic', roughness: 0.32, metalness: 0.75, clearcoat: 1 },
  { name: 'Pearl', roughness: 0.3, metalness: 0.5, clearcoat: 1, iridescence: 1 },
  { name: 'Satin', roughness: 0.5, metalness: 0.6, clearcoat: 0.25 },
  { name: 'Matte', roughness: 0.8, metalness: 0.15, clearcoat: 0 },
  { name: 'Chrome', roughness: 0.05, metalness: 1, clearcoat: 1 },
];

export const RIM_COLORS = [['Silver', 0xb9bdc4], ['Gloss Black', 0x101113], ['Gunmetal', 0x4a4f57], ['Gold', 0xc9a227], ['Bronze', 0x8a5a2b], ['White', 0xe9e9e6], ['Red', 0xc8102e], ['Blue', 0x1456c8]]
  .map(([name, hex]) => ({ name, hex }));
export const CALIPER_COLORS = [['Red', 0xd0121f], ['Yellow', 0xf2c005], ['Blue', 0x1b6fe0], ['Green', 0x19a34a], ['Orange', 0xf06a0a], ['Black', 0x151517], ['Silver', 0xb9bdc4]]
  .map(([name, hex]) => ({ name, hex }));
export const GLOW_COLORS = [['Off', 0], ['Ice Blue', 0x2aa8ff], ['Purple', 0x9a3cff], ['Green', 0x2bff6a], ['Red', 0xff2a2a], ['Pink', 0xff3fb4], ['Amber', 0xffa51f], ['White', 0xffffff]]
  .map(([name, hex]) => ({ name, hex }));
export const LAMP_COLORS = [['Pure White', 0xffffff], ['Xenon Blue', 0xbfd9ff], ['Warm Halogen', 0xffe2a8], ['Rally Yellow', 0xffd23f]].map(([name, hex]) => ({ name, hex }));
export const TINTS = [['Smoke', 0x3a4450], ['Limo Black', 0x0c0e11], ['Blue', 0x1c4a8a], ['Bronze', 0x6e4420], ['Mirror', 0xb4bcc8]].map(([name, hex]) => ({ name, hex }));
export const NITRO_FLAMES = [['Blue', 0x3aa8ff], ['Purple', 0xa24dff], ['Green', 0x38ff7a], ['Orange', 0xff8a1f], ['Pink', 0xff4fc0]].map(([name, hex]) => ({ name, hex }));

// spokes, spoke width (m), twin = spokes in pairs, dish = solid disc behind the spokes.
export const RIMS = [
  { name: 'Five Spoke', spokes: 5, width: 0.075 },
  { name: 'Twin Five', spokes: 5, width: 0.035, twin: true },
  { name: 'Ten Blade', spokes: 10, width: 0.03 },
  { name: 'Mesh', spokes: 16, width: 0.018 },
  { name: 'Six Star', spokes: 6, width: 0.06 },
  { name: 'Turbine', spokes: 12, width: 0.04, dish: true },
  { name: 'Deep Dish', spokes: 8, width: 0.05, dish: true },
  { name: 'Seven Split', spokes: 7, width: 0.03, twin: true },
  { name: 'Tri Blade', spokes: 3, width: 0.11 },
  { name: 'Fifteen Fin', spokes: 15, width: 0.022 },
  { name: 'Aero Disc', spokes: 20, width: 0.03, dish: true },
  { name: 'Twin Six', spokes: 6, width: 0.03, twin: true },
];
export const WRAPS = ['None', 'Flames', 'Tiger', 'Camo', 'Checker', 'Truck art', 'Honeycomb', 'Speed lines'];
// Number plates: [background, lettering].
export const PLATE_STYLES = [['White', '#f1efe6', '#16171a'], ['Yellow', '#f2c21a', '#16171a'], ['Black', '#111214', '#f1efe6'], ['Green', '#0b6b3a', '#f4f1e6'], ['Blue', '#123a8c', '#f4f1e6']]
  .map(([name, ...inks]) => ({ name, inks }));

// Every customisation slot: key in a car's build, garage tab, label, and its choices (names or a colour list).
// fitted: a part made for the code-built bodies; cars with a real 3D model do not offer it.
export const BUILD_OPTIONS = [
  { key: 'paint', tab: 'Paint', label: 'Body colour', colors: COLORS },
  { key: 'finish', tab: 'Paint', label: 'Finish', choices: FINISHES.map((f) => f.name) },
  { key: 'livery', fitted: true, tab: 'Paint', label: 'Livery', choices: ['None', 'Centre stripe', 'Two-tone lower', 'Stripe + two-tone', 'Contrast roof'] },
  { key: 'second', tab: 'Paint', label: 'Second colour', colors: COLORS },
  { key: 'wrap', tab: 'Paint', label: 'Wrap (uses the second colour)', choices: WRAPS },
  { key: 'front', fitted: true, tab: 'Body', label: 'Front bumper', choices: ['Stock', 'Sport splitter', 'Race splitter + canards'] },
  { key: 'skirts', fitted: true, tab: 'Body', label: 'Side skirts', choices: ['Stock', 'Sport', 'Carbon blades'] },
  { key: 'rear', fitted: true, tab: 'Body', label: 'Rear bumper', choices: ['Stock', 'Sport diffuser', 'Race diffuser'] },
  { key: 'wing', fitted: true, tab: 'Body', label: 'Spoiler', choices: ['None', 'Lip', 'Ducktail', 'Sport wing', 'GT wing', 'Big country wing'] },
  { key: 'hood', fitted: true, tab: 'Body', label: 'Bonnet', choices: ['Stock', 'Vented', 'Scoop', 'Carbon'] },
  { key: 'roof', fitted: true, tab: 'Body', label: 'Roof', choices: ['Body colour', 'Carbon black', 'Glass'] },
  { key: 'fenders', fitted: true, tab: 'Body', label: 'Fenders', choices: ['Stock', 'Wide arches'] },
  { key: 'exhaust', fitted: true, tab: 'Body', label: 'Exhaust', choices: ['Twin', 'Quad', 'Centre twin'] },
  { key: 'ride', fitted: true, tab: 'Body', label: 'Ride height', choices: ['Stock', 'Lowered', 'Slammed'] },
  { key: 'rims', fitted: true, tab: 'Wheels', label: 'Rims', choices: RIMS.map((r) => r.name) },
  { key: 'rimColor', tab: 'Wheels', label: 'Rim colour', colors: RIM_COLORS },
  { key: 'caliper', fitted: true, tab: 'Wheels', label: 'Brake calipers', colors: CALIPER_COLORS },
  { key: 'tyres', fitted: true, tab: 'Wheels', label: 'Tyre lettering', choices: ['Plain', 'White letters'] },
  { key: 'lamps', tab: 'Lights', label: 'Headlight colour', colors: LAMP_COLORS },
  { key: 'tint', tab: 'Lights', label: 'Window tint', colors: TINTS },
  { key: 'glow', tab: 'Lights', label: 'Underglow neon', colors: GLOW_COLORS },
  { key: 'flame', tab: 'Lights', label: 'Nitro flame', colors: NITRO_FLAMES },
  { key: 'plateStyle', fitted: true, tab: 'Lights', label: 'Number plate', choices: PLATE_STYLES.map((p) => p.name) },
  { key: 'engine', tab: 'Tune', label: 'Engine', choices: ['Stock', 'Street', 'Sport', 'Race'] },
  { key: 'turbo', tab: 'Tune', label: 'Turbo', choices: ['Stock', 'Street', 'Sport', 'Race'] },
  { key: 'tyreGrip', tab: 'Tune', label: 'Tyres', choices: ['Stock', 'Street', 'Sport', 'Race'] },
  { key: 'brakes', tab: 'Tune', label: 'Brakes', choices: ['Stock', 'Street', 'Sport', 'Race'] },
  { key: 'nitroKit', tab: 'Tune', label: 'Nitro kit', choices: ['Stock', 'Street', 'Sport', 'Race'] },
  { key: 'weight', tab: 'Tune', label: 'Weight reduction', choices: ['Stock', 'Street', 'Sport', 'Race'] },
];
export const BUILD_TABS = ['Paint', 'Body', 'Wheels', 'Lights', 'Tune'];

// Each tuning level multiplies these stats.
const TUNE_GAIN = {
  engine: { top: 0.03, accel: 0.04 }, turbo: { accel: 0.05 }, tyreGrip: { grip: 0.04 }, brakes: { brake: 0.08 },
  nitroKit: { nitro: 0.12 }, weight: { accel: 0.02, grip: 0.02 },
};

// A car's stats after its build's tuning levels. brake is a multiplier on braking force.
export function tunedStats(car, build) {
  const stats = { top: car.top, accel: car.accel, grip: car.grip, nitro: car.nitro, brake: 1 };
  for (const [part, gains] of Object.entries(TUNE_GAIN)) for (const [stat, gain] of Object.entries(gains)) stats[stat] *= 1 + gain * build[part];
  return stats;
}

// Single performance number shown in the garage, in the manner of a class rating.
export const rating = (s) => Math.round(s.top * 1.1 + s.accel * 22 + s.grip * 9 + s.nitro * 18);

export const CLASSES = ['Classic', 'Sport', 'Luxury', 'SUV', 'Supercar', 'Hypercar'];

// top: km/h, accel: m/s² at standstill, grip: cornering m/s², nitro: seconds of boost. voice: engine pitch.
// shape (defaults in car.js): L/W/H metres, hood and deck as fractions of length, rake of front and rear glass,
// nose: metres the bonnet drops to the front edge, belt: window-line height, ride: ground clearance,
// wheel: wheel radius, tail: deck height against the belt, haunch: extra rear width, mid: engine behind the seats,
// bow: metres the corners of the nose sweep back (the tail half as much).
// look: the factory build, overriding the default build below.
// Engine characters for the sound: voices are [wave, pitch ratio, level] (up to four), lump: how unevenly it fires (0..1),
// turbo: level of the whistle and blow-off hiss, pops: chance of exhaust crackle when lifting off or changing up.
export const ENGINES = {
  four: { name: 'Turbo four', voices: [['sawtooth', 1, 1], ['square', 2, 0.35], ['sawtooth', 0.5, 0.3]], lump: 0.15, turbo: 0.9, pops: 0.7 },
  six: { name: 'Straight six', voices: [['sawtooth', 1, 1], ['sawtooth', 1.5, 0.5], ['triangle', 3, 0.4]], lump: 0.05, turbo: 0.5, pops: 0.4 },
  flat6: { name: 'Flat six', voices: [['sawtooth', 1, 1], ['square', 1.5, 0.45], ['sawtooth', 3.02, 0.3]], lump: 0.1, turbo: 0.6, pops: 0.5 },
  v8: { name: 'V8', voices: [['sawtooth', 1, 1], ['square', 0.5, 0.7], ['sawtooth', 0.75, 0.4], ['sawtooth', 2.01, 0.25]], lump: 0.6, turbo: 0, pops: 0.6 },
  v8t: { name: 'Twin-turbo V8', voices: [['sawtooth', 1, 1], ['sawtooth', 2, 0.5], ['square', 4, 0.15], ['square', 0.5, 0.3]], lump: 0.2, turbo: 0.7, pops: 0.8 },
  v10: { name: 'V10', voices: [['sawtooth', 1, 1], ['sawtooth', 2.5, 0.5], ['triangle', 5, 0.35]], lump: 0.05, turbo: 0, pops: 0.5 },
  v12: { name: 'V12', voices: [['sawtooth', 1, 1], ['sawtooth', 2, 0.6], ['sawtooth', 3, 0.4], ['triangle', 6, 0.3]], lump: 0, turbo: 0, pops: 0.3 },
  w16: { name: 'Quad-turbo W16', voices: [['sawtooth', 0.5, 1], ['square', 1, 0.6], ['sawtooth', 1.5, 0.5], ['sawtooth', 2.02, 0.3]], lump: 0.35, turbo: 1, pops: 0.5 },
  ev: { name: 'Electric', voices: [['sine', 4, 0.6], ['sine', 8.03, 0.3], ['triangle', 12, 0.12]], lump: 0, turbo: 0, pops: 0 },
};
const ENGINE_OF = {
  saif: 'four', markhor: 'four', toofan94: 'six', cheetah02: 'six', bavarm: 'v8', bavarc: 'six', zarb: 'flat6', markhorr: 'six', lahori: 'v8', khyber: 'v8', sitara: 'v8', saifv: 'v12',
  sultangt: 'v12', sultans: 'v8', nawab: 'v12', badshah: 'v12', qila: 'v12', urano: 'v8t', pahar: 'v8', shaheen: 'v8t', shaheen12: 'v12', toofan: 'v12', cheetah: 'v8t', halqa: 'v10',
  bijli: 'ev', burraq: 'w16', burraqj: 'v8t', uqab: 'v12',
};
// Cars with a real 3D model (models.js); the rest are built in code from their shape.
const MODEL_OF = { burraq: 'hypercar', bijli: 'hypercar', uqab: 'endurance', burraqj: 'endurance', toofan: 'wedge', shaheen: 'wedge', pahar: 'rally', urano: 'rally' };
const car = (id, name, cls, blurb, top, accel, grip, nitro, plate, voice, shape, look = {}) => ({ id, name, class: cls, blurb, top, accel, grip, nitro, plate, voice, engine: ENGINE_OF[id], model: MODEL_OF[id], shape, look });
export const CARS = [
  car('saif', "Saif GT '89", 'Classic', 'Boxy 80s street sedan, rebuilt and turbocharged.', 300, 9, 25, 2.4, 'KHI 1989', 0.95,
    { bow: 0.07, L: 4.2, W: 1.66, H: 1.36, hood: 0.27, deck: 0.2, rakeF: 1.1, rakeR: 0.8, nose: 0.1, belt: 0.88, wheel: 0.3, grille: 'bar', lamps: 'box', rear: 'box' }, { wing: 1, paint: 0 }),
  car('markhor', "Markhor RS '95", 'Classic', 'Rally-bred 90s sedan with the tall wing.', 325, 10.4, 29, 2.8, 'ISB 1995', 1.05,
    { bow: 0.09, L: 4.35, W: 1.74, H: 1.38, hood: 0.28, deck: 0.19, rakeF: 1.3, rakeR: 1.0, nose: 0.14, belt: 0.88, wheel: 0.31, grille: 'bar', lamps: 'box', rear: 'box' }, { wing: 5, paint: 9, hood: 2, rimColor: 3 }),
  car('toofan94', "Toofan Turbo '94", 'Classic', '90s twin-turbo coupe. The tuner legend.', 345, 11.4, 30, 3.4, 'PSH 1994', 1.1,
    { L: 4.5, W: 1.8, H: 1.27, hood: 0.34, deck: 0.1, rakeF: 1.9, rakeR: 2.2, nose: 0.22, belt: 0.85, wheel: 0.32, grille: 'none', lamps: 'box', rear: 'round' }, { wing: 5, paint: 2 }),
  car('cheetah02', "Cheetah Z '02", 'Classic', '2000s sports coupe with a screaming six.', 340, 11.2, 31, 3.2, 'KHI 2002', 1.15,
    { L: 4.4, W: 1.82, H: 1.26, hood: 0.36, deck: 0.08, rakeF: 2.0, rakeR: 2.4, nose: 0.22, belt: 0.86, wheel: 0.33, grille: 'none', lamps: 'slit', rear: 'slit' }, { wing: 2, paint: 21 }),

  car('bavarm', 'Bavar M-Sport', 'Sport', 'German super saloon. Four doors, 300 plus.', 335, 11.6, 30, 3, 'LHR 550', 0.9,
    { L: 4.95, W: 1.9, H: 1.45, hood: 0.3, deck: 0.17, rakeF: 1.5, rakeR: 1.5, nose: 0.1, grille: 'twin', lamps: 'slit', rear: 'slit' }, { paint: 10, finish: 1, wing: 1 }),
  car('bavarc', 'Bavar Coupe RS', 'Sport', 'Track-ready German coupe with a carbon roof.', 342, 12, 32, 3, 'ISB 404', 0.95,
    { L: 4.8, W: 1.89, H: 1.38, hood: 0.33, deck: 0.11, rakeF: 1.6, rakeR: 2.2, nose: 0.12, grille: 'twin', lamps: 'slit', rear: 'slit' }, { paint: 4, roof: 1, wing: 2, front: 1 }),
  car('zarb', 'Zarb Turbo S', 'Sport', 'Rear-engined icon. Round lamps, endless traction.', 350, 13, 33, 3.2, 'KHI 911', 1.2,
    { L: 4.5, W: 1.9, H: 1.3, hood: 0.26, deck: 0.03, rakeF: 1.6, rakeR: 3.2, nose: 0.2, belt: 0.86, haunch: 0.06, grille: 'none', lamps: 'round', rear: 'bar' }, { paint: 21, finish: 1, wing: 3 }),
  car('markhorr', 'Markhor R-Spec', 'Sport', 'Japanese giant killer with four round tail lamps.', 348, 13.2, 33, 3.4, 'RWP 35', 1.0,
    { L: 4.7, W: 1.9, H: 1.37, hood: 0.32, deck: 0.1, rakeF: 1.6, rakeR: 2.0, nose: 0.12, grille: 'bar', lamps: 'slit', rear: 'round' }, { paint: 22, finish: 1, wing: 3, exhaust: 1 }),
  car('lahori', 'Lahori Stallion GT', 'Sport', 'Fastback muscle. Long bonnet, loud V8.', 330, 11.8, 28, 3.4, 'LHR 5000', 0.7,
    { L: 4.8, W: 1.92, H: 1.38, hood: 0.37, deck: 0.07, rakeF: 1.7, rakeR: 2.7, nose: 0.1, grille: 'bar', lamps: 'slit', rear: 'box' }, { paint: 9, livery: 1, second: 19, hood: 2, wing: 2 }),
  car('khyber', 'Khyber Jinn 800', 'Sport', 'Supercharged wide-body muscle saloon.', 338, 12.6, 27, 3.8, 'PSH 800', 0.65,
    { bow: 0.12, L: 5.0, W: 1.96, H: 1.42, hood: 0.36, deck: 0.14, rakeF: 1.4, rakeR: 1.6, nose: 0.06, grille: 'bar', lamps: 'round', rear: 'bar' }, { paint: 11, hood: 2, fenders: 1, wing: 1, exhaust: 1 }),
  car('sitara', 'Sitara GT-S', 'Sport', 'Long-nose German V8 grand tourer.', 345, 12.4, 31, 3.2, 'ISB 63', 0.75,
    { L: 4.55, W: 1.94, H: 1.29, hood: 0.42, deck: 0.04, rakeF: 1.9, rakeR: 2.4, nose: 0.14, belt: 0.86, haunch: 0.04, grille: 'oval', lamps: 'slit', rear: 'slit' }, { paint: 3, wing: 2 }),
  car('saifv', 'Saif Valour V12', 'Sport', 'British V12 grand tourer. Elegant and brutal.', 352, 12.2, 31, 3.4, 'KHI 007', 1.05,
    { L: 4.7, W: 1.94, H: 1.28, hood: 0.39, deck: 0.07, rakeF: 2.0, rakeR: 2.6, nose: 0.14, belt: 0.86, haunch: 0.04, grille: 'oval', lamps: 'slit', rear: 'bar' }, { paint: 6, finish: 1, wing: 1 }),

  car('sultangt', 'Sultan Grand Tourer W12', 'Luxury', 'Hand-built British coupe: mesh grille, four round lamps.', 340, 11.6, 29, 3.6, 'LHR 12', 0.8,
    { L: 4.85, W: 1.96, H: 1.4, hood: 0.34, deck: 0.09, rakeF: 1.5, rakeR: 2.4, nose: 0.06, belt: 0.93, haunch: 0.05, wheel: 0.37, grille: 'oval', lamps: 'quad', rear: 'round' }, { paint: 6, finish: 1, rims: 2, wing: 0 }),
  car('sultans', 'Sultan Flying Saloon', 'Luxury', 'The fastest drawing room on four wheels.', 335, 11, 28, 3.6, 'ISB 1', 0.8,
    { bow: 0.14, L: 5.3, W: 1.98, H: 1.48, hood: 0.3, deck: 0.16, rakeF: 1.3, rakeR: 1.4, nose: 0.05, belt: 0.95, wheel: 0.37, grille: 'oval', lamps: 'quad', rear: 'box' }, { paint: 10, finish: 1, rims: 2, wing: 0 }),
  car('nawab', 'Nawab Shahi', 'Luxury', 'Royal limousine with the tall chrome temple grille.', 320, 10.2, 26, 4, 'LHR 786', 0.6,
    { bow: 0.08, L: 5.8, W: 2.02, H: 1.64, hood: 0.3, deck: 0.15, rakeF: 0.9, rakeR: 0.7, nose: 0.02, belt: 1.04, ride: 0.19, wheel: 0.4, grille: 'tall', lamps: 'box', rear: 'box' }, { paint: 24, livery: 2, second: 21, rims: 5, wing: 0 }),
  car('badshah', 'Badshah Coupe', 'Luxury', 'Two-door royal fastback. Silent, then savage.', 330, 11, 27, 4, 'KHI 1', 0.6,
    { bow: 0.1, L: 5.3, W: 1.96, H: 1.5, hood: 0.33, deck: 0.05, rakeF: 1.2, rakeR: 2.6, nose: 0.02, belt: 1.0, wheel: 0.4, grille: 'tall', lamps: 'box', rear: 'box' }, { paint: 11, livery: 4, second: 21, rims: 5, wing: 0 }),

  car('qila', 'Nawab Qila', 'SUV', 'The royal fortress: a limousine on stilts.', 300, 10.4, 25, 4, 'ISB 4X4', 0.6,
    { bow: 0.07, L: 5.3, W: 2.02, H: 1.82, hood: 0.27, deck: 0, rakeF: 0.8, rakeR: 0.35, nose: 0.02, belt: 1.16, ride: 0.26, wheel: 0.42, grille: 'tall', lamps: 'box', rear: 'box' }, { paint: 19, rims: 5, wing: 0 }),
  car('urano', 'Toofan Urano', 'SUV', 'Italian super SUV with supercar manners.', 325, 12.2, 29, 3.6, 'KHI 650', 0.85,
    { L: 5.1, W: 2.0, H: 1.62, hood: 0.27, deck: 0, rakeF: 1.3, rakeR: 1.1, nose: 0.1, belt: 1.08, ride: 0.23, wheel: 0.42, grille: 'slim', lamps: 'slit', rear: 'slit' }, { paint: 3, wing: 1, front: 1 }),
  car('pahar', 'Sitara Pahar 4x4', 'SUV', 'Square-cut mountain climber with a twin-turbo V8.', 290, 11.4, 25, 3.4, 'GLT 4444', 0.7,
    { bow: 0.04, L: 4.8, W: 1.96, H: 1.95, hood: 0.27, deck: 0, rakeF: 0.25, rakeR: 0.05, nose: 0, belt: 1.22, ride: 0.3, wheel: 0.42, grille: 'bar', lamps: 'round', rear: 'box' }, { paint: 16, finish: 3, rims: 4, wing: 0, rimColor: 1 }),

  car('shaheen', 'Shaheen Rosso V8', 'Supercar', 'Mid-engined Italian thoroughbred in racing red.', 370, 14, 34, 3.6, 'LHR 488', 1.35,
    { bow: 0.26, L: 4.6, W: 1.96, H: 1.2, hood: 0.25, deck: 0.16, rakeF: 2.4, rakeR: 2.8, nose: 0.3, belt: 0.82, ride: 0.13, wheel: 0.36, haunch: 0.05, mid: true, grille: 'slim', lamps: 'slit', rear: 'round' }, { paint: 0, front: 1, rear: 1, wing: 1, caliper: 1 }),
  car('shaheen12', 'Shaheen Dodici', 'Supercar', 'Front-engined Italian V12. Opera at 9,000 rpm.', 378, 13.6, 33, 3.6, 'LHR 812', 1.4,
    { L: 4.66, W: 1.97, H: 1.27, hood: 0.41, deck: 0.05, rakeF: 2.1, rakeR: 2.6, nose: 0.2, belt: 0.85, ride: 0.14, wheel: 0.36, haunch: 0.05, grille: 'oval', lamps: 'slit', rear: 'round' }, { paint: 3, rear: 1, wing: 1, exhaust: 1 }),
  car('toofan', 'Toofan Aventa V12', 'Supercar', 'Razor-edged Italian wedge. Pure drama.', 385, 14.4, 34, 3.8, 'KHI 770', 1.25,
    { bow: 0.26, L: 4.8, W: 2.03, H: 1.14, hood: 0.22, deck: 0.2, rakeF: 3.0, rakeR: 3.0, nose: 0.3, belt: 0.78, ride: 0.12, wheel: 0.36, haunch: 0.04, mid: true, grille: 'slim', lamps: 'slit', rear: 'slit' }, { paint: 4, front: 2, rear: 2, wing: 3, exhaust: 2 }),
  car('cheetah', 'Cheetah LT', 'Supercar', 'British lightweight longtail. Surgical.', 380, 14.8, 36, 3.6, 'ISB 765', 1.3,
    { bow: 0.26, L: 4.6, W: 1.93, H: 1.19, hood: 0.24, deck: 0.15, rakeF: 2.5, rakeR: 2.8, nose: 0.3, belt: 0.8, ride: 0.12, wheel: 0.36, mid: true, grille: 'slim', lamps: 'slit', rear: 'bar' }, { paint: 2, front: 1, rear: 2, wing: 3, exhaust: 2 }),
  car('halqa', 'Halqa V10', 'Supercar', 'Everyday German supercar with a howling V10.', 365, 13.8, 34, 3.4, 'RWP 10', 1.3,
    { bow: 0.26, L: 4.43, W: 1.94, H: 1.24, hood: 0.25, deck: 0.15, rakeF: 2.3, rakeR: 2.6, nose: 0.24, belt: 0.84, ride: 0.14, wheel: 0.36, mid: true, grille: 'bar', lamps: 'slit', rear: 'slit' }, { paint: 22, finish: 3, rear: 1, wing: 1 }),
  car('bijli', 'Bijli EV-R', 'Supercar', 'Four-motor electric missile. Silent launch, instant torque.', 395, 16, 33, 3, 'KHI EV', 2.2,
    { bow: 0.26, L: 4.75, W: 1.99, H: 1.21, hood: 0.25, deck: 0.13, rakeF: 2.5, rakeR: 2.9, nose: 0.28, belt: 0.82, ride: 0.13, wheel: 0.36, mid: true, ev: true, grille: 'none', lamps: 'slit', rear: 'bar' }, { paint: 8, finish: 2, glow: 1, wing: 2 }),

  car('burraq', 'Burraq W16', 'Hypercar', 'Sixteen cylinders, four turbos, two-tone majesty.', 480, 15.6, 34, 4.4, 'KHI 1500', 0.85,
    { bow: 0.26, L: 4.55, W: 2.03, H: 1.21, hood: 0.25, deck: 0.14, rakeF: 2.3, rakeR: 2.6, nose: 0.26, belt: 0.84, ride: 0.12, wheel: 0.37, haunch: 0.05, mid: true, grille: 'oval', lamps: 'slit', rear: 'bar' }, { paint: 9, livery: 2, second: 24, rear: 2, wing: 2, exhaust: 2 }),
  car('burraqj', 'Burraq Jet RS', 'Hypercar', 'Swedish-style top speed monster with a giant wing.', 500, 16, 36, 4.5, 'ISB 500', 1.2,
    { bow: 0.26, L: 4.6, W: 2.03, H: 1.2, hood: 0.24, deck: 0.16, rakeF: 2.6, rakeR: 2.8, nose: 0.28, belt: 0.82, ride: 0.11, wheel: 0.37, mid: true, grille: 'slim', lamps: 'slit', rear: 'slit' }, { paint: 19, livery: 1, second: 2, front: 2, rear: 2, wing: 4, skirts: 2, exhaust: 2 }),
  car('uqab', 'Uqab Zenith', 'Hypercar', 'Le Mans racer with number plates. Lives in corners.', 455, 15.8, 40, 4, 'LHR 24', 1.45,
    { bow: 0.26, L: 4.7, W: 2.0, H: 1.12, hood: 0.22, deck: 0.18, rakeF: 2.8, rakeR: 3.0, nose: 0.3, belt: 0.76, ride: 0.1, wheel: 0.36, mid: true, grille: 'slim', lamps: 'slit', rear: 'bar' }, { paint: 6, finish: 3, front: 2, rear: 2, wing: 4, skirts: 2, hood: 1, roof: 1 }),
];

export const DEFAULT_BUILD = {
  paint: 0, finish: 0, livery: 0, second: 24, wrap: 0, plateStyle: 0, front: 0, skirts: 0, rear: 0, wing: 1, hood: 0, roof: 0, fenders: 0, exhaust: 0, ride: 0,
  rims: 0, rimColor: 0, caliper: 0, tyres: 0, lamps: 0, tint: 0, glow: 0, flame: 0,
  engine: 0, turbo: 0, tyreGrip: 0, brakes: 0, nitroKit: 0, weight: 0,
};
export const factoryBuild = (def) => ({ ...DEFAULT_BUILD, ...def.look });

export const DRIVERS = [
  { id: 'zaryab', name: 'Zaryab', city: 'Karachi', bio: 'Sea View street legend.', perk: '+15% nitro', color: '#f2b705', mods: { nitro: 1.15 } },
  { id: 'gul', name: 'Gul Khan', city: 'Peshawar', bio: 'Grew up on the mountain passes.', perk: '+8% grip', color: '#0b9a5c', mods: { grip: 1.08 } },
  { id: 'mehru', name: 'Mehru', city: 'Lahore', bio: 'Drag strip champion.', perk: '+6% acceleration', color: '#d8243c', mods: { accel: 1.06 } },
  { id: 'sher', name: 'Sher Dil', city: 'Gilgit', bio: 'Fearless on the long straights.', perk: '+4% top speed', color: '#37a6ff', mods: { top: 1.04 } },
  { id: 'anaya', name: 'Anaya', city: 'Islamabad', bio: 'Engineer who tunes her own cars.', perk: '+10% brakes, +4% grip', color: '#b04fc4', mods: { brake: 1.1, grip: 1.04 } },
  { id: 'jawad', name: 'Jawad', city: 'Quetta', bio: 'Drift king of the desert roads.', perk: 'Double drift and near-miss nitro', color: '#e8590c', mods: { bonus: 2 } },
];

// Named rivals. Each always drives their own car in their own colours; skill shifts their pace a little.
export const RIVALS = [
  { name: 'Bilal "Bijli" Sheikh', city: 'Karachi', line: 'Electric, silent and gone before you blink.', car: 'bijli', look: { paint: 8, finish: 2, glow: 1 }, skill: 0.02 },
  { name: 'Hamza Khan', city: 'Peshawar', line: 'Never lifts. Not for corners, not for you.', car: 'toofan', look: { paint: 4, glow: 3 }, skill: 0.03 },
  { name: 'Ayesha Malik', city: 'Lahore', line: 'The red car in your mirror, then in front.', car: 'shaheen', look: { paint: 0 }, skill: 0.04 },
  { name: 'Faraz Qureshi', city: 'Islamabad', line: 'Corporate lawyer by day, saloon racer by night.', car: 'bavarm', look: { paint: 24, finish: 4 }, skill: 0 },
  { name: 'Zoya Hussain', city: 'Karachi', line: 'Brakes later than anyone on Sea View.', car: 'cheetah', look: { paint: 13, finish: 1 }, skill: 0.03 },
  { name: 'Tariq Baloch', city: 'Quetta', line: 'Big engine, bigger smoke.', car: 'khyber', look: { paint: 2, livery: 1, second: 24 }, skill: -0.01 },
  { name: 'Nida Rizvi', city: 'Multan', line: 'Precise as a watchmaker.', car: 'zarb', look: { paint: 3 }, skill: 0.02 },
  { name: 'Kamran "KK" Butt', city: 'Faisalabad', line: 'Built his monster in his own workshop.', car: 'markhorr', look: { paint: 9, wing: 4, rimColor: 3 }, skill: 0.01 },
  { name: 'Sana Durrani', city: 'Swat', line: 'Knows every bend of the valley.', car: 'sitara', look: { paint: 5, finish: 1 }, skill: 0.01 },
  { name: 'Rustam Afridi', city: 'Khyber', line: 'The pass belongs to his SUV.', car: 'urano', look: { paint: 24, finish: 3, rimColor: 3 }, skill: 0 },
  { name: 'Sardar Jahangir', city: 'Lahore', line: 'Old money. Royal limousine. Do not scratch it.', car: 'nawab', look: {}, skill: -0.01 },
  { name: 'Mir Daniyal', city: 'Hunza', line: 'The king of the north. Nobody has beaten his W16.', car: 'burraq', look: {}, skill: 0.05 },
];

// Cruising speed range of each kind of traffic, km/h.
export const TRAFFIC_SPEED = { rickshaw: [45, 60], bike: [60, 85], bus: [55, 80], truck: [45, 70], van: [70, 90], car: [80, 120], pickup: [75, 110], container: [60, 85], tanker: [55, 80] };
// Traffic lanes as shares of half the road width: back for oncoming traffic, forth for traffic going the player's way.
export const lanesOf = (theme) => (theme.oneWay ? { back: [], forth: [-0.83, -0.5, -0.17, 0.17, 0.5, 0.83] } : { back: [-0.62], forth: [-0.22, 0.18] });
// Traffic further than this from the player (metres) is not drawn.
export const TRAFFIC_SIGHT = 380;


const SKY_DAY = 0x3d7fd9, SKY_NIGHT = 0x02040b;

// wobble: [waves per lap, fraction of radius, phase] shapes the loop. hills: [waves, metres, phase].
// rise/drop: metres the land climbs on the outside and falls on the inside of the loop.
// bazaars: [start, end, metres] stretches of the lap where stalls take over the inside edge of the road.
// places: [name, name in Urdu, km] for the green road signs. landmarks: [kind, lap fraction, side] (kinds are built in scenery.js).
// bridges: [start, end, kind] lap fractions carried over a river on a 'truss', 'arch', 'cable' or 'stay' bridge; gorge: its depth in metres.
// flyovers and footbridges: lap fractions where an elevated road or a pedestrian bridge crosses over the track.
// lanes: lanes painted on the road (4 unless given), oneWay: no oncoming traffic. sides: which sides of the road the city stands on
// (1 inside the loop, -1 outside), towers: distant skyscrapers of the skyline, neon: light strips on the barriers and lit bridge steel.
// tunnel: [start, end] lap fractions under a concrete gallery. houses: village clusters. snow: snowfall can be chosen here.
export const TRACKS = [
  { id: 'karachi', name: 'Karachi Sea View', blurb: 'Wide coastal boulevard. Flat and very fast.', radius: 600, width: 18,
    wobble: [[2, 0.18, 0.3], [3, 0.08, 2.1], [6, 0.025, 1]], hills: [],
    theme: { barrier: ['#c9a227', '#232326'], ground: 0x6b6a5e, far: 0xcdb98a, shoulder: 0x8a8578, rise: -3, drop: 0.5, rough: 0, base: 0x1b6f8c, baseY: -1.2, inner: 0x5d5c52,
      traffic: { count: 34, mix: ['rickshaw', 'rickshaw', 'bike', 'bike', 'bus', 'car', 'car', 'van', 'truck'] },
      trees: { kind: 'palm', count: 260, near: true }, buildings: 420, sides: [1], towers: 70, neon: true, bazaars: [[0.1, 0.2, 5], [0.43, 0.52, 5], [0.7, 0.82, 5]], lamps: 9, rocks: 0, peaks: 0,
      sky: { day: [SKY_DAY, 0xd9d6c6], night: [SKY_NIGHT, 0x1b2036] }, fog: [0.00075, 0.0011], town: 'KARACHI', motto: 'City of lights', places: [['CLIFTON', 'کلفٹن', 4], ['SADDAR', 'صدر', 9], ['HAWKE\'S BAY', 'ہاکس بے', 24]], landmarks: [['mausoleum', 0.31], ['clock', 0.61], ['wheel', 0.24, -1]],
      bridges: [[0.85, 0.895, 'cable']], gorge: 9, flyovers: [0.26, 0.56], footbridges: [0.05, 0.36, 0.66, 0.95],
      nightGlow: 1.4 } },
  { id: 'faisal', name: 'Shahrah-e-Faisal', blurb: 'Six-lane city highway under the towers. Heavy traffic.', radius: 840, width: 25,
    wobble: [[2, 0.2, 1.1], [3, 0.07, 0.4], [5, 0.03, 2]], hills: [[3, 3.5, 0.6]],
    theme: { barrier: ['#d5d2c8', '#232326'], ground: 0x57564f, far: 0x6a665c, shoulder: 0x7c7870, rise: 0.5, drop: 0.5, rough: 0, base: 0x4c4a44, baseY: -1.5, inner: 0x4d5a5e, lanes: 6, oneWay: true,
      traffic: { count: 84, mix: ['car', 'car', 'car', 'pickup', 'pickup', 'van', 'truck', 'container', 'container', 'tanker', 'bus', 'bike'] },
      trees: { kind: 'palm', count: 320, near: true }, buildings: 640, sides: [-1, 1], towers: 170, neon: true, lamps: 8, rocks: 0, peaks: 0,
      sky: { day: [SKY_DAY, 0xd9d6c6], night: [SKY_NIGHT, 0x1d2038] }, fog: [0.0006, 0.0009], town: 'KARACHI', motto: 'Shahrah-e-Faisal', places: [['SADDAR', 'صدر', 3], ['NURSERY', 'نرسری', 7], ['DRIGH ROAD', 'ڈرگ روڈ', 12], ['AIRPORT', 'ایئرپورٹ', 16]], landmarks: [['wheel', 0.47, 1]],
      bridges: [[0.2, 0.25, 'stay'], [0.68, 0.72, 'arch']], gorge: 10, flyovers: [0.4, 0.9], footbridges: [0.08, 0.33, 0.55, 0.8],
      nightGlow: 1.5 } },
  { id: 'naran', name: 'Naran-Kaghan', blurb: 'Alpine valley sweepers under snow peaks.', radius: 560, width: 15,
    wobble: [[2, 0.14, 1.2], [3, 0.12, 0.5], [5, 0.05, 2.2], [8, 0.02, 0.7]], hills: [[1, 38, 0.5], [3, 10, 1.4]],
    theme: { barrier: ['#d5d2c8', '#232326'], ground: 0x4f7a3a, far: 0x6d6f66, shoulder: 0x7c7668, rise: 95, drop: 30, rough: 16, snowLine: 105, base: 0x3d5a34, baseY: -90, inner: 0x2f7f93,
      traffic: { count: 10, mix: ['car', 'van', 'truck', 'bus', 'bike'] }, trees: { kind: 'pine', count: 1500 }, buildings: 0, lamps: 0, rocks: 260, peaks: 30, peakSnow: true,
      sky: { day: [0x2f74d6, 0xc4dcf0], night: [SKY_NIGHT, 0x101a30] }, fog: [0.0006, 0.001], town: 'NARAN', motto: 'Gateway to the lakes', places: [['NARAN', 'ناران', 3], ['BABUSAR TOP', 'بابوسر ٹاپ', 66], ['KAGHAN', 'کاغان', 21]], tunnel: [0.3, 0.335], snow: true, bridges: [[0.56, 0.6, 'arch'], [0.82, 0.85, 'truss']], gorge: 26,
      houses: { count: 110, clusters: 7, walls: [0xe9e2d2, 0xcfc6b2, 0x9a9488, 0xd8d2c4], roofs: [0xa8322a, 0x2f6b46, 0x2c5a8f, 0x8a8f96] },
      nightGlow: 1 } },
  { id: 'murree', name: 'Murree Hills', blurb: 'Tight, misty pine forest road.', radius: 430, width: 13,
    wobble: [[3, 0.14, 0.2], [5, 0.08, 1.7], [9, 0.035, 0.9], [13, 0.015, 2.5]], hills: [[2, 20, 1], [5, 4, 0.3]],
    theme: { barrier: ['#d5d2c8', '#232326'], ground: 0x3f6b34, far: 0x35582e, shoulder: 0x6f6a5c, rise: 60, drop: 45, rough: 12, base: 0x2e4a28, baseY: -80, inner: 0x35582e,
      traffic: { count: 9, mix: ['car', 'van', 'bus', 'bike', 'rickshaw'] }, trees: { kind: 'pine', count: 2600 }, buildings: 0, lamps: 30, rocks: 80, peaks: 22,
      sky: { day: [0x6f95c4, 0xc9d3d6], night: [SKY_NIGHT, 0x141b26] }, fog: [0.0022, 0.0026], town: 'MURREE', motto: 'Queen of the hills', places: [['MALL ROAD', 'مال روڈ', 2], ['PATRIATA', 'پتریاٹہ', 15], ['NATHIA GALI', 'نتھیا گلی', 32]], tunnel: [0.62, 0.665], snow: true, landmarks: [['mosque', 0.86]], bridges: [[0.22, 0.25, 'truss'], [0.4, 0.435, 'arch']], gorge: 22,
      houses: { count: 260, clusters: 10, walls: [0xe9e2d2, 0xd9cdb8, 0xb8b2a6, 0xf1ede2], roofs: [0xa8322a, 0x2f6b46, 0x8f2f2a, 0x4a6f8f, 0x8a8f96] },
      nightGlow: 1.1 } },
  { id: 'swat', name: 'Swat Valley', blurb: 'Flowing green valley beside the river.', radius: 520, width: 15,
    wobble: [[2, 0.12, 2.2], [4, 0.09, 0.4], [7, 0.035, 1.6]], hills: [[1, 18, 2], [4, 6, 0.5]],
    theme: { barrier: ['#d5d2c8', '#232326'], ground: 0x5f9440, far: 0x4c7a3a, shoulder: 0x807a68, rise: 70, drop: 18, rough: 10, snowLine: 80, base: 0x4c7a3a, baseY: -70, inner: 0x3a8fa0,
      traffic: { count: 10, mix: ['car', 'van', 'truck', 'bike', 'rickshaw'] }, trees: { kind: 'leaf', count: 1300 }, buildings: 0, lamps: 0, rocks: 120, peaks: 26, peakSnow: true,
      sky: { day: [SKY_DAY, 0xcfe3ee], night: [SKY_NIGHT, 0x101a2c] }, fog: [0.0007, 0.0011], town: 'SWAT', motto: 'The emerald valley', places: [['MINGORA', 'مینگورہ', 8], ['KALAM', 'کالام', 90], ['MALAM JABBA', 'مالم جبہ', 40]], snow: true, landmarks: [['mosque', 0.27]], bridges: [[0.08, 0.13, 'cable'], [0.66, 0.69, 'truss']], gorge: 20,
      houses: { count: 150, clusters: 8, walls: [0xe9e2d2, 0xcfc6b2, 0xa89f8f], roofs: [0x8a8f96, 0x2f6b46, 0xa8322a, 0x6b5a48] },
      nightGlow: 1 } },
  { id: 'khyber', name: 'Khyber Pass', blurb: 'Dry, rocky mountain pass with big climbs.', radius: 480, width: 14,
    wobble: [[2, 0.1, 0.8], [4, 0.11, 2.6], [7, 0.05, 0.2], [11, 0.02, 1.3]], hills: [[1, 40, 1.2], [3, 9, 2.1]],
    theme: { barrier: ['#d5d2c8', '#232326'], ground: 0xa58a5f, far: 0x8a6f4c, shoulder: 0x9a8a70, rise: 85, drop: 40, rough: 20, base: 0x8a6f4c, baseY: -100, inner: 0x94794f,
      traffic: { count: 10, mix: ['truck', 'truck', 'bus', 'van', 'car'] }, trees: { kind: 'leaf', count: 160 }, buildings: 0, lamps: 0, rocks: 700, peaks: 28,
      sky: { day: [0x4a86d0, 0xe3d3b0], night: [SKY_NIGHT, 0x1c1a22] }, fog: [0.0008, 0.0012], town: 'KHYBER', motto: 'Gateway of the frontier', places: [['LANDI KOTAL', 'لنڈی کوتل', 12], ['TORKHAM', 'طورخم', 30], ['JAMRUD', 'جمرود', 5]], tunnel: [0.44, 0.48], landmarks: [['gate', 0.12], ['fort', 0.72]], bridges: [[0.26, 0.3, 'arch'], [0.86, 0.89, 'truss']], gorge: 30,
      houses: { count: 70, clusters: 6, flat: true, walls: [0xb89a6e, 0xa58a5f, 0xc7ab80], roofs: [0x9a7f58, 0xa58a5f] },
      nightGlow: 1 } },
];

// Times of day. sun: direction to the sun or moon, light/power: its colour and strength, fill: sky light,
// env: strength of reflections, ground: brightness of the land in reflections, sky: [top, horizon] when the map's own colours are not used, glow: sunrise/sunset colour,
// lit: lamps, windows and headlights are on, dark: full night.
export const TIMES = {
  day: { name: 'Day', sun: [0.45, 0.7, 0.3], light: 0xfff1d6, power: 2.8, fill: 1.3, env: 0.7, ground: 0.45 },
  dawn: { name: 'Dawn', sun: [0.75, 0.2, -0.35], light: 0xffd0a8, power: 2, fill: 0.95, env: 0.65, ground: 0.35, sky: [0x4f74b8, 0xf0cdb0], glow: 0xffb27a },
  dusk: { name: 'Sunset', sun: [-0.8, 0.14, 0.3], light: 0xff9c5a, power: 1.9, fill: 0.8, env: 0.7, ground: 0.3, sky: [0x232a6e, 0xe8805e], glow: 0xff5a30, lit: true },
  night: { name: 'Night', sun: [-0.3, 0.55, -0.5], light: 0x9fb4ff, power: 1, fill: 2.4, env: 1.5, ground: 0.1, lit: true, dark: true },
};

// Weather. grip: tyre grip factor, fog: fog density factor, grey: how overcast the sky is (0..1), wet: road wetness (0..1),
// fall: what falls from the sky, storm: lightning, white: snow cover on the land (0..1).
export const WEATHERS = {
  clear: { name: 'Clear', grip: 1, fog: 1 },
  rain: { name: 'Rain', grip: 0.85, fog: 2.2, grey: 0.8, wet: 1, fall: 'rain', storm: true },
  fog: { name: 'Fog', grip: 0.96, fog: 5.5, grey: 0.6 },
  snow: { name: 'Snow', grip: 0.74, fog: 2.6, grey: 0.7, wet: 0.5, fall: 'snow', white: 0.85 },
};

export const DIFFICULTY = [
  { name: 'Easy', pace: 0.86 },
  { name: 'Medium', pace: 0.93 },
  { name: 'Hard', pace: 1 },
];

// Every way to play. goal is shown on the event card; stars come from the place or from the event's targets.
// lapped: the player chooses the laps, grid: a field of rivals, versus: one boss, timed: seconds on the clock.
export const MODES = {
  race: { name: 'Race', goal: 'Finish on the podium', lapped: true, grid: true },
  duel: { name: 'Duel', goal: 'Beat the boss one on one', lapped: true, versus: true },
  drag: { name: 'Drag race', goal: 'Launch on green and shift in the green zone over 800 m', versus: true },
  elimination: { name: 'Elimination', goal: 'Last place is knocked out every 22 seconds', grid: true },
  drift: { name: 'Drift', goal: 'Score drift points with the handbrake', lapped: true },
  pursuit: { name: 'Police pursuit', goal: 'Escape the police until the timer runs out', timed: 90 },
  checkpoint: { name: 'Checkpoint', goal: 'Reach each checkpoint before the clock hits zero', lapped: true },
  overtake: { name: 'Overtake', goal: 'Pass traffic vehicles before time runs out', timed: 90 },
  speedtrap: { name: 'Speed trap', goal: 'Hit the four speed traps of each lap flat out', lapped: true },
  rush: { name: 'Highway rush', goal: 'Weave through traffic at speed: near misses build the combo and the score', timed: 120 },
  trial: { name: 'Time trial', goal: 'Set your best lap on an empty road' },
  free: { name: 'Free ride', goal: 'Cruise the map: sound the horn under a gate to start its event, mind the speed cameras, lose the police' },
};

// Star targets of the score modes: drift points, vehicles overtaken, share of top speed held through the traps, rush score.
export const TARGETS = { drift: [700, 1800, 3500], overtake: [12, 20, 28], speedtrap: [0.5, 0.64, 0.76], rush: [25000, 60000, 110000] };
// Score: each stunt adds one step to the combo multiplier (up to COMBO_MAX); the combo ends COMBO_TIME seconds after the last stunt.
export const COMBO_MAX = 10, COMBO_TIME = 5;

// Career events in six chapters. boss: index into RIVALS for duels. All are open from the start.
// light and weather are keys of TIMES and WEATHERS. time: seconds on the clock in timed events.
const event = (mode, track, light, laps, rivals, difficulty, extra = {}) => ({ mode, track, light, weather: 'clear', laps, rivals, difficulty, traffic: mode !== 'drift' && mode !== 'drag', ...extra });
export const CHAPTERS = [
  { name: 'Karachi Nights', events: [
    event('race', 'karachi', 'day', 2, 3, 0), event('overtake', 'karachi', 'dusk', 0, 0, 0, { time: 90 }), event('drift', 'karachi', 'night', 2, 0, 0),
    event('speedtrap', 'karachi', 'night', 2, 0, 0), event('elimination', 'karachi', 'dusk', 0, 5, 0), event('duel', 'karachi', 'night', 2, 1, 1, { boss: 4 }) ] },
  { name: 'Hill Stations', events: [
    event('race', 'murree', 'day', 2, 4, 1), event('checkpoint', 'murree', 'day', 2, 0, 1, { weather: 'fog' }), event('drift', 'murree', 'night', 2, 0, 1),
    event('pursuit', 'murree', 'night', 0, 0, 1, { time: 80, weather: 'rain' }), event('race', 'swat', 'dawn', 3, 5, 1), event('duel', 'swat', 'day', 2, 1, 1, { boss: 8 }) ] },
  { name: 'Northern Run', events: [
    event('race', 'naran', 'day', 2, 5, 1), event('speedtrap', 'naran', 'dawn', 2, 0, 1), event('elimination', 'swat', 'dusk', 0, 6, 1, { weather: 'rain' }),
    event('checkpoint', 'naran', 'day', 2, 0, 1, { weather: 'snow' }), event('pursuit', 'naran', 'day', 0, 0, 2, { time: 100 }), event('duel', 'naran', 'night', 2, 1, 2, { boss: 2 }) ] },
  { name: 'Khyber Kings', events: [
    event('race', 'khyber', 'day', 3, 6, 2), event('overtake', 'khyber', 'dusk', 0, 0, 2, { time: 100 }), event('drift', 'khyber', 'night', 3, 0, 2),
    event('elimination', 'khyber', 'night', 0, 7, 2), event('pursuit', 'karachi', 'night', 0, 0, 2, { time: 120, weather: 'rain' }), event('duel', 'khyber', 'night', 3, 1, 2, { boss: 11 }) ] },
  { name: 'Storm Season', events: [
    event('race', 'karachi', 'dusk', 2, 5, 1, { weather: 'rain' }), event('drag', 'karachi', 'night', 0, 1, 1, { boss: 0 }), event('checkpoint', 'murree', 'dawn', 2, 0, 2, { weather: 'fog' }),
    event('race', 'naran', 'day', 2, 6, 2, { weather: 'snow' }), event('drag', 'khyber', 'dusk', 0, 1, 2, { boss: 7 }), event('duel', 'swat', 'night', 2, 1, 2, { boss: 9, weather: 'rain' }) ] },
  { name: 'Shahrah-e-Faisal', events: [
    event('rush', 'faisal', 'dusk', 0, 0, 1, { time: 120 }), event('race', 'faisal', 'night', 2, 5, 1), event('overtake', 'faisal', 'dusk', 0, 0, 2, { time: 90 }),
    event('speedtrap', 'faisal', 'night', 2, 0, 2), event('elimination', 'faisal', 'dusk', 0, 7, 2), event('duel', 'faisal', 'night', 2, 1, 2, { boss: 6 }) ] },
];
export const EVENTS = CHAPTERS.flatMap((chapter) => chapter.events);

// Settings of a one-off event of any mode. laps and rivals only count in the modes that have them.
export function customEvent(mode, track, light, weather, difficulty, laps = 2, rivals = 5) {
  const { lapped, grid, versus, timed } = MODES[mode];
  return {
    mode, track, light, weather, difficulty, traffic: !['trial', 'drift', 'drag'].includes(mode), laps: mode === 'trial' ? 3 : lapped ? laps : 0,
    rivals: grid ? rivals : versus ? 1 : 0, time: timed, boss: versus ? Math.floor(Math.random() * RIVALS.length) : undefined,
  };
}

// Weather that can be chosen on a map: snow only falls in the mountains.
export const weatherChoices = (track) => Object.keys(WEATHERS).filter((id) => id !== 'snow' || byId(TRACKS, track).theme.snow);

// The daily challenge: one event worked out from the date (YYYY-MM-DD), the same all day, paying DAILY_BONUS times the prize.
export function dailyEvent(date) {
  let seed = [...date].reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7) % 2147483647;
  const pick = (list) => list[(seed = (seed * 48271) % 2147483647) % list.length];
  const mode = pick(['race', 'elimination', 'drift', 'checkpoint', 'overtake', 'speedtrap', 'pursuit', 'drag', 'rush']), track = pick(TRACKS).id;
  return { ...customEvent(mode, track, pick(Object.keys(TIMES)), pick(weatherChoices(track)), 1), daily: date };
}
export const DAILY_BONUS = 3;

export const eventPrize = (index, stars) => (stars ? Math.round((1200 + 300 * index) * [0.4, 0.6, 1][stars - 1]) : 100);
export const QUICK_PRIZE = 500;
export const levelOf = (xp) => 1 + Math.floor(Math.sqrt(xp / 400));

// Lifetime achievements, checked against the saved stats after every event.
export const ACHIEVEMENTS = [
  ['First blood', 'Win a race', (s) => s.wins >= 1], ['Serial winner', 'Win 10 races', (s) => s.wins >= 10], ['Road warrior', 'Finish 25 events', (s) => s.events >= 25],
  ['300 club', 'Reach 300 km/h', (s) => s.topSpeed >= 300], ['400 club', 'Reach 400 km/h', (s) => s.topSpeed >= 400], ['Half a thousand', 'Reach 500 km/h', (s) => s.topSpeed >= 500],
  ['Needle threader', '50 near misses', (s) => s.nearMisses >= 50], ['Traffic surgeon', '250 near misses', (s) => s.nearMisses >= 250],
  ['Sideways', '10,000 drift points', (s) => s.drift >= 10000], ['Drift king', '100,000 drift points', (s) => s.drift >= 100000],
  ['Bully', '10 takedowns', (s) => s.takedowns >= 10], ['Wrecking ball', '50 takedowns', (s) => s.takedowns >= 50],
  ['Catch me', 'Escape the police', (s) => s.escapes >= 1], ['Most wanted', 'Escape the police 10 times', (s) => s.escapes >= 10],
  ['Tourist', 'Drive 100 km', (s) => s.distance >= 100], ['Shahrah legend', 'Drive 1,000 km', (s) => s.distance >= 1000],
  ['Collector', 'Earn 30 career stars', (s) => s.stars >= 30], ['Perfectionist', `Earn all ${EVENTS.length * 3} career stars`, (s) => s.stars >= EVENTS.length * 3],
  ['Storm chaser', 'Finish 10 events in rain, fog or snow', (s) => s.weather >= 10], ['Quarter-mile hero', 'Win 5 drag races', (s) => s.dragWins >= 5],
  ['Photographer', 'Save 5 photos in photo mode', (s) => s.photos >= 5], ['Regular', 'Complete 7 daily challenges', (s) => s.dailies >= 7],
  ['High roller', 'Score 50,000 in one event', (s) => s.bestScore >= 50000], ['Untouchable', 'Reach a x10 combo', (s) => s.bestCombo >= COMBO_MAX],
  ['Rocket start', '10 perfect starts', (s) => s.perfectStarts >= 10], ['Slipstreamer', 'Draft for 5 minutes in total', (s) => s.draft >= 300],
  ['On a roll', 'Clear all daily tasks 3 days running', (s) => s.bestStreak >= 3],
].map(([name, text, test]) => ({ name, text, test }));

// Photo mode looks: [name, CSS filter].
export const PHOTO_FILTERS = [['Natural', 'none'], ['Warm', 'sepia(0.35) saturate(1.3)'], ['Vivid', 'saturate(1.6) contrast(1.1)'], ['Cool', 'hue-rotate(-12deg) saturate(1.1) brightness(1.05)'], ['Noir', 'grayscale(1) contrast(1.2)']];

// Shown on the title screen; raise it with every release (and the ?v= on the style sheet link in index.html).
export const VERSION = '0.9.0';
export const CAMERAS = ['Chase', 'Far chase', 'Bonnet', 'Bumper', 'Cockpit'];
export const POLICE_CAR = 'bavarm';

export const byId = (list, id) => list.find((item) => item.id === id);
