import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useDebouncedValue } from "../pharmaceuticalForms/useDebouncedValue";
import { ActiveSubstanceGuidelinesFields } from "./ActiveSubstanceGuidelinesFields";
import {
  addOralGuidelines,
  createActiveSubstance,
  emptyGuidelines,
  getActiveSubstances,
  getApiErrorMessage,
  validateActiveSubstanceName,
  type ActiveSubstance,
  type OralMedicationIntakeGuidelines,
} from "./activeSubstanceApi";

const pageSize = 10;
const listQueryKey = "activeSubstances";

type LocationState = {
  message?: string;
};

type ActiveSubstanceListResult = Awaited<ReturnType<typeof getActiveSubstances>>;

type ActiveSubstancePageProps = {
  hideHeader?: boolean;
};

export function ActiveSubstancePage({ hideHeader = false }: ActiveSubstancePageProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [searchName, setSearchName] = useState(searchParams.get("name") ?? "");
  const [notice, setNotice] = useState(
    (location.state as LocationState | null)?.message ?? "",
  );
  const [guidelinesTarget, setGuidelinesTarget] = useState<ActiveSubstance | null>(null);
  const isAddOpen = searchParams.get("add") === "true";
  const currentSearch = searchParams.get("name") ?? "";

  const substancesQuery = useInfiniteQuery({
    queryKey: [listQueryKey, currentSearch],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      getActiveSubstances({
        name: currentSearch,
        page: pageParam,
        pageSize,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: ActiveSubstanceListResult) => lastPage.nextPage,
  });

  const substances = useMemo(
    () =>
      substancesQuery.data?.pages.flatMap(
        (page: ActiveSubstanceListResult) => page.items,
      ) ?? [],
    [substancesQuery.data],
  );
  const total = substancesQuery.data?.pages[0]?.total ?? 0;
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = substancesQuery;
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSearchName(searchParams.get("name") ?? "");
  }, [searchParams]);

  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!sentinel || !hasNextPage) {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting && !isFetchingNextPage) {
        void fetchNextPage();
      }
    });

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextName = searchName.trim();
    setNotice("");

    if (nextName) {
      setSearchParams({ name: nextName });
      return;
    }

    setSearchParams({});
  }

  function handleClear() {
    setSearchName("");
    setNotice("");
    setSearchParams({});
  }

  function openAddModal() {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("add", "true");
    setSearchParams(nextParams);
  }

  function closeAddModal() {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.delete("add");
    setSearchParams(nextParams);
  }

  function refreshList(message: string) {
    setNotice(message);
    closeAddModal();
    setGuidelinesTarget(null);
    void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
  }

  return (
    <>
      <section
        className="ds-page"
        aria-label={hideHeader ? "Active Substances" : undefined}
        aria-labelledby={hideHeader ? undefined : "active-substance-title"}
      >
        {notice ? <StatusMessage message={notice} onClose={() => setNotice("")} /> : null}

        <div className="ds-page__section">
          <header className="ds-page__header">
            {!hideHeader ? (
              <div>
                <h1 id="active-substance-title">Active Substance</h1>
              </div>
            ) : (
              <div />
            )}
            <button className="ds-button ds-button--default" type="button" onClick={openAddModal}>
              <span className="ds-button__label">Add</span>
            </button>
          </header>

          <form className="ds-search-form admin-search-form" onSubmit={handleSearch}>
            <div className="ds-search-form__row">
              <label className="ds-field">
                <span className="ds-label">Substance Name</span>
                <input
                  className="ds-input"
                  value={searchName}
                  onChange={(event) => setSearchName(event.target.value)}
                  placeholder="Search by name..."
                />
              </label>
              <button className="ds-button ds-button--default" type="submit">
                <span className="ds-button__label">Search</span>
              </button>
              <button className="ds-button ds-button--outline" type="button" onClick={handleClear}>
                <span className="ds-button__label">Clear</span>
              </button>
            </div>
          </form>
        </div>

        <div className="ds-page__section">
          {substances.length > 0 ? (
            <div className="ds-results-header">
              <p className="ds-results-header__text">{getResultsText(total, currentSearch)}</p>
            </div>
          ) : null}

          {substancesQuery.isLoading ? <LoadingCards /> : null}

          {substancesQuery.isError ? (
            <div className="ds-state-box">
              <h2>Could not load active substances</h2>
              <p>{getApiErrorMessage(substancesQuery.error)}</p>
            </div>
          ) : null}

          {!substancesQuery.isLoading && !substancesQuery.isError && substances.length === 0 ? (
            <div className="ds-state-box">
              <h2>No active substances found</h2>
              <p>
                {currentSearch
                  ? `No active substances found matching '${currentSearch}'`
                  : "No active substances found"}
              </p>
            </div>
          ) : null}

          <div className="ds-results-list admin-results-list">
            {substances.map((substance: ActiveSubstance) => (
              <ActiveSubstanceCard
                key={substance.id}
                search={location.search}
                substance={substance}
                onAddGuidelines={() => setGuidelinesTarget(substance)}
              />
            ))}
          </div>

          <div ref={sentinelRef} className="admin-scroll-sentinel" aria-hidden="true" />

          {isFetchingNextPage ? <LoadingCards count={2} /> : null}

          {hasNextPage ? (
            <button
              className="ds-button ds-button--outline admin-load-more"
              type="button"
              disabled={isFetchingNextPage}
              onClick={() => void fetchNextPage()}
            >
              <span className="ds-button__label">
                {isFetchingNextPage ? "Loading more active substances..." : "Load more"}
              </span>
            </button>
          ) : null}
        </div>
      </section>

      {isAddOpen ? (
        <AddActiveSubstanceModal
          onAdded={() => refreshList("Active Substance added successfully")}
          onClose={closeAddModal}
        />
      ) : null}

      {guidelinesTarget ? (
        <AddGuidelinesModal
          substance={guidelinesTarget}
          onAdded={() => refreshList("Oral guidelines added successfully")}
          onClose={() => setGuidelinesTarget(null)}
        />
      ) : null}
    </>
  );
}

