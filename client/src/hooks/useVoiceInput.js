import { useCallback, useState } from 'react';
import { createRecognizer, recognitionErrorText } from '../speech/recognizer.js';

export function useVoiceInput({ onHeard, announce }) {
  const [recognizer] = useState(() => createRecognizer());
  const [listening, setListening] = useState(false);

  const listen = useCallback(async () => {
    if (!recognizer.supported || listening) return;
    setListening(true);
    try {
      const heard = await recognizer.listen();
      setListening(false);
      await onHeard(heard.text, { confidence: heard.confidence });
    } catch (err) {
      setListening(false);
      announce(recognitionErrorText(err.message), { assertive: true });
    }
  }, [recognizer, listening, onHeard, announce]);

  return { supported: recognizer.supported, listening, listen };
}
