/* Ember Reach: everything drawn — sector, ship, HUD, minimap, log and screens. */

import { VIEW_WIDTH, VIEW_HEIGHT, STAR, MISSION_SECONDS, RANKS } from './config.js';
import { missionClock } from './log.js';
import { surveyedCount, totalSites } from './world.js';
import { computeScore } from './scan.js';
import { SCORE } from './config.js';

const PANEL = 'rgba(6, 12, 26, 0.95)';
const PANEL_EDGE = 'rgba(127, 212, 255, 0.45)';
const INK = '#dfe9ff';
const DIM = '#8fa3c8';
const GOLD = '#ffd27f';
const GREEN = '#7be3a8';
const RED = '#ff6b5e';
const CYAN = '#7fd4ff';

/** The HUD panels' rectangles this frame, so world labels are never drawn under them. */
let hudRects = [];

/** True when a label's box would sit under a HUD panel (rects expanded slightly). */
function labelBoxHidden(x0, y0, x1, y1) {
  for (const r of hudRects) {
    const rx0 = r.x - 6;
    const ry0 = r.y - 6;
    const rx1 = r.x + r.w + 6;
    const ry1 = r.y + r.h + 6;
    if (x0 <= rx1 && x1 >= rx0 && y0 <= ry1 && y1 >= ry0) return true;
  }
  return false;
}
export function cameraFor(ship, sector) {
  const x = Math.max(VIEW_WIDTH / 2, Math.min(sector.width - VIEW_WIDTH / 2, ship.x));
  const y = Math.max(VIEW_HEIGHT / 2, Math.min(sector.height - VIEW_HEIGHT / 2, ship.y));
  return { x: x - VIEW_WIDTH / 2, y: y - VIEW_HEIGHT / 2 };
}

function toScreen(cam, x, y) {
  return { x: x - cam.x, y: y - cam.y };
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, fraction, color) {
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * Math.min(1, Math.max(0, fraction))), h, 4);
  ctx.fill();
}

