import { NavLink } from "react-router-dom";
import { DrugPage } from "./DrugPage";
import { VetDrugPage } from "../vetDrugs/VetDrugPage";

type DrugsPageProps = {
  activeTab: "human" | "veterinary";
};

export function DrugsPage({ activeTab }: DrugsPageProps) {
  return (
    <div className="ds-page">
      <section className="ds-page__section" aria-labelledby="drugs-group-title">
        <header className="ds-page__header">
          <div>
            <h1 id="drugs-group-title">Drugs</h1>
          </div>
        </header>

        <nav className="ds-inline-actions admin-state-actions" aria-label="Drug categories">
          <NavLink
            className={({ isActive }) =>
              isActive ? "ds-button ds-button--default" : "ds-button ds-button--outline"
            }
            to="/drugs/human"
          >
            <span className="ds-button__label">Human Drugs</span>
          </NavLink>
          <NavLink
            className={({ isActive }) =>
              isActive ? "ds-button ds-button--default" : "ds-button ds-button--outline"
            }
            to="/drugs/veterinary"
          >
            <span className="ds-button__label">Veterinary Drugs</span>
          </NavLink>
        </nav>
      </section>

      {activeTab === "human" ? <DrugPage hideHeader /> : <VetDrugPage hideHeader />}
    </div>
  );
}
