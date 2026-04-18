import { FormEvent, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  getApiErrorMessage,
  startTempDrugImport,
  type TempDrugImportMappingData,
} from "./tempDrugImportApi";

const targetFields = [
  "ProductIdentifier",
  "CommercialName",
  "ActiveSubstance",
  "TypeOfProduct",
  "RouteOfAdministration",
  "PharmaceuticalFormulation",
  "ATCCode",
  "Leaflet",
  "EducationalMaterials",
  "Dosage",
];

const defaultHeaderMapping: Record<string, string> = {
  ProductIdentifier: "Identyfikator Produktu Leczniczego",
  CommercialName: "Nazwa Produktu Leczniczego",
  ActiveSubstance: "Nazwa powszechnie stosowana",
  TypeOfProduct: "Rodzaj preparatu",
  RouteOfAdministration: "Droga podania / Gatunek / Tkanka / Okres karencji",
  PharmaceuticalFormulation: "Postać farmaceutyczna",
  ATCCode: "Kod ATC",
  Leaflet: "Ulotka",
  EducationalMaterials: "Materiały edukacyjne dla osoby wykonującej zawód medyczny",
  Dosage: "Moc",
};

type LocationState = {
  mappingData?: TempDrugImportMappingData;
};

export function TempDrugImportMappingPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mappingData = (location.state as LocationState | null)?.mappingData;
  const detectedHeaders = mappingData?.detectedHeaders ?? [];
  const [notes, setNotes] = useState("");
  const [validationError, setValidationError] = useState("");
  const [fieldMapping, setFieldMapping] = useState<Record<string, string>>(() =>
    createInitialMapping(detectedHeaders, mappingData?.defaultMapping),
  );

  const importMutation = useMutation({
    mutationFn: () =>
      startTempDrugImport({
        importBatchId: mappingData?.importBatchId ?? "",
        fieldMapping,
        notes: notes.trim(),
        sourceInfo: mappingData?.sourceInfo ?? { sourceType: "URL", sourcePath: "" },
        totalRecordCount: mappingData?.totalRecordCount ?? 0,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["tempDrugImportHistory"] });
      navigate("/temp-drug-import", {
        state: {
          message: "Import started successfully",
        },
      });
    },
  });

  const mappedCount = useMemo(
    () => targetFields.filter((field) => fieldMapping[field]).length,
    [fieldMapping],
  );
  const hasMapping = Object.values(fieldMapping).some(Boolean);

  if (!mappingData) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>No mapping data found</h2>
            <p>Start a new import before configuring field mapping.</p>
            <Link className="ds-button ds-button--default admin-back-link" to="/temp-drug-import/new">
              <span className="ds-button__label">New Import</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!mappingData?.importBatchId) {
      setValidationError("Import batch id is required");
      return;
    }

    if (!hasMapping) {
      setValidationError("Select at least one source header before starting import");
      return;
    }

    setValidationError("");
    importMutation.mutate();
  }

  return (
    <section className="ds-page" aria-labelledby="mapping-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="mapping-title">Configure Field Mapping</h1>
            <p>
              Source: {mappingData.sourceInfo.sourceType} | Records: {mappingData.totalRecordCount}
            </p>
          </div>
        </header>
      </div>

      <div className="admin-import-options">
        <section className="ds-card admin-card-stack">
          <div className="ds-card__content">
            <h2 className="ds-card__title">Detected Source Headers</h2>
            <p className="ds-card__meta">{mappingData.sourceInfo.sourcePath}</p>
            <ul className="ds-card__meta admin-plain-list">
              {detectedHeaders.map((header) => (
                <li key={header}>{header}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="ds-card admin-card-stack">
          <div className="ds-card__content">
            <h2 className="ds-card__title">TempDrug Target Fields</h2>
            <p className="ds-card__meta">
              {mappedCount} of {targetFields.length} fields mapped
            </p>
            <ul className="ds-card__meta admin-plain-list">
              {targetFields.map((field) => (
                <li key={field}>{field}</li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      <div className="ds-page__section">
        <form className="ds-form" onSubmit={handleSubmit}>
          <div className="admin-mapping-list">
            {targetFields.map((targetField) => (
              <label className="ds-field admin-mapping-row" key={targetField}>
                <span className="ds-label">{targetField}</span>
                <select
                  className="ds-select"
                  value={fieldMapping[targetField] ?? ""}
                  onChange={(event) =>
                    setFieldMapping((currentMapping) => ({
                      ...currentMapping,
                      [targetField]: event.target.value,
                    }))
                  }
                  disabled={importMutation.isPending}
                >
                  <option value="">Not mapped</option>
                  {detectedHeaders.map((header) => (
                    <option key={header} value={header}>
                      {header}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          <label className="ds-field">
            <span className="ds-label">Notes</span>
            <textarea
              className="ds-input ds-input--multiline"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add admin comments..."
              disabled={importMutation.isPending}
            />
          </label>

          {importMutation.isError ? (
            <p className="ds-field__hint is-error">{getApiErrorMessage(importMutation.error)}</p>
          ) : null}
          {validationError ? <p className="ds-field__hint is-error">{validationError}</p> : null}

          <div className="ds-inline-actions">
            <button
              className="ds-button ds-button--default"
              type="submit"
              disabled={importMutation.isPending}
            >
              <span className="ds-button__label">
                {importMutation.isPending ? "Starting..." : "Start Import"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function createInitialMapping(
  detectedHeaders: string[],
  backendDefaultMapping?: Record<string, string>,
) {
  return targetFields.reduce<Record<string, string>>((mapping, targetField) => {
    const defaultHeader = backendDefaultMapping?.[targetField] ?? defaultHeaderMapping[targetField];

    mapping[targetField] = detectedHeaders.includes(defaultHeader) ? defaultHeader : "";

    return mapping;
  }, {});
}
