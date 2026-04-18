import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import {
  ActiveSubstanceGuidelinesFields,
} from "../activeSubstances/ActiveSubstanceGuidelinesFields";
import {
  emptyGuidelines,
  type OralMedicationIntakeGuidelines,
} from "../activeSubstances/activeSubstanceApi";
import {
  createDrugFromTempDrug,
  createDrugReviewReference,
  createVetDrugFromTempDrug,
  getApiErrorMessage,
  markTempDrugForLaterReview,
  markTempDrugReviewedResolved,
  mergeTempDrugToSimilarDrug,
  searchDrugReviewReferences,
  updateDrugFormLinks,
  validateDrugReviewReference,
  verifySimilarDrugs,
  type CreateDrugFromTempDrugPayload,
  type DrugReviewSimilarityResult,
  type DrugReviewReference,
  type DrugReviewReferenceKind,
  type TempDrug,
} from "./tempDrugApi";

type DrugType = "Ophthalmic" | "Special" | "Standard";

type ReviewField = {
  key: string;
  name: string;
  id?: string;
  isValid: boolean;
  hasOralGuidelines?: boolean;
};

type AddReferenceTarget = {
  kind: DrugReviewReferenceKind;
  fieldKey: string;
  name: string;
  title: string;
} | null;

const drugTypeOptions: DrugType[] = ["Ophthalmic", "Special", "Standard"];

type DrugReviewPanelProps = {
  selectedDrug?: TempDrug;
  onClearSelection: () => void;
  onTempDrugUpdated: (tempDrug: TempDrug) => void;
};

export function DrugReviewPanel({
  selectedDrug,
  onClearSelection,
  onTempDrugUpdated,
}: DrugReviewPanelProps) {
  const [notice, setNotice] = useState("");
  const [errorNotice, setErrorNotice] = useState("");
  const reviewLaterMutation = useMutation({
    mutationFn: ({ tempDrug, note }: { tempDrug: TempDrug; note: string }) =>
      markTempDrugForLaterReview({
        productIdentifier: tempDrug.productIdentifier,
        note,
      }),
    onSuccess: (updatedTempDrug) => {
      onTempDrugUpdated(updatedTempDrug);
      onClearSelection();
      setNotice("Drug marked for later review");
    },
    onError: (error: unknown) => {
      setErrorNotice(getApiErrorMessage(error));
    },
  });

  function handleReviewLater(tempDrug: TempDrug, note: string) {
    reviewLaterMutation.mutate({ tempDrug, note });
  }

  function handleReviewActionSuccess(updatedTempDrug: TempDrug, message: string) {
    onTempDrugUpdated(updatedTempDrug);
    onClearSelection();
    setNotice(message);
  }

  return (
    <>
      {notice ? <StatusMessage message={notice} onClose={() => setNotice("")} /> : null}
      {errorNotice ? (
        <StatusMessage message={errorNotice} variant="error" onClose={() => setErrorNotice("")} />
      ) : null}

      {!selectedDrug ? (
        <EmptyReviewPanel />
      ) : selectedDrug.typeOfProduct === "Ludzki" ? (
        <HumanDrugReviewForm
          key={selectedDrug.productIdentifier}
          tempDrug={selectedDrug}
          onNotice={setNotice}
          onReviewLater={(note) => handleReviewLater(selectedDrug, note)}
          onActionSuccess={handleReviewActionSuccess}
          onActionError={setErrorNotice}
          isReviewLaterPending={
            reviewLaterMutation.isPending &&
            reviewLaterMutation.variables?.tempDrug.productIdentifier ===
              selectedDrug.productIdentifier
          }
        />
      ) : (
        <VeterinaryDrugReviewForm
          key={selectedDrug.productIdentifier}
          tempDrug={selectedDrug}
          onReviewLater={(note) => handleReviewLater(selectedDrug, note)}
          onActionSuccess={handleReviewActionSuccess}
          onActionError={setErrorNotice}
          isReviewLaterPending={
            reviewLaterMutation.isPending &&
            reviewLaterMutation.variables?.tempDrug.productIdentifier ===
              selectedDrug.productIdentifier
          }
        />
      )}
    </>
  );
}

