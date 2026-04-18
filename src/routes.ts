export type AdminMenuItem = {
  label: string;
  path: string;
};

export const adminMenuItems: AdminMenuItem[] = [
  { label: "Temporary Drugs", path: "/temp-drug" },
  { label: "Drug Imports", path: "/temp-drug-import" },
  { label: "Drugs", path: "/drugs" },
  { label: "Food", path: "/food" },
  { label: "Reference Data", path: "/reference-data" },
];
