// starfield-render.js — nebula skies, star layers, jump gates, route lines,
// the scan ring and the drift trail. Everything here exists so a single
// frozen frame reads as motion: thrust, drift, a scan answering.

import { SYSTEM_H, SYSTEM_W, SYSTEMS, gatePosition, jumpCost } from './world-data.js';
import { seededRandom } from './game-state.js';

const starCache = new Map();
function starsFor(system) {
  if (!starCache.has(system)) {
    const rnd = seededRandom(system * 104729 + 7);
    const layers = [[], [], []];
    for (let i = 0; i < 340; i++) {
      layers[i % 3].push({ x: rnd() * SYSTEM_W, y: rnd() * SYSTEM_H, r: 0.8 + rnd() * 2.2, tw: rnd() * Math.PI * 2 });
    }
    starCache.set(system, layers);
  }
  return starCache.get(system);
}

export function drawSky(ctx, cam, system, time) {
  const sys = SYSTEMS[system];
  const g = ctx.createLinearGradient(0, 0, ctx.canvas.width, ctx.canvas.height);
  g.addColorStop(0, sys.nebula[0]); g.addColorStop(0.55, '#050914'); g.addColorStop(1, sys.nebula[0]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  // Nebula clouds: big soft saturated blobs, parallaxed.
  const rnd = seededRandom(system * 31337 + 3);
  for (let i = 0; i < 7; i++) {
    const nx = ((rnd() * SYSTEM_W - cam.x * 0.35) % (ctx.canvas.width + 600) + ctx.canvas.width + 600) % (ctx.canvas.width + 600) - 300;
    const ny = rnd() * ctx.canvas.height;
    const nr = 180 + rnd() * 320;
    const ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
    ng.addColorStop(0, sys.nebula[2] + '33'); ng.addColorStop(0.6, sys.nebula[1] + '1f'); ng.addColorStop(1, 'transparent');
    ctx.fillStyle = ng;
    ctx.beginPath(); ctx.arc(nx, ny, nr, 0, Math.PI * 2); ctx.fill();
  }
  const layers = starsFor(system);
  const parallax = [0.25, 0.5, 0.8];
  for (let l = 0; l < 3; l++) {
    ctx.fillStyle = l === 2 ? '#ffffff' : sys.star;
    for (const s of layers[l]) {
      const sx = s.x - cam.x * parallax[l], sy = s.y - cam.y * parallax[l];
      if (sx < -4 || sy < -4 || sx > ctx.canvas.width + 4 || sy > ctx.canvas.height + 4) continue;
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 2 + s.tw);
      ctx.beginPath(); ctx.arc(sx, sy, s.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

export function drawGate(ctx, cam, system, dir, time, hasWarpCoil) {
  const to = system + dir;
  if (to < 0 || to >= SYSTEMS.length) return; // no gate beyond the first/last system
  const g = gatePosition(system);
  const p = dir > 0 ? g.east : g.west;
  const x = p.x - cam.x, y = p.y - cam.y;
  if (x < -160 || y < -160 || x > ctx.canvas.width + 160 || y > ctx.canvas.height + 160) return;
  const cost = jumpCost(system, to, hasWarpCoil);
  ctx.save();
  ctx.translate(x, y);
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = 'rgba(120,220,255,' + (0.85 - i * 0.22) + ')';
    ctx.lineWidth = 5 - i;
    ctx.beginPath();
    ctx.arc(0, 0, 52 + i * 16 + Math.sin(time * 3 + i) * 4, time * (0.6 + i * 0.3), time * (0.6 + i * 0.3) + Math.PI * 1.5);
    ctx.stroke();
  }
  ctx.fillStyle = '#dff6ff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('JUMP GATE', 0, -86);
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('→ ' + SYSTEMS[to].name + ' · ' + cost + ' FUEL', 0, 96);
  ctx.restore();
}

// The route line: a dashed course to the selected target with its fuel cost,
// so "fuel makes a route a decision" is visible in one frame.
export function drawRoute(ctx, cam, ship, target, fuelCost) {
  if (!target) return;
  const sx = ship.x - cam.x, sy = ship.y - cam.y;
  const tx = target.x - cam.x, ty = target.y - cam.y;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.95)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 9]);
  ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(tx, ty); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath(); ctx.arc(tx, ty, 12, 0, Math.PI * 2);
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.stroke();
  const mx = Math.min((sx + tx) / 2, ctx.canvas.width - 400), my = (sy + ty) / 2;
  ctx.font = 'bold 16px system-ui, sans-serif';
  const label = target.name + ' · ' + fuelCost + ' FUEL';
  const w = ctx.measureText(label).width + 22;
  ctx.fillStyle = 'rgba(6,14,28,0.92)';
  ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(mx - w / 2, my - 16, w, 32, 9); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe9b0'; ctx.textAlign = 'center';
  ctx.fillText(label, mx, my + 6);
  ctx.restore();
}

