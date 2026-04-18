import { useEffect, useMemo, useRef, useState } from "react";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { Link, useLocation } from "react-router-dom";
import {
  cancelImportSession,
  downloadTempDrugImportFile,
  getApiErrorMessage,
  getTempDrugImportDetails,
  getTempDrugImportStatus,
  getTempDrugImportHistory,
  restoreImportSession,
  type ImportStatus,
  type TempDrugImportDetails,
  type TempDrugImportHistoryRecord,
} from "./tempDrugImportApi";

const pageSize = 10;
const listQueryKey = "tempDrugImportHistory";
const detailsQueryKey = "tempDrugImportDetails";

type ImportHistoryResult = Awaited<ReturnType<typeof getTempDrugImportHistory>>;

type LocationState = {
  message?: string;
};

export function TempDrugImportHistoryPage() {
  const location = useLocation();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState(
    (location.state as LocationState | null)?.message ?? "",
  );
  const [errorNotice, setErrorNotice] = useState("");
  const [restoreTarget, setRestoreTarget] = useState<TempDrugImportHistoryRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<TempDrugImportHistoryRecord | null>(null);
  const [detailsTarget, setDetailsTarget] = useState<TempDrugImportHistoryRecord | null>(null);
  const historyQuery = useInfiniteQuery({
    queryKey: [listQueryKey],
    queryFn: ({ pageParam }: { pageParam: number }) =>
      getTempDrugImportHistory({ page: pageParam, pageSize }),
    initialPageParam: 1,
    getNextPageParam: (lastPage: ImportHistoryResult) => lastPage.nextPage,
  });

  const historyItems = useMemo(
    () =>
      historyQuery.data?.pages.flatMap((page: ImportHistoryResult) => page.items) ?? [],
    [historyQuery.data],
  );
  const total = historyQuery.data?.pages[0]?.total ?? 0;
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = historyQuery;
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const restoreMutation = useMutation({
    mutationFn: (historyItem: TempDrugImportHistoryRecord) =>
      restoreImportSession(historyItem.id),
    onSuccess: () => {
      setRestoreTarget(null);
      setNotice("Import reverted successfully");
      void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
    },
    onError: (error: unknown) => {
      setErrorNotice(getApiErrorMessage(error));
    },
  });
  const cancelMutation = useMutation({
    mutationFn: (historyItem: TempDrugImportHistoryRecord) =>
      cancelImportSession(historyItem.id),
    onSuccess: () => {
      setCancelTarget(null);
      setNotice("Import cancelled successfully");
      void queryClient.invalidateQueries({ queryKey: [listQueryKey] });
    },
    onError: (error: unknown) => {
      setErrorNotice(getApiErrorMessage(error));
    },
  });
  const statusMutation = useMutation({
    mutationFn: (historyItem: TempDrugImportHistoryRecord) =>
      getTempDrugImportStatus(historyItem.id),
    onSuccess: (updatedHistoryItem) => {
      updateImportHistoryItem(queryClient, updatedHistoryItem);
      setNotice("Import status updated");
    },
    onError: (error: unknown) => {
      setErrorNotice(getApiErrorMessage(error));
    },
  });
  const downloadMutation = useMutation({
    mutationFn: (historyItem: TempDrugImportHistoryRecord) =>
      downloadTempDrugImportFile(historyItem.id),
    onSuccess: (file, historyItem) => {
      downloadBlob(file, getImportFileName(historyItem));
      setNotice("Import file downloaded");
    },
    onError: (error: unknown) => {
      setErrorNotice(getApiErrorMessage(error));
    },
  });
  const detailsQuery = useQuery({
    queryKey: [detailsQueryKey, detailsTarget?.id],
    queryFn: () => {
      if (!detailsTarget) {
        throw new Error("Import record was not selected");
      }

      return getTempDrugImportDetails(detailsTarget.id);
    },
    enabled: Boolean(detailsTarget),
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

  return (
    <section className="ds-page" aria-labelledby="import-history-title">
      {notice ? <StatusMessage message={notice} onClose={() => setNotice("")} /> : null}
      {errorNotice ? (
        <StatusMessage
          message={errorNotice}
          onClose={() => setErrorNotice("")}
          variant="error"
        />
      ) : null}

      <div className="ds-page__section">
        <header className="ds-page__header">
          <div>
            <h1 id="import-history-title">Import History</h1>
          </div>
          <Link className="ds-button ds-button--default" to="/temp-drug-import/new">
            <span className="ds-button__label">New Import</span>
          </Link>
        </header>
      </div>

      <div className="ds-page__section">
        {historyItems.length > 0 ? (
          <div className="ds-results-header">
            <p className="ds-results-header__text">Found {total} imports</p>
          </div>
        ) : null}

        {historyQuery.isLoading ? <LoadingCards /> : null}

        {historyQuery.isError ? (
          <div className="ds-state-box">
            <h2>Could not load import history</h2>
            <p>{getApiErrorMessage(historyQuery.error)}</p>
            <div className="ds-inline-actions admin-state-actions">
              <button
                className="ds-button ds-button--default"
                type="button"
                onClick={() => void historyQuery.refetch()}
              >
                <span className="ds-button__label">Retry</span>
              </button>
            </div>
          </div>
        ) : null}

        {!historyQuery.isLoading && !historyQuery.isError && historyItems.length === 0 ? (
          <div className="ds-state-box">
            <h2>No import history found</h2>
          </div>
        ) : null}

        <div className="ds-results-list admin-results-list">
          {historyItems.map((historyItem: TempDrugImportHistoryRecord) => (
            <ImportHistoryCard
              key={historyItem.id}
              historyItem={historyItem}
              onRestore={() => setRestoreTarget(historyItem)}
              onCancelImport={() => setCancelTarget(historyItem)}
              onViewDetails={() => setDetailsTarget(historyItem)}
              onDownloadFile={() => downloadMutation.mutate(historyItem)}
              onGetStatus={() => statusMutation.mutate(historyItem)}
              isDownloading={
                downloadMutation.isPending && downloadMutation.variables?.id === historyItem.id
              }
              isGettingStatus={
                statusMutation.isPending && statusMutation.variables?.id === historyItem.id
              }
            />
          ))}
        </div>

        <div ref={sentinelRef} className="admin-scroll-sentinel" aria-hidden="true" />

        {isFetchingNextPage ? (
          <p className="ds-field__hint admin-load-more">Loading more imports...</p>
        ) : null}

        {!hasNextPage && historyItems.length > 0 ? (
          <p className="ds-field__hint admin-load-more">All imports displayed</p>
        ) : null}
      </div>

      {restoreTarget ? (
        <RestoreImportModal
          historyItem={restoreTarget}
          isRestoring={restoreMutation.isPending}
          onCancel={() => {
            if (!restoreMutation.isPending) {
              setRestoreTarget(null);
            }
          }}
          onConfirm={() => restoreMutation.mutate(restoreTarget)}
        />
      ) : null}

      {cancelTarget ? (
        <CancelImportModal
          historyItem={cancelTarget}
          isCancelling={cancelMutation.isPending}
          onCancel={() => {
            if (!cancelMutation.isPending) {
              setCancelTarget(null);
            }
          }}
          onConfirm={() => cancelMutation.mutate(cancelTarget)}
        />
      ) : null}

      {detailsTarget ? (
        <ImportDetailsModal
          historyItem={detailsTarget}
          details={detailsQuery.data}
          isLoading={detailsQuery.isLoading || detailsQuery.isFetching}
          error={detailsQuery.error}
          onRetry={() => void detailsQuery.refetch()}
          onClose={() => setDetailsTarget(null)}
        />
      ) : null}
    </section>
  );
}

function updateImportHistoryItem(
  queryClient: ReturnType<typeof useQueryClient>,
  updatedHistoryItem: TempDrugImportHistoryRecord,
) {
  queryClient.setQueryData<InfiniteData<ImportHistoryResult>>(
    [listQueryKey],
    (currentData) => {
      if (!currentData) {
        return currentData;
      }

      return {
        ...currentData,
        pages: currentData.pages.map((page) => ({
          ...page,
          items: page.items.map((historyItem) =>
            historyItem.id === updatedHistoryItem.id ? updatedHistoryItem : historyItem,
          ),
        })),
      };
    },
  );
}

function StatusMessage({
  message,
  onClose,
  variant = "success",
}: {
  message: string;
  onClose: () => void;
  variant?: "success" | "error";
}) {
  return (
    <div className={`ds-snackbar ds-snackbar--${variant} admin-page-message`} role="status">
      <div className="ds-snackbar__content">
        <h3>{variant === "success" ? "Success" : "Error"}</h3>
        <p>{message}</p>
      </div>
      <button className="ds-snackbar__close" type="button" onClick={onClose}>
        Close
      </button>
      <div className="ds-snackbar__progress" />
    </div>
  );
}

function ImportHistoryCard({
  historyItem,
  onRestore,
  onCancelImport,
  onViewDetails,
  onDownloadFile,
  onGetStatus,
  isDownloading,
  isGettingStatus,
}: {
  historyItem: TempDrugImportHistoryRecord;
  onRestore: () => void;
  onCancelImport: () => void;
  onViewDetails: () => void;
  onDownloadFile: () => void;
  onGetStatus: () => void;
  isDownloading: boolean;
  isGettingStatus: boolean;
}) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <article className="ds-card admin-card-stack">
      <div className="admin-card-main">
        <div className="ds-card__content">
          <p className="ds-card__meta">Import Date: {historyItem.importedAt}</p>
          <h2 className="ds-card__title">{historyItem.sourceType}</h2>
          <p className="ds-card__meta">Source: {truncateText(historyItem.sourcePath ?? "Not provided", 72)}</p>
          <p className="ds-card__meta">Total records: {historyItem.totalQuantityCount ?? 0}</p>
          <p className="ds-card__meta">Imported: {historyItem.importedCount}</p>
          <p className="ds-card__meta">Skipped: {historyItem.skipCounter}</p>
          <p className="ds-card__meta">
            Status: <StatusBadge status={historyItem.statusOfImport} />
          </p>
          {canGetStatus(historyItem.statusOfImport) ? (
            <p className="ds-card__meta">{getProgressText(historyItem)}</p>
          ) : null}
          {historyItem.notes ? (
            <p className="ds-card__meta">Notes: {getNotesPreview(historyItem.notes)}</p>
          ) : null}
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
          <button className="ds-button ds-button--outline" type="button" onClick={onViewDetails}>
            <span className="ds-button__label">View Import Report</span>
          </button>
          <button
            className="ds-button ds-button--outline"
            type="button"
            disabled={isDownloading}
            onClick={onDownloadFile}
          >
            <span className="ds-button__label">
              {isDownloading ? "Downloading..." : "Download File"}
            </span>
          </button>
          {canRevertImport(historyItem.statusOfImport) ? (
            <button className="ds-button ds-button--outline" type="button" onClick={onRestore}>
              <span className="ds-button__label">Revert Import</span>
            </button>
          ) : null}
          {canCancelImport(historyItem.statusOfImport) ? (
            <button className="ds-button ds-button--outline" type="button" onClick={onCancelImport}>
              <span className="ds-button__label">Cancel</span>
            </button>
          ) : null}
          {canGetStatus(historyItem.statusOfImport) ? (
            <button
              className="ds-button ds-button--outline"
              type="button"
              disabled={isGettingStatus}
              onClick={onGetStatus}
            >
              <span className="ds-button__label">
                {isGettingStatus ? "Checking..." : "Refresh Status"}
              </span>
            </button>
          ) : null}
          {historyItem.statusOfImport === "NotStarted" ? (
            <button className="ds-button ds-button--outline" type="button" disabled>
              <span className="ds-button__label">Continue Import</span>
            </button>
          ) : null}
        </div>
      </div>

      {isExpanded ? <ImportHistoryDetails historyItem={historyItem} /> : null}
    </article>
  );
}

