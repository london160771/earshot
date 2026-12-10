import { NAV_ROUTES } from '../routing/routes.js';

export function NavBar({ path, navigate }) {
  return (
    <nav aria-label="Main">
      <ul className="nav-list">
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
              {route.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
