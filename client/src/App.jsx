import { usePath } from './routing/usePath.js';
import { AnnouncerProvider } from './speech/AnnouncerProvider.jsx';
import { useSpeechMode } from './speech/useSpeechMode.js';
import { Shell } from './Shell.jsx';

export function App() {
  const { path, navigate } = usePath();
  const [mode, setMode] = useSpeechMode();
  return (
    <AnnouncerProvider mode={mode}>
      <Shell path={path} navigate={navigate} mode={mode} setMode={setMode} />
    </AnnouncerProvider>
  );
}
