export type DrugOrder = "asc" | "desc";

export type DrugSort = "commercialName" | "typeOfDrug" | "typeOfProduct";

export type DrugTypeFilter = "all" | "Prescription" | "Over the Counter" | "Hospital";

export type Drug = {
  id: string;
  commercialName: string;
  typeOfDrug: string;
  typeOfProduct: string;
  activeSubstances: string[];
  drugForms: string[];
  drugFormIds?: string[];
};

export type DrugPatch = {
  commercialName?: string | null;
  typeOfDrug?: string | null;
  typeOfProduct?: string | null;
  activeSubstances?: string[] | null;
  drugForms?: string[] | null;
};

export type DrugForm = {
  drugId: string;
  formIndex: string;
  formName: string;
  drugCommercialName: string;
};

export type DrugDetails = {
  id: string;
  commercialName: string;
  typeOfProduct: string;
  typeOfDrug: string;
  activeSubstances: {
    id: string;
    name: string;
  }[];
  drugForms: {
    id: string;
    productIdentifier: number;
    atcCode: string | null;
    dosage: string | null;
    leaflet: string | null;
    educationalMaterials: string | null;
    isOral: boolean;
    routeOfAdministrations: {
      id: string;
      name: string;
    }[];
    pharmaceuticalFormulations: {
      id: string;
      name: string;
    }[];
  }[];
};

export type DrugFormPatch = {
  formName?: string | null;
};

type DrugListParams = {
  name?: string;
  typeOfDrug?: DrugTypeFilter;
  sort: DrugSort;
  order: DrugOrder;
  page: number;
  pageSize: number;
};

type PaginatedDrugs = {
  items: Drug[];
  total: number;
  nextPage?: number;
};

const storageKey = "linkmed.drugs";

