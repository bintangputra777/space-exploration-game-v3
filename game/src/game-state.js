// game-state.js — resources, upgrades, landing, jumping, win and rescue.
// The pure core: the browser shell and the Node playthrough test both drive
// this state machine, so a verified win path here is a win path in the game.

import { SYSTEM_H, SYSTEM_W, UPGRADES, WORLDS, gatePosition, jumpCost, worldById, worldsInSystem } from './world-data.js';
import { SHIP, asteroidHit, bounceOff, hitsPlanet, inOrbitRing, makeAsteroids, makeShip, stepAsteroids, stepShip } from './ship-physics.js';
import { SCAN, fireScan, makeScan, signalHint, stepScan } from './scan-system.js';
import { checkMedals, logDiscovery, logEvent, logSite, makeLog } from './discovery-log.js';

export function seededRandom(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function newGame(seed) {
  const home = worldById('home');
  const state = {
    seed: seed || 7,
    system: 0,
    ship: makeShip(home.x + home.r + 120, home.y),
    fuel: 20, fuelMax: 20, hull: 100, research: 0, alloy: 0, artifacts: 0,
    days: 1, dayTimer: 0,
    charted: new Set(), revealed: new Set(), sitesDone: new Set(),
    upgrades: new Set(), medals: new Set(),
    log: makeLog(), scan: makeScan(),
    asteroids: makeAsteroids(0, seededRandom),
    shieldReady: false, systemNoRefuel: false, refuelledThisSystem: false,
    landedAt: null, won: false, rescued: false, message: '',
    trail: [], bursts: [], discovery: null, medalToast: null,
  };
  logEvent(state.log, 'Expedition begins', 'Home Port Aurel fades astern. Twenty-four worlds wait; the atlas is blank and the tanks are full.');
  return state;
}

export function mods(state) {
  return {
    thrustMul: state.upgrades.has('thruster') ? 1.35 : 1,
    burnMul: state.upgrades.has('thruster') ? 0.8 : 1,
    damping: state.upgrades.has('gyro') ? SHIP.gyroDamping : SHIP.driftDamping,
  };
}

export function visibleWorlds(state) {
  return worldsInSystem(state.system).filter((w) => !w.hidden || state.revealed.has(w.id));
}

export function nearestWorld(state, maxDist) {
  let best = null;
  for (const w of visibleWorlds(state)) {
    const d = Math.hypot(state.ship.x - w.x, state.ship.y - w.y);
    if (d < (maxDist || 1e9) && (!best || d < best.d)) best = { world: w, d };
  }
  return best;
}

export function tryScan(state) {
  if (state.fuel < SCAN.cost) { state.message = 'Not enough fuel to scan — dock at a station.'; return false; }
  if (!fireScan(state.scan, state.ship, state.upgrades.has('scanner'))) return false;
  state.fuel -= SCAN.cost;
  return true;
}

export function canLand(state) {
  const n = nearestWorld(state);
  return n && inOrbitRing(state.ship, n.world) ? n.world : null;
}

export function land(state) {
  const w = canLand(state);
  if (!w) return null;
  state.landedAt = w.id;
  const first = !state.charted.has(w.id);
  if (first) {
    state.charted.add(w.id);
    const entry = logDiscovery(state.log, w);
    state.discovery = { world: w, entry, t: 0, gains: { research: 10 } };
    state.research += 10;
    state.bursts.push({ x: w.x, y: w.y - w.r, t: 0, hue: w.hue });
  }
  if (w.station || w.home) refuel(state, w);
  awardMedals(state);
  return w;
}

export function refuel(state, w) {
  const full = state.fuel >= state.fuelMax - 0.01;
  state.fuel = state.fuelMax;
  state.hull = Math.min(100, state.hull + 40);
  if (!full) state.refuelledThisSystem = true;
  state.message = (w.home ? 'Home Port' : w.name) + ': tanks full, hull patched.';
}

export function investigateSite(state, world, siteIndex) {
  const key = world.id + ':' + siteIndex;
  if (state.sitesDone.has(key)) return null;
  state.sitesDone.add(key);
  const site = world.sites[siteIndex];
  const g = site.give || {};
  if (g.fuel) state.fuel = Math.min(state.fuelMax, state.fuel + g.fuel);
  if (g.research) state.research += g.research;
  if (g.alloy) state.alloy += g.alloy;
  if (g.artifact) state.artifacts += g.artifact;
  const entry = logSite(state.log, world, site);
  state.discovery = { world, entry, t: 0, gains: g, site };
  state.bursts.push({ x: world.x, y: world.y - world.r * 0.6, t: 0, hue: world.hue });
  return site;
}

export function buyUpgrade(state, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || state.upgrades.has(id)) return false;
  if (state.research < up.cost.research || state.alloy < up.cost.alloy) return false;
  state.research -= up.cost.research;
  state.alloy -= up.cost.alloy;
  state.upgrades.add(id);
  if (id === 'tank') { state.fuelMax = 32; state.fuel += 12; }
  if (id === 'shield') state.shieldReady = true;
  logEvent(state.log, 'Upgrade fitted: ' + up.name, up.desc);
  return true;
}

