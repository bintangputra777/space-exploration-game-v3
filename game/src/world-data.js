// world-data.js — the STARWARD atlas: 4 star systems, 24 worlds, 48 sites,
// 8 upgrades and 10 medals. Pure data plus small lookup helpers; no DOM, so
// the Node playthrough test imports this file unchanged.

export const SYSTEM_W = 2600;
export const SYSTEM_H = 1700;
export const PAR_DAYS = 40;

export const SYSTEMS = [
  { id: 'vela', name: 'Vela Shallows', nebula: ['#0b3d5c', '#0e7c86', '#37e0c8'], star: '#bff6ff', gateCost: 3 },
  { id: 'cinder', name: 'Cinder Expanse', nebula: ['#3d1408', '#8a3b12', '#ff9a3c'], star: '#ffd9a0', gateCost: 4 },
  { id: 'meridian', name: 'Silent Meridian', nebula: ['#1d1040', '#4b2a8a', '#b07cff'], star: '#e4d4ff', gateCost: 4 },
  { id: 'verdant', name: 'Verdant Drift', nebula: ['#06281c', '#0f6b4a', '#5ee08a'], star: '#d2ffd9', gateCost: 5 },
];

// kind drives planet-render.js: ocean, desert, ice, lava, jungle, crystal,
// gas (ringed giant), station, reef, gate-world.
export const WORLDS = [
  // Vela Shallows (home system)
  { id: 'home', system: 0, name: 'Home Port Aurel', kind: 'station', x: 420, y: 850, r: 54, home: true, hue: 200,
    blurb: 'The last lit dock in the Shallows. Every chart begins and ends here.',
    sites: [ { name: 'Dockmaster\'s Ledger', give: { research: 12 }, text: 'Forty years of departures, three returns. The ledger leaves the last page blank for you.' },
             { name: 'Fuel Garden', give: { fuel: 10 }, text: 'Algae vats breathe out clean hydrogen. The dockmaster waves the bill away: "Come back alive."' } ] },
  { id: 'vela-prime', system: 0, name: 'Vela Prime', kind: 'ocean', x: 980, y: 520, r: 120, hue: 190,
    blurb: 'A warm ocean world stitched with island chains and one impossible lighthouse.',
    sites: [ { name: 'The Standing Lighthouse', give: { research: 18 }, text: 'It burns with no fuel and no keeper. Its beam points up, at nothing, patiently.' },
             { name: 'Tide Vault', give: { alloy: 4 }, text: 'A vault that only opens at low tide, full of charts drawn by a hand with six fingers.' } ] },
  { id: 'kestrel', system: 0, name: 'Kestrel Rest', kind: 'desert', x: 1560, y: 980, r: 92, hue: 36,
    blurb: 'Dune seas and a crashed surveyor whose beacon still blinks in Morse: STILL HERE.',
    sites: [ { name: 'The Blinking Wreck', give: { alloy: 5 }, text: 'The beacon is wired to a solar panel and a stubbornness older than the ship.' },
             { name: 'Glass Dune', give: { research: 14 }, text: 'Lightning fused the sand into a lens. Through it, the stars look one step closer.' } ] },
  { id: 'mira', system: 0, name: 'Mira\'s Veil', kind: 'gas', x: 2050, y: 480, r: 150, hue: 280,
    blurb: 'A ringed giant whose rings hum at exactly the frequency of a held breath.',
    sites: [ { name: 'Ring Scoop Run', give: { fuel: 12 }, text: 'Skim the rings and the tanks fill with ice. The hum follows you home for a day.' },
             { name: 'The Listening Moon', give: { research: 20 }, text: 'A moon with a crater shaped like an ear. Something down there is taking notes.' } ] },
  { id: 'relay-zero', system: 0, name: 'Relay Zero', kind: 'station', x: 1300, y: 1400, r: 46, hue: 210, station: true,
    blurb: 'An unmanned relay that refuels any ship and asks only one question back: "What did you see?"',
    sites: [ { name: 'Answer the Relay', give: { research: 10 }, text: 'You transmit your charts. The relay replies with charts older than the question.' },
             { name: 'Spare Parts Bay', give: { alloy: 4 }, text: 'Neat rows of hull plate, left by crews who never came back for them.' } ] },
  { id: 'orpheus', system: 0, name: 'Orpheus', kind: 'gas', x: 2280, y: 1250, r: 135, hue: 45, hidden: true,
    blurb: 'A hidden ringed world struck from every atlas — deliberately, the beacon says.',
    sites: [ { name: 'Beacon Beneath the Rings', give: { research: 30, artifact: 1 }, text: 'Older than every chart we carry, pulsing in Relay Zero\'s impossible rhythm.' },
             { name: 'Ring Ice Harvest', give: { fuel: 14, alloy: 3 }, text: 'The ice is pure enough to drink. The rings keep the receipt.' } ] },
  // Cinder Expanse
  { id: 'emberfall', system: 1, name: 'Emberfall', kind: 'lava', x: 520, y: 600, r: 105, hue: 14,
    blurb: 'A volcanic world where the rain is ash and the rivers run orange at night.',
    sites: [ { name: 'Obsidian Choir', give: { research: 18 }, text: 'Vents tuned by cooling lava sing in chords. The crew hums along without deciding to.' },
             { name: 'Slag Harvest', give: { alloy: 6 }, text: 'Rare metals sweat out of the crust in beads. Hot work, rich pay.' } ] },
  { id: 'broken-crown', system: 1, name: 'The Broken Crown', kind: 'desert', x: 1150, y: 380, r: 88, hue: 28,
    blurb: 'A shattered ring-world fragment, still holding its breath in a crown of stone.',
    sites: [ { name: 'Throne of Static', give: { research: 16 }, text: 'Sit in the stone throne and the radio fills with weather from a dead century.' },
             { name: 'Crown Shards', give: { alloy: 5 }, text: 'Each shard is a perfect right angle. Geology does not do right angles.' } ] },
  { id: 'ashlight', system: 1, name: 'Ashlight Station', kind: 'station', x: 1500, y: 1050, r: 50, hue: 30, station: true,
    blurb: 'A refinery station that burns comet ice and sells the light back to passing ships.',
    sites: [ { name: 'Refinery Tour', give: { research: 12 }, text: 'The chief engineer shows you the heart of the station: a comet, melting politely.' },
             { name: 'Comet Ice Dock', give: { fuel: 12 }, text: 'Fresh ice, fair price, no questions. The Cinder way.' } ] },
  { id: 'slag-reef', system: 1, name: 'Slag Reef', kind: 'reef', x: 1980, y: 640, r: 96, hue: 20,
    blurb: 'An asteroid reef where wrecked hulls drift in formation, like a school of iron fish.',
    sites: [ { name: 'The Iron School', give: { alloy: 7 }, text: 'Forty hulls, one heading, no engines. Something towed them into line.' },
             { name: 'Drift Beacon', give: { research: 14 }, text: 'A beacon that drifts against the current, uphill, forever.' } ] },
  { id: 'magma-throne', system: 1, name: 'Magma Throne', kind: 'lava', x: 900, y: 1350, r: 118, hue: 6,
    blurb: 'The hottest charted world in the Expanse. Its equator glows through the night side.',
    sites: [ { name: 'Throne Vent', give: { research: 22 }, text: 'A vent that erupts in prime numbers. The ship\'s computer refuses to comment.' },
             { name: 'Basalt Library', give: { alloy: 4, research: 8 }, text: 'Columns of basalt, each carved with one word. Together: a warning, or a recipe.' } ] },
  { id: 'pyre-heart', system: 1, name: 'Pyre Heart', kind: 'lava', x: 2280, y: 1300, r: 110, hue: 0, hidden: true,
    blurb: 'A hidden world with a heart of fire and a door that only opens for the well-charted.',
    sites: [ { name: 'The Heart Door', give: { research: 34, artifact: 1 }, text: 'The door opens when the atlas is nearly whole. Inside: a map of everywhere, unfinished.' },
             { name: 'Ember Vault', give: { alloy: 8 }, text: 'The vault is warm. The alloys inside are warmer. Take them and go.' } ] },
  // Silent Meridian
  { id: 'nacre', system: 2, name: 'Nacre', kind: 'ice', x: 560, y: 520, r: 100, hue: 210,
    blurb: 'An ice world paved in mother-of-pearl plains that shine under a violet sun.',
    sites: [ { name: 'Pearl Plains', give: { research: 18 }, text: 'The plains are shells, billions of them, all facing the same vanished sea.' },
             { name: 'Frozen Signal', give: { alloy: 4 }, text: 'A signal frozen mid-transmission in the ice. Thaw it and it finishes the sentence.' } ] },
  { id: 'meridian-toll', system: 2, name: 'The Meridian Toll', kind: 'gate-world', x: 1250, y: 850, r: 84, hue: 262,
    blurb: 'A toll gate older than the Meridian itself. It charges one true fact per passage.',
    sites: [ { name: 'Pay the Toll', give: { research: 20 }, text: 'You pay with the fact that Orpheus exists. The gate accepts, and rings like a bell.' },
             { name: 'Toll Ledger', give: { alloy: 5 }, text: 'Every fact ever paid, catalogued. Some of them are about you.' } ] },
  { id: 'echo-shoal', system: 2, name: 'Echo Shoal', kind: 'reef', x: 1850, y: 420, r: 90, hue: 240,
    blurb: 'A reef of resonant stones. Shout here and the echo returns in another language.',
    sites: [ { name: 'The Answering Stone', give: { research: 16 }, text: 'It answers questions with better questions. The crew leaves thoughtful and annoyed.' },
             { name: 'Resonant Harvest', give: { alloy: 5 }, text: 'Stones that sing when struck. The hold hums all the way home.' } ] },
  { id: 'hollow-sun', system: 2, name: 'Hollow Sun', kind: 'crystal', x: 2050, y: 1150, r: 112, hue: 270,
    blurb: 'A crystal world grown around a dead star, lit from inside by trapped light.',
    sites: [ { name: 'The Trapped Noon', give: { research: 24 }, text: 'Noon, bottled at the moment the star died. It is still warm. It is still noon.' },
             { name: 'Crystal Cut', give: { alloy: 6 }, text: 'One clean cut frees a lens that bends starlight around corners.' } ] },
  { id: 'archivist-relay', system: 2, name: 'Archivist Relay', kind: 'station', x: 800, y: 1300, r: 48, hue: 255, station: true,
    blurb: 'A relay that archives every transmission it hears, including the ones from tomorrow.',
    sites: [ { name: 'Tomorrow\'s Archive', give: { research: 16 }, text: 'A transmission dated next week, in your voice, saying: "The map is almost whole."' },
             { name: 'Spare Array', give: { alloy: 4 }, text: 'Antenna parts in perfect order. The Archivist labels everything, even the labels.' } ] },
  { id: 'vesper', system: 2, name: 'Vesper-6', kind: 'crystal', x: 2300, y: 1450, r: 98, hue: 290, hidden: true,
    blurb: 'A hidden garden of glass: crystalline organisms that sing when the signal passes.',
    sites: [ { name: 'The Glass Garden', give: { research: 32, artifact: 1 }, text: 'The organisms sing your ship\'s name in harmony. You never told them your name.' },
             { name: 'Chime Harvest', give: { alloy: 6 }, text: 'Glass chimes that ring in vacuum. Physics files a complaint; the crew keeps one.' } ] },
  // Verdant Drift
  { id: 'sylva', system: 3, name: 'Sylva Prime', kind: 'jungle', x: 600, y: 560, r: 115, hue: 140,
    blurb: 'A canopy world where the forest grows upward in spirals and the rain falls sideways.',
    sites: [ { name: 'Spiral Canopy', give: { research: 20 }, text: 'The trees grow toward a light that is not the sun. The spirals point the way onward.' },
             { name: 'Rain That Falls Sideways', give: { fuel: 8, research: 6 }, text: 'Collect the sideways rain: it is distilled, sweet, and faintly electric.' } ] },
  { id: 'root-relay', system: 3, name: 'Root Relay', kind: 'station', x: 1200, y: 1100, r: 50, hue: 150, station: true,
    blurb: 'A relay station grown, not built: roots for cables, leaves for dishes, patience for power.',
    sites: [ { name: 'The Root Network', give: { research: 16 }, text: 'The roots carry signals between worlds. The Drift has been talking to itself for ages.' },
             { name: 'Leaf Dish Array', give: { alloy: 4 }, text: 'Dishes of living leaf, turning to follow your ship. Helpful. Slightly eerie.' } ] },
  { id: 'pollen-buoy', system: 3, name: 'Pollen Buoy', kind: 'reef', x: 1700, y: 480, r: 82, hue: 110,
    blurb: 'A buoy adrift in a pollen cloud so thick the stars turn gold at noon.',
    sites: [ { name: 'The Golden Noon', give: { research: 14 }, text: 'Pollen from a forest with no planet. Somewhere, a garden is missing its sky.' },
             { name: 'Buoy Log', give: { alloy: 4 }, text: 'The buoy logs every passing ship. Yours is the first in ninety years.' } ] },
  { id: 'spore-reef', system: 3, name: 'The Spore Reef', kind: 'reef', x: 2050, y: 1000, r: 104, hue: 160,
    blurb: 'A reef of giant spores, each one a slow green lantern drifting between worlds.',
    sites: [ { name: 'Lantern Drift', give: { research: 18 }, text: 'Ride the lantern current and the reef carries you farther than fuel ever could.' },
             { name: 'Spore Sample', give: { alloy: 5 }, text: 'A spore that grows toward music. The hold now has a small, humming garden.' } ] },
  { id: 'canopy-station', system: 3, name: 'Canopy Station', kind: 'station', x: 950, y: 1450, r: 52, hue: 130, station: true,
    blurb: 'A station woven into a single vast tree, docked in the branches above the clouds.',
    sites: [ { name: 'The Branch Dock', give: { research: 14 }, text: 'Docking clamps of living wood. They hold gently, like a hand.' },
             { name: 'Seed Vault', give: { fuel: 10, research: 8 }, text: 'Seeds from every charted world, kept against a dark day. Yours are added to the row.' } ] },
  { id: 'chloris', system: 3, name: 'Chloris', kind: 'jungle', x: 2320, y: 1400, r: 108, hue: 95, hidden: true,
    blurb: 'A hidden world where the forest remembers every visitor and grows their names in bark.',
    sites: [ { name: 'The Bark of Names', give: { research: 34, artifact: 1 }, text: 'Your name is already there, grown years ago. Under it, a second name: the Cartographer\'s.' },
             { name: 'First Seed', give: { alloy: 7 }, text: 'The first seed of the Drift, still warm. Plant it anywhere and something listens.' } ] },
];

