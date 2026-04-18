export type ImportStatus =
  | "ImportedSuccessfully"
  | "RevertedSuccessfully"
  | "PartiallyReverted"
  | "Error"
  | "NotStarted"
  | "Cancelled"
  | "InProgress"
  | "RevertInProgress";

export type TempDrugImportHistoryRecord = {
  id: number | string;
  importBatchId?: string;
  importedAt: string;
  importStartedAt?: string | null;
  importFinishedAt?: string | null;
  sourceType: string;
  sourcePath?: string | null;
  totalQuantityCount?: number;
  importedCount: number;
  skipCounter: number;
  recordsDeletedInRevert?: number;
  failedToCreate?: number;
  failedToDelete?: number;
  importedBy?: string | null;
  statusOfImport: ImportStatus;
  notes?: string | null;
  startedAt?: string | null;
  finishedAt?: string | null;
  errorMessage?: string | null;
  duplicateCounter?: number;
};

export type TempDrugImportSourceInfo = {
  sourceType: "URL" | "Excel";
  sourcePath: string;
};

export type TempDrugImportMappingData = {
  importBatchId: string;
  detectedHeaders: string[];
  totalRecordCount: number;
  targetFields: string[];
  sourceInfo: TempDrugImportSourceInfo;
  defaultMapping?: Record<string, string>;
};

export type TempDrugImportMappingRequest = {
  importBatchId: string;
  fieldMapping: Record<string, string>;
  notes: string;
  sourceInfo: TempDrugImportSourceInfo;
  totalRecordCount: number;
};

export type TempDrugImportDetails = {
  importId: number | string;
  importedCount: number;
  skippedCounter: number;
  failedToCreateCounter: number;
  recordsDeletedInRevertCounter: number;
  failedToDeleteCounter: number;
  importedIds: string[];
  skippedIds: string[];
  failedToCreate: string[];
  recordsDeletedInRevertIds: string[];
  failedToDelete: string[];
};

type ImportHistoryParams = {
  page: number;
  pageSize: number;
};

type PaginatedImportHistory = {
  items: TempDrugImportHistoryRecord[];
  total: number;
  nextPage?: number;
};

const storageKey = "linkmed.tempDrugImportHistory";

