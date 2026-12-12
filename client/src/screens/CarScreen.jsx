import { useApp } from '../appContext.js';
import { BrandMark } from '../components/BrandMark.jsx';
import { CommandBar } from '../components/CommandBar.jsx';
import { ScreenHeading } from '../components/ScreenHeading.jsx';
import { VoiceFeedback } from '../components/VoiceFeedback.jsx';
import { SPEECH_MODES } from '../core/speechModes.js';
import { VOICE_UNSUPPORTED } from '../speech/recognizer.js';

const SILENT_NOTE =
  'Replies are silent in screen reader mode. Turn on spoken replies to hear Earshot through your speaker.';

export function CarScreen() {
  const { voice, mode, changeMode } = useApp();
  const silent = mode === SPEECH_MODES.SCREEN_READER;
  return (
    <div className="car-mode">
      <ScreenHeading>Car and gym mode</ScreenHeading>
      {silent && (
        <div className="car-speaker">
          <p>{SILENT_NOTE}</p>
          <button type="button" onClick={() => changeMode(SPEECH_MODES.VOICE)}>
            Turn on spoken replies
          </button>
        </div>
      )}
      {voice.supported ? (
        <button
          type="button"
          className="talk-button"
          onClick={voice.listen}
          aria-pressed={voice.listening}
          aria-describedby="car-hint"
        >
          <BrandMark live={voice.listening} />
          {voice.listening ? 'Listening…' : 'Tap and speak'}
        </button>
      ) : (
        <p className="car-unsupported">{VOICE_UNSUPPORTED}</p>
      )}
      <p id="car-hint" className="hint">
        Say a command, like &quot;read my wallet&quot; or &quot;play SOL day&quot;. Swaps still need
        two confirmations. Say &quot;exit car mode&quot; or press M to leave.
      </p>
      {voice.supported && <VoiceFeedback />}
      {!voice.supported && <CommandBar id="car-command" explainUnsupported={false} />}
    </div>
  );
}
