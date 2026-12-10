import { NAV_ROUTES } from '../routing/routes.js';
import { NavIcon } from './NavIcon.jsx';

export function NavBar({ path, navigate }) {
  const active = NAV_ROUTES.findIndex((route) => route.path === path);
  return (
    <nav aria-label="Main">
      <ul className="nav-list" style={{ '--active': active }}>
        <li className="nav-indicator" aria-hidden="true" hidden={active < 0} />
        {NAV_ROUTES.map((route) => (
          <li key={route.path}>
            <a
              href={route.path}
              aria-current={route.path === path ? 'page' : undefined}
              onClick={(event) => {
                event.preventDefault();
                navigate(route.path);
              }}
            >
              <NavIcon path={route.path} />
              {route.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
