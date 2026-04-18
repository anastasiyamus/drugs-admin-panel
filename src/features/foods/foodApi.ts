export type Food = {
  id: string;
  name: string;
  aliases: string[];
};

export type FoodInput = {
  name: string;
  aliases: string[];
};

type FoodListParams = {
  name?: string;
  page: number;
  pageSize: number;
};

type PaginatedFoods = {
  items: Food[];
  total: number;
  nextPage?: number;
};

type FoodNameAvailability = {
  isUnique: boolean;
  message: string;
};

const storageKey = "linkmed.foods";

const initialFoods: Food[] = [
  { id: "food-1", name: "Grapefruit", aliases: ["grapefruit juice", "pink grapefruit"] },
  { id: "food-2", name: "Milk", aliases: ["dairy milk", "cow milk"] },
  { id: "food-3", name: "Cheese", aliases: ["hard cheese", "soft cheese"] },
  { id: "food-4", name: "Coffee", aliases: ["espresso", "black coffee"] },
  { id: "food-5", name: "Green Tea", aliases: ["tea", "sencha"] },
  { id: "food-6", name: "Spinach", aliases: ["leafy greens"] },
  { id: "food-7", name: "Banana", aliases: ["ripe banana"] },
  { id: "food-8", name: "Orange Juice", aliases: ["orange", "citrus juice"] },
  { id: "food-9", name: "Yogurt", aliases: ["natural yogurt", "Greek yogurt"] },
  { id: "food-10", name: "Soy Products", aliases: ["soy milk", "tofu"] },
  { id: "food-11", name: "Cranberry", aliases: ["cranberry juice"] },
  { id: "food-12", name: "Alcohol", aliases: ["wine", "beer", "spirits"] },
  { id: "food-13", name: "High-fat Meal", aliases: ["fatty meal", "fried food"] },
  { id: "food-14", name: "Calcium Supplements", aliases: ["calcium", "calcium tablets"] },
];

const protectedFoodIds = new Set(["food-1", "food-2"]);

function wait(ms = 250) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function readFoods() {
  const savedFoods = window.localStorage.getItem(storageKey);

  if (!savedFoods) {
    window.localStorage.setItem(storageKey, JSON.stringify(initialFoods));
    return initialFoods;
  }

  return JSON.parse(savedFoods) as Food[];
}

function saveFoods(foods: Food[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(foods));
}

function normalize(value: string) {
  return normalizeFoodText(value).toLocaleLowerCase();
}

export function normalizeFoodText(value: string) {
  return value.trim().replace(/\s+/g, " ");
}

export async function getFoods({
  name = "",
  page,
  pageSize,
}: FoodListParams): Promise<PaginatedFoods> {
  await wait();

  const normalizedName = normalize(name);
  const filteredFoods = readFoods().filter((food) => {
    const matchesName = normalize(food.name).includes(normalizedName);
    const matchesAlias = food.aliases.some((alias) => normalize(alias).includes(normalizedName));

    return matchesName || matchesAlias;
  });
  const start = (page - 1) * pageSize;
  const items = filteredFoods.slice(start, start + pageSize);
  const hasNextPage = start + pageSize < filteredFoods.length;

  return {
    items,
    total: filteredFoods.length,
    nextPage: hasNextPage ? page + 1 : undefined,
  };
}

export async function getFood(id: string): Promise<Food> {
  await wait();

  const food = readFoods().find((item) => item.id === id);

  if (!food) {
    throw new Error("Food was not found");
  }

  return food;
}

export async function validateFoodNameAvailability(name: string, excludeId?: string): Promise<FoodNameAvailability> {
  await wait(250);

  const normalizedName = normalize(name);
  const isUnique =
    Boolean(normalizedName) &&
    !readFoods().some((food) => food.id !== excludeId && normalize(food.name) === normalizedName);

  return {
    isUnique,
    message: isUnique ? "Name is available" : "This name is already used",
  };
}

export async function createFood(input: FoodInput): Promise<Food> {
  await wait(500);

  const name = normalizeFoodText(input.name);

  if (!name) {
    throw new Error("Name is required");
  }

  const availability = await validateFoodNameAvailability(name);

  if (!availability.isUnique) {
    throw new Error(availability.message);
  }

  const aliases = normalizeAliases(input.aliases, name);
  const foods = readFoods();
  const food: Food = {
    id: `food-${Date.now()}`,
    name,
    aliases,
  };

  saveFoods([food, ...foods]);

  return food;
}

export async function updateFood(
  id: string,
  input: FoodInput,
): Promise<Food> {
  await wait(500);

  const name = normalizeFoodText(input.name);

  if (!name) {
    throw new Error("Name is required");
  }

  const availability = await validateFoodNameAvailability(name, id);

  if (!availability.isUnique) {
    throw new Error(availability.message);
  }

  const foods = readFoods();
  const foodIndex = foods.findIndex((food) => food.id === id);

  if (foodIndex === -1) {
    throw new Error("Food was not found");
  }

  const updatedFood: Food = {
    ...foods[foodIndex],
    name,
    aliases: normalizeAliases(input.aliases, name),
  };

  foods[foodIndex] = updatedFood;
  saveFoods(foods);

  return updatedFood;
}

export async function deleteFood(id: string): Promise<void> {
  await wait(500);

  if (protectedFoodIds.has(id)) {
    throw new Error("This food is currently used and cannot be removed.");
  }

  const foods = readFoods();
  const nextFoods = foods.filter((food) => food.id !== id);

  if (nextFoods.length === foods.length) {
    throw new Error("Food was not found");
  }

  saveFoods(nextFoods);
}

export function normalizeAliases(aliases: string[], canonicalName: string) {
  const normalizedCanonicalName = normalize(canonicalName);
  const seenAliases = new Set<string>();
  const normalizedAliases: string[] = [];

  aliases.forEach((alias) => {
    const normalizedAlias = normalizeFoodText(alias);
    const aliasKey = normalize(normalizedAlias);

    if (!normalizedAlias || aliasKey === normalizedCanonicalName || seenAliases.has(aliasKey)) {
      return;
    }

    seenAliases.add(aliasKey);
    normalizedAliases.push(normalizedAlias);
  });

  return normalizedAliases;
}

export function getFoodAliasValidationError(aliases: string[], canonicalName: string) {
  const canonicalKey = normalizeFoodText(canonicalName).toLocaleLowerCase();
  const seenAliases = new Set<string>();

  for (const alias of aliases) {
    const normalizedAlias = normalizeFoodText(alias);
    const aliasKey = normalizedAlias.toLocaleLowerCase();

    if (!aliasKey) {
      continue;
    }

    if (aliasKey === canonicalKey) {
      return "Alias must be different from the food name";
    }

    if (seenAliases.has(aliasKey)) {
      return "Aliases must be unique";
    }

    seenAliases.add(aliasKey);
  }

  return "";
}

export function getApiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