export function drawScanRing(ctx, cam, scan) {
  if (!scan.active && scan.pings.length === 0) return;
  const x = scan.x - cam.x, y = scan.y - cam.y;
  ctx.save();
  if (scan.active) {
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = 'rgba(94,234,212,' + (0.9 - i * 0.28) + ')';
      ctx.lineWidth = 5 - i * 1.4;
      ctx.beginPath(); ctx.arc(x, y, Math.max(2, scan.radius - i * 26), 0, Math.PI * 2); ctx.stroke();
    }
    ctx.fillStyle = '#5eead4';
    ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('SCANNING…', x, Math.max(26, y - scan.radius - 14));
  }
  for (const p of scan.pings) {
    const px = p.x - cam.x, py = p.y - cam.y;
    const r = 14 + p.t * 46;
    ctx.strokeStyle = p.big ? '#ffd166' : '#5eead4';
    ctx.lineWidth = p.big ? 5 : 3;
    ctx.globalAlpha = Math.max(0, 1 - p.t / 1.6);
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

export function drawTrail(ctx, cam, trail) {
  if (trail.length < 2) return;
  ctx.save();
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    const alpha = Math.max(0, 0.75 * (1 - b.t / 1.4));
    ctx.strokeStyle = 'rgba(160,220,255,' + alpha + ')';
    ctx.lineWidth = 5 * (1 - b.t / 1.4) + 0.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x - cam.x, a.y - cam.y);
    ctx.lineTo(b.x - cam.x, b.y - cam.y);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawBursts(ctx, cam, bursts) {
  ctx.save();
  for (const b of bursts) {
    const x = b.x - cam.x, y = b.y - cam.y;
    const n = b.big ? 26 : 14;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + b.t * 1.5;
      const dist = 16 + b.t * (b.big ? 130 : 80);
      const px = x + Math.cos(ang) * dist, py = y + Math.sin(ang) * dist;
      ctx.globalAlpha = Math.max(0, 1 - b.t / 1.5);
      ctx.fillStyle = 'hsl(' + b.hue + ',95%,68%)';
      ctx.beginPath(); ctx.arc(px, py, b.big ? 4.5 : 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = Math.max(0, 0.9 - b.t);
    ctx.strokeStyle = 'hsl(' + b.hue + ',95%,72%)';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(x, y, 10 + b.t * (b.big ? 110 : 64), 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawSignalHint(ctx, cam, ship, hint) {
  if (!hint) return;
  const x = ship.x - cam.x, y = ship.y - cam.y;
  const hx = x + Math.cos(hint.angle) * 74, hy = y + Math.sin(hint.angle) * 74;
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(hint.angle);
  ctx.fillStyle = 'rgba(255,209,102,' + (0.45 + hint.strength * 0.55) + ')';
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(-8, -9); ctx.lineTo(-8, 9); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.font = 'bold 13px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('SIGNAL ' + Math.round(hint.strength * 100) + '%', hx, hy - 20);
}
