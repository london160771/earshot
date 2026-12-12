import { VOICE_EXAMPLE_GROUPS } from '../../core/voiceExamples.js';

export function VoiceExampleList({ headingLevel = 4 }) {
  const Heading = `h${headingLevel}`;
  return (
    <div className="voice-examples">
      {VOICE_EXAMPLE_GROUPS.map((group) => (
        <section key={group.title} aria-label={group.title} className="voice-group">
          <Heading>{group.title}</Heading>
          <ul>
            {group.examples.map((example) => (
              <li key={example.say}>&ldquo;{example.say}&rdquo;</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