export const UPGRADES = [
  { id: 'tank', name: 'Extended Tanks', cost: { research: 30, alloy: 4 }, desc: 'Fuel capacity 20 → 32. Longer legs between stations.' },
  { id: 'thruster', name: 'Ion Thruster', cost: { research: 35, alloy: 5 }, desc: 'Thrust +35%, fuel burn −20%. Feel the push.' },
  { id: 'scanner', name: 'Deep Scanner', cost: { research: 40, alloy: 5 }, desc: 'Scan radius +60%. Hidden worlds answer from farther away.' },
  { id: 'plating', name: 'Hull Plating', cost: { research: 25, alloy: 8 }, desc: 'Asteroid hits cost half hull. Bounce, don\'t break.' },
  { id: 'scoop', name: 'Ring Scoop', cost: { research: 30, alloy: 6 }, desc: 'Orbiting a gas giant slowly refills fuel from its rings.' },
  { id: 'gyro', name: 'Gyro Stabilizer', cost: { research: 28, alloy: 4 }, desc: 'Drift damping doubled. The ship goes where you point it.' },
  { id: 'shield', name: 'Deflector Shield', cost: { research: 45, alloy: 8 }, desc: 'First asteroid hit each system is free. A visible bubble of safety.' },
  { id: 'warpcoil', name: 'Warp Coil', cost: { research: 50, alloy: 10 }, desc: 'Jump gates cost 2 less fuel. The map shrinks; the void notices.' },
];

