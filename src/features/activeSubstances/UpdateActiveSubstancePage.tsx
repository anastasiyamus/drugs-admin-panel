import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useDebouncedValue } from "../pharmaceuticalForms/useDebouncedValue";
import { ActiveSubstanceGuidelinesFields } from "./ActiveSubstanceGuidelinesFields";
import {
  buildActiveSubstancePatch,
  getActiveSubstance,
  getApiErrorMessage,
  updateActiveSubstance,
  validateActiveSubstanceName,
  type OralMedicationIntakeGuidelines,
} from "./activeSubstanceApi";

const listQueryKey = "activeSubstances";

export function UpdateActiveSubstancePage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [substanceName, setSubstanceName] = useState("");
  const [guidelines, setGuidelines] = useState<OralMedicationIntakeGuidelines | null>(null);
  const [serverError, setServerError] = useState("");
  const trimmedName = substanceName.trim();
  const debouncedName = useDebouncedValue(trimmedName, 2000);

  const substanceQuery = useQuery({
    queryKey: [listQueryKey, "detail", id],
    queryFn: () => getActiveSubstance(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (substanceQuery.data) {
      setSubstanceName(substanceQuery.data.activeSubstanceName);
      setGuidelines(substanceQuery.data.oralMedicationIntakeGuidelines);
    }
  }, [substanceQuery.data]);

  const originalName = substanceQuery.data?.activeSubstanceName ?? "";
  const isNameDirty = trimmedName !== originalName;

  const validationQuery = useQuery({
    queryKey: [listQueryKey, "validate", debouncedName, id],
    queryFn: () => validateActiveSubstanceName(debouncedName, id),
    enabled: isNameDirty && debouncedName.length > 0,
    staleTime: 5000,
  });

  const patch = useMemo(() => {
    if (!substanceQuery.data) {
      return {};
    }

    return buildActiveSubstancePatch(substanceQuery.data, {
      activeSubstanceName: substanceName,
      oralMedicationIntakeGuidelines: guidelines,
    });
  }, [guidelines, substanceName, substanceQuery.data]);

  const updateMutation = useMutation({
    mutationFn: () => updateActiveSubstance(id, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
      navigate(
        {
          pathname: "/reference-data/active-substances",
          search: location.search,
        },
        {
          state: {
            message: "Active Substance updated successfully",
          },
        },
      );
    },
    onError: (error: unknown) => setServerError(getApiErrorMessage(error)),
  });

  const isNameValid =
    !isNameDirty ||
    (trimmedName.length > 0 &&
      debouncedName === trimmedName &&
      validationQuery.data?.isUnique === true);
  const canSave =
    Object.keys(patch).length > 0 && isNameValid && !updateMutation.isPending;
  const isNameValidated = isNameDirty && debouncedName === trimmedName && trimmedName.length > 0;
  const hasNameError =
    (isNameDirty && trimmedName.length === 0) ||
    (isNameValidated && validationQuery.data?.isUnique === false) ||
    Boolean(serverError);
  const nameInputClassName = [
    "ds-input",
    hasNameError ? "ds-input--error" : "",
    isNameValidated && validationQuery.data?.isUnique ? "ds-input--success" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const isDisabled = substanceQuery.isLoading || updateMutation.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!canSave) {
      return;
    }

    updateMutation.mutate();
  }

  if (substanceQuery.isLoading) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-skeleton ds-skeleton-card" />
        </div>
      </section>
    );
  }

  if (substanceQuery.isError) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Could not load Active Substance</h2>
            <p>{getApiErrorMessage(substanceQuery.error)}</p>
            <Link className="ds-button ds-button--outline admin-back-link" to={`/reference-data/active-substances${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="ds-page" aria-labelledby="update-active-substance-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="update-active-substance-title">Update Active Substance</h1>
          </div>
        </header>

        <form className="ds-form admin-edit-form" onSubmit={handleSubmit}>
          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required" aria-hidden="true">
                *
              </span>
              Substance Name
            </span>
            <input
              className={nameInputClassName}
              value={substanceName}
              onChange={(event) => {
                setSubstanceName(event.target.value);
                setServerError("");
              }}
              required
              aria-required="true"
              aria-invalid={hasNameError}
              disabled={isDisabled}
            />
          </label>

          <UpdateValidationMessage
            isDirty={Object.keys(patch).length > 0}
            isNameDirty={isNameDirty}
            name={trimmedName}
            debouncedName={debouncedName}
            isFetching={validationQuery.isFetching}
            message={validationQuery.data?.message}
            isUnique={validationQuery.data?.isUnique}
          />

          {guidelines ? (
            <ActiveSubstanceGuidelinesFields
              disabled={isDisabled}
              value={guidelines}
              onChange={setGuidelines}
            />
          ) : (
            <div className="ds-state-box">
              <h2>No oral guidelines yet</h2>
              <p>Add oral guidelines from the Active Substance list.</p>
            </div>
          )}

          {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}

          <div className="ds-inline-actions">
            <button className="ds-button ds-button--default" type="submit" disabled={!canSave}>
              <span className="ds-button__label">
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </span>
            </button>
            <Link className="ds-button ds-button--outline" to={`/reference-data/active-substances${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
}

function UpdateValidationMessage({
  isDirty,
  isNameDirty,
  name,
  debouncedName,
  isFetching,
  message,
  isUnique,
}: {
  isDirty: boolean;
  isNameDirty: boolean;
  name: string;
  debouncedName: string;
  isFetching: boolean;
  message?: string;
  isUnique?: boolean;
}) {
  if (!isDirty) {
    return <p className="ds-field__hint">Change a field to enable saving.</p>;
  }

  if (!isNameDirty) {
    return null;
  }

  if (!name) {
    return <p className="ds-field__hint is-error">Substance Name is required</p>;
  }

  if (debouncedName !== name || isFetching) {
    return <p className="ds-field__hint admin-status-text">Checking name...</p>;
  }

  if (!message) {
    return null;
  }

  return (
    <p className={isUnique ? "ds-field__hint admin-status-text is-success" : "ds-field__hint is-error"}>
      {message}
    </p>
  );
}
