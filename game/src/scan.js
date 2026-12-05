/* Ember Reach: scanning a site and mining an asteroid field. */

import { SCAN_RANGE, SCAN_SECONDS, MINE_SPEED, SHIP } from './config.js';
import { surveyableSites } from './world.js';

/** A fresh scan state: no target, no progress. */
export function createScan() {
  return { target: null, progress: 0, active: false };
}

/**
 * Advance the scan while the player holds the scan key near an unsurveyed site.
 * Returns the site whose survey just completed, or null.
 */
export function updateScan(scan, ship, sector, scanning, dt) {
  const inRange = surveyableSites(sector).find(
    (s) => !s.surveyed && Math.hypot(ship.x - s.x, ship.y - s.y) - s.radius < SCAN_RANGE,
  );
  scan.target = inRange ?? null;
  scan.active = scanning && inRange !== undefined;
  if (!scan.active) {
    scan.progress = Math.max(0, scan.progress - dt * 0.5);
    return null;
  }
  scan.progress += dt / SCAN_SECONDS;
  if (scan.progress >= 1) {
    const done = inRange;
    done.surveyed = true;
    ship.data += done.data;
    scan.progress = 0;
    scan.target = null;
    return done;
  }
  return null;
}

/**
 * Mine ore while drifting slowly inside an asteroid field.
 * Returns the ore gained this tick (0 when not mining).
 */
export function updateMining(ship, sector, dt) {
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MINE_SPEED || ship.ore >= SHIP.oreMax) return 0;
  for (const field of sector.fields) {
    if (Math.hypot(ship.x - field.x, ship.y - field.y) < field.radius) {
      const gain = Math.min(2 * dt, SHIP.oreMax - ship.ore);
      ship.ore += gain;
      return gain;
    }
  }
  return 0;
}

/** The ship's score from everything it has found and earned. */
export function computeScore(ship, sector, scoreRules) {
  const sites = surveyableSites(sector).filter((s) => s.surveyed).length;
  return Math.round(
    ship.data * scoreRules.perData +
    ship.credits * scoreRules.perCredit +
    sites * scoreRules.perSite +
    ship.ore * scoreRules.perOre,
  );
}
