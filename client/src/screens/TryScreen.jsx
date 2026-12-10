import { ScreenHeading } from '../components/ScreenHeading.jsx';

export function TryScreen() {
  return (
    <>
      <ScreenHeading>Try it</ScreenHeading>
      <p>Listen without signing up. Read-only: nothing can be signed or sent here.</p>
      <p className="status-note">The demo wallet is not built yet.</p>
    </>
  );
}
