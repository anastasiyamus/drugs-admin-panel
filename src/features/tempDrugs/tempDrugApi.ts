export type TempDrugTypeOfProduct = "Ludzki" | "Weterynaryjny";

export type TempDrugStatus =
  | "Pending Review"
  | "Review Later"
  | "Reviewed & Resolved"
  | "Reviewed & Added";

export type TempDrug = {
  id?: string;
  productIdentifier: number;
  commercialName: string;
  activeSubstance: string;
  typeOfProduct: TempDrugTypeOfProduct;
  routeOfAdministration: string;
  pharmaceuticalFormulation: string;
  atcCode?: string | null;
  dosage?: string | null;
  leaflet?: string | null;
  educationalMaterials?: string | null;
  linkedDrugFormId?: number | string | null;
  linkedDrugVetId?: number | string | null;
  status: TempDrugStatus;
  reviewNote?: string | null;
};

export type DrugReviewReferenceKind = "activeSubstance" | "routeOfAdministration" | "formulation";

export type DrugReviewReference = {
  id: string;
  name: string;
  hasOralGuidelines?: boolean;
};

export type DrugReviewSimilarityResult = {
  id: string;
  targetDrugId: string;
  drugFormId: string;
  commercialName: string;
  typeOfProduct: string;
  substances: string;
  atcCode: string;
  dosage: string;
  leaflet: string | null;
  educationalMaterials: string | null;
  route: string;
  formulation: string;
  matchScore: number;
  similarityState: "update" | "duplication" | "merge" | "name_only";
  canMerge: boolean;
  canUpdate: boolean;
};

export type CreateDrugFromTempDrugPayload = {
  productIdentifier: number;
  commercialName: string;
  typeOfDrug: string;
  activeSubstanceIds: string[];
  oralGuidelinesActiveSubstanceId?: string;
  oralMedicationIntakeGuidelines?: unknown;
  routeIds: string[];
  formulationIds: string[];
  atcCode: string | null;
  dosage: string | null;
  leaflet: string | null;
  educationalMaterials: string | null;
  note: string | null;
};

export type CreateDrugFromTempDrugResult = {
  tempDrug: TempDrug;
  createdDrugId: string;
  createdDrugFormId: string;
};

export type MergeTempDrugToSimilarDrugPayload = CreateDrugFromTempDrugPayload & {
  targetDrugId: string;
};

export type MergeTempDrugToSimilarDrugResult = {
  tempDrug: TempDrug;
  targetDrugId: string;
  createdDrugFormId: string;
};

export type CreateVetDrugFromTempDrugPayload = {
  productIdentifier: number;
  commercialName: string;
  typeOfProduct: TempDrugTypeOfProduct;
  activeSubstance: string | null;
  note: string | null;
};

export type CreateVetDrugFromTempDrugResult = {
  tempDrug: TempDrug;
  createdVetDrugId: string;
};

export type UpdateDrugFormLinksPayload = {
  productIdentifier: number;
  drugId: string;
  drugFormId: string;
  leaflet: string | null;
  educationalMaterials: string | null;
  note: string | null;
};

export type UpdateDrugFormLinksResult = {
  tempDrug: TempDrug;
  drugId: string;
  drugFormId: string;
};

type TempDrugListParams = {
  commercialName?: string;
  typeOfProducts: TempDrugTypeOfProduct[];
  statuses: TempDrugStatus[];
  page: number;
  pageSize: number;
};

type PaginatedTempDrugs = {
  items: TempDrug[];
  total: number;
  nextPage?: number;
};

const storageKey = "linkmed.tempDrugs";

const activeSubstanceReferences: DrugReviewReference[] = [
  { id: "as-1", name: "lisinoprilum", hasOralGuidelines: true },
  { id: "as-2", name: "dexpanthenolum", hasOralGuidelines: false },
  { id: "as-3", name: "salbutamolum", hasOralGuidelines: false },
  { id: "as-4", name: "cetirizinum", hasOralGuidelines: true },
  { id: "as-5", name: "omeprazolum", hasOralGuidelines: true },
  { id: "as-6", name: "glucosum", hasOralGuidelines: false },
  { id: "as-7", name: "natrii chloridum", hasOralGuidelines: false },
  { id: "as-8", name: "thiaminum", hasOralGuidelines: false },
  { id: "as-9", name: "pyridoxinum", hasOralGuidelines: false },
  { id: "as-10", name: "silymarinum", hasOralGuidelines: true },
];

