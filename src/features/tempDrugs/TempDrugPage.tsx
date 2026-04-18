import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { DrugReviewPanel } from "./DrugReviewPage";
import {
  getApiErrorMessage,
  getTempDrugs,
  type TempDrug,
  type TempDrugStatus,
  type TempDrugTypeOfProduct,
} from "./tempDrugApi";

const pageSize = 10;
const listQueryKey = "tempDrugs";
const allTypeFilters: TempDrugTypeOfProduct[] = ["Ludzki", "Weterynaryjny"];
const allStatusFilters: TempDrugStatus[] = [
  "Pending Review",
  "Review Later",
  "Reviewed & Resolved",
  "Reviewed & Added",
];

type TempDrugListResult = Awaited<ReturnType<typeof getTempDrugs>>;

type TempDrugFilters = {
  commercialName: string;
  typeOfProducts: TempDrugTypeOfProduct[];
  statuses: TempDrugStatus[];
};

const defaultFilters: TempDrugFilters = {
  commercialName: "",
  typeOfProducts: ["Ludzki"],
  statuses: allStatusFilters,
};

function getFiltersFromSearchParams(searchParams: URLSearchParams): TempDrugFilters {
  return {
    commercialName: searchParams.get("name") ?? defaultFilters.commercialName,
    typeOfProducts: getTypeFilters(searchParams.get("types")),
    statuses: getStatusFilters(searchParams.get("statuses")),
  };
}

function getTypeFilters(value: string | null): TempDrugTypeOfProduct[] {
  if (value === null) {
    return defaultFilters.typeOfProducts;
  }

  return value
    .split(",")
    .filter((item): item is TempDrugTypeOfProduct =>
      allTypeFilters.includes(item as TempDrugTypeOfProduct),
    );
}

function getStatusFilters(value: string | null): TempDrugStatus[] {
  if (value === null) {
    return defaultFilters.statuses;
  }

  return value
    .split(",")
    .filter((item): item is TempDrugStatus =>
      allStatusFilters.includes(item as TempDrugStatus),
    );
}

function createFilterSearchParams(filters: TempDrugFilters) {
  const nextParams = new URLSearchParams();

  if (filters.commercialName) {
    nextParams.set("name", filters.commercialName);
  }

  if (!areArraysEqual(filters.typeOfProducts, defaultFilters.typeOfProducts)) {
    nextParams.set("types", filters.typeOfProducts.join(","));
  }

  if (!areArraysEqual(filters.statuses, defaultFilters.statuses)) {
    nextParams.set("statuses", filters.statuses.join(","));
  }

  return nextParams;
}

function areArraysEqual(first: string[], second: string[]) {
  return first.length === second.length && first.every((item, index) => item === second[index]);
}

