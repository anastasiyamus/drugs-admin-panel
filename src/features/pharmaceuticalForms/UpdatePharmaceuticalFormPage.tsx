import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  buildPharmaceuticalFormPatch,
  getApiErrorMessage,
  getPharmaceuticalForm,
  patchPharmaceuticalForm,
  validatePharmaceuticalFormName,
} from "./pharmaceuticalFormApi";
import { useDebouncedValue } from "./useDebouncedValue";

const listQueryKey = "pharmaceuticalForms";

export function UpdatePharmaceuticalFormPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [formulationName, setFormulationName] = useState("");
  const [serverError, setServerError] = useState("");
  const trimmedName = formulationName.trim();
  const debouncedName = useDebouncedValue(trimmedName, 2000);

  const formQuery = useQuery({
    queryKey: [listQueryKey, "detail", id],
    queryFn: () => getPharmaceuticalForm(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (formQuery.data) {
      setFormulationName(formQuery.data.formulationName);
    }
  }, [formQuery.data]);

  const originalName = formQuery.data?.formulationName ?? "";
  const isDirty = trimmedName !== originalName;

  const validationQuery = useQuery({
    queryKey: [listQueryKey, "validate", debouncedName, id],
    queryFn: () => validatePharmaceuticalFormName(debouncedName, id),
    enabled: isDirty && debouncedName.length > 0,
    staleTime: 5000,
  });

  const patch = useMemo(() => {
    if (!formQuery.data) {
      return {};
    }

    return buildPharmaceuticalFormPatch(formQuery.data, { formulationName });
  }, [formQuery.data, formulationName]);

  const updateMutation = useMutation({
    mutationFn: () => patchPharmaceuticalForm(id, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
      navigate(
        {
          pathname: "/reference-data/pharmaceutical-forms",
          search: location.search,
        },
        {
          state: {
            message: "Pharmaceutical Form updated successfully",
          },
        },
      );
    },
    onError: (error: unknown) => setServerError(getApiErrorMessage(error)),
  });

  const canSave =
    isDirty &&
    trimmedName.length > 0 &&
    debouncedName === trimmedName &&
    validationQuery.data?.isUnique === true &&
    Object.keys(patch).length > 0 &&
    !updateMutation.isPending;
  const isNameValidated = isDirty && debouncedName === trimmedName && trimmedName.length > 0;
  const hasNameError =
    (isDirty && trimmedName.length === 0) ||
    (isNameValidated && validationQuery.data?.isUnique === false) ||
    Boolean(serverError);
  const nameInputClassName = [
    "ds-input",
    hasNameError ? "ds-input--error" : "",
    isNameValidated && validationQuery.data?.isUnique ? "ds-input--success" : "",
  ]
    .filter(Boolean)
    .join(" ");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!canSave) {
      return;
    }

    updateMutation.mutate();
  }

  const isDisabled = formQuery.isLoading || updateMutation.isPending;

  if (formQuery.isLoading) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-skeleton ds-skeleton-card" />
        </div>
      </section>
    );
  }

  if (formQuery.isError) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Could not load Pharmaceutical Form</h2>
            <p>{getApiErrorMessage(formQuery.error)}</p>
            <Link className="ds-button ds-button--outline admin-back-link" to={`/reference-data/pharmaceutical-forms${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="ds-page" aria-labelledby="update-page-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="update-page-title">Update Pharmaceutical Form</h1>
          </div>
        </header>

        <form className="ds-form admin-edit-form" onSubmit={handleSubmit}>
          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required" aria-hidden="true">
                *
              </span>
              Pharmaceutical Form Name
            </span>
            <input
              className={nameInputClassName}
              value={formulationName}
              onChange={(event) => {
                setFormulationName(event.target.value);
                setServerError("");
              }}
              required
              aria-required="true"
              aria-invalid={hasNameError}
              disabled={isDisabled}
            />
          </label>

          <UpdateValidationMessage
            isDirty={isDirty}
            name={trimmedName}
            debouncedName={debouncedName}
            isFetching={validationQuery.isFetching}
            message={validationQuery.data?.message}
            isUnique={validationQuery.data?.isUnique}
          />

          {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}

          <div className="ds-inline-actions">
            <button className="ds-button ds-button--default" type="submit" disabled={!canSave}>
              <span className="ds-button__label">
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </span>
            </button>
            <Link className="ds-button ds-button--outline" to={`/reference-data/pharmaceutical-forms${location.search}`}>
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
  name,
  debouncedName,
  isFetching,
  message,
  isUnique,
}: {
  isDirty: boolean;
  name: string;
  debouncedName: string;
  isFetching: boolean;
  message?: string;
  isUnique?: boolean;
}) {
  if (!isDirty) {
    return <p className="ds-field__hint">Change the name to enable saving.</p>;
  }

  if (!name) {
    return <p className="ds-field__hint is-error">Pharmaceutical Form Name is required</p>;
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