const initialImportHistory: TempDrugImportHistoryRecord[] = [
  {
    id: 9001,
    importedAt: "2026-04-09 10:15",
    sourceType: "CSV",
    sourcePath: "imports/human-drugs-april.csv",
    totalQuantityCount: 134,
    importedCount: 128,
    skipCounter: 6,
    recordsDeletedInRevert: 0,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: "Admin",
    statusOfImport: "ImportedSuccessfully",
    notes: "April human drug import completed successfully.",
    startedAt: "2026-04-09 10:12",
    finishedAt: "2026-04-09 10:15",
    duplicateCounter: 4,
  },
  {
    id: 9002,
    importedAt: "2026-04-08 15:40",
    sourceType: "Excel",
    sourcePath: "imports/vet-drugs-batch-12.xlsx",
    totalQuantityCount: 44,
    importedCount: 42,
    skipCounter: 2,
    recordsDeletedInRevert: 0,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: "Admin",
    statusOfImport: "ImportedSuccessfully",
    notes: "Veterinary products imported for review.",
    startedAt: "2026-04-08 15:38",
    finishedAt: "2026-04-08 15:40",
    duplicateCounter: 1,
  },
  {
    id: 9003,
    importedAt: "2026-04-07 09:21",
    sourceType: "CSV",
    sourcePath: "imports/duplicate-test.csv",
    totalQuantityCount: 18,
    importedCount: 0,
    skipCounter: 18,
    recordsDeletedInRevert: 0,
    failedToCreate: 18,
    failedToDelete: 0,
    importedBy: "Reviewer",
    statusOfImport: "Error",
    notes: "Import stopped because required columns were missing.",
    startedAt: "2026-04-07 09:20",
    finishedAt: "2026-04-07 09:21",
    errorMessage: "Missing commercialName column.",
    duplicateCounter: 0,
  },
  {
    id: 9004,
    importedAt: "2026-04-06 13:05",
    sourceType: "Manual Upload",
    sourcePath: null,
    totalQuantityCount: 81,
    importedCount: 76,
    skipCounter: 5,
    recordsDeletedInRevert: 76,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: null,
    statusOfImport: "RevertedSuccessfully",
    notes: "Batch reverted after review meeting.",
    startedAt: "2026-04-06 13:01",
    finishedAt: "2026-04-06 13:05",
    duplicateCounter: 3,
  },
  {
    id: 9005,
    importedAt: "2026-04-05 11:00",
    sourceType: "CSV",
    sourcePath: "imports/pending-import.csv",
    totalQuantityCount: 0,
    importedCount: 0,
    skipCounter: 0,
    recordsDeletedInRevert: 0,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: "Admin",
    statusOfImport: "NotStarted",
    notes: "Prepared but not started.",
    startedAt: null,
    finishedAt: null,
    duplicateCounter: 0,
  },
  {
    id: 9006,
    importedAt: "2026-04-04 18:25",
    sourceType: "Excel",
    sourcePath: "imports/in-progress.xlsx",
    totalQuantityCount: 72,
    importedCount: 31,
    skipCounter: 0,
    recordsDeletedInRevert: 0,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: "Admin",
    statusOfImport: "InProgress",
    notes: "Import is still marked as in progress in the placeholder data.",
    startedAt: "2026-04-04 18:20",
    finishedAt: null,
    duplicateCounter: 0,
  },
  {
    id: 9007,
    importedAt: "2026-04-03 12:44",
    sourceType: "CSV",
    sourcePath: "imports/cancelled.csv",
    totalQuantityCount: 11,
    importedCount: 10,
    skipCounter: 1,
    recordsDeletedInRevert: 0,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: "Reviewer",
    statusOfImport: "Cancelled",
    notes: "Cancelled by administrator before completion.",
    startedAt: "2026-04-03 12:40",
    finishedAt: "2026-04-03 12:44",
    duplicateCounter: 0,
  },
  {
    id: 9008,
    importedAt: "2026-04-02 08:30",
    sourceType: "CSV",
    sourcePath: "imports/revert-running.csv",
    totalQuantityCount: 101,
    importedCount: 94,
    skipCounter: 7,
    recordsDeletedInRevert: 36,
    failedToCreate: 0,
    failedToDelete: 1,
    importedBy: "Admin",
    statusOfImport: "RevertInProgress",
    notes: "Revert process is displayed as a placeholder status.",
    startedAt: "2026-04-02 08:25",
    finishedAt: null,
    duplicateCounter: 2,
  },
  {
    id: 9009,
    importedAt: "2026-04-01 16:10",
    sourceType: "Excel",
    sourcePath: "imports/march-leftovers.xlsx",
    totalQuantityCount: 75,
    importedCount: 67,
    skipCounter: 8,
    recordsDeletedInRevert: 0,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: "Admin",
    statusOfImport: "ImportedSuccessfully",
    notes: "Remaining records from March import.",
    startedAt: "2026-04-01 16:05",
    finishedAt: "2026-04-01 16:10",
    duplicateCounter: 6,
  },
  {
    id: 9010,
    importedAt: "2026-03-30 09:15",
    sourceType: "CSV",
    sourcePath: "imports/human-drugs-march.csv",
    totalQuantityCount: 155,
    importedCount: 143,
    skipCounter: 12,
    recordsDeletedInRevert: 0,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: "Reviewer",
    statusOfImport: "ImportedSuccessfully",
    notes: "Large import with a few skipped duplicate rows.",
    startedAt: "2026-03-30 09:08",
    finishedAt: "2026-03-30 09:15",
    duplicateCounter: 9,
  },
  {
    id: 9011,
    importedAt: "2026-03-28 14:03",
    sourceType: "Excel",
    sourcePath: "imports/vet-march.xlsx",
    totalQuantityCount: 61,
    importedCount: 58,
    skipCounter: 3,
    recordsDeletedInRevert: 0,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: "Admin",
    statusOfImport: "ImportedSuccessfully",
    notes: "Veterinary import batch.",
    startedAt: "2026-03-28 14:00",
    finishedAt: "2026-03-28 14:03",
    duplicateCounter: 2,
  },
  {
    id: 9012,
    importedAt: "2026-03-26 10:30",
    sourceType: "CSV",
    sourcePath: "imports/error-rows.csv",
    totalQuantityCount: 32,
    importedCount: 12,
    skipCounter: 20,
    recordsDeletedInRevert: 0,
    failedToCreate: 20,
    failedToDelete: 0,
    importedBy: null,
    statusOfImport: "Error",
    notes: "Import failed during validation.",
    startedAt: "2026-03-26 10:27",
    finishedAt: "2026-03-26 10:30",
    errorMessage: "Too many invalid rows.",
    duplicateCounter: 1,
  },
  {
    id: 9013,
    importedAt: "2026-03-25 17:52",
    sourceType: "Manual Upload",
    sourcePath: null,
    totalQuantityCount: 24,
    importedCount: 24,
    skipCounter: 0,
    recordsDeletedInRevert: 24,
    failedToCreate: 0,
    failedToDelete: 0,
    importedBy: "Admin",
    statusOfImport: "RevertedSuccessfully",
    notes: "Reverted after test import.",
    startedAt: "2026-03-25 17:50",
    finishedAt: "2026-03-25 17:52",
    duplicateCounter: 0,
  },
];

