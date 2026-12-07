// planet-render.js — every world drawn as a place you can read in one frame:
// banded gas giants with rings, cratered deserts, glowing lava worlds, ice
// spires, jungle canopies, crystal shards, stations with docking arms —
// plus the ship (a silhouette you know: nose, wings, plume) and asteroids.

import { seededRandom } from './game-state.js';

function bodyGradient(ctx, x, y, r, hue, light) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
  g.addColorStop(0, 'hsl(' + hue + ',85%,' + (light + 22) + '%)');
  g.addColorStop(0.65, 'hsl(' + hue + ',80%,' + light + '%)');
  g.addColorStop(1, 'hsl(' + hue + ',75%,' + Math.max(8, light - 20) + '%)');
  return g;
}

function drawBands(ctx, x, y, r, hue, seed) {
  const rnd = seededRandom(seed);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  for (let i = 0; i < 6; i++) {
    const by = y - r + (i / 6) * r * 2 + (rnd() - 0.5) * 8;
    ctx.fillStyle = 'hsla(' + (hue + (rnd() - 0.5) * 26) + ',85%,' + (38 + rnd() * 30) + '%,0.55)';
    ctx.beginPath();
    ctx.ellipse(x, by, r * 1.05, r * (0.1 + rnd() * 0.12), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCraters(ctx, x, y, r, hue, seed, count) {
  const rnd = seededRandom(seed);
  ctx.save();
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * r * 0.75;
    const cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, cr = 3 + rnd() * r * 0.16;
    ctx.fillStyle = 'hsla(' + hue + ',60%,22%,0.6)';
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'hsla(' + hue + ',90%,78%,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, cr, Math.PI * 0.9, Math.PI * 1.7); ctx.stroke();
  }
  ctx.restore();
}

function drawRings(ctx, x, y, r, hue, front) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, 0.34);
  ctx.strokeStyle = 'hsla(' + hue + ',85%,74%,0.9)';
  ctx.lineWidth = r * 0.16;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.45, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'hsla(' + hue + ',90%,86%,0.55)';
  ctx.lineWidth = r * 0.07;
  ctx.beginPath(); ctx.arc(0, 0, r * 1.72, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); ctx.stroke();
  ctx.restore();
}

function drawStation(ctx, x, y, r, hue, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'hsl(' + hue + ',70%,72%)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.78, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * 1.25, 0); ctx.lineTo(r * 1.25, 0); ctx.stroke();
  ctx.fillStyle = 'hsl(' + hue + ',65%,58%)';
  ctx.fillRect(-r * 1.3, -r * 0.34, r * 0.42, r * 0.68);
  ctx.fillRect(r * 0.88, -r * 0.34, r * 0.42, r * 0.68);
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = Math.sin(time * 4) > 0 ? '#ffd166' : '#ff7b6b';
  ctx.beginPath(); ctx.arc(0, -r * 0.78, 4.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, cam, w, opts) {
  const x = w.x - cam.x, y = w.y - cam.y, r = w.r;
  if (x < -r * 2.4 || y < -r * 2.4 || x > ctx.canvas.width + r * 2.4 || y > ctx.canvas.height + r * 2.4) return;
  const seed = w.id.split('').reduce((a, c) => a + c.charCodeAt(0) * 131, 17);
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.7);
  glow.addColorStop(0, 'hsla(' + w.hue + ',95%,65%,0.35)');
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x, y, r * 1.7, 0, Math.PI * 2); ctx.fill();
  // Orbit ring (the landing zone).
  ctx.strokeStyle = opts.inRing ? 'rgba(94,234,212,0.95)' : 'rgba(160,220,255,0.35)';
  ctx.lineWidth = opts.inRing ? 3.5 : 2;
  ctx.setLineDash([9, 8]);
  ctx.beginPath(); ctx.arc(x, y, r * 1.38, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);

  if (w.kind === 'station' || w.kind === 'gate-world') {
    drawStation(ctx, x, y, r, w.hue, opts.time);
  } else {
    if (w.kind === 'gas') drawRings(ctx, x, y, r, w.hue, false);
    ctx.fillStyle = bodyGradient(ctx, x, y, r, w.hue, w.kind === 'ice' ? 62 : 46);
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    if (w.kind === 'gas' || w.kind === 'ocean') drawBands(ctx, x, y, r, w.hue, seed);
    if (w.kind === 'desert' || w.kind === 'ice' || w.kind === 'reef') drawCraters(ctx, x, y, r, w.hue, seed, w.kind === 'reef' ? 14 : 9);
    if (w.kind === 'lava') {
      ctx.save();
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
      const rnd = seededRandom(seed);
      ctx.strokeStyle = 'hsla(32,100%,62%,0.95)'; ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        let px = x + (rnd() - 0.5) * r * 1.4, py = y + (rnd() - 0.5) * r * 1.4;
        ctx.moveTo(px, py);
        for (let j = 0; j < 4; j++) { px += (rnd() - 0.5) * r * 0.5; py += (rnd() - 0.5) * r * 0.5; ctx.lineTo(px, py); }
        ctx.stroke();
      }
      ctx.restore();
    }
    if (w.kind === 'jungle') {
      const rnd = seededRandom(seed);
      ctx.fillStyle = 'hsla(140,75%,42%,0.85)';
      for (let i = 0; i < 12; i++) {
        const a = rnd() * Math.PI * 2, d = rnd() * r * 0.7;
        ctx.beginPath(); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 5 + rnd() * r * 0.16, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (w.kind === 'crystal') {
      const rnd = seededRandom(seed);
      ctx.fillStyle = 'hsla(' + w.hue + ',90%,78%,0.9)';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + rnd() * 0.4;
        const bx = x + Math.cos(a) * r * 0.92, by = y + Math.sin(a) * r * 0.92;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a) * r * 0.34, by + Math.sin(a) * r * 0.34);
        ctx.lineTo(bx + Math.cos(a + 0.5) * r * 0.2, by + Math.sin(a + 0.5) * r * 0.2);
        ctx.closePath(); ctx.fill();
      }
    }
    if (w.kind === 'gas') drawRings(ctx, x, y, r, w.hue, true);
    // Terminator shadow for depth.
    const sh = ctx.createLinearGradient(x - r, y, x + r, y);
    sh.addColorStop(0.55, 'rgba(0,0,10,0)');
    sh.addColorStop(1, 'rgba(0,0,16,0.42)');
    ctx.fillStyle = sh;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }

  // Name plate: big, readable when the sheet shrinks.
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.textAlign = 'center';
  const label = w.name + (opts.charted ? ' ✓' : '');
  const tw = ctx.measureText(label).width + 20;
  ctx.fillStyle = 'rgba(5,12,26,0.88)';
  ctx.strokeStyle = opts.charted ? '#5eead4' : 'hsla(' + w.hue + ',90%,70%,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(x - tw / 2, y + r * 1.5, tw, 30, 8); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x, y + r * 1.5 + 21);
  if (opts.sitesLeft > 0 && opts.charted) {
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillStyle = '#ffd166';
    ctx.fillText('◆ ' + opts.sitesLeft + ' site' + (opts.sitesLeft > 1 ? 's' : '') + ' to investigate', x, y + r * 1.5 + 50);
  }
}