const routeReferences: DrugReviewReference[] = [
  { id: "route-1", name: "oral" },
  { id: "route-2", name: "cutaneous" },
  { id: "route-3", name: "inhalation" },
  { id: "route-4", name: "ocular" },
  { id: "route-5", name: "injection" },
];

const formulationReferences: DrugReviewReference[] = [
  { id: "form-1", name: "tablet" },
  { id: "form-2", name: "film-coated tablet" },
  { id: "form-3", name: "cream" },
  { id: "form-4", name: "aerosol" },
  { id: "form-5", name: "capsule" },
  { id: "form-6", name: "powder for oral solution" },
  { id: "form-7", name: "solution" },
];

const initialTempDrugs: TempDrug[] = [
  {
    productIdentifier: 30001,
    commercialName: "Cardiofen",
    activeSubstance: "lisinoprilum",
    typeOfProduct: "Ludzki",
    routeOfAdministration: "oral",
    pharmaceuticalFormulation: "tablet",
    atcCode: "C09AA03",
    dosage: "10 mg",
    leaflet: "https://example.com/cardiofen-leaflet.pdf",
    educationalMaterials: null,
    linkedDrugFormId: 501,
    linkedDrugVetId: null,
    status: "Pending Review",
  },
  {
    productIdentifier: 30002,
    commercialName: "Vetcalm Plus",
    activeSubstance: "diazepamum",
    typeOfProduct: "Weterynaryjny",
    routeOfAdministration: "oral",
    pharmaceuticalFormulation: "solution",
    atcCode: null,
    dosage: "5 mg/ml",
    leaflet: null,
    educationalMaterials: "https://example.com/vetcalm-materials.pdf",
    linkedDrugFormId: null,
    linkedDrugVetId: 7001,
    status: "Pending Review",
  },
  {
    productIdentifier: 30003,
    commercialName: "Dermalight",
    activeSubstance: "dexpanthenolum",
    typeOfProduct: "Ludzki",
    routeOfAdministration: "cutaneous",
    pharmaceuticalFormulation: "cream",
    atcCode: "D03AX03",
    dosage: "50 mg/g",
    leaflet: "https://example.com/dermalight-leaflet.pdf",
    educationalMaterials: null,
    linkedDrugFormId: 502,
    linkedDrugVetId: null,
    status: "Review Later",
  },
  {
    productIdentifier: 30004,
    commercialName: "Bronchoair",
    activeSubstance: "salbutamolum",
    typeOfProduct: "Ludzki",
    routeOfAdministration: "inhalation",
    pharmaceuticalFormulation: "aerosol",
    atcCode: "R03AC02",
    dosage: "100 mcg",
    leaflet: null,
    educationalMaterials: null,
    linkedDrugFormId: 503,
    linkedDrugVetId: null,
    status: "Reviewed & Resolved",
  },
  {
    productIdentifier: 30005,
    commercialName: "EquiFlex Temp",
    activeSubstance: "meloxicamum",
    typeOfProduct: "Weterynaryjny",
    routeOfAdministration: "oral",
    pharmaceuticalFormulation: "paste",
    atcCode: null,
    dosage: "15 mg/ml",
    leaflet: "https://example.com/equiflex-leaflet.pdf",
    educationalMaterials: null,
    linkedDrugFormId: null,
    linkedDrugVetId: 7002,
    status: "Review Later",
  },
  {
    productIdentifier: 30006,
    commercialName: "Allerstop",
    activeSubstance: "cetirizinum",
    typeOfProduct: "Ludzki",
    routeOfAdministration: "oral",
    pharmaceuticalFormulation: "film-coated tablet",
    atcCode: "R06AE07",
    dosage: "10 mg",
    leaflet: "https://example.com/allerstop-leaflet.pdf",
    educationalMaterials: "https://example.com/allerstop-education.pdf",
    linkedDrugFormId: 504,
    linkedDrugVetId: null,
    status: "Reviewed & Added",
  },
  {
    productIdentifier: 30007,
    commercialName: "Oculivet",
    activeSubstance: "tobramycinum",
    typeOfProduct: "Weterynaryjny",
    routeOfAdministration: "ocular",
    pharmaceuticalFormulation: "eye drops",
    atcCode: null,
    dosage: "3 mg/ml",
    leaflet: null,
    educationalMaterials: null,
    linkedDrugFormId: null,
    linkedDrugVetId: 7003,
    status: "Pending Review",
  },
  {
    productIdentifier: 30008,
    commercialName: "Gastroprotect",
    activeSubstance: "omeprazolum",
    typeOfProduct: "Ludzki",
    routeOfAdministration: "oral",
    pharmaceuticalFormulation: "capsule",
    atcCode: "A02BC01",
    dosage: "20 mg",
    leaflet: "https://example.com/gastroprotect-leaflet.pdf",
    educationalMaterials: null,
    linkedDrugFormId: 505,
    linkedDrugVetId: null,
    status: "Pending Review",
  },
  {
    productIdentifier: 30009,
    commercialName: "Hydramin",
    activeSubstance: "glucosum + natrii chloridum",
    typeOfProduct: "Ludzki",
    routeOfAdministration: "oral",
    pharmaceuticalFormulation: "powder for oral solution",
    atcCode: "A07CA",
    dosage: "1 sachet",
    leaflet: null,
    educationalMaterials: null,
    linkedDrugFormId: 506,
    linkedDrugVetId: null,
    status: "Review Later",
  },
  {
    productIdentifier: 30010,
    commercialName: "Bovicare",
    activeSubstance: "calcium borogluconate",
    typeOfProduct: "Weterynaryjny",
    routeOfAdministration: "injection",
    pharmaceuticalFormulation: "solution for injection",
    atcCode: null,
    dosage: "400 mg/ml",
    leaflet: "https://example.com/bovicare-leaflet.pdf",
    educationalMaterials: null,
    linkedDrugFormId: null,
    linkedDrugVetId: 7004,
    status: "Reviewed & Added",
  },
  {
    productIdentifier: 30011,
    commercialName: "Neurovit Temp",
    activeSubstance: "thiaminum + pyridoxinum",
    typeOfProduct: "Ludzki",
    routeOfAdministration: "oral",
    pharmaceuticalFormulation: "tablet",
    atcCode: "A11DB",
    dosage: "100 mg + 50 mg",
    leaflet: null,
    educationalMaterials: null,
    linkedDrugFormId: 507,
    linkedDrugVetId: null,
    status: "Pending Review",
  },
  {
    productIdentifier: 30012,
    commercialName: "Petmune Draft",
    activeSubstance: "amoxicillinum",
    typeOfProduct: "Weterynaryjny",
    routeOfAdministration: "oral",
    pharmaceuticalFormulation: "tablet",
    atcCode: null,
    dosage: "250 mg",
    leaflet: "https://example.com/petmune-leaflet.pdf",
    educationalMaterials: "https://example.com/petmune-materials.pdf",
    linkedDrugFormId: null,
    linkedDrugVetId: 7005,
    status: "Reviewed & Resolved",
  },
  {
    productIdentifier: 30013,
    commercialName: "Hepacare Temporary",
    activeSubstance: "silymarinum",
    typeOfProduct: "Ludzki",
    routeOfAdministration: "oral",
    pharmaceuticalFormulation: "capsule",
    atcCode: "A05BA",
    dosage: "140 mg",
    leaflet: "https://example.com/hepacare-leaflet.pdf",
    educationalMaterials: null,
    linkedDrugFormId: 508,
    linkedDrugVetId: null,
    status: "Reviewed & Added",
  },
];

