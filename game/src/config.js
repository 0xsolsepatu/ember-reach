/* Ember Reach: every tuned number and fixed fact about the sector lives here. */

export const WORLD_SEED = 20261204;
export const WORLD_WIDTH = 4200;
export const WORLD_HEIGHT = 3000;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;

export const MISSION_SECONDS = 360;
export const SCAN_RANGE = 170;
export const SCAN_SECONDS = 2.2;
export const DOCK_RANGE = 150;
export const DOCK_SPEED = 70;
export const MINE_SPEED = 130;
export const FUEL_CACHE_RANGE = 46;

export const SHIP = {
  thrustAccel: 165,
  dragPerSecond: 0.22,
  maxSpeed: 340,
  radius: 14,
  fuelMax: 100,
  fuelBurnPerSecond: 5.5,
  hullMax: 100,
  oreMax: 60,
};

export const STAR = {
  name: 'Ember',
  x: 2100,
  y: 1500,
  radius: 150,
  flareRadius: 330,
  flareHullPerSecond: 4,
  flareFuelPerSecond: 3,
};

export const ORE_PRICE = 4;
export const FUEL_CACHE_AMOUNT = 30;

export const SCORE = {
  perData: 10,
  perCredit: 1,
  perSite: 25,
  perOre: 2,
};

export const RANKS = [
  { min: 1400, title: 'MASTER OF THE REACH' },
  { min: 900, title: 'CARTOGRAPHER' },
  { min: 500, title: 'SURVEYOR' },
  { min: 0, title: 'VOID DRIFTER' },
];

/* Planet and site facts: name, kind, colour, survey value, log line. */
export const PLANETS = [
  { id: 'cinder', name: 'Cinder', kind: 'planet', type: 'Volcanic world', x: 760, y: 620, radius: 64, color: '#e2572b', dark: '#7a2a12', data: 14, blurb: 'rivers of cooling basalt, sulphur vents' },
  { id: 'thale', name: 'Thale', kind: 'planet', type: 'Ocean world', x: 1450, y: 420, radius: 58, color: '#2f7fd0', dark: '#123f6e', data: 12, blurb: 'a single unbroken sea, storm cells' },
  { id: 'voss', name: 'Voss', kind: 'planet', type: 'Desert world', x: 3050, y: 560, radius: 52, color: '#d9a441', dark: '#7d5a1c', data: 10, blurb: 'dune seas, buried riverbeds' },
  { id: 'ilyra', name: 'Ilyra', kind: 'planet', type: 'Ice world', x: 3560, y: 1350, radius: 60, color: '#bfe3ee', dark: '#5f8fa3', data: 12, blurb: 'pressure ridges over a buried ocean' },
  { id: 'marrow', name: 'Marrow', kind: 'planet', type: 'Rocky world', x: 3100, y: 2380, radius: 56, color: '#9c7d64', dark: '#54402f', data: 10, blurb: 'crater chains, exposed iron veins' },
  { id: 'pell', name: 'Pell', kind: 'planet', type: 'Ringed gas giant', x: 1150, y: 2350, radius: 92, color: '#c98f5f', dark: '#6e4526', data: 16, blurb: 'banded storms, a bright ice ring', ring: true },
  { id: 'sable', name: 'Sable', kind: 'planet', type: 'Verdant world', x: 560, y: 2050, radius: 62, color: '#4da96b', dark: '#1f5233', data: 14, blurb: 'continent forests, river deltas' },
];

export const FIELDS = [
  { id: 'shattered', name: 'The Shattered Belt', kind: 'field', x: 2050, y: 780, radius: 190, rocks: 46 },
  { id: 'glimmer', name: 'Glimmer Drift', kind: 'field', x: 3400, y: 1900, radius: 160, rocks: 38 },
  { id: 'hollow', name: 'Hollow Stones', kind: 'field', x: 900, y: 1450, radius: 150, rocks: 34 },
];

export const DEPOT = {
  id: 'lantern',
  name: 'Lantern Depot',
  kind: 'depot',
  x: 2100,
  y: 2150,
  radius: 46,
};

export const ANOMALIES = [
  { id: 'hushed', name: 'The Hushed Signal', kind: 'anomaly', x: 2650, y: 1150, radius: 40, data: 20, blurb: 'a repeating signal in no known language' },
  { id: 'meridian', name: 'Wreck of the Meridian', kind: 'anomaly', x: 620, y: 1150, radius: 40, data: 20, blurb: 'a dead survey ship, logs intact' },
];

export const FUEL_CACHES = [
  { id: 'cache-a', x: 1750, y: 1050 },
  { id: 'cache-b', x: 2900, y: 1750 },
  { id: 'cache-c', x: 1250, y: 1750 },
];
