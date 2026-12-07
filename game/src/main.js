// main.js — boot, input, camera and the render loop. The first screen is
// already flying: hold anywhere (or W) to thrust, steer with the pointer,
// scan with Space, land inside an orbit ring. No manual required.

import { SYSTEM_H, SYSTEM_W, WORLDS, jumpCost, worldsInSystem } from './world-data.js';
import { canLand, hint, investigateSite, jump, land, nearGate, newGame, tick, tryScan, visibleWorlds, buyUpgrade } from './game-state.js';
import { inOrbitRing } from './ship-physics.js';
import { drawBursts, drawGate, drawRoute, drawScanRing, drawSignalHint, drawSky, drawTrail } from './starfield-render.js';
import { drawAsteroids, drawShip, drawWorld } from './planet-render.js';
import { buildHud, updateHud } from './hud-ui.js';
import * as sfx from './sound-synth.js';
import { setupShot } from './shot-scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');

let state, target, objectiveOverride = null;
if (shotName) {
  const scene = setupShot(shotName);
  state = scene.state; target = scene.target; objectiveOverride = scene.objective;
} else {
  state = newGame(7);
  target = null;
}

let showLog = false, showUpgrades = false;
const keys = {};
let pointer = null; // {x, y, down} in canvas coords
let time = 0;
let lastDiscoveryN = 0, lastMedalCount = 0, wasThrusting = false;

const handlers = {
  scan() { if (tryScan(state)) sfx.scanPing(); },
  land() {
    const w = land(state);
    if (w) { sfx.discoveryChord(); if (!target || target.id === w.id) target = nextTarget(); }
  },
  jump() { if (jump(state)) { sfx.jumpSwell(); target = nextTarget(); } },
  toggleLog() { showLog = !showLog; sfx.click(); },
  toggleUpgrades() { showUpgrades = !showUpgrades; sfx.click(); },
  restart() { state = newGame(7); target = null; showLog = false; showUpgrades = false; sfx.click(); },
  sound() {
    sfx.setMuted(!sfx.isMuted());
    document.getElementById('btn-sound').textContent = sfx.isMuted() ? '🔇 Sound off' : '🔊 Sound on';
  },
  site(world, i) { if (investigateSite(state, world, i)) sfx.discoveryChord(); },
  buy(id) { if (buyUpgrade(state, id)) sfx.medalChime(); },
};
buildHud(handlers);

function nextTarget() {
  // Nearest uncharted visible world; hidden worlds need a scan first.
  let best = null;
  for (const w of visibleWorlds(state)) {
    if (state.charted.has(w.id)) continue;
    const d = Math.hypot(state.ship.x - w.x, state.ship.y - w.y);
    if (!best || d < best.d) best = { world: w, d };
  }
  if (best) return best.world;
  const sys = worldsInSystem(state.system);
  if (sys.every((w) => state.charted.has(w.id))) {
    if (state.charted.size >= WORLDS.length) return sys.find((w) => w.home) || sys[0];
    return null; // head for the gate
  }
  return null;
}

function objectiveText() {
  if (objectiveOverride) return objectiveOverride;
  if (state.won) return 'OBJECTIVE COMPLETE: the atlas is whole.';
  const landable = canLand(state);
  if (landable && !state.charted.has(landable.id)) return 'OBJECTIVE: Press LAND to chart ' + landable.name;
  if (target) return 'OBJECTIVE: Fly to ' + target.name + ' — follow the gold route, land in its orbit ring';
  const sys = worldsInSystem(state.system);
  const hiddenLeft = sys.some((w) => w.hidden && !state.revealed.has(w.id));
  if (hiddenLeft) return 'OBJECTIVE: Follow the SIGNAL arrow and press SCAN to reveal the hidden world';
  if (state.charted.size >= WORLDS.length) return 'OBJECTIVE: Dock at Home Port Aurel to complete the atlas';
  return 'OBJECTIVE: System complete — fly to the JUMP GATE';
}

function routeFuelCost() {
  if (!target) return 0;
  const d = Math.hypot(state.ship.x - target.x, state.ship.y - target.y);
  return Math.max(1, Math.round(d / 420));
}

function readInput() {
  const input = { thrust: 0, turn: 0, steerTo: null };
  if (keys['KeyW'] || keys['ArrowUp']) input.thrust = 1;
  if (keys['KeyA'] || keys['ArrowLeft']) input.turn = -1;
  if (keys['KeyD'] || keys['ArrowRight']) input.turn = 1;
  if (pointer && pointer.down) {
    const cam = camera();
    input.steerTo = { x: pointer.x + cam.x, y: pointer.y + cam.y };
    input.thrust = 1;
  }
  if (keys['Space']) { input.scan = true; keys['Space'] = false; }
  if (keys['Enter'] || keys['KeyL']) { input.land = true; keys['Enter'] = false; keys['KeyL'] = false; }
  if (keys['KeyJ']) { input.jump = true; keys['KeyJ'] = false; }
  return input;
}