function wait(ms = 250) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function readTempDrugs() {
  const savedDrugs = window.localStorage.getItem(storageKey);

  if (!savedDrugs) {
    window.localStorage.setItem(storageKey, JSON.stringify(initialTempDrugs));
    return initialTempDrugs;
  }

  return (JSON.parse(savedDrugs) as TempDrug[]).map((drug) => ({
    ...drug,
    atcCode: drug.atcCode ?? null,
    dosage: drug.dosage ?? null,
    leaflet: drug.leaflet ?? null,
    educationalMaterials: drug.educationalMaterials ?? null,
    linkedDrugFormId: drug.linkedDrugFormId ?? null,
    linkedDrugVetId: drug.linkedDrugVetId ?? null,
    reviewNote: drug.reviewNote ?? null,
  }));
}

function saveTempDrugs(tempDrugs: TempDrug[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(tempDrugs));
}

function normalize(value: string) {
  return value.trim().toLocaleLowerCase();
}

function getReferenceList(kind: DrugReviewReferenceKind) {
  if (kind === "activeSubstance") {
    return activeSubstanceReferences;
  }

  if (kind === "routeOfAdministration") {
    return routeReferences;
  }

  return formulationReferences;
}

export async function getTempDrugs({
  commercialName = "",
  typeOfProducts,
  statuses,
  page,
  pageSize,
}: TempDrugListParams): Promise<PaginatedTempDrugs> {
  await wait();

  const normalizedSearch = normalize(commercialName);
  const filteredDrugs = readTempDrugs().filter((drug) => {
    const matchesName = normalize(drug.commercialName).includes(normalizedSearch);
    const matchesType = typeOfProducts.includes(drug.typeOfProduct);
    const matchesStatus = statuses.includes(drug.status);

    return matchesName && matchesType && matchesStatus;
  });
  const start = (page - 1) * pageSize;
  const items = filteredDrugs.slice(start, start + pageSize);
  const hasNextPage = start + pageSize < filteredDrugs.length;

  return {
    items,
    total: filteredDrugs.length,
    nextPage: hasNextPage ? page + 1 : undefined,
  };
}

