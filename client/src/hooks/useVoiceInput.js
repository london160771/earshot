import { useCallback, useState } from 'react';
import { createRecognizer, recognitionErrorText } from '../speech/recognizer.js';

export function useVoiceInput({ onHeard, announce, stop }) {
  const [recognizer] = useState(() => createRecognizer());
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState('');

  const listen = useCallback(async () => {
    if (!recognizer.supported || listening) return;
    stop();
    setListening(true);
    setHeard('');
    try {
      const result = await recognizer.listen();
      setListening(false);
      setHeard(result.text);
      await onHeard(result.text, { confidence: result.confidence });
    } catch (err) {
      setListening(false);
      announce(recognitionErrorText(err.message), { assertive: true });
    }
  }, [recognizer, listening, onHeard, announce, stop]);

  return { supported: recognizer.supported, listening, heard, listen };
}