function ActiveSubstanceCard({
  substance,
  search,
  onAddGuidelines,
}: {
  substance: ActiveSubstance;
  search: string;
  onAddGuidelines: () => void;
}) {
  const searchParams = new URLSearchParams(search);
  searchParams.delete("add");
  const searchSuffix = searchParams.toString() ? `?${searchParams.toString()}` : "";
  const guidelines = substance.oralMedicationIntakeGuidelines;

  return (
    <article className="ds-card admin-card-stack">
      <div className="admin-card-main">
        <div className="ds-card__content">
          <h2 className="ds-card__title">{substance.activeSubstanceName}</h2>
          <p className="ds-card__meta">
            {guidelines ? "Oral guidelines available" : "No oral guidelines yet"}
          </p>
        </div>
        <div className="ds-inline-actions">
          <Link
            className="ds-button ds-button--outline"
            to={`/active-substance/${substance.id}/update${searchSuffix}`}
          >
            <span className="ds-button__label">Update</span>
          </Link>
          {guidelines ? (
            <Link
              className="ds-button ds-button--outline"
              to={`/active-substance/${substance.id}/update${searchSuffix}`}
            >
              <span className="ds-button__label">Update Oral Guidelines</span>
            </Link>
          ) : (
            <button className="ds-button ds-button--outline" type="button" onClick={onAddGuidelines}>
              <span className="ds-button__label">Add Oral Guidelines</span>
            </button>
          )}
        </div>
      </div>

      {guidelines ? (
        <details className="ds-accordion admin-card-accordion">
          <summary>View oral guidelines</summary>
          <dl className="ds-guidelines-dl admin-guidelines-summary">
            <dt>Food intake</dt>
            <dd>{formatFoodIntakeType(guidelines.foodIntakeType)}</dd>
            <dt>Wait before</dt>
            <dd>{formatDuration(guidelines.waitBefore)}</dd>
            <dt>Wait after</dt>
            <dd>{formatDuration(guidelines.waitAfter)}</dd>
            <dt>Meal notes</dt>
            <dd>{guidelines.mealNotes ?? "None"}</dd>
            <dt>Avoid food</dt>
            <dd>{guidelines.avoidFoodDrug ?? "None"}</dd>
            <dt>Liquid notes</dt>
            <dd>{guidelines.liquidNotes ?? "None"}</dd>
          </dl>
        </details>
      ) : null}
    </article>
  );
}

