import { useApp } from '../appContext.js';
import { BrandMark } from '../components/BrandMark.jsx';
import { CommandBar } from '../components/CommandBar.jsx';
import { ScreenHeading } from '../components/ScreenHeading.jsx';
import { VoiceFeedback } from '../components/VoiceFeedback.jsx';
import { VOICE_UNSUPPORTED } from '../speech/recognizer.js';

export function CarScreen() {
  const { voice } = useApp();
  return (
    <div className="car-mode">
      <ScreenHeading>Car and gym mode</ScreenHeading>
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