export function TempDrugPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialFilters = useMemo(() => getFiltersFromSearchParams(searchParams), [searchParams]);
  const [commercialName, setCommercialName] = useState(initialFilters.commercialName);
  const [typeOfProducts, setTypeOfProducts] = useState<TempDrugTypeOfProduct[]>(
    initialFilters.typeOfProducts,
  );
  const [statuses, setStatuses] = useState<TempDrugStatus[]>(initialFilters.statuses);
  const [appliedFilters, setAppliedFilters] = useState<TempDrugFilters>(initialFilters);
  const [resolvedDrug, setResolvedDrug] = useState<TempDrug | null>(null);
  const [addedDrug, setAddedDrug] = useState<TempDrug | null>(null);
  const [selectedDrug, setSelectedDrug] = useState<TempDrug | undefined>();
  const [reviewUpdates, setReviewUpdates] = useState<Record<number, TempDrug>>({});

  const tempDrugsQuery = useInfiniteQuery({
    queryKey: [
      listQueryKey,
      appliedFilters.commercialName,
      appliedFilters.typeOfProducts,
      appliedFilters.statuses,
    ],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      getTempDrugs({
        commercialName: appliedFilters.commercialName,
        typeOfProducts: appliedFilters.typeOfProducts,
        statuses: appliedFilters.statuses,
        page: pageParam,
        pageSize,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: TempDrugListResult) => lastPage.nextPage,
  });

  const tempDrugs = useMemo(
    () => tempDrugsQuery.data?.pages.flatMap((page: TempDrugListResult) => page.items) ?? [],
    [tempDrugsQuery.data],
  );
  const visibleTempDrugs = useMemo(
    () =>
      tempDrugs.map((tempDrug) => reviewUpdates[tempDrug.productIdentifier] ?? tempDrug),
    [tempDrugs, reviewUpdates],
  );
  const total = tempDrugsQuery.data?.pages[0]?.total ?? 0;
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = tempDrugsQuery;
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const nextFilters = getFiltersFromSearchParams(searchParams);

    setCommercialName(nextFilters.commercialName);
    setTypeOfProducts(nextFilters.typeOfProducts);
    setStatuses(nextFilters.statuses);
    setAppliedFilters(nextFilters);
  }, [searchParams]);

  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!sentinel || !hasNextPage) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isFetchingNextPage) {
          void fetchNextPage();
        }
      },
      { rootMargin: "160px" },
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextFilters = {
      commercialName: commercialName.trim(),
      typeOfProducts,
      statuses,
    };

    setAppliedFilters(nextFilters);
    setSearchParams(createFilterSearchParams(nextFilters));
  }

  function handleClearFilters() {
    setCommercialName(defaultFilters.commercialName);
    setTypeOfProducts(defaultFilters.typeOfProducts);
    setStatuses(defaultFilters.statuses);
    setAppliedFilters(defaultFilters);
    setSearchParams(createFilterSearchParams(defaultFilters));
  }

  function toggleTypeFilter(typeOfProduct: TempDrugTypeOfProduct) {
    setTypeOfProducts((currentTypes) =>
      currentTypes.includes(typeOfProduct)
        ? currentTypes.filter((currentType) => currentType !== typeOfProduct)
        : [...currentTypes, typeOfProduct],
    );
  }

  function toggleStatusFilter(status: TempDrugStatus) {
    setStatuses((currentStatuses) =>
      currentStatuses.includes(status)
        ? currentStatuses.filter((currentStatus) => currentStatus !== status)
        : [...currentStatuses, status],
    );
  }

  function handleReview(tempDrug: TempDrug) {
    if (tempDrug.status === "Pending Review" || tempDrug.status === "Review Later") {
      setSelectedDrug(tempDrug);
      return;
    }

    if (tempDrug.status === "Reviewed & Resolved") {
      setResolvedDrug(tempDrug);
      return;
    }

    setAddedDrug(tempDrug);
  }

  function handleTempDrugUpdated(updatedTempDrug: TempDrug) {
    setReviewUpdates((currentUpdates) => ({
      ...currentUpdates,
      [updatedTempDrug.productIdentifier]: updatedTempDrug,
    }));
  }

  return (
    <>
      <section className="ds-page" aria-labelledby="temp-drugs-title">
        <div className="ds-page__section">
          <header className="ds-page__header">
            <div>
              <h1 id="temp-drugs-title">Temporary Drugs</h1>
            </div>
          </header>

          <form className="ds-search-form admin-search-form" onSubmit={handleSearch}>
            <div className="ds-search-form__row admin-temp-drug-search-row">
              <label className="ds-field">
                <span className="ds-label">Commercial Name</span>
                <input
                  className="ds-input"
                  value={commercialName}
                  onChange={(event) => setCommercialName(event.target.value)}
                  placeholder="Search by commercial name..."
                />
              </label>
              <button className="ds-button ds-button--default" type="submit">
                <span className="ds-button__label">Search</span>
              </button>
              <button className="ds-button ds-button--outline" type="button" onClick={handleClearFilters}>
                <span className="ds-button__label">Clear Filters</span>
              </button>
            </div>

            <div className="admin-filter-grid">
              <div className="ds-field">
                <span className="ds-label">Type of Product</span>
                <div className="admin-checkbox-list">
                  {allTypeFilters.map((typeOfProduct) => (
                    <CheckboxField
                      key={typeOfProduct}
                      checked={typeOfProducts.includes(typeOfProduct)}
                      label={typeOfProduct}
                      onChange={() => toggleTypeFilter(typeOfProduct)}
                    />
                  ))}
                </div>
              </div>

              <div className="ds-field">
                <span className="ds-label">Status</span>
                <div className="admin-checkbox-list">
                  {allStatusFilters.map((status) => (
                    <CheckboxField
                      key={status}
                      checked={statuses.includes(status)}
                      label={formatTempDrugStatus(status)}
                      onChange={() => toggleStatusFilter(status)}
                    />
                  ))}
                </div>
              </div>
            </div>
          </form>
        </div>

        <div className="admin-review-layout">
          <div className="ds-page__section admin-review-list">
            {visibleTempDrugs.length > 0 ? (
              <div className="ds-results-header">
                <p className="ds-results-header__text">{getResultsText(total, appliedFilters)}</p>
              </div>
            ) : null}

            {tempDrugsQuery.isLoading ? (
              <>
                <div className="ds-state-box">
                  <h2>Loading temporary drugs...</h2>
                  <p>Preparing records for review.</p>
                </div>
                <LoadingCards />
              </>
            ) : null}

            {tempDrugsQuery.isError ? (
              <div className="ds-state-box">
                <h2>Could not load temporary drugs</h2>
                <p>Unable to load temporary drugs. Please try again.</p>
                <p>{getApiErrorMessage(tempDrugsQuery.error)}</p>
                <div className="ds-inline-actions admin-state-actions">
                  <button
                    className="ds-button ds-button--default"
                    type="button"
                    onClick={() => void tempDrugsQuery.refetch()}
                  >
                    <span className="ds-button__label">Retry</span>
                  </button>
                  <button className="ds-button ds-button--outline" type="button" onClick={handleClearFilters}>
                    <span className="ds-button__label">Clear Filters</span>
                  </button>
                </div>
              </div>
            ) : null}

            {!tempDrugsQuery.isLoading && !tempDrugsQuery.isError && visibleTempDrugs.length === 0 ? (
              <div className="ds-state-box">
                <h2>No drugs for review found</h2>
                <p>Try adjusting your filters or import new data.</p>
              </div>
            ) : null}

            <div className="ds-results-list admin-results-list">
              {visibleTempDrugs.map((tempDrug: TempDrug) => (
                <TempDrugCard
                  key={tempDrug.productIdentifier}
                  tempDrug={tempDrug}
                  isSelected={selectedDrug?.productIdentifier === tempDrug.productIdentifier}
                  onReview={() => handleReview(tempDrug)}
                />
              ))}
            </div>

            <div ref={sentinelRef} className="admin-scroll-sentinel" aria-hidden="true" />

            {isFetchingNextPage ? (
              <p className="ds-field__hint admin-load-more">Loading more drugs...</p>
            ) : null}

            {!hasNextPage && visibleTempDrugs.length > 0 ? (
              <p className="ds-field__hint admin-load-more">All drugs displayed</p>
            ) : null}
          </div>

          <div className="admin-review-content">
            <DrugReviewPanel
              selectedDrug={selectedDrug}
              onClearSelection={() => setSelectedDrug(undefined)}
              onTempDrugUpdated={handleTempDrugUpdated}
            />
          </div>
        </div>
      </section>

      {resolvedDrug ? (
        <ResolvedDrugModal
          tempDrug={resolvedDrug}
          onCancel={() => setResolvedDrug(null)}
          onReviewAnyway={() => {
            setSelectedDrug(resolvedDrug);
            setResolvedDrug(null);
          }}
        />
      ) : null}

      {addedDrug ? <AddedDrugModal tempDrug={addedDrug} onClose={() => setAddedDrug(null)} /> : null}
    </>
  );
}

