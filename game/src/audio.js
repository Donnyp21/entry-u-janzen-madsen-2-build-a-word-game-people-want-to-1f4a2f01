// WORDSTACK — audio: tiny WebAudio bleeps, no sound files.
// Created lazily on the first user gesture (browsers block audio before
// one); every call is a no-op while muted or before that first gesture.

export function makeAudio() {
  let ctx = null;
  const api = {
    ensure() {
      if (!ctx) {
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
      }
      if (ctx && ctx.state === 'suspended') void ctx.resume();
      return ctx;
    },
    tone(freq, dur, type = 'sine', vol = 0.06) {
      const c = api.ensure();
      if (!c) return;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(vol, c.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
      osc.connect(gain).connect(c.destination);
      osc.start();
      osc.stop(c.currentTime + dur);
    },
    blip(freq, dur = 0.05) { api.tone(freq, dur, 'sine', 0.05); },
    thunk() { api.tone(140, 0.09, 'triangle', 0.09); },
    clear(wordLen) {
      // A little rising arpeggio; longer words climb higher.
      const base = 440;
      for (let i = 0; i < Math.min(wordLen, 6); i++) {
        setTimeout(() => api.tone(base * (1 + i * 0.12), 0.09, 'sine', 0.07), i * 55);
      }
    },
    levelUp() { [523, 659, 784].forEach((f, i) => setTimeout(() => api.tone(f, 0.12, 'triangle', 0.08), i * 70)); },
    gameOver() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => api.tone(f, 0.18, 'sawtooth', 0.05), i * 110)); },
  };
  return api;
}
