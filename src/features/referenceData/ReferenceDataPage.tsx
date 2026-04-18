import { NavLink } from "react-router-dom";
import { ActiveSubstancePage } from "../activeSubstances/ActiveSubstancePage";
import { PharmaceuticalFormPage } from "../pharmaceuticalForms/PharmaceuticalFormPage";
import { RouteOfAdministrationPage } from "../routesOfAdministration/RouteOfAdministrationPage";

type ReferenceDataPageProps = {
  activeTab: "active-substances" | "routes" | "pharmaceutical-forms";
};

export function ReferenceDataPage({ activeTab }: ReferenceDataPageProps) {
  return (
    <div className="ds-page">
      <section className="ds-page__section" aria-labelledby="reference-data-title">
        <header className="ds-page__header">
          <div>
            <h1 id="reference-data-title">Reference Data</h1>
          </div>
        </header>

        <nav className="ds-inline-actions admin-state-actions" aria-label="Reference data categories">
          <NavLink
            className={({ isActive }) =>
              isActive ? "ds-button ds-button--default" : "ds-button ds-button--outline"
            }
            to="/reference-data/active-substances"
          >
            <span className="ds-button__label">Active Substances</span>
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              isActive ? "ds-button ds-button--default" : "ds-button ds-button--outline"
            }
            to="/reference-data/routes"
          >
            <span className="ds-button__label">Routes of Administration</span>
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              isActive ? "ds-button ds-button--default" : "ds-button ds-button--outline"
            }
            to="/reference-data/pharmaceutical-forms"
          >
            <span className="ds-button__label">Pharmaceutical Forms</span>
          </NavLink>
        </nav>
      </section>

      {activeTab === "active-substances" ? <ActiveSubstancePage hideHeader /> : null}
      {activeTab === "routes" ? <RouteOfAdministrationPage hideHeader /> : null}
      {activeTab === "pharmaceutical-forms" ? <PharmaceuticalFormPage hideHeader /> : null}
    </div>
  );
}
