import { FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import { deleteFood, getApiErrorMessage, getFoods, type Food } from "./foodApi";
import { useDebouncedValue } from "../pharmaceuticalForms/useDebouncedValue";

const pageSize = 10;
const listQueryKey = "foods";

type FoodListResult = Awaited<ReturnType<typeof getFoods>>;

type LocationState = {
  message?: string;
};

export function FoodPage() {
  const location = useLocation();
  const [foodName, setFoodName] = useState("");
  const [appliedName, setAppliedName] = useState("");
  const [notice, setNotice] = useState((location.state as LocationState | null)?.message ?? "");
  const [foodToDelete, setFoodToDelete] = useState<Food | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const debouncedName = useDebouncedValue(foodName.trim(), 300);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setAppliedName(debouncedName);
  }, [debouncedName]);

  const foodsQuery = useInfiniteQuery({
    queryKey: [listQueryKey, appliedName],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      getFoods({
        name: appliedName,
        page: pageParam,
        pageSize,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: FoodListResult) => lastPage.nextPage,
  });

  const foods = useMemo(
    () => foodsQuery.data?.pages.flatMap((page: FoodListResult) => page.items) ?? [],
    [foodsQuery.data],
  );
  const total = foodsQuery.data?.pages[0]?.total ?? 0;
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = foodsQuery;

  const deleteMutation = useMutation({
    mutationFn: (foodId: string) => deleteFood(foodId),
    onSuccess: () => {
      setFoodToDelete(null);
      setDeleteError("");
      setNotice("Food removed successfully");
      void foodsQuery.refetch();
    },
    onError: (error: unknown) => setDeleteError(getApiErrorMessage(error)),
  });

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
    setAppliedName(foodName.trim());
  }

  function handleClear() {
    setFoodName("");
    setAppliedName("");
  }

  return (
    <section className="ds-page" aria-labelledby="food-title">
      {notice ? <StatusMessage message={notice} onClose={() => setNotice("")} /> : null}

      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="food-title">Food</h1>
          </div>
          <Link className="ds-button ds-button--default" to="/food/new">
            <span className="ds-button__label">Add new food</span>
          </Link>
        </header>

        <form className="ds-search-form admin-search-form" onSubmit={handleSearch}>
          <div className="ds-search-form__row admin-food-search-row">
            <label className="ds-field">
              <span className="ds-label">Food name</span>
              <input
                className="ds-input"
                value={foodName}
                onChange={(event) => setFoodName(event.target.value)}
                placeholder="Search by food name..."
              />
            </label>
            <button className="ds-button ds-button--default" type="submit">
              <span className="ds-button__label">Search</span>
            </button>
            <button
              className="ds-button ds-button--outline"
              type="button"
              disabled={!foodName && !appliedName}
              onClick={handleClear}
            >
              <span className="ds-button__label">Clear</span>
            </button>
          </div>
        </form>
      </div>

      <div className="ds-page__section">
        {foods.length > 0 ? (
          <div className="ds-results-header">
            <p className="ds-results-header__text">{getResultsText(total, appliedName)}</p>
          </div>
        ) : null}

        {foodsQuery.isLoading ? <LoadingCards /> : null}

        {foodsQuery.isError ? (
          <div className="ds-state-box">
            <h2>Could not load foods</h2>
            <p>{getApiErrorMessage(foodsQuery.error)}</p>
            <div className="ds-inline-actions admin-state-actions">
              <button
                className="ds-button ds-button--default"
                type="button"
                onClick={() => void foodsQuery.refetch()}
              >
                <span className="ds-button__label">Retry</span>
              </button>
              <button className="ds-button ds-button--outline" type="button" onClick={handleClear}>
                <span className="ds-button__label">Clear</span>
              </button>
            </div>
          </div>
        ) : null}

        {!foodsQuery.isLoading && !foodsQuery.isError && foods.length === 0 ? (
          <div className="ds-state-box">
            <h2>No foods found</h2>
            <p>Try changing the search phrase.</p>
          </div>
        ) : null}

        <div className="ds-results-list admin-results-list">
          {foods.map((food) => (
            <FoodCard
              key={food.id}
              food={food}
              search={location.search}
              onDelete={() => {
                setFoodToDelete(food);
                setDeleteError("");
              }}
            />
          ))}
        </div>

        <div ref={sentinelRef} className="admin-scroll-sentinel" aria-hidden="true" />

        {isFetchingNextPage ? (
          <p className="ds-field__hint admin-load-more">Loading more foods...</p>
        ) : null}

        {!hasNextPage && foods.length > 0 ? (
          <p className="ds-field__hint admin-load-more">All foods displayed</p>
        ) : null}
      </div>

      {foodToDelete ? (
        <DeleteFoodModal
          error={deleteError}
          food={foodToDelete}
          isLoading={deleteMutation.isPending}
          onCancel={() => {
            setFoodToDelete(null);
            setDeleteError("");
          }}
          onConfirm={() => deleteMutation.mutate(foodToDelete.id)}
        />
      ) : null}
    </section>
  );
}

function FoodCard({
  food,
  search,
  onDelete,
}: {
  food: Food;
  search: string;
  onDelete: () => void;
}) {
  return (
    <article className="ds-card admin-card-stack">
      <div className="admin-card-main">
        <div className="ds-card__content">
          <h2 className="ds-card__title">{food.name}</h2>
          {food.aliases.length > 0 ? (
            <p className="ds-card__meta">Aliases: {food.aliases.join(", ")}</p>
          ) : null}
        </div>
        <div className="ds-inline-actions">
          <Link className="ds-button ds-button--outline" to={`/food/${food.id}/update${search}`} state={{ food }}>
            <span className="ds-button__label">Update</span>
          </Link>
          <button className="ds-button ds-button--outline" type="button" onClick={onDelete}>
            <span className="ds-button__label">Delete</span>
          </button>
        </div>
      </div>
    </article>
  );
}

function DeleteFoodModal({
  error,
  food,
  isLoading,
  onCancel,
  onConfirm,
}: {
  error: string;
  food: Food;
  isLoading: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [confirmationText, setConfirmationText] = useState("");
  const canRemove = confirmationText === "REMOVE" && !isLoading;

  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="delete-food-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="delete-food-title">Remove Food</h2>
            <p>{food.name}</p>
          </div>
        </header>
        <div className="ds-modal__body">
          <form
            className="ds-form"
            onSubmit={(event) => {
              event.preventDefault();

              if (canRemove) {
                onConfirm();
              }
            }}
          >
            <p className="ds-card__meta">
              This food will be removed from the catalog. This action cannot be undone.
            </p>

            <label className="ds-field">
              <span className="ds-label">Type REMOVE to confirm</span>
              <input
                className="ds-input"
                value={confirmationText}
                onChange={(event) => setConfirmationText(event.target.value)}
                disabled={isLoading}
              />
            </label>

            {error ? <p className="ds-field__hint is-error">{error}</p> : null}

            <div className="ds-inline-actions">
              <button className="ds-button ds-button--outline" type="button" onClick={onCancel} disabled={isLoading}>
                <span className="ds-button__label">Cancel</span>
              </button>
              <button className="ds-button ds-button--default" type="submit" disabled={!canRemove}>
                <span className="ds-button__label">{isLoading ? "Removing..." : "Remove"}</span>
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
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

function getResultsText(total: number, searchName: string) {
  if (searchName) {
    return `Found ${total} foods matching '${searchName}'`;
  }

  return `Found ${total} foods`;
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
