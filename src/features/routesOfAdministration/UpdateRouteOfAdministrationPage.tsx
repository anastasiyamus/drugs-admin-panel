import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useDebouncedValue } from "../pharmaceuticalForms/useDebouncedValue";
import {
  buildRouteOfAdministrationPatch,
  getApiErrorMessage,
  getRoute,
  updateRoute,
  validateRouteName,
} from "./routeOfAdministrationApi";

const listQueryKey = "routesOfAdministration";

export function UpdateRouteOfAdministrationPage() {
  const { id = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [routeName, setRouteName] = useState("");
  const [isOralIntake, setIsOralIntake] = useState(false);
  const [serverError, setServerError] = useState("");
  const trimmedName = routeName.trim();
  const debouncedName = useDebouncedValue(trimmedName, 2000);

  const routeQuery = useQuery({
    queryKey: [listQueryKey, "detail", id],
    queryFn: () => getRoute(id),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (routeQuery.data) {
      setRouteName(routeQuery.data.routeOfAdministrationName);
      setIsOralIntake(routeQuery.data.isOralIntake);
    }
  }, [routeQuery.data]);

  const originalName = routeQuery.data?.routeOfAdministrationName ?? "";
  const isNameDirty = trimmedName !== originalName;
  const isDirty =
    isNameDirty || isOralIntake !== (routeQuery.data?.isOralIntake ?? false);

  const validationQuery = useQuery({
    queryKey: [listQueryKey, "validate", debouncedName, id],
    queryFn: () => validateRouteName(debouncedName, id),
    enabled: isNameDirty && debouncedName.length > 0,
    staleTime: 5000,
  });

  const patch = useMemo(() => {
    if (!routeQuery.data) {
      return {};
    }

    return buildRouteOfAdministrationPatch(routeQuery.data, {
      routeOfAdministrationName: routeName,
      isOralIntake,
    });
  }, [isOralIntake, routeName, routeQuery.data]);

  const updateMutation = useMutation({
    mutationFn: () => updateRoute(id, patch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
      navigate(
        {
          pathname: "/reference-data/routes",
          search: location.search,
        },
        {
          state: {
            message: "Route of Administration updated successfully",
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
    isDirty && isNameValid && Object.keys(patch).length > 0 && !updateMutation.isPending;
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
  const isDisabled = routeQuery.isLoading || updateMutation.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!canSave) {
      return;
    }

    updateMutation.mutate();
  }

  if (routeQuery.isLoading) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-skeleton ds-skeleton-card" />
        </div>
      </section>
    );
  }

  if (routeQuery.isError) {
    return (
      <section className="ds-page">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2>Could not load Route of Administration</h2>
            <p>{getApiErrorMessage(routeQuery.error)}</p>
            <Link className="ds-button ds-button--outline admin-back-link" to={`/reference-data/routes${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="ds-page" aria-labelledby="update-route-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="update-route-title">Update Route of Administration</h1>
          </div>
        </header>

        <form className="ds-form admin-edit-form" onSubmit={handleSubmit}>
          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required" aria-hidden="true">
                *
              </span>
              Route of Administration Name
            </span>
            <input
              className={nameInputClassName}
              value={routeName}
              onChange={(event) => {
                setRouteName(event.target.value);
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
            isNameDirty={isNameDirty}
            name={trimmedName}
            debouncedName={debouncedName}
            isFetching={validationQuery.isFetching}
            message={validationQuery.data?.message}
            isUnique={validationQuery.data?.isUnique}
          />

          <CheckboxField
            checked={isOralIntake}
            disabled={isDisabled}
            onChange={setIsOralIntake}
          />

          {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}

          <div className="ds-inline-actions">
            <button className="ds-button ds-button--default" type="submit" disabled={!canSave}>
              <span className="ds-button__label">
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </span>
            </button>
            <Link className="ds-button ds-button--outline" to={`/reference-data/routes${location.search}`}>
              <span className="ds-button__label">Cancel</span>
            </Link>
          </div>
        </form>
      </div>
    </section>
  );
}

function CheckboxField({
  checked,
  disabled,
  onChange,
}: {
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={disabled ? "ds-checkbox-option is-disabled" : "ds-checkbox-option"}>
      <input
        className="ds-checkbox-option__input"
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span className="ds-checkbox-option__indicator" aria-hidden="true" />
      <span className="ds-checkbox-option__label">Oral Intake</span>
    </label>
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
    return <p className="ds-field__hint is-error">Route of Administration Name is required</p>;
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