export function nearGate(state) {
  const g = gatePosition(state.system);
  const ship = state.ship;
  if (state.system < 3 && Math.hypot(ship.x - g.east.x, ship.y - g.east.y) < 130) return { dir: 1, to: state.system + 1 };
  if (state.system > 0 && Math.hypot(ship.x - g.west.x, ship.y - g.west.y) < 130) return { dir: -1, to: state.system - 1 };
  return null;
}

export function jump(state) {
  const gate = nearGate(state);
  if (!gate) return false;
  const cost = jumpCost(state.system, gate.to, state.upgrades.has('warpcoil'));
  if (state.fuel < cost) { state.message = 'Jump needs ' + cost + ' fuel — refuel first.'; return false; }
  state.fuel -= cost;
  if (!state.refuelledThisSystem && worldsInSystem(state.system).every((w) => state.charted.has(w.id))) {
    state.systemNoRefuel = true;
  }
  state.system = gate.to;
  state.refuelledThisSystem = false;
  state.shieldReady = state.upgrades.has('shield');
  state.asteroids = makeAsteroids(state.system, seededRandom);
  const g = gatePosition(state.system);
  const arrive = gate.dir > 0 ? g.west : g.east;
  state.ship.x = arrive.x + (gate.dir > 0 ? 150 : -150);
  state.ship.y = arrive.y;
  state.ship.vx = gate.dir > 0 ? 60 : -60; state.ship.vy = 0;
  state.landedAt = null;
  logEvent(state.log, 'Jump complete', 'The gate folds shut behind you. A new sky, a new colour of dark.');
  awardMedals(state);
  return true;
}

function awardMedals(state) {
  const earned = checkMedals(state);
  if (earned.length) state.medalToast = { ids: earned, t: 0 };
  return earned;
}

export function rescue(state) {
  // No soft-locks: the recovery tug tows a stranded ship to the nearest station.
  const stations = worldsInSystem(state.system).filter((w) => w.station || w.home);
  let best = stations[0];
  for (const s of stations) {
    if (Math.hypot(state.ship.x - s.x, state.ship.y - s.y) < Math.hypot(state.ship.x - best.x, state.ship.y - best.y)) best = s;
  }
  state.ship.x = best.x + best.r + 110; state.ship.y = best.y;
  state.ship.vx = 0; state.ship.vy = 0;
  state.fuel = Math.max(state.fuel, 8);
  state.hull = Math.max(state.hull, 35);
  state.days += 2;
  state.rescued = true;
  state.message = 'Recovery tug: towed to ' + best.name + ' (+2 days).';
  logEvent(state.log, 'Recovery tug', 'The tug finds you by your beacon and your pride, in that order. Two days lost, lesson kept.');
}

