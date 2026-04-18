import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  createPharmaceuticalForm,
  getApiErrorMessage,
  getPharmaceuticalForms,
  validatePharmaceuticalFormName,
  type PharmaceuticalForm,
} from "./pharmaceuticalFormApi";
import { useDebouncedValue } from "./useDebouncedValue";

const pageSize = 6;
const listQueryKey = "pharmaceuticalForms";

type LocationState = {
  message?: string;
};

type PharmaceuticalFormListResult = Awaited<ReturnType<typeof getPharmaceuticalForms>>;

type PharmaceuticalFormPageProps = {
  hideHeader?: boolean;
};

export function PharmaceuticalFormPage({ hideHeader = false }: PharmaceuticalFormPageProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [searchName, setSearchName] = useState(searchParams.get("name") ?? "");
  const [notice, setNotice] = useState(
    (location.state as LocationState | null)?.message ?? "",
  );
  const queryClient = useQueryClient();
  const isAddOpen = searchParams.get("add") === "true";
  const currentSearch = searchParams.get("name") ?? "";

  const formsQuery = useInfiniteQuery({
    queryKey: [listQueryKey, currentSearch],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      getPharmaceuticalForms({
        name: currentSearch,
        page: pageParam,
        pageSize,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: PharmaceuticalFormListResult) => lastPage.nextPage,
  });

  const forms = useMemo(
    () => formsQuery.data?.pages.flatMap((page: PharmaceuticalFormListResult) => page.items) ?? [],
    [formsQuery.data],
  );
  const total = formsQuery.data?.pages[0]?.total ?? 0;
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = formsQuery;

  useEffect(() => {
    setSearchName(searchParams.get("name") ?? "");
  }, [searchParams]);

  const sentinelRef = useRef<HTMLDivElement | null>(null);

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
    setNotice("Pharmaceutical Form added successfully");
    closeAddModal();
    void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
  }

  return (
    <>
      <section
        className="ds-page"
        aria-label={hideHeader ? "Pharmaceutical Forms" : undefined}
        aria-labelledby={hideHeader ? undefined : "page-title"}
      >
        {notice ? <StatusMessage message={notice} onClose={() => setNotice("")} /> : null}

        <div className="ds-page__section">
          <header className="ds-page__header">
            {!hideHeader ? (
              <div>
                <h1 id="page-title">Pharmaceutical Form</h1>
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
                <span className="ds-label">Pharmaceutical Form Name</span>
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
          {forms.length > 0 ? (
            <div className="ds-results-header">
              <p className="ds-results-header__text">{getResultsText(total, currentSearch)}</p>
            </div>
          ) : null}

          {formsQuery.isLoading ? <LoadingCards /> : null}

          {formsQuery.isError ? (
            <div className="ds-state-box">
              <h2>Could not load Pharmaceutical Form</h2>
              <p>{getApiErrorMessage(formsQuery.error)}</p>
            </div>
          ) : null}

          {!formsQuery.isLoading && !formsQuery.isError && forms.length === 0 ? (
            <div className="ds-state-box">
              <h2>No Pharmaceutical Form found</h2>
              <p>
                {currentSearch
                  ? `No Pharmaceutical Form found matching '${currentSearch}'`
                  : "No Pharmaceutical Form records are available yet."}
              </p>
            </div>
          ) : null}

          <div className="ds-results-list admin-results-list">
            {forms.map((form: PharmaceuticalForm) => (
              <PharmaceuticalFormCard key={form.id} form={form} search={location.search} />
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
                {isFetchingNextPage ? "Loading more forms..." : "Load more"}
              </span>
            </button>
          ) : null}
        </div>
      </section>

      {isAddOpen ? <AddPharmaceuticalFormModal onClose={closeAddModal} onAdded={handleAdded} /> : null}
    </>
  );
}

function PharmaceuticalFormCard({ form, search }: { form: PharmaceuticalForm; search: string }) {
  const searchParams = new URLSearchParams(search);
  searchParams.delete("add");
  const searchSuffix = searchParams.toString() ? `?${searchParams.toString()}` : "";

  return (
    <article className="ds-card">
      <div className="ds-card__content">
        <h2 className="ds-card__title">{form.formulationName}</h2>
      </div>
      <Link
        className="ds-button ds-button--outline"
        to={`/pharmaceutical-form/${form.id}/update${searchSuffix}`}
      >
        <span className="ds-button__label">Update</span>
      </Link>
    </article>
  );
}

function AddPharmaceuticalFormModal({
  onClose,
  onAdded,
}: {
  onClose: () => void;
  onAdded: () => void;
}) {
  const [formulationName, setFormulationName] = useState("");
  const [serverError, setServerError] = useState("");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const trimmedName = formulationName.trim();
  const debouncedName = useDebouncedValue(trimmedName, 2000);

  const validationQuery = useQuery({
    queryKey: [listQueryKey, "validate", debouncedName],
    queryFn: () => validatePharmaceuticalFormName(debouncedName),
    enabled: debouncedName.length > 0,
    staleTime: 5000,
  });

  const createMutation = useMutation({
    mutationFn: createPharmaceuticalForm,
    onSuccess: () => {
      onAdded();
    },
    onError: (error: unknown) => setServerError(getApiErrorMessage(error)),
  });

  const canSubmit =
    trimmedName.length > 0 &&
    debouncedName === trimmedName &&
    validationQuery.data?.isUnique === true &&
    !createMutation.isPending;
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

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError("");

    if (!canSubmit) {
      return;
    }

    createMutation.mutate({ formulationName: trimmedName });
  }

  const isDisabled = createMutation.isPending;

  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal" role="dialog" aria-modal="true" aria-labelledby="add-form-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="add-form-title">Add New Pharmaceutical Form</h2>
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
                Pharmaceutical Form Name
              </span>
              <input
                ref={inputRef}
                className={nameInputClassName}
                value={formulationName}
                onChange={(event) => {
                  setFormulationName(event.target.value);
                  setServerError("");
                }}
                placeholder="e.g., oral"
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
            {serverError ? <p className="ds-field__hint is-error">{serverError}</p> : null}
            <div className="ds-inline-actions">
              <button className="ds-button ds-button--default" type="submit" disabled={!canSubmit}>
                <span className="ds-button__label">
                  {createMutation.isPending ? "Adding..." : "Add Pharmaceutical Form"}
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
    return `No Pharmaceutical Form found matching '${searchName}'`;
  }

  if (searchName) {
    return `Found ${total} Pharmaceutical Form matching '${searchName}'`;
  }

  return `Found ${total} Pharmaceutical Form`;
}
