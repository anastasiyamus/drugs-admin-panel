import { FormEvent, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import {
  createFood,
  getApiErrorMessage,
  getFoodAliasValidationError,
  normalizeAliases,
  normalizeFoodText,
  validateFoodNameAvailability,
} from "./foodApi";
import { useDebouncedValue } from "../pharmaceuticalForms/useDebouncedValue";

export function CreateFoodPage() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [aliases, setAliases] = useState<string[]>([""]);
  const [serverError, setServerError] = useState("");
  const trimmedName = normalizeFoodText(name);
  const debouncedName = useDebouncedValue(trimmedName, 400);
  const normalizedAliases = useMemo(() => normalizeAliases(aliases, trimmedName), [aliases, trimmedName]);
  const aliasError = getFoodAliasValidationError(aliases, trimmedName);

  const validationQuery = useQuery({
    queryKey: ["food-name-availability", debouncedName],
    queryFn: () => validateFoodNameAvailability(debouncedName),
    enabled: Boolean(debouncedName),
  });

  const createMutation = useMutation({
    mutationFn: () => createFood({ name: trimmedName, aliases: normalizedAliases }),
    onSuccess: () => {
      navigate("/food", {
        state: { message: "Food created successfully" },
      });
    },
    onError: (error: unknown) => setServerError(getApiErrorMessage(error)),
  });

  const isChecking = Boolean(trimmedName) && (debouncedName !== trimmedName || validationQuery.isFetching);
  const isNameAvailable = validationQuery.data?.isUnique === true;
  const canSubmit =
    Boolean(trimmedName) &&
    isNameAvailable &&
    !isChecking &&
    !aliasError &&
    !createMutation.isPending;
  const isDisabled = createMutation.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!canSubmit) {
      return;
    }

    createMutation.mutate();
  }

  function updateAlias(index: number, value: string) {
    setAliases((currentAliases) =>
      currentAliases.map((alias, aliasIndex) => (aliasIndex === index ? value : alias)),
    );
  }

  function removeAlias(index: number) {
    setAliases((currentAliases) => currentAliases.filter((_, aliasIndex) => aliasIndex !== index));
  }

  function addAlias() {
    setAliases((currentAliases) => [...currentAliases, ""]);
  }

  return (
    <section className="ds-page" aria-labelledby="create-food-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="create-food-title">Add New Food</h1>
          </div>
        </header>

        <form className="ds-form admin-edit-form" onSubmit={handleSubmit}>
          <label className="ds-field">
            <span className="ds-label is-required">
              <span className="ds-label__required" aria-hidden="true">
                *
              </span>
              Food name
            </span>
            <input
              className={!trimmedName || validationQuery.data?.isUnique === false ? "ds-input ds-input--error" : "ds-input"}
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setServerError("");
              }}
              placeholder="e.g., Grapefruit"
              required
              aria-required="true"
              disabled={isDisabled}
            />
            <NameValidationMessage
              name={trimmedName}
              debouncedName={debouncedName}
              isFetching={validationQuery.isFetching}
              message={validationQuery.data?.message}
              isUnique={validationQuery.data?.isUnique}
            />
          </label>

          <section className="ds-subsection" aria-labelledby="food-aliases-title">
            <div className="ds-subsection__header">
              <div>
                <h2 id="food-aliases-title">Aliases</h2>
                <p className="ds-subsection__hint">Optional alternative names for search.</p>
              </div>
              <button className="ds-button ds-button--outline" type="button" onClick={addAlias} disabled={isDisabled}>
                <span className="ds-button__label">Add alias</span>
              </button>
            </div>

            <div className="admin-review-reference-list">
              {aliases.map((alias, index) => (
                <div className="admin-reference-row" key={index}>
                  <label className="ds-field">
                    <span className="ds-label">Alias {index + 1}</span>
                    <input
                      className="ds-input"
                      value={alias}
                      onChange={(event) => updateAlias(index, event.target.value)}
                      placeholder="Alternative food name"
                      disabled={isDisabled}
                    />
                  </label>
                  <button
                    className="ds-button ds-button--outline"
                    type="button"
                    onClick={() => removeAlias(index)}
                    disabled={isDisabled || aliases.length === 1}
                  >
                    <span className="ds-button__label">Remove</span>
                  </button>
                </div>
              ))}
            </div>

            {aliasError ? <p className="ds-field__hint is-error">{aliasError}</p> : null}
          </section>

          {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}

          <div className="ds-inline-actions">
            <button className="ds-button ds-button--default" type="submit" disabled={!canSubmit}>
              <span className="ds-button__label">{createMutation.isPending ? "Creating..." : "Create"}</span>
            </button>
            <button
              className="ds-button ds-button--outline"
              type="button"
              onClick={() => navigate("/food")}
              disabled={isDisabled}
            >
              <span className="ds-button__label">Cancel</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}

function NameValidationMessage({
  name,
  debouncedName,
  isFetching,
  message,
  isUnique,
}: {
  name: string;
  debouncedName: string;
  isFetching: boolean;
  message?: string;
  isUnique?: boolean;
}) {
  if (!name) {
    return <p className="ds-field__hint is-error">Name is required</p>;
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