function wait(ms = 250) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function readImportHistory() {
  const savedHistory = window.localStorage.getItem(storageKey);

  if (!savedHistory) {
    window.localStorage.setItem(storageKey, JSON.stringify(initialImportHistory));
    return initialImportHistory;
  }

  return (JSON.parse(savedHistory) as TempDrugImportHistoryRecord[]).map((historyItem) => ({
    ...historyItem,
    importStartedAt: historyItem.importStartedAt ?? historyItem.startedAt ?? null,
    importFinishedAt: historyItem.importFinishedAt ?? historyItem.finishedAt ?? null,
    totalQuantityCount: historyItem.totalQuantityCount ?? historyItem.importedCount + historyItem.skipCounter,
    recordsDeletedInRevert: historyItem.recordsDeletedInRevert ?? 0,
    failedToCreate: historyItem.failedToCreate ?? undefined,
    failedToDelete: historyItem.failedToDelete ?? undefined,
  }));
}

function saveImportHistory(history: TempDrugImportHistoryRecord[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(history));
}

export async function getTempDrugImportHistory({
  page,
  pageSize,
}: ImportHistoryParams): Promise<PaginatedImportHistory> {
  await wait();

  const history = readImportHistory().sort(
    (first, second) =>
      new Date(second.importedAt).getTime() - new Date(first.importedAt).getTime(),
  );
  const start = (page - 1) * pageSize;
  const items = history.slice(start, start + pageSize);
  const hasNextPage = start + pageSize < history.length;

  return {
    items,
    total: history.length,
    nextPage: hasNextPage ? page + 1 : undefined,
  };
}

export async function prepareImportFromUrl(apiUrl: string): Promise<TempDrugImportMappingData> {
  await wait(700);

  return createMockMappingData({
    sourceType: "URL",
    sourcePath: apiUrl,
  });
}

export async function prepareImportFromFile(file: File): Promise<TempDrugImportMappingData> {
  await wait(700);

  return createMockMappingData({
    sourceType: "Excel",
    sourcePath: file.name,
  });
}

function createMockMappingData(sourceInfo: TempDrugImportSourceInfo): TempDrugImportMappingData {
  return {
    importBatchId: `batch-${Date.now()}`,
    detectedHeaders: [
      "Identyfikator Produktu Leczniczego",
      "Nazwa Produktu Leczniczego",
      "Nazwa powszechnie stosowana",
      "Rodzaj preparatu",
      "Droga podania / Gatunek / Tkanka / Okres karencji",
      "Postać farmaceutyczna",
      "Kod ATC",
      "Ulotka",
      "Materiały edukacyjne dla osoby wykonującej zawód medyczny",
      "Moc",
    ],
    totalRecordCount: 48,
    targetFields: [
      "ProductIdentifier",
      "CommercialName",
      "ActiveSubstance",
      "TypeOfProduct",
      "RouteOfAdministration",
      "PharmaceuticalFormulation",
      "ATCCode",
      "Leaflet",
      "EducationalMaterials",
      "Dosage",
    ],
    sourceInfo,
    defaultMapping: {
      ProductIdentifier: "Identyfikator Produktu Leczniczego",
      CommercialName: "Nazwa Produktu Leczniczego",
      ActiveSubstance: "Nazwa powszechnie stosowana",
      TypeOfProduct: "Rodzaj preparatu",
      RouteOfAdministration: "Droga podania / Gatunek / Tkanka / Okres karencji",
      PharmaceuticalFormulation: "Postać farmaceutyczna",
      ATCCode: "Kod ATC",
      Leaflet: "Ulotka",
      EducationalMaterials: "Materiały edukacyjne dla osoby wykonującej zawód medyczny",
      Dosage: "Moc",
    },
  };
}