export const MEDALS = [
  { id: 'first-landing', name: 'First Landing', hint: 'Chart your first world' },
  { id: 'system-vela', name: 'Shallows Surveyor', hint: 'Chart all 6 worlds of the Vela Shallows' },
  { id: 'system-cinder', name: 'Cinder Runner', hint: 'Chart all 6 worlds of the Cinder Expanse' },
  { id: 'system-meridian', name: 'Meridian Listener', hint: 'Chart all 6 worlds of the Silent Meridian' },
  { id: 'system-verdant', name: 'Drift Gardener', hint: 'Chart all 6 worlds of the Verdant Drift' },
  { id: 'hidden-finder', name: 'Hidden Finder', hint: 'Reveal a hidden world with your scan' },
  { id: 'all-hidden', name: 'Beyond the Map', hint: 'Reveal all 4 hidden worlds' },
  { id: 'fuel-miser', name: 'Fuel Miser', hint: 'Finish a system without refuelling' },
  { id: 'swift', name: 'Swift Surveyor', hint: 'Complete the atlas inside par (40 days)' },
  { id: 'cartographer', name: 'Cartographer\'s Heir', hint: 'Chart all 24 worlds and dock at Home Port' },
];

export function worldById(id) { return WORLDS.find((w) => w.id === id); }
export function worldsInSystem(s) { return WORLDS.filter((w) => w.system === s); }
export function gatePosition(system) {
  // Jump gates sit at the east edge of systems 0..2 and west edge of 1..3.
  return { east: { x: SYSTEM_W - 160, y: SYSTEM_H / 2 }, west: { x: 160, y: SYSTEM_H / 2 } };
}
export function jumpCost(fromSystem, toSystem, hasWarpCoil) {
  const base = SYSTEMS[Math.max(fromSystem, toSystem)].gateCost;
  return Math.max(1, base - (hasWarpCoil ? 2 : 0));
}