export async function searchDrugReviewReferences(
  kind: DrugReviewReferenceKind,
  query: string,
): Promise<DrugReviewReference[]> {
  await wait(250);

  const normalizedQuery = normalize(query);

  if (!normalizedQuery) {
    return [];
  }

  return getReferenceList(kind)
    .filter((reference) => normalize(reference.name).includes(normalizedQuery))
    .slice(0, 10);
}

export async function validateDrugReviewReference(
  kind: DrugReviewReferenceKind,
  name: string,
): Promise<DrugReviewReference | null> {
  await wait(300);

  const normalizedName = normalize(name);

  if (!normalizedName) {
    return null;
  }

  return (
    getReferenceList(kind).find((reference) => normalize(reference.name) === normalizedName) ?? null
  );
}

export async function createDrugReviewReference(
  kind: DrugReviewReferenceKind,
  name: string,
): Promise<DrugReviewReference> {
  await wait(500);

  const trimmedName = name.trim();

  if (!trimmedName) {
    throw new Error("Name is required");
  }

  return {
    id: `${kind}-${Date.now()}`,
    name: trimmedName,
    hasOralGuidelines: kind === "activeSubstance" ? false : undefined,
  };
}

export async function verifySimilarDrugs(
  commercialName: string,
  activeSubstanceNames: string[] = [],
  typeOfProduct: TempDrugTypeOfProduct = "Ludzki",
  _activeSubstanceIds: string[] = [],
  _routeOfAdministrationIds: string[] = [],
  _pharmaceuticalFormIds: string[] = [],
  _details: {
    atcCode?: string | null;
    dosage?: string | null;
    leaflet?: string | null;
    educationalMaterials?: string | null;
  } = {},
): Promise<DrugReviewSimilarityResult[]> {
  await wait(800);

  const normalizedName = normalize(commercialName);
  const normalizedActiveSubstances = activeSubstanceNames
    .map((name) => normalize(name))
    .filter(Boolean);

  if (!normalizedName) {
    return [];
  }

  return initialTempDrugs
    .filter((drug) => normalize(drug.commercialName).includes(normalizedName.slice(0, 5)))
    .slice(0, 3)
    .map((drug, index) => {
      const targetDrugId = String(drug.typeOfProduct === "Weterynaryjny" ? 10001 + index : 20001 + index);
      const hasMergeBasics =
        normalize(drug.commercialName) === normalizedName && drug.typeOfProduct === typeOfProduct;
      const drugSubstances = drug.activeSubstance
        .split(/[+,]/)
        .map((name) => normalize(name))
        .filter(Boolean);
      const hasMatchingSubstances =
        normalizedActiveSubstances.length > 0 &&
        normalizedActiveSubstances.every((name) => drugSubstances.includes(name));
      const canMerge = hasMergeBasics && hasMatchingSubstances;
      const similarityState: DrugReviewSimilarityResult["similarityState"] = hasMergeBasics
        ? canMerge
          ? "merge"
          : "name_only"
        : index === 1
          ? "duplication"
          : "update";

      return {
        id: `similar-${drug.productIdentifier}`,
        targetDrugId,
        drugFormId: String(drug.linkedDrugFormId ?? `${targetDrugId}-form-1`),
        commercialName: drug.commercialName,
        typeOfProduct: drug.typeOfProduct,
        substances: drug.activeSubstance,
        atcCode: drug.atcCode ?? "None",
        dosage: drug.dosage ?? "None",
        leaflet: drug.leaflet ?? null,
        educationalMaterials: drug.educationalMaterials ?? null,
        route: drug.routeOfAdministration,
        formulation: drug.pharmaceuticalFormulation,
        matchScore: Math.max(65, 92 - index * 11),
        similarityState,
        canMerge,
        canUpdate: similarityState === "update",
      };
    });
}

