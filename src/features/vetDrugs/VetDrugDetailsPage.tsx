import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { getApiErrorMessage, getVetDrugById, type VetDrugDetails } from "./vetDrugApi";

export function VetDrugDetailsPage() {
  const { id } = useParams();
  const vetDrugQuery = useQuery({
    queryKey: ["vetDrugDetails", id],
    queryFn: () => getVetDrugById(id ?? ""),
    enabled: Boolean(id),
  });

  if (!id) {
    return (
      <section className="ds-page">
        <div className="ds-state-box">
          <h1>Vet Drug not found</h1>
          <p>Invalid vet drug id.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="ds-page" aria-labelledby="vet-drug-details-title">
      {vetDrugQuery.isLoading ? (
        <div className="ds-state-box">
          <h1 id="vet-drug-details-title">Loading vet drug details...</h1>
        </div>
      ) : null}

      {vetDrugQuery.isError ? (
        <div className="ds-state-box">
          <h1 id="vet-drug-details-title">Could not load vet drug</h1>
          <p>{getApiErrorMessage(vetDrugQuery.error)}</p>
          <button className="ds-button ds-button--default" type="button" onClick={() => void vetDrugQuery.refetch()}>
            <span className="ds-button__label">Retry</span>
          </button>
        </div>
      ) : null}

      {!vetDrugQuery.isLoading && !vetDrugQuery.isError && !vetDrugQuery.data ? (
        <div className="ds-state-box">
          <h1 id="vet-drug-details-title">Vet Drug not found</h1>
          <p>No record exists for this id.</p>
        </div>
      ) : null}

      {vetDrugQuery.data ? <VetDrugDetailsView vetDrug={vetDrugQuery.data} /> : null}
    </section>
  );
}

function VetDrugDetailsView({ vetDrug }: { vetDrug: VetDrugDetails }) {
  return (
    <>
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="vet-drug-details-title">{vetDrug.commercialName}</h1>
            <p>Read-only Vet Drug details</p>
          </div>
        </header>
      </div>

      <div className="ds-page__section">
        <h2>Basic Information</h2>
        <dl className="ds-guidelines-dl admin-guidelines-summary admin-state-actions">
          <dt>Product Identifier</dt>
          <dd>{vetDrug.productIdentifier}</dd>
          <dt>Commercial Name</dt>
          <dd>{vetDrug.commercialName}</dd>
          <dt>Type of Product</dt>
          <dd>{vetDrug.typeOfProduct}</dd>
        </dl>
      </div>

      <div className="ds-page__section">
        <h2>Additional Details</h2>
        <dl className="ds-guidelines-dl admin-guidelines-summary admin-state-actions">
          <dt>Active Substance</dt>
          <dd>{vetDrug.activeSubstance ?? "None"}</dd>
          <dt>Route Of Administration</dt>
          <dd>{vetDrug.routeOfAdministration ?? "None"}</dd>
          <dt>Pharmaceutical Formulation</dt>
          <dd>{vetDrug.pharmaceuticalFormulation ?? "None"}</dd>
          <dt>Dosage</dt>
          <dd>{vetDrug.dosage ?? "None"}</dd>
          <dt>Leaflet</dt>
          <dd>{vetDrug.leaflet ? <ExternalLink href={vetDrug.leaflet} label="Open leaflet" /> : "None"}</dd>
          <dt>Educational Materials</dt>
          <dd>
            {vetDrug.educationalMaterials ? (
              <ExternalLink href={vetDrug.educationalMaterials} label="Open materials" />
            ) : (
              "None"
            )}
          </dd>
        </dl>
      </div>

      <Link className="ds-button ds-button--outline admin-back-link" to="/vet-drug">
        <span className="ds-button__label">Back to Vet Drugs</span>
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