const initialDrugs: Drug[] = [
  {
    id: "20001",
    commercialName: "Cardiopril",
    typeOfDrug: "Prescription",
    typeOfProduct: "Tablet",
    activeSubstances: ["Lisinopril"],
    drugForms: ["Tablet"],
  },
  {
    id: "20002",
    commercialName: "Painoff Forte",
    typeOfDrug: "Over the Counter",
    typeOfProduct: "Capsule",
    activeSubstances: ["Ibuprofen"],
    drugForms: ["Capsule"],
  },
  {
    id: "20003",
    commercialName: "Gastrocalm",
    typeOfDrug: "Prescription",
    typeOfProduct: "Suspension",
    activeSubstances: ["Omeprazole"],
    drugForms: ["Oral Suspension"],
  },
  {
    id: "20004",
    commercialName: "Allerfree",
    typeOfDrug: "Over the Counter",
    typeOfProduct: "Tablet",
    activeSubstances: ["Cetirizine"],
    drugForms: ["Tablet"],
  },
  {
    id: "20005",
    commercialName: "Bronchostop",
    typeOfDrug: "Prescription",
    typeOfProduct: "Syrup",
    activeSubstances: ["Salbutamol"],
    drugForms: ["Syrup"],
  },
  {
    id: "20006",
    commercialName: "Neurovit B",
    typeOfDrug: "Over the Counter",
    typeOfProduct: "Tablet",
    activeSubstances: ["Thiamine", "Pyridoxine", "Cyanocobalamin"],
    drugForms: ["Tablet", "Film-coated Tablet"],
  },
  {
    id: "20007",
    commercialName: "Infusol Sodium",
    typeOfDrug: "Hospital",
    typeOfProduct: "Infusion",
    activeSubstances: ["Sodium chloride"],
    drugForms: ["Infusion Solution"],
  },
  {
    id: "20008",
    commercialName: "Dermaclean",
    typeOfDrug: "Over the Counter",
    typeOfProduct: "Cream",
    activeSubstances: ["Dexpanthenol"],
    drugForms: ["Cream"],
  },
  {
    id: "20009",
    commercialName: "Antibactin",
    typeOfDrug: "Prescription",
    typeOfProduct: "Injection",
    activeSubstances: ["Amoxicillin", "Clavulanic acid"],
    drugForms: ["Injection Solution", "Powder for Injection"],
  },
  {
    id: "20010",
    commercialName: "Sleepwell",
    typeOfDrug: "Prescription",
    typeOfProduct: "Tablet",
    activeSubstances: ["Melatonin"],
    drugForms: ["Tablet"],
  },
  {
    id: "20011",
    commercialName: "Hydraoral",
    typeOfDrug: "Over the Counter",
    typeOfProduct: "Powder",
    activeSubstances: ["Glucose", "Sodium chloride", "Potassium chloride"],
    drugForms: ["Powder for Oral Solution"],
  },
  {
    id: "20012",
    commercialName: "Oculight",
    typeOfDrug: "Hospital",
    typeOfProduct: "Eye Drops",
    activeSubstances: ["Tobramycin"],
    drugForms: ["Eye Drops"],
  },
  {
    id: "20013",
    commercialName: "Hepacare",
    typeOfDrug: "Prescription",
    typeOfProduct: "Capsule",
    activeSubstances: ["Silymarin"],
    drugForms: ["Capsule"],
  },
  {
    id: "20014",
    commercialName: "Calmivex",
    typeOfDrug: "Prescription",
    typeOfProduct: "Oral Solution",
    activeSubstances: ["Diazepam"],
    drugForms: ["Oral Solution"],
  },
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

function readDrugs() {
  const savedDrugs = window.localStorage.getItem(storageKey);

  if (!savedDrugs) {
    window.localStorage.setItem(storageKey, JSON.stringify(initialDrugs));
    return initialDrugs;
  }

  return (JSON.parse(savedDrugs) as Drug[]).map((drug) => ({
    ...drug,
    id: String(drug.id),
    drugForms: drug.drugForms ?? [drug.typeOfProduct],
    drugFormIds: (drug.drugForms ?? [drug.typeOfProduct]).map((_, index) => `${drug.id}-form-${index + 1}`),
  }));
}

function saveDrugs(drugs: Drug[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(drugs));
}

function normalize(value: string) {
  return value.trim().toLocaleLowerCase();
}

function normalizeList(values: string[]) {
  return values.map((value) => value.trim()).filter(Boolean);
}

function areListsEqual(first: string[], second: string[]) {
  const normalizedFirst = normalizeList(first);
  const normalizedSecond = normalizeList(second);

  return (
    normalizedFirst.length === normalizedSecond.length &&
    normalizedFirst.every((value, index) => value === normalizedSecond[index])
  );
}

export function buildDrugPatch(
  original: Drug,
  values: {
    commercialName: string;
    typeOfDrug: string;
    typeOfProduct: string;
    activeSubstances: string[];
    drugForms: string[];
  },
): DrugPatch {
  const patch: DrugPatch = {};
  const nextCommercialName = values.commercialName.trim();
  const nextTypeOfDrug = values.typeOfDrug.trim();
  const nextTypeOfProduct = values.typeOfProduct.trim();
  const nextActiveSubstances = normalizeList(values.activeSubstances);
  const nextDrugForms = normalizeList(values.drugForms);

  if (nextCommercialName !== original.commercialName) {
    patch.commercialName = nextCommercialName === "" ? null : nextCommercialName;
  }

  if (nextTypeOfDrug !== original.typeOfDrug) {
    patch.typeOfDrug = nextTypeOfDrug === "" ? null : nextTypeOfDrug;
  }

  if (nextTypeOfProduct !== original.typeOfProduct) {
    patch.typeOfProduct = nextTypeOfProduct === "" ? null : nextTypeOfProduct;
  }

  if (!areListsEqual(original.activeSubstances, nextActiveSubstances)) {
    patch.activeSubstances = nextActiveSubstances.length === 0 ? null : nextActiveSubstances;
  }

  if (!areListsEqual(original.drugForms, nextDrugForms)) {
    patch.drugForms = nextDrugForms.length === 0 ? null : nextDrugForms;
  }

  return patch;
}

export function buildDrugFormPatch(
  original: DrugForm,
  values: { formName: string },
): DrugFormPatch {
  const nextFormName = values.formName.trim();

  if (nextFormName === original.formName) {
    return {};
  }

  return {
    formName: nextFormName === "" ? null : nextFormName,
  };
}

export async function getDrugs({
  name = "",
  typeOfDrug = "all",
  sort,
  order,
  page,
  pageSize,
}: DrugListParams): Promise<PaginatedDrugs> {
  await wait();

  const normalizedSearch = normalize(name);
  const filteredDrugs = readDrugs()
    .filter((drug) => {
      const matchesName =
        normalize(drug.commercialName).includes(normalizedSearch) ||
        drug.activeSubstances.some((substance) =>
          normalize(substance).includes(normalizedSearch),
        );
      const matchesType = typeOfDrug === "all" || drug.typeOfDrug === typeOfDrug;

      return matchesName && matchesType;
    })
    .sort((first, second) => {
      const result = first[sort].localeCompare(second[sort]);
      return order === "asc" ? result : -result;
    });
  const start = (page - 1) * pageSize;
  const items = filteredDrugs.slice(start, start + pageSize);
  const hasNextPage = start + pageSize < filteredDrugs.length;

  return {
    items: items.map(withDrugFormIds),
    total: filteredDrugs.length,
    nextPage: hasNextPage ? page + 1 : undefined,
  };
}

export function searchDrugs(params: DrugListParams) {
  return getDrugs(params);
}

export async function getDrug(id: string): Promise<Drug> {
  await wait();

  const drug = readDrugs().find((item) => item.id === id);

  if (!drug) {
    throw new ApiError("Drug was not found");
  }

  return withDrugFormIds(drug);
}

export async function getDrugById(id: string): Promise<DrugDetails | null> {
  await wait();

  const drug = readDrugs().find((item) => item.id === id);

  if (!drug) {
    return null;
  }

  return {
    id: drug.id,
    commercialName: drug.commercialName,
    typeOfProduct: drug.typeOfProduct,
    typeOfDrug: drug.typeOfDrug,
    activeSubstances: drug.activeSubstances.map((name, index) => ({
      id: `${drug.id}-as-${index + 1}`,
      name,
    })),
    drugForms: drug.drugForms.map((formName, index) => ({
      id: `${drug.id}-form-${index + 1}`,
      productIdentifier: Number(drug.id) + index + 1000,
      atcCode: index === 0 ? "A00AA00" : null,
      dosage: index === 0 ? "10 mg" : null,
      leaflet: index === 0 ? `https://example.com/${drug.id}-leaflet.pdf` : null,
      educationalMaterials:
        index === 0 ? `https://example.com/${drug.id}-materials.pdf` : null,
      isOral: formName.toLocaleLowerCase().includes("tablet") || formName.toLocaleLowerCase().includes("oral"),
      routeOfAdministrations: [
        {
          id: `${drug.id}-route-1`,
          name: formName.toLocaleLowerCase().includes("cream") ? "cutaneous" : "oral",
        },
      ],
      pharmaceuticalFormulations: [
        {
          id: `${drug.id}-form-${index + 1}`,
          name: formName,
        },
      ],
    })),
  };
}

export async function getDrugForm(drugId: string, formIndex: string): Promise<DrugForm> {
  await wait();

  const drug = readDrugs().find((item) => item.id === drugId);

  if (!drug) {
    throw new ApiError("Drug was not found");
  }

  const numericIndex = getFormArrayIndex(drug, formIndex);
  const formName = drug.drugForms[numericIndex];

  if (!formName) {
    throw new ApiError("Drug Form was not found");
  }

  return {
    drugId,
    formIndex,
    formName,
    drugCommercialName: drug.commercialName,
  };
}

export async function updateDrug(id: string, patch: DrugPatch): Promise<Drug> {
  await wait();

  const drugs = readDrugs();
  const drugIndex = drugs.findIndex((drug) => drug.id === id);

  if (drugIndex === -1) {
    throw new ApiError("Drug was not found");
  }

  const currentDrug = drugs[drugIndex];
  const updatedDrug: Drug = {
    ...currentDrug,
    commercialName:
      "commercialName" in patch ? validateRequired(patch.commercialName, "Product Name") : currentDrug.commercialName,
    typeOfDrug:
      "typeOfDrug" in patch ? validateRequired(patch.typeOfDrug, "Type of Drug") : currentDrug.typeOfDrug,
    typeOfProduct:
      "typeOfProduct" in patch ? validateRequired(patch.typeOfProduct, "Type of Product") : currentDrug.typeOfProduct,
    activeSubstances:
      "activeSubstances" in patch ? patch.activeSubstances ?? [] : currentDrug.activeSubstances,
    drugForms: "drugForms" in patch ? patch.drugForms ?? [] : currentDrug.drugForms,
  };

  drugs[drugIndex] = updatedDrug;
  saveDrugs(drugs);

  return withDrugFormIds(updatedDrug);
}

export async function updateDrugForm(
  drugId: string,
  formIndex: string,
  patch: DrugFormPatch,
): Promise<DrugForm> {
  await wait();

  const drugs = readDrugs();
  const drugIndex = drugs.findIndex((drug) => drug.id === drugId);

  if (drugIndex === -1) {
    throw new ApiError("Drug was not found");
  }

  const drug = drugs[drugIndex];

  const numericIndex = getFormArrayIndex(drug, formIndex);

  if (!drug.drugForms[numericIndex]) {
    throw new ApiError("Drug Form was not found");
  }

  if ("formName" in patch) {
    drug.drugForms[numericIndex] = validateRequired(patch.formName, "Drug Form Name");
  }

  drugs[drugIndex] = drug;
  saveDrugs(drugs);

  return {
    drugId,
    formIndex,
    formName: drug.drugForms[numericIndex],
    drugCommercialName: drug.commercialName,
  };
}

function withDrugFormIds(drug: Drug): Drug {
  return {
    ...drug,
    id: String(drug.id),
    drugFormIds: drug.drugForms.map((_, index) => `${drug.id}-form-${index + 1}`),
  };
}

function getFormArrayIndex(drug: Drug, formIndex: string) {
  const generatedIds = drug.drugForms.map((_, index) => `${drug.id}-form-${index + 1}`);
  const byGeneratedId = generatedIds.indexOf(formIndex);

  if (byGeneratedId >= 0) {
    return byGeneratedId;
  }

  const numericIndex = Number(formIndex);
  return Number.isFinite(numericIndex) ? numericIndex : -1;
}

function validateRequired(value: string | null | undefined, label: string) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new ApiError(`${label} is required`);
  }

  return value.trim();
}

export function getApiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
