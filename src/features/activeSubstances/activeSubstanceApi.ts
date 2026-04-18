export type FoodIntakeType =
  | "Sublingual"
  | "Chewed"
  | "EmptyStomach"
  | "EmptyStomachAvoidCertainProducts"
  | "WithMeal"
  | "WithMealAvoidCertainProducts"
  | "AfterMeal";

export type DurationValue = {
  hours: number;
  minutes: number;
};

export type OralMedicationIntakeGuidelines = {
  foodIntakeType: FoodIntakeType;
  waitBefore: DurationValue | null;
  waitAfter: DurationValue | null;
  mealNotes: string | null;
  avoidFoodDrug: string | null;
  liquidNotes: string | null;
  liquidInstructions: boolean;
  recommendedMorning: boolean;
  recommendedEvening: boolean;
};

export type ActiveSubstance = {
  id: string;
  activeSubstanceName: string;
  oralMedicationIntakeGuidelines: OralMedicationIntakeGuidelines | null;
};

export type ActiveSubstancePatch = {
  activeSubstanceName?: string | null;
  oralMedicationIntakeGuidelines?: Partial<OralMedicationIntakeGuidelines>;
};

type ActiveSubstanceListParams = {
  name?: string;
  page: number;
  pageSize: number;
};

type PaginatedActiveSubstances = {
  items: ActiveSubstance[];
  total: number;
  nextPage?: number;
};

const storageKey = "linkmed.activeSubstances";

