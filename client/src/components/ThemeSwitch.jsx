import { useId } from 'react';
import { THEMES } from '../core/theme.js';
import { useTheme } from '../theme/useTheme.js';

const OPTIONS = Object.freeze([
  {
    value: THEMES.LIGHT,
    label: 'Light',
    paths: [
      'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
      'M12 2v2',
      'M12 20v2',
      'm4.9 4.9 1.4 1.4',
      'm17.7 17.7 1.4 1.4',
      'M2 12h2',
      'M20 12h2',
      'm6.3 17.7-1.4 1.4',
      'm19.1 4.9-1.4 1.4',
    ],
  },
  { value: THEMES.DARK, label: 'Dark', paths: ['M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z'] },
  {
    value: THEMES.SYSTEM,
    label: 'System',
    paths: [
      'M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z',
      'M8 20h8',
      'M12 16v4',
    ],
  },
]);

export function ThemeSwitch({ compact = false }) {
  const [theme, setTheme] = useTheme();
  const name = useId();
  return (
    <fieldset className={compact ? 'theme-switch is-compact' : 'theme-switch'}>
      <legend className={compact ? 'visually-hidden' : undefined}>Theme</legend>
      <div className="theme-options">
        {OPTIONS.map((option) => (
          <label key={option.value} className="theme-option">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={theme === option.value}
              onChange={() => setTheme(option.value)}
            />
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              {option.paths.map((d) => (
                <path key={d} d={d} />
              ))}
            </svg>
            <span className={compact ? 'visually-hidden' : undefined}>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
