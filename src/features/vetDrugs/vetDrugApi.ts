export type VetDrugOrder = "asc" | "desc";

export type VetDrug = {
  id: string;
  productIdentifier: number;
  commercialName: string;
  typeOfProduct: string;
};

export type VetDrugDetails = VetDrug & {
  activeSubstance?: string | null;
  routeOfAdministration?: string | null;
  pharmaceuticalFormulation?: string | null;
  dosage?: string | null;
  leaflet?: string | null;
  educationalMaterials?: string | null;
};

export type VetDrugPatch = {
  commercialName?: string | null;
};

type VetDrugListParams = {
  name?: string;
  order: VetDrugOrder;
  page: number;
  pageSize: number;
};

type PaginatedVetDrugs = {
  items: VetDrug[];
  total: number;
  nextPage?: number;
};

const storageKey = "linkmed.vetDrugs";

const initialVetDrugs: VetDrug[] = [
  { id: "10001", productIdentifier: 10001, commercialName: "Canivet Plus", typeOfProduct: "Vet Drug" },
  { id: "10002", productIdentifier: 10002, commercialName: "FelineCare Drops", typeOfProduct: "Vet Drug" },
  { id: "10003", productIdentifier: 10003, commercialName: "EquiFlex Gel", typeOfProduct: "Vet Drug" },
  { id: "10004", productIdentifier: 10004, commercialName: "PoultryGuard", typeOfProduct: "Vet Drug" },
  { id: "10005", productIdentifier: 10005, commercialName: "BoviCalm", typeOfProduct: "Vet Drug" },
  { id: "10006", productIdentifier: 10006, commercialName: "AquaVet Solution", typeOfProduct: "Vet Drug" },
  { id: "10007", productIdentifier: 10007, commercialName: "Dermavet Cream", typeOfProduct: "Vet Drug" },
  { id: "10008", productIdentifier: 10008, commercialName: "HoofCare Spray", typeOfProduct: "Vet Drug" },
  { id: "10009", productIdentifier: 10009, commercialName: "PetMune Tablets", typeOfProduct: "Vet Drug" },
  { id: "10010", productIdentifier: 10010, commercialName: "CanineRelief", typeOfProduct: "Vet Drug" },
  { id: "10011", productIdentifier: 10011, commercialName: "FarmAntibiotic Mix", typeOfProduct: "Vet Drug" },
  { id: "10012", productIdentifier: 10012, commercialName: "VetDigest Powder", typeOfProduct: "Vet Drug" },
  { id: "10013", productIdentifier: 10013, commercialName: "BirdResp Oral", typeOfProduct: "Vet Drug" },
];

class ApiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ApiError";
  }
}

function wait(ms = 250) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function readVetDrugs() {
  const savedDrugs = window.localStorage.getItem(storageKey);

  if (!savedDrugs) {
    window.localStorage.setItem(storageKey, JSON.stringify(initialVetDrugs));
    return initialVetDrugs;
  }

  return (JSON.parse(savedDrugs) as VetDrug[]).map((drug) => ({
    ...drug,
    id: drug.id ?? String(drug.productIdentifier),
  }));
}

function saveVetDrugs(drugs: VetDrug[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(drugs));
}

function normalizeName(name: string) {
  return name.trim().toLocaleLowerCase();
}

export function buildVetDrugPatch(
  original: VetDrug,
  values: { commercialName: string },
): VetDrugPatch {
  const nextName = values.commercialName.trim();

  if (nextName === original.commercialName) {
    return {};
  }

  return {
    commercialName: nextName === "" ? null : nextName,
  };
}

export async function getVetDrugs({
  name = "",
  order,
  page,
  pageSize,
}: VetDrugListParams): Promise<PaginatedVetDrugs> {
  await wait();

  const normalizedSearch = normalizeName(name);
  const sortedDrugs = readVetDrugs()
    .filter((drug) => normalizeName(drug.commercialName).includes(normalizedSearch))
    .sort((first, second) => {
      const result = first.commercialName.localeCompare(second.commercialName);
      return order === "asc" ? result : -result;
    });
  const start = (page - 1) * pageSize;
  const items = sortedDrugs.slice(start, start + pageSize);
  const hasNextPage = start + pageSize < sortedDrugs.length;

  return {
    items,
    total: sortedDrugs.length,
    nextPage: hasNextPage ? page + 1 : undefined,
  };
}

export function searchVetDrugs(params: VetDrugListParams) {
  return getVetDrugs(params);
}

export async function getVetDrug(id: string): Promise<VetDrug> {
  await wait();

  const drug = readVetDrugs().find((item) => item.id === id || String(item.productIdentifier) === id);

  if (!drug) {
    throw new ApiError("Vet Drug was not found");
  }

  return drug;
}

export async function getVetDrugById(id: string): Promise<VetDrugDetails | null> {
  await wait();

  const drug = readVetDrugs().find((item) => item.id === id || String(item.productIdentifier) === id);

  if (!drug) {
    return null;
  }

  return {
    ...drug,
    activeSubstance: "Not provided",
    routeOfAdministration: "Not provided",
    pharmaceuticalFormulation: "Not provided",
    dosage: null,
    leaflet: null,
    educationalMaterials: null,
  };
}

export async function updateVetDrug(
  id: string,
  patch: VetDrugPatch,
): Promise<VetDrug> {
  await wait();

  const drugs = readVetDrugs();
  const drugIndex = drugs.findIndex((drug) => drug.id === id || String(drug.productIdentifier) === id);

  if (drugIndex === -1) {
    throw new ApiError("Vet Drug was not found");
  }

  if (!("commercialName" in patch)) {
    return drugs[drugIndex];
  }

  const nextName = patch.commercialName;

  if (typeof nextName !== "string" || nextName.trim() === "") {
    throw new ApiError("Product Name is required");
  }

  const updatedDrug = {
    ...drugs[drugIndex],
    commercialName: nextName.trim(),
  };

  drugs[drugIndex] = updatedDrug;
  saveVetDrugs(drugs);

  return updatedDrug;
}

export function getApiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
