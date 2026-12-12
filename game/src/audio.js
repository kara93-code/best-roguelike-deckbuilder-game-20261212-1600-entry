// Tiny synthesized sounds, no audio files. Starts on first input.
let ctx = null;
export function blip(kind) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    const notes = { play:[520,0.07], hit:[180,0.12], bank:[880,0.09], hurt:[110,0.16], win:[660,0.2], pick:[740,0.08] }[kind] || [440,0.08];
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = kind === 'hit' || kind === 'hurt' ? 'sawtooth' : 'triangle';
    o.frequency.setValueAtTime(notes[0], t);
    o.frequency.exponentialRampToValueAtTime(Math.max(60, notes[0] * 0.6), t + notes[1]);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + notes[1]);
    o.connect(g).connect(ctx.destination);
    o.start(t); o.stop(t + notes[1] + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}
