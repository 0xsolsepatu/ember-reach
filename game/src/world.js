/* Ember Reach: builds the sector — star, planets, fields, depot, anomalies, caches. */

import { WORLD_SEED, WORLD_WIDTH, WORLD_HEIGHT, PLANETS, FIELDS, DEPOT, ANOMALIES, FUEL_CACHES, STAR } from './config.js';
import { makeRng, range } from './random.js';

/**
 * Build the whole sector from the fixed seed. The layout is hand-placed in config.js;
 * the generator only varies surface detail (craters, bands, rock placement) so the
 * sector reads the same every run but no two planets look alike.
 */
export function buildSector() {
  const rng = makeRng(WORLD_SEED);
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    const count = 90 - layer * 20;
    for (let i = 0; i < count; i++) {
      stars.push({
        x: rng() * WORLD_WIDTH,
        y: rng() * WORLD_HEIGHT,
        r: range(rng, 0.6, 1.8 - layer * 0.4),
        layer,
        twinkle: range(rng, 0, Math.PI * 2),
      });
    }
  }
  const nebulae = [];
  const nebulaColors = ['#1b2a55', '#3a1b4d', '#123a33', '#4d2a1b'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      r: range(rng, 320, 620),
      color: nebulaColors[i % nebulaColors.length],
    });
  }
  const planets = PLANETS.map((p) => ({
    ...p,
    surveyed: false,
    craters: Array.from({ length: 7 }, () => ({
      dx: range(rng, -0.6, 0.6) * p.radius,
      dy: range(rng, -0.6, 0.6) * p.radius,
      r: range(rng, 4, 12),
    })),
    bands: Array.from({ length: 4 }, () => ({
      dy: range(rng, -0.7, 0.7) * p.radius,
      h: range(rng, 5, 12),
    })),
  }));
  const fields = FIELDS.map((f) => ({
    ...f,
    rocks: Array.from({ length: f.rocks }, () => ({
      dx: range(rng, -1, 1) * f.radius * 0.9,
      dy: range(rng, -1, 1) * f.radius * 0.9,
      r: range(rng, 3, 9),
      spin: range(rng, -0.6, 0.6),
      angle: range(rng, 0, Math.PI * 2),
    })),
  }));
  const anomalies = ANOMALIES.map((a) => ({ ...a, surveyed: false }));
  const caches = FUEL_CACHES.map((c) => ({ ...c, taken: false }));
  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    star: { ...STAR },
    stars,
    nebulae,
    planets,
    fields,
    depot: { ...DEPOT },
    anomalies,
    caches,
  };
}

/** Every surveyable site in the sector: planets first, then anomalies. */
export function surveyableSites(sector) {
  return [...sector.planets, ...sector.anomalies];
}

/** The nearest site of any kind to a point, with its distance. */
export function nearestSite(sector, x, y) {
  let best = null;
  let bestD = Infinity;
  const consider = (site) => {
    const d = Math.hypot(site.x - x, site.y - y) - site.radius;
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  };
  for (const p of sector.planets) consider(p);
  for (const a of sector.anomalies) consider(a);
  for (const f of sector.fields) consider(f);
  consider(sector.depot);
  return { site: best, distance: bestD };
}

/** How many sites have been surveyed so far. */
export function surveyedCount(sector) {
  return surveyableSites(sector).filter((s) => s.surveyed).length;
}

/** How many sites there are to survey in total. */
export function totalSites(sector) {
  return surveyableSites(sector).length;
}
