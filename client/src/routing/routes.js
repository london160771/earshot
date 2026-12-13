import { CarScreen } from '../screens/CarScreen.jsx';
import { DocsScreen } from '../screens/DocsScreen.jsx';
import { ListenScreen } from '../screens/ListenScreen.jsx';
import { MarketsScreen } from '../screens/MarketsScreen.jsx';
import { NotFoundScreen } from '../screens/NotFoundScreen.jsx';
import { SettingsScreen } from '../screens/SettingsScreen.jsx';
import { TradeScreen } from '../screens/TradeScreen.jsx';
import { TryScreen } from '../screens/TryScreen.jsx';

export const NAV_ROUTES = Object.freeze([
  { path: '/', title: 'Listen', Screen: ListenScreen },
  { path: '/markets', title: 'Markets', Screen: MarketsScreen },
  { path: '/trade', title: 'Trade', Screen: TradeScreen },
  { path: '/car', title: 'Car and gym mode', Screen: CarScreen },
  { path: '/settings', title: 'Settings and help', Screen: SettingsScreen },
  { path: '/docs', title: 'Docs', Screen: DocsScreen },
  { path: '/try', title: 'Try it', Screen: TryScreen },
]);

const NOT_FOUND = { path: null, title: 'Page not found', Screen: NotFoundScreen };

export function matchRoute(path) {
  return NAV_ROUTES.find((r) => r.path === path) ?? NOT_FOUND;
}

export function isTryMode(path) {
  return path === '/try';
}
