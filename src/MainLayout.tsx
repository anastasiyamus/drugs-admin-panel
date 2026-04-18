import { NavLink, Outlet } from "react-router-dom";
import type { AdminMenuItem } from "./routes";

type MainLayoutProps = {
  menuItems: AdminMenuItem[];
};

export function MainLayout({ menuItems }: MainLayoutProps) {
  return (
    <div className="app-shell admin-shell">
      <aside className="app-shell__sidebar" aria-label="Admin navigation">
        <div className="app-shell__brand">
          <p className="app-shell__eyebrow">Admin Panel</p>
          <h1>LinkMed</h1>
        </div>

        <nav aria-label="Main menu">
          <ul className="app-shell__nav-list">
            {menuItems.map((item) => (
              <li key={item.path}>
                <NavLink
                  className={({ isActive }) =>
                    isActive ? "ds-menu-item is-selected" : "ds-menu-item"
                  }
                  to={item.path}
                >
                  <span className="ds-menu-item__label">{item.label}</span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <main className="app-shell__content">
        <Outlet />
      </main>
    </div>
  );
}