export async function startTempDrugImport(
  request: TempDrugImportMappingRequest,
): Promise<void> {
  await wait(700);

  if (!request.importBatchId) {
    throw new Error("Import batch id is required");
  }

  if (!Object.values(request.fieldMapping).some(Boolean)) {
    throw new Error("At least one field mapping is required");
  }

  const history = readImportHistory();
  const existingIndex = history.findIndex(
    (historyItem) => historyItem.importBatchId === request.importBatchId,
  );
  const now = new Date().toLocaleString();

  if (existingIndex >= 0) {
    history[existingIndex] = {
      ...history[existingIndex],
      statusOfImport: "InProgress",
      notes: request.notes || history[existingIndex].notes,
      startedAt: now,
      finishedAt: null,
    };
    saveImportHistory(history);
    return;
  }

  const nextId = Math.max(...history.map((historyItem) => Number(historyItem.id) || 9000), 9000) + 1;

  saveImportHistory([
    {
      id: nextId,
      importBatchId: request.importBatchId,
      importedAt: now,
      sourceType: request.sourceInfo.sourceType,
      sourcePath: request.sourceInfo.sourcePath,
      totalQuantityCount: request.totalRecordCount,
      importedCount: 0,
      skipCounter: 0,
      recordsDeletedInRevert: 0,
      failedToCreate: 0,
      failedToDelete: 0,
      importedBy: "Admin",
      statusOfImport: "InProgress",
      notes: request.notes || `Import prepared with ${request.totalRecordCount} records.`,
      importStartedAt: now,
      importFinishedAt: null,
      startedAt: now,
      finishedAt: null,
      duplicateCounter: 0,
    },
    ...history,
  ]);
}

export async function restoreImportSession(importId: number | string): Promise<TempDrugImportHistoryRecord> {
  await wait(700);

  const history = readImportHistory();
  const historyIndex = history.findIndex((historyItem) => String(historyItem.id) === String(importId));

  if (historyIndex === -1) {
    throw new Error("Import record was not found");
  }

  const historyItem = history[historyIndex];
  const deletedCount = historyItem.importedCount;
  const updatedHistoryItem: TempDrugImportHistoryRecord = {
    ...historyItem,
    statusOfImport: "RevertedSuccessfully",
    recordsDeletedInRevert: deletedCount,
    importFinishedAt: new Date().toLocaleString(),
    finishedAt: new Date().toLocaleString(),
    notes: historyItem.notes ?? "Import session restored.",
  };

  history[historyIndex] = updatedHistoryItem;
  saveImportHistory(history);

  return updatedHistoryItem;
}

export async function cancelImportSession(importId: number | string): Promise<TempDrugImportHistoryRecord> {
  await wait(700);

  const history = readImportHistory();
  const historyIndex = history.findIndex((historyItem) => String(historyItem.id) === String(importId));

  if (historyIndex === -1) {
    throw new Error("Import record was not found");
  }

  const historyItem = history[historyIndex];
  const updatedHistoryItem: TempDrugImportHistoryRecord = {
    ...historyItem,
    statusOfImport: "Cancelled",
    importFinishedAt: new Date().toLocaleString(),
    finishedAt: new Date().toLocaleString(),
    notes: historyItem.notes ?? "Import session cancelled.",
  };

  history[historyIndex] = updatedHistoryItem;
  saveImportHistory(history);

  return updatedHistoryItem;
}

