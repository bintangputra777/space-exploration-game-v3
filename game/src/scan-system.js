// scan-system.js — the scan pulse: an expanding ring that answers.
// Hidden worlds and unvisited sites inside the ring ping back and reveal.

export const SCAN = { baseRadius: 620, deepRadius: 990, speed: 520, cooldown: 1.2, cost: 1 };

export function makeScan() {
  return { active: false, radius: 0, x: 0, y: 0, cooldown: 0, pings: [] };
}

export function fireScan(scan, ship, hasDeepScanner) {
  if (scan.cooldown > 0 || scan.active) return false;
  scan.active = true;
  scan.radius = 10;
  scan.x = ship.x; scan.y = ship.y;
  scan.maxRadius = hasDeepScanner ? SCAN.deepRadius : SCAN.baseRadius;
  scan.pings = [];
  return true;
}

// Advances the ring; returns events: [{type:'reveal-world'|'ping-site', world}]
export function stepScan(scan, dt, worlds, revealed, charted) {
  const events = [];
  if (scan.cooldown > 0) scan.cooldown -= dt;
  if (!scan.active) return events;
  scan.radius += SCAN.speed * dt;
  for (const w of worlds) {
    const d = Math.hypot(w.x - scan.x, w.y - scan.y);
    if (d <= scan.radius && d <= scan.maxRadius) {
      if (w.hidden && !revealed.has(w.id)) {
        revealed.add(w.id);
        events.push({ type: 'reveal-world', world: w });
        scan.pings.push({ x: w.x, y: w.y, t: 0, big: true });
      } else if (!charted.has(w.id) && !scan.pings.some((p) => p.worldId === w.id)) {
        events.push({ type: 'ping-site', world: w });
        scan.pings.push({ x: w.x, y: w.y, t: 0, worldId: w.id });
      }
    }
  }
  for (const p of scan.pings) p.t += dt;
  scan.pings = scan.pings.filter((p) => p.t < 1.6);
  if (scan.radius >= scan.maxRadius) { scan.active = false; scan.cooldown = SCAN.cooldown; }
  return events;
}

// A faint signal hint: direction + strength toward the nearest unrevealed
// hidden world in this system, so exploration always has a next move.
export function signalHint(ship, worlds, revealed) {
  let best = null;
  for (const w of worlds) {
    if (!w.hidden || revealed.has(w.id)) continue;
    const d = Math.hypot(w.x - ship.x, w.y - ship.y);
    if (!best || d < best.d) best = { world: w, d, angle: Math.atan2(w.y - ship.y, w.x - ship.x) };
  }
  if (!best) return null;
  best.strength = Math.max(0, Math.min(1, 1 - best.d / 2200));
  return best;
}
