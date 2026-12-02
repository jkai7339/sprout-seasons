// All sound is synthesised with WebAudio: no audio files, no network. The context is created
// on the first user gesture (browsers require it) and every effect is a short oscillator or a
// burst of filtered noise.
export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context !== null) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, dur, type, gain, delay = 0, slideTo = 0) {
    if (!context || muted) return;
    const t0 = context.currentTime + delay;
    const osc = context.createOscillator();
    const g = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, filterFreq, gain, delay = 0) {
    if (!context || muted) return;
    const t0 = context.currentTime + delay;
    const len = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, len, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = context.createBufferSource();
    src.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = context.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t0);
  }

  const sounds = {
    click() { tone(660, 0.06, 'triangle', 0.25); },
    plant() { tone(190, 0.14, 'sine', 0.5, 0, 90); noise(0.08, 500, 0.15); },
    water() { noise(0.35, 2600, 0.28); noise(0.3, 1800, 0.18, 0.08); },
    harvest() { tone(523, 0.12, 'triangle', 0.4); tone(659, 0.12, 'triangle', 0.4, 0.09); tone(784, 0.2, 'triangle', 0.45, 0.18); },
    coin() { tone(988, 0.09, 'sine', 0.35); tone(1319, 0.16, 'sine', 0.35, 0.07); },
    weed() { noise(0.12, 900, 0.35); tone(300, 0.1, 'square', 0.12, 0, 140); },
    error() { tone(140, 0.18, 'square', 0.2, 0, 90); },
    day() { tone(392, 0.16, 'sine', 0.35); tone(523, 0.24, 'sine', 0.35, 0.12); },
    season() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.35, i * 0.11)); },
    win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, 'triangle', 0.4, i * 0.12)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.35, i * 0.14)); },
    rain() { noise(0.5, 1200, 0.1); },
  };

  return {
    ensure,
    play(name) {
      if (muted || !ensure()) return;
      if (context.state === 'suspended') context.resume().catch(() => {});
      const fn = sounds[name];
      if (fn) fn();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
  };
}
