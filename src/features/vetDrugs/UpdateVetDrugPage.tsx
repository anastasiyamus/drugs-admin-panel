import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  buildVetDrugPatch,
  getApiErrorMessage,
  getVetDrug,
  updateVetDrug,
  type VetDrug,
} from "./vetDrugApi";

const listQueryKey = "vetDrugs";

type LocationState = {
  drug?: VetDrug;
};

export function UpdateVetDrugPage() {
  const { productIdentifier = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const routeState = location.state as LocationState | null;
  const [commercialName, setCommercialName] = useState(routeState?.drug?.commercialName ?? "");
  const [serverError, setServerError] = useState("");
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const drugQuery = useQuery({
    queryKey: [listQueryKey, "detail", productIdentifier],
    queryFn: () => getVetDrug(productIdentifier),
    enabled: Boolean(productIdentifier),
    initialData: routeState?.drug,
  });

  useEffect(() => {
    if (drugQuery.data) {
      setCommercialName(drugQuery.data.commercialName);
    }
  }, [drugQuery.data]);

  const patch = useMemo(() => {
    if (!drugQuery.data) {
      return {};
    }

    return buildVetDrugPatch(drugQuery.data, { commercialName });
  }, [commercialName, drugQuery.data]);

  const isDirty = Object.keys(patch).length > 0;
  const hasNameError = isDirty && commercialName.trim().length === 0;

  const updateMutation = useMutation({
    mutationFn: () => updateVetDrug(productIdentifier, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
      navigate(
        {
          pathname: "/drugs/veterinary",
          search: location.search,
        },
        {
          state: {
            message: "Vet Drug updated successfully",
          },
        },
      );
    },
    onError: (error: unknown) => setServerError(getApiErrorMessage(error)),
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!isDirty || hasNameError) {
      return;
    }

    setIsConfirmOpen(true);
  }

  if (drugQuery.isLoading) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Loading drug information...</h2>
          </div>
        </div>
      </section>
    );
  }

  if (drugQuery.isError || !drugQuery.data) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Could not load Vet Drug</h2>
            <p>{getApiErrorMessage(drugQuery.error)}</p>
            <Link className="ds-button ds-button--outline admin-back-link" to={`/drugs/veterinary${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const drug = drugQuery.data;
  const isDisabled = updateMutation.isPending;

  return (
    <>
      <section className="ds-page" aria-labelledby="update-vet-drug-title">
        <div className="ds-page__section">
          <header className="ds-page__header">
            <div>
              <h1 id="update-vet-drug-title">Update Vet Drug: {drug.commercialName}</h1>
              <p>
                Product ID: #{drug.productIdentifier} | Type: {drug.typeOfProduct}
              </p>
            </div>
          </header>

          <form className="ds-form admin-edit-form" onSubmit={handleSubmit}>
            <label className="ds-field">
              <span className="ds-label">Product Identifier</span>
              <input className="ds-input" value={drug.productIdentifier} disabled readOnly />
            </label>

            <label className="ds-field">
              <span className="ds-label is-required">
                <span className="ds-label__required" aria-hidden="true">
                  *
                </span>
                Product Name
              </span>
              <input
                className={hasNameError ? "ds-input ds-input--error" : "ds-input"}
                value={commercialName}
                onChange={(event) => {
                  setCommercialName(event.target.value);
                  setServerError("");
                }}
                required
                aria-required="true"
                aria-invalid={hasNameError}
                disabled={isDisabled}
              />
            </label>

            <label className="ds-field">
              <span className="ds-label">Type of Product</span>
              <input className="ds-input" value={drug.typeOfProduct} disabled readOnly />
            </label>

            {isDirty ? <p className="ds-field__hint admin-status-text">You have unsaved changes</p> : null}
            {hasNameError ? <p className="ds-field__hint is-error">Product Name is required</p> : null}
            {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}

            <div className="ds-inline-actions">
              <button className="ds-button ds-button--default" type="submit" disabled={!isDirty || hasNameError || isDisabled}>
                <span className="ds-button__label">{updateMutation.isPending ? "Saving..." : "Save"}</span>
              </button>
              <Link className="ds-button ds-button--outline" to={`/drugs/veterinary${location.search}`}>
                <span className="ds-button__label">Cancel</span>
              </Link>
            </div>
          </form>
        </div>
      </section>

      {isConfirmOpen ? (
        <ConfirmSaveModal
          isSaving={updateMutation.isPending}
          onCancel={() => setIsConfirmOpen(false)}
          onConfirm={() => updateMutation.mutate()}
        />
      ) : null}
    </>
  );
}

function ConfirmSaveModal({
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
      <section className="ds-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="confirm-save-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="confirm-save-title">Are you sure?</h2>
          </div>
        </header>
        <div className="ds-modal__body">
          <div className="ds-inline-actions">
            <button className="ds-button ds-button--default" type="button" disabled={isSaving} onClick={onConfirm}>
              <span className="ds-button__label">{isSaving ? "Saving..." : "Yes"}</span>
            </button>
            <button className="ds-button ds-button--outline" type="button" disabled={isSaving} onClick={onCancel}>
              <span className="ds-button__label">Cancel</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
