// shot-scenes.js — deterministic staged scenes behind the screenshots
// (?shot=cover|scan|discovery|victory). Each scene freezes the game at a
// dramatic, honest moment of real play: thrust burning, a scan answering,
// a discovery landing, the atlas complete. The same state machine the
// player drives produces these frames; nothing is composited.

import { worldById } from './world-data.js';
import { investigateSite, land, newGame, tick, tryScan } from './game-state.js';
import { logEvent } from './discovery-log.js';

function flyTicks(state, seconds, input) {
  const dt = 1 / 30;
  const steps = Math.round(seconds / dt);
  for (let i = 0; i < steps; i++) tick(state, input, dt);
}

function placeShip(state, world, dx, dy, angle, vx, vy) {
  state.ship.x = world.x + dx;
  state.ship.y = world.y + dy;
  state.ship.angle = angle;
  state.ship.vx = vx; state.ship.vy = vy;
}

export function setupShot(name) {
  const state = newGame(7);
  if (name === 'cover') {
    // Mid-expedition: three worlds charted, burning toward the ringed giant.
    state.charted.add('home'); state.charted.add('vela-prime'); state.charted.add('kestrel');
    state.research = 46; state.alloy = 9; state.days = 6; state.fuel = 15.4;
    state.medals.add('first-landing');
    logEvent(state.log, 'Vela Prime', worldById('vela-prime').blurb);
    logEvent(state.log, 'The Standing Lighthouse', worldById('vela-prime').sites[0].text);
    logEvent(state.log, 'Kestrel Rest', worldById('kestrel').blurb);
    const mira = worldById('mira');
    placeShip(state, mira, -520, 240, Math.atan2(-240, 520), 150, -70);
    state.ship.plume = 1;
    flyTicks(state, 1.1, { thrust: 1, turn: 0, steerTo: { x: mira.x, y: mira.y - 40 } });
    state.ship.plume = 1;
    state.message = 'Course set for Mira\'s Veil — ring scoop country.';
    return { state, target: mira, objective: 'OBJECTIVE: Land on Mira\'s Veil — enter its orbit ring, then press LAND' };
  }
  if (name === 'scan') {
    // The scan answers: Vesper-6 bursts out of the dark in the Meridian.
    state.system = 2;
    for (const id of ['home', 'vela-prime', 'kestrel', 'mira', 'relay-zero', 'orpheus', 'nacre', 'meridian-toll']) state.charted.add(id);
    state.revealed.add('orpheus');
    state.research = 88; state.alloy = 14; state.days = 17; state.fuel = 11.2;
    state.medals.add('first-landing'); state.medals.add('system-vela'); state.medals.add('hidden-finder');
    logEvent(state.log, 'Nacre', worldById('nacre').blurb);
    logEvent(state.log, 'The Meridian Toll', worldById('meridian-toll').blurb);
    const vesper = worldById('vesper');
    placeShip(state, vesper, -330, -210, 0.5, 40, 26);
    tryScan(state);
    flyTicks(state, 0.82, { thrust: 0.6, turn: 0, steerTo: { x: vesper.x, y: vesper.y } });
    state.ship.plume = 0.8;
    return { state, target: vesper, objective: 'OBJECTIVE: A hidden world answered the scan — fly to Vesper-6 and land' };
  }
  if (name === 'discovery') {
    // A discovery lands: Orpheus charted, card open, medal earned.
    for (const id of ['home', 'vela-prime', 'kestrel', 'mira', 'relay-zero']) state.charted.add(id);
    state.revealed.add('orpheus');
    state.research = 64; state.alloy = 11; state.days = 11; state.fuel = 13.6;
    state.medals.add('first-landing'); state.medals.add('hidden-finder');
    logEvent(state.log, 'Mira\'s Veil', worldById('mira').blurb);
    logEvent(state.log, 'Signal resolved: Orpheus', 'The scan answers and the dark gives up a world.');
    const orpheus = worldById('orpheus');
    placeShip(state, orpheus, -orpheus.r * 1.38, 30, 0.2, 30, 8);
    flyTicks(state, 0.7, { thrust: 0.5, turn: 0, steerTo: { x: orpheus.x - orpheus.r * 1.3, y: orpheus.y } });
    land(state);
    investigateSite(state, orpheus, 0);
    state.discovery.t = 0.4;
    state.medalToast = { ids: ['system-vela'], t: 0.4 };
    state.message = 'Orpheus charted — the Vela Shallows are complete!';
    return { state, target: orpheus, objective: 'OBJECTIVE: Investigate the Ring Ice Harvest, then jump to the Cinder Expanse' };
  }
  if (name === 'victory') {
    // The atlas is whole: docked at Home Port, every medal on the wall.
    for (const w of ['home', 'vela-prime', 'kestrel', 'mira', 'relay-zero', 'orpheus', 'emberfall', 'broken-crown', 'ashlight', 'slag-reef', 'magma-throne', 'pyre-heart', 'nacre', 'meridian-toll', 'echo-shoal', 'hollow-sun', 'archivist-relay', 'vesper', 'sylva', 'root-relay', 'pollen-buoy', 'spore-reef', 'canopy-station', 'chloris']) state.charted.add(w);
    for (const h of ['orpheus', 'pyre-heart', 'vesper', 'chloris']) state.revealed.add(h);
    for (const m of ['first-landing', 'system-vela', 'system-cinder', 'system-meridian', 'system-verdant', 'hidden-finder', 'all-hidden', 'fuel-miser', 'swift', 'cartographer']) state.medals.add(m);
    for (const u of ['tank', 'thruster', 'scanner', 'plating', 'scoop', 'gyro', 'shield', 'warpcoil']) state.upgrades.add(u);
    state.fuelMax = 32; state.fuel = 24.5; state.research = 132; state.alloy = 18; state.artifacts = 4; state.days = 34;
    state.landedAt = 'home';
    logEvent(state.log, 'Chloris', worldById('chloris').blurb);
    logEvent(state.log, 'The Bark of Names', worldById('chloris').sites[0].text);
    logEvent(state.log, 'The atlas is whole', 'Twenty-four worlds, four hidden hearts, one blank page filled. Home Port lights the dock for you.');
    const home = worldById('home');
    placeShip(state, home, home.r + 120, 0, Math.PI, 0, 0);
    state.won = true;
    state.message = 'Atlas complete — welcome home, Cartographer.';
    return { state, target: home, objective: 'OBJECTIVE COMPLETE: 24 / 24 worlds charted in 34 days (par 40)' };
  }
  return { state, target: worldById('vela-prime'), objective: 'OBJECTIVE: Land on Vela Prime' };
}
