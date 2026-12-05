/* Ember Reach: deterministic demo states for the screenshots (?shot=1..4).
   Each preset puts the ship, the resources and the log into a mid-mission state the
   game itself then renders — the screenshots are real renders of the game's code. */

import { addLogEntry } from './log.js';

/** Mark a site surveyed by id, so the log and the data figure agree. */
function markSurveyed(sector, id) {
  const site = [...sector.planets, ...sector.anomalies].find((s) => s.id === id);
  if (site) site.surveyed = true;
}

/** Seed a few drifting particles around the ship (ore sparks, discovery glints). */
function seedParticles(game, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const d = 20 + Math.random() * 60;
    game.particles.push({
      x: game.ship.x + Math.cos(a) * d,
      y: game.ship.y + Math.sin(a) * d,
      vx: Math.cos(a) * 12,
      vy: Math.sin(a) * 12,
      life: 1.2,
      maxLife: 1.2,
      size: 2 + Math.random() * 2,
      color,
    });
  }
}

function common(game, elapsed) {
  game.state = 'playing';
  game.demo = true;
  game.elapsed = elapsed;
  markSurveyed(game.sector, 'thale');
  markSurveyed(game.sector, 'sable');
  game.ship.data = 26;
  game.ship.credits = 120;
}

/**
 * Apply screenshot preset 1-4 to a fresh game. Returns true when the number named
 * a preset, false otherwise (the game then just plays from launch).
 */
export function applyShotPreset(game, n) {
  const ship = game.ship;
  if (n === 1) {
    /* Cover: mid-scan of Cinder, log already holding three finds. */
    common(game, 108);
    ship.x = 940;
    ship.y = 690;
    ship.vx = -14;
    ship.vy = 6;
    ship.angle = Math.atan2(620 - ship.y, 760 - ship.x);
    ship.fuel = 62;
    ship.hull = 88;
    ship.ore = 14;
    game.scan.target = game.sector.planets.find((p) => p.id === 'cinder');
    game.scan.progress = 0.68;
    game.scan.active = true;
    addLogEntry(game.log, 41, 'Surveyed Thale — a single unbroken sea (+12 Data)');
    addLogEntry(game.log, 73, 'Surveyed Sable — continent forests (+14 Data)');
    addLogEntry(game.log, 96, 'Fuel cache recovered (+30 fuel)');
    return true;
  }
  if (n === 2) {
    /* Mining the Shattered Belt, ore sparks around the hull. */
    common(game, 164);
    ship.x = 2050;
    ship.y = 780;
    ship.vx = 18;
    ship.vy = -10;
    ship.angle = -Math.PI / 2;
    ship.fuel = 74;
    ship.hull = 91;
    ship.ore = 23;
    addLogEntry(game.log, 41, 'Surveyed Thale — a single unbroken sea (+12 Data)');
    addLogEntry(game.log, 73, 'Surveyed Sable — continent forests (+14 Data)');
    addLogEntry(game.log, 141, 'Mining The Shattered Belt — ore +10');
    addLogEntry(game.log, 158, 'Mining The Shattered Belt — ore +10');
    seedParticles(game, '#ffd27f', 14);
    return true;
  }
  if (n === 3) {
    /* Docked at Lantern Depot: full tanks, ore sold. */
    common(game, 221);
    ship.x = 2100;
    ship.y = 2150;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = 100;
    ship.hull = 95;
    ship.ore = 0;
    ship.credits = 240;
    ship.data = 36;
    markSurveyed(game.sector, 'voss');
    ship.docked = true;
    game.dockedUntil = 999999;
    addLogEntry(game.log, 73, 'Surveyed Sable — continent forests (+14 Data)');
    addLogEntry(game.log, 150, 'Surveyed Voss — dune seas, buried riverbeds (+10 Data)');
    addLogEntry(game.log, 198, 'Docked at Lantern Depot — refuelled, sold 30 ore for 120 credits');
    return true;
  }
  if (n === 4) {
    /* The Hushed Signal surveyed: the anomaly pays off. */
    common(game, 287);
    ship.x = 2720;
    ship.y = 1220;
    ship.vx = -12;
    ship.vy = -8;
    ship.angle = Math.atan2(1150 - ship.y, 2650 - ship.x);
    ship.fuel = 48;
    ship.hull = 92;
    ship.ore = 8;
    ship.credits = 240;
    ship.data = 56;
    markSurveyed(game.sector, 'voss');
    markSurveyed(game.sector, 'hushed');
    addLogEntry(game.log, 150, 'Surveyed Voss — dune seas, buried riverbeds (+10 Data)');
    addLogEntry(game.log, 198, 'Docked at Lantern Depot — refuelled, sold 30 ore for 120 credits');
    addLogEntry(game.log, 279, 'Surveyed The Hushed Signal — a repeating signal (+20 Data)');
    seedParticles(game, '#7be3a8', 18);
    return true;
  }
  return false;
}
