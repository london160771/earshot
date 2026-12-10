import { useApp } from '../appContext.js';
import { AccountControls } from '../components/AccountControls.jsx';
import { ScreenHeading } from '../components/ScreenHeading.jsx';
import { ThemeSwitch } from '../components/ThemeSwitch.jsx';
import { ShortcutList } from '../components/ShortcutList.jsx';
import { SPEECH_MODES } from '../core/speechModes.js';

const THRESHOLD_OPTIONS = [1, 2, 3, 5, 10, 20];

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

export function SettingsScreen() {
  const { mode, changeMode, auth, thresholdPct, changeThreshold } = useApp();
  return (
    <>
      <ScreenHeading>Settings and help</ScreenHeading>
      <AccountControls />
      <p className="hint">
        {auth.session
          ? 'Your settings are saved to your wallet account.'
          : 'Not signed in: settings are kept only in this browser.'}
      </p>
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
              onChange={() => changeMode(option.value)}
              aria-describedby={`mode-${option.value}-hint`}
            />
            <label htmlFor={`mode-${option.value}`}>{option.label}</label>
            <p id={`mode-${option.value}-hint`} className="hint">
              {option.hint}
            </p>
          </div>
        ))}
      </fieldset>
      <ThemeSwitch />
      <label htmlFor="alert-threshold" className="block-label">
        Alert when a watched token moves this many percent in 15 minutes
      </label>
      <select
        id="alert-threshold"
        value={thresholdPct}
        onChange={(event) => changeThreshold(Number(event.target.value))}
      >
        {THRESHOLD_OPTIONS.map((value) => (
          <option key={value} value={value}>
            {value}%
          </option>
        ))}
      </select>
      <h2>Keyboard shortcuts</h2>
      <ShortcutList />
    </>
  );
}
