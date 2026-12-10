const MESSAGES = Object.freeze({
  'not-allowed': 'Microphone permission was denied. Use the keys or type a command.',
  'service-not-allowed': 'Microphone permission was denied. Use the keys or type a command.',
  'no-speech': "I didn't hear anything. Try again.",
  network: 'Voice input needs a network connection. Use the keys or type a command.',
  'audio-capture': 'No microphone was found. Use the keys or type a command.',
});
const FALLBACK = 'Voice input stopped. Try again, or type a command.';

export const VOICE_UNSUPPORTED =
  'Voice input is not supported in this browser. Use the keys or type a command.';

export function recognitionClass(win = globalThis) {
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function recognitionErrorText(code) {
  return MESSAGES[code] ?? FALLBACK;
}

export function createRecognizer(Recognition = recognitionClass()) {
  return {
    supported: Boolean(Recognition),
    listen() {
      return new Promise((resolve, reject) => {
        const recognition = new Recognition();
        let settled = false;
        recognition.lang = 'en-US';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;
        recognition.continuous = false;
        recognition.onresult = (event) => {
          settled = true;
          const best = event.results[0][0];
          resolve({ text: best.transcript, confidence: best.confidence ?? 0 });
        };
        recognition.onerror = (event) => {
          settled = true;
          reject(new Error(event.error ?? 'error'));
        };
        recognition.onend = () => {
          if (!settled) reject(new Error('no-speech'));
        };
        recognition.start();
      });
    },
  };
}