function HumanDrugReviewForm({
  tempDrug,
  onNotice,
  onReviewLater,
  onActionSuccess,
  onActionError,
  isReviewLaterPending,
}: {
  tempDrug: TempDrug;
  onNotice: (message: string) => void;
  onReviewLater: (note: string) => void;
  onActionSuccess: (updatedTempDrug: TempDrug, message: string) => void;
  onActionError: (message: string) => void;
  isReviewLaterPending: boolean;
}) {
  const [commercialName, setCommercialName] = useState(tempDrug.commercialName);
  const [typeOfDrug, setTypeOfDrug] = useState<DrugType>("Standard");
  const [activeSubstances, setActiveSubstances] = useState<ReviewField[]>(
    () => createFieldsFromText(tempDrug.activeSubstance),
  );
  const [routes, setRoutes] = useState<ReviewField[]>(
    () => createFieldsFromText(tempDrug.routeOfAdministration),
  );
  const [formulations, setFormulations] = useState<ReviewField[]>(
    () => createFieldsFromText(tempDrug.pharmaceuticalFormulation),
  );
  const [atcCode, setAtcCode] = useState(tempDrug.atcCode ?? "");
  const [dosage, setDosage] = useState(tempDrug.dosage ?? "");
  const [leaflet, setLeaflet] = useState(tempDrug.leaflet ?? "");
  const [educationalMaterials, setEducationalMaterials] = useState(tempDrug.educationalMaterials ?? "");
  const [note, setNote] = useState("");
  const [guidelines, setGuidelines] = useState<OralMedicationIntakeGuidelines | null>(null);
  const [showGuidelinesForm, setShowGuidelinesForm] = useState(false);
  const [addReferenceTarget, setAddReferenceTarget] = useState<AddReferenceTarget>(null);
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [isAddDrugModalOpen, setIsAddDrugModalOpen] = useState(false);
  const [mergeTarget, setMergeTarget] = useState<DrugReviewSimilarityResult | null>(null);
  const [updateTarget, setUpdateTarget] = useState<DrugReviewSimilarityResult | null>(null);
  const validationSummaryRef = useRef<HTMLDivElement | null>(null);

  const similarityMutation = useMutation({
    mutationFn: () =>
      verifySimilarDrugs(
        commercialName,
        activeSubstances.map((field) => field.name),
        tempDrug.typeOfProduct,
        getValidReferenceIds(activeSubstances),
        getValidReferenceIds(routes),
        getValidReferenceIds(formulations),
        {
          atcCode: normalizeOptionalText(atcCode),
          dosage: normalizeOptionalText(dosage),
          leaflet: normalizeOptionalText(leaflet),
          educationalMaterials: normalizeOptionalText(educationalMaterials),
        },
      ),
  });
  const resolveMutation = useMutation({
    mutationFn: () =>
      markTempDrugReviewedResolved({
        productIdentifier: tempDrug.productIdentifier,
        note,
      }),
    onSuccess: (updatedTempDrug) => {
      setIsResolveModalOpen(false);
      onActionSuccess(updatedTempDrug, "Drug marked as resolved");
    },
    onError: (error: unknown) => {
      onActionError(getApiErrorMessage(error));
    },
  });
  const addDrugMutation = useMutation({
    mutationFn: () => createDrugFromTempDrug(buildCreateDrugPayload()),
    onSuccess: (result) => {
      setIsAddDrugModalOpen(false);
      onActionSuccess(result.tempDrug, "Drug created successfully");
    },
    onError: (error: unknown) => {
      onActionError(getApiErrorMessage(error));
    },
  });
  const mergeMutation = useMutation({
    mutationFn: () => {
      if (!mergeTarget) {
        throw new Error("Target drug is required");
      }

      return mergeTempDrugToSimilarDrug({
        ...buildCreateDrugPayload(),
        targetDrugId: mergeTarget.targetDrugId,
      });
    },
    onSuccess: (result) => {
      setMergeTarget(null);
      onActionSuccess(result.tempDrug, "Drug form created and attached successfully");
    },
    onError: (error: unknown) => {
      onActionError(getApiErrorMessage(error));
    },
  });
  const updateLinksMutation = useMutation({
    mutationFn: () => {
      if (!updateTarget) {
        throw new Error("Drug form is required");
      }

      return updateDrugFormLinks({
        productIdentifier: tempDrug.productIdentifier,
        drugId: updateTarget.targetDrugId,
        drugFormId: updateTarget.drugFormId,
        leaflet: normalizeOptionalText(leaflet),
        educationalMaterials: normalizeOptionalText(educationalMaterials),
        note: normalizeOptionalText(note),
      });
    },
    onSuccess: (result) => {
      setUpdateTarget(null);
      onActionSuccess(result.tempDrug, "Drug form updated successfully");
    },
    onError: (error: unknown) => {
      onActionError(getApiErrorMessage(error));
    },
  });

  const activeSubstanceIssues = getIssues(activeSubstances, "active substance");
  const routeIssues = getIssues(routes, "route of administration");
  const formulationIssues = getIssues(formulations, "formulation");
  const validationIssues = [
    ...(commercialName.trim() ? [] : ["Commercial Name is required"]),
    ...activeSubstanceIssues,
    ...routeIssues,
    ...formulationIssues,
  ];
  const hasValidActiveSubstance = activeSubstances.some((field) => field.isValid);
  const hasExistingGuidelines = activeSubstances.some(
    (field) => field.isValid && field.hasOralGuidelines,
  );
  const canAddDrug =
    validationIssues.length === 0 &&
    !similarityMutation.isPending &&
    !hasBlockingSimilarityState(similarityMutation.data ?? []);
  const hasCurrentLinks = Boolean(leaflet.trim() || educationalMaterials.trim());

  function handleReviewLater() {
    onReviewLater(note);
  }

  function handleResolved() {
    setIsResolveModalOpen(true);
  }

  function handleAddAsNewDrug() {
    setIsAddDrugModalOpen(true);
  }

  function openValidationSummary() {
    validationSummaryRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function buildCreateDrugPayload(): CreateDrugFromTempDrugPayload {
    const firstValidActiveSubstanceId = activeSubstances.find((field) => field.isValid)?.id;

    return {
      productIdentifier: tempDrug.productIdentifier,
      commercialName: commercialName.trim(),
      typeOfDrug,
      activeSubstanceIds: getValidReferenceIds(activeSubstances),
      oralGuidelinesActiveSubstanceId:
        showGuidelinesForm && guidelines ? firstValidActiveSubstanceId : undefined,
      oralMedicationIntakeGuidelines: showGuidelinesForm ? guidelines : null,
      routeIds: getValidReferenceIds(routes),
      formulationIds: getValidReferenceIds(formulations),
      atcCode: normalizeOptionalText(atcCode),
      dosage: normalizeOptionalText(dosage),
      leaflet: normalizeOptionalText(leaflet),
      educationalMaterials: normalizeOptionalText(educationalMaterials),
      note: normalizeOptionalText(note),
    };
  }

  return (
    <>
      <section className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1>Review Drug: {tempDrug.commercialName}</h1>
            <p>Type: Human Drug | Status: {tempDrug.status}</p>
          </div>
        </header>

        <div
          ref={validationSummaryRef}
          className={
            validationIssues.length === 0
              ? "ds-state-box admin-review-validation is-success"
              : "ds-state-box admin-review-validation"
          }
        >
          <h2>{validationIssues.length === 0 ? "Validation Complete" : "Validation Issues"}</h2>
          {validationIssues.length > 0 ? (
            <ul className="admin-plain-list">
              {validationIssues.map((issue) => (
                <li key={issue}>{issue}</li>
              ))}
            </ul>
          ) : (
            <p>All required review fields are valid.</p>
          )}
        </div>
      </section>

      <section className="ds-page__section">
        <SectionHeader title="Basic Information" description="Confirm the core product data before review." />
        <div className="admin-review-form-grid">
          <label className="ds-field">
            <span className="ds-label">Product Identifier</span>
            <input className="ds-input" value={tempDrug.productIdentifier} disabled readOnly />
          </label>
          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required">*</span>
              Commercial Name
            </span>
            <input
              className={commercialName.trim() ? "ds-input" : "ds-input ds-input--error"}
              value={commercialName}
              onChange={(event) => setCommercialName(event.target.value)}
            />
          </label>
          <label className="ds-field">
            <span className="ds-label">Type of Product</span>
            <input className="ds-input" value={tempDrug.typeOfProduct} disabled readOnly />
          </label>
          <label className="ds-field">
            <span className="ds-label">Type of Drug</span>
            <select
              className="ds-select"
              value={typeOfDrug}
              onChange={(event) => setTypeOfDrug(event.target.value as DrugType)}
            >
              {drugTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      <section className="ds-page__section">
        <SectionHeader title="Active Substance" description="Search or add substances used in this drug." />
        <ReferenceFields
          kind="activeSubstance"
          addButtonLabel="Add Active Substance"
          fields={activeSubstances}
          onChange={setActiveSubstances}
          onRequestAdd={(field) =>
            setAddReferenceTarget({
              kind: "activeSubstance",
              fieldKey: field.key,
              name: field.name,
              title: "Add Active Substance",
            })
          }
        />
      </section>

      {hasValidActiveSubstance ? (
        <section className="ds-page__section">
          {hasExistingGuidelines ? (
            <ReadOnlyGuidelinesBox />
          ) : showGuidelinesForm ? (
            <ActiveSubstanceGuidelinesFields
              value={guidelines ?? emptyGuidelines}
              onChange={(nextGuidelines) => setGuidelines(nextGuidelines)}
            />
          ) : (
            <>
              <SectionHeader title="Oral Guidelines" description="Add intake guidance when the drug is taken orally." />
              <button
                className="ds-button ds-button--outline"
                type="button"
                onClick={() => {
                  setGuidelines(emptyGuidelines);
                  setShowGuidelinesForm(true);
                }}
              >
                <span className="ds-button__label">Add</span>
              </button>
            </>
          )}
        </section>
      ) : null}

      <section className="ds-page__section">
        <SectionHeader title="Route of Administration" description="How the drug is taken or applied." />
        <ReferenceFields
          kind="routeOfAdministration"
          addButtonLabel="Add Route"
          fields={routes}
          onChange={setRoutes}
          onRequestAdd={(field) =>
            setAddReferenceTarget({
              kind: "routeOfAdministration",
              fieldKey: field.key,
              name: field.name,
              title: "Add Route of Administration",
            })
          }
        />
      </section>

      <section className="ds-page__section">
        <SectionHeader title="Formulation" description="Physical form of the drug, such as tablet or solution." />
        <ReferenceFields
          kind="formulation"
          addButtonLabel="Add Formulation"
          fields={formulations}
          onChange={setFormulations}
          onRequestAdd={(field) =>
            setAddReferenceTarget({
              kind: "formulation",
              fieldKey: field.key,
              name: field.name,
              title: "Add Formulation",
            })
          }
        />
      </section>

      <section className="ds-page__section">
        <SectionHeader title="Drug Details" description="Optional product details and useful reference links." />
        <div className="admin-review-form-grid">
          <TextField label="ATC Code" value={atcCode} onChange={setAtcCode} />
          <TextField label="Dosage" value={dosage} onChange={setDosage} />
          <TextField label="Leaflet (URL)" value={leaflet} onChange={setLeaflet} />
          <TextField
            label="Educational Materials (URL)"
            value={educationalMaterials}
            onChange={setEducationalMaterials}
          />
        </div>
      </section>

      <section className="ds-page__section">
        <SectionHeader title="Note" description="Optional note for the review decision." />
        <label className="ds-field">
          <span className="ds-label">Note</span>
          <textarea
            className="ds-input"
            maxLength={200}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <span className="ds-field__hint">{note.length}/200 characters</span>
        </label>
      </section>

      <section className="ds-page__section">
        <SectionHeader title="Similar Drugs" description="Check whether this drug already exists before adding it." />
        <button
          className="ds-button ds-button--outline"
          type="button"
          disabled={similarityMutation.isPending}
          onClick={() => similarityMutation.mutate()}
        >
          <span className="ds-button__label">
            {similarityMutation.isPending ? "Checking..." : "Verify Similarity"}
          </span>
        </button>
        <SimilarityResults
          isChecked={similarityMutation.isSuccess}
          results={similarityMutation.data ?? []}
          error={similarityMutation.error}
          hasCurrentLinks={hasCurrentLinks}
          onMerge={(result) => setMergeTarget(result)}
          onUpdate={(result) => setUpdateTarget(result)}
        />
      </section>

      <section className="ds-page__section">
        <div className="ds-inline-actions">
          <button
            className="ds-button ds-button--outline"
            type="button"
            title="Mark this drug for review at a later time"
            disabled={isReviewLaterPending}
            onClick={handleReviewLater}
          >
            <span className="ds-button__label">
              {isReviewLaterPending ? "Saving..." : "Review Later"}
            </span>
          </button>
          <button className="ds-button ds-button--outline" type="button" onClick={handleResolved}>
            <span className="ds-button__label">Reviewed & Resolved</span>
          </button>
          <button
            className="ds-button ds-button--default"
            type="button"
            disabled={!canAddDrug}
            onClick={canAddDrug ? handleAddAsNewDrug : openValidationSummary}
          >
            <span className="ds-button__label">Add as New Drug</span>
          </button>
        </div>
        {!canAddDrug ? (
          <p className="ds-field__hint admin-state-actions">
            Complete validation and similarity review before adding as a new drug.
          </p>
        ) : null}
      </section>

      {addReferenceTarget ? (
        <AddReferenceModal
          target={addReferenceTarget}
          onCancel={() => setAddReferenceTarget(null)}
          onAdded={(reference) => {
            updateReferenceAfterAdd(addReferenceTarget.kind, addReferenceTarget.fieldKey, reference, {
              activeSubstances,
              routes,
              formulations,
              setActiveSubstances,
              setRoutes,
              setFormulations,
            });
            setAddReferenceTarget(null);
            onNotice(`${reference.name} added`);
          }}
        />
      ) : null}

      {isResolveModalOpen ? (
        <ResolveConfirmationModal
          isSaving={resolveMutation.isPending}
          onCancel={() => {
            if (!resolveMutation.isPending) {
              setIsResolveModalOpen(false);
            }
          }}
          onConfirm={() => resolveMutation.mutate()}
        />
      ) : null}

      {isAddDrugModalOpen ? (
        <CreateDrugConfirmationModal
          createdDrugFormId={addDrugMutation.data?.createdDrugFormId}
          isSaving={addDrugMutation.isPending}
          isSuccess={addDrugMutation.isSuccess}
          onCancel={() => {
            if (!addDrugMutation.isPending) {
              setIsAddDrugModalOpen(false);
            }
          }}
          onConfirm={() => addDrugMutation.mutate()}
        />
      ) : null}

      {mergeTarget ? (
        <MergeConfirmationModal
          createdDrugFormId={mergeMutation.data?.createdDrugFormId}
          isSaving={mergeMutation.isPending}
          isSuccess={mergeMutation.isSuccess}
          targetName={mergeTarget.commercialName}
          onCancel={() => {
            if (!mergeMutation.isPending) {
              setMergeTarget(null);
            }
          }}
          onConfirm={() => mergeMutation.mutate()}
        />
      ) : null}

      {updateTarget ? (
        <UpdateLinksConfirmationModal
          drugFormId={updateTarget.drugFormId}
          isSaving={updateLinksMutation.isPending}
          targetName={updateTarget.commercialName}
          onCancel={() => {
            if (!updateLinksMutation.isPending) {
              setUpdateTarget(null);
            }
          }}
          onConfirm={() => updateLinksMutation.mutate()}
        />
      ) : null}
    </>
  );
}

function VeterinaryDrugReviewForm({
  tempDrug,
  onReviewLater,
  onActionSuccess,
  onActionError,
  isReviewLaterPending,
}: {
  tempDrug: TempDrug;
  onReviewLater: (note: string) => void;
  onActionSuccess: (updatedTempDrug: TempDrug, message: string) => void;
  onActionError: (message: string) => void;
  isReviewLaterPending: boolean;
}) {
  const [productIdentifier] = useState(String(tempDrug.productIdentifier));
  const [commercialName, setCommercialName] = useState(tempDrug.commercialName);
  const [activeSubstance, setActiveSubstance] = useState(tempDrug.activeSubstance);
  const [note, setNote] = useState("");
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [isAddVetDrugModalOpen, setIsAddVetDrugModalOpen] = useState(false);
  const isValid = productIdentifier.trim().length > 0 && commercialName.trim().length > 0;
  const resolveMutation = useMutation({
    mutationFn: () =>
      markTempDrugReviewedResolved({
        productIdentifier: tempDrug.productIdentifier,
        note,
      }),
    onSuccess: (updatedTempDrug) => {
      setIsResolveModalOpen(false);
      onActionSuccess(updatedTempDrug, "Drug marked as resolved");
    },
    onError: (error: unknown) => {
      onActionError(getApiErrorMessage(error));
    },
  });
  const addVetDrugMutation = useMutation({
    mutationFn: () =>
      createVetDrugFromTempDrug({
        productIdentifier: Number(productIdentifier),
        commercialName,
        typeOfProduct: tempDrug.typeOfProduct,
        activeSubstance: normalizeOptionalText(activeSubstance),
        note: normalizeOptionalText(note),
      }),
    onSuccess: (result) => {
      setIsAddVetDrugModalOpen(false);
      onActionSuccess(result.tempDrug, "Veterinary drug added successfully");
    },
    onError: (error: unknown) => {
      onActionError(getApiErrorMessage(error));
    },
  });

  return (
    <>
      <section className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1>Review Veterinary Drug: {tempDrug.commercialName}</h1>
            <p>Type: Veterinary Drug | Status: {tempDrug.status}</p>
          </div>
        </header>

        <div className="ds-state-box admin-state-actions">
          <h2>Veterinary drugs require simplified review process</h2>
        </div>

        <div
          className={
            isValid
              ? "ds-state-box admin-review-validation is-success"
              : "ds-state-box admin-review-validation admin-state-actions"
          }
        >
          <h2>{isValid ? "Ready to Submit" : "Validation Required"}</h2>
          {isValid ? (
            <p>Form is ready for submission</p>
          ) : (
            <ul className="admin-plain-list">
              {!productIdentifier.trim() ? <li>Product Identifier is required</li> : null}
              {!commercialName.trim() ? <li>Name of Product is required</li> : null}
            </ul>
          )}
        </div>
      </section>

      <section className="ds-page__section">
        <SectionHeader title="Basic Information" description="Veterinary drugs use a simplified review process." />
        <div className="admin-review-form-grid">
          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required">*</span>
              Product Identifier
            </span>
            <input className="ds-input" value={productIdentifier} disabled readOnly />
          </label>

          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required">*</span>
              Name of Product
            </span>
            <input
              className={commercialName.trim() ? "ds-input" : "ds-input ds-input--error"}
              value={commercialName}
              onChange={(event) => setCommercialName(event.target.value)}
            />
          </label>

          <label className="ds-field">
            <span className="ds-label">Type of Product</span>
            <input className="ds-input" value={tempDrug.typeOfProduct} disabled readOnly />
          </label>

          <label className="ds-field">
            <span className="ds-label">Active Substance</span>
            <input
              className="ds-input"
              value={activeSubstance}
              onChange={(event) => setActiveSubstance(event.target.value)}
            />
            <span className="ds-field__hint">Information only. No validation is required.</span>
          </label>
        </div>
      </section>

      <section className="ds-page__section">
        <SectionHeader title="Note" description="Optional note for the review decision." />
        <label className="ds-field">
          <span className="ds-label">Note</span>
          <textarea
            className="ds-input"
            maxLength={200}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <span className="ds-field__hint">{note.length}/200 characters</span>
        </label>
      </section>

      <section className="ds-page__section">
        <div className="ds-inline-actions">
          <button
            className="ds-button ds-button--outline"
            type="button"
            title="Mark this drug for review at a later time"
            disabled={isReviewLaterPending}
            onClick={() => onReviewLater(note)}
          >
            <span className="ds-button__label">
              {isReviewLaterPending ? "Saving..." : "Review Later"}
            </span>
          </button>
          <button
            className="ds-button ds-button--outline"
            type="button"
            title="Mark as resolved without adding to database"
            onClick={() => setIsResolveModalOpen(true)}
          >
            <span className="ds-button__label">Reviewed & Resolved</span>
          </button>
          <button
            className="ds-button ds-button--default"
            type="button"
            disabled={!isValid}
            title={isValid ? "Form is ready for submission" : "Please fix validation errors"}
            onClick={() => setIsAddVetDrugModalOpen(true)}
          >
            <span className="ds-button__label">Add as Veterinary Drug</span>
          </button>
        </div>
        {!isValid ? (
          <p className="ds-field__hint admin-state-actions">Please fix validation errors</p>
        ) : null}
      </section>

      {isResolveModalOpen ? (
        <ResolveConfirmationModal
          isSaving={resolveMutation.isPending}
          onCancel={() => {
            if (!resolveMutation.isPending) {
              setIsResolveModalOpen(false);
            }
          }}
          onConfirm={() => resolveMutation.mutate()}
        />
      ) : null}

      {isAddVetDrugModalOpen ? (
        <CreateVetDrugConfirmationModal
          createdVetDrugId={addVetDrugMutation.data?.createdVetDrugId}
          isSaving={addVetDrugMutation.isPending}
          isSuccess={addVetDrugMutation.isSuccess}
          onCancel={() => {
            if (!addVetDrugMutation.isPending) {
              setIsAddVetDrugModalOpen(false);
            }
          }}
          onConfirm={() => addVetDrugMutation.mutate()}
        />
      ) : null}
    </>
  );
}

function EmptyReviewPanel() {
  return (
    <section className="ds-page__section">
      <h2>No drug selected</h2>
      <p>Select a drug from the list to review.</p>
    </section>
  );
}

function ResolveConfirmationModal({
  isSaving,
  onCancel,
  onConfirm,
}: {
  isSaving: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section
        className="ds-modal admin-confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="resolve-drug-title"
      >
        <header className="ds-modal__header">
          <div>
            <h2 id="resolve-drug-title">Mark as Resolved</h2>
            <p>
              Are you sure you want to mark this temporary drug as resolved without adding it
              to the database?
            </p>
          </div>
        </header>
        <div className="ds-modal__body">
          <div className="ds-inline-actions admin-state-actions">
            <button
              className="ds-button ds-button--default"
              type="button"
              disabled={isSaving}
              onClick={onConfirm}
            >
              <span className="ds-button__label">
                {isSaving ? "Resolving..." : "Confirm"}
              </span>
            </button>
            <button
              className="ds-button ds-button--outline"
              type="button"
              disabled={isSaving}
              onClick={onCancel}
            >
              <span className="ds-button__label">Cancel</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function CreateDrugConfirmationModal({
  createdDrugFormId,
  isSaving,
  isSuccess,
  onCancel,
  onConfirm,
}: {
  createdDrugFormId?: string;
  isSaving: boolean;
  isSuccess: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section
        className="ds-modal admin-confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-drug-title"
      >
        <header className="ds-modal__header">
          <div>
            <h2 id="create-drug-title">Confirm Drug Creation</h2>
            <p>Are you sure you want to create a new drug from this temporary entry?</p>
          </div>
        </header>
        <div className="ds-modal__body">
          {isSuccess ? (
            <p className="ds-card__meta">
              Created Drug Form ID: {createdDrugFormId ?? "Created"}
            </p>
          ) : null}
          <div className="ds-inline-actions admin-state-actions">
            <button
              className="ds-button ds-button--default"
              type="button"
              disabled={isSaving}
              onClick={onConfirm}
            >
              <span className="ds-button__label">
                {isSaving ? "Creating drug..." : "Confirm & Add Drug"}
              </span>
            </button>
            <button
              className="ds-button ds-button--outline"
              type="button"
              disabled={isSaving}
              onClick={onCancel}
            >
              <span className="ds-button__label">Cancel</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function MergeConfirmationModal({
  createdDrugFormId,
  isSaving,
  isSuccess,
  targetName,
  onCancel,
  onConfirm,
}: {
  createdDrugFormId?: string;
  isSaving: boolean;
  isSuccess: boolean;
  targetName: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section
        className="ds-modal admin-confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="merge-drug-title"
      >
        <header className="ds-modal__header">
          <div>
            <h2 id="merge-drug-title">Confirm Merge</h2>
            <p>
              Are you sure you want to create a new drug form and attach it to this existing
              drug?
            </p>
          </div>
        </header>
        <div className="ds-modal__body">
          <p className="ds-card__meta">Target drug: {targetName}</p>
          {isSuccess ? (
            <p className="ds-card__meta">
              Created Drug Form ID: {createdDrugFormId ?? "Created"}
            </p>
          ) : null}
          <div className="ds-inline-actions admin-state-actions">
            <button
              className="ds-button ds-button--default"
              type="button"
              disabled={isSaving}
              onClick={onConfirm}
            >
              <span className="ds-button__label">
                {isSaving ? "Creating drug form..." : "Confirm Merge"}
              </span>
            </button>
            <button
              className="ds-button ds-button--outline"
              type="button"
              disabled={isSaving}
              onClick={onCancel}
            >
              <span className="ds-button__label">Cancel</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function UpdateLinksConfirmationModal({
  drugFormId,
  isSaving,
  targetName,
  onCancel,
  onConfirm,
}: {
  drugFormId: string;
  isSaving: boolean;
  targetName: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section
        className="ds-modal admin-confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="update-links-title"
      >
        <header className="ds-modal__header">
          <div>
            <h2 id="update-links-title">Confirm Update</h2>
            <p>Are you sure you want to update this drug form with the current links?</p>
          </div>
        </header>
        <div className="ds-modal__body">
          <p className="ds-card__meta">Target drug: {targetName}</p>
          <p className="ds-card__meta">Drug Form ID: {drugFormId}</p>
          <div className="ds-inline-actions admin-state-actions">
            <button
              className="ds-button ds-button--default"
              type="button"
              disabled={isSaving}
              onClick={onConfirm}
            >
              <span className="ds-button__label">
                {isSaving ? "Updating..." : "Confirm Update"}
              </span>
            </button>
            <button
              className="ds-button ds-button--outline"
              type="button"
              disabled={isSaving}
              onClick={onCancel}
            >
              <span className="ds-button__label">Cancel</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function CreateVetDrugConfirmationModal({
  createdVetDrugId,
  isSaving,
  isSuccess,
  onCancel,
  onConfirm,
}: {
  createdVetDrugId?: string;
  isSaving: boolean;
  isSuccess: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section
        className="ds-modal admin-confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-vet-drug-title"
      >
        <header className="ds-modal__header">
          <div>
            <h2 id="create-vet-drug-title">Confirm Veterinary Drug Creation</h2>
            <p>Are you sure you want to add this veterinary drug to the database?</p>
          </div>
        </header>
        <div className="ds-modal__body">
          {isSuccess ? (
            <p className="ds-card__meta">Created Vet Drug ID: {createdVetDrugId ?? "Created"}</p>
          ) : null}
          <div className="ds-inline-actions admin-state-actions">
            <button
              className="ds-button ds-button--default"
              type="button"
              disabled={isSaving}
              onClick={onConfirm}
            >
              <span className="ds-button__label">
                {isSaving ? "Creating vet drug..." : "Confirm & Add Drug"}
              </span>
            </button>
            <button
              className="ds-button ds-button--outline"
              type="button"
              disabled={isSaving}
              onClick={onCancel}
            >
              <span className="ds-button__label">Cancel</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function ReferenceFields({
  kind,
  addButtonLabel,
  fields,
  onChange,
  onRequestAdd,
}: {
  kind: DrugReviewReferenceKind;
  addButtonLabel: string;
  fields: ReviewField[];
  onChange: (fields: ReviewField[]) => void;
  onRequestAdd: (field: ReviewField) => void;
}) {
  function updateField(fieldKey: string, nextField: Partial<ReviewField>) {
    onChange(fields.map((field) => (field.key === fieldKey ? { ...field, ...nextField } : field)));
  }

  return (
    <div className="admin-review-reference-list">
      {fields.map((field, index) => (
        <ReviewReferenceInput
          key={field.key}
          kind={kind}
          field={field}
          label={`${index + 1}`}
          canRemove={fields.length > 1}
          addButtonLabel={addButtonLabel}
          onChange={(nextField) => updateField(field.key, nextField)}
          onRemove={() => onChange(fields.filter((item) => item.key !== field.key))}
          onRequestAdd={() => onRequestAdd(field)}
        />
      ))}
      <button
        className="ds-button ds-button--outline"
        type="button"
        onClick={() => onChange([...fields, createEmptyField()])}
      >
        <span className="ds-button__label">+</span>
      </button>
    </div>
  );
}

function ReviewReferenceInput({
  kind,
  field,
  label,
  canRemove,
  addButtonLabel,
  onChange,
  onRemove,
  onRequestAdd,
}: {
  kind: DrugReviewReferenceKind;
  field: ReviewField;
  label: string;
  canRemove: boolean;
  addButtonLabel: string;
  onChange: (field: Partial<ReviewField>) => void;
  onRemove: () => void;
  onRequestAdd: () => void;
}) {
  const [isChecking, setIsChecking] = useState(false);
  const [suggestions, setSuggestions] = useState<DrugReviewReference[]>([]);
  const debouncedName = useDebouncedValue(field.name, 3000);

  useEffect(() => {
    let isCurrent = true;

    async function validateAndSearch() {
      const trimmedName = debouncedName.trim();

      if (!trimmedName) {
        setSuggestions([]);
        onChange({ isValid: false, id: undefined, hasOralGuidelines: false });
        return;
      }

      setIsChecking(true);

      try {
        const [reference, nextSuggestions] = await Promise.all([
          validateDrugReviewReference(kind, trimmedName),
          searchDrugReviewReferences(kind, trimmedName),
        ]);

        if (!isCurrent) {
          return;
        }

        setSuggestions(nextSuggestions);
        onChange({
          id: reference?.id,
          isValid: Boolean(reference),
          hasOralGuidelines: reference?.hasOralGuidelines,
        });
      } finally {
        if (isCurrent) {
          setIsChecking(false);
        }
      }
    }

    void validateAndSearch();

    return () => {
      isCurrent = false;
    };
  }, [debouncedName, kind]);

  const inputClassName = getReferenceInputClassName(field, isChecking);

  return (
    <div className="admin-reference-row">
      <label className="ds-field admin-reference-field">
        <span className="ds-label">Field {label}</span>
        <input
          className={inputClassName}
          value={field.name}
          onChange={(event) =>
            onChange({
              name: event.target.value,
              id: undefined,
              isValid: false,
              hasOralGuidelines: false,
            })
          }
        />
        <ReferenceStatus field={field} isChecking={isChecking} />
        {suggestions.length > 0 ? (
          <div className="admin-autocomplete-list">
            {suggestions.map((suggestion) => (
              <button
                className="admin-autocomplete-item"
                type="button"
                key={suggestion.id}
                onClick={() => {
                  onChange({
                    name: suggestion.name,
                    id: suggestion.id,
                    isValid: true,
                    hasOralGuidelines: suggestion.hasOralGuidelines,
                  });
                  setSuggestions([]);
                }}
              >
                {suggestion.name}
              </button>
            ))}
          </div>
        ) : null}
      </label>

      <div className="ds-inline-actions admin-reference-actions">
        {!isChecking && field.name.trim() && !field.isValid ? (
          <button className="ds-button ds-button--outline" type="button" onClick={onRequestAdd}>
            <span className="ds-button__label">{addButtonLabel}</span>
          </button>
        ) : null}
        {canRemove ? (
          <button className="ds-button ds-button--outline" type="button" onClick={onRemove}>
            <span className="ds-button__label">Remove</span>
          </button>
        ) : null}
      </div>
    </div>
  );
}

function AddReferenceModal({
  target,
  onCancel,
  onAdded,
}: {
  target: NonNullable<AddReferenceTarget>;
  onCancel: () => void;
  onAdded: (reference: DrugReviewReference) => void;
}) {
  const mutation = useMutation({
    mutationFn: () => createDrugReviewReference(target.kind, target.name),
    onSuccess: onAdded,
  });

  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="add-reference-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="add-reference-title">{target.title}</h2>
            <p>{target.name}</p>
          </div>
        </header>
        <div className="ds-modal__body">
          <p className="ds-card__meta">Add this value to the review dictionary?</p>
          {mutation.error ? <p className="ds-field__hint is-error">{getApiErrorMessage(mutation.error)}</p> : null}
          <div className="ds-inline-actions admin-state-actions">
            <button className="ds-button ds-button--outline" type="button" disabled={mutation.isPending} onClick={onCancel}>
              <span className="ds-button__label">Cancel</span>
            </button>
            <button className="ds-button ds-button--default" type="button" disabled={mutation.isPending} onClick={() => mutation.mutate()}>
              <span className="ds-button__label">{mutation.isPending ? "Adding..." : "Yes"}</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function SimilarityResults({
  isChecked,
  results,
  error,
  hasCurrentLinks,
  onMerge,
  onUpdate,
}: {
  isChecked: boolean;
  results: Awaited<ReturnType<typeof verifySimilarDrugs>>;
  error: unknown;
  hasCurrentLinks: boolean;
  onMerge: (result: DrugReviewSimilarityResult) => void;
  onUpdate: (result: DrugReviewSimilarityResult) => void;
}) {
  if (error) {
    return <p className="ds-field__hint is-error admin-state-actions">{getApiErrorMessage(error)}</p>;
  }

  if (!isChecked) {
    return null;
  }

  if (results.length === 0) {
    return <p className="ds-field__hint admin-state-actions">No similar drugs found</p>;
  }

  return (
    <div className="ds-results-list admin-results-list">
      {results.map((result) => (
        <article className="ds-card" key={result.id}>
          <div className="admin-card-main">
            <div className="ds-card__content">
              <p className="ds-card__meta">Match score: {result.matchScore}%</p>
              <h3 className="ds-card__title">
                <Link to={getSimilarityDetailsPath(result)}>{result.commercialName}</Link>
              </h3>
              <p className="ds-card__meta">Type: {result.typeOfProduct}</p>
              <p className="ds-card__meta">Active Substances: {result.substances}</p>
              <p className="ds-card__meta">ATC: {result.atcCode}</p>
              <p className="ds-card__meta">Dosage: {result.dosage}</p>
              <p className="ds-card__meta">
                Leaflet: {result.leaflet ? <ExternalLink href={result.leaflet} label="Open leaflet" /> : "None"}
              </p>
              <p className="ds-card__meta">
                Educational Materials:{" "}
                {result.educationalMaterials ? (
                  <ExternalLink href={result.educationalMaterials} label="Open materials" />
                ) : (
                  "None"
                )}
              </p>
              <p className="ds-card__meta">Routes of Administration: {result.route}</p>
              <p className="ds-card__meta">Pharmaceutical Forms: {result.formulation}</p>
              <p className="ds-card__meta">
                Similarity State: <StatusBadge label={getSimilarityStateLabel(result.similarityState)} />
              </p>
            </div>
            <div className="ds-inline-actions">
              {result.similarityState === "merge" && result.canMerge ? (
                <button
                  className="ds-button ds-button--outline"
                  type="button"
                  onClick={() => onMerge(result)}
                >
                  <span className="ds-button__label">Merge with this drug</span>
                </button>
              ) : null}
              {result.similarityState === "update" && result.canUpdate ? (
                <button
                  className="ds-button ds-button--outline"
                  type="button"
                  disabled={!hasCurrentLinks}
                  title={
                    hasCurrentLinks
                      ? "Update this drug form with current links"
                      : "Leaflet or educational materials are required"
                  }
                  onClick={() => onUpdate(result)}
                >
                  <span className="ds-button__label">Update</span>
                </button>
              ) : null}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

function ReadOnlyGuidelinesBox() {
  return (
    <div className="ds-subsection">
      <div className="ds-subsection__header">
        <h2>Oral Guidelines for Medication Intake and Relation to Meals</h2>
      </div>
      <dl className="ds-guidelines-dl admin-guidelines-summary">
        <dt>Status</dt>
        <dd>Guidelines already exist for a valid active substance.</dd>
      </dl>
    </div>
  );
}

function SectionHeader({ title, description }: { title: string; description?: string }) {
  return (
    <div className="ds-subsection__header">
      <h2>{title}</h2>
      {description ? <p className="ds-field__hint">{description}</p> : null}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="ds-field">
      <span className="ds-label">{label}</span>
      <input className="ds-input" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function StatusMessage({
  message,
  onClose,
  variant = "success",
}: {
  message: string;
  onClose: () => void;
  variant?: "success" | "error";
}) {
  return (
    <div className={`ds-snackbar ds-snackbar--${variant} admin-page-message`} role="status">
      <div className="ds-snackbar__content">
        <h3>{variant === "success" ? "Success" : "Error"}</h3>
        <p>{message}</p>
      </div>
      <button className="ds-snackbar__close" type="button" onClick={onClose}>
        Close
      </button>
      <div className="ds-snackbar__progress" />
    </div>
  );
}

function StatusBadge({ label }: { label: string }) {
  return <span className="admin-status-badge">{label}</span>;
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
}

function ReferenceStatus({ field, isChecking }: { field: ReviewField; isChecking: boolean }) {
  if (!field.name.trim()) {
    return <span className="ds-field__hint">Enter a value.</span>;
  }

  if (isChecking) {
    return <span className="ds-field__hint admin-status-text">Checking...</span>;
  }

  if (field.isValid) {
    return <span className="ds-field__hint admin-status-text is-success">Found</span>;
  }

  return <span className="ds-field__hint is-error">Not found</span>;
}

function createFieldsFromText(value: string) {
  const values = value
    .split(/[+,]/)
    .map((item) => item.trim())
    .filter(Boolean);

  return values.length > 0 ? values.map(createField) : [createEmptyField()];
}

function createField(name: string): ReviewField {
  return {
    key: crypto.randomUUID(),
    name,
    isValid: false,
  };
}

function createEmptyField() {
  return createField("");
}

function getIssues(fields: ReviewField[], label: string) {
  return fields
    .filter((field) => !field.name.trim() || !field.isValid)
    .map((field) => `${label}: '${field.name || "empty"}' must be valid`);
}

function getReferenceInputClassName(field: ReviewField, isChecking: boolean) {
  if (!field.name.trim() || isChecking) {
    return "ds-input";
  }

  return field.isValid ? "ds-input ds-input--success" : "ds-input ds-input--error";
}

function getValidReferenceIds(fields: ReviewField[]) {
  return fields
    .filter((field) => field.isValid && field.id)
    .map((field) => field.id as string);
}

function normalizeOptionalText(value: string) {
  const trimmedValue = value.trim();
  return trimmedValue ? trimmedValue : null;
}

function hasBlockingSimilarityState(results: DrugReviewSimilarityResult[]) {
  return results.some((result) =>
    ["update", "duplication", "merge"].includes(result.similarityState),
  );
}

function getSimilarityStateLabel(state: DrugReviewSimilarityResult["similarityState"]) {
  if (state === "update") {
    return "Update Situation";
  }

  if (state === "duplication") {
    return "Duplication Situation";
  }

  if (state === "merge") {
    return "Merge Situation";
  }

  return "Same Commercial Name - Not Enough to Merge";
}

function getSimilarityDetailsPath(result: DrugReviewSimilarityResult) {
  return result.typeOfProduct === "Weterynaryjny"
    ? `/vet-drugs/${result.targetDrugId}`
    : `/drugs/${result.targetDrugId}`;
}

function updateReferenceAfterAdd(
  kind: DrugReviewReferenceKind,
  fieldKey: string,
  reference: DrugReviewReference,
  state: {
    activeSubstances: ReviewField[];
    routes: ReviewField[];
    formulations: ReviewField[];
    setActiveSubstances: (fields: ReviewField[]) => void;
    setRoutes: (fields: ReviewField[]) => void;
    setFormulations: (fields: ReviewField[]) => void;
  },
) {
  const updateFields = (fields: ReviewField[]) =>
    fields.map((field) =>
      field.key === fieldKey
        ? {
            ...field,
            name: reference.name,
            id: reference.id,
            isValid: true,
            hasOralGuidelines: reference.hasOralGuidelines,
          }
        : field,
    );

  if (kind === "activeSubstance") {
    state.setActiveSubstances(updateFields(state.activeSubstances));
    return;
  }

  if (kind === "routeOfAdministration") {
    state.setRoutes(updateFields(state.routes));
    return;
  }

  state.setFormulations(updateFields(state.formulations));
}

function useDebouncedValue<T>(value: T, delay: number) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedValue(value), delay);

    return () => window.clearTimeout(timeout);
  }, [value, delay]);

  return debouncedValue;
}