export async function markTempDrugForLaterReview({
  productIdentifier,
  note,
}: {
  productIdentifier: number;
  note?: string;
}): Promise<TempDrug> {
  await wait(600);

  const tempDrugs = readTempDrugs();
  const tempDrugIndex = tempDrugs.findIndex(
    (tempDrug) => tempDrug.productIdentifier === productIdentifier,
  );

  if (tempDrugIndex === -1) {
    throw new Error("Temporary drug was not found");
  }

  const updatedTempDrug: TempDrug = {
    ...tempDrugs[tempDrugIndex],
    status: "Review Later",
    reviewNote: note?.trim() || null,
  };

  tempDrugs[tempDrugIndex] = updatedTempDrug;
  saveTempDrugs(tempDrugs);

  return updatedTempDrug;
}

export async function markTempDrugReviewedResolved({
  productIdentifier,
  note,
}: {
  productIdentifier: number;
  note?: string;
}): Promise<TempDrug> {
  await wait(600);

  const tempDrugs = readTempDrugs();
  const tempDrugIndex = tempDrugs.findIndex(
    (tempDrug) => tempDrug.productIdentifier === productIdentifier,
  );

  if (tempDrugIndex === -1) {
    throw new Error("Temporary drug was not found");
  }

  const updatedTempDrug: TempDrug = {
    ...tempDrugs[tempDrugIndex],
    status: "Reviewed & Resolved",
    reviewNote: note?.trim() || null,
  };

  tempDrugs[tempDrugIndex] = updatedTempDrug;
  saveTempDrugs(tempDrugs);

  return updatedTempDrug;
}

export async function createDrugFromTempDrug(
  payload: CreateDrugFromTempDrugPayload,
): Promise<CreateDrugFromTempDrugResult> {
  await wait(800);

  const tempDrugs = readTempDrugs();
  const tempDrugIndex = tempDrugs.findIndex(
    (tempDrug) => tempDrug.productIdentifier === payload.productIdentifier,
  );

  if (tempDrugIndex === -1) {
    throw new Error("Temporary drug was not found");
  }

  if (!payload.commercialName.trim()) {
    throw new Error("Commercial Name is required");
  }

  if (
    payload.activeSubstanceIds.length === 0 ||
    payload.routeIds.length === 0 ||
    payload.formulationIds.length === 0
  ) {
    throw new Error("Validated references are required");
  }

  const createdDrugId = String(Date.now());
  const createdDrugFormId = String(Number(String(createdDrugId).slice(-6)));
  const updatedTempDrug: TempDrug = {
    ...tempDrugs[tempDrugIndex],
    commercialName: payload.commercialName.trim(),
    atcCode: payload.atcCode,
    dosage: payload.dosage,
    leaflet: payload.leaflet,
    educationalMaterials: payload.educationalMaterials,
    status: "Reviewed & Added",
    linkedDrugFormId: createdDrugFormId,
    linkedDrugVetId: null,
    reviewNote: payload.note,
  };

  tempDrugs[tempDrugIndex] = updatedTempDrug;
  saveTempDrugs(tempDrugs);

  return {
    tempDrug: updatedTempDrug,
    createdDrugId,
    createdDrugFormId,
  };
}