function TempDrugCard({
  tempDrug,
  isSelected,
  onReview,
}: {
  tempDrug: TempDrug;
  isSelected: boolean;
  onReview: () => void;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <article className={isSelected ? "ds-card admin-card-stack is-selected" : "ds-card admin-card-stack"}>
      <div className="admin-card-main">
        <div className="ds-card__content">
          <p className="ds-card__meta">#{tempDrug.productIdentifier}</p>
          <h2 className="ds-card__title">{tempDrug.commercialName}</h2>
          <p className="ds-card__meta">Active substance: {tempDrug.activeSubstance}</p>
          <p className="ds-card__meta">Status: {formatTempDrugStatus(tempDrug.status)}</p>
        </div>
        <div className="ds-inline-actions">
          <button
            className="ds-button ds-button--outline"
            type="button"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((currentValue) => !currentValue)}
          >
            <span className="ds-button__label">
              {isExpanded ? "Hide details" : "Show details"}
            </span>
          </button>
          <button className="ds-button ds-button--outline" type="button" onClick={onReview}>
            <span className="ds-button__label">Review</span>
          </button>
        </div>
      </div>

      {isExpanded ? <TempDrugDetails tempDrug={tempDrug} /> : null}
    </article>
  );
}

function ResolvedDrugModal({
  tempDrug,
  onCancel,
  onReviewAnyway,
}: {
  tempDrug: TempDrug;
  onCancel: () => void;
  onReviewAnyway: () => void;
}) {
  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="resolved-drug-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="resolved-drug-title">Drug Already Resolved</h2>
            <p>{tempDrug.commercialName}</p>
          </div>
        </header>
        <div className="ds-modal__body">
          <p className="ds-card__meta">
            This temporary drug has been marked as resolved without adding to database.
          </p>
          <div className="ds-inline-actions admin-state-actions">
            <button className="ds-button ds-button--default" type="button" onClick={onReviewAnyway}>
              <span className="ds-button__label">Review Anyway</span>
            </button>
            <button className="ds-button ds-button--outline" type="button" onClick={onCancel}>
              <span className="ds-button__label">Cancel</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function AddedDrugModal({ tempDrug, onClose }: { tempDrug: TempDrug; onClose: () => void }) {
  const linkedId = tempDrug.linkedDrugFormId ?? tempDrug.linkedDrugVetId;
  const linkedLabel = tempDrug.linkedDrugFormId ? "Linked Drug Form ID" : "Linked Vet Drug ID";

  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="added-drug-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="added-drug-title">Drug Already Added</h2>
            <p>{tempDrug.commercialName}</p>
          </div>
        </header>
        <div className="ds-modal__body">
          <p className="ds-card__meta">
            This temporary drug has been approved and added to the database.
          </p>
          <p className="ds-card__meta">
            {linkedId ? `${linkedLabel}: ${linkedId}` : "No linked drug id available"}
          </p>
          <div className="ds-inline-actions admin-state-actions">
            <button className="ds-button ds-button--default" type="button" onClick={onClose}>
              <span className="ds-button__label">Close</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function TempDrugDetails({ tempDrug }: { tempDrug: TempDrug }) {
  return (
    <div className="ds-accordion admin-card-accordion admin-temp-drug-details">
      <dl className="ds-guidelines-dl admin-guidelines-summary">
        <dt>Type of Product</dt>
        <dd>{tempDrug.typeOfProduct}</dd>
        <dt>Route</dt>
        <dd>{tempDrug.routeOfAdministration || "None"}</dd>
        <dt>Formulation</dt>
        <dd>{tempDrug.pharmaceuticalFormulation || "None"}</dd>
        <dt>ATC Code</dt>
        <dd>{tempDrug.atcCode || "None"}</dd>
        <dt>Dosage</dt>
        <dd>{tempDrug.dosage || "None"}</dd>
        <dt>Leaflet</dt>
        <dd>{tempDrug.leaflet ? <ExternalLink href={tempDrug.leaflet} label="Open leaflet" /> : "None"}</dd>
        <dt>Educational Materials</dt>
        <dd>
          {tempDrug.educationalMaterials ? (
            <ExternalLink href={tempDrug.educationalMaterials} label="Open materials" />
          ) : (
            "None"
          )}
        </dd>
        <dt>Linked Drug Form ID</dt>
        <dd>{tempDrug.linkedDrugFormId ?? "None"}</dd>
        <dt>Linked Vet Drug ID</dt>
        <dd>{tempDrug.linkedDrugVetId ?? "None"}</dd>
        <dt>Status</dt>
        <dd>{formatTempDrugStatus(tempDrug.status)}</dd>
      </dl>
    </div>
  );
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {label}
    </a>
  );
}

function CheckboxField({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: () => void;
}) {
  return (
    <label className="ds-checkbox-option">
      <input
        className="ds-checkbox-option__input"
        type="checkbox"
        checked={checked}
        onChange={onChange}
      />
      <span className="ds-checkbox-option__indicator" aria-hidden="true" />
      <span className="ds-checkbox-option__label">{label}</span>
    </label>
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

function getResultsText(total: number, filters: TempDrugFilters) {
  if (filters.commercialName) {
    return `Found ${total} temporary drugs matching '${filters.commercialName}'`;
  }

  return `Found ${total} temporary drugs`;
}

function formatTempDrugStatus(status: TempDrugStatus) {
  if (status === "Reviewed & Resolved") {
    return "Reviewed and Resolved";
  }

  if (status === "Reviewed & Added") {
    return "Reviewed and Added";
  }

  return status;
}
