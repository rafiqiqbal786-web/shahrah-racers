// All tunable game content: cars, drivers, maps, stages.

export const COLORS = [
  { name: 'Rooh Red', hex: 0xc8102e },
  { name: 'Indus Blue', hex: 0x1456c8 },
  { name: 'Emerald', hex: 0x0b7a4b },
  { name: 'Mango Yellow', hex: 0xf2b705 },
  { name: 'Sunset Orange', hex: 0xe8590c },
  { name: 'Pearl White', hex: 0xeeeeea },
  { name: 'Royal Purple', hex: 0x5b2a86 },
  { name: 'Midnight Black', hex: 0x15161a },
];

// top: km/h, accel: m/s² at standstill, grip: cornering m/s², nitro: seconds of boost.
// shape: L/W/H metres, hood and deck as fractions of length, rake of front and rear glass,
// nose: metres the bonnet drops from the windscreen base to the front edge.
export const CARS = [
  { id: 'saif', name: "Saif GT '89", blurb: 'Boxy 80s compact sedan. Light and eager.', top: 300, accel: 9, grip: 25, nitro: 2.4, plate: 'KHI 1989', price: 0,
    shape: { L: 4.2, W: 1.66, H: 1.36, hood: 0.27, deck: 0.2, rakeF: 1.1, rakeR: 0.8, wing: 'lip', nose: 0.17, bumper: 'black' } },
  { id: 'shaheen', name: "Shaheen Si '99", blurb: '90s sport hatch. Sharp turn-in.', top: 315, accel: 9.6, grip: 28, nitro: 2.6, plate: 'LHR 1999', price: 4000,
    shape: { L: 4.1, W: 1.7, H: 1.34, hood: 0.3, deck: 0.04, rakeF: 1.5, rakeR: 1.3, wing: 'lip', nose: 0.22, bumper: 'body' } },
  { id: 'markhor', name: "Markhor RS '95", blurb: 'Rally-bred sedan with a tall wing.', top: 335, accel: 10.6, grip: 29, nitro: 2.8, plate: 'ISB 1995', price: 9000,
    shape: { L: 4.35, W: 1.74, H: 1.38, hood: 0.28, deck: 0.19, rakeF: 1.3, rakeR: 1.0, wing: 'big', nose: 0.2, bumper: 'body' } },
  { id: 'bavar', name: "Bavar Sport '88", blurb: '80s German sport sedan. Balanced.', top: 345, accel: 10.2, grip: 28, nitro: 3, plate: 'KHI 1988', price: 15000,
    shape: { L: 4.6, W: 1.72, H: 1.37, hood: 0.3, deck: 0.21, rakeF: 1.2, rakeR: 0.9, wing: 'lip', nose: 0.16, bumper: 'black' } },
  { id: 'nawab', name: "Nawab Royale '85", blurb: 'Long luxury saloon with a monster engine.', top: 355, accel: 9.8, grip: 25, nitro: 3.6, plate: 'LHR 1985', price: 22000,
    shape: { L: 5.4, W: 1.9, H: 1.46, hood: 0.3, deck: 0.22, rakeF: 0.9, rakeR: 0.7, wing: 'none', nose: 0.1, bumper: 'black' } },
  { id: 'sultan', name: "Sultan GT '92", blurb: 'Grand tourer coupe. Heavy but relentless.', top: 370, accel: 10.8, grip: 27, nitro: 3.4, plate: 'ISB 1992', price: 32000,
    shape: { L: 5.0, W: 1.92, H: 1.36, hood: 0.34, deck: 0.16, rakeF: 1.5, rakeR: 1.6, wing: 'lip', nose: 0.18, bumper: 'body' } },
  { id: 'toofan', name: "Toofan Turbo '94", blurb: '90s turbo coupe. Loves the boost.', top: 390, accel: 12, grip: 30, nitro: 3.8, plate: 'PSH 1994', price: 45000,
    shape: { L: 4.5, W: 1.8, H: 1.27, hood: 0.34, deck: 0.1, rakeF: 1.9, rakeR: 2.2, wing: 'big', nose: 0.27, bumper: 'body' } },
  { id: 'cheetah', name: "Cheetah Z '02", blurb: '2000s sports coupe. The fastest thing on the road.', top: 410, accel: 13, grip: 32, nitro: 4, plate: 'KHI 2002', price: 60000,
    shape: { L: 4.4, W: 1.84, H: 1.22, hood: 0.36, deck: 0.08, rakeF: 2.1, rakeR: 2.4, wing: 'big', nose: 0.29, bumper: 'body' } },
];

export const DRIVERS = [
  { id: 'zaryab', name: 'Zaryab', city: 'Karachi', bio: 'Sea View street legend.', perk: '+15% nitro', color: '#f2b705', mods: { nitro: 1.15 } },
  { id: 'gul', name: 'Gul Khan', city: 'Peshawar', bio: 'Grew up on the mountain passes.', perk: '+8% grip', color: '#0b9a5c', mods: { grip: 1.08 } },
  { id: 'mehru', name: 'Mehru', city: 'Lahore', bio: 'Drag strip champion.', perk: '+6% acceleration', color: '#d8243c', mods: { accel: 1.06 } },
  { id: 'sher', name: 'Sher Dil', city: 'Gilgit', bio: 'Fearless on the long straights.', perk: '+4% top speed', color: '#37a6ff', mods: { top: 1.04 } },
];

// Cruising speed range of each kind of traffic, km/h.
export const TRAFFIC_SPEED = { rickshaw: [45, 60], bike: [60, 85], bus: [55, 80], truck: [45, 70], van: [70, 90], car: [80, 120] };
export const TRAFFIC_LANES = [-0.62, -0.22, 0.18];

export const RIVALS = ['Bilal', 'Hamza', 'Ayesha', 'Faraz', 'Zoya', 'Tariq', 'Nida'];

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

export const STAGES = [
  { track: 'karachi', night: false, laps: 2, rivals: 3, difficulty: 0 },
  { track: 'swat', night: false, laps: 2, rivals: 4, difficulty: 0 },
  { track: 'murree', night: false, laps: 2, rivals: 4, difficulty: 1 },
  { track: 'karachi', night: true, laps: 3, rivals: 5, difficulty: 1 },
  { track: 'naran', night: false, laps: 2, rivals: 5, difficulty: 1 },
  { track: 'khyber', night: false, laps: 2, rivals: 5, difficulty: 1 },
  { track: 'murree', night: true, laps: 3, rivals: 5, difficulty: 1 },
  { track: 'swat', night: true, laps: 3, rivals: 6, difficulty: 2 },
  { track: 'naran', night: true, laps: 3, rivals: 6, difficulty: 2 },
  { track: 'khyber', night: true, laps: 3, rivals: 7, difficulty: 2 },
];

export const stagePrize = (index) => 1500 + 500 * index;
export const PRIZE_SHARE = [1, 0.6, 0.4];
export const QUICK_PRIZE = 500;

export const byId = (list, id) => list.find((item) => item.id === id);
