export type PharmaceuticalForm = {
  id: string;
  formulationName: string;
};

export type PharmaceuticalFormPatch = {
  formulationName?: string | null;
};

type PharmaceuticalFormListParams = {
  name?: string;
  page: number;
  pageSize: number;
};

type PaginatedPharmaceuticalForms = {
  items: PharmaceuticalForm[];
  total: number;
  nextPage?: number;
};

const storageKey = "linkmed.pharmaceuticalForms";

const initialPharmaceuticalForms: PharmaceuticalForm[] = [
  { id: "1", formulationName: "Tablet" },
  { id: "2", formulationName: "Capsule" },
  { id: "3", formulationName: "Oral solution" },
  { id: "4", formulationName: "Syrup" },
  { id: "5", formulationName: "Injection" },
  { id: "6", formulationName: "Cream" },
  { id: "7", formulationName: "Ointment" },
  { id: "8", formulationName: "Gel" },
  { id: "9", formulationName: "Drops" },
  { id: "10", formulationName: "Powder" },
  { id: "11", formulationName: "Suspension" },
  { id: "12", formulationName: "Patch" },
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

function readForms() {
  const savedForms = window.localStorage.getItem(storageKey);

  if (!savedForms) {
    window.localStorage.setItem(storageKey, JSON.stringify(initialPharmaceuticalForms));
    return initialPharmaceuticalForms;
  }

  return JSON.parse(savedForms) as PharmaceuticalForm[];
}

function saveForms(forms: PharmaceuticalForm[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(forms));
}

function normalizeName(name: string) {
  return name.trim().toLocaleLowerCase();
}

function findDuplicate(name: string, excludeId?: string) {
  const normalizedName = normalizeName(name);

  return readForms().find(
    (form) => form.id !== excludeId && normalizeName(form.formulationName) === normalizedName,
  );
}

export function buildPharmaceuticalFormPatch(
  original: PharmaceuticalForm,
  values: { formulationName: string },
): PharmaceuticalFormPatch {
  const nextName = values.formulationName.trim();

  if (nextName === original.formulationName) {
    return {};
  }

  return {
    formulationName: nextName === "" ? null : nextName,
  };
}

export async function getPharmaceuticalForms({
  name = "",
  page,
  pageSize,
}: PharmaceuticalFormListParams): Promise<PaginatedPharmaceuticalForms> {
  await wait();

  const normalizedSearch = normalizeName(name);
  const allForms = readForms()
    .filter((form) => normalizeName(form.formulationName).includes(normalizedSearch))
    .sort((first, second) => first.formulationName.localeCompare(second.formulationName));
  const start = (page - 1) * pageSize;
  const items = allForms.slice(start, start + pageSize);
  const hasNextPage = start + pageSize < allForms.length;

  return {
    items,
    total: allForms.length,
    nextPage: hasNextPage ? page + 1 : undefined,
  };
}

export async function getPharmaceuticalForm(id: string): Promise<PharmaceuticalForm> {
  await wait();

  const form = readForms().find((item) => item.id === id);

  if (!form) {
    throw new ApiError("Pharmaceutical Form was not found");
  }

  return form;
}

export async function validatePharmaceuticalFormName(name: string, excludeId?: string) {
  await wait(350);

  const trimmedName = name.trim();

  if (!trimmedName) {
    return {
      isUnique: false,
      message: "Pharmaceutical Form Name is required",
    };
  }

  const duplicate = findDuplicate(trimmedName, excludeId);

  return {
    isUnique: !duplicate,
    message: duplicate ? "This name already exists" : "Name is available",
  };
}

export async function createPharmaceuticalForm(input: {
  formulationName: string;
}): Promise<PharmaceuticalForm> {
  await wait();

  const formulationName = input.formulationName.trim();

  if (!formulationName) {
    throw new ApiError("Pharmaceutical Form Name is required");
  }

  if (findDuplicate(formulationName)) {
    throw new ApiError("This name already exists");
  }

  const newForm = {
    id: crypto.randomUUID(),
    formulationName,
  };
  const forms = readForms();

  saveForms([newForm, ...forms]);

  return newForm;
}

export async function patchPharmaceuticalForm(
  id: string,
  patch: PharmaceuticalFormPatch,
): Promise<PharmaceuticalForm> {
  await wait();

  const forms = readForms();
  const formIndex = forms.findIndex((form) => form.id === id);

  if (formIndex === -1) {
    throw new ApiError("Pharmaceutical Form was not found");
  }

  if (!("formulationName" in patch)) {
    return forms[formIndex];
  }

  const nextName = patch.formulationName;

  if (typeof nextName !== "string" || nextName.trim() === "") {
    throw new ApiError("Pharmaceutical Form Name is required");
  }

  if (findDuplicate(nextName, id)) {
    throw new ApiError("This name already exists");
  }

  const updatedForm = {
    ...forms[formIndex],
    formulationName: nextName.trim(),
  };

  forms[formIndex] = updatedForm;
  saveForms(forms);

  return updatedForm;
}

export function getApiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
