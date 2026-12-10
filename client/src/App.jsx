import { usePath } from './routing/usePath.js';
import { AnnouncerProvider } from './speech/AnnouncerProvider.jsx';
import { useSpeechMode } from './speech/useSpeechMode.js';
import { useVoiceRate } from './hooks/useVoiceRate.js';
import { Shell } from './Shell.jsx';

export function App() {
  const { path, navigate } = usePath();
  const [mode, setMode] = useSpeechMode();
  const [rate, setRate] = useVoiceRate();
  return (
    <AnnouncerProvider mode={mode} rate={rate}>
      <Shell
        path={path}
        navigate={navigate}
        mode={mode}
        setMode={setMode}
        rate={rate}
        setRate={setRate}
      />
    </AnnouncerProvider>
  );
}
