import { SPEECH_MODES } from '../core/speechModes.js';

export function createAnnouncer({ getMode, writeLiveRegion, synth, createUtterance }) {
  const queue = [];
  let speaking = false;

  function speakNext() {
    if (speaking || queue.length === 0) return;
    speaking = true;
    const utterance = createUtterance(queue.shift());
    const finish = () => {
      speaking = false;
      speakNext();
    };
    utterance.onend = finish;
    utterance.onerror = finish;
    synth.speak(utterance);
  }

  function canSpeak() {
    return getMode() === SPEECH_MODES.VOICE && Boolean(synth) && Boolean(createUtterance);
  }

  return {
    announce(text, { assertive = false } = {}) {
      if (!canSpeak()) {
        writeLiveRegion(text, assertive);
        return;
      }
      queue.push(text);
      speakNext();
    },
    stop() {
      queue.length = 0;
      if (!canSpeak()) return;
      speaking = false;
      synth.cancel();
    },
  };
}
