/* Ember Reach: the game loop, state machine and wiring. */

import { MISSION_SECONDS, DOCK_RANGE, DOCK_SPEED, SCORE, SHIP } from './config.js';
import { buildSector } from './world.js';
import { createShip, updateShip, shipSpeed, applyHazards, collectFuelCache, tryDock } from './ship.js';
import { createScan, updateScan, updateMining, computeScore } from './scan.js';
import { createLog, addLogEntry } from './log.js';
import { createSoundBank, unlockAudio, setThrustSound, playTone, playDiscoveryChime, playAlarm } from './audio.js';
import { createInput, attachInput, thrustDirection, scanHeld, consumeConfirm, consumeRestart } from './input.js';
import { drawGame, drawTitleScreen, drawEndScreen, cameraFor } from './render.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

/** A fresh game: new sector, new ship, empty log, title screen. */
function createGame() {
  return {
    state: 'title',
    sector: buildSector(),
    ship: createShip(),
    scan: createScan(),
    log: createLog(),
    input: createInput(),
    sound: createSoundBank(),
    particles: [],
    elapsed: 0,
    inFlare: false,
    dockDwell: 0,
    dockedUntil: 0,
    finalScore: 0,
    demo: false,
    nextMineLogAt: 10,
    lastScanBlip: 0,
    prevHull: SHIP.hullMax,
    lastFrame: 0,
  };
}

const game = createGame();
attachInput(game.input, canvas);
window.__emberReach = game;

function startMission() {
  unlockAudio(game.sound);
  game.state = 'playing';
  addLogEntry(game.log, 0, 'Launch — survey window open, 6:00 on the clock');
}

function endMission(lost) {
  game.state = 'over';
  game.finalScore = computeScore(game.ship, game.sector, SCORE);
  setThrustSound(game.sound, false);
  if (lost) playAlarm(game.sound);
  else playDiscoveryChime(game.sound);
}

function spawnThrustParticles(dt) {
  const ship = game.ship;
  if (!ship.thrusting) return;
  const back = ship.angle + Math.PI;
  game.particles.push({
    x: ship.x + Math.cos(back) * 14,
    y: ship.y + Math.sin(back) * 14,
    vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 30,
    vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 30,
    life: 0.5,
    maxLife: 0.5,
    size: 2 + Math.random() * 2,
    color: '#ffaa3c',
  });
}

function updateParticles(dt) {
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.life -= dt;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
}

function updatePlaying(dt, now) {
  const ship = game.ship;
  if (!game.demo) game.elapsed += dt;

  /* Click sets a waypoint on the sector map. */
  if (game.input.mouse.clicked) {
    game.input.mouse.clicked = false;
    const cam = cameraFor(ship, game.sector);
    game.input.waypoint = {
      x: game.input.mouse.x + cam.x,
      y: game.input.mouse.y + cam.y,
    };
  }

  if (!game.demo) {
    updateShip(ship, { thrustDirection: () => thrustDirection(game.input) }, dt, now);
    game.inFlare = applyHazards(ship, game.sector, dt, now);
    if (ship.hull < game.prevHull - 5) playAlarm(game.sound);
    game.prevHull = ship.hull;
    setThrustSound(game.sound, ship.thrusting);
    spawnThrustParticles(dt);

    const done = updateScan(game.scan, ship, game.sector, scanHeld(game.input), dt);
    if (done) {
      playDiscoveryChime(game.sound);
      addLogEntry(game.log, game.elapsed, `Surveyed ${done.name} — ${done.blurb} (+${done.data} Data)`);
    } else if (game.scan.active && now - game.lastScanBlip > 500) {
      game.lastScanBlip = now;
      playTone(game.sound, 880 + game.scan.progress * 440, 0.08, 'sine', 0.05);
    }

    const mined = updateMining(ship, game.sector, dt);
    if (mined > 0 && Math.floor(ship.ore) >= game.nextMineLogAt) {
      const field = game.sector.fields.find((f) => Math.hypot(ship.x - f.x, ship.y - f.y) < f.radius);
      addLogEntry(game.log, game.elapsed, `Mining ${field ? field.name : 'the belt'} — ore +10`);
      game.nextMineLogAt += 10;
    }

    const cache = collectFuelCache(ship, game.sector);
    if (cache) {
      playTone(game.sound, 660, 0.15, 'sine', 0.08);
      addLogEntry(game.log, game.elapsed, 'Fuel cache recovered (+30 fuel)');
    }

    const depot = game.sector.depot;
    const nearDepot = Math.hypot(ship.x - depot.x, ship.y - depot.y) < DOCK_RANGE;
    if (nearDepot && shipSpeed(ship) < DOCK_SPEED) {
      game.dockDwell += dt;
      if (game.dockDwell > 0.8) {
        const earned = tryDock(ship, game.sector, now);
        if (earned > 0) {
          playDiscoveryChime(game.sound);
          addLogEntry(game.log, game.elapsed, `Docked at Lantern Depot — refuelled, sold ore for ${earned} credits`);
          game.dockedUntil = now + 3000;
        }
        game.dockDwell = 0;
      }
    } else {
      game.dockDwell = 0;
    }
    ship.docked = now < game.dockedUntil;

    if (game.elapsed >= MISSION_SECONDS) {
      addLogEntry(game.log, game.elapsed, 'Survey window closed — mission complete');
      endMission(false);
      return;
    }
    if (ship.hull <= 0) {
      addLogEntry(game.log, game.elapsed, 'Hull failure — the Kestrel is lost');
      endMission(true);
      return;
    }
  } else {
    /* Demo mode (screenshots): the ship drifts, the scene stays put. */
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.docked = now < game.dockedUntil;
  }
  updateParticles(dt);
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - game.lastFrame) / 1000 || 0));
  game.lastFrame = now;
  if (game.state === 'title') {
    if (consumeConfirm(game.input) || game.input.mouse.clicked) {
      game.input.mouse.clicked = false;
      startMission();
    }
  } else if (game.state === 'playing') {
    updatePlaying(dt, now);
  } else if (game.state === 'over') {
    if (consumeRestart(game.input)) {
      const fresh = createGame();
      Object.assign(game, fresh, { input: game.input, sound: game.sound });
    }
  }
  if (game.input.keys.has('KeyM')) {
    game.input.keys.delete('KeyM');
    game.sound.muted = !game.sound.muted;
    setThrustSound(game.sound, false);
  }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (game.state === 'title') drawTitleScreen(ctx, game, now);
  else if (game.state === 'over') drawEndScreen(ctx, game);
  else drawGame(ctx, game, now);
  requestAnimationFrame(frame);
}

/* Screenshot presets: ?shot=1..4 renders a fixed mid-mission state. */
const shot = Number(new URLSearchParams(window.location.search).get('shot'));
if (shot >= 1 && shot <= 4 && applyShotPreset(game, shot)) {
  game.state = 'playing';
  unlockAudio(game.sound);
}
requestAnimationFrame(frame);