// One simulation tick. input: { thrust, turn, steerTo, scan, land, jump }
export function tick(state, input, dt) {
  if (state.won) return;
  state.dayTimer += dt;
  if (state.dayTimer >= 18) { state.dayTimer -= 18; state.days += 1; }
  if (input.scan) tryScan(state);
  if (input.land) land(state);
  if (input.jump) jump(state);

  const wells = visibleWorlds(state);
  const burn = stepShip(state.ship, input, dt, wells, mods(state));
  state.fuel = Math.max(0, state.fuel - burn);
  state.ship.x = Math.max(30, Math.min(SYSTEM_W - 30, state.ship.x));
  state.ship.y = Math.max(30, Math.min(SYSTEM_H - 30, state.ship.y));

  // Ring scoop: gas giants slowly refill tanks while in their orbit ring.
  if (state.upgrades.has('scoop')) {
    for (const w of wells) {
      if (w.kind === 'gas' && inOrbitRing(state.ship, w)) state.fuel = Math.min(state.fuelMax, state.fuel + dt * 0.8);
    }
  }

  stepAsteroids(state.asteroids, dt, SYSTEM_W, SYSTEM_H);
  const hit = asteroidHit(state.ship, state.asteroids);
  if (hit) {
    bounceOff(state.ship, hit);
    if (state.shieldReady) {
      state.shieldReady = false;
      state.message = 'Shield absorbed the impact.';
      state.bursts.push({ x: state.ship.x, y: state.ship.y, t: 0, hue: 200 });
    } else {
      const dmg = state.upgrades.has('plating') ? 6 : 12;
      state.hull -= dmg;
      state.message = 'Asteroid impact! Hull −' + dmg + '.';
      state.bursts.push({ x: state.ship.x, y: state.ship.y, t: 0, hue: 20 });
    }
  }
  for (const w of wells) {
    if (hitsPlanet(state.ship, w)) {
      const d = Math.hypot(state.ship.x - w.x, state.ship.y - w.y) || 1;
      state.ship.x = w.x + ((state.ship.x - w.x) / d) * w.r * 0.95;
      state.ship.y = w.y + ((state.ship.y - w.y) / d) * w.r * 0.95;
      state.ship.vx *= 0.4; state.ship.vy *= 0.4;
    }
  }

  const events = stepScan(state.scan, dt, worldsInSystem(state.system), state.revealed, state.charted);
  for (const ev of events) {
    if (ev.type === 'reveal-world') {
      state.message = 'HIDDEN WORLD FOUND: ' + ev.world.name + '!';
      state.bursts.push({ x: ev.world.x, y: ev.world.y, t: 0, hue: ev.world.hue, big: true });
      logEvent(state.log, 'Signal resolved: ' + ev.world.name, 'The scan answers and the dark gives up a world: ' + ev.world.blurb);
      awardMedals(state);
    }
  }

  // Trail for the drift ribbon the screenshots show.
  state.trail.push({ x: state.ship.x, y: state.ship.y, t: 0 });
  for (const p of state.trail) p.t += dt;
  state.trail = state.trail.filter((p) => p.t < 1.4).slice(-90);
  for (const b of state.bursts) b.t += dt;
  state.bursts = state.bursts.filter((b) => b.t < 1.5);
  if (state.discovery) { state.discovery.t += dt; if (state.discovery.t > 9) state.discovery = null; }
  if (state.medalToast) { state.medalToast.t += dt; if (state.medalToast.t > 5) state.medalToast = null; }

  const stranded = state.fuel <= 0.01 && Math.hypot(state.ship.vx, state.ship.vy) < 6 && !canLand(state);
  if (state.hull <= 0 || stranded) rescue(state);

  if (state.charted.size >= WORLDS.length && state.landedAt === 'home') {
    state.won = true;
    awardMedals(state);
    logEvent(state.log, 'The atlas is whole', 'Twenty-four worlds, four hidden hearts, one blank page filled. Home Port lights the dock for you.');
  }
}

export function hint(state) {
  return signalHint(state.ship, worldsInSystem(state.system), state.revealed);
}

export function stateDigest(state) {
  return JSON.stringify({
    system: state.system, fuel: +state.fuel.toFixed(3), hull: state.hull,
    research: state.research, alloy: state.alloy, days: state.days,
    charted: [...state.charted].sort(), revealed: [...state.revealed].sort(),
    sites: [...state.sitesDone].sort(), upgrades: [...state.upgrades].sort(),
    medals: [...state.medals].sort(), log: state.log.entries.map((e) => e.title),
    won: state.won, x: +state.ship.x.toFixed(2), y: +state.ship.y.toFixed(2),
  });
}
