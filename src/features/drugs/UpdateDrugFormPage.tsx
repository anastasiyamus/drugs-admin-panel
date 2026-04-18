import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  buildDrugFormPatch,
  getApiErrorMessage,
  getDrugForm,
  updateDrugForm,
  type Drug,
  type DrugForm,
} from "./drugApi";

const listQueryKey = "drugs";

type LocationState = {
  drug?: Drug;
  formIndex?: string;
  formName?: string;
};

export function UpdateDrugFormPage() {
  const { id = "", formIndex = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const routeState = location.state as LocationState | null;
  const initialFormName =
    routeState?.formName ??
    routeState?.drug?.drugForms[Number(routeState.formIndex ?? formIndex)] ??
    "";
  const [formName, setFormName] = useState(initialFormName);
  const [serverError, setServerError] = useState("");

  const initialData: DrugForm | undefined =
    routeState?.drug && initialFormName
      ? {
          drugId: routeState.drug.id,
          formIndex: routeState.formIndex ?? formIndex,
          formName: initialFormName,
          drugCommercialName: routeState.drug.commercialName,
        }
      : undefined;

  const formQuery = useQuery({
    queryKey: [listQueryKey, "form", id, formIndex],
    queryFn: () => getDrugForm(id, formIndex),
    enabled: Boolean(id && formIndex),
    initialData,
  });

  useEffect(() => {
    if (formQuery.data) {
      setFormName(formQuery.data.formName);
    }
  }, [formQuery.data]);

  const patch = useMemo(() => {
    if (!formQuery.data) {
      return {};
    }

    return buildDrugFormPatch(formQuery.data, { formName });
  }, [formName, formQuery.data]);

  const isDirty = Object.keys(patch).length > 0;
  const hasNameError = formName.trim().length === 0;

  const updateMutation = useMutation({
    mutationFn: () => updateDrugForm(id, formIndex, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
      navigate(
        {
          pathname: "/drugs/human",
          search: location.search,
        },
        {
          state: {
            message: "Drug Form updated successfully",
          },
        },
      );
    },
    onError: (error: unknown) => setServerError(getApiErrorMessage(error)),
  });

  const isDisabled = formQuery.isLoading || updateMutation.isPending;
  const canSave = isDirty && !hasNameError && !updateMutation.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!canSave) {
      return;
    }

    updateMutation.mutate();
  }

  if (formQuery.isLoading) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Loading drug form information...</h2>
          </div>
        </div>
      </section>
    );
  }

  if (formQuery.isError || !formQuery.data) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Could not load Drug Form</h2>
            <p>{getApiErrorMessage(formQuery.error)}</p>
            <Link className="ds-button ds-button--outline admin-back-link" to={`/drugs/human${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="ds-page" aria-labelledby="update-drug-form-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="update-drug-form-title">Update Drug Form</h1>
            <p>{formQuery.data.drugCommercialName}</p>
          </div>
        </header>

        <form className="ds-form admin-edit-form" onSubmit={handleSubmit}>
          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required" aria-hidden="true">
                *
              </span>
              Drug Form Name
            </span>
            <input
              className={hasNameError ? "ds-input ds-input--error" : "ds-input"}
              value={formName}
              onChange={(event) => {
                setFormName(event.target.value);
                setServerError("");
              }}
              required
              aria-required="true"
              aria-invalid={hasNameError}
              disabled={isDisabled}
            />
          </label>

          {isDirty ? <p className="ds-field__hint admin-status-text">You have unsaved changes</p> : null}
          {hasNameError ? <p className="ds-field__hint is-error">Drug Form Name is required</p> : null}
          {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}

          <div className="ds-inline-actions">
            <button className="ds-button ds-button--default" type="submit" disabled={!canSave}>
              <span className="ds-button__label">
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </span>
            </button>
            <Link className="ds-button ds-button--outline" to={`/drugs/human${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
}
