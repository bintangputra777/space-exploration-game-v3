// ship-physics.js — thrust, drift, gravity wells and asteroid collisions.
// Pure functions over plain state objects: the browser loop and the Node
// playthrough test run the exact same step function.

export const SHIP = {
  radius: 16,
  baseThrust: 210,      // px/s^2 at full throttle
  turnRate: 3.4,        // rad/s
  driftDamping: 0.16,   // fraction of velocity shed per second (low = slippery drift)
  gyroDamping: 0.42,
  fuelBurn: 0.55,       // fuel per second at full throttle
  gravity: 26000,       // gravity well strength (px^3/s^2)
  maxSpeed: 340,
};

export function makeShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false, throttle: 0, plume: 0 };
}

// One physics step. input: { thrust: 0..1, turn: -1..1, steerTo: {x,y}|null }
// mods: { thrustMul, burnMul, damping }. Returns fuel burned this step.
export function stepShip(ship, input, dt, wells, mods) {
  const m = Object.assign({ thrustMul: 1, burnMul: 1, damping: SHIP.driftDamping }, mods || {});
  if (input.steerTo) {
    const want = Math.atan2(input.steerTo.y - ship.y, input.steerTo.x - ship.x);
    let d = want - ship.angle;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const maxTurn = SHIP.turnRate * dt;
    ship.angle += Math.max(-maxTurn, Math.min(maxTurn, d));
    input = { thrust: Math.abs(d) < 1.1 ? 1 : 0.25, turn: 0 };
  } else if (input.turn) {
    ship.angle += input.turn * SHIP.turnRate * dt;
  }
  const throttle = Math.max(0, Math.min(1, input.thrust || 0));
  ship.throttle = throttle;
  ship.thrusting = throttle > 0.02;
  ship.plume = ship.thrusting ? Math.min(1, ship.plume + dt * 6) : Math.max(0, ship.plume - dt * 4);
  if (ship.thrusting) {
    const a = SHIP.baseThrust * m.thrustMul * throttle;
    ship.vx += Math.cos(ship.angle) * a * dt;
    ship.vy += Math.sin(ship.angle) * a * dt;
  }
  // Gravity wells: planets pull the ship; orbit rings are where discoveries land.
  for (const w of wells || []) {
    const dx = w.x - ship.x, dy = w.y - ship.y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2) || 1;
    if (d < w.r * 4.2) {
      const g = Math.min(90, SHIP.gravity / Math.max(d2, w.r * w.r));
      ship.vx += (dx / d) * g * dt;
      ship.vy += (dy / d) * g * dt;
    }
  }
  const damp = Math.pow(1 - m.damping, dt);
  ship.vx *= damp; ship.vy *= damp;
  const sp = Math.hypot(ship.vx, ship.vy);
  if (sp > SHIP.maxSpeed) { ship.vx *= SHIP.maxSpeed / sp; ship.vy *= SHIP.maxSpeed / sp; }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  return ship.thrusting ? SHIP.fuelBurn * m.burnMul * throttle * dt : 0;
}

export function orbitDistance(ship, world) {
  return Math.hypot(ship.x - world.x, ship.y - world.y);
}
export function inOrbitRing(ship, world) {
  const d = orbitDistance(ship, world);
  return d > world.r * 0.92 && d < world.r * 1.85;
}
export function hitsPlanet(ship, world) {
  return orbitDistance(ship, world) < world.r * 0.9;
}

// Asteroids: deterministic per system from a seed, drifting slowly.
export function makeAsteroids(systemIndex, seedFn) {
  const rocks = [];
  const rnd = seedFn(systemIndex * 7919 + 13);
  for (let i = 0; i < 26; i++) {
    rocks.push({
      x: 200 + rnd() * 2200, y: 160 + rnd() * 1380,
      r: 14 + rnd() * 30, vx: (rnd() - 0.5) * 22, vy: (rnd() - 0.5) * 22,
      rot: rnd() * Math.PI * 2, spin: (rnd() - 0.5) * 0.8, seed: Math.floor(rnd() * 1e9),
    });
  }
  return rocks;
}
export function stepAsteroids(rocks, dt, W, H) {
  for (const a of rocks) {
    a.x += a.vx * dt; a.y += a.vy * dt; a.rot += a.spin * dt;
    if (a.x < -60) a.x = W + 60; if (a.x > W + 60) a.x = -60;
    if (a.y < -60) a.y = H + 60; if (a.y > H + 60) a.y = -60;
  }
}
export function asteroidHit(ship, rocks) {
  for (const a of rocks) {
    if (Math.hypot(ship.x - a.x, ship.y - a.y) < a.r + SHIP.radius) return a;
  }
  return null;
}
export function bounceOff(ship, a) {
  const dx = ship.x - a.x, dy = ship.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  ship.x = a.x + (dx / d) * (a.r + SHIP.radius + 2);
  ship.y = a.y + (dy / d) * (a.r + SHIP.radius + 2);
  const vn = (ship.vx * dx + ship.vy * dy) / d;
  ship.vx -= 1.6 * vn * (dx / d); ship.vy -= 1.6 * vn * (dy / d);
}