export async function mergeTempDrugToSimilarDrug(
  payload: MergeTempDrugToSimilarDrugPayload,
): Promise<MergeTempDrugToSimilarDrugResult> {
  await wait(800);

  const tempDrugs = readTempDrugs();
  const tempDrugIndex = tempDrugs.findIndex(
    (tempDrug) => tempDrug.productIdentifier === payload.productIdentifier,
  );

  if (tempDrugIndex === -1) {
    throw new Error("Temporary drug was not found");
  }

  if (!payload.targetDrugId) {
    throw new Error("Target drug is required");
  }

  if (
    payload.activeSubstanceIds.length === 0 ||
    payload.routeIds.length === 0 ||
    payload.formulationIds.length === 0
  ) {
    throw new Error("Validated references are required");
  }

  const createdDrugFormId = String(Number(String(Date.now()).slice(-6)));
  const updatedTempDrug: TempDrug = {
    ...tempDrugs[tempDrugIndex],
    commercialName: payload.commercialName.trim(),
    atcCode: payload.atcCode,
    dosage: payload.dosage,
    leaflet: payload.leaflet,
    educationalMaterials: payload.educationalMaterials,
    status: "Reviewed & Added",
    linkedDrugFormId: createdDrugFormId,
    linkedDrugVetId: null,
    reviewNote: payload.note,
  };

  tempDrugs[tempDrugIndex] = updatedTempDrug;
  saveTempDrugs(tempDrugs);

  return {
    tempDrug: updatedTempDrug,
    targetDrugId: payload.targetDrugId,
    createdDrugFormId,
  };
}

export async function createVetDrugFromTempDrug(
  payload: CreateVetDrugFromTempDrugPayload,
): Promise<CreateVetDrugFromTempDrugResult> {
  await wait(800);

  const tempDrugs = readTempDrugs();
  const tempDrugIndex = tempDrugs.findIndex(
    (tempDrug) => tempDrug.productIdentifier === payload.productIdentifier,
  );

  if (tempDrugIndex === -1) {
    throw new Error("Temporary drug was not found");
  }

  if (!payload.commercialName.trim()) {
    throw new Error("Name of Product is required");
  }

  const createdVetDrugId = String(Number(String(Date.now()).slice(-6)));
  const updatedTempDrug: TempDrug = {
    ...tempDrugs[tempDrugIndex],
    commercialName: payload.commercialName.trim(),
    activeSubstance: payload.activeSubstance ?? tempDrugs[tempDrugIndex].activeSubstance,
    status: "Reviewed & Added",
    linkedDrugFormId: null,
    linkedDrugVetId: createdVetDrugId,
    reviewNote: payload.note,
  };

  tempDrugs[tempDrugIndex] = updatedTempDrug;
  saveTempDrugs(tempDrugs);

  return {
    tempDrug: updatedTempDrug,
    createdVetDrugId,
  };
}

export async function updateDrugFormLinks(
  payload: UpdateDrugFormLinksPayload,
): Promise<UpdateDrugFormLinksResult> {
  await wait(700);

  const tempDrugs = readTempDrugs();
  const tempDrugIndex = tempDrugs.findIndex(
    (tempDrug) => tempDrug.productIdentifier === payload.productIdentifier,
  );

  if (tempDrugIndex === -1) {
    throw new Error("Temporary drug was not found");
  }

  if (!payload.leaflet && !payload.educationalMaterials) {
    throw new Error("Leaflet or educational materials are required for update");
  }

  const updatedTempDrug: TempDrug = {
    ...tempDrugs[tempDrugIndex],
    leaflet: payload.leaflet,
    educationalMaterials: payload.educationalMaterials,
    status: "Reviewed & Added",
    linkedDrugFormId: payload.drugFormId,
    linkedDrugVetId: null,
    reviewNote: payload.note,
  };

  tempDrugs[tempDrugIndex] = updatedTempDrug;
  saveTempDrugs(tempDrugs);

  return {
    tempDrug: updatedTempDrug,
    drugId: payload.drugId,
    drugFormId: payload.drugFormId,
  };
}

export function getApiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
