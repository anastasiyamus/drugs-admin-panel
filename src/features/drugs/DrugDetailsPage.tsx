import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessage, getDrugById, type DrugDetails } from "./drugApi";

export function DrugDetailsPage() {
  const { id } = useParams();
  const drugQuery = useQuery({
    queryKey: ["drugDetails", id],
    queryFn: () => getDrugById(id ?? ""),
    enabled: Boolean(id),
  });

  if (!id) {
    return (
      <section className="ds-page">
        <div className="ds-state-box">
          <h1>Drug not found</h1>
          <p>Invalid drug id.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="ds-page" aria-labelledby="drug-details-title">
      {drugQuery.isLoading ? (
        <div className="ds-state-box">
          <h1 id="drug-details-title">Loading drug details...</h1>
        </div>
      ) : null}

      {drugQuery.isError ? (
        <div className="ds-state-box">
          <h1 id="drug-details-title">Could not load drug</h1>
          <p>{getApiErrorMessage(drugQuery.error)}</p>
          <button className="ds-button ds-button--default" type="button" onClick={() => void drugQuery.refetch()}>
            <span className="ds-button__label">Retry</span>
          </button>
        </div>
      ) : null}

      {!drugQuery.isLoading && !drugQuery.isError && !drugQuery.data ? (
        <div className="ds-state-box">
          <h1 id="drug-details-title">Drug not found</h1>
          <p>No record exists for this id.</p>
        </div>
      ) : null}

      {drugQuery.data ? <DrugDetailsView drug={drugQuery.data} /> : null}
    </section>
  );
}

function DrugDetailsView({ drug }: { drug: DrugDetails }) {
  return (
    <>
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="drug-details-title">{drug.commercialName}</h1>
            <p>Read-only Drug details</p>
          </div>
        </header>
      </div>

      <div className="ds-page__section">
        <h2>Basic Information</h2>
        <dl className="ds-guidelines-dl admin-guidelines-summary admin-state-actions">
          <dt>ID</dt>
          <dd>{drug.id}</dd>
          <dt>Commercial Name</dt>
          <dd>{drug.commercialName}</dd>
          <dt>Type of Product</dt>
          <dd>{drug.typeOfProduct}</dd>
          <dt>Type of Drug</dt>
          <dd>{drug.typeOfDrug}</dd>
        </dl>
      </div>

      <div className="ds-page__section">
        <h2>Active Substances</h2>
        <div className="ds-results-list admin-results-list">
          {drug.activeSubstances.map((substance) => (
            <article className="ds-card" key={substance.id}>
              <div className="ds-card__content">
                <p className="ds-card__meta">ID: {substance.id}</p>
                <h3 className="ds-card__title">{substance.name}</h3>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="ds-page__section">
        <h2>Drug Forms</h2>
        <div className="ds-results-list admin-results-list">
          {drug.drugForms.map((drugForm) => (
            <article className="ds-card admin-card-stack" key={drugForm.id}>
              <div className="ds-card__content">
                <p className="ds-card__meta">ID: {drugForm.id}</p>
                <h3 className="ds-card__title">Product #{drugForm.productIdentifier}</h3>
                <p className="ds-card__meta">ATC Code: {drugForm.atcCode ?? "None"}</p>
                <p className="ds-card__meta">Dosage: {drugForm.dosage ?? "None"}</p>
                <p className="ds-card__meta">
                  Leaflet: {drugForm.leaflet ? <ExternalLink href={drugForm.leaflet} label="Open leaflet" /> : "None"}
                </p>
                <p className="ds-card__meta">
                  Educational Materials:{" "}
                  {drugForm.educationalMaterials ? (
                    <ExternalLink href={drugForm.educationalMaterials} label="Open materials" />
                  ) : (
                    "None"
                  )}
                </p>
                <p className="ds-card__meta">Is Oral: {drugForm.isOral ? "Yes" : "No"}</p>
              </div>
              <div className="ds-accordion admin-card-accordion admin-temp-drug-details">
                <dl className="ds-guidelines-dl admin-guidelines-summary">
                  <dt>Routes of Administration</dt>
                  <dd>{drugForm.routeOfAdministrations.map((route) => `${route.id}: ${route.name}`).join(", ")}</dd>
                  <dt>Pharmaceutical Formulations</dt>
                  <dd>{drugForm.pharmaceuticalFormulations.map((form) => `${form.id}: ${form.name}`).join(", ")}</dd>
                </dl>
              </div>
            </article>
          ))}
        </div>
      </div>

      <Link className="ds-button ds-button--outline admin-back-link" to="/drug">
        <span className="ds-button__label">Back to Drugs</span>
      </Link>
    </>
  );
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
}
