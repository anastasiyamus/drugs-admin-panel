import { FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import {
  getApiErrorMessage,
  getFood,
  getFoodAliasValidationError,
  normalizeAliases,
  normalizeFoodText,
  updateFood,
  validateFoodNameAvailability,
  type Food,
} from "./foodApi";
import { useDebouncedValue } from "../pharmaceuticalForms/useDebouncedValue";

type LocationState = {
  food?: Food;
};

export function UpdateFoodPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const stateFood = (location.state as LocationState | null)?.food;
  const [name, setName] = useState(stateFood?.name ?? "");
  const [aliases, setAliases] = useState<string[]>(stateFood?.aliases.length ? stateFood.aliases : [""]);
  const [serverError, setServerError] = useState("");
  const trimmedName = normalizeFoodText(name);
  const debouncedName = useDebouncedValue(trimmedName, 400);
  const normalizedAliases = useMemo(() => normalizeAliases(aliases, trimmedName), [aliases, trimmedName]);
  const aliasError = getFoodAliasValidationError(aliases, trimmedName);

  const foodQuery = useQuery({
    queryKey: ["food", id],
    queryFn: () => getFood(id ?? ""),
    enabled: Boolean(id),
    initialData: stateFood,
  });

  useEffect(() => {
    if (foodQuery.data) {
      setName(foodQuery.data.name);
      setAliases(foodQuery.data.aliases.length ? foodQuery.data.aliases : [""]);
    }
  }, [foodQuery.data]);

  const validationQuery = useQuery({
    queryKey: ["food-name-availability", debouncedName, id],
    queryFn: () => validateFoodNameAvailability(debouncedName, id),
    enabled: Boolean(debouncedName && id),
  });

  const updateMutation = useMutation({
    mutationFn: () => updateFood(id ?? "", { name: trimmedName, aliases: normalizedAliases }),
    onSuccess: () => {
      navigate(`/food${location.search}`, {
        state: { message: "Food updated successfully" },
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
    !foodQuery.isLoading &&
    !updateMutation.isPending;
  const isDisabled = foodQuery.isLoading || updateMutation.isPending;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!canSubmit) {
      return;
    }

    updateMutation.mutate();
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

  if (foodQuery.isLoading) {
    return (
      <section className="ds-page" aria-labelledby="update-food-title">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2 id="update-food-title">Loading food...</h2>
            <p>Preparing food details.</p>
          </div>
        </div>
      </section>
    );
  }

  if (foodQuery.isError || !foodQuery.data) {
    return (
      <section className="ds-page" aria-labelledby="update-food-title">
        <div className="ds-page__section">
          <div className="ds-state-box">
            <h2 id="update-food-title">Food not found</h2>
            <p>{foodQuery.isError ? getApiErrorMessage(foodQuery.error) : "Unable to load this food item."}</p>
            <div className="ds-inline-actions admin-state-actions">
              <button className="ds-button ds-button--outline" type="button" onClick={() => navigate(`/food${location.search}`)}>
                <span className="ds-button__label">Cancel</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="ds-page" aria-labelledby="update-food-title">
      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="update-food-title">Update Food</h1>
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
              <span className="ds-button__label">{updateMutation.isPending ? "Saving..." : "Save"}</span>
            </button>
            <button
              className="ds-button ds-button--outline"
              type="button"
              onClick={() => navigate(`/food${location.search}`)}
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