function AddActiveSubstanceModal({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: () => void;
}) {
  const [substanceName, setSubstanceName] = useState("");
  const [withGuidelines, setWithGuidelines] = useState(false);
  const [guidelines, setGuidelines] = useState<OralMedicationIntakeGuidelines>(emptyGuidelines);
  const [serverError, setServerError] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const trimmedName = substanceName.trim();
  const debouncedName = useDebouncedValue(trimmedName, 2000);

  const validationQuery = useQuery({
    queryKey: [listQueryKey, "validate", debouncedName],
    queryFn: () => validateActiveSubstanceName(debouncedName),
    enabled: debouncedName.length > 0,
    staleTime: 5000,
  });

  const createMutation = useMutation({
    mutationFn: createActiveSubstance,
    onSuccess: () => onAdded(),
    onError: (error: unknown) => setServerError(getApiErrorMessage(error)),
  });

  const isNameValidated = debouncedName === trimmedName && trimmedName.length > 0;
  const hasNameError =
    trimmedName.length === 0 ||
    (isNameValidated && validationQuery.data?.isUnique === false) ||
    Boolean(serverError);
  const nameInputClassName = [
    "ds-input",
    hasNameError ? "ds-input--error" : "",
    isNameValidated && validationQuery.data?.isUnique ? "ds-input--success" : "",
  ]
    .filter(Boolean)
    .join(" ");
  const canSubmit =
    trimmedName.length > 0 &&
    debouncedName === trimmedName &&
    validationQuery.data?.isUnique === true &&
    !createMutation.isPending;
  const isDisabled = createMutation.isPending;

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!canSubmit) {
      return;
    }

    createMutation.mutate({
      activeSubstanceName: trimmedName,
      oralMedicationIntakeGuidelines: withGuidelines ? guidelines : null,
    });
  }

  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal" role="dialog" aria-modal="true" aria-labelledby="add-substance-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="add-substance-title">Add New Active Substance</h2>
          </div>
          <button className="ds-button ds-button--transparent" type="button" onClick={onClose} disabled={isDisabled}>
            <span className="ds-button__label">Cancel</span>
          </button>
        </header>
        <div className="ds-modal__body">
          <form className="ds-form" onSubmit={handleSubmit}>
            <label className="ds-field">
              <span className="ds-label is-required">
                <span className="ds-label__required" aria-hidden="true">
                  *
                </span>
                Substance Name
              </span>
              <input
                ref={inputRef}
                className={nameInputClassName}
                value={substanceName}
                onChange={(event) => {
                  setSubstanceName(event.target.value);
                  setServerError("");
                }}
                placeholder="e.g., Acetylsalicylic Acid"
                required
                aria-required="true"
                aria-invalid={hasNameError}
                disabled={isDisabled}
              />
              <ValidationMessage
                name={trimmedName}
                debouncedName={debouncedName}
                isFetching={validationQuery.isFetching}
                message={validationQuery.data?.message}
                isUnique={validationQuery.data?.isUnique}
              />
            </label>

            {withGuidelines ? (
              <>
                <ActiveSubstanceGuidelinesFields
                  disabled={isDisabled}
                  value={guidelines}
                  onChange={setGuidelines}
                />
                <button
                  className="ds-button ds-button--transparent"
                  type="button"
                  onClick={() => setWithGuidelines(false)}
                  disabled={isDisabled}
                >
                  <span className="ds-button__label">Remove Oral Guidelines</span>
                </button>
              </>
            ) : (
              <button
                className="ds-button ds-button--outline"
                type="button"
                onClick={() => setWithGuidelines(true)}
                disabled={isDisabled}
              >
                <span className="ds-button__label">Add Oral Guidelines</span>
              </button>
            )}

            {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}

            <div className="ds-inline-actions">
              <button className="ds-button ds-button--default" type="submit" disabled={!canSubmit}>
                <span className="ds-button__label">
                  {createMutation.isPending ? "Adding..." : "Add Substance"}
                </span>
              </button>
              <button className="ds-button ds-button--outline" type="button" onClick={onClose} disabled={isDisabled}>
                <span className="ds-button__label">Cancel</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

