/* Ember Reach: all sound is synthesized with WebAudio — no audio files. */

export function createSoundBank() {
  return { ctx: null, muted: false, thrustGain: null, thrustNodes: null };
}

/** Start the audio context on the first user gesture; safe to call repeatedly. */
export function unlockAudio(bank) {
  if (bank.ctx) {
    if (bank.ctx.state === 'suspended') bank.ctx.resume();
    return;
  }
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    bank.ctx = new Ctx();
    const buffer = bank.ctx.createBuffer(1, bank.ctx.sampleRate, bank.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = bank.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = bank.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = bank.ctx.createGain();
    gain.gain.value = 0;
    noise.connect(filter).connect(gain).connect(bank.ctx.destination);
    noise.start();
    bank.thrustGain = gain;
    bank.thrustNodes = { noise, filter };
  } catch {
    bank.ctx = null;
  }
}

/** The engine hum follows the throttle: 0 when coasting, louder while thrusting. */
export function setThrustSound(bank, thrusting) {
  if (!bank.ctx || !bank.thrustGain) return;
  bank.thrustGain.gain.setTargetAtTime(
    bank.muted ? 0 : thrusting ? 0.05 : 0,
    bank.ctx.currentTime,
    0.08,
  );
}

/** One short tone: a blip for the scan tick, a chime for a discovery. */
export function playTone(bank, frequency, duration, type, volume) {
  if (!bank.ctx || bank.muted) return;
  try {
    const osc = bank.ctx.createOscillator();
    const gain = bank.ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, bank.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, bank.ctx.currentTime + duration);
    osc.connect(gain).connect(bank.ctx.destination);
    osc.start();
    osc.stop(bank.ctx.currentTime + duration);
  } catch {
    /* Sound is decoration; a failure never stops the game. */
  }
}

/** Two rising notes: a survey completed. */
export function playDiscoveryChime(bank) {
  playTone(bank, 523, 0.18, 'sine', 0.12);
  setTimeout(() => playTone(bank, 784, 0.3, 'sine', 0.12), 110);
}

/** A low warning buzz: hull damage or the flare zone. */
export function playAlarm(bank) {
  playTone(bank, 140, 0.25, 'square', 0.06);
}
