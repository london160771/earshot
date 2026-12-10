export function createAudioEngine(AudioContextClass = globalThis.AudioContext) {
  let context = null;
  return {
    isSupported: () => Boolean(AudioContextClass),
    async context() {
      if (!AudioContextClass) return null;
      if (!context) context = new AudioContextClass();
      if (context.state === 'suspended') await context.resume();
      return context;
    },
  };
}