const initialActiveSubstances: ActiveSubstance[] = [
  {
    id: "1",
    activeSubstanceName: "Acetylsalicylic Acid",
    oralMedicationIntakeGuidelines: {
      foodIntakeType: "AfterMeal",
      waitBefore: null,
      waitAfter: { hours: 0, minutes: 30 },
      mealNotes: "Take after a meal if stomach irritation occurs.",
      avoidFoodDrug: null,
      liquidNotes: "Take with water.",
      liquidInstructions: true,
      recommendedMorning: true,
      recommendedEvening: false,
    },
  },
  { id: "2", activeSubstanceName: "Amoxicillin", oralMedicationIntakeGuidelines: null },
  { id: "3", activeSubstanceName: "Ibuprofen", oralMedicationIntakeGuidelines: null },
  { id: "4", activeSubstanceName: "Metformin", oralMedicationIntakeGuidelines: null },
  { id: "5", activeSubstanceName: "Omeprazole", oralMedicationIntakeGuidelines: null },
  { id: "6", activeSubstanceName: "Paracetamol", oralMedicationIntakeGuidelines: null },
  { id: "7", activeSubstanceName: "Cetirizine", oralMedicationIntakeGuidelines: null },
  { id: "8", activeSubstanceName: "Atorvastatin", oralMedicationIntakeGuidelines: null },
  { id: "9", activeSubstanceName: "Loratadine", oralMedicationIntakeGuidelines: null },
  { id: "10", activeSubstanceName: "Azithromycin", oralMedicationIntakeGuidelines: null },
  { id: "11", activeSubstanceName: "Folic Acid", oralMedicationIntakeGuidelines: null },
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

function readSubstances() {
  const savedSubstances = window.localStorage.getItem(storageKey);

  if (!savedSubstances) {
    window.localStorage.setItem(storageKey, JSON.stringify(initialActiveSubstances));
    return initialActiveSubstances;
  }

  return JSON.parse(savedSubstances) as ActiveSubstance[];
}

function saveSubstances(substances: ActiveSubstance[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(substances));
}

function normalizeName(name: string) {
  return name.trim().toLocaleLowerCase();
}

function findDuplicate(name: string, excludeId?: string) {
  const normalizedName = normalizeName(name);

  return readSubstances().find(
    (substance) =>
      substance.id !== excludeId &&
      normalizeName(substance.activeSubstanceName) === normalizedName,
  );
}

function sameDuration(first: DurationValue | null, second: DurationValue | null) {
  if (!first && !second) {
    return true;
  }

  return Boolean(first && second && first.hours === second.hours && first.minutes === second.minutes);
}

function normalizeNullableText(value: string | null) {
  const nextValue = value?.trim() ?? "";
  return nextValue === "" ? null : nextValue;
}

function normalizeGuidelines(
  guidelines: OralMedicationIntakeGuidelines,
): OralMedicationIntakeGuidelines {
  return {
    ...guidelines,
    mealNotes: normalizeNullableText(guidelines.mealNotes),
    avoidFoodDrug: normalizeNullableText(guidelines.avoidFoodDrug),
    liquidNotes: normalizeNullableText(guidelines.liquidNotes),
  };
}

export const foodIntakeOptions: { value: FoodIntakeType; label: string }[] = [
  { value: "Sublingual", label: "Sublingual" },
  { value: "Chewed", label: "Chewed" },
  { value: "EmptyStomach", label: "On an Empty Stomach" },
  {
    value: "EmptyStomachAvoidCertainProducts",
    label: "On an Empty Stomach and Avoid Certain Products",
  },
  { value: "WithMeal", label: "With Meal" },
  { value: "WithMealAvoidCertainProducts", label: "With Meal and Avoid Certain Products" },
  { value: "AfterMeal", label: "After Meal" },
];

export const emptyGuidelines: OralMedicationIntakeGuidelines = {
  foodIntakeType: "WithMeal",
  waitBefore: null,
  waitAfter: null,
  mealNotes: null,
  avoidFoodDrug: null,
  liquidNotes: null,
  liquidInstructions: false,
  recommendedMorning: false,
  recommendedEvening: false,
};

export function buildActiveSubstancePatch(
  original: ActiveSubstance,
  values: {
    activeSubstanceName: string;
    oralMedicationIntakeGuidelines: OralMedicationIntakeGuidelines | null;
  },
): ActiveSubstancePatch {
  const patch: ActiveSubstancePatch = {};
  const nextName = values.activeSubstanceName.trim();

  if (nextName !== original.activeSubstanceName) {
    patch.activeSubstanceName = nextName === "" ? null : nextName;
  }

  if (original.oralMedicationIntakeGuidelines && values.oralMedicationIntakeGuidelines) {
    const originalGuidelines = original.oralMedicationIntakeGuidelines;
    const nextGuidelines = values.oralMedicationIntakeGuidelines;
    const guidelinesPatch: Partial<OralMedicationIntakeGuidelines> = {};

    if (nextGuidelines.foodIntakeType !== originalGuidelines.foodIntakeType) {
      guidelinesPatch.foodIntakeType = nextGuidelines.foodIntakeType;
    }

    if (!sameDuration(nextGuidelines.waitBefore, originalGuidelines.waitBefore)) {
      guidelinesPatch.waitBefore = nextGuidelines.waitBefore;
    }

    if (!sameDuration(nextGuidelines.waitAfter, originalGuidelines.waitAfter)) {
      guidelinesPatch.waitAfter = nextGuidelines.waitAfter;
    }

    for (const field of ["mealNotes", "avoidFoodDrug", "liquidNotes"] as const) {
      if (normalizeNullableText(nextGuidelines[field]) !== normalizeNullableText(originalGuidelines[field])) {
        guidelinesPatch[field] = normalizeNullableText(nextGuidelines[field]);
      }
    }

    for (const field of ["liquidInstructions", "recommendedMorning", "recommendedEvening"] as const) {
      if (nextGuidelines[field] !== originalGuidelines[field]) {
        guidelinesPatch[field] = nextGuidelines[field];
      }
    }

    if (Object.keys(guidelinesPatch).length > 0) {
      patch.oralMedicationIntakeGuidelines = guidelinesPatch;
    }
  }

  return patch;
}

export async function getActiveSubstances({
  name = "",
  page,
  pageSize,
}: ActiveSubstanceListParams): Promise<PaginatedActiveSubstances> {
  await wait();

  const normalizedSearch = normalizeName(name);
  const allSubstances = readSubstances()
    .filter((substance) => normalizeName(substance.activeSubstanceName).includes(normalizedSearch))
    .sort((first, second) => first.activeSubstanceName.localeCompare(second.activeSubstanceName));
  const start = (page - 1) * pageSize;
  const items = allSubstances.slice(start, start + pageSize);
  const hasNextPage = start + pageSize < allSubstances.length;

  return {
    items,
    total: allSubstances.length,
    nextPage: hasNextPage ? page + 1 : undefined,
  };
}

export function searchActiveSubstances(params: ActiveSubstanceListParams) {
  return getActiveSubstances(params);
}

export async function getActiveSubstance(id: string): Promise<ActiveSubstance> {
  await wait();

  const substance = readSubstances().find((item) => item.id === id);

  if (!substance) {
    throw new ApiError("Active Substance was not found");
  }

  return substance;
}

export async function validateActiveSubstanceName(name: string, excludeId?: string) {
  await wait(350);

  const trimmedName = name.trim();

  if (!trimmedName) {
    return {
      isUnique: false,
      message: "Substance Name is required",
    };
  }

  const duplicate = findDuplicate(trimmedName, excludeId);

  return {
    isUnique: !duplicate,
    message: duplicate ? "This name already exists" : "Name is available",
  };
}

export async function createActiveSubstance(input: {
  activeSubstanceName: string;
  oralMedicationIntakeGuidelines: OralMedicationIntakeGuidelines | null;
}): Promise<ActiveSubstance> {
  await wait();

  const activeSubstanceName = input.activeSubstanceName.trim();

  if (!activeSubstanceName) {
    throw new ApiError("Substance Name is required");
  }

  if (findDuplicate(activeSubstanceName)) {
    throw new ApiError("This name already exists");
  }

  const newSubstance = {
    id: crypto.randomUUID(),
    activeSubstanceName,
    oralMedicationIntakeGuidelines: input.oralMedicationIntakeGuidelines
      ? normalizeGuidelines(input.oralMedicationIntakeGuidelines)
      : null,
  };
  const substances = readSubstances();

  saveSubstances([newSubstance, ...substances]);

  return newSubstance;
}

export async function updateActiveSubstance(
  id: string,
  patch: ActiveSubstancePatch,
): Promise<ActiveSubstance> {
  await wait();

  const substances = readSubstances();
  const substanceIndex = substances.findIndex((substance) => substance.id === id);

  if (substanceIndex === -1) {
    throw new ApiError("Active Substance was not found");
  }

  const updatedSubstance = { ...substances[substanceIndex] };

  if ("activeSubstanceName" in patch) {
    const nextName = patch.activeSubstanceName;

    if (typeof nextName !== "string" || nextName.trim() === "") {
      throw new ApiError("Substance Name is required");
    }

    if (findDuplicate(nextName, id)) {
      throw new ApiError("This name already exists");
    }

    updatedSubstance.activeSubstanceName = nextName.trim();
  }

  if (patch.oralMedicationIntakeGuidelines && updatedSubstance.oralMedicationIntakeGuidelines) {
    updatedSubstance.oralMedicationIntakeGuidelines = {
      ...updatedSubstance.oralMedicationIntakeGuidelines,
      ...patch.oralMedicationIntakeGuidelines,
    };

    updatedSubstance.oralMedicationIntakeGuidelines = normalizeGuidelines(
      updatedSubstance.oralMedicationIntakeGuidelines,
    );
  }

  substances[substanceIndex] = updatedSubstance;
  saveSubstances(substances);

  return updatedSubstance;
}

export async function addOralGuidelines(
  id: string,
  guidelines: OralMedicationIntakeGuidelines,
): Promise<ActiveSubstance> {
  await wait();

  const substances = readSubstances();
  const substanceIndex = substances.findIndex((substance) => substance.id === id);

  if (substanceIndex === -1) {
    throw new ApiError("Active Substance was not found");
  }

  if (substances[substanceIndex].oralMedicationIntakeGuidelines) {
    throw new ApiError("Oral guidelines already exist");
  }

  const updatedSubstance = {
    ...substances[substanceIndex],
    oralMedicationIntakeGuidelines: normalizeGuidelines(guidelines),
  };

  substances[substanceIndex] = updatedSubstance;
  saveSubstances(substances);

  return updatedSubstance;
}

export function getApiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
