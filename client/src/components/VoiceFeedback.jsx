import { useApp } from '../appContext.js';
import { SPEECH_MODES } from '../core/speechModes.js';
import { useAnnouncer } from '../speech/announcerContext.js';

const LISTENING_TEXT = 'Listening. Speak now.';
const SILENT_MODE_HINT =
  'Earshot is in screen reader mode, so it shows replies here instead of speaking. Turn on built-in voice mode in Settings to hear them.';

export function VoiceFeedback() {
  const { voice, mode } = useApp();
  const { lastSaid } = useAnnouncer();
  const hasActivity = voice.listening || voice.heard || lastSaid;
  if (!hasActivity) return null;
  return (
    <div className="voice-feedback" data-testid="voice-feedback">
      {voice.listening && <p className="voice-status">{LISTENING_TEXT}</p>}
      {!voice.listening && voice.heard && (
        <p className="voice-status">
          <span className="voice-label">You said: </span>
          {voice.heard}
        </p>
      )}
      {lastSaid && (
        <p className="voice-reply">
          <span className="voice-label">Earshot: </span>
          {lastSaid}
        </p>
      )}
      {mode === SPEECH_MODES.SCREEN_READER && voice.heard && (
        <p className="hint">{SILENT_MODE_HINT}</p>
      )}
    </div>
  );
}
