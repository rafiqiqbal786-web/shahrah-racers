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
];

// Every customisation slot: key in a car's build, garage tab, label, and its choices (names or a colour list).
export const BUILD_OPTIONS = [
  { key: 'paint', tab: 'Paint', label: 'Body colour', colors: COLORS },
  { key: 'finish', tab: 'Paint', label: 'Finish', choices: FINISHES.map((f) => f.name) },
  { key: 'livery', tab: 'Paint', label: 'Livery', choices: ['None', 'Centre stripe', 'Two-tone lower', 'Stripe + two-tone', 'Contrast roof'] },
  { key: 'second', tab: 'Paint', label: 'Second colour', colors: COLORS },
  { key: 'front', tab: 'Body', label: 'Front bumper', choices: ['Stock', 'Sport splitter', 'Race splitter + canards'] },
  { key: 'skirts', tab: 'Body', label: 'Side skirts', choices: ['Stock', 'Sport', 'Carbon blades'] },
  { key: 'rear', tab: 'Body', label: 'Rear bumper', choices: ['Stock', 'Sport diffuser', 'Race diffuser'] },
  { key: 'wing', tab: 'Body', label: 'Spoiler', choices: ['None', 'Lip', 'Ducktail', 'Sport wing', 'GT wing', 'Big country wing'] },
  { key: 'hood', tab: 'Body', label: 'Bonnet', choices: ['Stock', 'Vented', 'Scoop', 'Carbon'] },
  { key: 'roof', tab: 'Body', label: 'Roof', choices: ['Body colour', 'Carbon black', 'Glass'] },
  { key: 'fenders', tab: 'Body', label: 'Fenders', choices: ['Stock', 'Wide arches'] },
  { key: 'exhaust', tab: 'Body', label: 'Exhaust', choices: ['Twin', 'Quad', 'Centre twin'] },
  { key: 'ride', tab: 'Body', label: 'Ride height', choices: ['Stock', 'Lowered', 'Slammed'] },
  { key: 'rims', tab: 'Wheels', label: 'Rims', choices: RIMS.map((r) => r.name) },
  { key: 'rimColor', tab: 'Wheels', label: 'Rim colour', colors: RIM_COLORS },
  { key: 'caliper', tab: 'Wheels', label: 'Brake calipers', colors: CALIPER_COLORS },
  { key: 'tyres', tab: 'Wheels', label: 'Tyre lettering', choices: ['Plain', 'White letters'] },
  { key: 'lamps', tab: 'Lights', label: 'Headlight colour', colors: LAMP_COLORS },
  { key: 'tint', tab: 'Lights', label: 'Window tint', colors: TINTS },
  { key: 'glow', tab: 'Lights', label: 'Underglow neon', colors: GLOW_COLORS },
  { key: 'flame', tab: 'Lights', label: 'Nitro flame', colors: NITRO_FLAMES },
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
// wheel: wheel radius, tail: deck height against the belt, haunch: extra rear width, mid: engine behind the seats.
// look: the factory build, overriding the default build below.
const car = (id, name, cls, blurb, top, accel, grip, nitro, plate, voice, shape, look = {}) => ({ id, name, class: cls, blurb, top, accel, grip, nitro, plate, voice, shape, look });
export const CARS = [
  car('saif', "Saif GT '89", 'Classic', 'Boxy 80s street sedan, rebuilt and turbocharged.', 300, 9, 25, 2.4, 'KHI 1989', 0.95,
    { L: 4.2, W: 1.66, H: 1.36, hood: 0.27, deck: 0.2, rakeF: 1.1, rakeR: 0.8, nose: 0.1, belt: 0.88, wheel: 0.3, grille: 'bar', lamps: 'box', rear: 'box' }, { wing: 1, paint: 0 }),
  car('markhor', "Markhor RS '95", 'Classic', 'Rally-bred 90s sedan with the tall wing.', 325, 10.4, 29, 2.8, 'ISB 1995', 1.05,
    { L: 4.35, W: 1.74, H: 1.38, hood: 0.28, deck: 0.19, rakeF: 1.3, rakeR: 1.0, nose: 0.14, belt: 0.88, wheel: 0.31, grille: 'bar', lamps: 'box', rear: 'box' }, { wing: 5, paint: 9, hood: 2, rimColor: 3 }),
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
    { L: 5.0, W: 1.96, H: 1.42, hood: 0.36, deck: 0.14, rakeF: 1.4, rakeR: 1.6, nose: 0.06, grille: 'bar', lamps: 'round', rear: 'bar' }, { paint: 11, hood: 2, fenders: 1, wing: 1, exhaust: 1 }),
  car('sitara', 'Sitara GT-S', 'Sport', 'Long-nose German V8 grand tourer.', 345, 12.4, 31, 3.2, 'ISB 63', 0.75,
    { L: 4.55, W: 1.94, H: 1.29, hood: 0.42, deck: 0.04, rakeF: 1.9, rakeR: 2.4, nose: 0.14, belt: 0.86, haunch: 0.04, grille: 'oval', lamps: 'slit', rear: 'slit' }, { paint: 3, wing: 2 }),
  car('saifv', 'Saif Valour V12', 'Sport', 'British V12 grand tourer. Elegant and brutal.', 352, 12.2, 31, 3.4, 'KHI 007', 1.05,
    { L: 4.7, W: 1.94, H: 1.28, hood: 0.39, deck: 0.07, rakeF: 2.0, rakeR: 2.6, nose: 0.14, belt: 0.86, haunch: 0.04, grille: 'oval', lamps: 'slit', rear: 'bar' }, { paint: 6, finish: 1, wing: 1 }),

  car('sultangt', 'Sultan Grand Tourer W12', 'Luxury', 'Hand-built British coupe: mesh grille, four round lamps.', 340, 11.6, 29, 3.6, 'LHR 12', 0.8,
    { L: 4.85, W: 1.96, H: 1.4, hood: 0.34, deck: 0.09, rakeF: 1.5, rakeR: 2.4, nose: 0.06, belt: 0.93, haunch: 0.05, wheel: 0.37, grille: 'oval', lamps: 'quad', rear: 'round' }, { paint: 6, finish: 1, rims: 2, wing: 0 }),
  car('sultans', 'Sultan Flying Saloon', 'Luxury', 'The fastest drawing room on four wheels.', 335, 11, 28, 3.6, 'ISB 1', 0.8,
    { L: 5.3, W: 1.98, H: 1.48, hood: 0.3, deck: 0.16, rakeF: 1.3, rakeR: 1.4, nose: 0.05, belt: 0.95, wheel: 0.37, grille: 'oval', lamps: 'quad', rear: 'box' }, { paint: 10, finish: 1, rims: 2, wing: 0 }),
  car('nawab', 'Nawab Shahi', 'Luxury', 'Royal limousine with the tall chrome temple grille.', 320, 10.2, 26, 4, 'LHR 786', 0.6,
    { L: 5.8, W: 2.02, H: 1.64, hood: 0.3, deck: 0.15, rakeF: 0.9, rakeR: 0.7, nose: 0.02, belt: 1.04, ride: 0.19, wheel: 0.4, grille: 'tall', lamps: 'box', rear: 'box' }, { paint: 24, livery: 2, second: 21, rims: 5, wing: 0 }),
  car('badshah', 'Badshah Coupe', 'Luxury', 'Two-door royal fastback. Silent, then savage.', 330, 11, 27, 4, 'KHI 1', 0.6,
    { L: 5.3, W: 1.96, H: 1.5, hood: 0.33, deck: 0.05, rakeF: 1.2, rakeR: 2.6, nose: 0.02, belt: 1.0, wheel: 0.4, grille: 'tall', lamps: 'box', rear: 'box' }, { paint: 11, livery: 4, second: 21, rims: 5, wing: 0 }),

  car('qila', 'Nawab Qila', 'SUV', 'The royal fortress: a limousine on stilts.', 300, 10.4, 25, 4, 'ISB 4X4', 0.6,
    { L: 5.3, W: 2.02, H: 1.82, hood: 0.27, deck: 0, rakeF: 0.8, rakeR: 0.35, nose: 0.02, belt: 1.16, ride: 0.26, wheel: 0.42, grille: 'tall', lamps: 'box', rear: 'box' }, { paint: 19, rims: 5, wing: 0 }),
  car('urano', 'Toofan Urano', 'SUV', 'Italian super SUV with supercar manners.', 325, 12.2, 29, 3.6, 'KHI 650', 0.85,
    { L: 5.1, W: 2.0, H: 1.62, hood: 0.27, deck: 0, rakeF: 1.3, rakeR: 1.1, nose: 0.1, belt: 1.08, ride: 0.23, wheel: 0.42, grille: 'slim', lamps: 'slit', rear: 'slit' }, { paint: 3, wing: 1, front: 1 }),
  car('pahar', 'Sitara Pahar 4x4', 'SUV', 'Square-cut mountain climber with a twin-turbo V8.', 290, 11.4, 25, 3.4, 'GLT 4444', 0.7,
    { L: 4.8, W: 1.96, H: 1.95, hood: 0.27, deck: 0, rakeF: 0.25, rakeR: 0.05, nose: 0, belt: 1.22, ride: 0.3, wheel: 0.42, grille: 'bar', lamps: 'round', rear: 'box' }, { paint: 16, finish: 3, rims: 4, wing: 0, rimColor: 1 }),

  car('shaheen', 'Shaheen Rosso V8', 'Supercar', 'Mid-engined Italian thoroughbred in racing red.', 370, 14, 34, 3.6, 'LHR 488', 1.35,
    { L: 4.6, W: 1.96, H: 1.2, hood: 0.25, deck: 0.16, rakeF: 2.4, rakeR: 2.8, nose: 0.3, belt: 0.82, ride: 0.13, wheel: 0.36, haunch: 0.05, mid: true, grille: 'slim', lamps: 'slit', rear: 'round' }, { paint: 0, front: 1, rear: 1, wing: 1, caliper: 1 }),
  car('shaheen12', 'Shaheen Dodici', 'Supercar', 'Front-engined Italian V12. Opera at 9,000 rpm.', 378, 13.6, 33, 3.6, 'LHR 812', 1.4,
    { L: 4.66, W: 1.97, H: 1.27, hood: 0.41, deck: 0.05, rakeF: 2.1, rakeR: 2.6, nose: 0.2, belt: 0.85, ride: 0.14, wheel: 0.36, haunch: 0.05, grille: 'oval', lamps: 'slit', rear: 'round' }, { paint: 3, rear: 1, wing: 1, exhaust: 1 }),
  car('toofan', 'Toofan Aventa V12', 'Supercar', 'Razor-edged Italian wedge. Pure drama.', 385, 14.4, 34, 3.8, 'KHI 770', 1.25,
    { L: 4.8, W: 2.03, H: 1.14, hood: 0.22, deck: 0.2, rakeF: 3.0, rakeR: 3.0, nose: 0.3, belt: 0.78, ride: 0.12, wheel: 0.36, haunch: 0.04, mid: true, grille: 'slim', lamps: 'slit', rear: 'slit' }, { paint: 4, front: 2, rear: 2, wing: 3, exhaust: 2 }),
  car('cheetah', 'Cheetah LT', 'Supercar', 'British lightweight longtail. Surgical.', 380, 14.8, 36, 3.6, 'ISB 765', 1.3,
    { L: 4.6, W: 1.93, H: 1.19, hood: 0.24, deck: 0.15, rakeF: 2.5, rakeR: 2.8, nose: 0.3, belt: 0.8, ride: 0.12, wheel: 0.36, mid: true, grille: 'slim', lamps: 'slit', rear: 'bar' }, { paint: 2, front: 1, rear: 2, wing: 3, exhaust: 2 }),
  car('halqa', 'Halqa V10', 'Supercar', 'Everyday German supercar with a howling V10.', 365, 13.8, 34, 3.4, 'RWP 10', 1.3,
    { L: 4.43, W: 1.94, H: 1.24, hood: 0.25, deck: 0.15, rakeF: 2.3, rakeR: 2.6, nose: 0.24, belt: 0.84, ride: 0.14, wheel: 0.36, mid: true, grille: 'bar', lamps: 'slit', rear: 'slit' }, { paint: 22, finish: 3, rear: 1, wing: 1 }),
  car('bijli', 'Bijli EV-R', 'Supercar', 'Four-motor electric missile. Silent launch, instant torque.', 395, 16, 33, 3, 'KHI EV', 2.2,
    { L: 4.75, W: 1.99, H: 1.21, hood: 0.25, deck: 0.13, rakeF: 2.5, rakeR: 2.9, nose: 0.28, belt: 0.82, ride: 0.13, wheel: 0.36, mid: true, ev: true, grille: 'none', lamps: 'slit', rear: 'bar' }, { paint: 8, finish: 2, glow: 1, wing: 2 }),

  car('burraq', 'Burraq W16', 'Hypercar', 'Sixteen cylinders, four turbos, two-tone majesty.', 480, 15.6, 34, 4.4, 'KHI 1500', 0.85,
    { L: 4.55, W: 2.03, H: 1.21, hood: 0.25, deck: 0.14, rakeF: 2.3, rakeR: 2.6, nose: 0.26, belt: 0.84, ride: 0.12, wheel: 0.37, haunch: 0.05, mid: true, grille: 'oval', lamps: 'slit', rear: 'bar' }, { paint: 9, livery: 2, second: 24, rear: 2, wing: 2, exhaust: 2 }),
  car('burraqj', 'Burraq Jet RS', 'Hypercar', 'Swedish-style top speed monster with a giant wing.', 500, 16, 36, 4.5, 'ISB 500', 1.2,
    { L: 4.6, W: 2.03, H: 1.2, hood: 0.24, deck: 0.16, rakeF: 2.6, rakeR: 2.8, nose: 0.28, belt: 0.82, ride: 0.11, wheel: 0.37, mid: true, grille: 'slim', lamps: 'slit', rear: 'slit' }, { paint: 19, livery: 1, second: 2, front: 2, rear: 2, wing: 4, skirts: 2, exhaust: 2 }),
  car('uqab', 'Uqab Zenith', 'Hypercar', 'Le Mans racer with number plates. Lives in corners.', 455, 15.8, 40, 4, 'LHR 24', 1.45,
    { L: 4.7, W: 2.0, H: 1.12, hood: 0.22, deck: 0.18, rakeF: 2.8, rakeR: 3.0, nose: 0.3, belt: 0.76, ride: 0.1, wheel: 0.36, mid: true, grille: 'slim', lamps: 'slit', rear: 'bar' }, { paint: 6, finish: 3, front: 2, rear: 2, wing: 4, skirts: 2, hood: 1, roof: 1 }),
];

