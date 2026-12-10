const RAMP_S = 2;
const MASTER_RAMP_S = 0.3;

export function createRadio(context) {
  const master = context.createGain();
  master.gain.setValueAtTime(0, context.currentTime);
  master.connect(context.destination);
  const voices = new Map();

  function createVoice(mix) {
    const osc = context.createOscillator();
    const gain = context.createGain();
    const lfo = context.createOscillator();
    const lfoDepth = context.createGain();
    osc.type = mix.wave;
    lfo.frequency.setValueAtTime(mix.lfoHz, context.currentTime);
    lfoDepth.gain.setValueAtTime(mix.gain / 2, context.currentTime);
    lfo.connect(lfoDepth);
    lfoDepth.connect(gain.gain);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    lfo.start();
    return { osc, gain, lfo, lfoDepth };
  }

  function applyMix(voice, mix) {
    const t = context.currentTime + RAMP_S;
    voice.osc.frequency.linearRampToValueAtTime(mix.freqHz, t);
    voice.osc.detune.linearRampToValueAtTime(mix.detuneCents, t);
    voice.gain.gain.linearRampToValueAtTime(mix.gain, t);
    voice.lfo.frequency.linearRampToValueAtTime(mix.lfoHz, t);
    voice.lfoDepth.gain.linearRampToValueAtTime(mix.gain / 2, t);
  }

  function removeVoice(key) {
    const voice = voices.get(key);
    voice.osc.stop();
    voice.lfo.stop();
    voices.delete(key);
  }

  return {
    update(mixes) {
      const keys = new Set(mixes.map((m) => m.key));
      for (const key of [...voices.keys()]) if (!keys.has(key)) removeVoice(key);
      for (const mix of mixes) {
        if (!voices.has(mix.key)) voices.set(mix.key, createVoice(mix));
        applyMix(voices.get(mix.key), mix);
      }
    },
    setVolume(volume) {
      master.gain.linearRampToValueAtTime(volume, context.currentTime + MASTER_RAMP_S);
    },
    stop() {
      for (const key of [...voices.keys()]) removeVoice(key);
      master.disconnect();
    },
    voiceCount: () => voices.size,
  };
}
