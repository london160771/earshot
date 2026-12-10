import { ScreenHeading } from '../components/ScreenHeading.jsx';
import { ShortcutList } from '../components/ShortcutList.jsx';
import { SPEECH_MODES } from '../core/speechModes.js';

const MODE_OPTIONS = [
  {
    value: SPEECH_MODES.SCREEN_READER,
    label: 'Screen reader mode',
    hint: 'Your screen reader speaks. Earshot stays silent.',
  },
  {
    value: SPEECH_MODES.VOICE,
    label: 'Built-in voice mode',
    hint: 'Earshot speaks with its own voice.',
  },
];

export function SettingsScreen({ mode, setMode }) {
  return (
    <>
      <ScreenHeading>Settings and help</ScreenHeading>
      <fieldset className="mode-fieldset">
        <legend>Speech mode</legend>
        {MODE_OPTIONS.map((option) => (
          <div key={option.value} className="radio-row">
            <input
              type="radio"
              id={`mode-${option.value}`}
              name="speech-mode"
              value={option.value}
              checked={mode === option.value}
              onChange={() => setMode(option.value)}
              aria-describedby={`mode-${option.value}-hint`}
            />
            <label htmlFor={`mode-${option.value}`}>{option.label}</label>
            <p id={`mode-${option.value}-hint`} className="hint">
              {option.hint}
            </p>
          </div>
        ))}
      </fieldset>
      <h2>Keyboard shortcuts</h2>
      <ShortcutList />
    </>
  );
}
