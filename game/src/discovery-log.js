// discovery-log.js — the expedition log and medal checks. Every landing and
// site writes the next numbered page; the log panel always shows the latest
// three entries so a screenshot proves the story is being written.

import { MEDALS, PAR_DAYS, WORLDS, worldsInSystem } from './world-data.js';

export function makeLog() {
  return { entries: [], next: 1 };
}

export function logDiscovery(log, world) {
  const e = {
    n: log.next++, kind: 'world', worldId: world.id,
    title: world.name, text: world.blurb,
  };
  log.entries.push(e);
  return e;
}

export function logSite(log, world, site) {
  const e = {
    n: log.next++, kind: 'site', worldId: world.id,
    title: site.name, text: site.text,
  };
  log.entries.push(e);
  return e;
}

export function logEvent(log, title, text) {
  const e = { n: log.next++, kind: 'event', title, text };
  log.entries.push(e);
  return e;
}

export function latestEntries(log, count) {
  return log.entries.slice(-count).reverse();
}

// Returns newly earned medal ids given the full game state.
export function checkMedals(state) {
  const earned = [];
  const has = (id) => state.medals.has(id);
  const give = (id) => { if (!has(id)) { state.medals.add(id); earned.push(id); } };
  if (state.charted.size >= 1) give('first-landing');
  const sysMedals = ['system-vela', 'system-cinder', 'system-meridian', 'system-verdant'];
  for (let s = 0; s < 4; s++) {
    if (worldsInSystem(s).every((w) => state.charted.has(w.id))) give(sysMedals[s]);
  }
  const hidden = WORLDS.filter((w) => w.hidden);
  if (hidden.some((w) => state.revealed.has(w.id))) give('hidden-finder');
  if (hidden.every((w) => state.revealed.has(w.id))) give('all-hidden');
  if (state.systemNoRefuel) give('fuel-miser');
  if (state.won) {
    give('cartographer');
    if (state.days <= PAR_DAYS) give('swift');
  }
  return earned;
}

export function medalById(id) { return MEDALS.find((m) => m.id === id); }