function label(ctx, text, x, y, size, color, weight) {
  ctx.font = `${weight || '600'} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color || INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y);
}

/** Draw the whole playing view: sector, ship, HUD, minimap and log. */
export function drawGame(ctx, game, now) {
  const { sector, ship } = game;
  const cam = cameraFor(ship, sector);
  const logH = 34 + game.log.length * 20;
  hudRects = [
    { x: 14, y: 14, w: 330, h: 118 },
    { x: VIEW_WIDTH / 2 - 130, y: 14, w: 260, h: 62 },
    { x: VIEW_WIDTH - 238, y: 14, w: 224, h: 160 },
    { x: 14, y: VIEW_HEIGHT - logH - 14, w: 430, h: logH },
    { x: 700, y: VIEW_HEIGHT - 60, w: 580, h: 60 },
  ];
  drawSpace(ctx, sector, cam, now);
  drawStar(ctx, sector, cam, now);
  drawFuelCaches(ctx, sector, cam, now);
  drawFields(ctx, sector, cam, now);
  drawDepot(ctx, sector, cam, now);
  for (const planet of sector.planets) drawPlanet(ctx, planet, cam, now);
  for (const anomaly of sector.anomalies) drawAnomaly(ctx, anomaly, cam, now);
  drawWaypoint(ctx, game, cam);
  drawParticles(ctx, game, cam);
  drawShip(ctx, ship, cam, now);
  drawScan(ctx, game, cam);
  drawHud(ctx, game, now);
  drawMinimap(ctx, game);
  drawLogPanel(ctx, game);
  drawHints(ctx, game);
  drawWarnings(ctx, game, now);
}

function drawSpace(ctx, sector, cam, now) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  g.addColorStop(0, '#070b1a');
  g.addColorStop(1, '#04060f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  for (const neb of sector.nebulae) {
    const p = toScreen({ x: cam.x * 0.3, y: cam.y * 0.3 }, neb.x, neb.y);
    const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, neb.r);
    rg.addColorStop(0, neb.color + '55');
    rg.addColorStop(1, neb.color + '00');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const star of sector.stars) {
    const parallax = 0.25 + star.layer * 0.25;
    const p = toScreen({ x: cam.x * parallax, y: cam.y * parallax }, star.x, star.y);
    if (p.x < -4 || p.x > VIEW_WIDTH + 4 || p.y < -4 || p.y > VIEW_HEIGHT + 4) continue;
    const tw = 0.6 + 0.4 * Math.sin(now / 700 + star.twinkle);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, star.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

function drawStar(ctx, sector, cam, now) {
  const s = sector.star;
  const p = toScreen(cam, s.x, s.y);
  const pulse = 1 + 0.02 * Math.sin(now / 500);
  const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, s.radius * 2.4);
  g.addColorStop(0, 'rgba(255, 190, 90, 0.85)');
  g.addColorStop(0.35, 'rgba(255, 120, 40, 0.35)');
  g.addColorStop(1, 'rgba(255, 120, 40, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, s.radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb85e';
  ctx.beginPath();
  ctx.arc(p.x, p.y, s.radius * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath();
  ctx.arc(p.x, p.y, s.radius * 0.62 * pulse, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 110, 60, 0.5)';
  ctx.setLineDash([8, 10]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(p.x, p.y, STAR.flareRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  if (p.x > 120 && p.x < VIEW_WIDTH - 40 && !labelBoxHidden(p.x - 62, p.y - STAR.flareRadius - 22, p.x + 120, p.y - STAR.flareRadius - 8)) {
    label(ctx, 'EMBER — flare zone', p.x - 62, p.y - STAR.flareRadius - 10, 12, '#ffb27a');
  }
}

function drawFuelCaches(ctx, sector, cam, now) {
  for (const cache of sector.caches) {
    if (cache.taken) continue;
    const p = toScreen(cam, cache.x, cache.y);
    const bob = Math.sin(now / 400 + cache.x) * 3;
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y + bob, 12, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('F', p.x, p.y + bob + 5);
    if (!labelBoxHidden(p.x - 20, p.y + bob + 18, p.x + 20, p.y + bob + 32)) label(ctx, 'FUEL', p.x - 16, p.y + bob + 30, 11, GOLD);
  }
}

function drawFields(ctx, sector, cam, now) {
  for (const field of sector.fields) {
    const p = toScreen(cam, field.x, field.y);
    ctx.strokeStyle = 'rgba(160, 170, 190, 0.25)';
    ctx.setLineDash([4, 8]);
    ctx.beginPath();
    ctx.arc(p.x, p.y, field.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    for (const rock of field.rocks) {
      const rp = toScreen(cam, field.x + rock.dx, field.y + rock.dy);
      if (rp.x < -12 || rp.x > VIEW_WIDTH + 12 || rp.y < -12 || rp.y > VIEW_HEIGHT + 12) continue;
      ctx.save();
      ctx.translate(rp.x, rp.y);
      ctx.rotate(rock.angle + now * 0.0002 * rock.spin);
      ctx.fillStyle = '#8d97a8';
      ctx.beginPath();
      ctx.moveTo(-rock.r, -rock.r * 0.6);
      ctx.lineTo(rock.r * 0.7, -rock.r);
      ctx.lineTo(rock.r, rock.r * 0.5);
      ctx.lineTo(-rock.r * 0.5, rock.r);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    if (!labelBoxHidden(p.x - field.radius * 0.5, p.y - field.radius - 20, p.x + field.radius * 0.5, p.y - field.radius - 6)) {
      label(ctx, field.name, p.x - field.radius * 0.5, p.y - field.radius - 8, 12, DIM);
    }
  }
}

function drawDepot(ctx, sector, cam, now) {
  const d = sector.depot;
  const p = toScreen(cam, d.x, d.y);
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, d.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#0e2a3d';
  ctx.beginPath();
  ctx.arc(p.x, p.y, d.radius - 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = CYAN;
  ctx.fillRect(p.x - 22, p.y - 5, 44, 10);
  ctx.fillRect(p.x - 5, p.y - 22, 10, 44);
  ctx.beginPath();
  ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
  ctx.fill();
  if (!labelBoxHidden(p.x - 160, p.y + d.radius + 4, p.x + 160, p.y + d.radius + 20)) {
    label(ctx, 'LANTERN DEPOT — dock slow to refuel + sell ore', p.x - 150, p.y + d.radius + 18, 12, CYAN);
  }
}

function drawPlanet(ctx, planet, cam, now) {
  const p = toScreen(cam, planet.x, planet.y);
  if (p.x < -planet.radius - 160 || p.x > VIEW_WIDTH + planet.radius + 160 ||
      p.y < -planet.radius - 80 || p.y > VIEW_HEIGHT + planet.radius + 80) return;
  if (planet.ring) {
    ctx.strokeStyle = 'rgba(220, 190, 150, 0.7)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, planet.radius * 1.7, planet.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  const g = ctx.createRadialGradient(
    p.x - planet.radius * 0.35, p.y - planet.radius * 0.4, planet.radius * 0.1,
    p.x, p.y, planet.radius,
  );
  g.addColorStop(0, planet.color);
  g.addColorStop(1, planet.dark);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  for (const crater of planet.craters) {
    ctx.beginPath();
    ctx.arc(p.x + crater.dx, p.y + crater.dy, crater.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (const band of planet.bands) {
    ctx.fillRect(p.x - planet.radius, p.y + band.dy, planet.radius * 2, band.h);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(p.x, p.y, planet.radius, 0, Math.PI * 2);
  ctx.stroke();
  const nameY = p.y - planet.radius - 26;
  const labelAbove = p.y - planet.radius - 44 > 100;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  if (labelAbove) {
    if (!labelBoxHidden(p.x - 60, nameY - 16, p.x + 60, nameY + 18)) {
      ctx.fillText(planet.name.toUpperCase(), p.x, nameY);
      label(ctx, planet.type, p.x - 40, nameY + 16, 11, DIM);
    }
  } else if (!labelBoxHidden(p.x - 60, p.y + planet.radius + 24, p.x + 60, p.y + planet.radius + 58)) {
    /* Near the top edge the label goes below the planet instead of under the HUD. */
    ctx.fillText(planet.name.toUpperCase(), p.x, p.y + planet.radius + 40);
    label(ctx, planet.type, p.x - 40, p.y + planet.radius + 56, 11, DIM);
  }
  if (!labelBoxHidden(p.x - 140, p.y + planet.radius + 6, p.x + 140, p.y + planet.radius + 22)) {
    if (planet.surveyed) {
      ctx.fillStyle = GREEN;
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✓ SURVEYED  +' + planet.data + ' DATA', p.x, p.y + planet.radius + 20);
    } else {
      ctx.fillStyle = GOLD;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('? UNSURVEYED — hold E in range to scan', p.x, p.y + planet.radius + 20);
    }
  }
}

function drawAnomaly(ctx, anomaly, cam, now) {
  const p = toScreen(cam, anomaly.x, anomaly.y);
  if (p.x < -30 || p.x > VIEW_WIDTH + 30 || p.y < -30 || p.y > VIEW_HEIGHT + 30) return;
  const pulse = 0.6 + 0.4 * Math.sin(now / 300);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = `rgba(255, 210, 127, ${pulse})`;
  ctx.lineWidth = 2;
  ctx.strokeRect(-16, -16, 32, 32);
  ctx.restore();
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('?', p.x, p.y + 6);
  if (labelBoxHidden(p.x - 110, p.y - 44, p.x + 110, p.y - 28)) return;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(anomaly.name.toUpperCase(), p.x, p.y - 30);
  if (anomaly.surveyed) {
    ctx.fillStyle = GREEN;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('✓ SURVEYED  +' + anomaly.data + ' DATA', p.x, p.y + 34);
  } else {
    ctx.fillStyle = GOLD;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('ANOMALY — hold E in range to scan', p.x, p.y + 34);
  }
}

function drawWaypoint(ctx, game, cam) {
  const wp = game.input.waypoint;
  if (!wp) return;
  const ship = toScreen(cam, game.ship.x, game.ship.y);
  const target = toScreen(cam, wp.x, wp.y);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.8)';
  ctx.setLineDash([6, 6]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = CYAN;
  ctx.beginPath();
  ctx.arc(target.x, target.y, 5, 0, Math.PI * 2);
  ctx.fill();
  const dist = Math.round(Math.hypot(wp.x - game.ship.x, wp.y - game.ship.y));
  label(ctx, `WAYPOINT ${dist}m`, target.x + 10, target.y - 8, 12, CYAN);
}

function drawParticles(ctx, game, cam) {
  for (const pt of game.particles) {
    const p = toScreen(cam, pt.x, pt.y);
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, ship, cam, now) {
  const p = toScreen(cam, ship.x, ship.y);
  const blink = now < ship.invulnerableUntil && Math.floor(now / 90) % 2 === 0;
  if (ship.thrusting) {
    const flame = 16 + Math.random() * 10;
    ctx.fillStyle = 'rgba(255, 170, 60, 0.9)';
    ctx.beginPath();
    ctx.moveTo(p.x - Math.cos(ship.angle) * 12, p.y - Math.sin(ship.angle) * 12);
    ctx.lineTo(
      p.x - Math.cos(ship.angle) * (12 + flame) + Math.cos(ship.angle + Math.PI / 2) * 5,
      p.y - Math.sin(ship.angle) * (12 + flame) + Math.sin(ship.angle + Math.PI / 2) * 5,
    );
    ctx.lineTo(
      p.x - Math.cos(ship.angle) * (12 + flame) - Math.cos(ship.angle + Math.PI / 2) * 5,
      p.y - Math.sin(ship.angle) * (12 + flame) - Math.sin(ship.angle + Math.PI / 2) * 5,
    );
    ctx.closePath();
    ctx.fill();
  }
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(ship.angle + Math.PI / 2);
  if (blink) ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#e8eefc';
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(12, 12);
  ctx.lineTo(5, 8);
  ctx.lineTo(-5, 8);
  ctx.lineTo(-12, 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2f6fb2';
  ctx.beginPath();
  ctx.arc(0, -4, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb85e';
  ctx.fillRect(-12, 10, 5, 3);
  ctx.fillRect(7, 10, 5, 3);
  ctx.restore();
  ctx.globalAlpha = 1;
  if (!labelBoxHidden(p.x - 34, p.y + 20, p.x + 50, p.y + 36)) {
    label(ctx, 'SSV KESTREL', p.x - 34, p.y + 34, 11, DIM);
  }
}

function drawScan(ctx, game, cam) {
  const scan = game.scan;
  if (!scan.target) return;
  const ship = toScreen(cam, game.ship.x, game.ship.y);
  const target = toScreen(cam, scan.target.x, scan.target.y);
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.7)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(ship.x, ship.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();
  ctx.setLineDash([]);
  const r = scan.target.radius + 16;
  ctx.strokeStyle = 'rgba(127, 212, 255, 0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(target.x, target.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = CYAN;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(target.x, target.y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * scan.progress);
  ctx.stroke();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = CYAN;
  const scanText = scan.active
    ? `SCANNING ${scan.target.name.toUpperCase()}… ${Math.floor(scan.progress * 100)}%`
    : 'HOLD E TO SCAN';
  const scanTextY = labelBoxHidden(target.x - 150, target.y - r - 62, target.x + 150, target.y - r - 44)
    ? target.y + r + 40
    : target.y - r - 46;
  ctx.fillText(scanText, target.x, scanTextY);
}

function drawHud(ctx, game, now) {
  const { ship, sector } = game;
  const timeLeft = Math.max(0, MISSION_SECONDS - game.elapsed);
  const mm = String(Math.floor(timeLeft / 60)).padStart(2, '0');
  const ss = String(Math.floor(timeLeft % 60)).padStart(2, '0');
  panel(ctx, 14, 14, 330, 118);
  label(ctx, 'FUEL', 28, 40, 13, DIM);
  bar(ctx, 90, 28, 180, 14, ship.fuel / 100, ship.fuel < 25 ? RED : GOLD);
  label(ctx, `${Math.round(ship.fuel)}`, 278, 41, 14, INK, '700');
  label(ctx, 'HULL', 28, 66, 13, DIM);
  bar(ctx, 90, 54, 180, 14, ship.hull / 100, ship.hull < 30 ? RED : GREEN);
  label(ctx, `${Math.round(ship.hull)}`, 278, 67, 14, INK, '700');
  label(ctx, `ORE ${Math.floor(ship.ore)}/60    DATA ${ship.data}    CREDITS ${ship.credits}`, 28, 94, 15, INK, '700');
  label(ctx, `SITES ${surveyedCount(sector)}/${totalSites(sector)}`, 28, 118, 13, DIM);
  panel(ctx, VIEW_WIDTH / 2 - 130, 14, 260, 62);
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = INK;
  ctx.fillText(`SCORE ${computeScore(ship, sector, SCORE)}`, VIEW_WIDTH / 2, 42);
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillStyle = timeLeft < 60 ? RED : DIM;
  ctx.fillText(`TIME LEFT ${mm}:${ss}`, VIEW_WIDTH / 2, 64);
  if (ship.docked) {
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = CYAN;
    ctx.fillText('DOCKED AT LANTERN DEPOT — REFUELLED, ORE SOLD', VIEW_WIDTH / 2, 100);
  }
}

function drawMinimap(ctx, game) {
  const { sector, ship } = game;
  const w = 224;
  const h = 160;
  const x = VIEW_WIDTH - w - 14;
  const y = 14;
  panel(ctx, x, y, w, h);
  label(ctx, 'SECTOR MAP', x + 10, y + 18, 12, DIM);
  const sx = (wx) => x + 8 + (wx / sector.width) * (w - 16);
  const sy = (wy) => y + 28 + (wy / sector.height) * (h - 58);
  ctx.fillStyle = '#ffb85e';
  ctx.beginPath();
  ctx.arc(sx(sector.star.x), sy(sector.star.y), 5, 0, Math.PI * 2);
  ctx.fill();
  for (const planet of sector.planets) {
    ctx.fillStyle = planet.surveyed ? GREEN : GOLD;
    ctx.beginPath();
    ctx.arc(sx(planet.x), sy(planet.y), planet.surveyed ? 3.5 : 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const anomaly of sector.anomalies) {
    ctx.fillStyle = anomaly.surveyed ? GREEN : GOLD;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('?', sx(anomaly.x), sy(anomaly.y) + 4);
  }
  ctx.fillStyle = CYAN;
  ctx.fillRect(sx(sector.depot.x) - 3, sy(sector.depot.y) - 3, 6, 6);
  ctx.save();
  ctx.translate(sx(ship.x), sy(ship.y));
  ctx.rotate(ship.angle + Math.PI / 2);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -6);
  ctx.lineTo(4.5, 5);
  ctx.lineTo(-4.5, 5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = GOLD;
  ctx.fillText('● unsurveyed', x + 10, y + h - 8);
  ctx.fillStyle = GREEN;
  ctx.fillText('● surveyed', x + 108, y + h - 8);
}

function drawLogPanel(ctx, game) {
  const w = 430;
  const rows = game.log.length;
  const h = 34 + rows * 20;
  const x = 14;
  const y = VIEW_HEIGHT - h - 14;
  panel(ctx, x, y, w, h);
  label(ctx, 'SURVEY LOG', x + 12, y + 22, 13, GOLD, '700');
  game.log.forEach((entry, i) => {
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = DIM;
    ctx.textAlign = 'left';
    ctx.fillText(entry.time, x + 12, y + 46 + i * 20);
    ctx.fillStyle = INK;
    ctx.fillText(entry.text, x + 72, y + 46 + i * 20);
  });
}

function drawHints(ctx, game) {
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = DIM;
  ctx.fillText('WASD / ARROWS thrust   ·   E hold to scan   ·   CLICK set waypoint', VIEW_WIDTH - 16, VIEW_HEIGHT - 20);
  ctx.fillText('Slow inside a belt to mine ore   ·   Dock slow at Lantern Depot   ·   M mute', VIEW_WIDTH - 16, VIEW_HEIGHT - 40);
}

function drawWarnings(ctx, game, now) {
  const { ship } = game;
  const warnings = [];
  if (ship.fuel < 25 && ship.fuel > 0) warnings.push('LOW FUEL — find a gold F cache or dock at Lantern Depot');
  if (ship.fuel <= 0) warnings.push('OUT OF FUEL — drifting, reach a cache or wait for rescue');
  if (ship.hull < 30 && ship.hull > 0) warnings.push('HULL CRITICAL');
  if (game.inFlare) warnings.push('FLARE ZONE — hull burning, fly clear of Ember');
  if (warnings.length === 0) return;
  const flash = Math.floor(now / 400) % 2 === 0;
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = flash ? RED : '#ffb0a8';
  ctx.fillText(warnings[0], VIEW_WIDTH / 2, 108);
}

/** Title screen: the fiction, the goal and the controls. */
export function drawTitleScreen(ctx, game, now) {
  drawGame(ctx, { ...game, log: game.log }, now);
  ctx.fillStyle = 'rgba(3, 6, 15, 0.82)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = GOLD;
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('EMBER REACH', VIEW_WIDTH / 2, 190);
  ctx.fillStyle = INK;
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('Survey the Ember Reach in one 6-minute run', VIEW_WIDTH / 2, 232);
  ctx.fillStyle = DIM;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('Pilot the SSV Kestrel. Scan 9 sites, mine the belts, mind your fuel.', VIEW_WIDTH / 2, 292);
  ctx.fillText('Dock at Lantern Depot to refuel and sell ore. The star Ember burns the careless.', VIEW_WIDTH / 2, 320);
  ctx.fillStyle = INK;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText('WASD / ARROWS — thrust      E (hold) — scan      CLICK — set waypoint', VIEW_WIDTH / 2, 392);
  ctx.fillText('Slow inside an asteroid belt to mine ore      Dock slow at the depot', VIEW_WIDTH / 2, 420);
  const pulse = 0.65 + 0.35 * Math.sin(now / 350);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_WIDTH / 2, 500);
  ctx.globalAlpha = 1;
}

/** End screen: the mission summary, score and rank. */
export function drawEndScreen(ctx, game) {
  drawGame(ctx, game, 0);
  ctx.fillStyle = 'rgba(3, 6, 15, 0.85)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  const lost = game.ship.hull <= 0;
  ctx.textAlign = 'center';
  ctx.fillStyle = lost ? RED : GOLD;
  ctx.font = 'bold 52px system-ui, sans-serif';
  ctx.fillText(lost ? 'SHIP LOST' : 'MISSION COMPLETE', VIEW_WIDTH / 2, 170);
  const rank = RANKS.find((r) => game.finalScore >= r.min);
  ctx.fillStyle = INK;
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`RANK: ${rank.title}`, VIEW_WIDTH / 2, 224);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(`SCORE ${game.finalScore}`, VIEW_WIDTH / 2, 268);
  ctx.fillStyle = DIM;
  ctx.font = '600 18px system-ui, sans-serif';
  const s = game.ship;
  ctx.fillText(`Sites surveyed ${surveyedCount(game.sector)}/${totalSites(game.sector)}   ·   Data ${s.data}   ·   Credits ${s.credits}   ·   Ore aboard ${Math.floor(s.ore)}`, VIEW_WIDTH / 2, 316);
  ctx.fillText(`Fuel left ${Math.round(s.fuel)}   ·   Hull ${Math.round(s.hull)}`, VIEW_WIDTH / 2, 346);
  ctx.fillStyle = CYAN;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW_WIDTH / 2, 430);
}
