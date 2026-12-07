// sound-synth.js — synthesized WebAudio feedback: thrust hum, scan ping,
// discovery chord, medal chime, jump swell. No audio files, no network.

let ctx = null;
let muted = false;
let thrustOsc = null;
let thrustGain = null;

export function setMuted(m) { muted = m; if (thrustGain) thrustGain.gain.value = 0; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(vol || 0.12, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g).connect(ac.destination);
  o.start(); o.stop(ac.currentTime + dur);
}

export function scanPing() { tone(880, 0.5, 'sine', 0.14, 1320); }
export function revealChord() { tone(523, 0.5, 'triangle', 0.14); tone(659, 0.6, 'triangle', 0.12); tone(784, 0.8, 'triangle', 0.12); }
export function discoveryChord() { tone(392, 0.4, 'triangle', 0.13); tone(587, 0.55, 'triangle', 0.11); }
export function medalChime() { tone(1046, 0.35, 'sine', 0.13); tone(1568, 0.5, 'sine', 0.1); }
export function jumpSwell() { tone(160, 0.9, 'sawtooth', 0.07, 720); }
export function thud() { tone(90, 0.25, 'square', 0.16, 50); }
export function click() { tone(660, 0.08, 'square', 0.06); }

export function setThrust(active) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  if (active && !thrustOsc) {
    thrustOsc = ac.createOscillator();
    thrustGain = ac.createGain();
    thrustOsc.type = 'sawtooth';
    thrustOsc.frequency.value = 62;
    thrustGain.gain.value = 0.045;
    thrustOsc.connect(thrustGain).connect(ac.destination);
    thrustOsc.start();
  } else if (!active && thrustOsc) {
    try { thrustOsc.stop(); } catch {}
    thrustOsc = null; thrustGain = null;
  }
}