function CancelImportModal({
  historyItem,
  isCancelling,
  onCancel,
  onConfirm,
}: {
  historyItem: TempDrugImportHistoryRecord;
  isCancelling: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="cancel-import-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="cancel-import-title">Cancel Import?</h2>
            <p>This will stop the current background operation.</p>
          </div>
        </header>
        <div className="ds-modal__body">
          <div className="ds-card__content">
            <p className="ds-card__meta">Import Date: {historyItem.importedAt}</p>
            <p className="ds-card__meta">Source: {historyItem.sourcePath ?? historyItem.sourceType}</p>
            <p className="ds-card__meta">Status: {formatImportStatus(historyItem.statusOfImport)}</p>
          </div>

          <div className="ds-inline-actions admin-state-actions">
            <button className="ds-button ds-button--outline" type="button" disabled={isCancelling} onClick={onCancel}>
              <span className="ds-button__label">Cancel</span>
            </button>
            <button
              className="ds-button ds-button--default"
              type="button"
              disabled={isCancelling}
              onClick={onConfirm}
            >
              <span className="ds-button__label">
                {isCancelling ? "Cancelling..." : "Confirm"}
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function RestoreImportModal({
  historyItem,
  isRestoring,
  onCancel,
  onConfirm,
}: {
  historyItem: TempDrugImportHistoryRecord;
  isRestoring: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [isConfirmed, setIsConfirmed] = useState(false);

  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section className="ds-modal admin-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="restore-import-title">
        <header className="ds-modal__header">
          <div>
            <h2 id="restore-import-title">Revert Import?</h2>
            <p>This will delete temporary drugs created by this import.</p>
          </div>
        </header>
        <div className="ds-modal__body">
          <div className="ds-card__content">
            <p className="ds-card__meta">Import Date: {historyItem.importedAt}</p>
            <p className="ds-card__meta">Source: {historyItem.sourcePath ?? historyItem.sourceType}</p>
            <p className="ds-card__meta">Imported: {historyItem.importedCount}</p>
          </div>

          <label className="ds-checkbox-option admin-state-actions">
            <input
              className="ds-checkbox-option__input"
              type="checkbox"
              checked={isConfirmed}
              disabled={isRestoring}
              onChange={(event) => setIsConfirmed(event.target.checked)}
            />
            <span className="ds-checkbox-option__indicator" aria-hidden="true" />
            <span className="ds-checkbox-option__label">
              I understand this action will delete temporary drugs created by this import
            </span>
          </label>

          <div className="ds-inline-actions admin-state-actions">
            <button className="ds-button ds-button--outline" type="button" disabled={isRestoring} onClick={onCancel}>
              <span className="ds-button__label">Cancel</span>
            </button>
            <button
              className="ds-button ds-button--default"
              type="button"
              disabled={!isConfirmed || isRestoring}
              onClick={onConfirm}
            >
              <span className="ds-button__label">
                {isRestoring ? "Reverting..." : "Confirm Revert"}
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function ImportDetailsModal({
  historyItem,
  details,
  isLoading,
  error,
  onRetry,
  onClose,
}: {
  historyItem: TempDrugImportHistoryRecord;
  details?: TempDrugImportDetails;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
  onClose: () => void;
}) {
  const [showIdLists, setShowIdLists] = useState(false);

  return (
    <div className="ds-modal-backdrop" role="presentation">
      <section
        className="ds-modal admin-confirm-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-details-title"
      >
        <header className="ds-modal__header">
          <div>
            <h2 id="import-details-title">Import Report</h2>
            <p>{historyItem.sourcePath ?? historyItem.sourceType}</p>
          </div>
        </header>
        <div className="ds-modal__body">
          {isLoading ? <p className="ds-field__hint">Loading import details...</p> : null}

          {error ? (
            <div className="ds-state-box">
              <h3>Could not load details</h3>
              <p>{getApiErrorMessage(error)}</p>
              <button className="ds-button ds-button--outline" type="button" onClick={onRetry}>
                <span className="ds-button__label">Retry</span>
              </button>
            </div>
          ) : null}

          {details && !error ? (
            <>
              <dl className="ds-guidelines-dl admin-guidelines-summary">
                <dt>Imported</dt>
                <dd>{details.importedCount}</dd>
                <dt>Skipped</dt>
                <dd>{details.skippedCounter}</dd>
                <dt>Failed to Create</dt>
                <dd>{details.failedToCreateCounter}</dd>
                <dt>Deleted During Revert</dt>
                <dd>{details.recordsDeletedInRevertCounter}</dd>
                <dt>Failed to Delete</dt>
                <dd>{details.failedToDeleteCounter}</dd>
              </dl>

              <div className="admin-state-actions">
                <button
                  className="ds-button ds-button--outline"
                  type="button"
                  aria-expanded={showIdLists}
                  onClick={() => setShowIdLists((currentValue) => !currentValue)}
                >
                  <span className="ds-button__label">
                    {showIdLists ? "Hide ID Lists" : "Show ID Lists"}
                  </span>
                </button>
              </div>

              {showIdLists ? <ImportDetailsIdLists details={details} /> : null}
            </>
          ) : null}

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

function ImportDetailsIdLists({ details }: { details: TempDrugImportDetails }) {
  return (
    <div className="ds-accordion admin-card-accordion admin-temp-drug-details">
      <dl className="ds-guidelines-dl admin-guidelines-summary">
        <dt>Imported IDs</dt>
        <dd>{formatIdList(details.importedIds)}</dd>
        <dt>Skipped IDs</dt>
        <dd>{formatIdList(details.skippedIds)}</dd>
        <dt>Failed to Create</dt>
        <dd>{formatIdList(details.failedToCreate)}</dd>
        <dt>Deleted During Revert IDs</dt>
        <dd>{formatIdList(details.recordsDeletedInRevertIds)}</dd>
        <dt>Failed to Delete</dt>
        <dd>{formatIdList(details.failedToDelete)}</dd>
      </dl>
      <p className="ds-field__hint">
        Showing available ID lists for this import record.
      </p>
    </div>
  );
}

function ImportHistoryDetails({
  historyItem,
}: {
  historyItem: TempDrugImportHistoryRecord;
}) {
  return (
    <div className="ds-accordion admin-card-accordion admin-temp-drug-details">
      <dl className="ds-guidelines-dl admin-guidelines-summary">
        <dt>Imported by</dt>
        <dd>{historyItem.importedBy ?? "Not assigned"}</dd>
        <dt>Import Started</dt>
        <dd>{historyItem.importStartedAt ?? "None"}</dd>
        <dt>Import Finished</dt>
        <dd>{historyItem.importFinishedAt ?? "None"}</dd>
        <dt>Source Type</dt>
        <dd>{historyItem.sourceType}</dd>
        <dt>Source Path</dt>
        <dd>{historyItem.sourcePath ?? "Not provided"}</dd>
        <dt>Total Records</dt>
        <dd>{historyItem.totalQuantityCount ?? 0}</dd>
        <dt>Imported</dt>
        <dd>{historyItem.importedCount}</dd>
        <dt>Skipped</dt>
        <dd>{historyItem.skipCounter}</dd>
        <dt>Deleted During Revert</dt>
        <dd>{historyItem.recordsDeletedInRevert ?? 0}</dd>
        {typeof historyItem.failedToCreate === "number" ? (
          <>
            <dt>Failed to Create</dt>
            <dd>{historyItem.failedToCreate}</dd>
          </>
        ) : null}
        {typeof historyItem.failedToDelete === "number" ? (
          <>
            <dt>Failed to Delete</dt>
            <dd>{historyItem.failedToDelete}</dd>
          </>
        ) : null}
        <dt>Notes</dt>
        <dd>{historyItem.notes ?? "None"}</dd>
        <dt>Import Status</dt>
        <dd>{formatImportStatus(historyItem.statusOfImport)}</dd>
      </dl>
    </div>
  );
}

function StatusBadge({ status }: { status: ImportStatus }) {
  return (
    <span className={`admin-status-badge admin-status-badge--${getStatusTone(status)}`}>
      {formatImportStatus(status)}
    </span>
  );
}

function getStatusTone(status: ImportStatus) {
  if (status === "ImportedSuccessfully") {
    return "success";
  }

  if (status === "RevertedSuccessfully" || status === "PartiallyReverted") {
    return "warning";
  }

  if (status === "Error") {
    return "error";
  }

  if (status === "InProgress" || status === "RevertInProgress") {
    return "info";
  }

  return "neutral";
}

function formatImportStatus(status: ImportStatus) {
  if (status === "ImportedSuccessfully") return "Imported Successfully";
  if (status === "RevertedSuccessfully") return "Reverted Successfully";
  if (status === "PartiallyReverted") return "Partially Reverted";
  if (status === "NotStarted") return "Not Started";
  if (status === "InProgress") return "In Progress";
  if (status === "RevertInProgress") return "Revert in Progress";

  return status;
}

function getNotesPreview(notes: string) {
  return notes.length > 80 ? `${notes.slice(0, 80)}...` : notes;
}

function truncateText(value: string, maxLength: number) {
  return value.length > maxLength ? `${value.slice(0, maxLength)}...` : value;
}

function canRevertImport(status: ImportStatus) {
  return status === "ImportedSuccessfully" || status === "PartiallyReverted";
}

function canCancelImport(status: ImportStatus) {
  return status === "InProgress" || status === "RevertInProgress";
}

function canGetStatus(status: ImportStatus) {
  return status === "InProgress" || status === "RevertInProgress";
}

function getProgressText(historyItem: TempDrugImportHistoryRecord) {
  const totalCount = historyItem.totalQuantityCount ?? 0;

  if (historyItem.statusOfImport === "RevertInProgress") {
    return `Processing restore... Deleted ${historyItem.recordsDeletedInRevert ?? 0} of ${historyItem.importedCount}`;
  }

  return `Processing... Imported ${historyItem.importedCount} of ${totalCount}. Skipped ${historyItem.skipCounter}`;
}

function formatIdList(ids: string[]) {
  return ids.length > 0 ? ids.join(", ") : "None";
}

function getImportFileName(historyItem: TempDrugImportHistoryRecord) {
  const sourcePath = historyItem.sourcePath?.split(/[\\/]/).pop()?.trim();

  if (sourcePath) {
    return sourcePath;
  }

  return `import-${historyItem.id}`;
}

function downloadBlob(file: Blob, fileName: string) {
  const objectUrl = URL.createObjectURL(file);
  const link = document.createElement("a");

  link.href = objectUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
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
