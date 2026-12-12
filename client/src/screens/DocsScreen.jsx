import { BlindGuide } from '../components/docs/BlindGuide.jsx';
import { SightedGuide } from '../components/docs/SightedGuide.jsx';
import { ScreenHeading } from '../components/ScreenHeading.jsx';

export function DocsScreen() {
  return (
    <div className="docs">
      <ScreenHeading>Docs</ScreenHeading>
      <p className="lead">
        Nothing leaves your wallet until you have heard the full deal and said yes twice.
      </p>
      <nav aria-label="Guides" className="panel docs-toc">
        <h2 className="visually-hidden">Choose a guide</h2>
        <ul>
          <li>
            <a href="#blind-guide">Guide for blind and screen reader users</a>
          </li>
          <li>
            <a href="#sighted-guide">Guide for sighted users</a>
          </li>
        </ul>
      </nav>
      <BlindGuide />
      <SightedGuide />
      <p className="hint">
        Designed from published research with blind users. Not yet tested with blind users.
      </p>
    </div>
  );
}
