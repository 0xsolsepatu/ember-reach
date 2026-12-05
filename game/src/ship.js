/* Ember Reach: the survey ship — thrust, drift, fuel, hull and docking. */

import { SHIP, STAR } from './config.js';

/** A fresh ship at the sector's launch point, nose toward the first planet. */
export function createShip() {
  return {
    x: 2100,
    y: 2650,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    fuel: SHIP.fuelMax,
    hull: SHIP.hullMax,
    ore: 0,
    data: 0,
    credits: 0,
    thrusting: false,
    invulnerableUntil: 0,
    docked: false,
    dockCooldownUntil: 0,
  };
}

/** Steer the ship: thrust in the given direction, burn fuel, drift with drag. */
export function updateShip(ship, input, dt, now) {
  const dir = input.thrustDirection();
  ship.thrusting = dir !== null && ship.fuel > 0;
  if (ship.thrusting) {
    ship.vx += Math.cos(dir) * SHIP.thrustAccel * dt;
    ship.vy += Math.sin(dir) * SHIP.thrustAccel * dt;
    ship.angle = dir;
    ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurnPerSecond * dt);
  }
  const drag = Math.exp(-SHIP.dragPerSecond * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(SHIP.radius, Math.min(4200 - SHIP.radius, ship.x));
  ship.y = Math.max(SHIP.radius, Math.min(3000 - SHIP.radius, ship.y));
  if (ship.x <= SHIP.radius || ship.x >= 4200 - SHIP.radius) ship.vx *= -0.4;
  if (ship.y <= SHIP.radius || ship.y >= 3000 - SHIP.radius) ship.vy *= -0.4;
  return ship;
}

/** The ship's speed in world units per second. */
export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}

/**
 * Damage from the star's flare zone and from asteroid hits. Returns true while the
 * ship is inside the flare ring, so the HUD can warn about it.
 */
export function applyHazards(ship, sector, dt, now) {
  const dStar = Math.hypot(ship.x - sector.star.x, ship.y - sector.star.y);
  const inFlare = dStar < STAR.flareRadius && dStar > STAR.radius + 10;
  if (inFlare) {
    ship.hull = Math.max(0, ship.hull - STAR.flareHullPerSecond * dt);
    ship.fuel = Math.max(0, ship.fuel - STAR.flareFuelPerSecond * dt);
  }
  if (dStar < STAR.radius + SHIP.radius) {
    ship.hull = Math.max(0, ship.hull - 30 * dt);
    const away = Math.atan2(ship.y - sector.star.y, ship.x - sector.star.x);
    ship.vx += Math.cos(away) * 220 * dt;
    ship.vy += Math.sin(away) * 220 * dt;
  }
  for (const field of sector.fields) {
    if (now < ship.invulnerableUntil) break;
    const dField = Math.hypot(ship.x - field.x, ship.y - field.y);
    if (dField > field.radius) continue;
    for (const rock of field.rocks) {
      const rx = field.x + rock.dx;
      const ry = field.y + rock.dy;
      if (Math.hypot(ship.x - rx, ship.y - ry) < rock.r + SHIP.radius) {
        ship.hull = Math.max(0, ship.hull - 10);
        ship.invulnerableUntil = now + 1;
        const away = Math.atan2(ship.y - ry, ship.x - rx);
        ship.vx += Math.cos(away) * 180;
        ship.vy += Math.sin(away) * 180;
        return inFlare;
      }
    }
  }
  return inFlare;
}

/** Pick up any fuel cache the ship flies through. Returns the cache taken, or null. */
export function collectFuelCache(ship, sector) {
  for (const cache of sector.caches) {
    if (cache.taken) continue;
    if (Math.hypot(ship.x - cache.x, ship.y - cache.y) < 46) {
      cache.taken = true;
      ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + 30);
      return cache;
    }
  }
  return null;
}

/**
 * Dock at Lantern Depot when slow and close: refuel to full and sell all ore.
 * Returns the credits earned, or 0 when no docking happened.
 */
export function tryDock(ship, sector, now) {
  const depot = sector.depot;
  const d = Math.hypot(ship.x - depot.x, ship.y - depot.y);
  if (d > 150 || shipSpeed(ship) > 70 || now < ship.dockCooldownUntil) return 0;
  ship.docked = true;
  ship.dockCooldownUntil = now + 2;
  ship.fuel = SHIP.fuelMax;
  const earned = ship.ore * 4;
  ship.credits += earned;
  ship.ore = 0;
  ship.vx *= 0.2;
  ship.vy *= 0.2;
  return earned;
}
