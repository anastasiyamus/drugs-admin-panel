import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  getApiErrorMessage,
  getVetDrugs,
  type VetDrug,
  type VetDrugOrder,
} from "./vetDrugApi";

const pageSize = 10;
const listQueryKey = "vetDrugs";

type LocationState = {
  message?: string;
};

type VetDrugListResult = Awaited<ReturnType<typeof getVetDrugs>>;

type VetDrugPageProps = {
  hideHeader?: boolean;
};

export function VetDrugPage({ hideHeader = false }: VetDrugPageProps = {}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const [searchName, setSearchName] = useState(searchParams.get("name") ?? "");
  const [order, setOrder] = useState<VetDrugOrder>(
    searchParams.get("order") === "desc" ? "desc" : "asc",
  );
  const [notice, setNotice] = useState(
    (location.state as LocationState | null)?.message ?? "",
  );
  const currentSearch = searchParams.get("name") ?? "";
  const currentOrder: VetDrugOrder = searchParams.get("order") === "desc" ? "desc" : "asc";
  const hasFilters = Boolean(searchName.trim()) || order !== "asc";

  const drugsQuery = useInfiniteQuery({
    queryKey: [listQueryKey, currentSearch, currentOrder],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      getVetDrugs({
        name: currentSearch,
        order: currentOrder,
        page: pageParam,
        pageSize,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: VetDrugListResult) => lastPage.nextPage,
  });

  const drugs = useMemo(
    () => drugsQuery.data?.pages.flatMap((page: VetDrugListResult) => page.items) ?? [],
    [drugsQuery.data],
  );
  const total = drugsQuery.data?.pages[0]?.total ?? 0;
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = drugsQuery;
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSearchName(searchParams.get("name") ?? "");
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

    if (order !== "asc") {
      nextParams.set("order", order);
    }

    setSearchParams(nextParams);
  }

  function handleClearFilters() {
    setSearchName("");
    setOrder("asc");
    setNotice("");
    setSearchParams({});
  }

  return (
    <section
      className="ds-page"
      aria-label={hideHeader ? "Veterinary Drugs" : undefined}
      aria-labelledby={hideHeader ? undefined : "vet-drugs-title"}
    >
      {notice ? <StatusMessage message={notice} onClose={() => setNotice("")} /> : null}

      <div className="ds-page__section">
        {!hideHeader ? (
          <header className="ds-page__header">
            <div>
              <h1 id="vet-drugs-title">Vet Drugs</h1>
            </div>
          </header>
        ) : null}

        <form className="ds-search-form admin-search-form" onSubmit={handleSearch}>
          <div className="ds-search-form__row admin-search-form__row--with-select">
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
              <span className="ds-label">Order</span>
              <select
                className="ds-select"
                value={order}
                onChange={(event) => setOrder(event.target.value as VetDrugOrder)}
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
              disabled={!hasFilters && !currentSearch && currentOrder === "asc"}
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
            <p className="ds-results-header__text">{getResultsText(total, currentSearch)}</p>
          </div>
        ) : null}

        {drugsQuery.isLoading ? <LoadingCards /> : null}

        {drugsQuery.isError ? (
          <div className="ds-state-box">
            <h2>Search Failed</h2>
            <p>Unable to load drugs. Please try again.</p>
            <div className="ds-inline-actions admin-state-actions">
              <button className="ds-button ds-button--default" type="button" onClick={() => void drugsQuery.refetch()}>
                <span className="ds-button__label">Retry</span>
              </button>
              <button className="ds-button ds-button--outline" type="button" onClick={handleClearFilters}>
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
          {drugs.map((drug: VetDrug) => (
            <VetDrugCard key={drug.productIdentifier} drug={drug} search={location.search} />
          ))}
        </div>

        <div ref={sentinelRef} className="admin-scroll-sentinel" aria-hidden="true" />

        {isFetchingNextPage ? <p className="ds-field__hint admin-load-more">Loading more drugs...</p> : null}

        {!hasNextPage && drugs.length > 0 ? (
          <p className="ds-field__hint admin-load-more">All drugs displayed</p>
        ) : null}
      </div>
    </section>
  );
}

function VetDrugCard({ drug, search }: { drug: VetDrug; search: string }) {
  return (
    <article className="ds-card">
      <div className="ds-card__content">
        <p className="ds-card__meta">#{drug.productIdentifier}</p>
        <h2 className="ds-card__title">{drug.commercialName}</h2>
        <p className="ds-card__meta">{drug.typeOfProduct}</p>
      </div>
      <Link
        className="ds-button ds-button--outline"
        to={`/vet-drug/${drug.id}/update${search}`}
        state={{ drug }}
      >
        <span className="ds-button__label">Update</span>
      </Link>
    </article>
  );
}

function LoadingCards() {
  return (
    <div className="ds-results-list admin-results-list">
      {Array.from({ length: 4 }).map((_, index) => (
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
  if (searchName) {
    return `Found ${total} drugs matching '${searchName}'`;
  }

  return `Found ${total} drugs`;
}