export async function getTempDrugImportStatus(
  importId: number | string,
): Promise<TempDrugImportHistoryRecord> {
  await wait(600);

  const history = readImportHistory();
  const historyIndex = history.findIndex((historyItem) => String(historyItem.id) === String(importId));

  if (historyIndex === -1) {
    throw new Error("Import record was not found");
  }

  const historyItem = history[historyIndex];

  if (historyItem.statusOfImport !== "InProgress" && historyItem.statusOfImport !== "RevertInProgress") {
    return historyItem;
  }

  const now = new Date().toLocaleString();
  const totalCount = historyItem.totalQuantityCount ?? historyItem.importedCount + historyItem.skipCounter;

  const updatedHistoryItem =
    historyItem.statusOfImport === "InProgress"
      ? getUpdatedImportProgress(historyItem, totalCount, now)
      : getUpdatedRevertProgress(historyItem, totalCount, now);

  history[historyIndex] = updatedHistoryItem;
  saveImportHistory(history);

  return updatedHistoryItem;
}

export async function getTempDrugImportDetails(
  importId: number | string,
): Promise<TempDrugImportDetails> {
  await wait(500);

  const historyItem = readImportHistory().find((item) => String(item.id) === String(importId));

  if (!historyItem) {
    throw new Error("Import record was not found");
  }

  return {
    importId,
    importedCount: historyItem.importedCount,
    skippedCounter: historyItem.skipCounter,
    failedToCreateCounter: historyItem.failedToCreate ?? 0,
    recordsDeletedInRevertCounter: historyItem.recordsDeletedInRevert ?? 0,
    failedToDeleteCounter: historyItem.failedToDelete ?? 0,
    importedIds: createMockIds(importId, historyItem.importedCount),
    skippedIds: createMockIds(importId, historyItem.skipCounter, 10),
    failedToCreate: createMockIds(importId, historyItem.failedToCreate ?? 0, 20),
    recordsDeletedInRevertIds: createMockIds(
      importId,
      historyItem.recordsDeletedInRevert ?? 0,
      30,
    ),
    failedToDelete: createMockIds(importId, historyItem.failedToDelete ?? 0, 40),
  };
}

export async function downloadTempDrugImportFile(importId: number | string) {
  await wait(250);
  return new Blob([`Import file for ${importId}`], { type: "text/plain" });
}

function createMockIds(seed: number | string, count: number, offset = 0) {
  const numericSeed = Number(seed) || 9000;
  return Array.from({ length: Math.min(count, 12) }, (_, index) => String((numericSeed + offset) * 100 + index + 1));
}

function getUpdatedImportProgress(
  historyItem: TempDrugImportHistoryRecord,
  totalCount: number,
  now: string,
): TempDrugImportHistoryRecord {
  const nextImportedCount = Math.min(
    totalCount,
    historyItem.importedCount + Math.max(8, Math.ceil(totalCount * 0.25)),
  );
  const nextSkipCounter =
    nextImportedCount >= totalCount
      ? Math.max(historyItem.skipCounter, totalCount - nextImportedCount)
      : historyItem.skipCounter + (nextImportedCount % 3 === 0 ? 1 : 0);
  const isFinished = nextImportedCount >= totalCount;

  return {
    ...historyItem,
    importedCount: nextImportedCount,
    skipCounter: nextSkipCounter,
    statusOfImport: isFinished ? "ImportedSuccessfully" : "InProgress",
    importFinishedAt: isFinished ? now : null,
    finishedAt: isFinished ? now : null,
    notes: isFinished ? "Import completed successfully." : historyItem.notes,
  };
}

function getUpdatedRevertProgress(
  historyItem: TempDrugImportHistoryRecord,
  totalCount: number,
  now: string,
): TempDrugImportHistoryRecord {
  const nextDeletedCount = Math.min(
    historyItem.importedCount || totalCount,
    (historyItem.recordsDeletedInRevert ?? 0) + Math.max(6, Math.ceil(totalCount * 0.2)),
  );
  const isFinished = nextDeletedCount >= historyItem.importedCount;

  return {
    ...historyItem,
    recordsDeletedInRevert: nextDeletedCount,
    statusOfImport: isFinished ? "RevertedSuccessfully" : "RevertInProgress",
    importFinishedAt: isFinished ? now : null,
    finishedAt: isFinished ? now : null,
    notes: isFinished ? "Import restore completed successfully." : historyItem.notes,
  };
}

export function getApiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
