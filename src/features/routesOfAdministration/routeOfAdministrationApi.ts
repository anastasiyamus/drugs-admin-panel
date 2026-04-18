export type RouteOfAdministration = {
  id: string;
  routeOfAdministrationName: string;
  isOralIntake: boolean;
};

export type RouteOfAdministrationPatch = {
  routeOfAdministrationName?: string | null;
  isOralIntake?: boolean;
};

type RouteListParams = {
  name?: string;
  page: number;
  pageSize: number;
};

type PaginatedRoutes = {
  items: RouteOfAdministration[];
  total: number;
  nextPage?: number;
};

const storageKey = "linkmed.routesOfAdministration";

const initialRoutes: RouteOfAdministration[] = [
  { id: "1", routeOfAdministrationName: "Oral", isOralIntake: true },
  { id: "2", routeOfAdministrationName: "Intravenous", isOralIntake: false },
  { id: "3", routeOfAdministrationName: "Intramuscular", isOralIntake: false },
  { id: "4", routeOfAdministrationName: "Subcutaneous", isOralIntake: false },
  { id: "5", routeOfAdministrationName: "Topical", isOralIntake: false },
  { id: "6", routeOfAdministrationName: "Ophthalmic", isOralIntake: false },
  { id: "7", routeOfAdministrationName: "Otic", isOralIntake: false },
  { id: "8", routeOfAdministrationName: "Nasal", isOralIntake: false },
  { id: "9", routeOfAdministrationName: "Rectal", isOralIntake: false },
  { id: "10", routeOfAdministrationName: "Inhalation", isOralIntake: false },
  { id: "11", routeOfAdministrationName: "Sublingual", isOralIntake: true },
  { id: "12", routeOfAdministrationName: "Transdermal", isOralIntake: false },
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

function readRoutes() {
  const savedRoutes = window.localStorage.getItem(storageKey);

  if (!savedRoutes) {
    window.localStorage.setItem(storageKey, JSON.stringify(initialRoutes));
    return initialRoutes;
  }

  return JSON.parse(savedRoutes) as RouteOfAdministration[];
}

function saveRoutes(routes: RouteOfAdministration[]) {
  window.localStorage.setItem(storageKey, JSON.stringify(routes));
}

function normalizeName(name: string) {
  return name.trim().toLocaleLowerCase();
}

function findDuplicate(name: string, excludeId?: string) {
  const normalizedName = normalizeName(name);

  return readRoutes().find(
    (route) =>
      route.id !== excludeId &&
      normalizeName(route.routeOfAdministrationName) === normalizedName,
  );
}

export function buildRouteOfAdministrationPatch(
  original: RouteOfAdministration,
  values: { routeOfAdministrationName: string; isOralIntake: boolean },
): RouteOfAdministrationPatch {
  const patch: RouteOfAdministrationPatch = {};
  const nextName = values.routeOfAdministrationName.trim();

  if (nextName !== original.routeOfAdministrationName) {
    patch.routeOfAdministrationName = nextName === "" ? null : nextName;
  }

  if (values.isOralIntake !== original.isOralIntake) {
    patch.isOralIntake = values.isOralIntake;
  }

  return patch;
}

export async function getRoutes({
  name = "",
  page,
  pageSize,
}: RouteListParams): Promise<PaginatedRoutes> {
  await wait();

  const normalizedSearch = normalizeName(name);
  const allRoutes = readRoutes()
    .filter((route) => normalizeName(route.routeOfAdministrationName).includes(normalizedSearch))
    .sort((first, second) =>
      first.routeOfAdministrationName.localeCompare(second.routeOfAdministrationName),
    );
  const start = (page - 1) * pageSize;
  const items = allRoutes.slice(start, start + pageSize);
  const hasNextPage = start + pageSize < allRoutes.length;

  return {
    items,
    total: allRoutes.length,
    nextPage: hasNextPage ? page + 1 : undefined,
  };
}

export function searchRoutes(params: RouteListParams) {
  return getRoutes(params);
}

export async function getRoute(id: string): Promise<RouteOfAdministration> {
  await wait();

  const route = readRoutes().find((item) => item.id === id);

  if (!route) {
    throw new ApiError("Route of Administration was not found");
  }

  return route;
}

export async function validateRouteName(name: string, excludeId?: string) {
  await wait(350);

  const trimmedName = name.trim();

  if (!trimmedName) {
    return {
      isUnique: false,
      message: "Route of Administration Name is required",
    };
  }

  const duplicate = findDuplicate(trimmedName, excludeId);

  return {
    isUnique: !duplicate,
    message: duplicate ? "This name already exists" : "Name is available",
  };
}

export async function createRoute(input: {
  routeOfAdministrationName: string;
  isOralIntake: boolean;
}): Promise<RouteOfAdministration> {
  await wait();

  const routeOfAdministrationName = input.routeOfAdministrationName.trim();

  if (!routeOfAdministrationName) {
    throw new ApiError("Route of Administration Name is required");
  }

  if (findDuplicate(routeOfAdministrationName)) {
    throw new ApiError("This name already exists");
  }

  const newRoute = {
    id: crypto.randomUUID(),
    routeOfAdministrationName,
    isOralIntake: input.isOralIntake,
  };
  const routes = readRoutes();

  saveRoutes([newRoute, ...routes]);

  return newRoute;
}

export async function updateRoute(
  id: string,
  patch: RouteOfAdministrationPatch,
): Promise<RouteOfAdministration> {
  await wait();

  const routes = readRoutes();
  const routeIndex = routes.findIndex((route) => route.id === id);

  if (routeIndex === -1) {
    throw new ApiError("Route of Administration was not found");
  }

  const updatedRoute = { ...routes[routeIndex] };

  if ("routeOfAdministrationName" in patch) {
    const nextName = patch.routeOfAdministrationName;

    if (typeof nextName !== "string" || nextName.trim() === "") {
      throw new ApiError("Route of Administration Name is required");
    }

    if (findDuplicate(nextName, id)) {
      throw new ApiError("This name already exists");
    }

    updatedRoute.routeOfAdministrationName = nextName.trim();
  }

  if ("isOralIntake" in patch) {
    updatedRoute.isOralIntake = Boolean(patch.isOralIntake);
  }

  routes[routeIndex] = updatedRoute;
  saveRoutes(routes);

  return updatedRoute;
}

export function getApiErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}