function AddGuidelinesModal({
  substance,
  onClose,
  onAdded,
}: {
  substance: ActiveSubstance;
  onClose: () => void;
  onAdded: () => void;
}) {
  const [guidelines, setGuidelines] = useState<OralMedicationIntakeGuidelines>(emptyGuidelines);
  const [serverError, setServerError] = useState("");

  const addMutation = useMutation({
    mutationFn: () => addOralGuidelines(substance.id, guidelines),
    onSuccess: () => onAdded(),
    onError: (error: unknown) => setServerError(getApiErrorMessage(error)),
  });

  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal" role="dialog" aria-modal="true" aria-labelledby="add-guidelines-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="add-guidelines-title">Oral Guidelines for Medication Intake and Relation to Meals</h2>
            <p>{substance.activeSubstanceName}</p>
          </div>
          <button className="ds-button ds-button--transparent" type="button" onClick={onClose} disabled={addMutation.isPending}>
            <span className="ds-button__label">Cancel</span>
          </button>
        </header>
        <div className="ds-modal__body">
          <form
            className="ds-form"
            onSubmit={(event) => {
              event.preventDefault();
              setServerError("");
              addMutation.mutate();
            }}
          >
            <ActiveSubstanceGuidelinesFields
              disabled={addMutation.isPending}
              value={guidelines}
              onChange={setGuidelines}
            />
            {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}
            <div className="ds-inline-actions">
              <button className="ds-button ds-button--default" type="submit" disabled={addMutation.isPending}>
                <span className="ds-button__label">{addMutation.isPending ? "Adding..." : "Add"}</span>
              </button>
              <button className="ds-button ds-button--outline" type="button" onClick={onClose} disabled={addMutation.isPending}>
                <span className="ds-button__label">Cancel</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

function ValidationMessage({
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

function LoadingCards({ count = 3 }: { count?: number }) {
  return (
    <div className="ds-results-list admin-results-list">
      {Array.from({ length: count }).map((_, index) => (
        <div className="ds-skeleton ds-skeleton-card" key={index} />
      ))}
    </div>
  );
}

function StatusMessage({ message, onClose }: { message: string; onClose: () => void }) {
  return (
    <div className="ds-snackbar ds-snackbar--success admin-page-message" role="status">
      <div className="ds-snackbar__content">
        <h3>Success</h3>
        <p>{message}</p>
      </div>
      <button className="ds-snackbar__close" type="button" onClick={onClose}>
        Close
      </button>
      <div className="ds-snackbar__progress" />
    </div>
  );
}

function formatDuration(duration: { hours: number; minutes: number } | null) {
  if (!duration) {
    return "None";
  }

  return `${duration.hours}h ${duration.minutes}m`;
}

function formatFoodIntakeType(value: string) {
  return value.replace(/([A-Z])/g, " $1").trim();
}

function getResultsText(total: number, searchName: string) {
  if (searchName && total === 0) {
    return `No active substances found matching '${searchName}'`;
  }

  if (searchName) {
    return `Found ${total} active substances matching '${searchName}'`;
  }

  return `Found ${total} active substances`;
}