export function drawShip(ctx, cam, ship, time, shieldReady) {
  const x = ship.x - cam.x, y = ship.y - cam.y;
  ctx.save();
  ctx.translate(x, y);
  if (shieldReady) {
    ctx.strokeStyle = 'rgba(120,220,255,0.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, 34 + Math.sin(time * 5) * 2, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.rotate(ship.angle);
  // Engine plume: the visible thrust.
  if (ship.plume > 0.03) {
    const flicker = 0.82 + Math.sin(time * 42) * 0.18;
    const len = (26 + ship.plume * 40) * flicker;
    const pg = ctx.createLinearGradient(-14, 0, -14 - len, 0);
    pg.addColorStop(0, 'rgba(255,240,180,0.98)');
    pg.addColorStop(0.4, 'rgba(255,150,50,0.9)');
    pg.addColorStop(1, 'rgba(255,80,30,0)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.moveTo(-13, -6); ctx.lineTo(-14 - len, 0); ctx.lineTo(-13, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(-14, 0, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Hull: a silhouette you know — nose, swept wings, canopy.
  ctx.fillStyle = '#dfe9f5';
  ctx.strokeStyle = '#12304d'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, 0); ctx.lineTo(6, -7); ctx.lineTo(-6, -19); ctx.lineTo(-13, -19);
  ctx.lineTo(-11, -6); ctx.lineTo(-16, -4); ctx.lineTo(-16, 4); ctx.lineTo(-11, 6);
  ctx.lineTo(-13, 19); ctx.lineTo(-6, 19); ctx.lineTo(6, 7); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff8c42';
  ctx.beginPath(); ctx.moveTo(6, -7); ctx.lineTo(-6, -19); ctx.lineTo(-13, -19); ctx.lineTo(-11, -6); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(6, 7); ctx.lineTo(-6, 19); ctx.lineTo(-13, 19); ctx.lineTo(-11, 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#37e0c8';
  ctx.beginPath(); ctx.ellipse(8, 0, 7, 4.2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawAsteroids(ctx, cam, rocks, time) {
  for (const a of rocks) {
    const x = a.x - cam.x, y = a.y - cam.y;
    if (x < -80 || y < -80 || x > ctx.canvas.width + 80 || y > ctx.canvas.height + 80) continue;
    const rnd = seededRandom(a.seed);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a.rot);
    ctx.fillStyle = '#8a7a68';
    ctx.strokeStyle = '#4a3d2e'; ctx.lineWidth = 2.5;
    ctx.beginPath();
    const n = 8;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2;
      const rr = a.r * (0.72 + rnd() * 0.4);
      const px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(60,48,36,0.7)';
    ctx.beginPath(); ctx.arc(-a.r * 0.25, -a.r * 0.15, a.r * 0.22, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Hazard marker when close to the ship's screen centre band.
    if (a.r > 30) {
      ctx.fillStyle = '#ffb020';
      ctx.font = 'bold 14px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('⚠', x, y - a.r - 8);
    }
  }
}
