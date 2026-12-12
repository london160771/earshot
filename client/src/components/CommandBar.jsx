import { useState } from 'react';
import { useApp } from '../appContext.js';
import { useAnnouncer } from '../speech/announcerContext.js';
import { VOICE_UNSUPPORTED } from '../speech/recognizer.js';
import { VoiceFeedback } from './VoiceFeedback.jsx';

export function CommandBar({
  id = 'command-input',
  label = 'Say or type a command',
  explainUnsupported = true,
}) {
  const { runCommand, voice, trade } = useApp();
  const { stop } = useAnnouncer();
  const [text, setText] = useState('');

  const submit = (event) => {
    event.preventDefault();
    const command = text.trim();
    setText('');
    stop();
    if (!command && trade.awaitingConfirm) return runCommand('confirm');
    runCommand(command);
  };

  return (
    <section aria-labelledby={`${id}-heading`} className="panel command-bar">
      <h2 id={`${id}-heading`} className="visually-hidden">
        Commands
      </h2>
      <form className="chart-form" onSubmit={submit} noValidate>
        <label htmlFor={id}>{label}</label>
        <p id={`${id}-hint`} className="hint">
          For example: play BONK&apos;s week, read my wallet, radio market, help.
        </p>
        <input
          id={id}
          type="text"
          autoComplete="off"
          spellCheck="false"
          aria-describedby={`${id}-hint`}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />
        <div className="button-row">
          <button type="submit">Run command</button>
          {voice.supported && (
            <button type="button" onClick={voice.listen} aria-pressed={voice.listening}>
              {voice.listening ? 'Listening…' : 'Speak a command'}
            </button>
          )}
        </div>
        {!voice.supported && explainUnsupported && <p className="hint">{VOICE_UNSUPPORTED}</p>}
      </form>
      <VoiceFeedback />
    </section>
  );
}