function camera() {
  const x = Math.max(0, Math.min(SYSTEM_W - canvas.width, state.ship.x - canvas.width / 2));
  const y = Math.max(0, Math.min(SYSTEM_H - canvas.height, state.ship.y - canvas.height / 2));
  return { x, y };
}

function render() {
  const cam = camera();
  drawSky(ctx, cam, state.system, time);
  drawGate(ctx, cam, state.system, 1, time, state.upgrades.has('warpcoil'));
  drawGate(ctx, cam, state.system, -1, time, state.upgrades.has('warpcoil'));
  for (const w of visibleWorlds(state)) {
    const sitesLeft = w.sites.filter((s, i) => !state.sitesDone.has(w.id + ':' + i)).length;
    drawWorld(ctx, cam, w, {
      charted: state.charted.has(w.id),
      inRing: inOrbitRing(state.ship, w),
      sitesLeft, time,
    });
  }
  drawRoute(ctx, cam, state.ship, target, routeFuelCost());
  drawAsteroids(ctx, cam, state.asteroids, time);
  drawScanRing(ctx, cam, state.scan);
  drawTrail(ctx, cam, state.trail);
  drawBursts(ctx, cam, state.bursts);
  drawSignalHint(ctx, cam, state.ship, hint(state));
  drawShip(ctx, cam, state.ship, time, state.shieldReady);
  // Minimap: the whole system at a glance, bottom-left of the canvas.
  drawMinimap(cam);
}

function drawMinimap(cam) {
  const mw = 210, mh = 138, mx = 14, my = canvas.height - mh - 14;
  ctx.save();
  ctx.fillStyle = 'rgba(5,12,26,0.88)';
  ctx.strokeStyle = 'rgba(120,220,255,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 10); ctx.fill(); ctx.stroke();
  const sx = mw / SYSTEM_W, sy = mh / SYSTEM_H;
  for (const w of visibleWorlds(state)) {
    ctx.fillStyle = state.charted.has(w.id) ? '#5eead4' : 'hsl(' + w.hue + ',90%,65%)';
    ctx.beginPath(); ctx.arc(mx + w.x * sx, my + w.y * sy, state.charted.has(w.id) ? 3 : 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(mx + state.ship.x * sx, my + state.ship.y * sy, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1;
  ctx.strokeRect(mx + cam.x * sx, my + cam.y * sy, canvas.width * sx, canvas.height * sy);
  ctx.fillStyle = '#bfe9ff';
  ctx.font = 'bold 11px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('STAR CHART', mx + 8, my + 16);
  ctx.restore();
}

let lastTs = 0;
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  time += dt;
  if (!shotName) {
    if (!target) target = nextTarget();
    tick(state, readInput(), dt);
    if (state.ship.thrusting !== wasThrusting) { sfx.setThrust(state.ship.thrusting); wasThrusting = state.ship.thrusting; }
    if (state.discovery && state.discovery.entry.n !== lastDiscoveryN) { lastDiscoveryN = state.discovery.entry.n; sfx.discoveryChord(); }
    if (state.medals.size !== lastMedalCount) { lastMedalCount = state.medals.size; sfx.medalChime(); }
  } else {
    time = 2.35; // frozen dramatic instant for screenshots
  }
  render();
  const gate = nearGate(state);
  updateHud(state, {
    landable: canLand(state),
    gate, gateCost: gate ? jumpCost(state.system, gate.to, state.upgrades.has('warpcoil')) : 0,
    objective: objectiveText(), showLog, showUpgrades, handlers,
  });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyM') handlers.sound();
  if (e.code === 'KeyU') handlers.toggleUpgrades();
  if (e.code === 'Escape') { showLog = false; showUpgrades = false; }
});
window.addEventListener('keyup', (e) => { keys[e.code] = false; });

function canvasPos(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
}
canvas.addEventListener('pointerdown', (e) => {
  const p = canvasPos(e);
  pointer = { x: p.x, y: p.y, down: true };
  // Clicking a world sets it as the route target.
  const cam = camera();
  for (const w of visibleWorlds(state)) {
    if (Math.hypot(p.x + cam.x - w.x, p.y + cam.y - w.y) < w.r * 1.6) { target = w; break; }
  }
});
canvas.addEventListener('pointermove', (e) => {
  if (!pointer) return;
  const p = canvasPos(e);
  pointer.x = p.x; pointer.y = p.y;
});
window.addEventListener('pointerup', () => { if (pointer) pointer.down = false; });