export const DEFAULT_BUILD = {
  paint: 0, finish: 0, livery: 0, second: 24, front: 0, skirts: 0, rear: 0, wing: 1, hood: 0, roof: 0, fenders: 0, exhaust: 0, ride: 0,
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
export const TRAFFIC_SPEED = { rickshaw: [45, 60], bike: [60, 85], bus: [55, 80], truck: [45, 70], van: [70, 90], car: [80, 120] };
export const TRAFFIC_LANES = [-0.62, -0.22, 0.18];


const SKY_DAY = 0x3d7fd9, SKY_NIGHT = 0x02040b;

// wobble: [waves per lap, fraction of radius, phase] shapes the loop. hills: [waves, metres, phase].
// rise/drop: metres the land climbs on the outside and falls on the inside of the loop.
// bazaars: [start, end, metres] stretches of the lap where stalls take over the inside edge of the road.
export const TRACKS = [
  { id: 'karachi', name: 'Karachi Sea View', blurb: 'Wide coastal boulevard. Flat and very fast.', radius: 600, width: 18,
    wobble: [[2, 0.18, 0.3], [3, 0.08, 2.1], [6, 0.025, 1]], hills: [],
    theme: { barrier: ['#c9a227', '#232326'], ground: 0x6b6a5e, far: 0xcdb98a, shoulder: 0x8a8578, rise: -3, drop: 0.5, rough: 0, base: 0x1b6f8c, baseY: -1.2, inner: 0x5d5c52,
      traffic: { count: 34, mix: ['rickshaw', 'rickshaw', 'bike', 'bike', 'bus', 'car', 'car', 'van', 'truck'] },
      trees: { kind: 'palm', count: 260, near: true }, buildings: 420, bazaars: [[0.1, 0.2, 5], [0.43, 0.52, 5], [0.7, 0.82, 5]], lamps: 9, rocks: 0, peaks: 0,
      sky: { day: [SKY_DAY, 0xd9d6c6], night: [SKY_NIGHT, 0x1b2036] }, fog: [0.00075, 0.0011], nightGlow: 1.4 } },
  { id: 'naran', name: 'Naran-Kaghan', blurb: 'Alpine valley sweepers under snow peaks.', radius: 560, width: 15,
    wobble: [[2, 0.14, 1.2], [3, 0.12, 0.5], [5, 0.05, 2.2], [8, 0.02, 0.7]], hills: [[1, 38, 0.5], [3, 10, 1.4]],
    theme: { barrier: ['#d5d2c8', '#232326'], ground: 0x4f7a3a, far: 0x6d6f66, shoulder: 0x7c7668, rise: 95, drop: 30, rough: 16, snowLine: 105, base: 0x3d5a34, baseY: -90, inner: 0x2f7f93,
      traffic: { count: 10, mix: ['car', 'van', 'truck', 'bus', 'bike'] }, trees: { kind: 'pine', count: 1500 }, buildings: 0, lamps: 0, rocks: 260, peaks: 30, peakSnow: true,
      sky: { day: [0x2f74d6, 0xc4dcf0], night: [SKY_NIGHT, 0x101a30] }, fog: [0.0006, 0.001], nightGlow: 1 } },
  { id: 'murree', name: 'Murree Hills', blurb: 'Tight, misty pine forest road.', radius: 430, width: 13,
    wobble: [[3, 0.14, 0.2], [5, 0.08, 1.7], [9, 0.035, 0.9], [13, 0.015, 2.5]], hills: [[2, 20, 1], [5, 4, 0.3]],
    theme: { barrier: ['#d5d2c8', '#232326'], ground: 0x3f6b34, far: 0x35582e, shoulder: 0x6f6a5c, rise: 60, drop: 45, rough: 12, base: 0x2e4a28, baseY: -80, inner: 0x35582e,
      traffic: { count: 9, mix: ['car', 'van', 'bus', 'bike', 'rickshaw'] }, trees: { kind: 'pine', count: 2600 }, buildings: 0, lamps: 30, rocks: 80, peaks: 22,
      sky: { day: [0x6f95c4, 0xc9d3d6], night: [SKY_NIGHT, 0x141b26] }, fog: [0.0022, 0.0026], nightGlow: 1.1 } },
  { id: 'swat', name: 'Swat Valley', blurb: 'Flowing green valley beside the river.', radius: 520, width: 15,
    wobble: [[2, 0.12, 2.2], [4, 0.09, 0.4], [7, 0.035, 1.6]], hills: [[1, 18, 2], [4, 6, 0.5]],
    theme: { barrier: ['#d5d2c8', '#232326'], ground: 0x5f9440, far: 0x4c7a3a, shoulder: 0x807a68, rise: 70, drop: 18, rough: 10, snowLine: 80, base: 0x4c7a3a, baseY: -70, inner: 0x3a8fa0,
      traffic: { count: 10, mix: ['car', 'van', 'truck', 'bike', 'rickshaw'] }, trees: { kind: 'leaf', count: 1300 }, buildings: 0, lamps: 0, rocks: 120, peaks: 26, peakSnow: true,
      sky: { day: [SKY_DAY, 0xcfe3ee], night: [SKY_NIGHT, 0x101a2c] }, fog: [0.0007, 0.0011], nightGlow: 1 } },
  { id: 'khyber', name: 'Khyber Pass', blurb: 'Dry, rocky mountain pass with big climbs.', radius: 480, width: 14,
    wobble: [[2, 0.1, 0.8], [4, 0.11, 2.6], [7, 0.05, 0.2], [11, 0.02, 1.3]], hills: [[1, 40, 1.2], [3, 9, 2.1]],
    theme: { barrier: ['#d5d2c8', '#232326'], ground: 0xa58a5f, far: 0x8a6f4c, shoulder: 0x9a8a70, rise: 85, drop: 40, rough: 20, base: 0x8a6f4c, baseY: -100, inner: 0x94794f,
      traffic: { count: 10, mix: ['truck', 'truck', 'bus', 'van', 'car'] }, trees: { kind: 'leaf', count: 160 }, buildings: 0, lamps: 0, rocks: 700, peaks: 28,
      sky: { day: [0x4a86d0, 0xe3d3b0], night: [SKY_NIGHT, 0x1c1a22] }, fog: [0.0008, 0.0012], nightGlow: 1 } },
];

export const DIFFICULTY = [
  { name: 'Easy', pace: 0.86 },
  { name: 'Medium', pace: 0.93 },
  { name: 'Hard', pace: 1 },
];

// Every way to play. goal is shown on the event card; stars come from the place or from the event's targets.
export const MODES = {
  race: { name: 'Race', goal: 'Finish on the podium' },
  duel: { name: 'Duel', goal: 'Beat the boss one on one' },
  elimination: { name: 'Elimination', goal: 'Last place is knocked out every 22 seconds' },
  drift: { name: 'Drift', goal: 'Score drift points with the handbrake' },
  pursuit: { name: 'Police pursuit', goal: 'Escape the police until the timer runs out' },
  checkpoint: { name: 'Checkpoint', goal: 'Reach each checkpoint before the clock hits zero' },
  overtake: { name: 'Overtake', goal: 'Pass traffic vehicles before time runs out' },
  speedtrap: { name: 'Speed trap', goal: 'Hit the four speed traps of each lap flat out' },
  trial: { name: 'Time trial', goal: 'Set your best lap on an empty road' },
  free: { name: 'Free drive', goal: 'Cruise with traffic, no rules' },
};

// Star targets of the score modes: drift points, vehicles overtaken, share of top speed held through the traps.
export const TARGETS = { drift: [700, 1800, 3500], overtake: [12, 20, 28], speedtrap: [0.5, 0.64, 0.76] };

// Career events in four chapters. boss: index into RIVALS for duels. All are open from the start.
const event = (mode, track, night, laps, rivals, difficulty, extra = {}) => ({ mode, track, night, laps, rivals, difficulty, traffic: mode !== 'drift', ...extra });
export const CHAPTERS = [
  { name: 'Karachi Nights', events: [
    event('race', 'karachi', false, 2, 3, 0), event('overtake', 'karachi', false, 0, 0, 0, { time: 90 }), event('drift', 'karachi', true, 2, 0, 0),
    event('speedtrap', 'karachi', true, 2, 0, 0), event('elimination', 'karachi', true, 0, 5, 0), event('duel', 'karachi', true, 2, 1, 1, { boss: 4 }) ] },
  { name: 'Hill Stations', events: [
    event('race', 'murree', false, 2, 4, 1), event('checkpoint', 'murree', false, 2, 0, 1), event('drift', 'murree', true, 2, 0, 1),
    event('pursuit', 'murree', true, 0, 0, 1, { time: 80 }), event('race', 'swat', false, 3, 5, 1), event('duel', 'swat', false, 2, 1, 1, { boss: 8 }) ] },
  { name: 'Northern Run', events: [
    event('race', 'naran', false, 2, 5, 1), event('speedtrap', 'naran', false, 2, 0, 1), event('elimination', 'swat', true, 0, 6, 1),
    event('checkpoint', 'naran', true, 2, 0, 1), event('pursuit', 'naran', false, 0, 0, 2, { time: 100 }), event('duel', 'naran', true, 2, 1, 2, { boss: 2 }) ] },
  { name: 'Khyber Kings', events: [
    event('race', 'khyber', false, 3, 6, 2), event('overtake', 'khyber', false, 0, 0, 2, { time: 100 }), event('drift', 'khyber', true, 3, 0, 2),
    event('elimination', 'khyber', true, 0, 7, 2), event('pursuit', 'karachi', true, 0, 0, 2, { time: 120 }), event('duel', 'khyber', true, 3, 1, 2, { boss: 11 }) ] },
];
export const EVENTS = CHAPTERS.flatMap((chapter) => chapter.events);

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
  ['Collector', 'Earn 30 career stars', (s) => s.stars >= 30], ['Perfectionist', 'Earn all 72 career stars', (s) => s.stars >= 72],
  ['Rocket start', '10 perfect starts', (s) => s.perfectStarts >= 10], ['Slipstreamer', 'Draft for 5 minutes in total', (s) => s.draft >= 300],
].map(([name, text, test]) => ({ name, text, test }));

export const CAMERAS = ['Chase', 'Far chase', 'Bonnet', 'Bumper'];
export const POLICE_CAR = 'bavarm';

export const byId = (list, id) => list.find((item) => item.id === id);
