import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useDebouncedValue } from "../pharmaceuticalForms/useDebouncedValue";
import {
  createRoute,
  getApiErrorMessage,
  getRoutes,
  validateRouteName,
  type RouteOfAdministration,
} from "./routeOfAdministrationApi";

const pageSize = 10;
const listQueryKey = "routesOfAdministration";

type LocationState = {
  message?: string;
};

type RouteListResult = Awaited<ReturnType<typeof getRoutes>>;

type RouteOfAdministrationPageProps = {
  hideHeader?: boolean;
};

export function RouteOfAdministrationPage({ hideHeader = false }: RouteOfAdministrationPageProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [searchName, setSearchName] = useState(searchParams.get("name") ?? "");
  const [notice, setNotice] = useState(
    (location.state as LocationState | null)?.message ?? "",
  );
  const isAddOpen = searchParams.get("add") === "true";
  const currentSearch = searchParams.get("name") ?? "";

  const routesQuery = useInfiniteQuery({
    queryKey: [listQueryKey, currentSearch],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      getRoutes({
        name: currentSearch,
        page: pageParam,
        pageSize,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: RouteListResult) => lastPage.nextPage,
  });

  const routes = useMemo(
    () => routesQuery.data?.pages.flatMap((page: RouteListResult) => page.items) ?? [],
    [routesQuery.data],
  );
  const total = routesQuery.data?.pages[0]?.total ?? 0;
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = routesQuery;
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

  function handleAdded() {
    setNotice("Route of Administration added successfully");
    closeAddModal();
    void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
  }

  return (
    <>
      <section
        className="ds-page"
        aria-label={hideHeader ? "Routes of Administration" : undefined}
        aria-labelledby={hideHeader ? undefined : "route-page-title"}
      >
        {notice ? <StatusMessage message={notice} onClose={() => setNotice("")} /> : null}

        <div className="ds-page__section">
          <header className="ds-page__header">
            {!hideHeader ? (
              <div>
                <h1 id="route-page-title">Routes of Administration</h1>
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
                <span className="ds-label">Route of Administration Name</span>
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
          {routes.length > 0 ? (
            <div className="ds-results-header">
              <p className="ds-results-header__text">{getResultsText(total, currentSearch)}</p>
            </div>
          ) : null}

          {routesQuery.isLoading ? <LoadingCards /> : null}

          {routesQuery.isError ? (
            <div className="ds-state-box">
              <h2>Could not load routes of administration</h2>
              <p>{getApiErrorMessage(routesQuery.error)}</p>
            </div>
          ) : null}

          {!routesQuery.isLoading && !routesQuery.isError && routes.length === 0 ? (
            <div className="ds-state-box">
              <h2>No routes of administration found</h2>
              <p>
                {currentSearch
                  ? `No routes of administration found matching '${currentSearch}'`
                  : "No routes of administration found"}
              </p>
            </div>
          ) : null}

          <div className="ds-results-list admin-results-list">
            {routes.map((route: RouteOfAdministration) => (
              <RouteCard key={route.id} route={route} search={location.search} />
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
                {isFetchingNextPage ? "Loading more routes..." : "Load more"}
              </span>
            </button>
          ) : null}
        </div>
      </section>

      {isAddOpen ? <AddRouteModal onClose={closeAddModal} onAdded={handleAdded} /> : null}
    </>
  );
}

function RouteCard({ route, search }: { route: RouteOfAdministration; search: string }) {
  const searchParams = new URLSearchParams(search);
  searchParams.delete("add");
  const searchSuffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return (
    <article className="ds-card">
      <div className="ds-card__content">
        <h2 className="ds-card__title">{route.routeOfAdministrationName}</h2>
        {route.isOralIntake ? <p className="ds-card__meta">Oral Intake</p> : null}
      </div>
      <Link
        className="ds-button ds-button--outline"
        to={`/route-of-administration/${route.id}/update${searchSuffix}`}
      >
        <span className="ds-button__label">Update</span>
      </Link>
    </article>
  );
}

function AddRouteModal({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: () => void;
}) {
  const [routeName, setRouteName] = useState("");
  const [isOralIntake, setIsOralIntake] = useState(false);
  const [serverError, setServerError] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const trimmedName = routeName.trim();
  const debouncedName = useDebouncedValue(trimmedName, 2000);

  const validationQuery = useQuery({
    queryKey: [listQueryKey, "validate", debouncedName],
    queryFn: () => validateRouteName(debouncedName),
    enabled: debouncedName.length > 0,
    staleTime: 5000,
  });

  const createMutation = useMutation({
    mutationFn: createRoute,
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
      routeOfAdministrationName: trimmedName,
      isOralIntake,
    });
  }

  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal" role="dialog" aria-modal="true" aria-labelledby="add-route-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="add-route-title">Add New Route of Administration</h2>
          </div>
          <button
            className="ds-button ds-button--transparent"
            type="button"
            onClick={onClose}
            disabled={isDisabled}
          >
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
                Route of Administration Name
              </span>
              <input
                ref={inputRef}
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
              <ValidationMessage
                name={trimmedName}
                debouncedName={debouncedName}
                isFetching={validationQuery.isFetching}
                message={validationQuery.data?.message}
                isUnique={validationQuery.data?.isUnique}
              />
            </label>
            <CheckboxField
              checked={isOralIntake}
              disabled={isDisabled}
              onChange={setIsOralIntake}
            />
            {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}
            <div className="ds-inline-actions">
              <button className="ds-button ds-button--default" type="submit" disabled={!canSubmit}>
                <span className="ds-button__label">
                  {createMutation.isPending ? "Adding..." : "Add"}
                </span>
              </button>
              <button
                className="ds-button ds-button--outline"
                type="button"
                onClick={onClose}
                disabled={isDisabled}
              >
                <span className="ds-button__label">Cancel</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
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

function getResultsText(total: number, searchName: string) {
  if (searchName && total === 0) {
    return `No routes of administration found matching '${searchName}'`;
  }

  if (searchName) {
    return `Found ${total} routes of administration matching '${searchName}'`;
  }

  return `Found ${total} routes of administration`;
}
