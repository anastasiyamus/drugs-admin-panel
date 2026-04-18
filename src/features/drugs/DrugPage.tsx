import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  getApiErrorMessage,
  getDrugs,
  type Drug,
  type DrugOrder,
  type DrugSort,
  type DrugTypeFilter,
} from "./drugApi";

const pageSize = 10;
const listQueryKey = "drugs";

type LocationState = {
  message?: string;
};

type DrugListResult = Awaited<ReturnType<typeof getDrugs>>;

function getDrugTypeFilter(value: string | null): DrugTypeFilter {
  if (value === "Prescription" || value === "Over the Counter" || value === "Hospital") {
    return value;
  }

  return "all";
}

function getDrugSort(value: string | null): DrugSort {
  if (value === "typeOfDrug" || value === "typeOfProduct") {
    return value;
  }

  return "commercialName";
}

type DrugPageProps = {
  hideHeader?: boolean;
};

export function DrugPage({ hideHeader = false }: DrugPageProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [searchName, setSearchName] = useState(searchParams.get("name") ?? "");
  const [typeOfDrug, setTypeOfDrug] = useState<DrugTypeFilter>(
    getDrugTypeFilter(searchParams.get("typeOfDrug")),
  );
  const [sort, setSort] = useState<DrugSort>(getDrugSort(searchParams.get("sort")));
  const [order, setOrder] = useState<DrugOrder>(
    searchParams.get("order") === "desc" ? "desc" : "asc",
  );
  const [notice, setNotice] = useState(
    (location.state as LocationState | null)?.message ?? "",
  );

  const currentSearch = searchParams.get("name") ?? "";
  const currentTypeOfDrug = getDrugTypeFilter(searchParams.get("typeOfDrug"));
  const currentSort = getDrugSort(searchParams.get("sort"));
  const currentOrder: DrugOrder = searchParams.get("order") === "desc" ? "desc" : "asc";
  const hasFilters =
    Boolean(searchName.trim()) ||
    typeOfDrug !== "all" ||
    sort !== "commercialName" ||
    order !== "asc";

  const drugsQuery = useInfiniteQuery({
    queryKey: [listQueryKey, currentSearch, currentTypeOfDrug, currentSort, currentOrder],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      getDrugs({
        name: currentSearch,
        typeOfDrug: currentTypeOfDrug,
        sort: currentSort,
        order: currentOrder,
        page: pageParam,
        pageSize,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: DrugListResult) => lastPage.nextPage,
  });

  const drugs = useMemo(
    () => drugsQuery.data?.pages.flatMap((page: DrugListResult) => page.items) ?? [],
    [drugsQuery.data],
  );
  const total = drugsQuery.data?.pages[0]?.total ?? 0;
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = drugsQuery;
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSearchName(searchParams.get("name") ?? "");
    setTypeOfDrug(getDrugTypeFilter(searchParams.get("typeOfDrug")));
    setSort(getDrugSort(searchParams.get("sort")));
    setOrder(searchParams.get("order") === "desc" ? "desc" : "asc");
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
    const nextParams = new URLSearchParams();
    const trimmedName = searchName.trim();
    setNotice("");

    if (trimmedName) {
      nextParams.set("name", trimmedName);
    }

    if (typeOfDrug !== "all") {
      nextParams.set("typeOfDrug", typeOfDrug);
    }

    if (sort !== "commercialName") {
      nextParams.set("sort", sort);
    }

    if (order !== "asc") {
      nextParams.set("order", order);
    }

    setSearchParams(nextParams);
  }

  function handleClearFilters() {
    setSearchName("");
    setTypeOfDrug("all");
    setSort("commercialName");
    setOrder("asc");
    setNotice("");
    setSearchParams({});
  }

  return (
    <section
      className="ds-page"
      aria-label={hideHeader ? "Human Drugs" : undefined}
      aria-labelledby={hideHeader ? undefined : "drugs-title"}
    >
      {notice ? <StatusMessage message={notice} onClose={() => setNotice("")} /> : null}

      <div className="ds-page__section">
        {!hideHeader ? (
          <header className="ds-page__header">
            <div>
              <h1 id="drugs-title">Drugs</h1>
            </div>
          </header>
        ) : null}

        <form className="ds-search-form admin-search-form" onSubmit={handleSearch}>
          <div className="ds-search-form__row admin-search-form__row--drug-filters">
            <label className="ds-field">
              <span className="ds-label">Product Name</span>
              <input
                className="ds-input"
                value={searchName}
                onChange={(event) => setSearchName(event.target.value)}
                placeholder="Search by name..."
              />
            </label>
            <label className="ds-field">
              <span className="ds-label">Type of Drug</span>
              <select
                className="ds-select"
                value={typeOfDrug}
                onChange={(event) => setTypeOfDrug(event.target.value as DrugTypeFilter)}
              >
                <option value="all">All</option>
                <option value="Prescription">Prescription</option>
                <option value="Over the Counter">Over the Counter</option>
                <option value="Hospital">Hospital</option>
              </select>
            </label>
            <label className="ds-field">
              <span className="ds-label">Sort</span>
              <select
                className="ds-select"
                value={sort}
                onChange={(event) => setSort(event.target.value as DrugSort)}
              >
                <option value="commercialName">Product Name</option>
                <option value="typeOfDrug">Type of Drug</option>
                <option value="typeOfProduct">Type of Product</option>
              </select>
            </label>
            <label className="ds-field">
              <span className="ds-label">Order</span>
              <select
                className="ds-select"
                value={order}
                onChange={(event) => setOrder(event.target.value as DrugOrder)}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </select>
            </label>
            <button className="ds-button ds-button--default" type="submit">
              <span className="ds-button__label">Search</span>
            </button>
            <button
              className="ds-button ds-button--outline"
              type="button"
              disabled={
                !hasFilters &&
                !currentSearch &&
                currentTypeOfDrug === "all" &&
                currentSort === "commercialName" &&
                currentOrder === "asc"
              }
              onClick={handleClearFilters}
            >
              <span className="ds-button__label">Clear Filters</span>
            </button>
          </div>
        </form>
      </div>

      <div className="ds-page__section">
        {drugs.length > 0 ? (
          <div className="ds-results-header">
            <p className="ds-results-header__text">
              {getResultsText(total, currentSearch, currentTypeOfDrug)}
            </p>
          </div>
        ) : null}

        {drugsQuery.isLoading ? <LoadingCards /> : null}

        {drugsQuery.isError ? (
          <div className="ds-state-box">
            <h2>Search Failed</h2>
            <p>{getApiErrorMessage(drugsQuery.error)}</p>
            <div className="ds-inline-actions admin-state-actions">
              <button
                className="ds-button ds-button--default"
                type="button"
                onClick={() => void drugsQuery.refetch()}
              >
                <span className="ds-button__label">Retry</span>
              </button>
              <button
                className="ds-button ds-button--outline"
                type="button"
                onClick={handleClearFilters}
              >
                <span className="ds-button__label">Clear Filters</span>
              </button>
            </div>
          </div>
        ) : null}

        {!drugsQuery.isLoading && !drugsQuery.isError && drugs.length === 0 ? (
          <div className="ds-state-box">
            <h2>No drugs found matching your criteria</h2>
          </div>
        ) : null}

        <div className="ds-results-list admin-results-list">
          {drugs.map((drug: Drug) => (
            <DrugCard key={drug.id} drug={drug} search={location.search} />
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
              {isFetchingNextPage ? "Loading more drugs..." : "Load more"}
            </span>
          </button>
        ) : null}

        {!hasNextPage && drugs.length > 0 ? (
          <p className="ds-field__hint admin-load-more">All drugs displayed</p>
        ) : null}
      </div>
    </section>
  );
}

function DrugCard({ drug, search }: { drug: Drug; search: string }) {
  return (
    <article className="ds-card admin-card-stack">
      <div className="admin-card-main">
        <div className="ds-card__content">
          <h2 className="ds-card__title">{drug.commercialName}</h2>
          <p className="ds-card__meta">{drug.typeOfDrug}</p>
          <p className="ds-card__meta">{drug.typeOfProduct}</p>
          <p className="ds-card__meta">Active substances: {drug.activeSubstances.join(", ")}</p>
        </div>
        <div className="ds-inline-actions">
          <Link className="ds-button ds-button--outline" to={`/drug/${drug.id}/update${search}`} state={{ drug }}>
            <span className="ds-button__label">Update</span>
          </Link>
        </div>
      </div>

      <details className="ds-accordion admin-card-accordion">
        <summary>View drug forms</summary>
        <div className="ds-card__content">
          {drug.drugForms.length > 0 ? (
            <ul className="ds-card__meta admin-drug-form-list">
              {drug.drugForms.map((form, index) => {
                const formId = drug.drugFormIds?.[index] ?? String(index);

                return (
                <li key={`${form}-${formId}`} className="admin-drug-form-list__item">
                  <span>{form}</span>
                  <Link
                    className="ds-button ds-button--outline"
                    to={`/drug/${drug.id}/forms/${formId}/update${search}`}
                    state={{ drug, formIndex: formId, formName: form }}
                  >
                    <span className="ds-button__label">Update</span>
                  </Link>
                </li>
              );
              })}
            </ul>
          ) : (
            <p className="ds-card__meta">No drug forms added</p>
          )}
        </div>
      </details>
    </article>
  );
}

function LoadingCards({ count = 4 }: { count?: number }) {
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

function getResultsText(
  total: number,
  searchName: string,
  typeOfDrug: DrugTypeFilter,
) {
  const filterText = typeOfDrug === "all" ? "" : ` in ${typeOfDrug}`;

  if (searchName) {
    return `Found ${total} drugs${filterText} matching '${searchName}'`;
  }

  return `Found ${total} drugs${filterText}`;
}
